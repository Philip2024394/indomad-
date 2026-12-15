import { describe, it, expect } from 'vitest';
import type { ImVariantMatrix } from '@/lib/im-variants/matrix-types';
import {
  collectImageReferences,
  countImageReferences,
  publicRenderBlockers,
} from '@/lib/im-variants/matrix-images';

function makeMatrix(): ImVariantMatrix {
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
            image_url: 'https://cf.shopee.co.id/file/colour-black.jpg',
          },
          {
            id: 'c2',
            name_source: 'Putih',
            name_customer: 'White',
            image_url: 'https://cf.shopee.co.id/file/colour-white.jpg',
          },
          {
            id: 'c3',
            name_source: 'Merah',
            name_customer: 'Red',
            image_url: null,
          },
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
        image_url: 'https://cf.shopee.co.id/file/combo-black-m.jpg',
      },
      {
        id: 'v-002',
        axis_values: { colour: 'c2', size: 's1' },
        price_minor_override: null,
        stock_count: null,
      },
    ],
    source_provenance: {
      source_system: 'shopee',
      source_product_id: '12345',
      unresolved_axis_keys: [],
    },
  };
}

describe('collectImageReferences', () => {
  it('enumerates axis-value and combination images in order', () => {
    const refs = collectImageReferences(makeMatrix());
    expect(refs).toHaveLength(3);
    expect(refs[0]!.kind).toBe('axis_value');
    expect(refs[0]!.axis_key).toBe('colour');
    expect(refs[0]!.axis_value_id).toBe('c1');
    expect(refs[1]!.kind).toBe('axis_value');
    expect(refs[1]!.axis_value_id).toBe('c2');
    expect(refs[2]!.kind).toBe('combination');
    expect(refs[2]!.combination_id).toBe('v-001');
  });

  it('omits entries with null image_url', () => {
    const refs = collectImageReferences(makeMatrix());
    expect(refs.find((r) => r.axis_value_id === 'c3')).toBeUndefined();
    expect(refs.find((r) => r.combination_id === 'v-002')).toBeUndefined();
  });
});

describe('countImageReferences', () => {
  it('counts totals and unique URLs correctly', () => {
    const c = countImageReferences(makeMatrix());
    expect(c.total).toBe(3);
    expect(c.axis_value).toBe(2);
    expect(c.combination).toBe(1);
    expect(c.unique_urls).toBe(3);
  });
});

describe('publicRenderBlockers', () => {
  it('always blocks when image_rights_reviewed is false', () => {
    const blockers = publicRenderBlockers(makeMatrix(), {
      image_rights_reviewed: false,
    });
    expect(blockers).toContain('image_rights_not_reviewed');
  });

  it('flags marketplace host URLs even when image rights are reviewed', () => {
    const blockers = publicRenderBlockers(makeMatrix(), {
      image_rights_reviewed: true,
    });
    expect(blockers).toContain('source_host_is_marketplace');
  });

  it('returns an empty array when rights are reviewed AND URLs have been repointed off-marketplace', () => {
    const m = makeMatrix();
    const repointed: ImVariantMatrix = {
      ...m,
      axes: m.axes.map((a) => ({
        ...a,
        values: a.values.map((v) => ({
          ...v,
          image_url: v.image_url
            ? v.image_url.replace(
                'https://cf.shopee.co.id/file/',
                '/product-images/demo/',
              )
            : v.image_url,
        })),
      })),
      combinations: m.combinations.map((c) => ({
        ...c,
        image_url: c.image_url
          ? c.image_url.replace(
              'https://cf.shopee.co.id/file/',
              '/product-images/demo/',
            )
          : c.image_url,
      })),
    };
    const blockers = publicRenderBlockers(repointed, {
      image_rights_reviewed: true,
    });
    expect(blockers).toEqual([]);
  });
});
