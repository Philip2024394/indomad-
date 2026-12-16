// __tests__/freight-gate1-override-merge.test.ts
//
// Freight Data Foundation — Gate 1 (owner-sealed 2026-12-15).
//
// Covers `applyOverride` propagation of the new measurement fields so
// customer-facing surfaces (cart add-time read, product page) receive
// the override's trio instead of the sealed catalogue value.

import { describe, it, expect } from 'vitest';
import { applyOverride } from '@/lib/im-cart/hq-overrides';
import type { ImMockProduct } from '@/lib/im-cart/mock-catalogue';

// Minimal shape that satisfies the merge — only the fields the merge
// reads are required at runtime; the rest is cast through.
const base = {
  id: 'p1',
  name: 'Test',
  weight_grams: null,
  weight_basis: null,
  weight_scope: null,
  dimensions_cm: null,
  dim_basis: null,
  dim_scope: null,
} as unknown as ImMockProduct;

describe('Gate 1 applyOverride — weight + dimension trios propagate', () => {
  it('a weight-trio override replaces the base null values', () => {
    const merged = applyOverride(base, {
      weight_grams: 420,
      weight_basis: 'supplier_declared',
      weight_scope: 'packed_shipping',
    });
    expect(merged.weight_grams).toBe(420);
    expect(merged.weight_basis).toBe('supplier_declared');
    expect(merged.weight_scope).toBe('packed_shipping');
  });

  it('a dim-trio override replaces the base null values', () => {
    const merged = applyOverride(base, {
      dimensions_cm: { length: 10, width: 10, height: 10 },
      dim_basis: 'physically_verified',
      dim_scope: 'packed_shipping',
    });
    expect(merged.dimensions_cm).toEqual({ length: 10, width: 10, height: 10 });
    expect(merged.dim_basis).toBe('physically_verified');
    expect(merged.dim_scope).toBe('packed_shipping');
  });

  it('a null override explicitly clears the merged value', () => {
    const seeded = {
      ...base,
      weight_grams: 100,
      weight_basis: 'supplier_declared',
      weight_scope: 'packed_shipping',
    } as unknown as ImMockProduct;
    const merged = applyOverride(seeded, {
      weight_grams: null,
      weight_basis: null,
      weight_scope: null,
    });
    expect(merged.weight_grams).toBeNull();
    expect(merged.weight_basis).toBeNull();
    expect(merged.weight_scope).toBeNull();
  });
});
