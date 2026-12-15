// src/app/api/hq-dev/products/[productId]/image-rights/route.ts
//
// POST — record one or more per-image rights decisions on a product's
//        override. Keys off the image URL. Recomputes `all_verified`
//        from the decisions (every non-excluded image APPROVED and at
//        least one role==='main'). Dev-only (503 in production).

import { NextResponse } from 'next/server';
import {
  patchOverride,
  readOverrides,
  type ImImageRightsDecision,
  type ImImageRightsFile,
  type ImImageRightsStatus,
  type ImImageRightsBasis,
  type ImImageRole,
} from '@/lib/im-cart/hq-overrides';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

function endpointEnabled(): boolean {
  if (process.env.HQ_DEV_API_ENABLED === 'true') return true;
  return process.env.NODE_ENV !== 'production';
}

const VALID_STATUS = ['PENDING', 'APPROVED', 'REJECTED'] as const;
const VALID_BASIS = [
  'own_brand_photography',
  'supplier_brand_free',
  'explicit_publish_permission',
  'temporary_placeholder',
] as const;
const VALID_ROLE = ['main', 'gallery', 'excluded'] as const;

type DecisionPayload = {
  url: unknown;
  role?: unknown;
  marketplace_marking_visible?: unknown;
  rights_status?: unknown;
  rights_basis?: unknown;
  note?: unknown;
};

function validateDecision(
  d: DecisionPayload,
  existing: ImImageRightsDecision | undefined,
): { ok: true; decision: ImImageRightsDecision } | { ok: false; error: string } {
  if (typeof d.url !== 'string' || d.url.length === 0 || d.url.length > 500) {
    return { ok: false, error: 'url must be a non-empty string ≤500 chars' };
  }
  const base: ImImageRightsDecision = existing
    ? { ...existing }
    : {
        url: d.url,
        role: 'gallery',
        marketplace_marking_visible: true,
        rights_status: 'PENDING',
        rights_basis: null,
      };

  if (d.role !== undefined) {
    if (!VALID_ROLE.includes(d.role as ImImageRole)) {
      return { ok: false, error: `role must be one of ${VALID_ROLE.join(', ')}` };
    }
    base.role = d.role as ImImageRole;
  }
  if (d.marketplace_marking_visible !== undefined) {
    if (typeof d.marketplace_marking_visible !== 'boolean') {
      return { ok: false, error: 'marketplace_marking_visible must be boolean' };
    }
    base.marketplace_marking_visible = d.marketplace_marking_visible;
  }
  if (d.rights_status !== undefined) {
    if (!VALID_STATUS.includes(d.rights_status as ImImageRightsStatus)) {
      return { ok: false, error: `rights_status must be one of ${VALID_STATUS.join(', ')}` };
    }
    base.rights_status = d.rights_status as ImImageRightsStatus;
  }
  if (d.rights_basis !== undefined) {
    if (d.rights_basis !== null && !VALID_BASIS.includes(d.rights_basis as ImImageRightsBasis)) {
      return { ok: false, error: `rights_basis must be null or one of ${VALID_BASIS.join(', ')}` };
    }
    base.rights_basis = (d.rights_basis as ImImageRightsBasis | null) ?? null;
  }
  if (d.note !== undefined) {
    if (typeof d.note !== 'string' || d.note.length > 1000) {
      return { ok: false, error: 'note must be a string ≤1000 chars' };
    }
    base.note = d.note;
  }

  // Honesty rule: APPROVED requires a non-null basis. Prevents accidentally
  // flipping APPROVED without recording how the right was obtained.
  if (base.rights_status === 'APPROVED' && !base.rights_basis) {
    return { ok: false, error: 'APPROVED requires a non-null rights_basis' };
  }
  // Excluded images are automatically REJECTED (they are not published).
  if (base.role === 'excluded' && base.rights_status === 'APPROVED') {
    return { ok: false, error: 'role=excluded cannot be APPROVED simultaneously' };
  }
  return { ok: true, decision: base };
}

function computeAllVerified(decisions: ImImageRightsDecision[]): boolean {
  if (decisions.length === 0) return false;
  const nonExcluded = decisions.filter((d) => d.role !== 'excluded');
  if (nonExcluded.length === 0) return false;
  const everyApproved = nonExcluded.every((d) => d.rights_status === 'APPROVED');
  const hasMain = nonExcluded.some((d) => d.role === 'main');
  return everyApproved && hasMain;
}

export async function POST(
  req: Request,
  { params }: { params: Promise<{ productId: string }> },
) {
  if (!endpointEnabled()) {
    return NextResponse.json(
      { ok: false, error: 'HQ dev API disabled in this environment.' },
      { status: 503 },
    );
  }
  const { productId } = await params;
  const body = await req.json().catch(() => null);
  if (!body || typeof body !== 'object' || !Array.isArray((body as { decisions?: unknown }).decisions)) {
    return NextResponse.json(
      { ok: false, error: 'Body must be { decisions: DecisionPayload[], reviewed_by?: string }' },
      { status: 400 },
    );
  }
  const reviewedBy =
    typeof (body as { reviewed_by?: unknown }).reviewed_by === 'string'
      ? ((body as { reviewed_by: string }).reviewed_by as string)
      : 'hq-dev';
  const now = new Date().toISOString();

  const all = readOverrides();
  const prev = all[productId];
  if (!prev) {
    return NextResponse.json(
      { ok: false, error: 'No override exists for this product. Seed the override before recording image rights.' },
      { status: 404 },
    );
  }
  const prevFile: ImImageRightsFile = prev.image_rights ?? {
    main_url: null,
    decisions: [],
    all_verified: false,
  };
  const byUrl = new Map(prevFile.decisions.map((d) => [d.url, d]));

  const payloads = (body as { decisions: DecisionPayload[] }).decisions;
  for (const p of payloads) {
    const existing = byUrl.get(typeof p.url === 'string' ? p.url : '');
    const r = validateDecision(p, existing);
    if (!r.ok) {
      return NextResponse.json({ ok: false, error: r.error }, { status: 400 });
    }
    const finalDecision: ImImageRightsDecision = {
      ...r.decision,
      reviewed_by: reviewedBy,
      reviewed_at: now,
    };
    byUrl.set(finalDecision.url, finalDecision);
  }

  const decisions = Array.from(byUrl.values());
  const mains = decisions.filter((d) => d.role === 'main');
  const mainUrl = mains[0]?.url ?? null;
  // Enforce single main — if more than one is marked main, reject.
  if (mains.length > 1) {
    return NextResponse.json(
      { ok: false, error: `Only one image may have role=main. Found ${mains.length}.` },
      { status: 400 },
    );
  }

  const nextFile: ImImageRightsFile = {
    main_url: mainUrl,
    decisions,
    all_verified: computeAllVerified(decisions),
  };

  // Keep image_urls in sync so the gallery renders the admin's chosen set.
  // Rules: main first, then galleries in input order, excluded images drop
  // out of the public gallery (but stay in decisions for audit).
  const nextImageUrls = [
    ...(mainUrl ? [mainUrl] : []),
    ...decisions.filter((d) => d.role === 'gallery').map((d) => d.url),
  ];

  const merged = patchOverride(
    productId,
    {
      image_rights: nextFile,
      image_urls: nextImageUrls,
    },
    reviewedBy,
  );

  return NextResponse.json({ ok: true, override: merged });
}
