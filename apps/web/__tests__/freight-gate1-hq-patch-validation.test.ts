// __tests__/freight-gate1-hq-patch-validation.test.ts
//
// Freight Data Foundation — Gate 1 (owner-sealed 2026-12-15).
//
// Covers the HQ PATCH validator's strict trio rules for the weight
// and dimensions measurement groups:
//   - If ANY member of a trio is in the patch, ALL THREE are required.
//   - Partial / mismatched / unknown-enum submissions are rejected
//     with a 400 — no silent coercion.
//   - A trio may be CLEARED by setting all three to null in one patch.
//   - Bounds: weight_grams integer in [0, 100_000]; each dimension
//     finite number in (0, 500] cm.

import { describe, it, expect, vi, beforeEach } from 'vitest';

// Stub the override + lifecycle layer so the test exercises validation
// only. Writes never reach disk.
const patchCalls: Array<{ productId: string; patch: Record<string, unknown> }> = [];
vi.mock('@/lib/im-cart/hq-overrides', async () => {
  const actual = await vi.importActual<
    typeof import('@/lib/im-cart/hq-overrides')
  >('@/lib/im-cart/hq-overrides');
  return {
    ...actual,
    patchOverride: (productId: string, patch: Record<string, unknown>) => {
      patchCalls.push({ productId, patch });
      return { ...patch };
    },
    getMergedProductById: () => ({
      id: 'p-real',
      image_urls: ['/x.jpg'],
    }),
    readOverrides: () => ({}),
  };
});

vi.mock('@/lib/im-cart/mock-catalogue', async () => {
  const actual = await vi.importActual<
    typeof import('@/lib/im-cart/mock-catalogue')
  >('@/lib/im-cart/mock-catalogue');
  return {
    ...actual,
    IM_MOCK_PRODUCTS: [{ id: 'p-real' }],
  };
});

vi.mock('@/lib/im-cart/categories', async () => {
  const actual = await vi.importActual<
    typeof import('@/lib/im-cart/categories')
  >('@/lib/im-cart/categories');
  return {
    ...actual,
    getCategoryNode: () => ({ slug: 'workshop-and-tools' }),
  };
});

import { PATCH } from '@/app/api/hq-dev/products/[productId]/route';

function mkReq(body: unknown): Request {
  return new Request('http://test/api/hq-dev/products/p-real', {
    method: 'PATCH',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify(body),
  });
}
async function params() {
  return Promise.resolve({ productId: 'p-real' });
}

beforeEach(() => {
  patchCalls.length = 0;
});

describe('Gate 1 HQ PATCH — weight trio atomic rule', () => {
  it('ACCEPTS a full valid weight trio', async () => {
    const res = await PATCH(mkReq({
      weight_grams: 850,
      weight_basis: 'supplier_declared',
      weight_scope: 'packed_shipping',
    }), { params: params() });
    expect(res.status).toBe(200);
    const persisted = patchCalls.at(-1)?.patch;
    expect(persisted?.weight_grams).toBe(850);
    expect(persisted?.weight_basis).toBe('supplier_declared');
    expect(persisted?.weight_scope).toBe('packed_shipping');
  });

  it('REJECTS a partial weight trio (basis + scope but no grams)', async () => {
    const res = await PATCH(mkReq({
      weight_basis: 'supplier_declared',
      weight_scope: 'packed_shipping',
    }), { params: params() });
    expect(res.status).toBe(400);
    const body = await res.json();
    expect(String(body.error)).toMatch(/trio is atomic/i);
  });

  it('ACCEPTS clearing the weight trio with all-null', async () => {
    const res = await PATCH(mkReq({
      weight_grams: null,
      weight_basis: null,
      weight_scope: null,
    }), { params: params() });
    expect(res.status).toBe(200);
    const persisted = patchCalls.at(-1)?.patch;
    expect(persisted?.weight_grams).toBeNull();
    expect(persisted?.weight_basis).toBeNull();
    expect(persisted?.weight_scope).toBeNull();
  });

  it('REJECTS an unknown weight_basis value', async () => {
    const res = await PATCH(mkReq({
      weight_grams: 500,
      weight_basis: 'guessed',
      weight_scope: 'packed_shipping',
    }), { params: params() });
    expect(res.status).toBe(400);
  });

  it('REJECTS a weight_grams out of range (>100_000)', async () => {
    const res = await PATCH(mkReq({
      weight_grams: 100_001,
      weight_basis: 'supplier_declared',
      weight_scope: 'packed_shipping',
    }), { params: params() });
    expect(res.status).toBe(400);
  });
});

describe('Gate 1 HQ PATCH — dimension trio atomic rule', () => {
  it('ACCEPTS a full valid dimension trio', async () => {
    const res = await PATCH(mkReq({
      dimensions_cm: { length: 30, width: 20, height: 10 },
      dim_basis: 'researcher_estimated',
      dim_scope: 'packed_shipping',
    }), { params: params() });
    expect(res.status).toBe(200);
    const persisted = patchCalls.at(-1)?.patch;
    expect(persisted?.dimensions_cm).toEqual({ length: 30, width: 20, height: 10 });
    expect(persisted?.dim_basis).toBe('researcher_estimated');
    expect(persisted?.dim_scope).toBe('packed_shipping');
  });

  it('REJECTS a partial dimension trio', async () => {
    const res = await PATCH(mkReq({
      dimensions_cm: { length: 30, width: 20, height: 10 },
    }), { params: params() });
    expect(res.status).toBe(400);
  });

  it('REJECTS a dimension <= 0 or > 500', async () => {
    const res = await PATCH(mkReq({
      dimensions_cm: { length: 0, width: 20, height: 10 },
      dim_basis: 'supplier_declared',
      dim_scope: 'packed_shipping',
    }), { params: params() });
    expect(res.status).toBe(400);

    const res2 = await PATCH(mkReq({
      dimensions_cm: { length: 501, width: 20, height: 10 },
      dim_basis: 'supplier_declared',
      dim_scope: 'packed_shipping',
    }), { params: params() });
    expect(res2.status).toBe(400);
  });
});
