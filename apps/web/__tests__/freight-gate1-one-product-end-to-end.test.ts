// __tests__/freight-gate1-one-product-end-to-end.test.ts
//
// Freight Data Foundation — Gate 1 (owner-sealed 2026-12-15).
//
// Operational acceptance milestone: "one real catalogue product with
// trustworthy weight + packed dimensions flowing all the way into the
// cart" (owner quote).
//
// This suite threads the full in-process pipeline for ONE real
// catalogue product (first entry in `IM_MOCK_PRODUCTS`) — override
// merge → cart-line projection → shipping compute — and asserts the
// trio survives at every stage and produces a valid freight total.
//
// Honesty bound: this test runs entirely in-process and does NOT
// touch Supabase, the HQ-dev route handler, or the local overrides
// JSON file on disk. It demonstrates the shape contract between the
// layers; the actual HQ PATCH validator is covered separately in
// `freight-gate1-hq-patch-validation.test.ts`.

import { describe, it, expect } from 'vitest';
import {
  applyOverride,
  type ImProductOverride,
} from '@/lib/im-cart/hq-overrides';
import { IM_MOCK_PRODUCTS } from '@/lib/im-cart/mock-catalogue';
import {
  calculateShipping,
  SHIPPING_RATE_PER_KG_MINOR,
  type ShippingCalcLine,
} from '@/lib/im-cart/shipping-rates';

describe('Gate 1 end-to-end — one real catalogue product', () => {
  const base = IM_MOCK_PRODUCTS[0];

  it('a packed-shipping + supplier_declared trio reaches the shipping calculator and produces a valid total', () => {
    expect(base).toBeDefined();
    expect(typeof base.id).toBe('string');

    // Stage 1 — HQ writes a fully-provenanced override onto the
    // sealed catalogue entry.
    const override: ImProductOverride = {
      weight_grams: 650,
      weight_basis: 'supplier_declared',
      weight_scope: 'packed_shipping',
      dimensions_cm: { length: 25, width: 18, height: 6 },
      dim_basis: 'supplier_declared',
      dim_scope: 'packed_shipping',
    };

    // Stage 2 — merge-at-read lifts the trio onto the merged product.
    const merged = applyOverride(base, override);
    expect(merged.weight_grams).toBe(650);
    expect(merged.weight_basis).toBe('supplier_declared');
    expect(merged.weight_scope).toBe('packed_shipping');
    expect(merged.dimensions_cm).toEqual({ length: 25, width: 18, height: 6 });

    // Stage 3 — cart add-to-cart projection: the exact shape the
    // product page constructs when the buyer hits "Add to cart".
    const cartLine: ShippingCalcLine = {
      key: 'cart-line-0',
      weight_grams: merged.weight_grams ?? null,
      quantity: 1,
      weight_basis: merged.weight_basis ?? null,
      weight_scope: merged.weight_scope ?? null,
    };
    expect(cartLine.weight_basis).toBe('supplier_declared');
    expect(cartLine.weight_scope).toBe('packed_shipping');

    // Stage 4 — shipping calculator accepts the line and emits a
    // positive total. No disqualifying tallies fire.
    const r = calculateShipping({ zone: 'UK', lines: [cartLine] });
    expect(r.missing_weight_lines).toBe(0);
    expect(r.product_only_weight_lines).toBe(0);
    expect(r.unconfirmed_weight_lines).toBe(0);
    // 650g + 300g buffer = 950g → rounds up to 1kg
    expect(r.billable_weight_kg).toBe(1);
    expect(r.shipping_minor).toBe(SHIPPING_RATE_PER_KG_MINOR.UK);
  });

  it('flipping only the scope to product_only takes the same product off freight', () => {
    const override: ImProductOverride = {
      weight_grams: 650,
      weight_basis: 'supplier_declared',
      weight_scope: 'product_only',
    };
    const merged = applyOverride(base, override);
    const r = calculateShipping({
      zone: 'UK',
      lines: [
        {
          key: 'k',
          weight_grams: merged.weight_grams ?? null,
          quantity: 1,
          weight_basis: merged.weight_basis ?? null,
          weight_scope: merged.weight_scope ?? null,
        },
      ],
    });
    expect(r.product_only_weight_lines).toBe(1);
    expect(r.shipping_minor).toBeNull();
  });
});
