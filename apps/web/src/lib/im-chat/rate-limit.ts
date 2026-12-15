// src/lib/im-chat/rate-limit.ts
//
// ─────────────────────────────────────────────────────────────────────────
// Owner authorisation 2026-12-15 — SECURITY + PERSISTENCE READINESS.
//
// In-memory fixed-window rate limiter for guest-facing chat endpoints.
// Deliberately simple: a Map keyed by an opaque identifier (IP or
// IP+email), one fixed window per bucket. The dev store is per-process,
// which is fine for local development; in production this must be
// swapped for a shared store (Redis / Upstash / Supabase row).
//
// Limits (owner-sealed default, overridable via env):
//   - Enquiry creation: 5 per IP per 10 minutes.
//   - Message append:   20 per guest_token per 10 minutes.
//
// Env overrides:
//   IM_CHAT_RATE_WINDOW_SECONDS  (default 600)
//   IM_CHAT_RATE_MAX_CREATE      (default 5)
//   IM_CHAT_RATE_MAX_APPEND      (default 20)
//
// Test seam: injected `now()` + `reset()` let unit tests deterministically
// advance the clock.
// ─────────────────────────────────────────────────────────────────────────

export interface RateLimitBucket {
  readonly key: string;
  readonly window_started_at_ms: number;
  readonly count: number;
}

export interface RateLimitStore {
  get(key: string): RateLimitBucket | undefined;
  set(bucket: RateLimitBucket): void;
  reset(): void;
}

export class InMemoryRateLimitStore implements RateLimitStore {
  private readonly m = new Map<string, RateLimitBucket>();
  get(key: string): RateLimitBucket | undefined {
    return this.m.get(key);
  }
  set(bucket: RateLimitBucket): void {
    this.m.set(bucket.key, bucket);
  }
  reset(): void {
    this.m.clear();
  }
}

export interface RateLimitDecision {
  readonly allowed: boolean;
  readonly remaining: number;
  readonly retry_after_seconds: number;
}

export interface RateLimitInput {
  readonly store: RateLimitStore;
  readonly key: string;
  readonly max_requests: number;
  readonly window_seconds: number;
  readonly now_ms?: number;
}

/**
 * Fixed-window counter. Each window is `window_seconds` long and holds
 * at most `max_requests` events keyed under `key`. When the window
 * expires, a fresh window starts from the next request.
 */
export function checkRateLimit(input: RateLimitInput): RateLimitDecision {
  const now = input.now_ms ?? Date.now();
  const windowMs = input.window_seconds * 1000;
  const existing = input.store.get(input.key);
  if (!existing || now - existing.window_started_at_ms >= windowMs) {
    // Fresh window.
    input.store.set({
      key: input.key,
      window_started_at_ms: now,
      count: 1,
    });
    return {
      allowed: true,
      remaining: input.max_requests - 1,
      retry_after_seconds: 0,
    };
  }
  if (existing.count >= input.max_requests) {
    const elapsedMs = now - existing.window_started_at_ms;
    const retryMs = Math.max(0, windowMs - elapsedMs);
    return {
      allowed: false,
      remaining: 0,
      retry_after_seconds: Math.ceil(retryMs / 1000),
    };
  }
  const nextCount = existing.count + 1;
  input.store.set({
    key: input.key,
    window_started_at_ms: existing.window_started_at_ms,
    count: nextCount,
  });
  return {
    allowed: true,
    remaining: input.max_requests - nextCount,
    retry_after_seconds: 0,
  };
}

// ─────────────────────────────────────────────────────────────────────
// Module-level singleton for the request handlers. Tests create fresh
// stores; production reuses this one until the process restarts.
// ─────────────────────────────────────────────────────────────────────

const DEFAULT_WINDOW_SECONDS = 600;
const DEFAULT_MAX_CREATE = 5;
const DEFAULT_MAX_APPEND = 20;

let processStore: RateLimitStore | null = null;
export function getProcessRateLimitStore(): RateLimitStore {
  if (processStore === null) processStore = new InMemoryRateLimitStore();
  return processStore;
}
/** Test seam — force a fresh in-memory store. */
export function __resetProcessRateLimitStoreForTests(): void {
  processStore = new InMemoryRateLimitStore();
}

function envInt(name: string, fallback: number): number {
  const raw = process.env[name];
  if (!raw) return fallback;
  const n = Number.parseInt(raw, 10);
  return Number.isFinite(n) && n > 0 ? n : fallback;
}

export function getCreateEnquiryLimits(): { window_seconds: number; max_requests: number } {
  return {
    window_seconds: envInt('IM_CHAT_RATE_WINDOW_SECONDS', DEFAULT_WINDOW_SECONDS),
    max_requests: envInt('IM_CHAT_RATE_MAX_CREATE', DEFAULT_MAX_CREATE),
  };
}
export function getAppendMessageLimits(): { window_seconds: number; max_requests: number } {
  return {
    window_seconds: envInt('IM_CHAT_RATE_WINDOW_SECONDS', DEFAULT_WINDOW_SECONDS),
    max_requests: envInt('IM_CHAT_RATE_MAX_APPEND', DEFAULT_MAX_APPEND),
  };
}

/**
 * Extract a best-effort client IP from standard proxy headers. Falls
 * back to the string `'unknown'` so the rate limiter still groups
 * clients even behind a misconfigured proxy (fail-closed on the IP
 * dimension would allow infinite enquiries per request).
 */
export function resolveClientKeyFromHeaders(headers: Headers): string {
  const xff = headers.get('x-forwarded-for');
  if (xff) {
    // X-Forwarded-For is a comma-delimited list of IPs; the first is
    // the originating client. Trim surrounding whitespace.
    const first = xff.split(',')[0]?.trim();
    if (first) return first;
  }
  const real = headers.get('x-real-ip');
  if (real) return real.trim();
  return 'unknown';
}
