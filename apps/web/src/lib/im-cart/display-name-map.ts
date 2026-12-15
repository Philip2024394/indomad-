// src/lib/im-cart/display-name-map.ts
//
// ─────────────────────────────────────────────────────────────────────────
// Owner authorisation 2026-12-15 — SELLING-POINT WORDING CLEAN-UP.
// Central English display-name map for Indonesian variant-axis labels
// and ugly category slugs. SERVER-ONLY (reads the JSON file synchronously
// from the repo data dir).
// ─────────────────────────────────────────────────────────────────────────
//
// Doctrine:
//   - This module NEVER mutates attested source values. The underlying
//     `variants.label` / `variants_matrix.axes[].label_*` / `category_slug`
//     fields on each product are left exactly as the supplier declared
//     them. This file governs only how a label is SPOKEN in English
//     customer-facing copy (selling-point bullets, filter chips, etc).
//   - A label with no entry in the map is a signal that the label needs
//     human review, not a bug. Callers surface the raw label unchanged
//     and the HQ UI flags the row.
//   - The `variant_axis_manual_review` sub-map is a positive list of
//     labels we've already seen and know are mislabelled at source
//     (brand name stored as axis, product-type stored as axis, etc).
//     Translator callers should refuse to translate these and prompt the
//     admin to fix the source instead.

import fs from 'node:fs';
import path from 'node:path';

type MapFile = {
  variant_axes: Record<string, string>;
  variant_axis_manual_review: Record<string, string>;
  category_slugs: Record<string, string>;
};

let cache: MapFile | null = null;

function resolveMapPath(): string {
  const a = path.join(process.cwd(), 'apps', 'web', 'data', 'im-display-name-map.json');
  if (fs.existsSync(a)) return a;
  const b = path.join(process.cwd(), 'data', 'im-display-name-map.json');
  if (fs.existsSync(b)) return b;
  return a;
}

function loadMap(): MapFile {
  if (cache) return cache;
  try {
    const raw = fs.readFileSync(resolveMapPath(), 'utf8');
    const parsed = JSON.parse(raw) as Partial<MapFile>;
    cache = {
      variant_axes: parsed.variant_axes ?? {},
      variant_axis_manual_review: parsed.variant_axis_manual_review ?? {},
      category_slugs: parsed.category_slugs ?? {},
    };
  } catch {
    cache = { variant_axes: {}, variant_axis_manual_review: {}, category_slugs: {} };
  }
  return cache;
}

/**
 * Translate a variant-axis label into its English display form.
 * Returns `null` when no translation is recorded — the caller should
 * either flag the product for manual review OR pass the raw label
 * through unchanged (never silently synthesise an English word).
 */
export function translateVariantAxis(label: string | null | undefined): string | null {
  if (!label) return null;
  const key = label.trim().toLowerCase();
  if (!key) return null;
  const m = loadMap();
  if (m.variant_axis_manual_review[key]) return null;
  return m.variant_axes[key] ?? null;
}

/** `true` when the label is explicitly recorded as mislabelled at source. */
export function isVariantAxisManualReview(label: string | null | undefined): boolean {
  if (!label) return false;
  const key = label.trim().toLowerCase();
  if (!key) return false;
  return Boolean(loadMap().variant_axis_manual_review[key]);
}

/**
 * Translate a category slug into its English display form.
 * Falls back to a title-cased variant of the slug for anything missing
 * so a bullet never prints an un-humanised `kebab-case-slug` to a buyer
 * — the HQ manual-translation report surfaces anything that fell back.
 */
export function translateCategoryDisplay(slug: string | null | undefined): string {
  if (!slug) return '';
  const key = slug.trim().toLowerCase();
  const m = loadMap();
  if (m.category_slugs[key]) return m.category_slugs[key];
  return key
    .split(/[-_\s]+/)
    .filter(Boolean)
    .map((p) => p.charAt(0).toUpperCase() + p.slice(1))
    .join(' ');
}

/** `true` when a category slug has an explicit English display entry. */
export function hasCategoryTranslation(slug: string | null | undefined): boolean {
  if (!slug) return false;
  return Boolean(loadMap().category_slugs[slug.trim().toLowerCase()]);
}
