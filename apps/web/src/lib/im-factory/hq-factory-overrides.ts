// src/lib/im-factory/hq-factory-overrides.ts
//
// ─────────────────────────────────────────────────────────────────────────
// HQ · Factory overrides persistence layer (dev-only)
// Owner-sealed 2026-12-15. Part of the Factory Directory POC.
// ─────────────────────────────────────────────────────────────────────────
//
// Dev-only POC: mirrors the product overrides pattern in hq-overrides.ts
// but for factory profiles. Admin edits (publication state, associated
// product IDs, free-text classification note) land in a JSON file on
// disk; the sealed catalogue sources in mock-catalogue.ts and
// research-catalogue.ts are never mutated.
//
// Production HQ remains blocked on §44 v1.5 Activation + Workstream A
// auth + Business Gateway /hq/ authorisation + DB migration. When those
// land, replace this store with a Supabase-backed one — the merge
// function stays, the backing store swaps out.

import fs from 'node:fs';
import path from 'node:path';
import type {
  ImMockFactory,
  ImFactoryPublicationStatus,
} from './types';
import type { ImFactoryEligibilityOverride } from './eligibility';
import { getAllFactories } from './all-factories';

const OVERRIDES_FILE = path.join(
  process.cwd(),
  'data',
  'hq-factory-overrides.json',
);
const AUDIT_FILE = path.join(
  process.cwd(),
  'data',
  'hq-factory-audit.log.json',
);

export interface ImFactoryOverride {
  readonly publication_status?: ImFactoryPublicationStatus;
  readonly associated_product_ids?: ReadonlyArray<string>;
  /** Admin note — free-form internal reviewer text. Not rendered to
   *  the public, purely for HQ co-ordination. */
  readonly admin_note?: string;
  /** HQ eligibility override — owner-sealed 2026-12-15.
   *
   *  Independent of publish/unpublish: an HQ reviewer can mark a
   *  record INELIGIBLE (with a required reason) when they discover
   *  that the declared classification does not match reality. The
   *  record stays in the dataset, remains visible in `/hq/factories`,
   *  but is pulled from the public `/factories` grid.
   *
   *  See `./eligibility.ts` for the algebra. The override canNOT
   *  grant eligibility to a taxonomy-rejected record. */
  readonly eligibility?: ImFactoryEligibilityOverride;
  readonly updated_at: string;
  readonly updated_by: string;
}

export interface ImFactoryOverridesStore {
  readonly [factoryId: string]: ImFactoryOverride;
}

function ensureDataDir(): void {
  const dir = path.dirname(OVERRIDES_FILE);
  if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });
}

export function readOverrides(): ImFactoryOverridesStore {
  try {
    if (!fs.existsSync(OVERRIDES_FILE)) return {};
    const raw = fs.readFileSync(OVERRIDES_FILE, 'utf8');
    const parsed: unknown = JSON.parse(raw);
    if (!parsed || typeof parsed !== 'object') return {};
    return parsed as ImFactoryOverridesStore;
  } catch {
    return {};
  }
}

export function writeOverrides(store: ImFactoryOverridesStore): void {
  ensureDataDir();
  fs.writeFileSync(OVERRIDES_FILE, JSON.stringify(store, null, 2), 'utf8');
}

type AuditEntry = {
  factory_id: string;
  change: Partial<Omit<ImFactoryOverride, 'updated_at' | 'updated_by'>>;
  before: Partial<Omit<ImFactoryOverride, 'updated_at' | 'updated_by'>> | null;
  at: string;
  by: string;
};

function appendAudit(entry: AuditEntry): void {
  ensureDataDir();
  let log: AuditEntry[] = [];
  try {
    if (fs.existsSync(AUDIT_FILE)) {
      const raw = fs.readFileSync(AUDIT_FILE, 'utf8');
      const parsed: unknown = JSON.parse(raw);
      if (Array.isArray(parsed)) log = parsed as AuditEntry[];
    }
  } catch {
    log = [];
  }
  log.push(entry);
  fs.writeFileSync(AUDIT_FILE, JSON.stringify(log, null, 2), 'utf8');
}

/**
 * Apply an override patch to one factory. Fields set to undefined in
 * `patch` are left untouched; fields explicitly set override the
 * existing value.
 */
export function patchOverride(
  factoryId: string,
  patch: Partial<Omit<ImFactoryOverride, 'updated_at' | 'updated_by'>>,
  updatedBy: string,
): ImFactoryOverride {
  const store = readOverrides();
  const prev = store[factoryId] ?? null;
  const next: ImFactoryOverride = {
    publication_status:
      patch.publication_status ?? prev?.publication_status,
    associated_product_ids:
      patch.associated_product_ids ?? prev?.associated_product_ids,
    admin_note: patch.admin_note ?? prev?.admin_note,
    eligibility: patch.eligibility ?? prev?.eligibility,
    updated_at: new Date().toISOString(),
    updated_by: updatedBy,
  };
  const nextStore: ImFactoryOverridesStore = { ...store, [factoryId]: next };
  writeOverrides(nextStore);
  appendAudit({
    factory_id: factoryId,
    change: patch,
    before: prev
      ? {
          publication_status: prev.publication_status,
          associated_product_ids: prev.associated_product_ids,
          admin_note: prev.admin_note,
          eligibility: prev.eligibility,
        }
      : null,
    at: next.updated_at,
    by: updatedBy,
  });
  return next;
}

/**
 * Merged view: catalogue record + override. HQ renders this so
 * admin-set publication state and product associations win over the
 * catalogue defaults.
 */
export function getMergedFactories(): ReadonlyArray<ImMockFactory> {
  const overrides = readOverrides();
  return getAllFactories().map((f): ImMockFactory => {
    const o = overrides[f.id];
    if (!o) return f;
    return {
      ...f,
      publication_status: o.publication_status ?? f.publication_status,
      associated_product_ids:
        o.associated_product_ids ?? f.associated_product_ids,
    };
  });
}

export function getMergedFactoryById(
  factoryId: string,
): ImMockFactory | undefined {
  return getMergedFactories().find((f) => f.id === factoryId);
}

/**
 * Read the HQ eligibility override for one factory, if any. Separate
 * accessor so callers that enforce the Factory-Only Directory Rule
 * (see `./eligibility.ts`) can combine the taxonomy gate with the
 * HQ override without the eligibility signal leaking into
 * `ImMockFactory` itself.
 *
 * Returns `undefined` when no override exists, or when an override
 * exists for this factory but its `eligibility` field is absent.
 */
export function getFactoryEligibilityOverride(
  factoryId: string,
): ImFactoryEligibilityOverride | undefined {
  const store = readOverrides();
  return store[factoryId]?.eligibility;
}
