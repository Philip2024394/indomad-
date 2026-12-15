// src/lib/im-variants/label-map.ts
//
// ─────────────────────────────────────────────────────────────────────────
// Controlled Indonesian → English label map.
//
// Owner directive (Phase 2B, 2026-12-14):
//   "Implement a controlled Indonesian-to-English customer-facing label
//    map. Preserve original Indonesian labels and values in HQ
//    provenance. Unknown labels must be flagged for review, never
//    guessed."
//
// Two separate resolvers:
//
//   1. `resolveAxisLabel` — maps an axis LABEL ("Warna") to a canonical
//      `ImVariantAxis` enum and a customer-facing label ("Colour"). Only
//      hand-curated entries resolve; everything else returns null for
//      both fields so the caller can decide whether to flag or suppress.
//
//   2. `resolveAxisValue` — maps an axis VALUE ("Hitam") to a customer-
//      facing value ("Black"). The map is per-axis and conservative:
//      coloured-name translations only cover the 15 most common Bahasa
//      colours; sizes (S/M/L/XL/numeric) are already English-safe and
//      passed through verbatim; anything else is passed through with
//      `translated: false` so HQ can audit coverage.
//
// Neither resolver EVER returns an invented translation. Pass-through is
// honest — the source string stays visible to the customer exactly as
// the supplier wrote it. HQ reviewers see `translated: false` so they
// know coverage is incomplete.
//
// This module is pure. No I/O. Keys are lowercase + whitespace-collapsed
// so "Warna", " warna ", "WARNA" all resolve identically.
// ─────────────────────────────────────────────────────────────────────────

import type { ImVariantAxis } from './axes';

// ─── Axis label map ──────────────────────────────────────────────────────
// Keys are normalised (lowercase, trimmed, internal whitespace collapsed).
// Entries added here must match the axis enum defined in `./axes.ts`.

const AXIS_LABEL_MAP: Readonly<
  Record<string, { readonly key: ImVariantAxis; readonly label_customer: string }>
> = {
  // Colour
  warna: { key: 'colour', label_customer: 'Colour' },
  colour: { key: 'colour', label_customer: 'Colour' },
  color: { key: 'colour', label_customer: 'Colour' },
  // Size
  ukuran: { key: 'size', label_customer: 'Size' },
  size: { key: 'size', label_customer: 'Size' },
  // Material
  bahan: { key: 'material', label_customer: 'Material' },
  material: { key: 'material', label_customer: 'Material' },
  // Package / packing
  'opsi packing': { key: 'package', label_customer: 'Package' },
  'paket pembelian': { key: 'package', label_customer: 'Package' },
  fullset: { key: 'package', label_customer: 'Package' },
  // Style / model / type
  tipe: { key: 'style', label_customer: 'Model' },
  jenis: { key: 'style', label_customer: 'Model' },
  model: { key: 'style', label_customer: 'Model' },
  'type motor': { key: 'style', label_customer: 'Model' },
  'jenis motor': { key: 'style', label_customer: 'Model' },
  // Finish
  finishing: { key: 'finish', label_customer: 'Finish' },
  // Fit (clothing)
  potongan: { key: 'fit', label_customer: 'Fit' },
  // Pack size
  'jumlah pack': { key: 'pack_size', label_customer: 'Pack size' },
  'ukuran paket': { key: 'pack_size', label_customer: 'Pack size' },
};

function normaliseKey(s: string): string {
  return String(s || '').trim().toLowerCase().replace(/\s+/g, ' ');
}

export interface ResolvedAxisLabel {
  /** Canonical axis enum, or `null` when the label was not recognised. */
  readonly key: ImVariantAxis | null;
  /** Customer-facing label, or `null` when the label was not recognised.
   *  Null here is a signal to the caller to either flag for HQ review
   *  (preferred) or suppress the axis on customer surfaces. */
  readonly label_customer: string | null;
  /** Whether the lookup matched a curated entry. */
  readonly resolved: boolean;
}

/** Resolve an axis label to its canonical enum + customer label. Never
 *  invents a translation. Unknown labels return `resolved: false`. */
export function resolveAxisLabel(sourceLabel: string): ResolvedAxisLabel {
  const hit = AXIS_LABEL_MAP[normaliseKey(sourceLabel)];
  if (!hit) return { key: null, label_customer: null, resolved: false };
  return { key: hit.key, label_customer: hit.label_customer, resolved: true };
}

// ─── Axis value map ──────────────────────────────────────────────────────
// Per-axis Bahasa→English dictionary. Deliberately conservative — only
// entries that are unambiguous enough that a human reviewer would accept
// the translation without evidence. Everything else passes through.

const COLOUR_VALUE_MAP: Readonly<Record<string, string>> = {
  hitam: 'Black',
  putih: 'White',
  merah: 'Red',
  biru: 'Blue',
  hijau: 'Green',
  kuning: 'Yellow',
  abu: 'Grey',
  'abu-abu': 'Grey',
  'abu abu': 'Grey',
  coklat: 'Brown',
  cokelat: 'Brown',
  oranye: 'Orange',
  jingga: 'Orange',
  ungu: 'Purple',
  pink: 'Pink',
  'merah muda': 'Pink',
  navy: 'Navy',
  'biru tua': 'Navy',
  emas: 'Gold',
  perak: 'Silver',
  krem: 'Cream',
  bening: 'Clear',
  transparan: 'Transparent',
};

export interface ResolvedAxisValue {
  /** Customer-facing value label. Always a string (falls back to the
   *  source string when no translation is available). */
  readonly name_customer: string;
  /** Whether the lookup matched a curated entry. Pass-through values
   *  return `translated: false` so HQ coverage reports can count them. */
  readonly translated: boolean;
}

/** Resolve an axis value to its customer-facing label. Pass-through when
 *  the source value has no curated translation — never invents one. */
export function resolveAxisValue(
  axisKey: ImVariantAxis | null,
  sourceName: string,
): ResolvedAxisValue {
  const name = String(sourceName || '').trim();
  if (!name) return { name_customer: name, translated: false };

  // Only the colour axis has a curated value dictionary today. Size
  // values (S/M/L/XL/numeric) and generic enums pass through verbatim.
  if (axisKey === 'colour') {
    const hit = COLOUR_VALUE_MAP[normaliseKey(name)];
    if (hit) return { name_customer: hit, translated: true };
  }

  return { name_customer: name, translated: false };
}

/** Curated coverage stats, exposed for the HQ coverage report. */
export function getLabelMapCoverage(): {
  readonly axis_labels: number;
  readonly colour_values: number;
} {
  return {
    axis_labels: Object.keys(AXIS_LABEL_MAP).length,
    colour_values: Object.keys(COLOUR_VALUE_MAP).length,
  };
}
