// __tests__/im-factory-build-mock-gallery-tiles.test.ts
//
// Owner authorisation 2026-12-15 — FACTORY GALLERY MOCK TILES.
//
// Pins the synth-tile invariants:
//   1. One tile per `products_manufactured` entry, capped at 6.
//   2. Every tile carries `price_basis: 'prototype_mock'` so the
//      price-display layer renders "Price on request" — no invented
//      currency figure.
//   3. Every tile links to the long-standing `mock-01` demo product
//      so the click-through lands on a real product detail page.
//   4. Zero entries in `products_manufactured` → empty list (the
//      renderer then shows the explanatory copy instead of an empty
//      gallery).

import { describe, expect, it } from 'vitest';
import { buildMockGalleryTiles } from '@/lib/im-factory/build-mock-gallery-tiles';

const base = {
  products_manufactured: [
    'Teak garden chairs',
    'Teak dining furniture',
    'Modern teak case goods',
  ] as ReadonlyArray<string>,
  short_description: 'Jepara teak manufacturer.',
  manufacturing_categories: ['Furniture', 'Teak'] as ReadonlyArray<string>,
};

describe('buildMockGalleryTiles', () => {
  it('builds one tile per products_manufactured entry', () => {
    const tiles = buildMockGalleryTiles(base);
    expect(tiles).toHaveLength(3);
    expect(tiles.map((t) => t.name)).toEqual(base.products_manufactured);
  });

  it('caps the tile count at 6', () => {
    const tiles = buildMockGalleryTiles({
      ...base,
      products_manufactured: Array.from({ length: 12 }, (_, i) => `P${i}`),
    });
    expect(tiles).toHaveLength(6);
  });

  it('every tile is prototype_mock → price-display layer must render "Price on request"', () => {
    const tiles = buildMockGalleryTiles(base);
    for (const t of tiles) {
      expect(t.price_basis).toBe('prototype_mock');
      expect(t.is_mock).toBe(true);
      // The tile MUST NOT carry a priced-looking figure.
      expect(t.price_minor_en).toBe(0);
    }
  });

  it('every tile links to the long-standing mock-01 demo product', () => {
    const tiles = buildMockGalleryTiles(base);
    for (const t of tiles) expect(t.id).toBe('mock-01');
  });

  it('every tile is flagged is_mock_placeholder for the renderer', () => {
    const tiles = buildMockGalleryTiles(base);
    for (const t of tiles) expect(t.is_mock_placeholder).toBe(true);
  });

  it('empty products_manufactured → empty tile list', () => {
    const tiles = buildMockGalleryTiles({
      ...base,
      products_manufactured: [],
    });
    expect(tiles).toEqual([]);
  });

  it('assigns a placeholder_tint and aspect_ratio to every tile', () => {
    const tiles = buildMockGalleryTiles(base);
    for (const t of tiles) {
      expect(t.placeholder_tint).toMatch(/^from-/);
      expect(['3 / 4', '4 / 5', '1 / 1', '4 / 3']).toContain(t.aspect_ratio);
    }
  });
});
