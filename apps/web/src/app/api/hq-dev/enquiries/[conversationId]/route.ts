// src/app/api/hq-dev/enquiries/[conversationId]/route.ts
//
// GET /api/hq-dev/enquiries/[conversationId] — HQ-side single-conversation
// read. Dev-gated. Returns the HQ projection (guest_token stripped).

import { NextResponse } from 'next/server';

import { getConversationForHQ } from '@/lib/im-chat/server-store';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

function endpointEnabled(): boolean {
  if (process.env.HQ_DEV_API_ENABLED === 'true') return true;
  return process.env.NODE_ENV !== 'production';
}

export async function GET(
  _req: Request,
  context: { params: Promise<{ conversationId: string }> },
) {
  if (!endpointEnabled()) {
    return NextResponse.json({ ok: false, error: 'HQ dev API disabled.' }, { status: 503 });
  }
  const { conversationId } = await context.params;
  const conversation = getConversationForHQ(conversationId);
  if (!conversation) {
    return NextResponse.json({ ok: false, error: 'Not found.' }, { status: 404 });
  }
  return NextResponse.json({ ok: true, conversation });
}
