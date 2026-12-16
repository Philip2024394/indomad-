// src/app/api/im-chat/checkout/active/route.ts
//
// ─────────────────────────────────────────────────────────────────────────
// Owner review 2026-12-16 — CHECKOUT-TO-CHAT HANDOFF: recovery endpoint.
//
// GET /api/im-chat/checkout/active — Reads the HttpOnly `im-chk-active`
// cookie installed by POST /api/im-chat/checkout and returns the
// conversation projection. Used by the checkout page on mount so a
// buyer who refreshed (or came back the next day) lands on their open
// thread without the browser having needed to store a bearer token.
//
// Response shapes:
//   200 { ok: true, conversation_id, conversation } — cookie valid, thread exists.
//   204                                              — no cookie present.
//   404 { ok: false }                                — cookie present but thread
//                                                      gone (deleted / expired);
//                                                      cookie is cleared.
//
// We NEVER return the guest_token in this response. The caller relies
// on the cookie's auto-attachment for its next polls/sends — the token
// stays server-held.
// ─────────────────────────────────────────────────────────────────────────

import { NextResponse } from 'next/server';

import { getConversationForGuest } from '@/lib/im-chat/server-store';
import {
  buildCheckoutSessionClearCookie,
  parseCheckoutSessionCookieFromHeader,
} from '@/lib/im-chat/checkout-session-cookie';

export const runtime = 'nodejs';

function endpointEnabled(): boolean {
  if (process.env.IM_CHAT_SUBMIT_ENABLED === 'true') return true;
  return process.env.NODE_ENV !== 'production';
}

export async function GET(req: Request) {
  if (!endpointEnabled()) {
    return NextResponse.json({ ok: false, error: 'Checkout chat disabled.' }, { status: 503 });
  }
  const cookie = parseCheckoutSessionCookieFromHeader(req.headers.get('cookie'));
  if (!cookie) {
    // 204 — no active session; no body. The client reads this as
    // "render the form, no recovery needed".
    return new NextResponse(null, { status: 204 });
  }
  const conversation = getConversationForGuest(cookie.conversation_id, cookie.guest_token);
  if (!conversation) {
    // Stale cookie — clear it so the next refresh doesn't keep 404-ing.
    const headers = new Headers();
    headers.append('Set-Cookie', buildCheckoutSessionClearCookie());
    return NextResponse.json({ ok: false, error: 'Conversation not found.' }, { status: 404, headers });
  }
  return NextResponse.json({
    ok: true,
    conversation_id: cookie.conversation_id,
    conversation,
  });
}
