// Regression tests for the Phase 2B multi-axis variant validator.
//
// These tests encode the owner's Phase 2B invariants as executable
// guard-rails. If any of them fail, the recovery pipeline is wrong — do
// NOT weaken the test to make it pass without an owner decision.

import { describe, it, expect } from 'vitest';
import type { ImVariantMatrix } from '@/lib/im-variants/matrix-types';
import {
  validateVariantMatrix,
  findAxis,
  findAxisValue,
  isVariantMatrix,
} from '@/lib/im-variants/matrix-validate';

function baseMatrix(overrides: Partial<ImVariantMatrix> = {}): ImVariantMatrix {
  return {
    axes: [
      {
        key: 'colour',
        label_source: 'Warna',
        label_customer: 'Colour',
        values: [
          { id: 'c1', name_source: 'Hitam', name_customer: 'Black' },
          { id: 'c2', name_source: 'Putih', name_customer: 'White' },
        ],
      },
      {
        key: 'size',
        label_source: 'Ukuran',
        label_customer: 'Size',
        values: [
          { id: 's1', name_source: 'M', name_customer: 'M' },
          { id: 's2', name_source: 'L', name_customer: 'L' },
        ],
      },
    ],
    combinations: [
      {
        id: 'v-001',
        axis_values: { colour: 'c1', size: 's1' },
        price_minor_override: null,
        stock_count: null,
      },
      {
        id: 'v-002',
        axis_values: { colour: 'c1', size: 's2' },
        price_minor_override: null,
        stock_count: null,
      },
      {
        id: 'v-003',
        axis_values: { colour: 'c2', size: 's1' },
        price_minor_override: null,
        stock_count: null,
      },
    ],
    source_provenance: {
      source_system: 'shopee',
      source_product_id: '12345',
      captured_at: '2026-12-14',
      unresolved_axis_keys: [],
    },
    ...overrides,
  };
}

describe('validateVariantMatrix — happy path', () => {
  it('accepts a well-formed multi-axis matrix with no verified prices or stock', () => {
    const errors = validateVariantMatrix(baseMatrix());
    expect(errors).toEqual([]);
  });

  it('accepts a single-axis matrix (axes.length === 1)', () => {
    const errors = validateVariantMatrix({
      axes: [
        {
          key: 'colour',
          label_source: 'Warna',
          label_customer: 'Colour',
          values: [{ id: 'c1', name_source: 'Hitam', name_customer: 'Black' }],
        },
      ],
      combinations: [
        {
          id: 'v-001',
          axis_values: { colour: 'c1' },
          price_minor_override: null,
          stock_count: null,
        },
      ],
      source_provenance: { source_system: 'shopee', unresolved_axis_keys: [] },
    });
    expect(errors).toEqual([]);
  });
});

describe('validateVariantMatrix — honesty invariants', () => {
  it('rejects a non-null price_minor_override when verified prices are not allowed', () => {
    const m = baseMatrix();
    const withPrice = {
      ...m,
      combinations: [
        { ...m.combinations[0]!, price_minor_override: 1299 },
        ...m.combinations.slice(1),
      ],
    };
    const errors = validateVariantMatrix(withPrice);
    expect(errors.some((e) => e.code === 'INVENTED_PRICE')).toBe(true);
  });

  it('allows a non-null price_minor_override when explicitly opted in', () => {
    const m = baseMatrix();
    const withPrice = {
      ...m,
      combinations: [
        { ...m.combinations[0]!, price_minor_override: 1299 },
        ...m.combinations.slice(1),
      ],
    };
    const errors = validateVariantMatrix(withPrice, {
      allow_verified_price: true,
    });
    expect(errors.some((e) => e.code === 'INVENTED_PRICE')).toBe(false);
  });

  it('rejects a non-null stock_count by default', () => {
    const m = baseMatrix();
    const withStock = {
      ...m,
      combinations: [
        { ...m.combinations[0]!, stock_count: 17 },
        ...m.combinations.slice(1),
      ],
    };
    const errors = validateVariantMatrix(withStock);
    expect(errors.some((e) => e.code === 'INVENTED_STOCK')).toBe(true);
  });
});

describe('validateVariantMatrix — structural errors', () => {
  it('rejects empty axes', () => {
    const errors = validateVariantMatrix({
      axes: [],
      combinations: [],
      source_provenance: { source_system: 'shopee', unresolved_axis_keys: [] },
    });
    expect(errors.some((e) => e.code === 'EMPTY_AXES')).toBe(true);
  });

  it('rejects empty combinations', () => {
    const errors = validateVariantMatrix({ ...baseMatrix(), combinations: [] });
    expect(errors.some((e) => e.code === 'EMPTY_COMBINATIONS')).toBe(true);
  });

  it('rejects duplicate axis keys', () => {
    const m = baseMatrix();
    const errors = validateVariantMatrix({
      ...m,
      axes: [m.axes[0]!, m.axes[0]!],
    });
    expect(errors.some((e) => e.code === 'DUPLICATE_AXIS_KEY')).toBe(true);
  });

  it('rejects axes with duplicate value ids', () => {
    const errors = validateVariantMatrix({
      ...baseMatrix(),
      axes: [
        {
          key: 'colour',
          label_source: 'Warna',
          label_customer: 'Colour',
          values: [
            { id: 'c1', name_source: 'Hitam', name_customer: 'Black' },
            { id: 'c1', name_source: 'Hitam', name_customer: 'Black' },
          ],
        },
      ],
    });
    expect(errors.some((e) => e.code === 'DUPLICATE_AXIS_VALUE_ID')).toBe(true);
  });

  it('rejects axes using an enum value that is not in the canonical 10-axis set', () => {
    const errors = validateVariantMatrix({
      ...baseMatrix(),
      axes: [
        {
          // @ts-expect-error — deliberately invalid enum to prove validator catches it
          key: 'not-a-real-axis',
          label_source: 'xxx',
          label_customer: 'xxx',
          values: [{ id: 'c1', name_source: 'Hitam', name_customer: 'Black' }],
        },
      ],
    });
    expect(errors.some((e) => e.code === 'INVALID_AXIS_ENUM')).toBe(true);
  });
});

describe('validateVariantMatrix — combination integrity', () => {
  it('rejects combinations that miss an axis', () => {
    const m = baseMatrix();
    const errors = validateVariantMatrix({
      ...m,
      combinations: [
        {
          id: 'v-missing',
          axis_values: { colour: 'c1' }, // no `size`
          price_minor_override: null,
          stock_count: null,
        },
      ],
    });
    expect(errors.some((e) => e.code === 'COMBINATION_AXIS_MISSING')).toBe(true);
  });

  it('rejects combinations that reference an undeclared axis', () => {
    const m = baseMatrix();
    const errors = validateVariantMatrix({
      ...m,
      combinations: [
        {
          id: 'v-weird',
          axis_values: { colour: 'c1', size: 's1', material: 'mystery' },
          price_minor_override: null,
          stock_count: null,
        },
      ],
    });
    expect(errors.some((e) => e.code === 'COMBINATION_AXIS_UNKNOWN')).toBe(true);
  });

  it('rejects combinations that use an axis-value id not declared on that axis', () => {
    const m = baseMatrix();
    const errors = validateVariantMatrix({
      ...m,
      combinations: [
        {
          id: 'v-ghost',
          axis_values: { colour: 'c-does-not-exist', size: 's1' },
          price_minor_override: null,
          stock_count: null,
        },
      ],
    });
    expect(errors.some((e) => e.code === 'COMBINATION_VALUE_UNKNOWN')).toBe(true);
  });

  it('rejects duplicate combination ids', () => {
    const m = baseMatrix();
    const errors = validateVariantMatrix({
      ...m,
      combinations: [
        m.combinations[0]!,
        { ...m.combinations[1]!, id: 'v-001' /* collides with [0] */ },
      ],
    });
    expect(errors.some((e) => e.code === 'DUPLICATE_COMBINATION_ID')).toBe(true);
  });

  it('rejects when combination count exceeds Cartesian ceiling (fabrication guard)', () => {
    // 2 colours × 2 sizes = 4 Cartesian combos. Declaring 5 means at
    // least one combination was fabricated or duplicated.
    const m = baseMatrix();
    const errors = validateVariantMatrix({
      ...m,
      combinations: [
        { id: 'v1', axis_values: { colour: 'c1', size: 's1' }, price_minor_override: null, stock_count: null },
        { id: 'v2', axis_values: { colour: 'c1', size: 's2' }, price_minor_override: null, stock_count: null },
        { id: 'v3', axis_values: { colour: 'c2', size: 's1' }, price_minor_override: null, stock_count: null },
        { id: 'v4', axis_values: { colour: 'c2', size: 's2' }, price_minor_override: null, stock_count: null },
        { id: 'v5', axis_values: { colour: 'c1', size: 's1' }, price_minor_override: null, stock_count: null },
      ],
    });
    expect(errors.some((e) => e.code === 'COMBINATIONS_EXCEED_CARTESIAN')).toBe(true);
  });

  it('does NOT auto-fill Cartesian combinations — source subset is legal', () => {
    // 2×2 = 4 ceiling; only 3 declared. Must pass.
    const errors = validateVariantMatrix(baseMatrix());
    expect(errors).toEqual([]);
  });
});

describe('helpers', () => {
  it('findAxis returns the matching axis', () => {
    const m = baseMatrix();
    expect(findAxis(m, 'colour')?.key).toBe('colour');
    expect(findAxis(m, 'material')).toBeNull();
  });

  it('findAxisValue returns the matching value descriptor', () => {
    const m = baseMatrix();
    expect(findAxisValue(m, 'colour', 'c1')?.name_source).toBe('Hitam');
    expect(findAxisValue(m, 'colour', 'c99')).toBeNull();
    expect(findAxisValue(m, 'material', 'c1')).toBeNull();
  });

  it('isVariantMatrix accepts structurally-plausible objects only', () => {
    expect(isVariantMatrix(baseMatrix())).toBe(true);
    expect(isVariantMatrix(null)).toBe(false);
    expect(isVariantMatrix({})).toBe(false);
    expect(isVariantMatrix({ axes: [], combinations: [] })).toBe(false);
  });
});
