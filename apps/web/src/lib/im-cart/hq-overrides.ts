// src/lib/im-cart/hq-overrides.ts
//
// ─────────────────────────────────────────────────────────────────────────
// HQ · Product overrides persistence layer (dev-only)
// Owner-sealed 2026-12-14. Part of the HQ product-management POC.
// ─────────────────────────────────────────────────────────────────────────
//
// This module reads/writes a JSON file that holds admin edits to catalogue
// products (name, description, price, stock, image list, category,
// variants, active flag). The sealed catalogue source in mock-catalogue.ts
// is never mutated by admin actions — edits land here and are merged at
// read time.
//
// Honesty boundaries (sealed 2026-12-14):
//   - fs + path are used only from server-side callers (API routes, server
//     components). Importing this from a client component will break the
//     build — that is deliberate. If a client needs this data it must
//     fetch via /api/hq-dev/*.
//   - This store is a dev-only POC. Production HQ is still blocked on
//     §44 v1.5 Activation + Workstream A auth + Business Gateway /hq/
//     authorisation + DB migration. When those land, replace this store
//     with Supabase + RLS — the merge function stays, the backing store
//     swaps out.
//   - Stock counts are only ever written here when admin enters a real
//     supplier-confirmed figure. No fabricated counts are persisted.
//
// File layout:
//   apps/web/data/hq-product-overrides.json  — { productId: ImProductOverride }
//   apps/web/data/hq-product-audit.log.json  — append-only change log
//
// Note on readFile semantics: Next.js bundles server components but the
// data file lives inside the repo. We read it with fs via an absolute
// path resolved from process.cwd() so dev + prod both find it.

import fs from 'node:fs';
import path from 'node:path';
import type { ImMockProduct } from './mock-catalogue';
import { IM_MOCK_PRODUCTS } from './mock-catalogue';

/** Shape of a single product's admin overrides. Every field is optional —
 *  present fields replace the base catalogue value at merge time. */
export type ImProductOverride = {
  name?: string;
  short_description?: string;
  long_description?: string;
  category_slug?: string;
  price_by_locale?: ImMockProduct['price_by_locale'];
  stock_status?: ImMockProduct['stock_status'];
  stock?: ImMockProduct['stock'];
  image_urls?: string[];
  variants?: ImMockProduct['variants'];
  is_active?: boolean;
  updated_by?: string;
  updated_at?: string;
};

export type ImProductOverridesFile = Record<string, ImProductOverride>;

export type ImProductAuditEntry = {
  product_id: string;
  field_path: string;
  before: unknown;
  after: unknown;
  updated_by: string;
  updated_at: string;
};

const DATA_DIR = path.join(process.cwd(), 'apps', 'web', 'data');
const OVERRIDES_PATH = path.join(DATA_DIR, 'hq-product-overrides.json');
const AUDIT_PATH = path.join(DATA_DIR, 'hq-product-audit.log.json');

// Fallback for direct-from-apps/web invocations (dev server runs from the
// workspace root OR from apps/web). Try both.
function resolveOverridesPath(): string {
  if (fs.existsSync(OVERRIDES_PATH)) return OVERRIDES_PATH;
  const alt = path.join(process.cwd(), 'data', 'hq-product-overrides.json');
  if (fs.existsSync(alt)) return alt;
  return OVERRIDES_PATH; // writes will create here
}
function resolveAuditPath(): string {
  if (fs.existsSync(AUDIT_PATH)) return AUDIT_PATH;
  const alt = path.join(process.cwd(), 'data', 'hq-product-audit.log.json');
  if (fs.existsSync(alt)) return alt;
  return AUDIT_PATH;
}

/** Read the overrides file. Returns {} if missing or malformed —
 *  readers never crash the server. */
export function readOverrides(): ImProductOverridesFile {
  try {
    const p = resolveOverridesPath();
    if (!fs.existsSync(p)) return {};
    const txt = fs.readFileSync(p, 'utf8');
    const data = JSON.parse(txt) as ImProductOverridesFile;
    if (data && typeof data === 'object') return data;
    return {};
  } catch (err) {
    console.warn('[hq-overrides] read failed:', err);
    return {};
  }
}

/** Atomic write: write to .tmp, rename. Safe against partial writes. */
export function writeOverrides(overrides: ImProductOverridesFile): void {
  const p = resolveOverridesPath();
  fs.mkdirSync(path.dirname(p), { recursive: true });
  const tmp = `${p}.tmp.${process.pid}.${Date.now()}`;
  fs.writeFileSync(tmp, JSON.stringify(overrides, null, 2) + '\n', 'utf8');
  fs.renameSync(tmp, p);
}

/** Append one or more audit entries. */
export function appendAudit(entries: ImProductAuditEntry[]): void {
  if (!entries.length) return;
  const p = resolveAuditPath();
  let existing: ImProductAuditEntry[] = [];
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

/** Patch one product's override. Deep-merges the given partial into the
 *  existing override (or creates it). Emits audit entries for each
 *  top-level field that changed. Returns the merged override. */
export function patchOverride(
  productId: string,
  patch: ImProductOverride,
  updatedBy: string = 'hq-dev',
): ImProductOverride {
  const all = readOverrides();
  const prev = all[productId] ?? {};
  const now = new Date().toISOString();
  const audit: ImProductAuditEntry[] = [];
  const next: ImProductOverride = { ...prev };
  for (const key of Object.keys(patch) as Array<keyof ImProductOverride>) {
    const beforeVal = prev[key];
    const afterVal = patch[key];
    if (JSON.stringify(beforeVal) === JSON.stringify(afterVal)) continue;
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    (next as any)[key] = afterVal;
    audit.push({
      product_id: productId,
      field_path: String(key),
      before: beforeVal ?? null,
      after: afterVal ?? null,
      updated_by: updatedBy,
      updated_at: now,
    });
  }
  next.updated_by = updatedBy;
  next.updated_at = now;
  all[productId] = next;
  writeOverrides(all);
  appendAudit(audit);
  return next;
}

/** Deep-merge a single override onto a base catalogue product. Returns a
 *  fresh ImMockProduct (readonly-widened). */
export function applyOverride(
  base: ImMockProduct,
  override: ImProductOverride | undefined,
): ImMockProduct {
  if (!override) return base;
  // Shallow copy covers everything we actually override — price_by_locale /
  // stock / variants are replaced wholesale (not field-by-field inside).
  const merged: ImMockProduct = {
    ...base,
    ...(override.name !== undefined ? { name: override.name } : {}),
    ...(override.short_description !== undefined
      ? { short_description: override.short_description }
      : {}),
    ...(override.long_description !== undefined
      ? { long_description: override.long_description }
      : {}),
    ...(override.category_slug !== undefined
      ? { category_slug: override.category_slug }
      : {}),
    ...(override.price_by_locale !== undefined
      ? { price_by_locale: override.price_by_locale }
      : {}),
    ...(override.stock_status !== undefined
      ? { stock_status: override.stock_status }
      : {}),
    ...(override.stock !== undefined ? { stock: override.stock } : {}),
    ...(override.image_urls !== undefined
      ? { image_urls: override.image_urls }
      : {}),
    ...(override.variants !== undefined ? { variants: override.variants } : {}),
  };
  return merged;
}

/** Server-only. Return every product with its admin overrides applied.
 *  Inactive products (is_active === false) are filtered out for
 *  customer-facing surfaces by default; pass { includeInactive: true } for
 *  HQ admin views. */
export function getMergedProducts(
  opts: { includeInactive?: boolean } = {},
): ImMockProduct[] {
  const overrides = readOverrides();
  const merged = IM_MOCK_PRODUCTS.map((p) => applyOverride(p, overrides[p.id]));
  if (opts.includeInactive) return merged;
  return merged.filter((p) => {
    const o = overrides[p.id];
    return !o || o.is_active !== false;
  });
}

/** Server-only. Lookup a single merged product by id. Returns the
 *  overridden view regardless of is_active — HQ callers need to see
 *  inactive products to re-activate them; customer callers should pre-filter. */
export function getMergedProductById(id: string): ImMockProduct | null {
  const overrides = readOverrides();
  const base = IM_MOCK_PRODUCTS.find((p) => p.id === id);
  if (!base) return null;
  return applyOverride(base, overrides[id]);
}

/** Server-only. Returns the `is_active` flag (defaulting to true) for a
 *  product. HQ list views render this; customer lists filter on it. */
export function isProductActive(id: string): boolean {
  const overrides = readOverrides();
  const o = overrides[id];
  return !o || o.is_active !== false;
}

/** Server-only. Similar-products resolver with overrides applied. Mirrors
 *  `findSimilarMockProducts` semantics (same-category first, then others,
 *  deterministic catalogue order, capped at `limit`) but excludes
 *  deactivated products — HQ can hide a product from the public graph by
 *  setting is_active:false in the override. */
export function findSimilarMergedProducts(
  currentProductId: string,
  limit: number = 8,
): ImMockProduct[] {
  const merged = getMergedProducts(); // already filters inactive
  const current = merged.find((p) => p.id === currentProductId);
  if (!current) return [];
  const others = merged.filter((p) => p.id !== currentProductId);
  const sameCategory = others.filter(
    (p) => p.category_slug === current.category_slug,
  );
  const otherCategory = others.filter(
    (p) => p.category_slug !== current.category_slug,
  );
  return [...sameCategory, ...otherCategory].slice(0, Math.max(0, limit));
}
