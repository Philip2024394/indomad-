// src/lib/im-factory/build-mock-gallery-tiles.ts
//
// ─────────────────────────────────────────────────────────────────────────
// Owner authorisation 2026-12-15 — FACTORY GALLERY MOCK TILES.
//
// When a factory record has no `associated_product_ids` yet, the
// Pinterest-style gallery on the factory profile synthesises
// demonstration tiles so the layout is populated and a customer can
// see what the gallery will look like once HQ links real products.
//
// The honesty doctrine still applies: these tiles carry
// `price_basis: 'prototype_mock'` so the price-display layer renders
// "Price on request" instead of inventing a figure. The tile `id`
// points at the long-standing `mock-01` teak-dining-table demo
// product so clicking a tile lands on a real product detail page
// (`/find-products/mock-01`) — the gallery flow is end-to-end even
// when the factory itself has no linked products.
//
// Keeping this pure (no React, no Next.js) makes the invariant
// testable without rendering.
// ─────────────────────────────────────────────────────────────────────────

import type { ImMockFactory } from './types';
import type { AssociatedProductTile } from './resolve-associated-products';

/** The real catalogue id the mock tiles point at. Must be a product
 *  that exists on `/find-products/[id]` so the click-through works. */
const MOCK_DEMO_PRODUCT_ID = 'mock-01';

/**
 * Pleasant deterministic tint for the placeholder image panel. We do
 * NOT invent product photography — the tile shows a gradient block
 * labelled with the product-manufactured name.
 */
const PLACEHOLDER_TINTS: ReadonlyArray<string> = [
  'from-amber-900/70 to-slate-900',
  'from-emerald-900/70 to-slate-900',
  'from-sky-900/70 to-slate-900',
  'from-indigo-900/70 to-slate-900',
  'from-rose-900/70 to-slate-900',
  'from-stone-800/70 to-slate-900',
];

export interface MockGalleryTile extends AssociatedProductTile {
  /** True for every tile built here — lets the renderer apply the
   *  Pinterest placeholder styling and disable the Ask-Seller button
   *  without re-deriving honesty state. */
  readonly is_mock_placeholder: true;
  /** Tailwind gradient to use on the placeholder image panel. */
  readonly placeholder_tint: string;
  /** Portrait / square / landscape aspect ratio for Pinterest-style
   *  masonry heights. CSS value, suitable for `style={{ aspectRatio }}`. */
  readonly aspect_ratio: '3 / 4' | '4 / 5' | '1 / 1' | '4 / 3';
}

const ASPECTS: ReadonlyArray<MockGalleryTile['aspect_ratio']> = [
  '3 / 4',
  '4 / 5',
  '1 / 1',
  '4 / 3',
  '3 / 4',
  '1 / 1',
];

/**
 * Build a Pinterest-grid-ready tile list for a factory that has no
 * real associated products yet. One tile per entry in
 * `factory.products_manufactured`, capped at 6 so the gallery stays
 * scannable on mobile. Tile names reuse the product-manufactured
 * string; the description falls back to the factory short_description
 * (two-line clamp is applied by the renderer).
 *
 * Returns an empty array when the factory did not declare any
 * products_manufactured — the renderer then shows the explanatory
 * "no products associated" copy rather than a useless empty gallery.
 */
export function buildMockGalleryTiles(
  factory: Pick<
    ImMockFactory,
    'products_manufactured' | 'short_description' | 'manufacturing_categories'
  >,
): ReadonlyArray<MockGalleryTile> {
  const names = factory.products_manufactured.slice(0, 6);
  return names.map((productName, index): MockGalleryTile => ({
    id: MOCK_DEMO_PRODUCT_ID,
    name: productName,
    short_description: factory.short_description,
    image_url: null,
    category_slug:
      factory.manufacturing_categories[0]?.toLowerCase() ??
      'furniture-and-interior',
    price_minor_en: 0,
    currency_en: 'GBP',
    price_basis: 'prototype_mock',
    is_mock: true,
    is_research_sample: false,
    // Mock placeholders are intentionally non-addable — quick-add is
    // gated on price_basis==='supplier_confirmed' AND these fields
    // being truthy. We still fill them to satisfy the shared type.
    supplier_opaque_id: '',
    supplier_display_name: '',
    weight_grams: null,
    is_mock_placeholder: true,
    placeholder_tint:
      PLACEHOLDER_TINTS[index % PLACEHOLDER_TINTS.length] ??
      PLACEHOLDER_TINTS[0]!,
    aspect_ratio: ASPECTS[index % ASPECTS.length] ?? '1 / 1',
  }));
}
