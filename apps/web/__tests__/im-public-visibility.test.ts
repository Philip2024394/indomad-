import { describe, it, expect } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';
import { IM_MOCK_PRODUCTS } from '@/lib/im-cart/mock-catalogue';
import {
  evaluatePublicVisibility,
  isPubliclyVisible,
  isPurchasable,
  defaultPublicationMode,
} from '@/lib/im-cart/im-public-visibility';
import { applyOverride } from '@/lib/im-cart/hq-overrides';
import type { ImProductOverride, ImProductOverridesFile } from '@/lib/im-cart/hq-overrides';
import type { ImMockProduct } from '@/lib/im-cart/mock-catalogue';

// Owner directive 2026-12-14 (Phase 2A P1 — original gate seal):
//   "Test all 95 Cycle 4 records and the nine base records.
//    Confirm that none of the 95 research records becomes publicly
//    visible or purchasable through the new logic."
//
// Owner directive 2026-12-14 (GET THE PRODUCTS LIVE ON THE DEV APP —
// superseding publication posture, NOT superseding the gate itself):
//   "Use Coming soon where commercial details remain unconfirmed.
//    Preserve the existing publication and purchase gates. Do not
//    bypass security or commercial controls."
//
// What changed: the overrides file now sets `publication_mode:
// 'coming_soon'` on 88 cycle4 records + all 5 Round-2 research
// samples, and `publication_mode: 'hidden'` + `is_active: false` on
// the 7 trademark-risk cycle4 records. The gate itself still refuses
// `published` without full evidence and still forces `purchasable:
// false` for `coming_soon` — the invariants the original tests were
// protecting are intact; their surface assertions have moved.
//
// This file loads the CURRENT on-disk overrides at
// `apps/web/data/hq-product-overrides.json` as the fixture. No mutation
// of that file is allowed by these tests.

function loadOverrides(): ImProductOverridesFile {
  const p = path.resolve(
    __dirname,
    '..',
    'data',
    'hq-product-overrides.json',
  );
  return JSON.parse(fs.readFileSync(p, 'utf8')) as ImProductOverridesFile;
}

const overrides = loadOverrides();

function finding(base: ImMockProduct) {
  const override = overrides[base.id];
  const merged = applyOverride(base, override);
  return evaluatePublicVisibility(base, override, merged);
}

const cycle4 = IM_MOCK_PRODUCTS.filter((p) => p.id.startsWith('cycle4-'));
const base9 = IM_MOCK_PRODUCTS.filter((p) => !p.id.startsWith('cycle4-'));

describe('publication gate — fixture integrity', () => {
  it('catalogue has 9 base records + 95 cycle4 records', () => {
    expect(base9.length).toBe(9);
    expect(cycle4.length).toBe(95);
    expect(IM_MOCK_PRODUCTS.length).toBe(104);
  });

  it('on-disk overrides split cycle4 into 84 coming_soon (active) + 11 hidden (trademark-risk, inactive)', () => {
    // Owner directive 2026-12-14 (GET THE PRODUCTS LIVE ON THE DEV APP):
    // non-trademark cycle4 records opt into `coming_soon` so customers
    // see a pre-launch placement with purchase disabled; the 11
    // trademark-risk records remain fully hidden and inactive. The
    // trademark set includes direct references (sepatu-samba, sepatu-
    // lari-adidas, bape-style, jaket-full-zipper-hoodie-bape, iphone-15,
    // cp-comp-ny, ston-islnd) plus vowel-obfuscated "adds" (= adidas)
    // forms: tracktop-adds-superstar, 100-baru-adds-handball-spezial
    // (three colourways).
    const cycleOverrides = Object.entries(overrides).filter(([id]) =>
      id.startsWith('cycle4-'),
    );
    expect(cycleOverrides.length).toBe(95);

    const comingSoon = cycleOverrides.filter(
      ([, o]) => o.publication_mode === 'coming_soon',
    );
    const hidden = cycleOverrides.filter(
      ([, o]) => o.publication_mode === 'hidden',
    );
    expect(comingSoon.length).toBe(84);
    expect(hidden.length).toBe(11);

    // Every coming_soon record must stay active; every hidden record
    // must be inactive and tagged with the trademark_risk flag.
    for (const [, o] of comingSoon) {
      expect(o.is_active).not.toBe(false);
    }
    for (const [, o] of hidden) {
      expect(o.is_active).toBe(false);
      expect(o.trademark_risk).toBe(true);
    }
  });

  it('on-disk overrides promote all 5 Round-2 research samples to coming_soon', () => {
    const round2Ids = [
      'hex-key-set-9pc-s2-steel-ball-point',
      'adjustable-digital-soldering-iron-60w',
      'digital-clamp-multimeter-600a-ncv',
      'socket-wrench-set-12pc-half-inch-drive',
      'socket-and-drill-bit-kit-53pc-quarter-inch',
    ];
    for (const id of round2Ids) {
      expect(overrides[id]?.publication_mode).toBe('coming_soon');
    }
  });
});

describe('publication gate — 95 cycle4 records', () => {
  it('84 non-trademark cycle4 records are publicly visible under coming_soon', () => {
    const visible = cycle4.filter((p) => finding(p).public_visible);
    expect(visible.length).toBe(84);
  });

  it('none of the 95 cycle4 records are purchasable (invariant preserved)', () => {
    // The point of coming_soon is "visible but NOT purchasable". This
    // assertion is the load-bearing safety invariant from the original
    // owner directive — it must still hold.
    const purchasable = cycle4.filter((p) => finding(p).purchasable);
    expect(purchasable).toHaveLength(0);
  });

  it('cycle4 status splits into COMING_SOON (84) and gate-blocked HIDDEN (11)', () => {
    // 84 non-trademark records: COMING_SOON short-circuit (public but
    // not purchasable). 11 trademark records: override flips them to
    // publication_mode='hidden' → gate returns an early hidden status
    // (RESEARCH / INCOMPLETE / HIDDEN variant depending on evidence).
    const byStatus = new Map<string, number>();
    for (const p of cycle4) {
      const s = finding(p).status;
      byStatus.set(s, (byStatus.get(s) ?? 0) + 1);
    }
    expect(byStatus.get('COMING_SOON')).toBe(84);

    // All non-COMING_SOON statuses must be non-visible states.
    for (const p of cycle4) {
      const f = finding(p);
      if (f.status !== 'COMING_SOON') {
        expect(f.public_visible, `${p.id} should be hidden`).toBe(false);
        expect(f.purchasable, `${p.id} should not be purchasable`).toBe(false);
      }
    }
  });

  it('synthetic publication_mode="published" cycle4 override alone does NOT grant visibility', () => {
    // The published-mode evidence gate is unchanged. Since the real
    // overrides are now coming_soon, we synthesise a published override
    // in-memory to prove the published branch still refuses records
    // without supplier/price/rights evidence.
    const sample = cycle4[0]!;
    const synthetic: ImProductOverride = { publication_mode: 'published' };
    const merged = applyOverride(sample, synthetic);
    const f = evaluatePublicVisibility(sample, synthetic, merged);
    expect(f.publication_mode).toBe('published');
    expect(f.public_visible).toBe(false);
    expect(f.purchasable).toBe(false);
  });

  it('synthetic cycle4 override with publication_mode="hidden" is still hidden', () => {
    // Confirms monotonicity on the hidden branch — gate never promotes.
    const sample = cycle4[0]!;
    const synthetic: ImProductOverride = { publication_mode: 'hidden' };
    const merged = applyOverride(sample, synthetic);
    const f = evaluatePublicVisibility(sample, synthetic, merged);
    expect(f.public_visible).toBe(false);
    expect(f.purchasable).toBe(false);
  });
});

describe('publication gate — 9 base records', () => {
  // The base-9 records are hand-authored. Six are is_research_sample:true
  // (round-2 workshop samples + tool safety lanyard) and should be
  // hidden until an admin promotes them. Three (mock-01, demo-belt,
  // zentor tool-storage-bag) are non-research baseline products — their
  // visibility depends on their price_basis.

  it('research samples default to publication_mode="hidden" when no override is present', () => {
    // The defaultPublicationMode function is unchanged: research
    // samples with no override would be hidden. Five of the base-9
    // records (the Round-2 workshop samples) NOW carry a coming_soon
    // override per the 2026-12-14 Get-Products-Live directive, so this
    // test asserts the default behaviour directly rather than through
    // the finding() helper (which merges in the real override).
    const research = base9.filter((p) => p.is_research_sample === true);
    expect(research.length).toBeGreaterThan(0);
    for (const p of research) {
      expect(defaultPublicationMode(p)).toBe('hidden');
    }
  });

  it('Round-2 research samples with coming_soon overrides are public but NOT purchasable', () => {
    // Owner directive 2026-12-14: 5 Round-2 records opt into
    // coming_soon. They must render in the public catalogue with
    // purchasable=false.
    const round2Ids = new Set([
      'hex-key-set-9pc-s2-steel-ball-point',
      'adjustable-digital-soldering-iron-60w',
      'digital-clamp-multimeter-600a-ncv',
      'socket-wrench-set-12pc-half-inch-drive',
      'socket-and-drill-bit-kit-53pc-quarter-inch',
    ]);
    const round2 = base9.filter((p) => round2Ids.has(p.id));
    expect(round2.length).toBe(round2Ids.size);
    for (const p of round2) {
      const f = finding(p);
      expect(f.status, `${p.id} status`).toBe('COMING_SOON');
      expect(f.public_visible, `${p.id} public_visible`).toBe(true);
      expect(f.purchasable, `${p.id} purchasable`).toBe(false);
    }
  });

  it('non-research baseline records default to publication_mode="published"', () => {
    const nonResearch = base9.filter((p) => p.is_research_sample !== true);
    expect(nonResearch.length).toBeGreaterThan(0);
    for (const p of nonResearch) {
      expect(defaultPublicationMode(p)).toBe('published');
    }
  });

  it('no base-9 record is purchasable (price_basis never supplier_confirmed in base catalogue)', () => {
    // The sealed catalogue only carries 'prototype_mock' and
    // 'indicative_reference' — supplier-confirmed prices land once
    // real supplier dossiers exist. Until then, the purchase gate
    // correctly refuses every base-9 record.
    const purchasable = base9.filter((p) => finding(p).purchasable);
    expect(purchasable).toHaveLength(0);
  });
});

describe('publication gate — scenario matrix', () => {
  // Explicit scenarios covering the main gate transitions. These use
  // the catalogue records as subjects but construct synthetic overrides
  // IN-MEMORY — the on-disk overrides file is NEVER mutated by these
  // tests.
  const sampleCycle4 = cycle4[0]!;
  const sampleBaseResearch = base9.find((p) => p.is_research_sample)!;
  const sampleBaseNonResearch = base9.find((p) => !p.is_research_sample)!;

  it('scenario: synthetic override with publication_mode="hidden" overrides a research-sample into definitely hidden', () => {
    const override: ImProductOverride = { publication_mode: 'hidden' };
    const merged = applyOverride(sampleBaseResearch, override);
    const f = evaluatePublicVisibility(sampleBaseResearch, override, merged);
    expect(f.public_visible).toBe(false);
  });

  it('scenario: synthetic override with publication_mode="coming_soon" → public_visible, NOT purchasable', () => {
    // 2026-12-14 Get-Products-Live directive: coming_soon short-circuits
    // to public_visible=true, purchasable=false, regardless of
    // price_basis. The purchase gate is still enforced.
    const override: ImProductOverride = {
      publication_mode: 'coming_soon',
    };
    const merged = applyOverride(sampleBaseNonResearch, override);
    const f = evaluatePublicVisibility(
      sampleBaseNonResearch,
      override,
      merged,
    );
    expect(f.status).toBe('COMING_SOON');
    expect(f.public_visible).toBe(true);
    expect(f.purchasable).toBe(false);
  });

  it('scenario: cycle4 record with synthetic publication_mode="hidden" is still hidden', () => {
    // Confirms monotonicity — the gate never promotes a record; it
    // only blocks. This is the complement of the cycle4 group test
    // above (which runs against the real overrides).
    const override: ImProductOverride = { publication_mode: 'hidden' };
    const merged = applyOverride(sampleCycle4, override);
    const f = evaluatePublicVisibility(sampleCycle4, override, merged);
    expect(f.public_visible).toBe(false);
    expect(f.purchasable).toBe(false);
  });

  it('scenario: isPubliclyVisible and isPurchasable match evaluatePublicVisibility', () => {
    for (const p of IM_MOCK_PRODUCTS.slice(0, 20)) {
      const override = overrides[p.id];
      const merged = applyOverride(p, override);
      const f = evaluatePublicVisibility(p, override, merged);
      expect(isPubliclyVisible(p, override, merged)).toBe(f.public_visible);
      expect(isPurchasable(p, override, merged)).toBe(f.purchasable);
    }
  });
});

describe('publication gate — on-disk override immutability', () => {
  it('reading the file after the test suite yields the same cycle4 count and modes', () => {
    const after = loadOverrides();
    const beforeKeys = Object.keys(overrides).sort();
    const afterKeys = Object.keys(after).sort();
    expect(afterKeys).toEqual(beforeKeys);
    for (const k of beforeKeys) {
      expect(after[k]?.publication_mode).toBe(overrides[k]?.publication_mode);
      expect(after[k]?.is_active).toBe(overrides[k]?.is_active);
    }
  });
});
