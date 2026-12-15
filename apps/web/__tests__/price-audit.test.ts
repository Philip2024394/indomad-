// Tests for price-audit — the single source of truth for capture math.
// Owner directive 2026-12-14: preserve original IDR without rounding;
// apply +10% margin exactly once; never persist a zero or negative
// price; verification_status is 'source_observed' not 'confirmed'.

import { describe, it, expect } from 'vitest';
import {
  computePriceFromIdr,
  IM_IDR_PER_GBP,
  IM_MARGIN_PERCENT,
} from '../src/lib/im-cart/price-audit';

const base = {
  source_url: 'https://shopee.co.id/product/1/2',
  source_product_id: '2',
  captured_by: 'test',
  captured_at: '2026-12-14T00:00:00.000Z',
};

describe('computePriceFromIdr', () => {
  it('rejects non-integer, non-positive, and absurd prices', () => {
    expect(computePriceFromIdr({ ...base, original_idr: 0 }).ok).toBe(false);
    expect(computePriceFromIdr({ ...base, original_idr: -1 }).ok).toBe(false);
    expect(computePriceFromIdr({ ...base, original_idr: 1.5 }).ok).toBe(false);
    expect(computePriceFromIdr({ ...base, original_idr: 1_000_000_001 }).ok).toBe(false);
  });

  it('preserves original_idr byte-for-byte (no rounding, no overwrite)', () => {
    const r = computePriceFromIdr({ ...base, original_idr: 72_312 });
    if (!r.ok) throw new Error('expected ok');
    expect(r.audit.original_idr).toBe(72_312);
  });

  it('matches the owner-sealed rate + margin: 85300 IDR → 93830 IDR / 469 pence', () => {
    // Reconstructs the hex-key & soldering & socket-wrench cases that
    // were applied to Round-2. Hand-computed: 85300 × 1.10 = 93830.00
    // → 93830. 93830 / 200 = 469.15 → 469.
    const r = computePriceFromIdr({ ...base, original_idr: 85_300 });
    if (!r.ok) throw new Error('expected ok');
    expect(r.audit.idr_final).toBe(93_830);
    expect(r.audit.final_gbp_minor).toBe(469);
    expect(r.price_by_locale.id).toEqual({ minor: 93_830, currency: 'IDR' });
    expect(r.price_by_locale.en).toEqual({ minor: 469, currency: 'GBP' });
    expect(r.audit.gbp_converted_minor).toBe(427); // 85300/200 = 426.5 → 427
    expect(r.audit.margin_added_minor).toBe(42); // 469 - 427 = 42
  });

  it('matches every Round-2 case exactly', () => {
    const cases = [
      { idr: 72_312, expIdrFinal: 79_543, expGbp: 398 }, // hex-key
      { idr: 85_300, expIdrFinal: 93_830, expGbp: 469 }, // soldering
      { idr: 282_992, expIdrFinal: 311_291, expGbp: 1556 }, // multimeter
      { idr: 115_800, expIdrFinal: 127_380, expGbp: 637 }, // socket-wrench
      { idr: 223_836, expIdrFinal: 246_220, expGbp: 1231 }, // socket-drill
    ];
    for (const c of cases) {
      const r = computePriceFromIdr({ ...base, original_idr: c.idr });
      if (!r.ok) throw new Error(`expected ok for ${c.idr}`);
      expect(r.audit.idr_final).toBe(c.expIdrFinal);
      expect(r.audit.final_gbp_minor).toBe(c.expGbp);
    }
  });

  it('records price_basis indicative_reference and verification_status source_observed', () => {
    const r = computePriceFromIdr({ ...base, original_idr: 100_000 });
    if (!r.ok) throw new Error('expected ok');
    expect(r.audit.price_basis).toBe('indicative_reference');
    expect(r.audit.verification_status).toBe('source_observed');
  });

  it('exports the sealed rate + margin constants', () => {
    expect(IM_IDR_PER_GBP).toBe(20_000);
    expect(IM_MARGIN_PERCENT).toBe(10);
  });
});
