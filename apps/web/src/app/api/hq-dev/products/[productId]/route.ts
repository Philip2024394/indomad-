// src/app/api/hq-dev/products/[productId]/route.ts
//
// GET    — fetch merged product + raw override
// PATCH  — patch fields on the override (name, description, category,
//          stock, price, variants, image_urls, is_active)
//
// Dev-only; 503 in production. Writes land in
// apps/web/data/hq-product-overrides.json. Changes are audit-logged.

import { NextResponse } from 'next/server';
import {
  getMergedProductById,
  patchOverride,
  readOverrides,
  type ImProductOverride,
} from '@/lib/im-cart/hq-overrides';
import { getCategoryNode } from '@/lib/im-cart/categories';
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

export async function GET(
  _req: Request,
  { params }: { params: Promise<{ productId: string }> },
) {
  if (!endpointEnabled()) return disabledResponse();
  const { productId } = await params;
  const product = getMergedProductById(productId);
  if (!product) {
    return NextResponse.json(
      { ok: false, error: 'Unknown product id.' },
      { status: 404 },
    );
  }
  const overrides = readOverrides();
  return NextResponse.json({
    ok: true,
    product,
    override: overrides[productId] ?? null,
  });
}

// Payload validation: every key is optional, but if present it must match
// the expected shape. Unknown keys are ignored.
function validatePatch(body: unknown): {
  ok: true;
  patch: ImProductOverride;
} | { ok: false; error: string } {
  if (!body || typeof body !== 'object') {
    return { ok: false, error: 'Invalid body.' };
  }
  const b = body as Record<string, unknown>;
  const patch: ImProductOverride = {};

  const strOrErr = (key: keyof ImProductOverride, max: number) => {
    const v = b[key as string];
    if (v === undefined) return null;
    if (typeof v !== 'string' || v.length > max) {
      return `Field "${String(key)}" must be a string ≤ ${max} chars.`;
    }
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    (patch as any)[key] = v;
    return null;
  };

  let err: string | null = null;
  err ||= strOrErr('name', 200);
  err ||= strOrErr('short_description', 1000);
  err ||= strOrErr('long_description', 10_000);
  if (err) return { ok: false, error: err };

  // Owner directive 2026-12-15 — brand/manufacturer attribution. Accepts
  // a non-empty string ≤ 100 chars (admin-confirmed brand) OR null (clears
  // any base-catalogue brand). Empty string is rejected — use null to
  // clear. See feedback_indoniseamade_golden_listing_rule: brand must NOT
  // be inferred from seller shop / marketplace handle.
  if (b.brand !== undefined) {
    if (b.brand === null) {
      patch.brand = null;
    } else if (typeof b.brand !== 'string') {
      return { ok: false, error: 'brand must be a string or null.' };
    } else {
      const trimmed = b.brand.trim();
      if (trimmed.length === 0) {
        return {
          ok: false,
          error: 'brand cannot be an empty string. Send null to clear.',
        };
      }
      if (trimmed.length > 100) {
        return { ok: false, error: 'brand must be ≤ 100 chars.' };
      }
      patch.brand = trimmed;
    }
  }

  if (b.category_slug !== undefined) {
    if (typeof b.category_slug !== 'string') {
      return { ok: false, error: 'category_slug must be a string.' };
    }
    if (!getCategoryNode(b.category_slug)) {
      return {
        ok: false,
        error: `Unknown category_slug: "${b.category_slug}"`,
      };
    }
    patch.category_slug = b.category_slug;
  }

  if (b.stock_status !== undefined) {
    const s = b.stock_status;
    if (s !== 'in_stock' && s !== 'made_to_order' && s !== 'sold_out') {
      return {
        ok: false,
        error: 'stock_status must be one of in_stock | made_to_order | sold_out.',
      };
    }
    patch.stock_status = s;
  }

  if (b.stock !== undefined) {
    const s = b.stock as Record<string, unknown> | null;
    if (!s || typeof s !== 'object') {
      return { ok: false, error: 'stock must be an object.' };
    }
    const basis = s.basis;
    if (
      basis !== 'seller_declared' &&
      basis !== 'independently_verified' &&
      basis !== 'awaiting_supplier_confirmation'
    ) {
      return { ok: false, error: 'Invalid stock.basis.' };
    }
    const count = s.count;
    if (basis === 'awaiting_supplier_confirmation') {
      if (count !== null && count !== undefined) {
        return {
          ok: false,
          error:
            'stock.count MUST be null when basis is awaiting_supplier_confirmation (never fabricate counts).',
        };
      }
      patch.stock = { basis, count: null };
    } else {
      if (
        typeof count !== 'number' ||
        !Number.isInteger(count) ||
        count < 0 ||
        count > 1_000_000
      ) {
        return {
          ok: false,
          error:
            'stock.count must be a non-negative integer ≤ 1,000,000 when basis is seller_declared or independently_verified.',
        };
      }
      patch.stock = { basis, count };
    }
  }

  if (b.price_by_locale !== undefined) {
    const p = b.price_by_locale as Record<string, unknown> | null;
    if (!p || typeof p !== 'object') {
      return { ok: false, error: 'price_by_locale must be an object.' };
    }
    const valid = (entry: unknown): entry is { minor: number; currency: 'GBP' | 'IDR' } => {
      if (!entry || typeof entry !== 'object') return false;
      const e = entry as Record<string, unknown>;
      return (
        typeof e.minor === 'number' &&
        Number.isInteger(e.minor) &&
        e.minor >= 0 &&
        (e.currency === 'GBP' || e.currency === 'IDR')
      );
    };
    if (!valid(p.en) || !valid(p.id)) {
      return {
        ok: false,
        error: 'price_by_locale must have en + id entries { minor: int >= 0, currency: GBP | IDR }.',
      };
    }
    patch.price_by_locale = {
      en: p.en as { minor: number; currency: 'GBP' | 'IDR' },
      id: p.id as { minor: number; currency: 'GBP' | 'IDR' },
    };
  }

  if (b.selling_points !== undefined) {
    if (!Array.isArray(b.selling_points)) {
      return { ok: false, error: 'selling_points must be an array.' };
    }
    if (b.selling_points.length > 3) {
      return { ok: false, error: 'selling_points max 3 entries.' };
    }
    if (
      !b.selling_points.every(
        (s) => typeof s === 'string' && s.length > 0 && s.length <= 80,
      )
    ) {
      return {
        ok: false,
        error: 'Each selling point must be a non-empty string ≤ 80 chars.',
      };
    }
    patch.selling_points = b.selling_points as string[];
  }

  // Owner decision 2026-12-15 — SUPERVISED SELLING-POINT DRAFTS.
  // Admin UI PATCHes the full draft list on each save (approve/edit/
  // reject toggles the per-row `status` client-side; we persist the
  // whole list so the audit diff is clean).
  if (b.selling_points_draft !== undefined) {
    if (!Array.isArray(b.selling_points_draft)) {
      return { ok: false, error: 'selling_points_draft must be an array.' };
    }
    if (b.selling_points_draft.length > 6) {
      return { ok: false, error: 'selling_points_draft max 6 entries.' };
    }
    const allOk = b.selling_points_draft.every((d) => {
      if (!d || typeof d !== 'object') return false;
      const r = d as Record<string, unknown>;
      return (
        typeof r.id === 'string' &&
        r.id.length > 0 &&
        r.id.length <= 32 &&
        typeof r.text === 'string' &&
        r.text.length > 0 &&
        r.text.length <= 240 &&
        ['pending', 'approved', 'rejected', 'edited'].includes(r.status as string) &&
        Array.isArray(r.evidence) &&
        (r.evidence as unknown[]).every((e) => typeof e === 'string' && e.length <= 64)
      );
    });
    if (!allOk) {
      return {
        ok: false,
        error: 'Each selling_points_draft row must be {id,text,status,evidence[]}.',
      };
    }
    patch.selling_points_draft = b.selling_points_draft as ImProductOverride['selling_points_draft'];
  }

  if (b.image_urls !== undefined) {
    if (!Array.isArray(b.image_urls)) {
      return { ok: false, error: 'image_urls must be an array.' };
    }
    if (b.image_urls.length > 10) {
      return { ok: false, error: 'image_urls max 10 entries.' };
    }
    if (!b.image_urls.every((u) => typeof u === 'string' && u.length < 1000)) {
      return { ok: false, error: 'image_urls entries must be strings.' };
    }
    patch.image_urls = b.image_urls as string[];
  }

  if (b.image_history !== undefined) {
    if (!Array.isArray(b.image_history)) {
      return { ok: false, error: 'image_history must be an array.' };
    }
    if (b.image_history.length > 100) {
      return { ok: false, error: 'image_history max 100 entries.' };
    }
    const ok = b.image_history.every((e) => {
      if (!e || typeof e !== 'object') return false;
      const r = e as Record<string, unknown>;
      return (
        typeof r.url === 'string' &&
        r.url.length < 1000 &&
        typeof r.original_url === 'string' &&
        r.original_url.length < 1000 &&
        typeof r.saved_at === 'string' &&
        r.saved_at.length < 64 &&
        typeof r.saved_by === 'string' &&
        r.saved_by.length < 128
      );
    });
    if (!ok) {
      return {
        ok: false,
        error:
          'image_history entries must be { url, original_url, saved_at, saved_by } string objects.',
      };
    }
    patch.image_history = b.image_history as NonNullable<ImProductOverride['image_history']>;
  }

  if (b.variants !== undefined) {
    // Minimal shape check — defer to the catalogue runtime integrity
    // check which fires on first module re-read. We accept the object
    // as-is here; a malformed variants block will surface on the next
    // page render rather than silently persisting.
    patch.variants = b.variants as ImProductOverride['variants'];
  }

  if (b.is_active !== undefined) {
    if (typeof b.is_active !== 'boolean') {
      return { ok: false, error: 'is_active must be a boolean.' };
    }
    patch.is_active = b.is_active;
  }

  // Price-capture fields (owner directive 2026-12-14, PRICE RECOVERY).
  // Only the simple fields land here; the full audit chain
  // (`price_audit`) is written server-side by the capture-price
  // endpoint so client input cannot bypass `computePriceFromIdr`.
  if (b.price_basis !== undefined) {
    const pb = b.price_basis;
    if (
      pb !== 'prototype_mock' &&
      pb !== 'indicative_reference' &&
      pb !== 'supplier_confirmed'
    ) {
      return {
        ok: false,
        error:
          'price_basis must be prototype_mock | indicative_reference | supplier_confirmed.',
      };
    }
    patch.price_basis = pb;
  }
  if (b.price_note !== undefined) {
    if (typeof b.price_note !== 'string' || b.price_note.length > 500) {
      return { ok: false, error: 'price_note must be a string ≤ 500 chars.' };
    }
    patch.price_note = b.price_note;
  }
  if (b.is_research_sample !== undefined) {
    if (typeof b.is_research_sample !== 'boolean') {
      return { ok: false, error: 'is_research_sample must be a boolean.' };
    }
    patch.is_research_sample = b.is_research_sample;
  }

  // ─────────────────────────────────────────────────────────────────────
  // Freight Data Foundation Gate 1 (owner-sealed 2026-12-15).
  //
  // Measurement trios — STRICT for any patch that touches the trio.
  // Weight trio    = { weight_grams, weight_basis, weight_scope }
  // Dimension trio = { dimensions_cm, dim_basis, dim_scope }
  //
  // Rules (mirrors the stock.basis + count atomic rule above):
  //   - If ANY member of a trio is present, ALL THREE must be present.
  //   - A trio may be CLEARED by setting all three members to null in
  //     the same patch.
  //   - A trio may be SET by providing valid values for all three.
  //   - Partial sets / mixed null+value / unknown basis/scope → 400.
  //   - Bounds (owner decision 2026-12-15): weight_grams integer in
  //     [0, 100_000]; each dimension finite number in (0, 500].
  //   - UNCONFIRMED is a DERIVED UI state (non-null value + null basis
  //     for legacy data). It can never be WRITTEN through this path —
  //     that would silently upgrade legacy records to false provenance.
  // ─────────────────────────────────────────────────────────────────────
  const BASIS_VALUES = ['supplier_declared', 'researcher_estimated', 'physically_verified'] as const;
  const SCOPE_VALUES = ['product_only', 'packed_shipping'] as const;
  const isBasis = (v: unknown): v is (typeof BASIS_VALUES)[number] =>
    typeof v === 'string' && (BASIS_VALUES as readonly string[]).includes(v);
  const isScope = (v: unknown): v is (typeof SCOPE_VALUES)[number] =>
    typeof v === 'string' && (SCOPE_VALUES as readonly string[]).includes(v);

  const weightTrioTouched =
    b.weight_grams !== undefined ||
    b.weight_basis !== undefined ||
    b.weight_scope !== undefined;
  if (weightTrioTouched) {
    if (
      b.weight_grams === undefined ||
      b.weight_basis === undefined ||
      b.weight_scope === undefined
    ) {
      return {
        ok: false,
        error:
          'Weight trio is atomic: weight_grams, weight_basis and weight_scope must be supplied together (all three null to clear, or all three set).',
      };
    }
    const allNull =
      b.weight_grams === null && b.weight_basis === null && b.weight_scope === null;
    if (allNull) {
      patch.weight_grams = null;
      patch.weight_basis = null;
      patch.weight_scope = null;
    } else {
      if (
        typeof b.weight_grams !== 'number' ||
        !Number.isInteger(b.weight_grams) ||
        b.weight_grams < 0 ||
        b.weight_grams > 100_000
      ) {
        return {
          ok: false,
          error: 'weight_grams must be an integer in [0, 100000] (grams).',
        };
      }
      if (!isBasis(b.weight_basis)) {
        return {
          ok: false,
          error:
            'weight_basis must be supplier_declared | researcher_estimated | physically_verified.',
        };
      }
      if (!isScope(b.weight_scope)) {
        return {
          ok: false,
          error: 'weight_scope must be product_only | packed_shipping.',
        };
      }
      patch.weight_grams = b.weight_grams;
      patch.weight_basis = b.weight_basis;
      patch.weight_scope = b.weight_scope;
    }
  }

  const dimTrioTouched =
    b.dimensions_cm !== undefined ||
    b.dim_basis !== undefined ||
    b.dim_scope !== undefined;
  if (dimTrioTouched) {
    if (
      b.dimensions_cm === undefined ||
      b.dim_basis === undefined ||
      b.dim_scope === undefined
    ) {
      return {
        ok: false,
        error:
          'Dimension trio is atomic: dimensions_cm, dim_basis and dim_scope must be supplied together (all three null to clear, or all three set).',
      };
    }
    const allNull =
      b.dimensions_cm === null && b.dim_basis === null && b.dim_scope === null;
    if (allNull) {
      patch.dimensions_cm = null;
      patch.dim_basis = null;
      patch.dim_scope = null;
    } else {
      const d = b.dimensions_cm as Record<string, unknown> | null;
      if (!d || typeof d !== 'object') {
        return {
          ok: false,
          error: 'dimensions_cm must be an object { length, width, height } in cm.',
        };
      }
      const validDim = (x: unknown): x is number =>
        typeof x === 'number' && Number.isFinite(x) && x > 0 && x <= 500;
      if (!validDim(d.length) || !validDim(d.width) || !validDim(d.height)) {
        return {
          ok: false,
          error:
            'dimensions_cm.length, .width, .height must each be finite numbers in (0, 500] cm.',
        };
      }
      if (!isBasis(b.dim_basis)) {
        return {
          ok: false,
          error:
            'dim_basis must be supplier_declared | researcher_estimated | physically_verified.',
        };
      }
      if (!isScope(b.dim_scope)) {
        return {
          ok: false,
          error: 'dim_scope must be product_only | packed_shipping.',
        };
      }
      patch.dimensions_cm = {
        length: d.length as number,
        width: d.width as number,
        height: d.height as number,
      };
      patch.dim_basis = b.dim_basis;
      patch.dim_scope = b.dim_scope;
    }
  }

  if (Object.keys(patch).length === 0) {
    return { ok: false, error: 'No valid fields provided.' };
  }
  return { ok: true, patch };
}

export async function PATCH(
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
  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json(
      { ok: false, error: 'Invalid JSON body.' },
      { status: 400 },
    );
  }
  const v = validatePatch(body);
  if (!v.ok) return NextResponse.json(v, { status: 400 });

  // ─────────────────────────────────────────────────────────────────────
  // Publication gate (owner-sealed 2026-12-14).
  // A product cannot be activated for customer-facing publication unless
  // it has at least one valid image. We compute the would-be final
  // image_urls by overlaying the patch on the current merged view and
  // reject the request if the result is empty.
  // ─────────────────────────────────────────────────────────────────────
  if (v.patch.is_active === true) {
    const current = getMergedProductById(productId);
    const effectiveImages =
      v.patch.image_urls !== undefined
        ? v.patch.image_urls
        : (current?.image_urls ?? []);
    const hasImage = effectiveImages.some(
      (u) => typeof u === 'string' && u.trim().length > 0,
    );
    if (!hasImage) {
      return NextResponse.json(
        {
          ok: false,
          error:
            'Publication blocked: a product must have at least one image before it can be activated. Upload or select a main image in HQ, then try again.',
          code: 'IMAGE_REQUIRED_FOR_PUBLICATION',
        },
        { status: 400 },
      );
    }
  }

  // Resolve updated_by from an optional header. Real auth lives in
  // Workstream A — until then, log whatever the UI claims.
  const updatedBy =
    (req.headers.get('x-hq-dev-user') || 'hq-dev').slice(0, 64);

  const override = patchOverride(productId, v.patch, updatedBy);
  const merged = getMergedProductById(productId);
  return NextResponse.json({ ok: true, override, product: merged });
}
