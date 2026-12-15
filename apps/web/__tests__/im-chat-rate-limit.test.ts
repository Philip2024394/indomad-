// __tests__/im-chat-rate-limit.test.ts
//
// Owner authorisation 2026-12-15 — SECURITY + PERSISTENCE READINESS.
//
// Covers the pure fixed-window rate limiter used by the guest-facing
// chat endpoints. Uses an injected clock so that window expiry is
// deterministic and does not depend on wall time.

import { describe, expect, it } from 'vitest';
import {
  InMemoryRateLimitStore,
  checkRateLimit,
  resolveClientKeyFromHeaders,
} from '@/lib/im-chat/rate-limit';

describe('checkRateLimit · fresh window', () => {
  it('admits the first request and reports remaining', () => {
    const store = new InMemoryRateLimitStore();
    const r = checkRateLimit({
      store,
      key: 'ip:1.1.1.1',
      max_requests: 5,
      window_seconds: 600,
      now_ms: 1_000_000,
    });
    expect(r.allowed).toBe(true);
    expect(r.remaining).toBe(4);
    expect(r.retry_after_seconds).toBe(0);
  });

  it('decrements remaining on each admitted request', () => {
    const store = new InMemoryRateLimitStore();
    for (let i = 0; i < 5; i += 1) {
      const r = checkRateLimit({
        store,
        key: 'ip:2.2.2.2',
        max_requests: 5,
        window_seconds: 600,
        now_ms: 1_000_000 + i * 1000,
      });
      expect(r.allowed).toBe(true);
      expect(r.remaining).toBe(4 - i);
    }
  });
});

describe('checkRateLimit · exhaustion', () => {
  it('rejects the 6th request within the window with a retry-after', () => {
    const store = new InMemoryRateLimitStore();
    const base = 1_000_000;
    for (let i = 0; i < 5; i += 1) {
      checkRateLimit({
        store,
        key: 'ip:3.3.3.3',
        max_requests: 5,
        window_seconds: 600,
        now_ms: base + i * 1000,
      });
    }
    const denied = checkRateLimit({
      store,
      key: 'ip:3.3.3.3',
      max_requests: 5,
      window_seconds: 600,
      now_ms: base + 5000,
    });
    expect(denied.allowed).toBe(false);
    expect(denied.remaining).toBe(0);
    // Window is 600 s and 5 s elapsed → retry_after ≈ 595 s.
    expect(denied.retry_after_seconds).toBeGreaterThanOrEqual(594);
    expect(denied.retry_after_seconds).toBeLessThanOrEqual(596);
  });

  it('keeps rejecting while the window is open', () => {
    const store = new InMemoryRateLimitStore();
    const base = 1_000_000;
    for (let i = 0; i < 5; i += 1) {
      checkRateLimit({
        store,
        key: 'ip:4.4.4.4',
        max_requests: 5,
        window_seconds: 600,
        now_ms: base + i * 1000,
      });
    }
    const a = checkRateLimit({
      store,
      key: 'ip:4.4.4.4',
      max_requests: 5,
      window_seconds: 600,
      now_ms: base + 10_000,
    });
    const b = checkRateLimit({
      store,
      key: 'ip:4.4.4.4',
      max_requests: 5,
      window_seconds: 600,
      now_ms: base + 60_000,
    });
    expect(a.allowed).toBe(false);
    expect(b.allowed).toBe(false);
  });
});

describe('checkRateLimit · window expiry', () => {
  it('starts a fresh window exactly at window_seconds elapsed', () => {
    const store = new InMemoryRateLimitStore();
    // Prime: 5 requests exhaust the window.
    const base = 1_000_000;
    for (let i = 0; i < 5; i += 1) {
      checkRateLimit({
        store,
        key: 'ip:5.5.5.5',
        max_requests: 5,
        window_seconds: 600,
        now_ms: base,
      });
    }
    const denied = checkRateLimit({
      store,
      key: 'ip:5.5.5.5',
      max_requests: 5,
      window_seconds: 600,
      now_ms: base + 1000,
    });
    expect(denied.allowed).toBe(false);
    // Advance exactly to window boundary — fresh window.
    const fresh = checkRateLimit({
      store,
      key: 'ip:5.5.5.5',
      max_requests: 5,
      window_seconds: 600,
      now_ms: base + 600_000,
    });
    expect(fresh.allowed).toBe(true);
    expect(fresh.remaining).toBe(4);
  });
});

describe('checkRateLimit · key isolation', () => {
  it('scopes the counter to the key — different keys do not share quota', () => {
    const store = new InMemoryRateLimitStore();
    const base = 1_000_000;
    for (let i = 0; i < 5; i += 1) {
      checkRateLimit({
        store,
        key: 'ip:A',
        max_requests: 5,
        window_seconds: 600,
        now_ms: base + i * 1000,
      });
    }
    // Key A is exhausted…
    expect(
      checkRateLimit({
        store,
        key: 'ip:A',
        max_requests: 5,
        window_seconds: 600,
        now_ms: base + 6000,
      }).allowed,
    ).toBe(false);
    // …but key B is untouched.
    const r = checkRateLimit({
      store,
      key: 'ip:B',
      max_requests: 5,
      window_seconds: 600,
      now_ms: base + 6000,
    });
    expect(r.allowed).toBe(true);
    expect(r.remaining).toBe(4);
  });
});

describe('resolveClientKeyFromHeaders', () => {
  it('returns the first IP in x-forwarded-for', () => {
    const h = new Headers({ 'x-forwarded-for': '203.0.113.9, 10.0.0.1, 10.0.0.2' });
    expect(resolveClientKeyFromHeaders(h)).toBe('203.0.113.9');
  });

  it('falls back to x-real-ip when x-forwarded-for is absent', () => {
    const h = new Headers({ 'x-real-ip': '198.51.100.7' });
    expect(resolveClientKeyFromHeaders(h)).toBe('198.51.100.7');
  });

  it('falls back to "unknown" when no proxy headers are present', () => {
    const h = new Headers();
    expect(resolveClientKeyFromHeaders(h)).toBe('unknown');
  });

  it('trims whitespace around the first XFF entry', () => {
    const h = new Headers({ 'x-forwarded-for': '   203.0.113.9   , 10.0.0.1' });
    expect(resolveClientKeyFromHeaders(h)).toBe('203.0.113.9');
  });
});
