// src/lib/im-image-engine/storage.ts
//
// ─────────────────────────────────────────────────────────────────────────
// Non-destructive storage layout + path helpers for the Central Image
// Processing Engine. All functions in this module are PURE — they compute
// paths and URLs from inputs without touching the filesystem.
// ─────────────────────────────────────────────────────────────────────────
//
// On-disk layout (local dev — the owner-ratified "write to public/" phase
// before any Supabase Storage binding):
//
//   public/factory-images/<slug>/<file>.(jpg|png|webp)       ← ORIGINAL
//   public/processed-images/<slug>/<slotIndex>/v{N}/
//     meta.json           — serialised ImProcessedVersion
//     transparent.webp    — written when basis ∈ { background_removed, edited }
//     white.webp          — written for every version
//     preview.jpg         — small JPEG for cards + lightbox thumbs
//
// The originals directory is APPEND-ONLY: once a file is written there, it
// is never mutated by the engine. Re-ingesting the same file for the same
// slug is a no-op (dedup by sha256).
//
// Version numbering is monotonic 1-based: v1, v2, v3, …. The approval
// pointer on ImProcessedImage picks which one is public; the rest remain
// on disk for restore.

import type {
  ImProcessedImageId,
  ImProcessedVersionId,
} from './types';

// ─────────────────────────────────────────────────────────────────────────
// Storage roots
// ─────────────────────────────────────────────────────────────────────────

/** Public-facing path prefix for original supplier files. */
export const IM_IMAGE_ENGINE_ORIGINALS_ROOT = '/factory-images';

/** Public-facing path prefix for processed outputs. */
export const IM_IMAGE_ENGINE_PROCESSED_ROOT = '/processed-images';

/** Filesystem (server-side) path prefixes — joined to the Next `public/`
 *  directory by scripts and route handlers. Kept here so one edit changes
 *  every consumer. */
export const IM_IMAGE_ENGINE_FS_PUBLIC_DIR = 'public';
export const IM_IMAGE_ENGINE_FS_ORIGINALS_DIR = 'public/factory-images';
export const IM_IMAGE_ENGINE_FS_PROCESSED_DIR = 'public/processed-images';

// ─────────────────────────────────────────────────────────────────────────
// Deterministic id helpers
// ─────────────────────────────────────────────────────────────────────────

/**
 * Build the stable ImProcessedImage id for a given product slug + slot.
 *
 * Deterministic: calling this twice with the same inputs returns the same
 * id, which means the engine can safely look up an image group by
 * (slug, slot) without carrying extra state.
 */
export function makeProcessedImageId(
  productSlug: string,
  slotIndex: number,
): ImProcessedImageId {
  if (!productSlug) throw new Error('makeProcessedImageId: productSlug required');
  if (!Number.isInteger(slotIndex) || slotIndex < 0) {
    throw new Error(`makeProcessedImageId: slotIndex must be a non-negative integer (got ${slotIndex})`);
  }
  return `img_${productSlug}_${slotIndex}`;
}

/** Build a monotonic version id. 1-based, no padding. */
export function makeVersionId(n: number): ImProcessedVersionId {
  if (!Number.isInteger(n) || n < 1) {
    throw new Error(`makeVersionId: n must be >= 1 (got ${n})`);
  }
  return `v${n}`;
}

/** Parse a version id back to its ordinal. Returns null for malformed ids. */
export function parseVersionOrdinal(id: ImProcessedVersionId): number | null {
  const m = /^v(\d+)$/.exec(id);
  if (!m) return null;
  const n = Number(m[1]);
  return Number.isInteger(n) && n >= 1 ? n : null;
}

/**
 * Next version id given the existing version ids on a group. Fills the
 * next slot after the maximum ordinal present — gaps are preserved, we
 * never "renumber" history.
 */
export function nextVersionId(existing: ReadonlyArray<ImProcessedVersionId>): ImProcessedVersionId {
  let max = 0;
  for (const id of existing) {
    const n = parseVersionOrdinal(id);
    if (n !== null && n > max) max = n;
  }
  return makeVersionId(max + 1);
}

// ─────────────────────────────────────────────────────────────────────────
// Public URL builders
// ─────────────────────────────────────────────────────────────────────────

/** Relative public URL for the original slot file.
 *  The filename is caller-supplied because the engine preserves the
 *  supplier's filename verbatim where possible. */
export function originalPublicUrl(productSlug: string, fileName: string): string {
  return `${IM_IMAGE_ENGINE_ORIGINALS_ROOT}/${productSlug}/${fileName}`;
}

/** Directory (not file) URL for a processed version. Callers append the
 *  individual filenames (meta.json, transparent.webp, white.webp,
 *  preview.jpg) themselves. */
export function processedVersionDirUrl(
  productSlug: string,
  slotIndex: number,
  versionId: ImProcessedVersionId,
): string {
  return `${IM_IMAGE_ENGINE_PROCESSED_ROOT}/${productSlug}/${slotIndex}/${versionId}`;
}

/** URL for the three outputs produced by a version. */
export function processedVersionUrls(
  productSlug: string,
  slotIndex: number,
  versionId: ImProcessedVersionId,
): {
  readonly meta: string;
  readonly transparent: string;
  readonly white: string;
  readonly preview: string;
} {
  const dir = processedVersionDirUrl(productSlug, slotIndex, versionId);
  return {
    meta: `${dir}/meta.json`,
    transparent: `${dir}/transparent.webp`,
    white: `${dir}/white.webp`,
    preview: `${dir}/preview.jpg`,
  };
}

// ─────────────────────────────────────────────────────────────────────────
// Filesystem path builders (server-side only)
// ─────────────────────────────────────────────────────────────────────────

/** Join path fragments with forward slashes without introducing double
 *  separators. Keeps this module free of `node:path` so it can be imported
 *  from client bundles safely (helpers are inert on the client, but
 *  importers do not break). */
function joinPath(...parts: ReadonlyArray<string>): string {
  const cleaned: string[] = [];
  for (const raw of parts) {
    if (!raw) continue;
    const trimmed = raw.replace(/^\/+|\/+$/g, '');
    if (trimmed) cleaned.push(trimmed);
  }
  return cleaned.join('/');
}

/** Filesystem path (from repo root) for an original slot file. */
export function originalFsPath(productSlug: string, fileName: string): string {
  return joinPath(IM_IMAGE_ENGINE_FS_ORIGINALS_DIR, productSlug, fileName);
}

/** Filesystem path (from repo root) for a processed version directory. */
export function processedVersionFsDir(
  productSlug: string,
  slotIndex: number,
  versionId: ImProcessedVersionId,
): string {
  return joinPath(
    IM_IMAGE_ENGINE_FS_PROCESSED_DIR,
    productSlug,
    String(slotIndex),
    versionId,
  );
}

export function processedVersionFsPaths(
  productSlug: string,
  slotIndex: number,
  versionId: ImProcessedVersionId,
): {
  readonly meta: string;
  readonly transparent: string;
  readonly white: string;
  readonly preview: string;
} {
  const dir = processedVersionFsDir(productSlug, slotIndex, versionId);
  return {
    meta: `${dir}/meta.json`,
    transparent: `${dir}/transparent.webp`,
    white: `${dir}/white.webp`,
    preview: `${dir}/preview.jpg`,
  };
}
