// src/lib/im-chat/checkout-session-cookie.ts
//
// ─────────────────────────────────────────────────────────────────────────
// Owner review 2026-12-16 — CHECKOUT-TO-CHAT HANDOFF: recovery hardening.
//
// HttpOnly session cookie that lets a guest return to their most-recent
// checkout conversation after a page refresh or accidental navigation
// WITHOUT storing a bearer token in localStorage. The cookie value is
// `<conversation_id>.<guest_token>` — the server reads both parts and
// matches the token against the stored conversation with the same
// constant-time compare used by `x-im-guest-token`.
//
// Properties:
//   - HttpOnly:  JavaScript cannot read it; XSS in a rendered page
//                cannot exfiltrate the token.
//   - SameSite=Lax: Not sent on cross-site POST — avoids CSRF against
//                the message append endpoint.
//   - Secure in production: Never sent over plain HTTP in prod.
//                Dev leaves Secure off so http://localhost works.
//   - Max-Age 14 days: Long enough that a buyer coming back the next
//                day lands straight on their open thread. Short enough
//                that an abandoned session purges itself.
//   - Path=/:    Needed because the client-side chat polls three
//                different route trees (/api/im-chat/checkout/active,
//                /api/im-chat/conversations/*, /api/im-chat/conversations/*/messages).
//
// The cookie is NOT a substitute for the guest_token on the server —
// it IS the guest_token delivery channel. Every server call that reads
// the cookie still does the constant-time compare against the stored
// conversation record.
// ─────────────────────────────────────────────────────────────────────────

export const CHECKOUT_SESSION_COOKIE_NAME = 'im-chk-active';
const SESSION_MAX_AGE_SECONDS = 60 * 60 * 24 * 14; // 14 days

export interface CheckoutSessionCookieValue {
  readonly conversation_id: string;
  readonly guest_token: string;
}

/**
 * Encode (conversation_id, guest_token) into the single cookie value.
 * Separator chosen so `.` cannot appear in either field (ids are
 * `conv_<base64url>`; tokens are pure base64url — no dots).
 */
export function encodeCheckoutSessionCookieValue(v: CheckoutSessionCookieValue): string {
  // Defensive: reject values that could break the delimiter contract.
  if (v.conversation_id.includes('.') || v.guest_token.includes('.')) {
    throw new Error('Checkout session cookie fields must not contain "."');
  }
  return `${v.conversation_id}.${v.guest_token}`;
}

/**
 * Parse the raw `Cookie:` header and return the structured value if
 * the checkout-session cookie is present and well-formed. Returns null
 * for any malformed shape — the caller then falls through to the
 * `x-im-guest-token` header (or 401).
 */
export function parseCheckoutSessionCookieFromHeader(
  cookieHeader: string | null | undefined,
): CheckoutSessionCookieValue | null {
  if (!cookieHeader) return null;
  const pairs = cookieHeader.split(/;\s*/);
  for (const pair of pairs) {
    const eq = pair.indexOf('=');
    if (eq < 0) continue;
    const name = pair.slice(0, eq).trim();
    if (name !== CHECKOUT_SESSION_COOKIE_NAME) continue;
    const raw = pair.slice(eq + 1).trim();
    // Cookies MAY be wrapped in quotes per RFC 6265. Strip if present.
    const value = raw.startsWith('"') && raw.endsWith('"') ? raw.slice(1, -1) : raw;
    const dot = value.indexOf('.');
    if (dot <= 0 || dot === value.length - 1) return null;
    const conversation_id = value.slice(0, dot);
    const guest_token = value.slice(dot + 1);
    // Sanity cap so an oversized cookie header can't sit in memory.
    if (conversation_id.length > 256 || guest_token.length > 512) return null;
    return { conversation_id, guest_token };
  }
  return null;
}

/**
 * Build a `Set-Cookie` header string for the given value. Call with
 * the issuing response's `headers.append('Set-Cookie', ...)` so the
 * browser installs the cookie after a successful POST /api/im-chat/checkout.
 *
 * Secure attribute is included in production only — dev runs on
 * http://localhost and the browser would reject a Secure cookie there.
 */
export function buildCheckoutSessionSetCookie(value: CheckoutSessionCookieValue): string {
  const encoded = encodeCheckoutSessionCookieValue(value);
  const parts = [
    `${CHECKOUT_SESSION_COOKIE_NAME}=${encoded}`,
    'Path=/',
    'HttpOnly',
    'SameSite=Lax',
    `Max-Age=${SESSION_MAX_AGE_SECONDS}`,
  ];
  if (process.env.NODE_ENV === 'production') parts.push('Secure');
  return parts.join('; ');
}

/**
 * Build a `Set-Cookie` header that clears the session cookie on the
 * browser. Used when the server detects the cookie points at a
 * conversation that no longer exists (or token mismatch) — leaving the
 * stale cookie around would make the client keep calling /active and
 * getting 404s.
 */
export function buildCheckoutSessionClearCookie(): string {
  const parts = [
    `${CHECKOUT_SESSION_COOKIE_NAME}=`,
    'Path=/',
    'HttpOnly',
    'SameSite=Lax',
    'Max-Age=0',
  ];
  if (process.env.NODE_ENV === 'production') parts.push('Secure');
  return parts.join('; ');
}
