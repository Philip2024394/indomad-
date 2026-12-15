// src/app/api/hq-dev/enquiries/[conversationId]/reply/route.ts
//
// POST /api/hq-dev/enquiries/[conversationId]/reply — HQ staff append a
// reply message to a guest conversation. Dev-gated.

import { NextResponse } from 'next/server';
import { z } from 'zod';

import { hqReplyBodySchema } from '@/lib/im-chat/validation';
import { appendMessage, getConversationForHQ } from '@/lib/im-chat/server-store';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

function endpointEnabled(): boolean {
  if (process.env.HQ_DEV_API_ENABLED === 'true') return true;
  return process.env.NODE_ENV !== 'production';
}

export async function POST(
  req: Request,
  context: { params: Promise<{ conversationId: string }> },
) {
  if (!endpointEnabled()) {
    return NextResponse.json({ ok: false, error: 'HQ dev API disabled.' }, { status: 503 });
  }
  const { conversationId } = await context.params;

  let bodyUnknown: unknown;
  try {
    bodyUnknown = await req.json();
  } catch {
    return NextResponse.json({ ok: false, error: 'Invalid JSON body.' }, { status: 400 });
  }
  let parsed: z.infer<typeof hqReplyBodySchema>;
  try {
    parsed = hqReplyBodySchema.parse(bodyUnknown);
  } catch (err) {
    const message =
      err instanceof z.ZodError ? err.issues.map((i) => i.message).join('; ') : 'Invalid payload';
    return NextResponse.json({ ok: false, error: message }, { status: 400 });
  }

  const result = appendMessage({
    conversation_id: conversationId,
    author_kind: 'hq',
    author_name: parsed.author_name && parsed.author_name.length > 0 ? parsed.author_name : 'HQ',
    body: parsed.message,
  });
  if (!result.ok) {
    const status = result.reason === 'not_found' ? 404 : 401;
    return NextResponse.json({ ok: false, error: result.reason }, { status });
  }
  const refreshed = getConversationForHQ(conversationId);
  return NextResponse.json({ ok: true, conversation: refreshed });
}
