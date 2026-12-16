// src/lib/im-chat/server-store.ts
//
// ─────────────────────────────────────────────────────────────────────────
// Owner authorisation 2026-12-15 — GUEST-FIRST CUSTOMER JOURNEY.
// Server-only JSON-file conversation store. Mirrors the pattern used
// by hq-product-overrides.json (atomic writes via tmp + rename, read-
// through cache per request). Lifted to Supabase in a later cycle once
// RLS + rate limits are approved — the shape of this module's exports
// is kept narrow so the implementation can be swapped without touching
// the API handlers that consume it.
//
// Honesty / security invariants:
//   - `guest_token` is cryptographically random (crypto.randomBytes).
//     The API handlers use a constant-time compare before accepting a
//     guest-side write; the HQ-side handlers are separately dev-gated.
//   - `getConversationForGuest(id, token)` returns null (not 404 vs
//     401) when the token mismatches — prevents enumeration of valid
//     conversation ids.
//   - Nothing on this module reads auth cookies — it is a pure
//     persistence layer. The routes decide who may call which method.
//   - All writes are append-only (messages + status). The product
//     snapshot and guest contact captured at birth are immutable.
// ─────────────────────────────────────────────────────────────────────────

import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';

import type {
  ImChatCartLineSnapshot,
  ImChatConversation,
  ImChatConversationForGuest,
  ImChatConversationForHQ,
  ImChatGuestContact,
  ImChatMessage,
  ImChatProductContext,
  ImChatRouting,
  ImChatStatus,
  ImChatStatusChange,
} from './types';

// ──────────────────────────────────────────────────────────────────────
// File paths. The store lives under apps/web/data/ (same dev-scaffold
// directory that hq-product-overrides.json uses). Writes are atomic.
// ──────────────────────────────────────────────────────────────────────
function resolveStorePath(): string {
  // Test hook: __setChatStorePathForTests pins a specific path.
  const override = (globalThis as unknown as { __IM_CHAT_STORE_PATH?: string | null })
    .__IM_CHAT_STORE_PATH;
  if (override) return override;
  const a = path.join(process.cwd(), 'apps', 'web', 'data', 'im-chat-conversations.json');
  if (fs.existsSync(path.dirname(a))) return a;
  const b = path.join(process.cwd(), 'data', 'im-chat-conversations.json');
  return b;
}

interface StoreShape {
  readonly _meta: { readonly owner_authorisation: string; readonly updated_at_iso: string };
  readonly conversations: { readonly [id: string]: ImChatConversation };
}

function emptyStore(): StoreShape {
  return {
    _meta: {
      owner_authorisation: 'GUEST-FIRST CUSTOMER JOURNEY 2026-12-15',
      updated_at_iso: new Date().toISOString(),
    },
    conversations: {},
  };
}

function readStore(): StoreShape {
  const p = resolveStorePath();
  try {
    const raw = fs.readFileSync(p, 'utf8');
    const parsed = JSON.parse(raw) as Partial<StoreShape>;
    return {
      _meta: parsed._meta ?? emptyStore()._meta,
      conversations: parsed.conversations ?? {},
    };
  } catch {
    return emptyStore();
  }
}

function writeStoreAtomic(next: StoreShape): void {
  const p = resolveStorePath();
  fs.mkdirSync(path.dirname(p), { recursive: true });
  const tmp = `${p}.tmp.${process.pid}.${Date.now()}`;
  const payload: StoreShape = {
    ...next,
    _meta: { ...next._meta, updated_at_iso: new Date().toISOString() },
  };
  fs.writeFileSync(tmp, JSON.stringify(payload, null, 2) + '\n', 'utf8');
  fs.renameSync(tmp, p);
}

// ──────────────────────────────────────────────────────────────────────
// Token helpers. Constant-time compare so a response timing side-channel
// can't be used to brute-force a guest token.
// ──────────────────────────────────────────────────────────────────────
function mintUnguessable(bytes = 24): string {
  return crypto.randomBytes(bytes).toString('base64url');
}

function constantTimeStringEq(a: string, b: string): boolean {
  const ba = Buffer.from(a);
  const bb = Buffer.from(b);
  if (ba.length !== bb.length) return false;
  try {
    return crypto.timingSafeEqual(ba, bb);
  } catch {
    return false;
  }
}

function newMessageId(): string {
  return `msg_${mintUnguessable(10)}`;
}

function newConversationId(): string {
  return `conv_${mintUnguessable(16)}`;
}

// ──────────────────────────────────────────────────────────────────────
// Projections — strip the guest_token when handing a conversation to
// either side so it never leaks into an HQ response payload or into
// a guest-side GET response for the same thread.
// ──────────────────────────────────────────────────────────────────────
function projectForGuest(c: ImChatConversation): ImChatConversationForGuest {
  return {
    id: c.id,
    product: c.product,
    ...(c.cart_snapshot ? { cart_snapshot: c.cart_snapshot } : {}),
    ...(c.cart_notes !== undefined ? { cart_notes: c.cart_notes } : {}),
    guest_contact: c.guest_contact,
    messages: c.messages,
    status: c.status,
    created_at_iso: c.created_at_iso,
    updated_at_iso: c.updated_at_iso,
    routing: c.routing,
    status_history: c.status_history,
  };
}
function projectForHQ(c: ImChatConversation): ImChatConversationForHQ {
  return {
    id: c.id,
    product: c.product,
    ...(c.cart_snapshot ? { cart_snapshot: c.cart_snapshot } : {}),
    ...(c.cart_notes !== undefined ? { cart_notes: c.cart_notes } : {}),
    guest_contact: c.guest_contact,
    messages: c.messages,
    status: c.status,
    created_at_iso: c.created_at_iso,
    updated_at_iso: c.updated_at_iso,
    routing: c.routing,
    buyer_account_id: c.buyer_account_id,
    status_history: c.status_history,
  };
}

// ──────────────────────────────────────────────────────────────────────
// Public API.
// ──────────────────────────────────────────────────────────────────────

export interface CreateConversationInput {
  readonly guest_contact: ImChatGuestContact;
  readonly product: ImChatProductContext;
  readonly first_message_body: string;
  /**
   * Frozen routing decision for this conversation. Required: callers
   * must compute routing via `resolveRouting()` before calling.
   * Persisted verbatim and never rewritten.
   */
  readonly routing: ImChatRouting;
  /**
   * Structured cart snapshot for cart-scope enquiries. Optional —
   * product-scope callers (the single-product chat widget) do not
   * send it. When present, persisted verbatim on the conversation
   * record and surfaced to HQ as a durable table.
   */
  readonly cart_snapshot?: ReadonlyArray<ImChatCartLineSnapshot>;
  /** Optional buyer note captured at checkout. */
  readonly cart_notes?: string | null;
}

export interface CreateConversationResult {
  readonly id: string;
  readonly guest_token: string;
  readonly conversation: ImChatConversationForGuest;
}

/**
 * Open a new conversation with the first buyer message attached.
 * Mints an unguessable conversation id + guest token. Caller is
 * responsible for returning the guest token to the browser EXACTLY
 * once (then persist it client-side); it is never retrievable later.
 */
export function createConversation(input: CreateConversationInput): CreateConversationResult {
  const now = new Date().toISOString();
  const id = newConversationId();
  const guest_token = mintUnguessable(32);
  const firstMessage: ImChatMessage = {
    id: newMessageId(),
    author_kind: 'buyer',
    author_name: input.guest_contact.name,
    body: input.first_message_body,
    created_at_iso: now,
  };
  const initialStatus: ImChatStatus =
    input.routing.kind === 'LOCAL_WA' ? 'WHATSAPP_INITIATED' : 'OPEN';
  const convo: ImChatConversation = {
    id,
    guest_token,
    guest_contact: input.guest_contact,
    product: input.product,
    ...(input.cart_snapshot ? { cart_snapshot: input.cart_snapshot } : {}),
    ...(input.cart_notes !== undefined ? { cart_notes: input.cart_notes } : {}),
    messages: [firstMessage],
    status: initialStatus,
    created_at_iso: now,
    updated_at_iso: now,
    routing: input.routing,
    buyer_account_id: null,
  };
  const store = readStore();
  writeStoreAtomic({
    ...store,
    conversations: { ...store.conversations, [id]: convo },
  });
  return { id, guest_token, conversation: projectForGuest(convo) };
}

/**
 * Append a message. `token` must match the stored guest_token when
 * `author_kind === 'buyer'`. When `author_kind === 'hq'` the caller
 * is responsible for having already checked the HQ dev gate — this
 * function does not re-check it.
 */
export function appendMessage(opts: {
  readonly conversation_id: string;
  readonly author_kind: 'buyer' | 'hq';
  readonly author_name: string;
  readonly body: string;
  readonly guest_token?: string;
}): { ok: true; conversation: ImChatConversation } | { ok: false; reason: 'not_found' | 'unauthorised' } {
  const store = readStore();
  const existing = store.conversations[opts.conversation_id];
  if (!existing) return { ok: false, reason: 'not_found' };
  if (opts.author_kind === 'buyer') {
    if (!opts.guest_token || !constantTimeStringEq(opts.guest_token, existing.guest_token)) {
      return { ok: false, reason: 'unauthorised' };
    }
  }
  const now = new Date().toISOString();
  const message: ImChatMessage = {
    id: newMessageId(),
    author_kind: opts.author_kind,
    author_name: opts.author_name,
    body: opts.body,
    created_at_iso: now,
  };
  // Status transitions. A WHATSAPP_INITIATED record is NEVER auto-flipped
  // by an in-app message append — WhatsApp conversations happen off-
  // platform and only HQ may resolve them manually. For in-app threads,
  // an HQ reply flips OPEN → HQ_REPLIED; a buyer reply does not regress.
  const nextStatus: ImChatStatus =
    existing.status === 'WHATSAPP_INITIATED'
      ? 'WHATSAPP_INITIATED'
      : opts.author_kind === 'hq'
        ? 'HQ_REPLIED'
        : existing.status === 'HQ_REPLIED'
          ? 'HQ_REPLIED'
          : 'OPEN';
  const updated: ImChatConversation = {
    ...existing,
    messages: [...existing.messages, message],
    status: nextStatus,
    updated_at_iso: now,
  };
  writeStoreAtomic({
    ...store,
    conversations: { ...store.conversations, [opts.conversation_id]: updated },
  });
  return { ok: true, conversation: updated };
}

/**
 * Allowed status transitions under HQ manual control. Owner-sealed
 * 2026-12-15:
 *
 *   OPEN            → CLOSED, RESOLVED
 *   HQ_REPLIED      → CLOSED, RESOLVED
 *   WHATSAPP_INITIATED → RESOLVED, CLOSED
 *   CLOSED          → OPEN (re-open), RESOLVED
 *   RESOLVED        → (terminal — no transitions)
 *
 * Any transition not listed here is refused. Note WHATSAPP_INITIATED
 * cannot go back to OPEN; the buyer journey is off-platform at that
 * point.
 */
const ALLOWED_STATUS_TRANSITIONS: Readonly<Record<ImChatStatus, ReadonlyArray<ImChatStatus>>> = {
  OPEN: ['CLOSED', 'RESOLVED'],
  HQ_REPLIED: ['CLOSED', 'RESOLVED'],
  WHATSAPP_INITIATED: ['RESOLVED', 'CLOSED'],
  CLOSED: ['OPEN', 'RESOLVED'],
  RESOLVED: [],
};

/**
 * HQ-only status mutation (resolve / close / re-open). The routing
 * decision on the conversation row is NOT touched — it is frozen by
 * design. Transitions are audit-logged into `status_history`. Returns
 * `not_found` when the id is unknown, `invalid_transition` when the
 * target is not reachable from the current state.
 */
export function setConversationStatus(opts: {
  readonly conversation_id: string;
  readonly target_status: ImChatStatus;
  readonly changed_by: string;
  readonly note?: string;
}):
  | { ok: true; conversation: ImChatConversation }
  | { ok: false; reason: 'not_found' | 'invalid_transition' } {
  if (!opts.changed_by) {
    throw new Error('setConversationStatus requires an identified changed_by');
  }
  const store = readStore();
  const existing = store.conversations[opts.conversation_id];
  if (!existing) return { ok: false, reason: 'not_found' };

  // Idempotent noop — same target status is treated as invalid rather
  // than silently appending a no-op history entry.
  if (existing.status === opts.target_status) {
    return { ok: false, reason: 'invalid_transition' };
  }
  const allowed = ALLOWED_STATUS_TRANSITIONS[existing.status] ?? [];
  if (!allowed.includes(opts.target_status)) {
    return { ok: false, reason: 'invalid_transition' };
  }
  const now = new Date().toISOString();
  const nextHistory: ImChatStatusChange[] = [
    ...(existing.status_history ?? []),
    {
      from: existing.status,
      to: opts.target_status,
      changed_at_iso: now,
      changed_by: opts.changed_by,
      note: opts.note,
    },
  ];
  const updated: ImChatConversation = {
    ...existing,
    status: opts.target_status,
    status_history: nextHistory,
    updated_at_iso: now,
  };
  writeStoreAtomic({
    ...store,
    conversations: { ...store.conversations, [opts.conversation_id]: updated },
  });
  return { ok: true, conversation: updated };
}

/**
 * Guest read. Returns null when either (a) the conversation does not
 * exist OR (b) the token does not match. Same null in both cases to
 * avoid an enumeration oracle.
 */
export function getConversationForGuest(
  conversation_id: string,
  guest_token: string,
): ImChatConversationForGuest | null {
  const store = readStore();
  const existing = store.conversations[conversation_id];
  if (!existing) return null;
  if (!constantTimeStringEq(guest_token, existing.guest_token)) return null;
  return projectForGuest(existing);
}

/** HQ read of a single conversation (dev-gated by the caller). */
export function getConversationForHQ(conversation_id: string): ImChatConversationForHQ | null {
  const store = readStore();
  const existing = store.conversations[conversation_id];
  if (!existing) return null;
  return projectForHQ(existing);
}

/** HQ list (dev-gated by the caller). Newest first. */
export function listConversationsForHQ(): ReadonlyArray<ImChatConversationForHQ> {
  const store = readStore();
  return Object.values(store.conversations)
    .map(projectForHQ)
    .sort((a, b) => (a.updated_at_iso < b.updated_at_iso ? 1 : -1));
}

/** Test-only reset. Never called from production code paths. */
export function __resetChatStoreForTests(): void {
  writeStoreAtomic(emptyStore());
}

/**
 * Test-only override of the store path. Sets a per-process sentinel
 * on globalThis that `resolveStorePath()` reads above. Pass null to
 * clear the override.
 */
export function __setChatStorePathForTests(p: string | null): void {
  (globalThis as unknown as { __IM_CHAT_STORE_PATH?: string | null }).__IM_CHAT_STORE_PATH = p;
}
