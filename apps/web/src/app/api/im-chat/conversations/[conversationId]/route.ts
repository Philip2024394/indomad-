// src/app/api/im-chat/conversations/[conversationId]/route.ts
//
// ─────────────────────────────────────────────────────────────────────────
// Owner authorisation 2026-12-15 — GUEST-FIRST CUSTOMER JOURNEY.
// GET /api/im-chat/conversations/[conversationId] — Guest poll endpoint.
// Requires the `x-im-guest-token` header matching the token minted at
// conversation creation. Returns 404 for either missing OR token-
// mismatched conversations so a buyer cannot enumerate valid ids.
// ─────────────────────────────────────────────────────────────────────────

import { NextResponse } from 'next/server';

import { getConversationForGuest } from '@/lib/im-chat/server-store';

export const runtime = 'nodejs';

function endpointEnabled(): boolean {
  if (process.env.IM_CHAT_SUBMIT_ENABLED === 'true') return true;
  return process.env.NODE_ENV !== 'production';
}

export async function GET(
  req: Request,
  context: { params: Promise<{ conversationId: string }> },
) {
  if (!endpointEnabled()) {
    return NextResponse.json({ ok: false, error: 'Chat disabled.' }, { status: 503 });
  }
  const { conversationId } = await context.params;
  const token = req.headers.get('x-im-guest-token');
  if (!token) {
    return NextResponse.json({ ok: false, error: 'Missing guest token.' }, { status: 401 });
  }
  const conversation = getConversationForGuest(conversationId, token);
  if (!conversation) {
    return NextResponse.json({ ok: false, error: 'Conversation not found.' }, { status: 404 });
  }
  return NextResponse.json({ ok: true, conversation });
}
