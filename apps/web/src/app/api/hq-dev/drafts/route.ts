// src/app/api/hq-dev/drafts/route.ts
//
// GET /api/hq-dev/drafts — list every scraped draft with any persisted
// founder attestations overlaid. Dev-only; returns 503 in production.

import { NextResponse } from 'next/server';
import { getAllDrafts } from '@/lib/im-cart/drafts-store';
import { describeDraftsLoader } from '@/lib/im-cart/drafts-loader';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

function endpointEnabled(): boolean {
  if (process.env.HQ_DEV_API_ENABLED === 'true') return true;
  return process.env.NODE_ENV !== 'production';
}

function disabledResponse() {
  return NextResponse.json(
    { ok: false, error: 'HQ dev API disabled in this environment.' },
    { status: 503 },
  );
}

export async function GET() {
  if (!endpointEnabled()) return disabledResponse();
  try {
    const drafts = getAllDrafts();
    return NextResponse.json({
      ok: true,
      drafts,
      diagnostics: describeDraftsLoader(),
    });
  } catch (err) {
    console.error('[GET /api/hq-dev/drafts] failed', err);
    return NextResponse.json(
      { ok: false, error: 'internal error' },
      { status: 500 },
    );
  }
}
