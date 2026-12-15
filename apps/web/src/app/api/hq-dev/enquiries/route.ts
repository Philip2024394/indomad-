// src/app/api/hq-dev/enquiries/route.ts
//
// ─────────────────────────────────────────────────────────────────────────
// Owner authorisation 2026-12-15 — GUEST-FIRST CUSTOMER JOURNEY.
// GET /api/hq-dev/enquiries — HQ-side list of all guest conversations.
// Dev-gated: returns 503 in production unless HQ_DEV_API_ENABLED=true.
// Returns conversations WITHOUT the guest_token (projectForHQ strips it).
// ─────────────────────────────────────────────────────────────────────────

import { NextResponse } from 'next/server';

import { listConversationsForHQ } from '@/lib/im-chat/server-store';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

function endpointEnabled(): boolean {
  if (process.env.HQ_DEV_API_ENABLED === 'true') return true;
  return process.env.NODE_ENV !== 'production';
}

export async function GET() {
  if (!endpointEnabled()) {
    return NextResponse.json({ ok: false, error: 'HQ dev API disabled.' }, { status: 503 });
  }
  const conversations = listConversationsForHQ();
  return NextResponse.json({ ok: true, conversations });
}
