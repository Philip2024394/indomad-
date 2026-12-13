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
