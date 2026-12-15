// src/lib/im-factory/hq-overrides.ts
//
// ─────────────────────────────────────────────────────────────────────────
// HQ · Factory routing overrides (dev-only persistence)
// Owner authorisation 2026-12-15 — LOCAL DIRECT TRADE / INTERNATIONAL
// MANAGED TRADE · factory-level WhatsApp routing config.
// ─────────────────────────────────────────────────────────────────────────
//
// Factories are first-class entities in the directory (src/lib/im-factory/
// mock-catalogue.ts + /factories/[factoryId] routes). This module holds
// their routing configuration — WhatsApp number, HQ approval timestamp,
// per-factory enable flag, and seller country ISO — in a parallel JSON
// store, so the sealed IM_MOCK_FACTORIES array stays immutable and the
// routing decision reads from HQ-managed override data.
//
// Honesty / security invariants (owner-sealed 2026-12-15):
//   - whatsapp_approved_at_iso is NEVER set by factory self-registration.
//     Only HQ may stamp it via the admin UI. The routing resolver treats
//     an unstamped number as "NOT approved".
//   - whatsapp_enabled defaults to `false`. HQ must flip it to `true`
//     AFTER both the number and approval timestamp are present.
//   - Admin-seeded Indonesian factories still default seller_country_iso
//     to 'ID' at read time when no override is set (every seeded factory
//     in `IM_MOCK_FACTORIES` is Indonesian). Research-sample factories
//     with no verified country must leave this `null`.
//
// Production path: when Supabase + RLS are live, this store swaps out
// for a `factory_routing_config` table; the reader signatures stay the
// same so routing/ callers don't change.

import fs from 'node:fs';
import path from 'node:path';

import { IM_MOCK_FACTORIES } from './mock-catalogue';

export type ImFactoryOverride = {
  /** Two-letter ISO country of the factory. `null` means unverified —
   *  routing resolver will fall through to HQ. Defaults to `'ID'` for
   *  admin-seeded Indonesian factories at read time. */
  seller_country_iso?: string | null;
  /** HQ-approved WhatsApp destination in E.164 (e.g. `+6281234567890`). */
  whatsapp_number_e164?: string | null;
  /** ISO timestamp of HQ approval of the WhatsApp number. Factory self-
   *  registration MUST NOT set this — only an HQ reviewer action may. */
  whatsapp_approved_at_iso?: string | null;
  /** Per-factory WhatsApp-routing kill switch. Defaults to `false` — HQ
   *  must explicitly enable after approving the number. */
  whatsapp_enabled?: boolean;
  /** Free-form HQ reviewer note recorded alongside the approval action. */
  approval_note?: string;
  updated_by?: string;
  updated_at?: string;
};

export type ImFactoryOverridesFile = Record<string, ImFactoryOverride>;

export type ImFactoryAuditEntry = {
  factory_id: string;
  field_path: string;
  before: unknown;
  after: unknown;
  updated_by: string;
  updated_at: string;
};

const DATA_DIR = path.join(process.cwd(), 'apps', 'web', 'data');
const OVERRIDES_PATH = path.join(DATA_DIR, 'hq-factory-overrides.json');
const AUDIT_PATH = path.join(DATA_DIR, 'hq-factory-audit.log.json');

function resolveOverridesPath(): string {
  if (fs.existsSync(OVERRIDES_PATH)) return OVERRIDES_PATH;
  const alt = path.join(process.cwd(), 'data', 'hq-factory-overrides.json');
  if (fs.existsSync(alt)) return alt;
  return OVERRIDES_PATH;
}
function resolveAuditPath(): string {
  if (fs.existsSync(AUDIT_PATH)) return AUDIT_PATH;
  const alt = path.join(process.cwd(), 'data', 'hq-factory-audit.log.json');
  if (fs.existsSync(alt)) return alt;
  return AUDIT_PATH;
}

// Test-only path override — mirrors the pattern used in server-store.ts so
// unit tests can point the store at a tmp file. When unset at runtime,
// readers fall back to the real DATA_DIR.
type FactoryStoreGlobals = typeof globalThis & {
  __IM_FACTORY_OVERRIDES_PATH?: string | null;
  __IM_FACTORY_AUDIT_PATH?: string | null;
};
const G = globalThis as FactoryStoreGlobals;

function overridesPath(): string {
  return G.__IM_FACTORY_OVERRIDES_PATH ?? resolveOverridesPath();
}
function auditPath(): string {
  return G.__IM_FACTORY_AUDIT_PATH ?? resolveAuditPath();
}

/** Test seam — override both file paths and reset to tmp. Production
 *  callers never touch this. */
export function __setFactoryStorePathsForTests(opts: {
  overrides: string | null;
  audit: string | null;
}): void {
  G.__IM_FACTORY_OVERRIDES_PATH = opts.overrides;
  G.__IM_FACTORY_AUDIT_PATH = opts.audit;
}

/** Read the overrides file. Returns {} on missing / malformed. */
export function readFactoryOverrides(): ImFactoryOverridesFile {
  try {
    const p = overridesPath();
    if (!fs.existsSync(p)) return {};
    const txt = fs.readFileSync(p, 'utf8');
    const data = JSON.parse(txt) as ImFactoryOverridesFile;
    if (data && typeof data === 'object') return data;
    return {};
  } catch (err) {
    console.warn('[hq-factory-overrides] read failed:', err);
    return {};
  }
}

function writeFactoryOverrides(overrides: ImFactoryOverridesFile): void {
  const p = overridesPath();
  fs.mkdirSync(path.dirname(p), { recursive: true });
  const tmp = `${p}.tmp.${process.pid}.${Date.now()}`;
  fs.writeFileSync(tmp, JSON.stringify(overrides, null, 2) + '\n', 'utf8');
  fs.renameSync(tmp, p);
}

function appendFactoryAudit(entries: ImFactoryAuditEntry[]): void {
  if (!entries.length) return;
  const p = auditPath();
  let existing: ImFactoryAuditEntry[] = [];
  try {
    if (fs.existsSync(p)) {
      const txt = fs.readFileSync(p, 'utf8');
      const parsed = JSON.parse(txt);
      if (Array.isArray(parsed)) existing = parsed;
    }
  } catch {
    existing = [];
  }
  const next = existing.concat(entries);
  fs.mkdirSync(path.dirname(p), { recursive: true });
  const tmp = `${p}.tmp.${process.pid}.${Date.now()}`;
  fs.writeFileSync(tmp, JSON.stringify(next, null, 2) + '\n', 'utf8');
  fs.renameSync(tmp, p);
}

/**
 * Patch a factory override. Deep-merges the given partial into the
 * existing override. Emits one audit entry per changed top-level field.
 * Returns the merged override.
 *
 * Owner-sealed invariant enforced here:
 *   `whatsapp_approved_at_iso` can only be set alongside a non-empty
 *   `updated_by`. Callers that reach this function MUST identify the HQ
 *   reviewer; the field exists in the write path so an unidentified
 *   caller (e.g. a mis-wired seller endpoint) cannot silently stamp an
 *   approval.
 */
export function patchFactoryOverride(
  factoryId: string,
  patch: ImFactoryOverride,
  updatedBy: string,
): ImFactoryOverride {
  if (patch.whatsapp_approved_at_iso && !updatedBy) {
    throw new Error('whatsapp_approved_at_iso requires an identified HQ reviewer');
  }
  const all = readFactoryOverrides();
  const prev = all[factoryId] ?? {};
  const now = new Date().toISOString();
  const audit: ImFactoryAuditEntry[] = [];
  const next: ImFactoryOverride = { ...prev };
  for (const key of Object.keys(patch) as Array<keyof ImFactoryOverride>) {
    const beforeVal = prev[key];
    const afterVal = patch[key];
    if (JSON.stringify(beforeVal) === JSON.stringify(afterVal)) continue;
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    (next as any)[key] = afterVal;
    audit.push({
      factory_id: factoryId,
      field_path: String(key),
      before: beforeVal ?? null,
      after: afterVal ?? null,
      updated_by: updatedBy,
      updated_at: now,
    });
  }
  next.updated_by = updatedBy;
  next.updated_at = now;
  all[factoryId] = next;
  writeFactoryOverrides(all);
  appendFactoryAudit(audit);
  return next;
}

/**
 * Explicit revocation — clears the HQ approval stamp AND the enabled
 * flag. The number itself is kept so HQ can see what was revoked, but
 * the routing resolver will treat the factory as NOT routable until a
 * fresh approval is recorded. Audit trail captures the revocation.
 */
export function revokeFactoryWhatsAppApproval(
  factoryId: string,
  revokedBy: string,
  reason?: string,
): ImFactoryOverride {
  if (!revokedBy) throw new Error('revokeFactoryWhatsAppApproval requires an identified HQ reviewer');
  return patchFactoryOverride(
    factoryId,
    {
      whatsapp_approved_at_iso: null,
      whatsapp_enabled: false,
      approval_note: reason ? `REVOKED: ${reason}` : 'REVOKED',
    },
    revokedBy,
  );
}

/** Known factory IDs (used by validators + tests). */
export function isKnownFactoryId(factoryId: string): boolean {
  return IM_MOCK_FACTORIES.some((f) => f.id === factoryId);
}

/**
 * Routing attributes projection for a factory, with safe defaults applied.
 * Routing resolver consumes this when a product is bound to a factory
 * via `associated_factory_id`.
 *
 * Defaults:
 *   - seller_country_iso: 'ID' for admin-seeded factories when no
 *     override exists (every seeded factory in IM_MOCK_FACTORIES is
 *     Indonesian); null otherwise.
 *   - whatsapp_number_e164: null until HQ sets it.
 *   - whatsapp_approved_at_iso: null until HQ stamps it.
 *   - whatsapp_enabled: false until HQ enables it.
 */
export interface FactoryRoutingProjection {
  readonly factory_id: string;
  readonly seller_country_iso: string | null;
  readonly whatsapp_number_e164: string | null;
  readonly whatsapp_approved_at_iso: string | null;
  readonly whatsapp_enabled: boolean;
}

export function getFactoryRoutingProjection(
  factoryId: string,
): FactoryRoutingProjection | null {
  if (!isKnownFactoryId(factoryId)) return null;
  const overrides = readFactoryOverrides();
  const o = overrides[factoryId];
  const seededIsIndonesian = IM_MOCK_FACTORIES.some(
    (f) => f.id === factoryId && f.supplier?.country === 'Indonesia',
  );
  const seller_country_iso =
    o?.seller_country_iso !== undefined
      ? o.seller_country_iso
      : seededIsIndonesian
        ? 'ID'
        : null;
  return {
    factory_id: factoryId,
    seller_country_iso,
    whatsapp_number_e164: o?.whatsapp_number_e164 ?? null,
    whatsapp_approved_at_iso: o?.whatsapp_approved_at_iso ?? null,
    whatsapp_enabled: o?.whatsapp_enabled ?? false,
  };
}
