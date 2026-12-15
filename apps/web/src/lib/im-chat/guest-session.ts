// src/lib/im-chat/guest-session.ts
//
// ─────────────────────────────────────────────────────────────────────────
// Owner authorisation 2026-12-15 — GUEST-FIRST CUSTOMER JOURNEY.
// Browser-side guest-session helpers. Holds:
//   (a) The guest's one-time contact details (name, email, phone split +
//       E.164) so the chat modal does NOT re-prompt on the next product
//       opened in the same browser.
//   (b) The list of conversations the guest has opened in this browser,
//       keyed by conversation_id, each with the unguessable guest_token
//       issued by the server at creation time.
//
// Security notes:
//   - The guest_token is as sensitive as a session cookie — anyone with
//     the token can read/append on the conversation. We store it in
//     localStorage (not a Secure/HttpOnly cookie) because this is a
//     guest-only, no-password flow by design; the owner directive
//     explicitly forbids a password gate. If the browser is shared,
//     the next guest will see prior conversations — matches the
//     owner's "secure guest session so they can return to their
//     conversation" guidance (same-device continuity, not cross-device).
//   - We never read the guest_token for one conversation and present
//     it to another conversation's endpoint; each token is scoped by id.
//
// SSR note: every function is a no-op when `window` is undefined, so
// the module is safe to import from client components rendered during
// server pre-render.
// ─────────────────────────────────────────────────────────────────────────

import type { ImChatGuestContact } from './types';

const CONTACT_KEY = 'im_chat_guest_contact_v1';
const CONVERSATIONS_KEY = 'im_chat_guest_conversations_v1';

interface SavedConversationRef {
  readonly id: string;
  readonly guest_token: string;
  readonly product_id: string;
  readonly product_name: string;
  readonly opened_at_iso: string;
}

function hasWindow(): boolean {
  return typeof window !== 'undefined';
}

function safeRead<T>(key: string, fallback: T): T {
  if (!hasWindow()) return fallback;
  try {
    const raw = window.localStorage.getItem(key);
    if (!raw) return fallback;
    const parsed = JSON.parse(raw) as T;
    return parsed;
  } catch {
    return fallback;
  }
}

function safeWrite(key: string, value: unknown): void {
  if (!hasWindow()) return;
  try {
    window.localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // Quota / private-mode — we silently drop; the user can still chat
    // in this tab via in-memory props, they just won't be recognised
    // on return.
  }
}

/** Returns the stored guest contact, or null if the guest hasn't given one. */
export function readGuestContact(): ImChatGuestContact | null {
  return safeRead<ImChatGuestContact | null>(CONTACT_KEY, null);
}

/** Persist the guest contact. Called once, on first successful question. */
export function writeGuestContact(contact: ImChatGuestContact): void {
  safeWrite(CONTACT_KEY, contact);
}

/** Forget the stored contact (used by a "Switch identity" affordance later). */
export function clearGuestContact(): void {
  if (!hasWindow()) return;
  try {
    window.localStorage.removeItem(CONTACT_KEY);
  } catch {
    // ignore
  }
}

/** List all conversation refs this browser has opened. */
export function listConversationRefs(): ReadonlyArray<SavedConversationRef> {
  return safeRead<SavedConversationRef[]>(CONVERSATIONS_KEY, []);
}

/** Record a new conversation. Dedupes on id (updates in place). */
export function rememberConversation(ref: SavedConversationRef): void {
  const existing = listConversationRefs();
  const withoutDupe = existing.filter((c) => c.id !== ref.id);
  const next = [ref, ...withoutDupe];
  safeWrite(CONVERSATIONS_KEY, next);
}

/** Look up a saved conversation by id (returns null when not present). */
export function getConversationRef(conversation_id: string): SavedConversationRef | null {
  return listConversationRefs().find((c) => c.id === conversation_id) ?? null;
}

/** Look up the first conversation this browser opened about a given product. */
export function findConversationRefForProduct(product_id: string): SavedConversationRef | null {
  return listConversationRefs().find((c) => c.product_id === product_id) ?? null;
}

export type { SavedConversationRef };
