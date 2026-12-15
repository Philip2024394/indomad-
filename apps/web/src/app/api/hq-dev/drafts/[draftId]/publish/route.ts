// src/app/api/hq-dev/drafts/[draftId]/publish/route.ts
//
// POST /api/hq-dev/drafts/[draftId]/publish — convert a draft into a
// published-draft record. Server re-runs the gate (does NOT trust the
// client). Dev-only.

import { NextResponse } from 'next/server';
import { publishDraft } from '@/lib/im-cart/drafts-store';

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

export async function POST(
  req: Request,
  { params }: { params: Promise<{ draftId: string }> },
) {
  if (!endpointEnabled()) return disabledResponse();
  const { draftId } = await params;

  let body: { updated_by?: string } = {};
  try {
    body = (await req.json()) as { updated_by?: string };
  } catch {
    // body is optional on publish — proceed with defaults.
  }

  const publishedBy = (body.updated_by ?? 'hq-dev').toString().slice(0, 100);
  const result = publishDraft(draftId, publishedBy);
  if (!result.ok) {
    return NextResponse.json(result, { status: 409 });
  }
  return NextResponse.json({
    ok: true,
    product_id: result.record.product_id,
    publication_mode: result.record.publication_mode,
    public_url: `/find-products/${result.record.product_id}`,
    record: result.record,
  });
}
