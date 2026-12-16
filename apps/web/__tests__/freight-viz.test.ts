// __tests__/freight-viz.test.ts
//
// Math layer for the cart side-drawer fulfilment viz (owner-sealed
// 2026-12-16). The viz itself is UI; this file pins the pure
// arithmetic + the honest coverage/provenance roll-up the UI depends
// on. If a test here loosens, the viz will start making unverified
// claims — the sealed Visual Shipping Assistant memory says it must
// never do that.

import { describe, it, expect } from 'vitest';

import {
  CONTAINER_20FT,
  CONTAINER_40FT,
  CONTAINER_40HC,
  ALL_CONTAINERS,
  containerInternalM3,
  getContainerByKind,
} from '@/lib/im-freight/container-sizes';
import {
  computeCbmTotals,
  worseBasis,
  hasAnyProductOnlyDim,
  type ImDimensionsByProductId,
} from '@/lib/im-freight/cbm';
import {
  estimatePallets,
  palletUsableM3,
  palletGrossM3,
  PALLET_PACKING_EFFICIENCY,
} from '@/lib/im-freight/pallet-estimator';
import {
  fitInContainer,
  fitInAllContainers,
  smallestFittingContainer,
  CONTAINER_STOW_FACTOR,
} from '@/lib/im-freight/container-fit';
import {
  computeCartCoverage,
  basisLabel,
} from '@/lib/im-freight/cart-coverage';
import type { ImCartItem } from '@/lib/im-cart/cart-types';

function line(overrides: Partial<ImCartItem> = {}): ImCartItem {
  return {
    key: 'k1',
    kind: 'product',
    id: 'sku-1',
    supplier_id: 's1',
    supplier_slug: 's1',
    supplier_display_name: 'Supplier One',
    name: 'Line one',
    price_minor: 1000,
    currency: 'GBP',
    image_url: null,
    quantity: 1,
    variants: [],
    added_at: 0,
    ...overrides,
  };
}

describe('container-sizes', () => {
  it('matches sealed 20FT internals', () => {
    expect(CONTAINER_20FT.length_mm).toBe(5898);
    expect(CONTAINER_20FT.width_mm).toBe(2352);
    expect(CONTAINER_20FT.height_mm).toBe(2393);
  });

  it('40HC is taller than 40FT, same length', () => {
    expect(CONTAINER_40HC.length_mm).toBe(CONTAINER_40FT.length_mm);
    expect(CONTAINER_40HC.height_mm).toBeGreaterThan(CONTAINER_40FT.height_mm);
  });

  it('internal m³ increases 20FT < 40FT < 40HC', () => {
    const v20 = containerInternalM3(CONTAINER_20FT);
    const v40 = containerInternalM3(CONTAINER_40FT);
    const vhc = containerInternalM3(CONTAINER_40HC);
    expect(v20).toBeLessThan(v40);
    expect(v40).toBeLessThan(vhc);
    // Sanity: 20FT ≈ 33 m³, 40FT ≈ 67 m³
    expect(v20).toBeGreaterThan(32);
    expect(v20).toBeLessThan(35);
  });

  it('getContainerByKind round-trips', () => {
    for (const c of ALL_CONTAINERS) {
      expect(getContainerByKind(c.kind)).toBe(c);
    }
  });
});

describe('computeCbmTotals', () => {
  it('returns zeroed totals for an empty cart', () => {
    const t = computeCbmTotals([]);
    expect(t.total_m3).toBe(0);
    expect(t.total_kg).toBe(0);
    expect(t.total_lines).toBe(0);
    expect(t.lines_with_dims).toBe(0);
    expect(t.lines_missing_dims).toBe(0);
  });

  it('counts a line as missing dims when no dims map entry', () => {
    const items = [line({ id: 'a', weight_grams: 500 })];
    const t = computeCbmTotals(items, {});
    expect(t.total_m3).toBe(0);
    expect(t.total_kg).toBe(0.5);
    expect(t.lines_missing_dims).toBe(1);
    expect(t.lines_with_weight).toBe(1);
  });

  it('counts a line as missing dims when dims entry is null', () => {
    const items = [line({ id: 'a', weight_grams: 500 })];
    const dims: ImDimensionsByProductId = { a: null };
    const t = computeCbmTotals(items, dims);
    expect(t.lines_missing_dims).toBe(1);
    expect(t.lines_with_dims).toBe(0);
  });

  it('multiplies dims × quantity for the line volume', () => {
    const items = [line({ id: 'a', quantity: 3 })];
    const dims: ImDimensionsByProductId = {
      a: {
        length_cm: 10,
        width_cm: 10,
        height_cm: 10,
        basis: 'supplier_declared',
        scope: 'packed_shipping',
      },
    };
    const t = computeCbmTotals(items, dims);
    // 1000 cm³ × 3 = 3000 cm³ = 0.003 m³
    expect(t.total_m3).toBeCloseTo(0.003, 6);
    expect(t.lines_with_dims).toBe(1);
    expect(t.lines_missing_dims).toBe(0);
  });

  it('accumulates across lines and tracks coverage split', () => {
    const items = [
      line({ key: 'k1', id: 'a', quantity: 1, weight_grams: 1000 }),
      line({ key: 'k2', id: 'b', quantity: 2, weight_grams: 500 }),
      line({ key: 'k3', id: 'c', quantity: 1 }), // no weight
    ];
    const dims: ImDimensionsByProductId = {
      a: {
        length_cm: 20,
        width_cm: 20,
        height_cm: 20,
        basis: 'physically_verified',
        scope: 'packed_shipping',
      },
      b: null,
      // c absent
    };
    const t = computeCbmTotals(items, dims);
    expect(t.lines_with_dims).toBe(1);
    expect(t.lines_missing_dims).toBe(2);
    expect(t.lines_with_weight).toBe(2);
    expect(t.lines_missing_weight).toBe(1);
    expect(t.total_kg).toBe(2); // 1 + 2×0.5
    expect(t.total_quantity).toBe(4);
  });
});

describe('worseBasis', () => {
  it('returns the single argument when the other is null', () => {
    expect(worseBasis(null, 'supplier_declared')).toBe('supplier_declared');
    expect(worseBasis('physically_verified', null)).toBe('physically_verified');
  });

  it('prefers the weaker provenance', () => {
    expect(worseBasis('physically_verified', 'supplier_declared')).toBe(
      'supplier_declared',
    );
    expect(worseBasis('supplier_declared', 'researcher_estimated')).toBe(
      'researcher_estimated',
    );
    expect(worseBasis('physically_verified', 'researcher_estimated')).toBe(
      'researcher_estimated',
    );
  });
});

describe('hasAnyProductOnlyDim', () => {
  it('returns true when any dimmed line has product_only scope', () => {
    const items = [line({ id: 'a' }), line({ key: 'k2', id: 'b' })];
    const t = computeCbmTotals(items, {
      a: {
        length_cm: 10,
        width_cm: 10,
        height_cm: 10,
        basis: 'supplier_declared',
        scope: 'product_only',
      },
      b: null,
    });
    expect(hasAnyProductOnlyDim(t)).toBe(true);
  });

  it('is false when every dimmed line is packed_shipping', () => {
    const items = [line({ id: 'a' })];
    const t = computeCbmTotals(items, {
      a: {
        length_cm: 10,
        width_cm: 10,
        height_cm: 10,
        basis: 'supplier_declared',
        scope: 'packed_shipping',
      },
    });
    expect(hasAnyProductOnlyDim(t)).toBe(false);
  });
});

describe('estimatePallets', () => {
  it('zero volume → zero pallets', () => {
    const p = estimatePallets(0);
    expect(p.pallets).toBe(0);
    expect(p.remainder_m3).toBe(0);
    expect(p.last_pallet_fill).toBe(0);
  });

  it('usable volume equals gross × efficiency', () => {
    expect(palletUsableM3()).toBeCloseTo(
      palletGrossM3() * PALLET_PACKING_EFFICIENCY,
      6,
    );
  });

  it('ceils to the next pallet when a remainder exists', () => {
    const usable = palletUsableM3();
    const p = estimatePallets(usable + 0.001);
    expect(p.pallets).toBe(2);
    expect(p.last_pallet_fill).toBeGreaterThan(0);
    expect(p.last_pallet_fill).toBeLessThan(0.5);
  });

  it('exactly one usable m³ fills one pallet to 100%', () => {
    const p = estimatePallets(palletUsableM3());
    expect(p.pallets).toBe(1);
    expect(p.last_pallet_fill).toBeCloseTo(1, 6);
  });
});

describe('fitInContainer', () => {
  it('reports comfortably when well below both gates', () => {
    const fit = fitInContainer(CONTAINER_20FT, 1, 1);
    expect(fit.verdict).toBe('fits_comfortably');
    expect(fit.volume_pct).toBeLessThan(0.1);
  });

  it('tight when worst gate is between 90% and 100%', () => {
    const volUsable = containerInternalM3(CONTAINER_20FT) * CONTAINER_STOW_FACTOR;
    const fit = fitInContainer(CONTAINER_20FT, volUsable * 0.95, 1);
    expect(fit.verdict).toBe('fits_tight');
    expect(fit.volume_pct).toBeGreaterThanOrEqual(0.9);
    expect(fit.volume_pct).toBeLessThan(1);
  });

  it('overflows_volume when only volume is over', () => {
    const volUsable = containerInternalM3(CONTAINER_20FT) * CONTAINER_STOW_FACTOR;
    const fit = fitInContainer(CONTAINER_20FT, volUsable * 1.5, 1);
    expect(fit.verdict).toBe('overflows_volume');
  });

  it('overflows_weight when only weight is over', () => {
    const fit = fitInContainer(CONTAINER_20FT, 1, 1_000_000);
    expect(fit.verdict).toBe('overflows_weight');
  });

  it('overflows_both when both are over', () => {
    const volUsable = containerInternalM3(CONTAINER_20FT) * CONTAINER_STOW_FACTOR;
    const fit = fitInContainer(CONTAINER_20FT, volUsable * 2, 1_000_000);
    expect(fit.verdict).toBe('overflows_both');
  });

  it('fitInAllContainers returns one entry per standard container', () => {
    const fits = fitInAllContainers(5, 1000);
    expect(fits.length).toBe(ALL_CONTAINERS.length);
    expect(fits.map((f) => f.container.kind)).toEqual(['20FT', '40FT', '40HC']);
  });
});

describe('smallestFittingContainer', () => {
  it('picks 20FT for a small load', () => {
    const f = smallestFittingContainer(5, 500);
    expect(f?.container.kind).toBe('20FT');
  });

  it('falls through to 40FT when 20FT overflows', () => {
    const vol20 = containerInternalM3(CONTAINER_20FT) * CONTAINER_STOW_FACTOR;
    const f = smallestFittingContainer(vol20 * 1.2, 1000);
    expect(f?.container.kind).toBe('40FT');
  });

  it('returns null when even the largest overflows', () => {
    const volHC = containerInternalM3(CONTAINER_40HC) * CONTAINER_STOW_FACTOR;
    const f = smallestFittingContainer(volHC * 3, 1000);
    expect(f).toBeNull();
  });
});

describe('computeCartCoverage', () => {
  it('reports none when nothing has dims', () => {
    const t = computeCbmTotals([line({ id: 'a' })], {});
    const c = computeCartCoverage(t);
    expect(c.dims.level).toBe('none');
    expect(c.worst_dim_basis).toBeNull();
  });

  it('reports partial and surfaces the weaker basis', () => {
    const items = [
      line({ key: 'k1', id: 'a' }),
      line({ key: 'k2', id: 'b' }),
      line({ key: 'k3', id: 'c' }),
    ];
    const t = computeCbmTotals(items, {
      a: {
        length_cm: 10,
        width_cm: 10,
        height_cm: 10,
        basis: 'physically_verified',
        scope: 'packed_shipping',
      },
      b: {
        length_cm: 5,
        width_cm: 5,
        height_cm: 5,
        basis: 'researcher_estimated',
        scope: 'packed_shipping',
      },
      c: null,
    });
    const c = computeCartCoverage(t);
    expect(c.dims.level).toBe('partial');
    expect(c.dims.covered).toBe(2);
    expect(c.dims.total).toBe(3);
    expect(c.worst_dim_basis).toBe('researcher_estimated');
  });

  it('reports full when every line has dims', () => {
    const items = [line({ id: 'a' })];
    const t = computeCbmTotals(items, {
      a: {
        length_cm: 10,
        width_cm: 10,
        height_cm: 10,
        basis: 'supplier_declared',
        scope: 'packed_shipping',
      },
    });
    const c = computeCartCoverage(t);
    expect(c.dims.level).toBe('full');
    expect(c.dims.pct).toBe(1);
    expect(c.worst_dim_basis).toBe('supplier_declared');
  });

  it('surfaces product_only scope so the UI can warn', () => {
    const items = [line({ id: 'a' })];
    const t = computeCbmTotals(items, {
      a: {
        length_cm: 10,
        width_cm: 10,
        height_cm: 10,
        basis: 'supplier_declared',
        scope: 'product_only',
      },
    });
    const c = computeCartCoverage(t);
    expect(c.has_product_only_dims).toBe(true);
  });
});

describe('basisLabel', () => {
  it('never claims verified for a null basis', () => {
    expect(basisLabel(null)).toBe('Unconfirmed');
  });

  it('matches the sealed vocabulary', () => {
    expect(basisLabel('supplier_declared')).toBe('Supplier declared');
    expect(basisLabel('researcher_estimated')).toBe('Researcher estimate');
    expect(basisLabel('physically_verified')).toBe('Physically verified');
  });
});
