// src/app/api/hq-dev/drafts/[draftId]/route.ts
//
// GET    /api/hq-dev/drafts/[draftId] — read one draft
// PATCH  /api/hq-dev/drafts/[draftId] — merge founder attestation patch
//
// Dev-only (503 in production).

import { NextResponse } from 'next/server';
import {
  getDraftById,
  listBlockers,
  patchDraft,
} from '@/lib/im-cart/drafts-store';
import type { DraftProduct } from '@/lib/im-cart/drafts-types';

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

export async function GET(
  _req: Request,
  { params }: { params: Promise<{ draftId: string }> },
) {
  if (!endpointEnabled()) return disabledResponse();
  const { draftId } = await params;
  const draft = getDraftById(draftId);
  if (!draft) {
    return NextResponse.json(
      { ok: false, error: 'draft not found' },
      { status: 404 },
    );
  }
  return NextResponse.json({
    ok: true,
    draft,
    blockers: listBlockers(draft),
  });
}

export async function PATCH(
  req: Request,
  { params }: { params: Promise<{ draftId: string }> },
) {
  if (!endpointEnabled()) return disabledResponse();
  const { draftId } = await params;

  let body: Partial<DraftProduct> & { updated_by?: string };
  try {
    body = (await req.json()) as Partial<DraftProduct> & { updated_by?: string };
  } catch {
    return NextResponse.json(
      { ok: false, error: 'invalid JSON body' },
      { status: 400 },
    );
  }

  const updatedBy = (body.updated_by ?? 'hq-dev').toString().slice(0, 100);
  const patched = patchDraft(draftId, body, updatedBy);
  if (!patched) {
    return NextResponse.json(
      { ok: false, error: 'draft not found' },
      { status: 404 },
    );
  }
  return NextResponse.json({
    ok: true,
    draft: patched,
    blockers: listBlockers(patched),
  });
}
