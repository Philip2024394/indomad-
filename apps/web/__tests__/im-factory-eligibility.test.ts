// __tests__/im-factory-eligibility.test.ts
//
// Owner authorisation 2026-12-15 — FACTORY-ONLY DIRECTORY RULE.
//
// Pins the two-gate eligibility algebra used by the public /factories
// grid. These invariants are OWNER-SEALED — changing them requires an
// explicit owner directive, not a drive-by refactor.

import { describe, expect, it } from 'vitest';
import {
  ELIGIBLE_FACTORY_CLASSIFICATIONS,
  INELIGIBLE_FACTORY_CLASSIFICATIONS,
  checkTaxonomyEligibility,
  checkFactoryEligibility,
  type ImFactoryEligibilityOverride,
} from '@/lib/im-factory/eligibility';
import type { ImFactoryClassificationDeclared } from '@/lib/im-factory/types';

function mkFactory(declared: ImFactoryClassificationDeclared) {
  return {
    classification: {
      declared,
      status: 'declared_unverified' as const,
      note: '',
    },
  };
}

const OVERRIDE_REJECT: ImFactoryEligibilityOverride = {
  eligible: false,
  reason: 'audit found reseller operation posing as manufacturer',
  updated_at: '2026-12-15T00:00:00Z',
  updated_by: 'hq-reviewer',
};

const OVERRIDE_ACCEPT: ImFactoryEligibilityOverride = {
  eligible: true,
  updated_at: '2026-12-15T00:00:00Z',
  updated_by: 'hq-reviewer',
};

describe('eligibility · classification sets are disjoint & exhaustive', () => {
  it('eligible and ineligible sets do not overlap', () => {
    for (const v of ELIGIBLE_FACTORY_CLASSIFICATIONS) {
      expect(INELIGIBLE_FACTORY_CLASSIFICATIONS.has(v)).toBe(false);
    }
  });

  it('the seven production identities are eligible', () => {
    expect(ELIGIBLE_FACTORY_CLASSIFICATIONS).toEqual(
      new Set([
        'manufacturer',
        'factory',
        'contract_manufacturer',
        'workshop',
        'artisan',
        'cooperative',
        'agricultural_producer',
      ]),
    );
  });

  it('the five non-production identities are ineligible', () => {
    expect(INELIGIBLE_FACTORY_CLASSIFICATIONS).toEqual(
      new Set([
        'exporter',
        'trading_company',
        'intermediary',
        'state_owned_enterprise',
        'gi_organisation',
      ]),
    );
  });
});

describe('checkTaxonomyEligibility · Gate A', () => {
  it.each([
    'manufacturer',
    'factory',
    'contract_manufacturer',
    'workshop',
    'artisan',
    'cooperative',
    'agricultural_producer',
  ] as const)('eligible: %s', (declared) => {
    expect(checkTaxonomyEligibility(mkFactory(declared))).toEqual({
      eligible: true,
    });
  });

  it.each([
    'exporter',
    'trading_company',
    'intermediary',
    'state_owned_enterprise',
    'gi_organisation',
  ] as const)('ineligible: %s', (declared) => {
    expect(checkTaxonomyEligibility(mkFactory(declared))).toEqual({
      eligible: false,
      reason: 'classification_ineligible',
      detail: declared,
    });
  });

  it('unknown classification fails closed', () => {
    const result = checkTaxonomyEligibility(
      // Cast through unknown to simulate a future taxonomy value that
      // was added to the union without being placed in either set.
      mkFactory('mystery_value' as unknown as ImFactoryClassificationDeclared),
    );
    expect(result).toEqual({
      eligible: false,
      reason: 'classification_unknown',
      detail: 'mystery_value',
    });
  });
});

describe('checkFactoryEligibility · Gate A × Gate B algebra', () => {
  it('eligible taxonomy + no override → eligible', () => {
    expect(
      checkFactoryEligibility(mkFactory('manufacturer'), undefined),
    ).toEqual({ eligible: true });
  });

  it('eligible taxonomy + override.eligible=true → eligible (no-op)', () => {
    expect(
      checkFactoryEligibility(mkFactory('manufacturer'), OVERRIDE_ACCEPT),
    ).toEqual({ eligible: true });
  });

  it('eligible taxonomy + override.eligible=false → ineligible (hq_marked)', () => {
    expect(
      checkFactoryEligibility(mkFactory('manufacturer'), OVERRIDE_REJECT),
    ).toEqual({
      eligible: false,
      reason: 'hq_marked_ineligible',
      detail: 'audit found reseller operation posing as manufacturer',
    });
  });

  it('ineligible taxonomy + no override → ineligible (taxonomy)', () => {
    expect(
      checkFactoryEligibility(mkFactory('trading_company'), undefined),
    ).toEqual({
      eligible: false,
      reason: 'classification_ineligible',
      detail: 'trading_company',
    });
  });

  it('ineligible taxonomy + override.eligible=true CANNOT rescue — taxonomy is sealed', () => {
    const r = checkFactoryEligibility(
      mkFactory('trading_company'),
      OVERRIDE_ACCEPT,
    );
    expect(r.eligible).toBe(false);
  });

  it('ineligible taxonomy + override.eligible=false → hq_marked takes precedence over taxonomy', () => {
    expect(
      checkFactoryEligibility(mkFactory('exporter'), OVERRIDE_REJECT),
    ).toEqual({
      eligible: false,
      reason: 'hq_marked_ineligible',
      detail: OVERRIDE_REJECT.reason,
    });
  });
});
