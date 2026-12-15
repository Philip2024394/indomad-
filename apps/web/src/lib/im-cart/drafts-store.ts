// src/lib/im-cart/drafts-store.ts
//
// ─────────────────────────────────────────────────────────────────────────
// HQ Drafts — persistence of founder attestations on scraped drafts.
// ─────────────────────────────────────────────────────────────────────────
//
// Files:
//   apps/web/data/hq-drafts.json         — map of draft_id → stored DraftProduct
//   apps/web/data/drafts-published.json  — array of ImMockProduct published from drafts
//   apps/web/data/hq-product-audit.log.json (shared) — publish events appended here
//
// Honesty boundaries:
//   - The store NEVER auto-attests. `attested: true` is only ever set on
//     a field when the founder supplies a non-null value via the API.
//   - `publication_ready` is DERIVED on every read/write. Callers cannot
//     persist a fake `true`.
//   - On publish, the server re-evaluates `publication_ready` server-side
//     so a tampered client request can't bypass the gate.

import fs from 'node:fs';
import path from 'node:path';
import type {
  DraftProduct,
  DraftField,
  DraftBadge,
} from './drafts-types';
import {
  REQUIRED_FOR_LIVE,
  EN_DESCRIPTION_MIN_LENGTH,
} from './drafts-types';
import {
  detectImportedBrand,
  detectBannedPromoToken,
} from './imported-brand-markers';
import { loadDraftsFromAcquisition } from './drafts-loader';

// ─────────────────────────────────────────────────────────────────────────
// Paths
// ─────────────────────────────────────────────────────────────────────────

const DATA_DIR = path.join(process.cwd(), 'apps', 'web', 'data');
const DRAFTS_PATH = path.join(DATA_DIR, 'hq-drafts.json');
const PUBLISHED_PATH = path.join(DATA_DIR, 'drafts-published.json');
const AUDIT_PATH = path.join(DATA_DIR, 'hq-product-audit.log.json');

function resolvePath(primary: string, altRel: string[]): string {
  if (fs.existsSync(primary)) return primary;
  const alt = path.join(process.cwd(), ...altRel);
  if (fs.existsSync(alt)) return alt;
  return primary;
}

function draftsFile(): string {
  return resolvePath(DRAFTS_PATH, ['data', 'hq-drafts.json']);
}
function publishedFile(): string {
  return resolvePath(PUBLISHED_PATH, ['data', 'drafts-published.json']);
}
function auditFile(): string {
  return resolvePath(AUDIT_PATH, ['data', 'hq-product-audit.log.json']);
}

// ─────────────────────────────────────────────────────────────────────────
// Low-level JSON I/O (atomic write via tmp + rename)
// ─────────────────────────────────────────────────────────────────────────

type DraftStore = Record<string, DraftProduct>;

function readJson<T>(filePath: string, fallback: T): T {
  try {
    if (!fs.existsSync(filePath)) return fallback;
    const txt = fs.readFileSync(filePath, 'utf8');
    const parsed = JSON.parse(txt) as T;
    return parsed ?? fallback;
  } catch (err) {
    console.warn('[drafts-store] read failed:', filePath, err);
    return fallback;
  }
}

function writeJsonAtomic(filePath: string, data: unknown): void {
  fs.mkdirSync(path.dirname(filePath), { recursive: true });
  const tmp = `${filePath}.tmp.${process.pid}.${Date.now()}`;
  fs.writeFileSync(tmp, JSON.stringify(data, null, 2) + '\n', 'utf8');
  fs.renameSync(tmp, filePath);
}

// ─────────────────────────────────────────────────────────────────────────
// Store accessors
// ─────────────────────────────────────────────────────────────────────────

export function readDraftsStore(): DraftStore {
  return readJson<DraftStore>(draftsFile(), {});
}

export function writeDraftsStore(store: DraftStore): void {
  writeJsonAtomic(draftsFile(), store);
}

/** Return every draft: scraped from disk, overlaid with persisted
 *  attestations. Drafts that exist in the store but no longer have a
 *  matching acquisition folder are still returned (preserves founder
 *  work-in-progress). */
export function getAllDrafts(): DraftProduct[] {
  const scraped = loadDraftsFromAcquisition();
  const stored = readDraftsStore();
  const byId = new Map<string, DraftProduct>();
  for (const s of scraped) byId.set(s.draft_id, s);
  for (const id of Object.keys(stored)) {
    const storedDraft = stored[id];
    if (!storedDraft) continue;
    const base = byId.get(id);
    const overlaid = base ? overlayDraft(base, storedDraft) : storedDraft;
    byId.set(id, withDerived(overlaid));
  }
  // Re-derive for the un-overlaid scraped entries too (publication_ready
  // starts false, but we run through for consistency).
  for (const [id, d] of byId) {
    byId.set(id, withDerived(d));
  }
  return [...byId.values()].sort((a, b) =>
    a.source.product_id - b.source.product_id,
  );
}

export function getDraftById(draftId: string): DraftProduct | null {
  return getAllDrafts().find((d) => d.draft_id === draftId) ?? null;
}

// ─────────────────────────────────────────────────────────────────────────
// Overlay + derive
// ─────────────────────────────────────────────────────────────────────────

/** Merge a persisted draft onto a scraped baseline. Persisted fields
 *  win. Images are replaced wholesale when present (persisted rights
 *  decisions trump scraped PENDING defaults). */
function overlayDraft(base: DraftProduct, over: DraftProduct): DraftProduct {
  return {
    ...base,
    ...over,
    source: over.source ?? base.source,
    images: Array.isArray(over.images) && over.images.length > 0
      ? over.images
      : base.images,
    variants: Array.isArray(over.variants) ? over.variants : base.variants,
    attributes_scraped: base.attributes_scraped,
    title_raw_id: base.title_raw_id,
    title_clean_id: base.title_clean_id,
    description_raw_id: base.description_raw_id,
    brand: base.brand ?? over.brand,
  };
}

/** Re-compute publication_ready from the current field attestations. */
export function withDerived(d: DraftProduct): DraftProduct {
  return { ...d, publication_ready: isDraftPublicationReady(d) };
}

export function isDraftPublicationReady(d: DraftProduct): boolean {
  return listBlockers(d).length === 0;
}

/** Return a human-readable list of still-blocking issues. Empty list ⇒
 *  Save & Go Live is enabled. */
export function listBlockers(d: DraftProduct): string[] {
  const out: string[] = [];

  for (const key of REQUIRED_FOR_LIVE) {
    const field = d[key] as DraftField<unknown>;
    if (!field || field.value === null || field.value === undefined) {
      out.push(`${key} is not set`);
      continue;
    }
    if (!field.attested) out.push(`${key} is not attested`);
  }

  // EN description quality rule
  const descVal = d.description_en.value;
  if (descVal) {
    if (descVal.trim().length < EN_DESCRIPTION_MIN_LENGTH) {
      out.push(
        `description_en is shorter than ${EN_DESCRIPTION_MIN_LENGTH} chars`,
      );
    }
    const banned = detectBannedPromoToken(descVal);
    if (banned) out.push(`description_en contains banned promo token: ${banned}`);
  }

  // Stock-count-requires-basis rule
  if (d.stock_count.value !== null && d.stock_count.value !== undefined) {
    if (d.stock_basis === 'awaiting') {
      out.push('stock_count has a number but stock_basis is still "awaiting"');
    }
  }

  // Weight must be a positive integer (grams) — feeds the 1-Box shipping
  // calculator. A draft with zero or fractional grams would break the
  // weight → shipping-rate derivation on the cart.
  const wg = d.weight_grams.value;
  if (wg !== null && wg !== undefined) {
    if (!Number.isFinite(wg) || !Number.isInteger(wg) || wg <= 0) {
      out.push('weight_grams must be a positive integer (grams)');
    }
  }

  // Supplier-confirmed requires proof
  if (d.price_basis === 'supplier_confirmed') {
    const proof = (d.price_supplier_proof ?? '').trim();
    if (proof.length === 0) {
      out.push('price_basis is supplier_confirmed but no supplier proof is attached');
    }
  }

  // At least one non-REJECTED image
  const liveImages = d.images.filter((i) => i.rights_status !== 'REJECTED');
  if (liveImages.length === 0) {
    out.push('no image passes the rights gate (all REJECTED or missing)');
  }

  return out;
}

/** Red/amber/green badges for the list page. Mirrors spec §6.1. */
export function computeBadges(d: DraftProduct): DraftBadge[] {
  const badges: DraftBadge[] = [];

  badges.push({
    key: 'title',
    state: d.title_en.value && d.title_en.attested ? 'ok' : 'red',
  });

  const descVal = d.description_en.value ?? '';
  const descState: DraftBadge['state'] =
    d.description_en.attested &&
    descVal.trim().length >= EN_DESCRIPTION_MIN_LENGTH &&
    !detectBannedPromoToken(descVal)
      ? 'ok'
      : 'red';
  badges.push({ key: 'desc', state: descState });

  const importedMarker = detectImportedBrand(d.brand, d.title_raw_id);
  const countryOk =
    d.country_of_manufacture.value !== null && d.country_of_manufacture.attested;
  badges.push({
    key: 'country',
    state: countryOk ? 'ok' : 'red',
    note: importedMarker
      ? `imported brand marker: ${importedMarker}`
      : undefined,
  });

  badges.push({
    key: 'price',
    state: d.price_idr_normal.value && d.price_idr_normal.attested ? 'ok' : 'red',
  });

  const stockOk = d.stock_status.value && d.stock_status.attested;
  const stockRedForCount =
    d.stock_count.value !== null && d.stock_basis === 'awaiting';
  badges.push({
    key: 'stock',
    state: stockRedForCount ? 'red' : stockOk ? 'ok' : 'red',
  });

  const nonRejected = d.images.filter((i) => i.rights_status !== 'REJECTED');
  const allDecided = nonRejected.every(
    (i) => i.rights_status === 'APPROVED' || i.rights_status === 'OWNER_OVERRIDE_IMPORTED',
  );
  let imageState: DraftBadge['state'];
  if (nonRejected.length === 0) imageState = 'red';
  else if (!allDecided) imageState = 'amber';
  else imageState = 'ok';
  badges.push({ key: 'images', state: imageState });

  return badges;
}

// ─────────────────────────────────────────────────────────────────────────
// PATCH: merge a partial into a draft and persist.
// ─────────────────────────────────────────────────────────────────────────

/** Deep-merge a partial `DraftProduct` onto the stored draft (or scraped
 *  baseline if no store entry exists yet). Field-wrapped values replace
 *  wholesale — the client supplies `{ value, attested, ... }` and the
 *  store keeps exactly what it was sent. `attested` is set to `true`
 *  only when the client sends it explicitly AND value is non-null. */
export function patchDraft(
  draftId: string,
  patch: Partial<DraftProduct>,
  updatedBy: string,
): DraftProduct | null {
  const existing = getDraftById(draftId);
  if (!existing) return null;

  const next: DraftProduct = {
    ...existing,
    ...patch,
    draft_id: existing.draft_id,
    source: existing.source,
    title_raw_id: existing.title_raw_id,
    title_clean_id: existing.title_clean_id,
    description_raw_id: existing.description_raw_id,
    brand: existing.brand,
    created_at: existing.created_at,
    attributes_scraped: existing.attributes_scraped,
    updated_at: new Date().toISOString(),
    updated_by: updatedBy || 'hq-dev',
  };

  // Field-wrapped attestations: if the client sends a non-null value,
  // stamp attested_by/at. If they clear it, clear attestation too.
  stampAttestation(next.title_en, updatedBy);
  stampAttestation(next.description_en, updatedBy);
  stampAttestation(next.category_slug, updatedBy);
  stampAttestation(next.country_of_manufacture, updatedBy);
  stampAttestation(next.price_idr_normal, updatedBy);
  stampAttestation(next.stock_status, updatedBy);
  stampAttestation(next.stock_count, updatedBy);
  stampAttestation(next.weight_grams, updatedBy);

  const finalDraft = withDerived(next);
  const store = readDraftsStore();
  store[draftId] = finalDraft;
  writeDraftsStore(store);
  return finalDraft;
}

function stampAttestation<T>(f: DraftField<T>, by: string): void {
  if (!f) return;
  if (f.value === null || f.value === undefined) {
    f.attested = false;
    return;
  }
  if (f.attested) {
    if (!f.attested_by) f.attested_by = by || 'hq-dev';
    if (!f.attested_at) f.attested_at = new Date().toISOString();
  }
}

// ─────────────────────────────────────────────────────────────────────────
// PUBLISH: convert a draft into an ImMockProduct + ImProductOverride.
// ─────────────────────────────────────────────────────────────────────────

/** Append to the audit log. */
function appendAudit(entries: unknown[]): void {
  if (!entries.length) return;
  const file = auditFile();
  let existing: unknown[] = [];
  try {
    if (fs.existsSync(file)) {
      const txt = fs.readFileSync(file, 'utf8');
      const parsed = JSON.parse(txt);
      if (Array.isArray(parsed)) existing = parsed;
    }
  } catch {
    existing = [];
  }
  writeJsonAtomic(file, existing.concat(entries));
}

export function readPublishedDrafts(): unknown[] {
  return readJson<unknown[]>(publishedFile(), []);
}

/** Produce the public product_id for a published draft. */
export function publishedProductId(draft: DraftProduct): string {
  return `im-draft-${draft.source.product_id}`;
}

/** Shape stored in drafts-published.json. Kept intentionally loose
 *  (imported mock catalogue type depends on category + variant types
 *  with runtime invariants that aren't worth re-asserting here) — this
 *  file is read by downstream code via its own structural reads. */
export type PublishedDraftRecord = {
  product_id: string;
  draft_id: string;
  source_product_id: number;
  source_shop_id: number;
  source_url: string;
  name: string;
  short_description: string;
  long_description: string;
  category_slug: string;
  country_of_manufacture: 'Indonesia' | 'other';
  price_idr_minor: number;
  price_basis: 'indicative_reference' | 'supplier_confirmed';
  price_supplier_proof?: string;
  stock_status: 'in_stock' | 'out_of_stock' | 'made_to_order';
  stock_count: number | null;
  stock_basis: string;
  publication_mode: 'coming_soon' | 'published';
  image_urls: string[];
  image_rights: Array<{
    url: string;
    rights_status: string;
    rights_basis?: string;
    role: string;
  }>;
  variants: Array<{ name: string }>;
  /** Required gram weight captured in the draft editor. Drives the 1-Box
   *  weight-based shipping calculator on the cart. */
  weight_grams: number;
  /** Optional dimensions block. `null` when the founder did not supply
   *  any of the three; individual nulls when only partial values were
   *  entered (the product page hides the row unless all three present). */
  dimensions_cm: {
    length: number | null;
    width: number | null;
    height: number | null;
  } | null;
  published_at: string;
  published_by: string;
};

/** Server-side publish. Re-checks the gate, writes a published record,
 *  appends audit, returns the summary. NEVER trusts the client's
 *  `publication_ready` flag. */
export function publishDraft(
  draftId: string,
  publishedBy: string,
): {
  ok: true;
  record: PublishedDraftRecord;
} | {
  ok: false;
  error: string;
  blockers?: string[];
} {
  const draft = getDraftById(draftId);
  if (!draft) return { ok: false, error: 'draft not found' };

  const blockers = listBlockers(draft);
  if (blockers.length > 0) {
    return { ok: false, error: 'publication gate failed', blockers };
  }

  const productId = publishedProductId(draft);
  const publicationMode: PublishedDraftRecord['publication_mode'] =
    draft.price_basis === 'supplier_confirmed' ? 'published' : 'coming_soon';

  // If supplier_confirmed path, enforce all images APPROVED (not
  // OWNER_OVERRIDE_IMPORTED alone — per §13 Q4 operator-answered as
  // OWNER_OVERRIDE_IMPORTED only sufficient for coming_soon).
  if (publicationMode === 'published') {
    const nonExcluded = draft.images.filter((i) => i.role !== 'excluded');
    const allApproved = nonExcluded.every((i) => i.rights_status === 'APPROVED');
    if (!allApproved) {
      return {
        ok: false,
        error:
          'supplier-confirmed publish requires every non-excluded image rights_status = APPROVED',
      };
    }
  }

  const record: PublishedDraftRecord = {
    product_id: productId,
    draft_id: draft.draft_id,
    source_product_id: draft.source.product_id,
    source_shop_id: draft.source.shop_id,
    source_url: draft.source.url,
    name: String(draft.title_en.value),
    short_description: String(draft.description_en.value).slice(0, 180),
    long_description: String(draft.description_en.value),
    category_slug: String(draft.category_slug.value),
    country_of_manufacture: draft.country_of_manufacture.value as
      | 'Indonesia'
      | 'other',
    price_idr_minor: Number(draft.price_idr_normal.value) * 100,
    price_basis: draft.price_basis,
    price_supplier_proof: draft.price_supplier_proof,
    stock_status: draft.stock_status.value as PublishedDraftRecord['stock_status'],
    stock_count: draft.stock_count.value,
    stock_basis: draft.stock_basis,
    publication_mode: publicationMode,
    image_urls: draft.images
      .filter((i) => i.role !== 'excluded' && i.rights_status !== 'REJECTED')
      .map((i) => i.url),
    image_rights: draft.images.map((i) => ({
      url: i.url,
      rights_status: i.rights_status,
      rights_basis: i.rights_basis,
      role: i.role,
    })),
    variants: draft.variants.map((v) => ({ name: v.name })),
    weight_grams: Number(draft.weight_grams.value),
    dimensions_cm: draft.dimensions_cm ?? null,
    published_at: new Date().toISOString(),
    published_by: publishedBy || 'hq-dev',
  };

  // Append to drafts-published.json (array of records)
  const existing = readPublishedDrafts();
  const asArray: PublishedDraftRecord[] = Array.isArray(existing)
    ? (existing as PublishedDraftRecord[]).filter(
        (r) => r.product_id !== productId,
      )
    : [];
  asArray.push(record);
  writeJsonAtomic(publishedFile(), asArray);

  // Audit log entry — full draft snapshot + publish metadata.
  appendAudit([
    {
      product_id: productId,
      field_path: 'publish',
      before: null,
      after: record,
      publish_action: true,
      draft_snapshot: draft,
      updated_by: publishedBy || 'hq-dev',
      updated_at: new Date().toISOString(),
    },
  ]);

  return { ok: true, record };
}

/** Whole-record delete (support UI housekeeping). Safe to call for a
 *  draft_id that doesn't yet exist in the store. */
export function deleteDraftFromStore(draftId: string): void {
  const store = readDraftsStore();
  if (store[draftId]) {
    delete store[draftId];
    writeDraftsStore(store);
  }
}

/** Public helper surfaced through the stock-tracker page — returns every
 *  published-draft record. */
export function listPublishedDrafts(): PublishedDraftRecord[] {
  const raw = readPublishedDrafts();
  return Array.isArray(raw) ? (raw as PublishedDraftRecord[]) : [];
}
