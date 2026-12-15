import { describe, it, expect } from 'vitest';
import {
  resolveAxisLabel,
  resolveAxisValue,
  getLabelMapCoverage,
} from '@/lib/im-variants/label-map';

describe('resolveAxisLabel', () => {
  it('maps the three owner-cited canonical labels', () => {
    expect(resolveAxisLabel('Warna')).toEqual({
      key: 'colour',
      label_customer: 'Colour',
      resolved: true,
    });
    expect(resolveAxisLabel('Ukuran')).toEqual({
      key: 'size',
      label_customer: 'Size',
      resolved: true,
    });
    expect(resolveAxisLabel('Model')).toEqual({
      key: 'style',
      label_customer: 'Model',
      resolved: true,
    });
  });

  it('is case + whitespace insensitive', () => {
    expect(resolveAxisLabel('WARNA').resolved).toBe(true);
    expect(resolveAxisLabel('  warna  ').resolved).toBe(true);
    expect(resolveAxisLabel('warna').key).toBe('colour');
  });

  it('returns resolved:false for unknown labels (never guesses)', () => {
    expect(resolveAxisLabel('Varian')).toEqual({
      key: null,
      label_customer: null,
      resolved: false,
    });
    expect(resolveAxisLabel('Pilih Rasa')).toEqual({
      key: null,
      label_customer: null,
      resolved: false,
    });
    expect(resolveAxisLabel('')).toEqual({
      key: null,
      label_customer: null,
      resolved: false,
    });
  });

  it('maps packaging + style synonyms', () => {
    expect(resolveAxisLabel('Opsi Packing').key).toBe('package');
    expect(resolveAxisLabel('Tipe').key).toBe('style');
    expect(resolveAxisLabel('Jenis').key).toBe('style');
  });
});

describe('resolveAxisValue', () => {
  it('translates curated colour terms', () => {
    expect(resolveAxisValue('colour', 'Hitam')).toEqual({
      name_customer: 'Black',
      translated: true,
    });
    expect(resolveAxisValue('colour', 'putih')).toEqual({
      name_customer: 'White',
      translated: true,
    });
    expect(resolveAxisValue('colour', 'Abu-abu')).toEqual({
      name_customer: 'Grey',
      translated: true,
    });
  });

  it('passes through unknown colour values WITHOUT inventing a translation', () => {
    const r = resolveAxisValue('colour', 'Zamrud Tua');
    expect(r.translated).toBe(false);
    expect(r.name_customer).toBe('Zamrud Tua'); // source preserved
  });

  it('passes through size values verbatim (they are already English-safe)', () => {
    expect(resolveAxisValue('size', 'L')).toEqual({
      name_customer: 'L',
      translated: false,
    });
    expect(resolveAxisValue('size', 'XXL')).toEqual({
      name_customer: 'XXL',
      translated: false,
    });
    expect(resolveAxisValue('size', '85')).toEqual({
      name_customer: '85',
      translated: false,
    });
  });

  it('passes through values on axes without a curated dictionary', () => {
    const r = resolveAxisValue('other', 'Rasa Coklat');
    expect(r.translated).toBe(false);
    expect(r.name_customer).toBe('Rasa Coklat');
  });

  it('handles null axis key as pass-through', () => {
    const r = resolveAxisValue(null, 'Hitam');
    expect(r.translated).toBe(false);
    expect(r.name_customer).toBe('Hitam');
  });
});

describe('getLabelMapCoverage', () => {
  it('reports coverage counts', () => {
    const c = getLabelMapCoverage();
    expect(c.axis_labels).toBeGreaterThan(0);
    expect(c.colour_values).toBeGreaterThan(0);
  });
});
