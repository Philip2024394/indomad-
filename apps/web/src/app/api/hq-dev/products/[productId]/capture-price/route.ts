// src/app/api/hq-dev/products/[productId]/capture-price/route.ts
//
// ─────────────────────────────────────────────────────────────────────
// HQ · Price capture endpoint (owner directive 2026-12-14, EXECUTION —
// FIX PRODUCT DESCRIPTIONS AND PRICE RECOVERY).
//
// POST { original_idr, source_url, source_product_id, source_variant_id?,
//        captured_by?, is_research_sample? }
//
// → computes the audit chain server-side via computePriceFromIdr, then
//   persists `price_by_locale` + `price_audit` + `price_basis=
//   indicative_reference` + `price_note` onto the override.
//
// Why a dedicated endpoint (not an extension of PATCH /route.ts):
//   - The owner-sealed invariant is that +10% and ÷200 happen in exactly
//     one place (`price-audit.ts`). If PATCH accepted `price_audit`
//     directly, a client could write an inconsistent audit (e.g. an
//     `idr_final` that does not equal round(original_idr × 1.10)) and
//     the invariant would silently drift. By requiring callers to post
//     ONLY `original_idr`, the server computes the audit, the invariant
//     is enforced structurally.
//   - This endpoint never writes a confirmed price; `verification_status`
//     is always `source_observed`. A separate "mark-supplier-confirmed"
//     flow must handle the supplier-confirmation transition and is not
//     part of this capture path.
//
// Dev-only; 503 in production. Writes land in
// apps/web/data/hq-product-overrides.json. Changes are audit-logged by
// patchOverride.
// ─────────────────────────────────────────────────────────────────────

import { NextResponse } from 'next/server';
import {
  patchOverride,
  getMergedProductById,
  type ImProductOverride,
} from '@/lib/im-cart/hq-overrides';
import { computePriceFromIdr } from '@/lib/im-cart/price-audit';
import { IM_MOCK_PRODUCTS } from '@/lib/im-cart/mock-catalogue';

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

type CapturePriceBody = {
  original_idr: unknown;
  source_url: unknown;
  source_product_id: unknown;
  source_variant_id?: unknown;
  captured_by?: unknown;
  is_research_sample?: unknown;
};

export async function POST(
  req: Request,
  { params }: { params: Promise<{ productId: string }> },
) {
  if (!endpointEnabled()) return disabledResponse();
  const { productId } = await params;
  if (!IM_MOCK_PRODUCTS.some((p) => p.id === productId)) {
    return NextResponse.json(
      { ok: false, error: 'Unknown product id.' },
      { status: 404 },
    );
  }

  let body: CapturePriceBody;
  try {
    body = (await req.json()) as CapturePriceBody;
  } catch {
    return NextResponse.json(
      { ok: false, error: 'Invalid JSON body.' },
      { status: 400 },
    );
  }

  // Normalise + light input validation. The canonical validation lives
  // inside computePriceFromIdr — we only trim here so the error surface
  // is helpful.
  if (typeof body.source_url !== 'string' || body.source_url.length > 500) {
    return NextResponse.json(
      { ok: false, error: 'source_url required (≤ 500 chars).' },
      { status: 400 },
    );
  }
  if (
    typeof body.source_product_id !== 'string' ||
    body.source_product_id.length > 128
  ) {
    return NextResponse.json(
      { ok: false, error: 'source_product_id required (≤ 128 chars).' },
      { status: 400 },
    );
  }
  if (typeof body.original_idr !== 'number') {
    return NextResponse.json(
      { ok: false, error: 'original_idr must be a number (IDR, integer).' },
      { status: 400 },
    );
  }
  const svid =
    typeof body.source_variant_id === 'string' && body.source_variant_id.length
      ? body.source_variant_id.slice(0, 128)
      : null;
  const capturedBy =
    typeof body.captured_by === 'string' && body.captured_by.length
      ? body.captured_by.slice(0, 64)
      : (req.headers.get('x-hq-dev-user') || 'hq-manual').slice(0, 64);
  const researchSample =
    body.is_research_sample === undefined
      ? undefined
      : body.is_research_sample === true;

  // Canonical capture math.
  const result = computePriceFromIdr({
    original_idr: body.original_idr,
    source_url: body.source_url,
    source_product_id: body.source_product_id,
    source_variant_id: svid,
    captured_by: capturedBy,
  });
  if (!result.ok) {
    return NextResponse.json({ ok: false, error: result.error }, { status: 400 });
  }

  // Build the override patch. We write:
  //   - price_by_locale   → the ready-to-render EN + ID price pair
  //   - price_audit       → full chain (original_idr, conversion, margin)
  //   - price_basis       → indicative_reference (owner-sealed: Shopee-
  //                         observed is never confirmed wholesale)
  //   - price_note        → short caveat shown next to the figure
  //   - is_research_sample → if the caller passed true/false; omitted
  //                         otherwise so a prior override is unchanged
  const captured_at = result.audit.captured_at.slice(0, 10); // YYYY-MM-DD
  const patch: ImProductOverride = {
    price_by_locale: result.price_by_locale,
    price_audit: result.audit,
    price_basis: 'indicative_reference',
    price_note: `Indicative price observed on source ${captured_at}; awaiting supplier confirmation.`,
  };
  if (researchSample !== undefined) {
    patch.is_research_sample = researchSample;
  }

  patchOverride(productId, patch, capturedBy);
  const merged = getMergedProductById(productId);
  return NextResponse.json({
    ok: true,
    audit: result.audit,
    price_by_locale: result.price_by_locale,
    product: merged,
  });
}
