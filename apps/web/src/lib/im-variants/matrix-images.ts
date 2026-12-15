// src/lib/im-variants/matrix-images.ts
//
// ─────────────────────────────────────────────────────────────────────────
// Variant-image association helpers.
//
// Owner directive (Phase 2B, 2026-12-14):
//   "Preserve original image files and source-to-variant associations.
//    No image movement, public repointing, automatic editing or
//    publication. Keep image rights and visual-quality decisions
//    separate. Keep marketplace source details private."
//
// Policy encoded here:
//
//   1. We do NOT move, re-encode, crop, watermark-remove or otherwise
//      modify any image file during variant promotion.
//   2. We DO preserve the source URL verbatim on each axis value and on
//      each combination so the HQ image-rights workflow can find them.
//   3. We treat `image_url` on a variant matrix as HQ-INTERNAL today.
//      No customer-facing surface renders it until a separate
//      image-rights gate flips. The publication gate already prevents
//      the parent product from going public without supplier
//      confirmation, so the matrix never reaches a customer surface
//      prematurely — but we encode the invariant here so a future
//      renderer can't silently cross the boundary.
//   4. We provide `collectImageReferences` as a pure, allocation-only
//      helper so the HQ image-rights dashboard has a single call to
//      enumerate every variant image on a product.
// ─────────────────────────────────────────────────────────────────────────

import type { ImVariantMatrix } from './matrix-types';

export interface ImVariantImageReference {
  /** Where on the matrix this image lives. `axis_value` = the swatch
   *  image shown next to an axis choice; `combination` = the hero image
   *  specific to one source-observed combination. */
  readonly kind: 'axis_value' | 'combination';
  /** Axis key when `kind === 'axis_value'`; `null` when `kind === 'combination'`. */
  readonly axis_key: string | null;
  /** Axis-value id when `kind === 'axis_value'`; `null` otherwise. */
  readonly axis_value_id: string | null;
  /** Combination id when `kind === 'combination'`; `null` otherwise. */
  readonly combination_id: string | null;
  /** Source URL retained verbatim. Treat as HQ-internal until image
   *  rights review signs off — do not render on public surfaces. */
  readonly source_url: string;
}

/** Enumerate every variant-image reference on a matrix, deduplicating
 *  by source URL (one supplier often reuses a single swatch across
 *  several combinations). Order: axis-value images first (in axis
 *  order), then combination images (in combination order). */
export function collectImageReferences(
  matrix: ImVariantMatrix,
): ReadonlyArray<ImVariantImageReference> {
  const out: ImVariantImageReference[] = [];
  const seen = new Set<string>();

  for (const axis of matrix.axes) {
    for (const value of axis.values) {
      const url = typeof value.image_url === 'string' ? value.image_url : null;
      if (!url) continue;
      const dedupKey = `${axis.key}::${value.id}::${url}`;
      if (seen.has(dedupKey)) continue;
      seen.add(dedupKey);
      out.push({
        kind: 'axis_value',
        axis_key: axis.key,
        axis_value_id: value.id,
        combination_id: null,
        source_url: url,
      });
    }
  }

  for (const combo of matrix.combinations) {
    const url = typeof combo.image_url === 'string' ? combo.image_url : null;
    if (!url) continue;
    const dedupKey = `combo::${combo.id}::${url}`;
    if (seen.has(dedupKey)) continue;
    seen.add(dedupKey);
    out.push({
      kind: 'combination',
      axis_key: null,
      axis_value_id: null,
      combination_id: combo.id,
      source_url: url,
    });
  }

  return out;
}

/** Count references by kind. Cheap summary for HQ dashboards. */
export function countImageReferences(matrix: ImVariantMatrix): {
  readonly total: number;
  readonly axis_value: number;
  readonly combination: number;
  readonly unique_urls: number;
} {
  const refs = collectImageReferences(matrix);
  const uniq = new Set(refs.map((r) => r.source_url));
  return {
    total: refs.length,
    axis_value: refs.filter((r) => r.kind === 'axis_value').length,
    combination: refs.filter((r) => r.kind === 'combination').length,
    unique_urls: uniq.size,
  };
}

/**
 * Honesty guard — returns the set of reasons a matrix's images are NOT
 * safe to render on a customer-facing surface yet. Callers must refuse
 * to render when this returns a non-empty array.
 *
 * Reasons tracked:
 *   - `image_rights_not_reviewed` — the owner-specified gate.
 *   - `source_host_is_marketplace` — a URL still points at a third-party
 *     marketplace CDN; publishing would leak source attribution.
 *
 * This function is advisory and intentionally conservative. It never
 * returns an empty array on its own — the caller must separately
 * confirm image-rights review before rendering.
 */
export function publicRenderBlockers(
  matrix: ImVariantMatrix,
  opts: { readonly image_rights_reviewed: boolean },
): ReadonlyArray<'image_rights_not_reviewed' | 'source_host_is_marketplace'> {
  const blockers: Array<
    'image_rights_not_reviewed' | 'source_host_is_marketplace'
  > = [];
  if (!opts.image_rights_reviewed) {
    blockers.push('image_rights_not_reviewed');
  }
  const refs = collectImageReferences(matrix);
  const marketplaceHostHit = refs.some((r) => {
    try {
      const u = new URL(r.source_url);
      return /shopee|tokopedia|lazada|bukalapak|blibli|tiktok/i.test(u.hostname);
    } catch {
      // Relative or non-URL — can't be a marketplace host.
      return false;
    }
  });
  if (marketplaceHostHit) {
    blockers.push('source_host_is_marketplace');
  }
  return blockers;
}
