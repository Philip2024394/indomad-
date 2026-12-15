// src/app/api/hq-dev/enquiries/[conversationId]/status/route.ts
//
// ─────────────────────────────────────────────────────────────────────────
// HQ · Conversation status mutation (dev-only)
// Owner authorisation 2026-12-15 — GUEST-FIRST CUSTOMER JOURNEY +
// LOCAL DIRECT TRADE / INTERNATIONAL MANAGED TRADE.
//
// PATCH — change a conversation's status.
//   Body: { target_status: 'OPEN' | 'CLOSED' | 'RESOLVED', note?: string }
//
// Status transitions are enforced by setConversationStatus() in the
// server store. The frozen routing decision on the conversation is
// NEVER touched — only the status flag + the append-only history row.
//
// Dev-only; 503 in production without HQ_DEV_API_ENABLED.
// ─────────────────────────────────────────────────────────────────────────

import { NextResponse } from 'next/server';

import { setConversationStatus } from '@/lib/im-chat/server-store';
import type { ImChatStatus } from '@/lib/im-chat/types';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

function endpointEnabled(): boolean {
  if (process.env.HQ_DEV_API_ENABLED === 'true') return true;
  return process.env.NODE_ENV !== 'production';
}

const ALLOWED_TARGETS = new Set<ImChatStatus>([
  'OPEN',
  'HQ_REPLIED',
  'CLOSED',
  'RESOLVED',
  'WHATSAPP_INITIATED',
]);

export async function PATCH(
  req: Request,
  { params }: { params: Promise<{ conversationId: string }> },
) {
  if (!endpointEnabled()) {
    return NextResponse.json(
      { ok: false, error: 'HQ dev API disabled in this environment.' },
      { status: 503 },
    );
  }
  const { conversationId } = await params;

  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ ok: false, error: 'Invalid JSON body.' }, { status: 400 });
  }
  if (!body || typeof body !== 'object') {
    return NextResponse.json({ ok: false, error: 'Invalid body.' }, { status: 400 });
  }
  const b = body as Record<string, unknown>;
  if (typeof b.target_status !== 'string' || !ALLOWED_TARGETS.has(b.target_status as ImChatStatus)) {
    return NextResponse.json(
      { ok: false, error: 'target_status must be a valid ImChatStatus value.' },
      { status: 400 },
    );
  }
  const note = typeof b.note === 'string' ? b.note.slice(0, 500) : undefined;
  const reviewer = req.headers.get('x-hq-reviewer') ?? 'hq-dev';

  const result = setConversationStatus({
    conversation_id: conversationId,
    target_status: b.target_status as ImChatStatus,
    changed_by: reviewer,
    note,
  });
  if (!result.ok) {
    const status = result.reason === 'not_found' ? 404 : 409;
    return NextResponse.json({ ok: false, error: result.reason }, { status });
  }
  return NextResponse.json({ ok: true, conversation: result.conversation });
}
