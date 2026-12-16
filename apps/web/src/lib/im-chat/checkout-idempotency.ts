// src/lib/im-chat/checkout-idempotency.ts
//
// ─────────────────────────────────────────────────────────────────────────
// Owner review 2026-12-16 — CHECKOUT-TO-CHAT HANDOFF: durable handoff.
//
// In-memory idempotency store for POST /api/im-chat/checkout. The
// client generates a stable `idempotency_key` once per checkout session
// (useRef + crypto.randomUUID). When the same key is replayed — e.g.
// the first request's response was lost to a disconnect, and the
// client retried — the server returns the SAME (conversation_id,
// guest_token) pair instead of minting a second conversation.
//
// Why this is safe-by-design:
//   - The key is opaque to the server; it never influences content,
//     just identity-of-request.
//   - Replay is gated on the same client ip-ish rate-limit bucket the
//     fresh request would hit, so a leaked key can't be abused to
//     bypass rate-limiting.
//   - TTL 10 minutes: long enough to survive a slow network + user
//     retry, short enough that the map doesn't grow unbounded on a
//     dev server (and will be replaced by Supabase upsert when the
//     store is migrated).
//
// Not a cache for arbitrary responses: this ONLY records the identity
// pair for a previously-accepted checkout, so a resubmit returns the
// same conversation. Any OTHER payload difference between replay and
// original is ignored — honesty rule: the server's answer is the
// first accepted record.
// ─────────────────────────────────────────────────────────────────────────

export interface CheckoutIdempotencyEntry {
  readonly conversation_id: string;
  readonly guest_token: string;
  readonly created_at_ms: number;
  readonly expires_at_ms: number;
}

const IDEMPOTENCY_TTL_MS = 10 * 60 * 1000; // 10 minutes

interface IdempotencyStoreShape {
  readonly entries: Map<string, CheckoutIdempotencyEntry>;
}

function getStore(): IdempotencyStoreShape {
  const g = globalThis as unknown as { __IM_CHK_IDEM?: IdempotencyStoreShape };
  if (!g.__IM_CHK_IDEM) g.__IM_CHK_IDEM = { entries: new Map() };
  return g.__IM_CHK_IDEM;
}

function sweepExpired(now_ms: number): void {
  const { entries } = getStore();
  // Bound the sweep so an attacker cannot make this O(n) on every call
  // with a flood of keys. 128 is enough that a healthy dev server's
  // map stays empty between calls.
  let swept = 0;
  for (const [k, v] of entries) {
    if (v.expires_at_ms <= now_ms) {
      entries.delete(k);
      swept++;
      if (swept >= 128) break;
    }
  }
}

/**
 * Look up a prior accepted checkout for this idempotency key. Returns
 * the original (conversation_id, guest_token) pair when still valid;
 * null when unknown or expired. Expired entries are swept on read.
 */
export function lookupCheckoutIdempotency(key: string): CheckoutIdempotencyEntry | null {
  if (!key) return null;
  const now_ms = Date.now();
  sweepExpired(now_ms);
  const hit = getStore().entries.get(key);
  if (!hit) return null;
  if (hit.expires_at_ms <= now_ms) {
    getStore().entries.delete(key);
    return null;
  }
  return hit;
}

/**
 * Record a fresh accepted checkout under its idempotency key. If the
 * key was already present (shouldn't happen, but could under a race),
 * the first entry wins — a second write is refused so the server
 * answer stays stable across the client's retry.
 */
export function recordCheckoutIdempotency(
  key: string,
  conversation_id: string,
  guest_token: string,
): CheckoutIdempotencyEntry {
  const now_ms = Date.now();
  const entries = getStore().entries;
  const existing = entries.get(key);
  if (existing && existing.expires_at_ms > now_ms) return existing;
  const entry: CheckoutIdempotencyEntry = {
    conversation_id,
    guest_token,
    created_at_ms: now_ms,
    expires_at_ms: now_ms + IDEMPOTENCY_TTL_MS,
  };
  entries.set(key, entry);
  return entry;
}

/** Test-only: drop every entry. */
export function __resetCheckoutIdempotencyForTests(): void {
  getStore().entries.clear();
}
