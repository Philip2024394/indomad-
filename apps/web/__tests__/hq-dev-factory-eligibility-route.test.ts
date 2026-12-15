// __tests__/hq-dev-factory-eligibility-route.test.ts
//
// Owner authorisation 2026-12-15 — FACTORY-ONLY DIRECTORY RULE.
//
// Validates the HQ-dev PATCH route's new `eligibility` field.
// Covers the body-validation surface and the "reason required when
// ineligible" invariant. The persistence layer is exercised separately
// in `im-factory-eligibility.test.ts`.

import { describe, expect, it, beforeEach, vi } from 'vitest';

// Stub the dev gate + known-factory accessors BEFORE importing the route
// so the handler sees them. Tests focus on the validation surface — we
// stub `patchOverride` so no file writes happen.
vi.mock('@/lib/im-factory/dev-gate', () => ({
  isFactoryHqDevEnabled: () => true,
}));

vi.mock('@/lib/im-factory/all-factories', () => ({
  getAllFactories: () => [{ id: 'f-real' }],
  getFactoryById: (id: string) =>
    id === 'f-real' ? { id: 'f-real' } : undefined,
}));

const patchCalls: Array<{
  factoryId: string;
  patch: Record<string, unknown>;
  updatedBy: string;
}> = [];

vi.mock('@/lib/im-factory/hq-factory-overrides', () => ({
  patchOverride: (
    factoryId: string,
    patch: Record<string, unknown>,
    updatedBy: string,
  ) => {
    patchCalls.push({ factoryId, patch, updatedBy });
    return { ...patch, updated_at: '2026-12-15T00:00:00Z', updated_by: updatedBy };
  },
}));

vi.mock('@/lib/im-cart/mock-catalogue', () => ({ IM_MOCK_PRODUCTS: [] }));
vi.mock('@/lib/im-cart/mock-catalogue-cycle4-research', () => ({
  IM_CYCLE4_RESEARCH_PRODUCTS: [],
}));

import { PATCH } from '@/app/api/hq-dev/factories/[factoryId]/route';

function mkReq(body: unknown, headers: Record<string, string> = {}): Request {
  return new Request('http://test/api/hq-dev/factories/f-real', {
    method: 'PATCH',
    headers: { 'content-type': 'application/json', ...headers },
    body: JSON.stringify(body),
  });
}

async function patchParams() {
  return { factoryId: 'f-real' };
}

beforeEach(() => {
  patchCalls.length = 0;
});

describe('PATCH /api/hq-dev/factories/[factoryId] · eligibility field', () => {
  it('accepts { eligible: false, reason: "..." } and records the HQ identity', async () => {
    const res = await PATCH(
      mkReq(
        { eligibility: { eligible: false, reason: 'reseller — not a factory' } },
        { 'x-hq-dev-user': 'reviewer-anna' },
      ),
      { params: patchParams() },
    );
    expect(res.status).toBe(200);
    expect(patchCalls).toHaveLength(1);
    const e = patchCalls[0]!.patch.eligibility as {
      eligible: boolean;
      reason: string;
      updated_by: string;
    };
    expect(e.eligible).toBe(false);
    expect(e.reason).toBe('reseller — not a factory');
    expect(e.updated_by).toBe('reviewer-anna');
  });

  it('accepts { eligible: true } (reason optional when granting)', async () => {
    const res = await PATCH(
      mkReq({ eligibility: { eligible: true } }),
      { params: patchParams() },
    );
    expect(res.status).toBe(200);
    expect(patchCalls[0]!.patch.eligibility).toMatchObject({ eligible: true });
  });

  it('rejects ineligible WITHOUT a reason', async () => {
    const res = await PATCH(
      mkReq({ eligibility: { eligible: false } }),
      { params: patchParams() },
    );
    expect(res.status).toBe(400);
    const body = (await res.json()) as { error: string };
    expect(body.error).toBe('eligibility_reason_required_when_ineligible');
  });

  it('rejects ineligible with blank-only reason', async () => {
    const res = await PATCH(
      mkReq({ eligibility: { eligible: false, reason: '   ' } }),
      { params: patchParams() },
    );
    expect(res.status).toBe(400);
  });

  it('rejects non-boolean `eligible`', async () => {
    const res = await PATCH(
      mkReq({ eligibility: { eligible: 'yes', reason: 'x' } }),
      { params: patchParams() },
    );
    expect(res.status).toBe(400);
    const body = (await res.json()) as { error: string };
    expect(body.error).toBe('eligibility_eligible_must_be_boolean');
  });

  it('rejects non-string reason', async () => {
    const res = await PATCH(
      mkReq({ eligibility: { eligible: false, reason: 42 } }),
      { params: patchParams() },
    );
    expect(res.status).toBe(400);
  });

  it('rejects non-object eligibility payload', async () => {
    const res = await PATCH(
      mkReq({ eligibility: 'nope' }),
      { params: patchParams() },
    );
    expect(res.status).toBe(400);
  });

  it('truncates very long reasons to 2000 chars', async () => {
    const long = 'x'.repeat(5000);
    const res = await PATCH(
      mkReq({ eligibility: { eligible: false, reason: long } }),
      { params: patchParams() },
    );
    expect(res.status).toBe(200);
    const e = patchCalls[0]!.patch.eligibility as { reason: string };
    expect(e.reason.length).toBe(2000);
  });

  it('unknown factory → 404', async () => {
    const res = await PATCH(
      mkReq({ eligibility: { eligible: true } }),
      { params: Promise.resolve({ factoryId: 'does-not-exist' }) },
    );
    expect(res.status).toBe(404);
  });
});
