// src/app/api/hq-dev/products/[productId]/image-review/route.ts
//
// GET   — read the merged image-review record + download manifest view
// PATCH — update decisions, main selection, rights status, flags
//
// Dev-only; 503 in production. Writes to apps/web/data/hq-image-review.json
// and appends audit entries.
//
// PATCH body (all keys optional, at least one required):
//   {
//     per_image?: { "<idx>": { accepted?: bool, rejected?: bool,
//                              warnings?: string[], notes?: string|null } },
//     main?: null | { kind: "original", idx: number }
//                  | { kind: "replacement", id: string },
//     rights_status?: "UNVERIFIED" | "EVIDENCE_PENDING" | "VERIFIED",
//     rights_evidence_notes?: string | null,
//     counterfeit_flag?: bool,
//     counterfeit_notes?: string | null,
//     spec_concerns?: string | null,
//     brand_identity_concerns?: string | null,
//     action?: "restore-original"      // special: wipe decisions + replacements
//   }
//
// Validation highlights:
//   - idx must match an existing original image for the product.
//   - A single image cannot be both accepted and rejected.
//   - VERIFIED rights requires non-empty rights_evidence_notes
//     (NEVER promoted without evidence recorded).
//   - main=original requires the idx not to be rejected.
//   - main=replacement requires the id to exist in review.replacements.

import { NextResponse } from 'next/server';
import fs from 'node:fs';
import path from 'node:path';
import { IM_MOCK_PRODUCTS } from '@/lib/im-cart/mock-catalogue';
import {
  getProductReview,
  patchImageDecision,
  patchProductReview,
  restoreProductOriginal,
  resolveLibraryRoot,
  type ImImageWarning,
  type ImImageRightsStatus,
  type ImMainImageRef,
  type ImProductImageReview,
  RIGHTS_STATUS_VALUES,
  IMAGE_WARNING_VALUES,
} from '@/lib/im-cart/hq-image-review';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

function endpointEnabled(): boolean {
  if (process.env.HQ_DEV_API_ENABLED === 'true') return true;
  return process.env.NODE_ENV !== 'production';
}

function disabled() {
  return NextResponse.json(
    { ok: false, error: 'HQ dev API disabled in this environment.' },
    { status: 503 },
  );
}

type LibraryManifestItem = {
  slug: string;
  idx: number;
  source_url: string;
  local_path_relative: string;
  download_ok: boolean;
  bytes: number | null;
  width: number | null;
  height: number | null;
  md5: string | null;
  phash_hex: string | null;
};

type LibraryManifest = { items: LibraryManifestItem[] };

function loadManifestForProduct(slug: string): LibraryManifestItem[] {
  try {
    const p = path.join(resolveLibraryRoot(), '_manifest.json');
    const file = JSON.parse(fs.readFileSync(p, 'utf8')) as LibraryManifest;
    return file.items.filter((it) => it.slug === slug);
  } catch {
    return [];
  }
}

export async function GET(
  _req: Request,
  { params }: { params: Promise<{ productId: string }> },
) {
  if (!endpointEnabled()) return disabled();
  const { productId } = await params;
  const product = IM_MOCK_PRODUCTS.find((p) => p.id === productId);
  if (!product) {
    return NextResponse.json(
      { ok: false, error: 'Unknown product id.' },
      { status: 404 },
    );
  }
  const review = getProductReview(productId);
  const originals = loadManifestForProduct(productId);
  return NextResponse.json({
    ok: true,
    product_id: productId,
    originals,
    review,
  });
}

function validateWarnings(
  w: unknown,
): { ok: true; value: ImImageWarning[] } | { ok: false; error: string } {
  if (!Array.isArray(w)) {
    return { ok: false, error: 'warnings must be an array.' };
  }
  const out: ImImageWarning[] = [];
  for (const v of w) {
    if (
      typeof v !== 'string' ||
      !IMAGE_WARNING_VALUES.includes(v as ImImageWarning)
    ) {
      return {
        ok: false,
        error: `Invalid warning "${String(v)}". Allowed: ${IMAGE_WARNING_VALUES.join(', ')}.`,
      };
    }
    if (!out.includes(v as ImImageWarning)) out.push(v as ImImageWarning);
  }
  return { ok: true, value: out };
}

export async function PATCH(
  req: Request,
  { params }: { params: Promise<{ productId: string }> },
) {
  if (!endpointEnabled()) return disabled();
  const { productId } = await params;
  const product = IM_MOCK_PRODUCTS.find((p) => p.id === productId);
  if (!product) {
    return NextResponse.json(
      { ok: false, error: 'Unknown product id.' },
      { status: 404 },
    );
  }

  let body: Record<string, unknown>;
  try {
    body = (await req.json()) as Record<string, unknown>;
  } catch {
    return NextResponse.json(
      { ok: false, error: 'Invalid JSON body.' },
      { status: 400 },
    );
  }

  const updatedBy = (req.headers.get('x-hq-dev-user') || 'hq-dev').slice(0, 64);

  // Special action: restore-original.
  if (body.action === 'restore-original') {
    const review = restoreProductOriginal(productId, updatedBy);
    return NextResponse.json({ ok: true, review });
  }

  const originals = loadManifestForProduct(productId);
  const originalIdxs = new Set(originals.map((o) => o.idx));
  const current = getProductReview(productId);

  // Collect changes into a single patchProductReview call at the end so
  // the update is atomic.
  const patch: Partial<ImProductImageReview> = {};
  let decisionsPatch: Record<string, ImProductImageReview['decisions'][string]> = {};

  // Per-image decisions.
  if (body.per_image !== undefined) {
    if (!body.per_image || typeof body.per_image !== 'object') {
      return NextResponse.json(
        { ok: false, error: 'per_image must be an object.' },
        { status: 400 },
      );
    }
    for (const [key, raw] of Object.entries(
      body.per_image as Record<string, unknown>,
    )) {
      const idx = Number.parseInt(key, 10);
      if (!Number.isInteger(idx) || !originalIdxs.has(idx)) {
        return NextResponse.json(
          { ok: false, error: `per_image key "${key}" is not a valid original idx.` },
          { status: 400 },
        );
      }
      const r = (raw ?? {}) as Record<string, unknown>;
      const prev =
        current.decisions[String(idx)] ?? {
          accepted: false,
          rejected: false,
          warnings: [],
          notes: null,
        };
      const next = { ...prev };
      if (r.accepted !== undefined) {
        if (typeof r.accepted !== 'boolean') {
          return NextResponse.json(
            { ok: false, error: `accepted for idx ${idx} must be boolean.` },
            { status: 400 },
          );
        }
        next.accepted = r.accepted;
        if (r.accepted) next.rejected = false;
      }
      if (r.rejected !== undefined) {
        if (typeof r.rejected !== 'boolean') {
          return NextResponse.json(
            { ok: false, error: `rejected for idx ${idx} must be boolean.` },
            { status: 400 },
          );
        }
        next.rejected = r.rejected;
        if (r.rejected) next.accepted = false;
      }
      if (r.warnings !== undefined) {
        const v = validateWarnings(r.warnings);
        if (!v.ok) return NextResponse.json({ ok: false, error: v.error }, { status: 400 });
        next.warnings = v.value;
      }
      if (r.notes !== undefined) {
        if (r.notes !== null && (typeof r.notes !== 'string' || r.notes.length > 2000)) {
          return NextResponse.json(
            { ok: false, error: `notes for idx ${idx} must be a string ≤ 2000 chars or null.` },
            { status: 400 },
          );
        }
        next.notes = r.notes as string | null;
      }
      decisionsPatch[String(idx)] = next;
    }
  }

  // Main selection.
  if (body.main !== undefined) {
    const m = body.main as ImMainImageRef;
    if (m === null) {
      patch.main = null;
    } else if (
      m &&
      typeof m === 'object' &&
      (m as { kind?: unknown }).kind === 'original' &&
      typeof (m as { idx?: unknown }).idx === 'number'
    ) {
      const idx = (m as { idx: number }).idx;
      if (!originalIdxs.has(idx)) {
        return NextResponse.json(
          { ok: false, error: `main.idx ${idx} does not exist for this product.` },
          { status: 400 },
        );
      }
      // Reject-vs-main sanity: if the admin is marking main AND rejecting the same idx
      // in this patch, we honour the main selection and clear the rejection.
      const effectiveDecision =
        decisionsPatch[String(idx)] ?? current.decisions[String(idx)];
      if (effectiveDecision?.rejected) {
        return NextResponse.json(
          {
            ok: false,
            error: `idx ${idx} is marked rejected. Un-reject it before setting as main.`,
          },
          { status: 400 },
        );
      }
      patch.main = { kind: 'original', idx };
    } else if (
      m &&
      typeof m === 'object' &&
      (m as { kind?: unknown }).kind === 'replacement' &&
      typeof (m as { id?: unknown }).id === 'string'
    ) {
      const id = (m as { id: string }).id;
      const hit = current.replacements.find((r) => r.id === id);
      if (!hit) {
        return NextResponse.json(
          { ok: false, error: `No replacement with id ${id}.` },
          { status: 400 },
        );
      }
      patch.main = { kind: 'replacement', id };
    } else {
      return NextResponse.json(
        { ok: false, error: 'Invalid main selector.' },
        { status: 400 },
      );
    }
  }

  // Rights status.
  let newRightsStatus: ImImageRightsStatus | undefined;
  if (body.rights_status !== undefined) {
    const rs = body.rights_status;
    if (
      typeof rs !== 'string' ||
      !RIGHTS_STATUS_VALUES.includes(rs as ImImageRightsStatus)
    ) {
      return NextResponse.json(
        {
          ok: false,
          error: `rights_status must be one of ${RIGHTS_STATUS_VALUES.join(' | ')}.`,
        },
        { status: 400 },
      );
    }
    newRightsStatus = rs as ImImageRightsStatus;
    patch.rights_status = newRightsStatus;
  }

  // Rights evidence notes.
  let newEvidence: string | null | undefined;
  if (body.rights_evidence_notes !== undefined) {
    const n = body.rights_evidence_notes;
    if (n !== null && (typeof n !== 'string' || n.length > 4000)) {
      return NextResponse.json(
        { ok: false, error: 'rights_evidence_notes must be string ≤ 4000 or null.' },
        { status: 400 },
      );
    }
    newEvidence = n as string | null;
    patch.rights_evidence_notes = newEvidence;
  }

  // Cross-check: VERIFIED requires evidence notes. Never promote blind.
  {
    const effectiveStatus = newRightsStatus ?? current.rights_status;
    const effectiveEvidence =
      newEvidence !== undefined ? newEvidence : current.rights_evidence_notes;
    if (
      effectiveStatus === 'VERIFIED' &&
      (!effectiveEvidence || !effectiveEvidence.trim())
    ) {
      return NextResponse.json(
        {
          ok: false,
          error:
            'rights_status VERIFIED requires non-empty rights_evidence_notes. Record what evidence was received (e.g. email from supplier, written licence) and from whom.',
          code: 'RIGHTS_EVIDENCE_REQUIRED',
        },
        { status: 400 },
      );
    }
  }

  if (body.counterfeit_flag !== undefined) {
    if (typeof body.counterfeit_flag !== 'boolean') {
      return NextResponse.json(
        { ok: false, error: 'counterfeit_flag must be boolean.' },
        { status: 400 },
      );
    }
    patch.counterfeit_flag = body.counterfeit_flag;
  }
  for (const field of [
    'counterfeit_notes',
    'spec_concerns',
    'brand_identity_concerns',
  ] as const) {
    if (body[field] !== undefined) {
      const v = body[field];
      if (v !== null && (typeof v !== 'string' || v.length > 4000)) {
        return NextResponse.json(
          { ok: false, error: `${field} must be string ≤ 4000 or null.` },
          { status: 400 },
        );
      }
      patch[field] = v as string | null;
    }
  }

  if (Object.keys(decisionsPatch).length > 0) patch.decisions = decisionsPatch;

  if (Object.keys(patch).length === 0) {
    return NextResponse.json(
      { ok: false, error: 'No valid fields to update.' },
      { status: 400 },
    );
  }

  // Actually write — use patchImageDecision helper if only one decision
  // was patched (it has nicer audit text), else patchProductReview.
  let review: ImProductImageReview;
  if (
    Object.keys(decisionsPatch).length === 1 &&
    Object.keys(patch).length === 1
  ) {
    const [idxStr] = Object.keys(decisionsPatch);
    try {
      review = patchImageDecision(
        productId,
        Number.parseInt(idxStr!, 10),
        decisionsPatch[idxStr!]!,
        updatedBy,
      );
    } catch (err) {
      return NextResponse.json(
        { ok: false, error: (err as Error).message },
        { status: 400 },
      );
    }
  } else {
    review = patchProductReview(productId, patch, updatedBy, 'image-review-patch');
  }

  return NextResponse.json({ ok: true, review });
}
