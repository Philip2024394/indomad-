// src/lib/im-image-engine/storage-adapter.ts
//
// ─────────────────────────────────────────────────────────────────────────
// Storage abstraction — the choke point that keeps the engine
// deployment-portable.
//
// Owner-sealed directive 2026-12-15:
//   "Keep the storage interface abstracted for later production integration.
//    Do not treat public/processed-images/ as the final production
//    architecture."
//
// Every storage touch — reading originals, writing processed versions,
// reading the version history, writing meta.json, mutating the approval
// pointer — routes through ImStorageAdapter. The engine library, route
// handlers, and HQ editor NEVER call `fs/promises` directly; they call the
// adapter. When production storage lands (Supabase Storage, S3, whatever),
// a second adapter is added and the import flips — no engine code changes.
// ─────────────────────────────────────────────────────────────────────────

import type {
  ImProcessedImage,
  ImProcessedImageId,
  ImProcessedVersion,
  ImProcessedVersionId,
} from './types';

/**
 * Reference to a single image group as held by a storage adapter. The
 * adapter is free to interpret `product_slug` + `slot_index` however it
 * likes (filesystem path, database row, bucket key) — callers never see
 * the physical layout.
 */
export interface ImImageGroupRef {
  readonly product_slug: string;
  readonly slot_index: number;
}

/**
 * The single storage contract the engine understands.
 *
 * Implementation notes for future adapters:
 *   1. `read_group` MUST return the full version history unchanged. The
 *      engine relies on append-only semantics; adapters must not reorder
 *      or elide versions.
 *   2. `write_version` MUST fail (reject the promise) if the version id
 *      already exists for the group. Callers derive the next id with
 *      `nextVersionId()` — the adapter is the second line of defence
 *      against accidental overwrites.
 *   3. `set_approved_version` MUST verify the target version exists
 *      before updating the pointer. An approval for a missing version is
 *      a programming error, not a no-op.
 *   4. Originals are immutable. No `write_original` method exists on this
 *      interface — originals are ingested through a separate one-shot
 *      path (seed scripts / admin upload flow) that the adapter exposes
 *      as `ingest_original` when it is willing to accept new originals.
 */
export interface ImStorageAdapter {
  /** Human-readable name — surfaced in diagnostics + audit logs. */
  readonly name: string;

  /** Return every image group known to the adapter for a given product. */
  listGroups(product_slug: string): Promise<ReadonlyArray<ImProcessedImage>>;

  /** Load a single image group, or null when it has never been written. */
  readGroup(ref: ImImageGroupRef): Promise<ImProcessedImage | null>;

  /** Append a new version to an existing group (creating the group on
   *  first write). Rejects if the version id already exists. */
  writeVersion(ref: ImImageGroupRef, version: ImProcessedVersion): Promise<void>;

  /** Point `approved_version_id` at an existing version. Rejects if the
   *  target does not exist. */
  setApprovedVersion(ref: ImImageGroupRef, version_id: ImProcessedVersionId): Promise<void>;

  /** Clear the approval pointer (restore-to-original UI). Does NOT delete
   *  any versions on disk. */
  clearApproval(ref: ImImageGroupRef): Promise<void>;

  /** Replace the full edit_history of a version — the ONLY path by which
   *  the audit trail can be updated. Implementations may enforce
   *  append-only by rejecting histories shorter than the current one. */
  updateVersionHistory(
    ref: ImImageGroupRef,
    version_id: ImProcessedVersionId,
    history: ImProcessedVersion['edit_history'],
  ): Promise<void>;
}

/**
 * Lightweight container so callers can inject a different adapter in
 * tests. One instance per Node process; the Next.js route handlers and
 * HQ editor import from here.
 */
let _active: ImStorageAdapter | null = null;

export function setStorageAdapter(a: ImStorageAdapter): void {
  _active = a;
}

export function getStorageAdapter(): ImStorageAdapter {
  if (!_active) {
    throw new Error(
      'im-image-engine: no storage adapter configured. Call setStorageAdapter() ' +
        'before any read/write — typically in a server bootstrap module.',
    );
  }
  return _active;
}

/** Resolve the id for an (group ref). Thin helper used across the engine. */
export function groupIdFor(ref: ImImageGroupRef): ImProcessedImageId {
  return `img_${ref.product_slug}_${ref.slot_index}`;
}
