import { describe, it, expect } from 'vitest';
import {
  computeFreeTierFeePence,
  isClassificationComplete,
  SupplierClassificationSchema,
} from '../src/index.js';

describe('computeFreeTierFeePence', () => {
  it('returns 0 for Standard tier regardless of inputs', () => {
    expect(
      computeFreeTierFeePence({
        pipelineType: 'PAID_STANDARD',
        agreedProductPricePence: 1_000_000,
        feePercent: 15,
      }),
    ).toBe(0);
  });

  it('returns 0 for Bespoke tier regardless of inputs', () => {
    expect(
      computeFreeTierFeePence({
        pipelineType: 'PAID_BESPOKE',
        agreedProductPricePence: 1_000_000,
        feePercent: 15,
      }),
    ).toBe(0);
  });

  it('computes 15% on agreed price for Free tier', () => {
    expect(
      computeFreeTierFeePence({
        pipelineType: 'FREE_HQ',
        agreedProductPricePence: 100_000,
        feePercent: 15,
      }),
    ).toBe(15_000);
  });

  it('returns 0 on malformed inputs', () => {
    expect(
      computeFreeTierFeePence({
        pipelineType: 'FREE_HQ',
        agreedProductPricePence: -1,
        feePercent: 15,
      }),
    ).toBe(0);
    expect(
      computeFreeTierFeePence({
        pipelineType: 'FREE_HQ',
        agreedProductPricePence: 100_000,
        feePercent: 200,
      }),
    ).toBe(0);
  });
});

describe('SupplierClassification §9.C', () => {
  const good = {
    businessIdentity: 'PT Example',
    supplierType: 'MANUFACTURER' as const,
    manufacturingCapability: 'Rattan weaving, 500 units/month',
    moq: 50,
    unitPriceIdr: 150_000,
    leadTimeDays: 30,
    exportExperience: 'Exports to EU, 3 years',
    exportReadiness: 'ESTABLISHED_EXPORTER' as const,
    responseStatus: 'RESPONDED' as const,
    responseDate: '2026-12-10T00:00:00.000Z',
  };

  it('accepts a fully populated classification', () => {
    expect(() => SupplierClassificationSchema.parse(good)).not.toThrow();
    expect(isClassificationComplete(good)).toBe(true);
  });

  it('rejects when responseDate is null and classification is marked incomplete', () => {
    const partial = { ...good, responseDate: null };
    const parsed = SupplierClassificationSchema.parse(partial);
    expect(isClassificationComplete(parsed)).toBe(false);
  });
});
