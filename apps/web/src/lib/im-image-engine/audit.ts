// src/lib/im-image-engine/audit.ts
//
// ─────────────────────────────────────────────────────────────────────────
// Append-only edit-history helpers for the Central Image Processing Engine.
//
// The engine's one promise about audit is: once an ImEditOp is written into
// a version's edit_history, it is NEVER mutated. No reordering, no deletion,
// no "cleanup". This module enforces that discipline at the API level — the
// only way to update history is to append a new op. Rollback is modelled as
// `op: 'restore_original'`, not as deletion.
// ─────────────────────────────────────────────────────────────────────────

import type {
  ImEditOp,
  ImProcessedImage,
  ImProcessedVersion,
  ImProcessedVersionId,
} from './types';

/** Current ISO timestamp (UTC). Separate helper so tests can stub it. */
export function nowIso(): string {
  return new Date().toISOString();
}

/**
 * Build a fully-formed ImEditOp. The `at` field defaults to now; callers
 * can pass an explicit value for deterministic tests.
 */
export function makeEditOp(partial: Omit<ImEditOp, 'at'> & { readonly at?: string }): ImEditOp {
  return {
    op: partial.op,
    by: partial.by,
    at: partial.at ?? nowIso(),
    params: partial.params,
    model_used: partial.model_used,
    note: partial.note,
  };
}

/**
 * Return a new version with the given op appended to the end of its
 * edit_history. The input version is NOT mutated — we always return a
 * fresh object so React / RSC renderers see a new reference.
 */
export function appendEditOp(
  version: ImProcessedVersion,
  op: ImEditOp,
): ImProcessedVersion {
  return {
    ...version,
    edit_history: [...version.edit_history, op],
  };
}

/**
 * Return a new processed-image group with the given op appended to the
 * version identified by `versionId`. Throws if the version is not found —
 * silently discarding an audit op would violate the engine's one promise.
 */
export function appendEditOpToGroup(
  group: ImProcessedImage,
  versionId: ImProcessedVersionId,
  op: ImEditOp,
): ImProcessedImage {
  let found = false;
  const nextVersions = group.versions.map((v) => {
    if (v.id !== versionId) return v;
    found = true;
    return appendEditOp(v, op);
  });
  if (!found) {
    throw new Error(
      `appendEditOpToGroup: version ${versionId} not found on image group ${group.id}`,
    );
  }
  return { ...group, versions: nextVersions };
}

/**
 * Chronological view of a group's full history — every op from every
 * version, sorted by `at` ascending. Useful for the HQ audit panel.
 *
 * Returned ops carry the owning version id so admins can click back to
 * the version that produced them.
 */
export function flattenGroupHistory(
  group: ImProcessedImage,
): ReadonlyArray<ImEditOp & { readonly version_id: ImProcessedVersionId }> {
  const rows: Array<ImEditOp & { readonly version_id: ImProcessedVersionId }> = [];
  for (const v of group.versions) {
    for (const op of v.edit_history) {
      rows.push({ ...op, version_id: v.id });
    }
  }
  rows.sort((a, b) => (a.at < b.at ? -1 : a.at > b.at ? 1 : 0));
  return rows;
}
