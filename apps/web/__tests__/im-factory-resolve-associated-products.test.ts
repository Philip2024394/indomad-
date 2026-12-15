// __tests__/im-factory-resolve-associated-products.test.ts
//
// Owner authorisation 2026-12-15 — SHARED PRODUCT DISCOVERY.
//
// Pins the visibility invariant on the factory gallery resolver:
//   1. A factory gallery MUST only show products a customer could
//      reach via `/find-products/[id]` from the main directory.
//   2. Hidden / unpublished / ineligible rows are OMITTED (the
//      injected public lookup returns null → skipped).
//   3. Unknown ids are skipped silently (stale associations cannot
//      crash the factory page).
//   4. Removing an id from the association list is the mechanism for
//      removing a product from a gallery — the canonical product
//      record is never touched.
//   5. The display tile mirrors the shape the main product directory
//      uses: id / name / short_description / first image / category.

import { describe, expect, it } from 'vitest';
import { resolveAssociatedProducts } from '@/lib/im-factory/resolve-associated-products';
import type { ImMockProduct } from '@/lib/im-cart/mock-catalogue';

function mkProduct(overrides: Partial<ImMockProduct> & { id: string }): ImMockProduct {
  // The real ImMockProduct has many required fields; we cast through
  // `unknown` because the resolver only reads a small set of fields.
  // This keeps the test focused on the invariant without fabricating
  // a 300-line fixture. The cast is quarantined to this helper.
  return {
    id: overrides.id,
    name: overrides.name ?? 'Test product',
    short_description: overrides.short_description ?? 'desc',
    image_urls: overrides.image_urls ?? ['https://example.com/a.jpg'],
    category_slug: overrides.category_slug ?? 'furniture-and-interior',
    price_by_locale: overrides.price_by_locale ?? {
      en: { minor: 1200, currency: 'GBP' },
      id: { minor: 240000, currency: 'IDR' },
    },
    price_basis: overrides.price_basis,
    is_research_sample: overrides.is_research_sample,
    is_mock: overrides.is_mock,
  } as unknown as ImMockProduct;
}

describe('resolveAssociatedProducts · visibility gate', () => {
  it('includes products the public lookup resolves', () => {
    const tiles = resolveAssociatedProducts({
      ids: ['p1', 'p2'],
      public_lookup: (id) =>
        id === 'p1' || id === 'p2' ? mkProduct({ id, name: `Product ${id}` }) : null,
    });
    expect(tiles.map((t) => t.id)).toEqual(['p1', 'p2']);
    expect(tiles[0]!.name).toBe('Product p1');
  });

  it('omits hidden / unpublished products (lookup returns null)', () => {
    const tiles = resolveAssociatedProducts({
      ids: ['visible', 'hidden'],
      public_lookup: (id) => (id === 'visible' ? mkProduct({ id }) : null),
    });
    expect(tiles.map((t) => t.id)).toEqual(['visible']);
  });

  it('skips unknown ids without throwing', () => {
    const tiles = resolveAssociatedProducts({
      ids: ['known', 'never-existed', 'also-unknown'],
      public_lookup: (id) => (id === 'known' ? mkProduct({ id }) : null),
    });
    expect(tiles).toHaveLength(1);
    expect(tiles[0]!.id).toBe('known');
  });

  it('removing an id from the association list drops its tile — the canonical product record is untouched', () => {
    // Before HQ removes the association: the id is present and resolves.
    const beforeRemoval = resolveAssociatedProducts({
      ids: ['p1', 'p2'],
      public_lookup: (id) => mkProduct({ id }),
    });
    expect(beforeRemoval.map((t) => t.id)).toEqual(['p1', 'p2']);
    // After HQ removes `p2` from associated_product_ids: the lookup
    // can STILL resolve p2 (it is a canonical, publicly visible
    // product) — but p2 is no longer in the list, so it does not
    // appear in this gallery. This simulates the "remove from factory
    // but don't delete the product" path.
    const afterRemoval = resolveAssociatedProducts({
      ids: ['p1'],
      public_lookup: (id) => mkProduct({ id }),
    });
    expect(afterRemoval.map((t) => t.id)).toEqual(['p1']);
  });

  it('preserves order of the association list', () => {
    const tiles = resolveAssociatedProducts({
      ids: ['c', 'a', 'b'],
      public_lookup: (id) => mkProduct({ id }),
    });
    expect(tiles.map((t) => t.id)).toEqual(['c', 'a', 'b']);
  });

  it('uses the first image_urls entry and null when empty', () => {
    const tiles = resolveAssociatedProducts({
      ids: ['has-img', 'no-img'],
      public_lookup: (id) =>
        id === 'has-img'
          ? mkProduct({ id, image_urls: ['https://example.com/first.jpg', 'second.jpg'] })
          : mkProduct({ id, image_urls: [] }),
    });
    expect(tiles.find((t) => t.id === 'has-img')!.image_url).toBe(
      'https://example.com/first.jpg',
    );
    expect(tiles.find((t) => t.id === 'no-img')!.image_url).toBeNull();
  });

  it('forwards price + honesty flags for tile rendering', () => {
    // Owner-sealed 2026-12-15: the resolver carries price_basis,
    // is_research_sample and is_mock untouched so the tile renderer
    // can call `formatProductPrice` without inventing a figure.
    const tiles = resolveAssociatedProducts({
      ids: ['supplier', 'research', 'confirmed'],
      public_lookup: (id) => {
        if (id === 'supplier')
          return mkProduct({
            id,
            price_by_locale: {
              en: { minor: 1500, currency: 'GBP' },
              id: { minor: 300000, currency: 'IDR' },
            },
            price_basis: 'prototype_mock',
            is_mock: true,
          });
        if (id === 'research')
          return mkProduct({ id, is_research_sample: true });
        return mkProduct({ id, price_basis: 'supplier_confirmed' });
      },
    });
    const bySupplier = tiles.find((t) => t.id === 'supplier')!;
    expect(bySupplier.price_minor_en).toBe(1500);
    expect(bySupplier.currency_en).toBe('GBP');
    expect(bySupplier.price_basis).toBe('prototype_mock');
    expect(bySupplier.is_mock).toBe(true);

    const research = tiles.find((t) => t.id === 'research')!;
    expect(research.is_research_sample).toBe(true);

    const confirmed = tiles.find((t) => t.id === 'confirmed')!;
    expect(confirmed.price_basis).toBe('supplier_confirmed');
  });

  it('returns an empty array when the association list is empty', () => {
    const tiles = resolveAssociatedProducts({
      ids: [],
      public_lookup: () => mkProduct({ id: 'x' }),
    });
    expect(tiles).toEqual([]);
  });
});
