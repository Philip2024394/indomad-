// __tests__/freight-gate1-shipping-rates.test.ts
//
// Freight Data Foundation — Gate 1 (owner-sealed 2026-12-15).
//
// Covers the strict provenance rules the shipping calculator enforces:
//   - A line only contributes to billable freight weight when
//     weight_grams > 0 AND weight_scope === 'packed_shipping' AND
//     weight_basis is non-null.
//   - Three separate disqualifying tallies (missing / product_only /
//     unconfirmed) so the cart UX can explain WHY shipping is Pending.
//   - A single disqualified line forces shipping_minor to null — we
//     never silently fall back to a partial or fabricated total.

import { describe, it, expect } from 'vitest';
import {
  calculateShipping,
  SHIPPING_RATE_PER_KG_MINOR,
  type ShippingCalcLine,
} from '@/lib/im-cart/shipping-rates';

function line(partial: Partial<ShippingCalcLine>): ShippingCalcLine {
  return {
    key: 'k',
    weight_grams: 500,
    quantity: 1,
    weight_basis: 'supplier_declared',
    weight_scope: 'packed_shipping',
    ...partial,
  };
}

describe('Gate 1 shipping-rates — strict packed-shipping eligibility', () => {
  it('a fully-provenanced packed_shipping line produces a positive total', () => {
    const r = calculateShipping({ zone: 'UK', lines: [line({})] });
    expect(r.missing_weight_lines).toBe(0);
    expect(r.product_only_weight_lines).toBe(0);
    expect(r.unconfirmed_weight_lines).toBe(0);
    // 500g product + 300g buffer = 800g → rounds up to 1kg
    expect(r.billable_weight_kg).toBe(1);
    expect(r.shipping_minor).toBe(SHIPPING_RATE_PER_KG_MINOR.UK);
  });

  it('a missing weight is tallied under missing_weight_lines and blocks the total', () => {
    const r = calculateShipping({
      zone: 'UK',
      lines: [line({ weight_grams: null })],
    });
    expect(r.missing_weight_lines).toBe(1);
    expect(r.product_only_weight_lines).toBe(0);
    expect(r.unconfirmed_weight_lines).toBe(0);
    expect(r.shipping_minor).toBeNull();
  });

  it('a product_only weight is REFUSED and tallied separately', () => {
    const r = calculateShipping({
      zone: 'UK',
      lines: [line({ weight_scope: 'product_only' })],
    });
    expect(r.missing_weight_lines).toBe(0);
    expect(r.product_only_weight_lines).toBe(1);
    expect(r.unconfirmed_weight_lines).toBe(0);
    expect(r.shipping_minor).toBeNull();
    // Product-only weights MUST NOT contribute to billable weight.
    expect(r.product_weight_grams).toBe(0);
  });

  it('a null-basis legacy weight is REFUSED and tallied as unconfirmed', () => {
    const r = calculateShipping({
      zone: 'UK',
      lines: [line({ weight_basis: null })],
    });
    expect(r.missing_weight_lines).toBe(0);
    expect(r.product_only_weight_lines).toBe(0);
    expect(r.unconfirmed_weight_lines).toBe(1);
    expect(r.shipping_minor).toBeNull();
    expect(r.product_weight_grams).toBe(0);
  });

  it('mixing one eligible + one product_only blocks the whole total', () => {
    const r = calculateShipping({
      zone: 'UK',
      lines: [
        line({ key: 'a' }),
        line({ key: 'b', weight_scope: 'product_only' }),
      ],
    });
    expect(r.product_only_weight_lines).toBe(1);
    expect(r.shipping_minor).toBeNull();
  });

  it('an unselected zone leaves shipping_minor null even when everything else is eligible', () => {
    const r = calculateShipping({ zone: null, lines: [line({})] });
    expect(r.shipping_minor).toBeNull();
    expect(r.billable_weight_kg).toBeGreaterThan(0);
  });

  it('empty cart → all tallies zero, shipping_minor null', () => {
    const r = calculateShipping({ zone: 'UK', lines: [] });
    expect(r.missing_weight_lines).toBe(0);
    expect(r.product_only_weight_lines).toBe(0);
    expect(r.unconfirmed_weight_lines).toBe(0);
    expect(r.shipping_minor).toBeNull();
  });
});
