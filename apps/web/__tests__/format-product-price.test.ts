import { describe, it, expect } from 'vitest';
import {
  formatProductPrice,
  effectivePriceBasis,
  canRenderMoney,
} from '@/lib/im-cart/format-product-price';

// Owner directive 2026-12-14 (sealed): "A product with an unknown
// price must never show £0.00, even if the page also says 'Not for
// sale'. Those warnings do not correct the false monetary value."
//
// These are regression tests. Each one proves that a particular
// (unknown-price, minor-unit=0) OR (unknown-price, non-zero minor)
// combination does NOT produce a currency-formatted string, and that a
// genuine supplier-confirmed price still renders correctly.

describe('formatProductPrice — unknown-basis gate', () => {
  it('prototype_mock with minor=0 never renders as currency (shows "Price on request")', () => {
    // Owner directive 2026-12-14 (EXECUTION ORDER, step 4): no captured
    // price → "Price on request". Never £0 / Rp0 / $0.
    const out = formatProductPrice({
      product: { price_basis: 'prototype_mock' },
      priceMinor: 0,
      currency: 'GBP',
      locale: 'en',
    });
    expect(out.kind).toBe('unavailable');
    expect(out.text).toBe('Price on request');
    expect(out.text).not.toMatch(/£\s*0/);
    expect(out.text).not.toMatch(/0\.00/);
  });

  it('prototype_mock with non-zero minor still never renders as currency', () => {
    const out = formatProductPrice({
      product: { price_basis: 'prototype_mock' },
      priceMinor: 12345,
      currency: 'GBP',
      locale: 'en',
    });
    expect(out.kind).toBe('unavailable');
    expect(out.text).toBe('Price on request');
    expect(out.text).not.toMatch(/£/);
  });

  it('indicative_reference renders the captured figure (owner amend 2026-12-14)', () => {
    // Research captured an indicative amount. The figure is the
    // product's original price; display it. The italic `price_note`
    // beneath carries the "indicative, supplier confirmation pending"
    // disclosure in-page.
    const out = formatProductPrice({
      product: { price_basis: 'indicative_reference' },
      priceMinor: 362,
      currency: 'GBP',
      locale: 'en',
    });
    expect(out.kind).toBe('formatted');
    expect(out.text).toBe('£3.62');
  });

  it('indicative_reference emits a formatted figure (not the "Price on request" label)', () => {
    // "Price on request" is reserved for prototype_mock (step 4 of the
    // 2026-12-14 EXECUTION ORDER). Indicative references have a
    // captured figure and must render it.
    for (const currency of ['GBP', 'USD', 'IDR']) {
      const out = formatProductPrice({
        product: { price_basis: 'indicative_reference' },
        priceMinor: 50000,
        currency,
        locale: 'en',
      });
      expect(out.kind).toBe('formatted');
      expect(out.text).not.toMatch(/Price on request/);
    }
  });

  it('is_research_sample dominates even if price_basis is supplier_confirmed', () => {
    const out = formatProductPrice({
      product: {
        price_basis: 'supplier_confirmed',
        is_research_sample: true,
      },
      priceMinor: 123400,
      currency: 'GBP',
      locale: 'en',
    });
    expect(out.kind).toBe('unavailable');
    expect(out.text).toBe('Price unavailable — research sample');
    expect(out.text).not.toMatch(/£1234/);
  });

  it('supplier_confirmed with a real positive amount renders as currency (en)', () => {
    const out = formatProductPrice({
      product: { price_basis: 'supplier_confirmed' },
      priceMinor: 1999,
      currency: 'GBP',
      locale: 'en',
    });
    expect(out.kind).toBe('formatted');
    expect(out.text).toBe('£19.99');
  });

  it('supplier_confirmed renders localised currency in id locale (IDR, whole-unit)', () => {
    const out = formatProductPrice({
      product: { price_basis: 'supplier_confirmed' },
      priceMinor: 50000,
      currency: 'IDR',
      locale: 'id',
    });
    expect(out.kind).toBe('formatted');
    // id-ID formats IDR with "Rp" prefix and no decimals.
    expect(out.text).toMatch(/^Rp\s*50\.000$/);
  });

  it('a supplier_confirmed zero is NOT silently hidden — it renders as currency', () => {
    // The directive distinguishes "unknown" from "confirmed zero". A
    // supplier-confirmed zero is a business-rule concern (e.g. gift,
    // included), not an unknown-price masking case — the gate must
    // not swallow it.
    const out = formatProductPrice({
      product: { price_basis: 'supplier_confirmed' },
      priceMinor: 0,
      currency: 'GBP',
      locale: 'en',
    });
    expect(out.kind).toBe('formatted');
    expect(out.text).toBe('£0.00');
  });

  it('missing price_basis + is_mock:true → treated as prototype_mock', () => {
    const out = formatProductPrice({
      product: { is_mock: true },
      priceMinor: 0,
      currency: 'GBP',
      locale: 'en',
    });
    expect(out.kind).toBe('unavailable');
    expect(out.text).not.toMatch(/£|\d/);
  });

  it('missing price_basis + is_mock:false → treated as supplier_confirmed', () => {
    const out = formatProductPrice({
      product: {},
      priceMinor: 1500,
      currency: 'GBP',
      locale: 'en',
    });
    expect(out.kind).toBe('formatted');
    expect(out.text).toBe('£15.00');
  });
});

describe('effectivePriceBasis', () => {
  it('returns price_basis when present', () => {
    expect(effectivePriceBasis({ price_basis: 'indicative_reference' })).toBe(
      'indicative_reference',
    );
  });
  it('falls back to prototype_mock when is_mock:true', () => {
    expect(effectivePriceBasis({ is_mock: true })).toBe('prototype_mock');
  });
  it('falls back to supplier_confirmed otherwise', () => {
    expect(effectivePriceBasis({})).toBe('supplier_confirmed');
  });
});

describe('canRenderMoney', () => {
  it('false for research sample regardless of basis', () => {
    expect(
      canRenderMoney({
        price_basis: 'supplier_confirmed',
        is_research_sample: true,
      }),
    ).toBe(false);
  });
  it('false for prototype_mock', () => {
    expect(canRenderMoney({ price_basis: 'prototype_mock' })).toBe(false);
  });
  it('true for indicative_reference (owner amend 2026-12-14)', () => {
    expect(canRenderMoney({ price_basis: 'indicative_reference' })).toBe(true);
  });
  it('true for supplier_confirmed', () => {
    expect(canRenderMoney({ price_basis: 'supplier_confirmed' })).toBe(true);
  });
});
