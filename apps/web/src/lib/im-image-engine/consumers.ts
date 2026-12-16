// src/lib/im-image-engine/consumers.ts
//
// ─────────────────────────────────────────────────────────────────────────
// Derivation helpers consumed by LISTING code — product pages, cards,
// carousels, cart drawers. The whole point of this module is the one-line
// migration promise:
//
//   const urls = getApprovedImageUrls(product);
//
// …regardless of whether the product carries `images_v2` (new engine
// records) or only the legacy `image_urls: string[]`. Nothing downstream
// needs to branch on schema version.
// ─────────────────────────────────────────────────────────────────────────
//
// The helpers are intentionally defensive about the product shape — they
// accept the minimum set of fields they need rather than an imported
// ImMockProduct type, so they can be reused by factory / draft / seller
// listings that carry different envelope types but all share the two
// imagery fields.

import type {
  ImImageBasis,
  ImProcessedImage,
  ImProcessedVersion,
} from './types';

/** The minimum product shape this module understands. */
export interface ImListingImageSource {
  readonly image_urls?: ReadonlyArray<string>;
  readonly images_v2?: ReadonlyArray<ImProcessedImage>;
}

export interface ImApprovedImage {
  /** Primary URL to render. White-bg for `background_removed`/`edited`
   *  groups (marketplace listing default); otherwise the original URL. */
  readonly url: string;
  /** Transparent URL when available — useful for layouts that want to
   *  composite the product onto a coloured background. */
  readonly transparent_url?: string;
  /** Small preview URL, suitable for cards & lightbox thumbs. */
  readonly preview_url: string;
  readonly basis: ImImageBasis;
  readonly dimensions?: { readonly width: number; readonly height: number };
  /** True when this entry came from the engine (images_v2); false when the
   *  legacy image_urls array was used as fallback. Listing code that wants
   *  to render a "processed" badge can key off this. */
  readonly from_engine: boolean;
}

/** Find the approved version for a group, or null if nothing is approved
 *  yet. When no approval pointer is set but there is only one version,
 *  THAT version is treated as approved — a convenience for scripted
 *  ingestion that auto-approves single-shot outputs. */
export function pickApprovedVersion(group: ImProcessedImage): ImProcessedVersion | null {
  if (group.approved_version_id) {
    const found = group.versions.find((v) => v.id === group.approved_version_id);
    if (found) return found;
  }
  const only = group.versions[0];
  if (group.versions.length === 1 && only && only.approved_at) {
    return only;
  }
  return null;
}

/** Derive a renderable ImApprovedImage for a single engine group. Falls
 *  back to the original URL when no approved version exists. */
export function approvedImageForGroup(group: ImProcessedImage): ImApprovedImage {
  const approved = pickApprovedVersion(group);
  if (approved) {
    const url = approved.urls.white ?? approved.urls.transparent ?? approved.urls.preview;
    return {
      url,
      transparent_url: approved.urls.transparent,
      preview_url: approved.urls.preview,
      basis: approved.basis,
      dimensions: approved.dimensions.processed_dimensions,
      from_engine: true,
    };
  }
  // Fallback: the original file. Honesty: basis stays `original`.
  return {
    url: group.original.url,
    preview_url: group.original.url,
    basis: 'original',
    dimensions: group.original.dimensions,
    from_engine: true,
  };
}

/**
 * The single function listing code should call. Returns an array of
 * renderable URLs ordered to match the product's image slots.
 *
 * Priority for each slot:
 *   1. If `images_v2[slot]` exists, use its approved version (or its
 *      original if nothing is approved yet).
 *   2. Else, fall back to `image_urls[slot]`.
 *   3. Else, the slot is skipped (not padded with placeholders).
 */
export function getApprovedImageUrls(
  product: ImListingImageSource,
): ReadonlyArray<string> {
  const results: string[] = [];
  const v2 = product.images_v2 ?? [];
  const legacy = product.image_urls ?? [];
  const max = Math.max(v2.length, legacy.length);
  for (let i = 0; i < max; i++) {
    const engine = v2[i];
    if (engine) {
      results.push(approvedImageForGroup(engine).url);
      continue;
    }
    const legacyUrl = legacy[i];
    if (legacyUrl) results.push(legacyUrl);
  }
  return results;
}

/**
 * Richer form of `getApprovedImageUrls` for listing code that wants the
 * full approved-image record per slot (basis badge, preview thumb,
 * dimensions). Same ordering rules as above. Legacy slots are surfaced as
 * `basis: 'original'` + `from_engine: false`.
 */
export function getApprovedImages(
  product: ImListingImageSource,
): ReadonlyArray<ImApprovedImage> {
  const results: ImApprovedImage[] = [];
  const v2 = product.images_v2 ?? [];
  const legacy = product.image_urls ?? [];
  const max = Math.max(v2.length, legacy.length);
  for (let i = 0; i < max; i++) {
    const engine = v2[i];
    if (engine) {
      results.push(approvedImageForGroup(engine));
      continue;
    }
    const legacyUrl = legacy[i];
    if (legacyUrl) {
      results.push({
        url: legacyUrl,
        preview_url: legacyUrl,
        basis: 'original',
        from_engine: false,
      });
    }
  }
  return results;
}

/** Convenience: hero image (slot 0) or null if the product has none. */
export function getApprovedHeroImage(
  product: ImListingImageSource,
): ImApprovedImage | null {
  const list = getApprovedImages(product);
  return list[0] ?? null;
}
