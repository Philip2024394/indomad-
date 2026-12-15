// Regression tests for the ImVariantMatrix → ImVariantGroup adapter.
//
// Phase 2C (owner 2026-12-14): the adapter is the bridge that lets the
// existing single-axis product-page renderer serve multi-axis cycle4
// products. These tests encode the honesty invariants from the Phase 2B
// authorisation and the Phase 2C directive:
//
//   - row count == combinations count (no Cartesian fill, no synthesis)
//   - row id == source combination id (preserve original variant id)
//   - price_minor_override + stock_count pass through verbatim (null stays null)
//   - unresolved axis labels pass through source → customer unchanged
//   - image preference order: combination.image_url > first axis-value image

import { describe, it, expect } from 'vitest';
import type { ImVariantMatrix } from '@/lib/im-variants/matrix-types';
import {
  matrixToGroup,
  resolveRenderableVariantGroup,
} from '@/lib/im-variants/matrix-to-group-adapter';

function singleAxis(): ImVariantMatrix {
  return {
    axes: [
      {
        key: 'colour',
        label_source: 'Warna',
        label_customer: 'Colour',
        values: [
          {
            id: 'c1',
            name_source: 'Hitam',
            name_customer: 'Black',
            image_url: 'https://cf.example/axis-black.jpg',
          },
          { id: 'c2', name_source: 'Putih', name_customer: 'White' },
        ],
      },
    ],
    combinations: [
      {
        id: 'v-1',
        axis_values: { colour: 'c1' },
        price_minor_override: null,
        stock_count: null,
      },
      {
        id: 'v-2',
        axis_values: { colour: 'c2' },
        price_minor_override: null,
        stock_count: null,
      },
    ],
    source_provenance: { source_system: 'shopee', unresolved_axis_keys: [] },
  };
}

function multiAxis(): ImVariantMatrix {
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
        template_key: 'clothing-adult',
        values: [
          { id: 's1', name_source: 'M', name_customer: 'M' },
          { id: 's2', name_source: 'L', name_customer: 'L' },
        ],
      },
    ],
    combinations: [
      {
        id: 'v-a',
        axis_values: { colour: 'c1', size: 's1' },
        price_minor_override: null,
        stock_count: null,
        image_url: 'https://cf.example/combo-a.jpg',
      },
      {
        id: 'v-b',
        axis_values: { colour: 'c1', size: 's2' },
        price_minor_override: null,
        stock_count: null,
      },
      {
        id: 'v-c',
        axis_values: { colour: 'c2', size: 's1' },
        price_minor_override: 1299,
        stock_count: 4,
        stock_basis: 'independently_verified',
      },
    ],
    source_provenance: { source_system: 'shopee', unresolved_axis_keys: [] },
  };
}

describe('matrixToGroup — single-axis', () => {
  const r = matrixToGroup(singleAxis());

  it('produces exactly one row per combination (no Cartesian fill)', () => {
    expect(r.group.rows).toHaveLength(2);
  });

  it('uses customer labels for group label and row names', () => {
    expect(r.group.label).toBe('Colour');
    expect(r.group.rows[0]!.name).toBe('Black');
    expect(r.group.rows[1]!.name).toBe('White');
  });

  it('preserves source combination ids verbatim', () => {
    expect(r.group.rows[0]!.id).toBe('v-1');
    expect(r.group.rows[1]!.id).toBe('v-2');
  });

  it('inherits the axis-value image when no combination image is set', () => {
    expect(r.group.rows[0]!.image_url).toBe('https://cf.example/axis-black.jpg');
    expect(r.group.rows[1]!.image_url).toBeNull();
  });

  it('preserves null price and null stock', () => {
    for (const row of r.group.rows) {
      expect(row.price_minor_override).toBeNull();
      expect(row.stock_count).toBeNull();
    }
  });
});

describe('matrixToGroup — multi-axis', () => {
  const r = matrixToGroup(multiAxis());

  it('produces exactly one row per source combination', () => {
    expect(r.group.rows).toHaveLength(3);
  });

  it('builds a composite group label joining axis customer labels', () => {
    expect(r.group.label).toBe('Colour · Size');
  });

  it('builds composite row names in axis order', () => {
    expect(r.group.rows[0]!.name).toBe('Black · M');
    expect(r.group.rows[1]!.name).toBe('Black · L');
    expect(r.group.rows[2]!.name).toBe('White · M');
  });

  it('preserves source combination ids verbatim across all rows', () => {
    expect(r.group.rows.map((x) => x.id)).toEqual(['v-a', 'v-b', 'v-c']);
  });

  it('prefers combination image over axis-value image when both exist', () => {
    expect(r.group.rows[0]!.image_url).toBe('https://cf.example/combo-a.jpg');
  });

  it('passes through price_minor_override and stock_count without mutation', () => {
    expect(r.group.rows[0]!.price_minor_override).toBeNull();
    expect(r.group.rows[0]!.stock_count).toBeNull();
    expect(r.group.rows[2]!.price_minor_override).toBe(1299);
    expect(r.group.rows[2]!.stock_count).toBe(4);
    expect(r.group.rows[2]!.stock_basis).toBe('independently_verified');
  });

  it('inherits the first axis with a template_key for size-chart', () => {
    expect(r.group.template_key).toBe('clothing-adult');
  });
});

describe('matrixToGroup — honesty invariants on the adapter', () => {
  it('row count equals combinations count — never Cartesian-filled', () => {
    const m = multiAxis();
    // 2 colours × 2 sizes = 4 Cartesian; only 3 combinations in source.
    // Adapter must emit 3 rows, NOT 4.
    const r = matrixToGroup(m);
    expect(r.group.rows).toHaveLength(m.combinations.length);
    expect(r.group.rows).not.toHaveLength(4);
  });

  it('unresolved axis labels pass through as customer labels unchanged', () => {
    const m: ImVariantMatrix = {
      axes: [
        {
          key: 'other',
          label_source: 'PILIH RASA',
          label_customer: 'PILIH RASA',
          values: [
            { id: 'r1', name_source: 'Coklat', name_customer: 'Coklat' },
            { id: 'r2', name_source: 'Vanilla', name_customer: 'Vanilla' },
          ],
        },
      ],
      combinations: [
        {
          id: 'v-x',
          axis_values: { other: 'r1' },
          price_minor_override: null,
          stock_count: null,
        },
      ],
      source_provenance: {
        source_system: 'shopee',
        unresolved_axis_keys: ['PILIH RASA'],
      },
    };
    const r = matrixToGroup(m);
    expect(r.group.label).toBe('PILIH RASA');
    expect(r.group.rows[0]!.name).toBe('Coklat');
    expect(r.source_provenance.unresolved_axis_keys).toContain('PILIH RASA');
  });
});

describe('resolveRenderableVariantGroup', () => {
  it('prefers explicit `variants` over `variants_matrix`', () => {
    const r = resolveRenderableVariantGroup({
      variants: {
        label: 'Size',
        rows: [{ id: 's-m', name: 'M', axis: 'size' }],
      },
      variants_matrix: multiAxis(),
    });
    expect(r?.source).toBe('variants');
    expect(r?.group.rows[0]!.id).toBe('s-m');
  });

  it('adapts `variants_matrix` when `variants` is absent', () => {
    const r = resolveRenderableVariantGroup({ variants_matrix: multiAxis() });
    expect(r?.source).toBe('variants_matrix');
    expect(r?.group.rows).toHaveLength(3);
    expect(r?.matrix).toBeDefined();
  });

  it('returns null when neither field is set', () => {
    expect(resolveRenderableVariantGroup({})).toBeNull();
  });

  it('returns null when variants_matrix has zero combinations', () => {
    const m: ImVariantMatrix = {
      axes: [
        {
          key: 'colour',
          label_source: 'Warna',
          label_customer: 'Colour',
          values: [{ id: 'c1', name_source: 'Hitam', name_customer: 'Black' }],
        },
      ],
      combinations: [],
      source_provenance: { source_system: 'shopee', unresolved_axis_keys: [] },
    };
    expect(resolveRenderableVariantGroup({ variants_matrix: m })).toBeNull();
  });
});
