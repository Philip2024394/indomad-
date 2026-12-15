// __tests__/promo-factory-only-rule.test.ts
//
// Owner authorisation 2026-12-15 — FACTORY-ONLY DIRECTORY RULE.
//
// The Factory Directory lists ONLY actual factories / workshops /
// cooperatives / agricultural producers. Service promotions (sourcing,
// inspection, container supervision, export & freight) are a separate
// IndoniseaMade product; they do not belong on `/factories`.
//
// This test pins the presentation-side invariant:
//   1. `getActivePromosFor('factories')` must never return any card
//      whose `kind === 'service'`.
//   2. Each of the four known service promos — svc-sourcing,
//      svc-inspection, svc-container, svc-freight — must either be
//      absent from the 'factories' audience OR have
//      `positions.factories === null`. (Belt-and-braces: two
//      independent gates.)
//   3. The same cards MUST still appear on `/find-products` — this
//      change is presentation-only; services are not deleted.

import { describe, expect, it } from 'vitest';
import {
  PROMO_CARDS,
  getActivePromosFor,
} from '@/components/directories/promo-config';

const SERVICE_PROMO_IDS = [
  'svc-sourcing',
  'svc-inspection',
  'svc-container',
  'svc-freight',
] as const;

describe('promo-config · factory-only directory rule', () => {
  it('getActivePromosFor("factories") returns no service cards', () => {
    const entries = getActivePromosFor('factories');
    const serviceEntries = entries.filter((e) => e.promo.kind === 'service');
    expect(serviceEntries).toEqual([]);
  });

  it.each(SERVICE_PROMO_IDS)(
    '%s is gated out of the factory directory',
    (id) => {
      const card = PROMO_CARDS.find((p) => p.id === id);
      expect(card, `missing service promo ${id}`).toBeDefined();
      // Gate 1: audience list must not contain 'factories'.
      expect(card!.audiences).not.toContain('factories');
      // Gate 2: position for 'factories' must be null.
      expect(card!.positions.factories).toBeNull();
    },
  );

  it.each(SERVICE_PROMO_IDS)(
    '%s still appears on the products directory (service NOT deleted)',
    (id) => {
      const entries = getActivePromosFor('products');
      const found = entries.find((e) => e.promo.id === id);
      expect(found, `${id} should still appear on /find-products`).toBeDefined();
      expect(found!.promo.kind).toBe('service');
    },
  );
});
