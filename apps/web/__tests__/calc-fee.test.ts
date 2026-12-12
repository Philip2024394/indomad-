import { describe, it, expect } from 'vitest';
import {
  calcCartFee,
  calcFeeMinor,
  calcLineSubtotalMinor,
  IM_SOURCING_FEE_BPS,
  IM_SOURCING_FEE_LABEL,
} from '@/lib/im-cart/calc-fee';
import type { ImCartItem } from '@/lib/im-cart/cart-types';

// Minimal fixture helper — only sets the fields calc-fee reads. Other
// cart fields are irrelevant here and left as sensible stubs.
function item(overrides: Partial<ImCartItem>): ImCartItem {
  return {
    key: 'k',
    kind: 'product',
    id: 'id',
    supplier_id: 'sup',
    supplier_slug: 'sup',
    supplier_display_name: 'Mock Supplier',
    name: 'Item',
    price_minor: 0,
    currency: 'USD',
    image_url: null,
    quantity: 1,
    variants: [],
    added_at: 0,
    ...overrides,
  };
}

describe('calc-fee constants', () => {
  it('fee rate is 15% in basis points', () => {
    expect(IM_SOURCING_FEE_BPS).toBe(1500);
  });

  it('label clearly identifies IndoniseaMade and 15%', () => {
    expect(IM_SOURCING_FEE_LABEL).toMatch(/IndoniseaMade/);
    expect(IM_SOURCING_FEE_LABEL).toMatch(/15%/);
  });
});

describe('calcFeeMinor rounding', () => {
  it('rounds half up on fractional minor units (10 * 15% = 1.5 → 2)', () => {
    expect(calcFeeMinor(10)).toBe(2);
  });

  it('rounds down below the half (6 * 15% = 0.9 → 1)', () => {
    expect(calcFeeMinor(6)).toBe(1);
  });

  it('rejects non-finite inputs by returning 0', () => {
    expect(calcFeeMinor(Number.NaN)).toBe(0);
    expect(calcFeeMinor(Number.POSITIVE_INFINITY)).toBe(0);
  });
});

describe('calcLineSubtotalMinor', () => {
  it('multiplies minor unit price by quantity', () => {
    expect(
      calcLineSubtotalMinor(item({ price_minor: 400, quantity: 50 })),
    ).toBe(20_000);
  });

  it('clamps non-positive quantities to 1', () => {
    expect(
      calcLineSubtotalMinor(item({ price_minor: 400, quantity: 0 })),
    ).toBe(400);
  });

  it('excludes items with an unusable price_minor', () => {
    expect(
      calcLineSubtotalMinor(item({ price_minor: Number.NaN, quantity: 5 })),
    ).toBe(0);
  });
});

describe('calcCartFee — authorised example', () => {
  // The instruction example: US$4.00 unit, quantity 50
  //   product subtotal  = US$200.00  (20 000 cents)
  //   15% fee           = US$ 30.00  ( 3 000 cents)
  //   enquiry total     = US$230.00  (23 000 cents)
  it('matches the US$4 × 50 → fee US$30 → total US$230 example', () => {
    const { byCurrency, excluded } = calcCartFee([
      item({ price_minor: 400, quantity: 50, currency: 'USD' }),
    ]);
    expect(excluded).toHaveLength(0);
    expect(byCurrency).toHaveLength(1);
    expect(byCurrency[0]).toMatchObject({
      currency: 'USD',
      productSubtotalMinor: 20_000,
      feeMinor: 3_000,
      totalMinor: 23_000,
      itemCount: 50,
    });
  });
});

describe('calcCartFee — single product qty 1', () => {
  it('fee on a £5.00 single-unit line is £0.75; total £5.75', () => {
    const { byCurrency } = calcCartFee([
      item({ price_minor: 500, quantity: 1, currency: 'GBP' }),
    ]);
    expect(byCurrency[0]).toMatchObject({
      currency: 'GBP',
      productSubtotalMinor: 500,
      feeMinor: 75,
      totalMinor: 575,
    });
  });
});

describe('calcCartFee — same currency, multiple products', () => {
  it('combines the subtotal before applying the fee', () => {
    const { byCurrency } = calcCartFee([
      item({ id: 'a', price_minor: 1_000, quantity: 2, currency: 'GBP' }), // 20.00
      item({ id: 'b', price_minor: 500, quantity: 4, currency: 'GBP' }),   // 20.00
    ]);
    expect(byCurrency).toHaveLength(1);
    expect(byCurrency[0]).toMatchObject({
      productSubtotalMinor: 4_000, // £40.00 in pence
      feeMinor: 600,               // £ 6.00 in pence
      totalMinor: 4_600,           // £46.00 in pence
      itemCount: 6,
    });
  });
});

describe('calcCartFee — multi-currency isolation', () => {
  it('never combines different currencies', () => {
    const { byCurrency } = calcCartFee([
      item({ id: 'g', price_minor: 1_000, quantity: 1, currency: 'GBP' }),
      item({ id: 'u', price_minor: 400, quantity: 50, currency: 'USD' }),
      item({ id: 'g2', price_minor: 500, quantity: 2, currency: 'GBP' }),
    ]);
    const gbp = byCurrency.find((g) => g.currency === 'GBP');
    const usd = byCurrency.find((g) => g.currency === 'USD');
    expect(gbp).toMatchObject({
      productSubtotalMinor: 2_000,
      feeMinor: 300,
      totalMinor: 2_300,
      itemCount: 3,
    });
    expect(usd).toMatchObject({
      productSubtotalMinor: 20_000,
      feeMinor: 3_000,
      totalMinor: 23_000,
      itemCount: 50,
    });
  });
});

describe('calcCartFee — whole-unit currency (IDR)', () => {
  // The IDR row of the mock catalogue stores whole rupiah in
  // `price_minor` — the format-price module treats IDR as a
  // no-minor-unit currency. The fee math is identical: 15% then round.
  it('applies the fee on whole-rupiah amounts with half-up rounding', () => {
    const { byCurrency } = calcCartFee([
      item({ price_minor: 9_600_000, quantity: 1, currency: 'IDR' }),
    ]);
    expect(byCurrency[0]).toMatchObject({
      currency: 'IDR',
      productSubtotalMinor: 9_600_000,
      feeMinor: 1_440_000, // 15% of 9 600 000
      totalMinor: 11_040_000,
    });
  });
});

describe('calcCartFee — unusable prices are excluded, not fabricated', () => {
  it('records the excluded item and does not count it in any currency group', () => {
    const bad = item({
      id: 'bad',
      price_minor: Number.NaN,
      currency: 'GBP',
      quantity: 2,
    });
    const good = item({
      id: 'good',
      price_minor: 500,
      currency: 'GBP',
      quantity: 2,
    });
    const { byCurrency, excluded } = calcCartFee([bad, good]);
    expect(excluded).toHaveLength(1);
    expect(excluded[0]!.id).toBe('bad');
    expect(byCurrency).toHaveLength(1);
    expect(byCurrency[0]).toMatchObject({
      productSubtotalMinor: 1_000,
      feeMinor: 150,
      totalMinor: 1_150,
    });
  });
});
