// src/app/api/im-chat/conversations/[conversationId]/messages/route.ts
//
// ─────────────────────────────────────────────────────────────────────────
// Owner authorisation 2026-12-15 — GUEST-FIRST CUSTOMER JOURNEY.
// POST /api/im-chat/conversations/[conversationId]/messages — Append a
// buyer reply to an existing conversation. Guest-token-authenticated
// via the `x-im-guest-token` header.
// ─────────────────────────────────────────────────────────────────────────

import { NextResponse } from 'next/server';
import { z } from 'zod';

import { appendMessageBodySchema } from '@/lib/im-chat/validation';
import { appendMessage, getConversationForGuest } from '@/lib/im-chat/server-store';
import {
  checkRateLimit,
  getAppendMessageLimits,
  getProcessRateLimitStore,
} from '@/lib/im-chat/rate-limit';
import { parseCheckoutSessionCookieFromHeader } from '@/lib/im-chat/checkout-session-cookie';

export const runtime = 'nodejs';

function endpointEnabled(): boolean {
  if (process.env.IM_CHAT_SUBMIT_ENABLED === 'true') return true;
  return process.env.NODE_ENV !== 'production';
}

export async function POST(
  req: Request,
  context: { params: Promise<{ conversationId: string }> },
) {
  if (!endpointEnabled()) {
    return NextResponse.json({ ok: false, error: 'Chat disabled.' }, { status: 503 });
  }
  const { conversationId } = await context.params;
  // Owner review 2026-12-16: accept the HttpOnly `im-chk-active`
  // cookie as a fallback for the guest token, so a refreshed checkout
  // page can still post a reply without JS having to hold a bearer
  // token. Cookie is only honoured when it is bound to the SAME
  // conversation id — prevents cross-thread reuse.
  const headerToken = req.headers.get('x-im-guest-token');
  const cookie = headerToken
    ? null
    : parseCheckoutSessionCookieFromHeader(req.headers.get('cookie'));
  const token =
    headerToken ?? (cookie && cookie.conversation_id === conversationId ? cookie.guest_token : null);
  if (!token) {
    return NextResponse.json({ ok: false, error: 'Missing guest token.' }, { status: 401 });
  }

  // Rate limit append-per-token so a leaked/stolen guest token cannot be
  // used to spam the thread. Key includes the conversationId so one
  // token's quota is also scoped to one thread. Defaults: 20 messages
  // per 10 minutes.
  const rl = getAppendMessageLimits();
  const rlDecision = checkRateLimit({
    store: getProcessRateLimitStore(),
    key: `append:${conversationId}:${token}`,
    max_requests: rl.max_requests,
    window_seconds: rl.window_seconds,
  });
  if (!rlDecision.allowed) {
    return NextResponse.json(
      {
        ok: false,
        error: 'Too many messages in this thread recently. Please wait before replying again.',
        retry_after_seconds: rlDecision.retry_after_seconds,
      },
      {
        status: 429,
        headers: { 'Retry-After': String(rlDecision.retry_after_seconds) },
      },
    );
  }

  let bodyUnknown: unknown;
  try {
    bodyUnknown = await req.json();
  } catch {
    return NextResponse.json({ ok: false, error: 'Invalid JSON body.' }, { status: 400 });
  }

  let parsed: z.infer<typeof appendMessageBodySchema>;
  try {
    parsed = appendMessageBodySchema.parse(bodyUnknown);
  } catch (err) {
    const message =
      err instanceof z.ZodError ? err.issues.map((i) => i.message).join('; ') : 'Invalid payload';
    return NextResponse.json({ ok: false, error: message }, { status: 400 });
  }

  // Resolve author name from the stored contact — do NOT accept a
  // client-supplied name here. The guest-token check in
  // getConversationForGuest proves ownership of the thread.
  const convo = getConversationForGuest(conversationId, token);
  if (!convo) {
    return NextResponse.json({ ok: false, error: 'Conversation not found.' }, { status: 404 });
  }

  const result = appendMessage({
    conversation_id: conversationId,
    author_kind: 'buyer',
    author_name: convo.guest_contact.name,
    body: parsed.message,
    guest_token: token,
  });
  if (!result.ok) {
    const status = result.reason === 'not_found' ? 404 : 401;
    return NextResponse.json({ ok: false, error: result.reason }, { status });
  }
  // Return the projected-for-guest shape so clients can replace their
  // local state with the authoritative thread.
  const refreshed = getConversationForGuest(conversationId, token);
  return NextResponse.json({ ok: true, conversation: refreshed });
}
