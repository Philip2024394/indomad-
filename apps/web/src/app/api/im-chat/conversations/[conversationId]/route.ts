// src/app/api/im-chat/conversations/[conversationId]/route.ts
//
// ─────────────────────────────────────────────────────────────────────────
// Owner authorisation 2026-12-15 — GUEST-FIRST CUSTOMER JOURNEY.
// Owner review 2026-12-16 — CHECKOUT-TO-CHAT HANDOFF: accept the
// HttpOnly session cookie installed by POST /api/im-chat/checkout as a
// fallback to the `x-im-guest-token` header, so a checkout buyer can
// return to their thread after a refresh without the browser having
// read a bearer token from localStorage.
//
// GET /api/im-chat/conversations/[conversationId] — Guest poll endpoint.
// Auth precedence:
//   1. `x-im-guest-token` header (used by product-page chat widgets
//      that already hold the token in memory).
//   2. `im-chk-active` cookie — only accepted when the cookie's
//      conversation_id matches the URL id (so a stolen cookie from
//      one thread can't be used to poll a different thread).
// Returns 404 for either missing OR token-mismatched conversations so
// a buyer cannot enumerate valid ids.
// ─────────────────────────────────────────────────────────────────────────

import { NextResponse } from 'next/server';

import { getConversationForGuest } from '@/lib/im-chat/server-store';
import { parseCheckoutSessionCookieFromHeader } from '@/lib/im-chat/checkout-session-cookie';

export const runtime = 'nodejs';

function endpointEnabled(): boolean {
  if (process.env.IM_CHAT_SUBMIT_ENABLED === 'true') return true;
  return process.env.NODE_ENV !== 'production';
}

/**
 * Resolve the guest token to use for authenticating this request.
 * Header takes precedence over cookie (header is explicit intent;
 * cookie is passive). Cookie is only honoured when its conversation
 * id matches the URL — a cookie bound to conversation A cannot read
 * conversation B.
 */
function resolveGuestToken(
  req: Request,
  urlConversationId: string,
): string | null {
  const headerToken = req.headers.get('x-im-guest-token');
  if (headerToken) return headerToken;
  const cookie = parseCheckoutSessionCookieFromHeader(req.headers.get('cookie'));
  if (cookie && cookie.conversation_id === urlConversationId) return cookie.guest_token;
  return null;
}

export async function GET(
  req: Request,
  context: { params: Promise<{ conversationId: string }> },
) {
  if (!endpointEnabled()) {
    return NextResponse.json({ ok: false, error: 'Chat disabled.' }, { status: 503 });
  }
  const { conversationId } = await context.params;
  const token = resolveGuestToken(req, conversationId);
  if (!token) {
    return NextResponse.json({ ok: false, error: 'Missing guest token.' }, { status: 401 });
  }
  const conversation = getConversationForGuest(conversationId, token);
  if (!conversation) {
    return NextResponse.json({ ok: false, error: 'Conversation not found.' }, { status: 404 });
  }
  return NextResponse.json({ ok: true, conversation });
}
