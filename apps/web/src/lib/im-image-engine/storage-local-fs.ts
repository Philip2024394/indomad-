// src/lib/im-image-engine/storage-local-fs.ts
//
// ─────────────────────────────────────────────────────────────────────────
// Local-filesystem adapter — reads/writes ImProcessedImage records under
// Next's `public/processed-images/` tree.
//
// DEV-ONLY. Production storage (Supabase Storage / S3 / etc.) will be a
// separate adapter sharing the same ImStorageAdapter interface.
// ─────────────────────────────────────────────────────────────────────────

import { promises as fs } from 'fs';
import path from 'path';
import type {
  ImProcessedImage,
  ImProcessedVersion,
  ImProcessedVersionId,
} from './types';
import {
  IM_IMAGE_ENGINE_FS_PROCESSED_DIR,
  parseVersionOrdinal,
  processedVersionFsDir,
} from './storage';
import type { ImImageGroupRef, ImStorageAdapter } from './storage-adapter';
import { groupIdFor } from './storage-adapter';

function slotRoot(repoRoot: string, product_slug: string, slot: number): string {
  return path.join(repoRoot, IM_IMAGE_ENGINE_FS_PROCESSED_DIR, product_slug, String(slot));
}

async function pathExists(p: string): Promise<boolean> {
  try {
    await fs.access(p);
    return true;
  } catch {
    return false;
  }
}

async function safeReadJson<T>(p: string): Promise<T | null> {
  try {
    const raw = await fs.readFile(p, 'utf8');
    return JSON.parse(raw) as T;
  } catch {
    return null;
  }
}

async function readGroupAt(repoRoot: string, ref: ImImageGroupRef): Promise<ImProcessedImage | null> {
  const dir = slotRoot(repoRoot, ref.product_slug, ref.slot_index);
  if (!(await pathExists(dir))) return null;

  // Each slot directory has one `v{N}/` subdirectory per version. meta.json
  // in v1 carries the canonical `original` + `engine` provenance.
  const children = await fs.readdir(dir);
  const versionDirs = children
    .filter((c) => /^v\d+$/.test(c))
    .sort((a, b) => (parseVersionOrdinal(a) ?? 0) - (parseVersionOrdinal(b) ?? 0));
  if (versionDirs.length === 0) return null;

  const versions: ImProcessedVersion[] = [];
  let original: ImProcessedImage['original'] | null = null;
  for (const vd of versionDirs) {
    const vAbs = path.join(dir, vd);
    const metaPath = path.join(vAbs, 'meta.json');
    const meta = await safeReadJson<{
      original?: ImProcessedImage['original'];
      version?: ImProcessedVersion;
    }>(metaPath);
    if (!meta) continue;
    if (!original && meta.original) original = meta.original;
    if (meta.version) versions.push(meta.version);
  }
  if (!original || versions.length === 0) return null;

  // approved_version_id is stored in a sibling `_approval.json` so the
  // version meta files remain immutable.
  const approvalPath = path.join(dir, '_approval.json');
  const approval = await safeReadJson<{ approved_version_id?: string }>(approvalPath);

  return {
    id: groupIdFor(ref),
    original,
    versions,
    approved_version_id: approval?.approved_version_id as ImProcessedVersionId | undefined,
  };
}

export function createLocalFsAdapter(repoRoot: string): ImStorageAdapter {
  return {
    name: 'local-fs',

    async listGroups(product_slug: string): Promise<ReadonlyArray<ImProcessedImage>> {
      const slugDir = path.join(repoRoot, IM_IMAGE_ENGINE_FS_PROCESSED_DIR, product_slug);
      if (!(await pathExists(slugDir))) return [];
      const children = await fs.readdir(slugDir);
      const slots = children
        .map((c) => Number(c))
        .filter((n) => Number.isInteger(n) && n >= 0)
        .sort((a, b) => a - b);
      const out: ImProcessedImage[] = [];
      for (const slot of slots) {
        const g = await readGroupAt(repoRoot, { product_slug, slot_index: slot });
        if (g) out.push(g);
      }
      return out;
    },

    readGroup(ref: ImImageGroupRef): Promise<ImProcessedImage | null> {
      return readGroupAt(repoRoot, ref);
    },

    async writeVersion(ref, version) {
      const dir = processedVersionFsDir(ref.product_slug, ref.slot_index, version.id);
      const abs = path.join(repoRoot, dir);
      if (await pathExists(abs)) {
        throw new Error(
          `local-fs: version ${version.id} already exists at ${dir} — refusing to overwrite.`,
        );
      }
      await fs.mkdir(abs, { recursive: true });
      // Write ONLY the version envelope here. Original provenance is
      // seeded by the batch script when it writes v1; subsequent HQ edits
      // must leave the original fields untouched.
      const existing = await safeReadJson<{ original?: ImProcessedImage['original'] }>(
        path.join(path.dirname(abs), 'v1', 'meta.json'),
      );
      const payload = {
        engine: { source: 'hq-editor' },
        original: existing?.original ?? null,
        version,
      };
      await fs.writeFile(path.join(abs, 'meta.json'), JSON.stringify(payload, null, 2));
    },

    async setApprovedVersion(ref, version_id) {
      const group = await readGroupAt(repoRoot, ref);
      if (!group) throw new Error(`local-fs: group ${groupIdFor(ref)} not found.`);
      if (!group.versions.some((v) => v.id === version_id)) {
        throw new Error(`local-fs: version ${version_id} not found for group ${group.id}.`);
      }
      const approvalPath = path.join(
        slotRoot(repoRoot, ref.product_slug, ref.slot_index),
        '_approval.json',
      );
      await fs.writeFile(
        approvalPath,
        JSON.stringify({ approved_version_id: version_id, approved_at: new Date().toISOString() }, null, 2),
      );
    },

    async clearApproval(ref) {
      const approvalPath = path.join(
        slotRoot(repoRoot, ref.product_slug, ref.slot_index),
        '_approval.json',
      );
      if (await pathExists(approvalPath)) {
        await fs.unlink(approvalPath);
      }
    },

    async updateVersionHistory(ref, version_id, history) {
      const vdir = path.join(
        repoRoot,
        processedVersionFsDir(ref.product_slug, ref.slot_index, version_id),
      );
      const metaPath = path.join(vdir, 'meta.json');
      const meta = await safeReadJson<{ version: ImProcessedVersion }>(metaPath);
      if (!meta?.version) {
        throw new Error(`local-fs: cannot update history, version meta missing at ${metaPath}.`);
      }
      // Append-only enforcement: new history must be an extension of the
      // existing one (longer and matching prefix).
      const current = meta.version.edit_history ?? [];
      if (history.length < current.length) {
        throw new Error('local-fs: history update shortens the audit trail — refused.');
      }
      for (let i = 0; i < current.length; i++) {
        if (JSON.stringify(current[i]) !== JSON.stringify(history[i])) {
          throw new Error('local-fs: history update rewrites an existing op — refused.');
        }
      }
      const next = { ...meta, version: { ...meta.version, edit_history: history } };
      await fs.writeFile(metaPath, JSON.stringify(next, null, 2));
    },
  };
}

/** Bootstrap helper: resolves the repo root from CWD and registers the
 *  local-fs adapter. Called by server entry points. */
export function configureLocalFsAdapterFromCwd(): ImStorageAdapter {
  return createLocalFsAdapter(process.cwd());
}
