// src/app/api/hq-dev/products/route.ts
//
// GET /api/hq-dev/products — list every catalogue product with its
// admin overrides applied. Dev-only. In production responds 503.
//
// Governance: this endpoint is part of the HQ product-management POC
// sealed 2026-12-14. Real HQ auth is pending (Workstream A, §44 v1.5
// Activation). Until that lands, the endpoint is gated by NODE_ENV alone.

import { NextResponse } from 'next/server';
import {
  getMergedProducts,
  readOverrides,
} from '@/lib/im-cart/hq-overrides';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

function endpointEnabled(): boolean {
  if (process.env.HQ_DEV_API_ENABLED === 'true') return true;
  return process.env.NODE_ENV !== 'production';
}

export async function GET() {
  if (!endpointEnabled()) {
    return NextResponse.json(
      { ok: false, error: 'HQ dev API disabled in this environment.' },
      { status: 503 },
    );
  }
  const products = getMergedProducts({ includeInactive: true });
  const overrides = readOverrides();
  const rows = products.map((p) => ({
    id: p.id,
    name: p.name,
    sku: p.sku,
    category_slug: p.category_slug,
    stock_status: p.stock_status,
    stock: p.stock,
    price_by_locale: p.price_by_locale,
    hero_image: p.image_urls[0] ?? null,
    image_count: p.image_urls.length,
    is_active: overrides[p.id]?.is_active !== false,
    has_override: !!overrides[p.id],
    updated_at: overrides[p.id]?.updated_at ?? null,
    updated_by: overrides[p.id]?.updated_by ?? null,
  }));
  return NextResponse.json({ ok: true, products: rows });
}
