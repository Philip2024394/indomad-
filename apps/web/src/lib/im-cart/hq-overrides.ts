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
import type {
  ImMockProduct,
  ImPriceBasis,
  ImProductCategorySlug,
} from './mock-catalogue';
import { IM_MOCK_PRODUCTS } from './mock-catalogue';
import type { ImCategorySlug } from './categories';
import { getCategoryNode } from './categories';
import type { PublicationMode, LifecycleFinding } from './im-lifecycle';
import {
  isPubliclyVisible,
  evaluatePublicVisibility,
} from './im-public-visibility';
import type { ImVariantMatrix } from '../im-variants/matrix-types';
import type { PriceAuditChain } from './price-audit';

/** Measurement provenance vocabulary (owner-sealed 2026-12-15, Freight
 *  Data Foundation Gate 1). Three explicit bases for weight AND
 *  dimensions. Null means "no basis recorded" — legacy values whose
 *  provenance predates this cycle are displayed as UNCONFIRMED (a
 *  DERIVED UI state, never a stored value). Strict rule: a new or
 *  changed non-null measurement MUST carry a non-null basis. Composes
 *  with `stock.basis` precedent — basis is co-validated with the value.
 *
 *  `supplier_declared` — the supplier/seller stated the figure. Weak
 *                        evidence but explicitly attributed.
 *  `researcher_estimated` — a researcher inferred the figure from
 *                        photos, source-site specs or comparable
 *                        products. Explicitly estimated.
 *  `physically_verified` — someone has physically measured the item or
 *                        verified it against primary documentation. */
export type ImMeasurementBasis =
  | 'supplier_declared'
  | 'researcher_estimated'
  | 'physically_verified';

/** Measurement scope (owner-sealed 2026-12-15, Freight Data Foundation
 *  Gate 1). Critical distinction used by the shipping calculator:
 *
 *  `product_only`  — the figure describes the item itself only. MUST
 *                    NOT be used by the shipping calculator; the cart
 *                    surfaces "packed shipping weight required".
 *  `packed_shipping` — the figure describes the item PLUS its outer
 *                    packaging as it will ship. This is what couriers
 *                    bill on. Shipping compute requires this scope. */
export type ImMeasurementScope = 'product_only' | 'packed_shipping';

/** One row of image-history. Tracks that `url` is a derived edit of
 *  `original_url` so the HQ UI can offer a persistent "Restore original"
 *  action even after the admin closes the editor. The original file
 *  stays on disk (image-save never overwrites), so restore just means
 *  swapping the URL back in image_urls. */
export type ImImageHistoryEntry = {
  /** Public URL of the edited image (lives under /product-images/). */
  url: string;
  /** Public URL of the image this one was edited from. */
  original_url: string;
  saved_at: string;
  saved_by: string;
};

/**
 * Per-image rights decision (owner directive 2026-12-14).
 *
 *   - `marketplace_marking_visible`: ISKU / Shopee / seller branding
 *     visible in the pixels. Admin inspects the image and records this.
 *   - `rights_status`: PENDING until a decision is recorded.
 *     - APPROVED means admin has documented explicit permission to
 *       publish the image on IndoniseaMade under the chosen basis.
 *     - REJECTED means the image must NOT be published — the gallery
 *       excludes it from customer-facing surfaces.
 *   - `rights_basis`: how the right was obtained. Four values today:
 *     - `own_brand_photography` — IM-commissioned photography.
 *     - `supplier_brand_free`   — supplier-supplied photography with no
 *                                 competitor branding.
 *     - `explicit_publish_permission` — signed permission from the
 *                                       rights-holder for on-site use.
 *     - `temporary_placeholder` — placeholder image until a cleared
 *                                 image lands. Acceptable only when the
 *                                 product is NOT publicly visible.
 *   - `role`: `main` / `gallery` / `excluded`. Only `main` + `gallery`
 *     reach the customer gallery; `excluded` stays only in HQ.
 *   - `note`: free-form reviewer note.
 *   - `reviewed_by` + `reviewed_at`: audit metadata.
 *
 * PENDING is the default and is deliberately NOT publishable. Nothing in
 * this schema can be used to bypass the publication gate — the gate
 * reads `image_rights_all_verified` on the override, which is derived
 * from these decisions (every non-excluded image APPROVED).
 */
export type ImImageRightsStatus = 'PENDING' | 'APPROVED' | 'REJECTED';
export type ImImageRightsBasis =
  | 'own_brand_photography'
  | 'supplier_brand_free'
  | 'explicit_publish_permission'
  | 'temporary_placeholder';
export type ImImageRole = 'main' | 'gallery' | 'excluded';

export type ImImageRightsDecision = {
  url: string;
  role: ImImageRole;
  marketplace_marking_visible: boolean;
  rights_status: ImImageRightsStatus;
  rights_basis: ImImageRightsBasis | null;
  note?: string;
  reviewed_by?: string;
  reviewed_at?: string;
};

export type ImImageRightsFile = {
  /** Optional convenience pointer — slug of the URL chosen as main. If
   *  present it must match a decisions entry with role==='main'. */
  main_url?: string | null;
  /** One decision row per image URL that appears (or has appeared) in
   *  `image_urls`. Excluded images stay here so the audit trail is
   *  preserved even after admin removes them from the gallery. */
  decisions: ImImageRightsDecision[];
  /** Derived: true when every decision is APPROVED and at least one is
   *  role==='main'. Set by the admin API, read by the publication gate.
   *  NEVER hand-flipped without the underlying decisions behind it. */
  all_verified: boolean;
};

/** Selling-point draft row (owner decision 2026-12-15). One row per
 *  candidate bullet. Lifecycle: `pending` → `approved` (promoted to the
 *  public `selling_points` array on the merged product), `rejected`
 *  (hidden, kept for audit), or `edited` (text replaced by the admin,
 *  status returns to `pending` until re-approved). */
export type ImSellingPointDraft = {
  id: string;
  text: string;
  status: 'pending' | 'approved' | 'rejected' | 'edited';
  /** Attested source fields the generator used to derive this bullet
   *  (e.g. `['spec.Material', 'short_description']`). An empty list
   *  means no attested source — bullet MUST be rejected or hand-edited
   *  before approval. */
  evidence: string[];
  /** Admin-provided note shown in the edit UI (e.g. "needs supplier
   *  proof of warranty"). Optional. */
  note?: string;
  generated_by?: string;
  generated_at?: string;
  reviewed_by?: string;
  reviewed_at?: string;
};

/** Per-product flag set by the generator when fewer than 3 honest
 *  bullets could be derived. Surfaced in the HQ edit UI so the admin
 *  knows to hand-author the remainder — never auto-padded. */

/** Shape of a single product's admin overrides. Every field is optional —
 *  present fields replace the base catalogue value at merge time. */
export type ImProductOverride = {
  name?: string;
  /** Owner directive 2026-12-15 — brand/manufacturer attribution.
   *  Rendered as the first spec row when non-null; null explicitly
   *  clears any base-catalogue brand. Empty string is rejected by the
   *  PATCH validator (use null to clear). `undefined` means "leave the
   *  base catalogue value as-is". NEVER inferred from seller shop /
   *  marketplace handle — the HQ admin confirms before writing. */
  brand?: string | null;
  short_description?: string;
  long_description?: string;
  /** "Why this product" bullets (max 3, each ≤80 chars). Rendered above
   *  the price on the product page. Only APPROVED bullets land here —
   *  machine-generated candidates live in `selling_points_draft` until a
   *  human approves them via the HQ edit UI. `undefined` means "use the
   *  base catalogue value"; an empty array explicitly clears the base value. */
  selling_points?: string[];
  /** Owner decision 2026-12-15 — SUPERVISED SELLING-POINT DRAFTS.
   *  Machine-generated candidate bullets grounded ONLY in attested
   *  product fields (spec rows, descriptions, variants, weight, dims,
   *  condition, country). Draft bullets NEVER render publicly — the
   *  product page continues to read `selling_points` only. HQ admins
   *  Approve / Edit / Reject each bullet in the edit UI; approvals are
   *  promoted into `selling_points`. Audit log tracks every state
   *  transition.
   *
   *  Honesty invariants enforced by the generator:
   *    - No fabricated materials, measurements, performance claims,
   *      certifications, origins, warranties or features.
   *    - `evidence` lists the attested source fields each bullet drew
   *      from — a bullet with an empty `evidence` list must be rejected
   *      or edited before approval.
   *    - `manual_review_needed: true` flags products where fewer than 3
   *      honest bullets could be derived; the HQ UI surfaces these for
   *      hand-authoring. The generator never pads with filler to reach 3. */
  selling_points_draft?: ImSellingPointDraft[];
  category_slug?: string;
  price_by_locale?: ImMockProduct['price_by_locale'];
  /** Owner directive 2026-12-14 (EXECUTION — FIX PRODUCT DESCRIPTIONS AND
   *  PRICE RECOVERY). When a captured IDR price is converted into the
   *  render-layer `price_by_locale`, the full audit chain is persisted
   *  here so the ORIGINAL IDR + conversion + margin + source + capture
   *  timestamp + basis + verification_status are all reconstructable.
   *  `price_by_locale` alone would lose the original IDR; this field
   *  preserves it alongside without overwriting.  Never hand-written —
   *  always produced by `computePriceFromIdr` in `price-audit.ts`. */
  price_audit?: PriceAuditChain;
  /** Explicit price basis override. Persisted so a scraped/Shopee-
   *  observed price records as `indicative_reference` (owner-sealed:
   *  "Original Shopee price is not automatically the confirmed wholesale
   *  price"). Overrides base-catalogue `price_basis` at merge time. */
  price_basis?: ImPriceBasis;
  /** Short caveat displayed next to indicative prices (e.g. "Price
   *  observed on source 2026-12-14; awaiting supplier confirmation"). */
  price_note?: string;
  /** Marks a record whose price was captured from a public source but
   *  has NOT been confirmed by the supplier.  Rendered by
   *  `formatProductPrice` as "Price unavailable — research sample" on
   *  surfaces where showing a figure would be misleading.  Owner
   *  directive 2026-12-14: never claim confirmed on a scraped price. */
  is_research_sample?: boolean;
  stock_status?: ImMockProduct['stock_status'];
  stock?: ImMockProduct['stock'];
  image_urls?: string[];
  image_history?: ImImageHistoryEntry[];
  variants?: ImMockProduct['variants'];
  /** Multi-axis variant matrix — Phase 2B sibling to single-axis `variants`.
   *  Used by cycle4 imports and Round-2 enriched imports. Carried into the
   *  merged product by `applyOverride` since 2026-12-14. Honesty invariants
   *  (price_minor_override + stock_count both null until supplier confirms)
   *  are enforced in `matrix-types.ts`. Writing this does NOT advance the
   *  publication gate — the gate reads supplier.verified + price_basis +
   *  image_rights_all_verified + hq_review_approval, not matrix presence. */
  variants_matrix?: ImVariantMatrix | null;
  /** Per-image rights decision (owner directive 2026-12-14). Keyed by the
   *  image URL as it appears in `image_urls`. Decisions are recorded here
   *  BEFORE a product can advance past RIGHTS_REVIEW_REQUIRED. No image is
   *  edited or publicly published without a rights decision. */
  image_rights?: ImImageRightsFile;
  /** Free-form research evidence block — Round-2 promotion 2026-12-14.
   *  Carries brand, source shop, seller-declared attributes, warranty, and
   *  the 7-step publication-chain state. Rendered on the HQ edit page by
   *  `_evidence-panel.tsx`. Never customer-facing. */
  evidence_state?: Record<string, unknown>;
  is_active?: boolean;
  /** Explicit publication mode (owner directive 2026-12-14). Separates
   *  HQ visibility (always true for every record) from public visibility
   *  and purchase availability. `undefined` falls back to the legacy
   *  `is_active` semantics so existing overrides keep working. New
   *  overrides should set this instead of (or in addition to) `is_active`. */
  publication_mode?: PublicationMode;
  /** HQ reviewer approval. When present, the lifecycle derivation
   *  advances past READY_FOR_ADMIN_APPROVAL. */
  hq_review_approval?: {
    approver: string;
    ts: string;
    notes?: string;
  } | null;
  /** Trademark-risk flag (owner directive 2026-12-14 — GET THE PRODUCTS
   *  LIVE ON THE DEV APP). Marks records whose name/description
   *  references a third-party trademark the IM platform cannot cover
   *  with supplier permission alone (Adidas/Apple/Bape/Stone Island/
   *  CP Company/etc, including vowel-obfuscated forms like "adds").
   *  Setting this does NOT itself gate visibility — the paired
   *  `publication_mode: 'hidden'` + `is_active: false` do. The flag
   *  exists so HQ can audit the set without re-deriving it from names. */
  trademark_risk?: boolean;
  trademark_risk_note?: string;
  /** Stock-tracker fields (owner spec 2026-12-15 §9). Populated by the
   *  stock-check pipeline; read by `/hq/stock-tracker` and by
   *  `im-public-visibility.ts` to force `purchasable: false` when a
   *  published product is currently out_of_stock. Never auto-filled —
   *  presence implies a real check happened. */
  stock_check_last_at?: string;
  stock_check_last_status?: 'in_stock' | 'out_of_stock' | 'unknown';
  /** Owner spec 2026-12-15 user add-on — weight-based 1-Box shipping.
   *  Carries the draft editor's `weight_grams` (positive integer) onto
   *  the merged product so the cart shipping calculator can sum weights
   *  without loading drafts-published.json separately.
   *
   *  Freight Data Foundation Gate 1 (owner-sealed 2026-12-15):
   *  paired with `weight_basis` + `weight_scope`. A new or changed
   *  non-null weight MUST carry both. Legacy values without basis are
   *  displayed as UNCONFIRMED and are NOT eligible for shipping
   *  computation. See `ImMeasurementBasis` / `ImMeasurementScope`. */
  weight_grams?: number | null;
  /** Freight Data Foundation Gate 1 — provenance of `weight_grams`.
   *  Null for legacy values predating Gate 1. Strict PATCH rule:
   *  trio {weight_grams, weight_basis, weight_scope} is atomic. */
  weight_basis?: ImMeasurementBasis | null;
  /** Freight Data Foundation Gate 1 — scope of `weight_grams`.
   *  `product_only` is NEVER used by the shipping calculator;
   *  `packed_shipping` is what couriers bill on. */
  weight_scope?: ImMeasurementScope | null;
  /** Owner spec 2026-12-15 user add-on — optional product dimensions.
   *  Rendered on the product-page spec table only when all three are
   *  populated (length/width/height). Not consumed by the shipping
   *  calculator; display-only.
   *
   *  Freight Data Foundation Gate 1 (owner-sealed 2026-12-15):
   *  paired with `dim_basis` + `dim_scope`. Same strict trio rule. */
  dimensions_cm?: {
    length: number | null;
    width: number | null;
    height: number | null;
  } | null;
  /** Freight Data Foundation Gate 1 — provenance of `dimensions_cm`. */
  dim_basis?: ImMeasurementBasis | null;
  /** Freight Data Foundation Gate 1 — scope of `dimensions_cm`.
   *  `product_only` describes the item itself; `packed_shipping`
   *  describes the outer-carton footprint as it will ship. */
  dim_scope?: ImMeasurementScope | null;
  /** Owner spec 2026-12-15 §13 Q3 — published-draft evidence flags.
   *  Set by `publishDraft` in drafts-store.ts so the lifecycle gate can
   *  distinguish a draft that cleared the publish-time attestation
   *  (supplier_confirmed proof text attached; every non-excluded image
   *  rights_status === APPROVED) from a plain catalogue entry whose
   *  supplier / rights workflow is still outstanding. These flags are
   *  consumed by `im-public-visibility.ts > deriveEvidence`. */
  supplier_verified_flag?: boolean;
  image_rights_all_verified_flag?: boolean;
  /** Owner authorisation 2026-12-15 — LOCAL DIRECT TRADE / INTERNATIONAL
   *  MANAGED TRADE. Classification used by the Ask-Seller routing
   *  resolver. `undefined` is treated as `admin_listed` — the catalogue
   *  of IndoniseaMade-operated listings. Independent sellers and
   *  factories must have this set explicitly by HQ before they can be
   *  eligible for Local Direct Trade routing. */
  listing_kind?: 'admin_listed' | 'independent_seller' | 'factory';
  /** Two-letter ISO country of the seller responsible for fulfilment.
   *  Authoritative for routing — the buyer's dial prefix is never used
   *  to infer this. `undefined`/null means "unverified" and blocks Local
   *  Direct Trade. Admin-listed products default to `'ID'` at the
   *  routing-resolver level. */
  seller_country_iso?: string | null;
  /** HQ-approved WhatsApp destination for direct seller contact, in
   *  E.164 (e.g. `+6281392000050`). Must be paired with
   *  `whatsapp_approved_at_iso` to be eligible for routing. Admin-listed
   *  products fall back to the platform default
   *  (`IM_HQ_DEFAULT_WHATSAPP` env, default `+6281392000050`) when this
   *  is unset. */
  whatsapp_number_e164?: string | null;
  /** ISO timestamp of HQ approval of the WhatsApp number. A missing
   *  value means the number is NOT approved and routing must fall
   *  through to HQ regardless of the other flags. */
  whatsapp_approved_at_iso?: string | null;
  /** Per-listing WhatsApp-routing kill switch. Factories must have this
   *  set to `true` to participate in Local Direct Trade. Admin and
   *  independent-seller listings default to `true` when their number
   *  is approved. `false` always forces HQ routing. */
  whatsapp_enabled?: boolean;
  /** Owner authorisation 2026-12-15 — FACTORY-SOURCED PRODUCTS.
   *  When a product is manufactured by a factory in the directory
   *  (`src/lib/im-factory/mock-catalogue.ts`), HQ may bind the product
   *  to that factory id here. The routing resolver will then inherit
   *  the factory's HQ-approved WhatsApp config
   *  (`src/lib/im-factory/hq-overrides.ts`) unless a product-level
   *  WhatsApp field is set here — product-level HQ overrides always
   *  win. A factory binding alone does NOT make a product routable;
   *  the factory must still have HQ-approved WhatsApp. */
  associated_factory_id?: string | null;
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
const DRAFTS_PUBLISHED_PATH = path.join(DATA_DIR, 'drafts-published.json');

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
function resolveDraftsPublishedPath(): string {
  if (fs.existsSync(DRAFTS_PUBLISHED_PATH)) return DRAFTS_PUBLISHED_PATH;
  const alt = path.join(process.cwd(), 'data', 'drafts-published.json');
  if (fs.existsSync(alt)) return alt;
  return DRAFTS_PUBLISHED_PATH;
}

// ─────────────────────────────────────────────────────────────────────────
// Published-drafts loader (owner spec 2026-12-15 §13 Q3)
//
// Reads apps/web/data/drafts-published.json — produced by the /hq/drafts
// publish route — and synthesizes:
//   - a readonly ImMockProduct-compatible record per published draft
//   - a complementary ImProductOverride carrying publication_mode +
//     HQ approval + supplier/rights attestation flags
// so `getPublicProducts` (and friends) can fold the draft outputs into
// the public catalogue WITHOUT mutating the sealed IM_MOCK_PRODUCTS.
// ─────────────────────────────────────────────────────────────────────────

/** Shape we read back from drafts-published.json. Kept loose — the
 *  drafts store is the schema owner. */
type DraftsPublishedRecord = {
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
  /** Optional: GBP minor (pence) for en-locale display. When present the
   *  en locale renders in GBP; when absent the en locale falls back to
   *  the IDR minor value (legacy behaviour, pre Wisanka-import). Written
   *  by manufacturer-list imports that have a GBP conversion alongside
   *  the IDR amount (e.g. Wisanka Aug 2025 FOB list via
   *  computePriceFromUsd). */
  price_gbp_minor?: number;
  price_basis: 'indicative_reference' | 'supplier_confirmed';
  price_supplier_proof?: string;
  /** Optional: honest short note surfaced when price_basis is
   *  'indicative_reference' or when FOB vs landed distinction matters.
   *  Rendered as-is on the override's price_note slot. */
  price_note?: string;
  /** Optional supplier/factory attribution. When present overrides the
   *  default "Draft-published supplier" placeholder — the product page
   *  renders this supplier block. Added 2026-12-15 for Wisanka Aug 2025
   *  manufacturer-list import so the real factory shows on the card. */
  supplier?: {
    id: string;
    slug: string;
    display_name: string;
    city?: string;
    region?: string;
    country?: string;
    verified?: boolean;
  };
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
  weight_grams: number;
  dimensions_cm: {
    length: number | null;
    width: number | null;
    height: number | null;
  } | null;
  /** Optional 1-unit sample order tier. Mirrors `ImMockProduct.sample_tier`.
   *  When absent on the published record, the resulting `ImMockProduct`
   *  simply omits the field (UI hides the sample button). Added
   *  2026-12-16 for the Wisanka +50% sample programme. */
  sample_tier?: {
    available: boolean;
    markup_percent: number;
    basis:
      | 'supplier_confirmed'
      | 'platform_default'
      | 'awaiting_supplier_confirmation';
    ships_as: 'parcel' | 'carton';
  };
  published_at: string;
  published_by: string;
};

function readDraftsPublishedFile(): DraftsPublishedRecord[] {
  try {
    const p = resolveDraftsPublishedPath();
    if (!fs.existsSync(p)) return [];
    const txt = fs.readFileSync(p, 'utf8');
    const data = JSON.parse(txt);
    return Array.isArray(data) ? (data as DraftsPublishedRecord[]) : [];
  } catch (err) {
    console.warn('[hq-overrides] drafts-published read failed:', err);
    return [];
  }
}

/** Produce an ImMockProduct-compatible synthesized record. Marked as
 *  `is_mock: false` + `is_research_sample: false` so the lifecycle gate
 *  does not auto-hide it. Every public-facing field is copied from the
 *  founder's attested draft — nothing is fabricated here. */
function synthesizePublishedProduct(
  rec: DraftsPublishedRecord,
): ImMockProduct {
  // Owner rule 2026-12-15: EN locale renders GBP, ID locale renders IDR
  // when the record carries both conversions. Legacy records without
  // price_gbp_minor keep rendering IDR on en (pre-existing behaviour,
  // not retroactively changed).
  const priceByLocale = rec.price_gbp_minor
    ? {
        en: { minor: rec.price_gbp_minor, currency: 'GBP' as const },
        id: { minor: rec.price_idr_minor, currency: 'IDR' as const },
      }
    : {
        en: { minor: rec.price_idr_minor, currency: 'IDR' as const },
        id: { minor: rec.price_idr_minor, currency: 'IDR' as const },
      };
  const stockStatus: ImMockProduct['stock_status'] =
    rec.stock_status === 'in_stock'
      ? 'in_stock'
      : rec.stock_status === 'made_to_order'
        ? 'made_to_order'
        : 'sold_out';
  const node = getCategoryNode(rec.category_slug as ImCategorySlug);
  const categorySlug = (node ? rec.category_slug : 'workshop-and-tools') as ImProductCategorySlug;
  return {
    id: rec.product_id,
    db_id: `00000000-0000-0000-0000-${String(rec.source_product_id).padStart(12, '0')}`,
    name: rec.name,
    sku: `IM-draft-${rec.source_product_id}`,
    seller_number: 0,
    supplier: rec.supplier
      ? {
          id: rec.supplier.id,
          slug: rec.supplier.slug,
          display_name: rec.supplier.display_name,
          city: rec.supplier.city ?? '—',
          region: rec.supplier.region ?? '—',
          country:
            rec.supplier.country ??
            (rec.country_of_manufacture === 'Indonesia' ? 'Indonesia' : '—'),
          verified:
            rec.supplier.verified ?? rec.price_basis === 'supplier_confirmed',
        }
      : {
          id: `draft-shop-${rec.source_shop_id}`,
          slug: `draft-shop-${rec.source_shop_id}`,
          display_name: 'Draft-published supplier',
          city: '—',
          region: '—',
          country:
            rec.country_of_manufacture === 'Indonesia' ? 'Indonesia' : '—',
          verified: rec.price_basis === 'supplier_confirmed',
        },
    short_description: rec.short_description,
    long_description: rec.long_description,
    spec: [],
    price_by_locale: priceByLocale,
    image_urls: rec.image_urls,
    video: null,
    tags: [],
    stock_status: stockStatus,
    is_mock: false,
    price_basis: rec.price_basis,
    supplier_url: rec.source_url,
    condition: null,
    stock: {
      basis:
        rec.stock_basis === 'independently_verified'
          ? 'independently_verified'
          : rec.stock_basis === 'seller_declared'
            ? 'seller_declared'
            : 'awaiting_supplier_confirmation',
      count: rec.stock_count,
    },
    profile_image_url: null,
    catalogue_pdf: null,
    category_slug: categorySlug,
    faqs: [],
    weight_grams: rec.weight_grams,
    dimensions_cm: rec.dimensions_cm,
    ...(rec.sample_tier ? { sample_tier: rec.sample_tier } : {}),
  } as ImMockProduct;
}

/** Produce the matching override that satisfies the lifecycle gate. */
function synthesizePublishedOverride(
  rec: DraftsPublishedRecord,
): ImProductOverride {
  const allApproved = rec.image_rights
    .filter((i) => i.role !== 'excluded')
    .every((i) => i.rights_status === 'APPROVED');
  return {
    publication_mode: rec.publication_mode,
    is_active: true,
    price_basis: rec.price_basis,
    price_note:
      rec.price_note ??
      (rec.price_basis === 'indicative_reference'
        ? 'Indicative reference price — awaiting supplier confirmation.'
        : undefined),
    hq_review_approval: {
      approver: rec.published_by,
      ts: rec.published_at,
      notes: `Published from draft ${rec.draft_id}.`,
    },
    supplier_verified_flag: rec.price_basis === 'supplier_confirmed',
    image_rights_all_verified_flag: allApproved,
    weight_grams: rec.weight_grams,
    dimensions_cm: rec.dimensions_cm,
    updated_by: rec.published_by,
    updated_at: rec.published_at,
  };
}

/** Return every published-draft as an { product, override } pair.
 *  Callers merge these with the sealed catalogue. */
export function getPublishedDraftsAsBase(): Array<{
  product: ImMockProduct;
  override: ImProductOverride;
}> {
  const records = readDraftsPublishedFile();
  return records.map((rec) => ({
    product: synthesizePublishedProduct(rec),
    override: synthesizePublishedOverride(rec),
  }));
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
    ...(override.brand !== undefined ? { brand: override.brand } : {}),
    ...(override.short_description !== undefined
      ? { short_description: override.short_description }
      : {}),
    ...(override.long_description !== undefined
      ? { long_description: override.long_description }
      : {}),
    ...(override.selling_points !== undefined
      ? { selling_points: override.selling_points }
      : {}),
    ...(override.category_slug !== undefined
      ? { category_slug: override.category_slug }
      : {}),
    ...(override.price_by_locale !== undefined
      ? { price_by_locale: override.price_by_locale }
      : {}),
    // Price-audit fields (owner directive 2026-12-14). These replace the
    // corresponding base-catalogue fields when present on the override,
    // so a captured indicative_reference price (with the paired note +
    // audit chain) reaches the customer-facing render layer without the
    // render code needing to know about the override store.
    ...(override.price_basis !== undefined
      ? { price_basis: override.price_basis }
      : {}),
    ...(override.price_note !== undefined
      ? { price_note: override.price_note }
      : {}),
    ...(override.is_research_sample !== undefined
      ? { is_research_sample: override.is_research_sample }
      : {}),
    ...(override.stock_status !== undefined
      ? { stock_status: override.stock_status }
      : {}),
    ...(override.stock !== undefined ? { stock: override.stock } : {}),
    ...(override.image_urls !== undefined
      ? { image_urls: override.image_urls }
      : {}),
    ...(override.variants !== undefined ? { variants: override.variants } : {}),
    // Phase 2B multi-axis matrix. Wired 2026-12-14 as part of Round-2
    // promotion: overrides may land a variants_matrix that the merged
    // product then renders through the matrix-to-group adapter. Honesty
    // invariants (null prices / null stock) are enforced at matrix-type
    // construction time, not here.
    ...(override.variants_matrix !== undefined
      ? { variants_matrix: override.variants_matrix }
      : {}),
    // Owner spec 2026-12-15 user add-on — weight/dimensions are override-
    // only on sealed catalogue entries; published drafts (loaded through
    // the drafts-published synthesis below) ship with these pre-filled.
    // Freight Data Foundation Gate 1: the paired basis + scope fields
    // flow alongside so downstream consumers (cart item, shipping
    // calculator, provenance badge) receive the whole trio together.
    ...(override.weight_grams !== undefined
      ? { weight_grams: override.weight_grams }
      : {}),
    ...(override.weight_basis !== undefined
      ? { weight_basis: override.weight_basis }
      : {}),
    ...(override.weight_scope !== undefined
      ? { weight_scope: override.weight_scope }
      : {}),
    ...(override.dimensions_cm !== undefined
      ? { dimensions_cm: override.dimensions_cm }
      : {}),
    ...(override.dim_basis !== undefined
      ? { dim_basis: override.dim_basis }
      : {}),
    ...(override.dim_scope !== undefined
      ? { dim_scope: override.dim_scope }
      : {}),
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

// ─────────────────────────────────────────────────────────────────────────
// PUBLIC-GATED ACCESSORS (owner directive 2026-12-14, Phase 2A P1)
//
// These accessors apply the full publication-mode + lifecycle-evidence
// gate before returning records. Every CUSTOMER-FACING product-retrieval
// path must use one of these — never `getMergedProducts`, never
// `getMergedProductById` directly. The merged variants above remain
// available for HQ admin pages, which must see every record regardless
// of publication state.
//
// Rules the gate enforces (see `im-public-visibility.ts` for detail):
//   - `is_active: true` ALONE is not sufficient; we also require
//     publication_mode + the evidence chain.
//   - `publication_mode === 'hidden'` (or missing-and-is_research_sample)
//     renders not-visible.
//   - `publication_mode === 'coming_soon'` is visible but NEVER
//     purchasable.
//   - `publication_mode === 'published'` is both visible and
//     purchasable ONLY when the lifecycle engine confirms the evidence
//     chain (price_basis='supplier_confirmed', supplier verified,
//     rights VERIFIED, HQ approval recorded).
// ─────────────────────────────────────────────────────────────────────────

/** Server-only. Customer-facing product listing. Returns products that
 *  pass the publication gate. HQ callers that need the full catalogue
 *  (including research/incomplete records) must use `getMergedProducts`. */
export function getPublicProducts(): ImMockProduct[] {
  const overrides = readOverrides();
  const results: ImMockProduct[] = [];
  for (const base of IM_MOCK_PRODUCTS) {
    const override = overrides[base.id];
    const merged = applyOverride(base, override);
    if (isPubliclyVisible(base, override, merged))
      results.push(pseudonymisePublicProduct(merged));
  }
  // Owner spec 2026-12-15 §13 Q3 — append published-draft records.
  for (const { product, override } of getPublishedDraftsAsBase()) {
    const effective = { ...override, ...(overrides[product.id] ?? {}) };
    const merged = applyOverride(product, effective);
    if (isPubliclyVisible(product, effective, merged))
      results.push(pseudonymisePublicProduct(merged));
  }
  return results;
}

/** Server-only. Customer-facing product listing WITH lifecycle finding.
 *  Returns each publicly visible product paired with its lifecycle
 *  status so UI can distinguish COMING_SOON from PUBLISHED without
 *  re-evaluating the gate on every component. */
export function getPublicProductsWithLifecycle(): Array<{
  product: ImMockProduct;
  lifecycle: LifecycleFinding;
}> {
  const overrides = readOverrides();
  const results: Array<{
    product: ImMockProduct;
    lifecycle: LifecycleFinding;
  }> = [];
  for (const base of IM_MOCK_PRODUCTS) {
    const override = overrides[base.id];
    const merged = applyOverride(base, override);
    const lifecycle = evaluatePublicVisibility(base, override, merged);
    if (lifecycle.public_visible) {
      results.push({ product: pseudonymisePublicProduct(merged), lifecycle });
    }
  }
  // Owner spec 2026-12-15 §13 Q3 — append published-draft records.
  for (const { product, override } of getPublishedDraftsAsBase()) {
    const effective = { ...override, ...(overrides[product.id] ?? {}) };
    const merged = applyOverride(product, effective);
    const lifecycle = evaluatePublicVisibility(product, effective, merged);
    if (lifecycle.public_visible) {
      results.push({ product: pseudonymisePublicProduct(merged), lifecycle });
    }
  }
  return results;
}

/** Server-only. Lifecycle finding for a single public product. Returns
 *  `null` when the slug does not exist OR when the gate would hide it. */
export function getPublicProductLifecycleById(
  id: string,
): { product: ImMockProduct; lifecycle: LifecycleFinding } | null {
  const overrides = readOverrides();
  const base = IM_MOCK_PRODUCTS.find((p) => p.id === id);
  if (base) {
    const override = overrides[id];
    const merged = applyOverride(base, override);
    const lifecycle = evaluatePublicVisibility(base, override, merged);
    if (!lifecycle.public_visible) return null;
    return { product: pseudonymisePublicProduct(merged), lifecycle };
  }
  // Owner spec 2026-12-15 §13 Q3 — fall through to published drafts.
  for (const { product, override } of getPublishedDraftsAsBase()) {
    if (product.id !== id) continue;
    const effective = { ...override, ...(overrides[id] ?? {}) };
    const merged = applyOverride(product, effective);
    const lifecycle = evaluatePublicVisibility(product, effective, merged);
    if (!lifecycle.public_visible) return null;
    return { product: pseudonymisePublicProduct(merged), lifecycle };
  }
  return null;
}

/**
 * Owner-sealed 2026-12-16 — public-product supplier pseudonymisation.
 *
 * Any product returned to a customer-facing surface (page component,
 * __NEXT_DATA__, chat API response, similar-products carousel, cart)
 * MUST pass through this projection so the client never sees the real
 * `supplier.display_name`, `supplier.city`, `supplier.region` or the
 * identifying `supplier.slug`/`supplier.id` tokens. Real identity stays
 * HQ-only inside the raw catalogue + overrides.
 *
 * Approved public display policy (2026-12-16):
 *   - `display_name` → factory.public_display_name  (e.g. "Supplier No. 012")
 *   - `city`         → '—'  (city uniquely identifies — suppress)
 *   - `region`       → '—'  (region uniquely identifies — suppress)
 *   - `country`      → kept (Indonesia is not identity)
 *   - `id` / `slug`  → factory.db_id  (opaque UUID; callers that need
 *                       a stable supplier reference use this)
 *
 * If the supplier.slug does not resolve to a factory record we fall
 * back to a generic pseudonym. Never falls through to the real name.
 */
function pseudonymisePublicProduct(product: ImMockProduct): ImMockProduct {
  if (!product.supplier) return product;
  // eslint-disable-next-line @typescript-eslint/no-require-imports, @typescript-eslint/no-var-requires
  const factoryMod =
    require('../im-factory/all-factories') as typeof import('../im-factory/all-factories');
  const factory = factoryMod.getFactoryById(product.supplier.slug);
  const opaqueId = factory?.db_id ?? `anon-${product.id}`;
  const displayName = factory
    ? factoryMod.getPublicFactoryName(factory)
    : 'Independent workshop';
  return {
    ...product,
    supplier: {
      ...product.supplier,
      id: opaqueId,
      slug: opaqueId,
      display_name: displayName,
      city: '—',
      region: '—',
    },
  };
}

/** Server-only. Customer-facing single-product lookup. Returns `null`
 *  when the slug does not exist OR when it exists but is not publicly
 *  visible (the detail page must render 404 so direct URL visits do
 *  not reveal hidden records). */
export function getPublicProductById(id: string): ImMockProduct | null {
  const overrides = readOverrides();
  const base = IM_MOCK_PRODUCTS.find((p) => p.id === id);
  if (base) {
    const override = overrides[id];
    const merged = applyOverride(base, override);
    if (!isPubliclyVisible(base, override, merged)) return null;
    return pseudonymisePublicProduct(merged);
  }
  // Owner spec 2026-12-15 §13 Q3 — fall through to published drafts.
  for (const { product, override } of getPublishedDraftsAsBase()) {
    if (product.id !== id) continue;
    const effective = { ...override, ...(overrides[id] ?? {}) };
    const merged = applyOverride(product, effective);
    if (!isPubliclyVisible(product, effective, merged)) return null;
    return pseudonymisePublicProduct(merged);
  }
  return null;
}

/** Server-only. Customer-facing similar-products resolver. Same
 *  category-first ordering as `findSimilarMergedProducts`, but the
 *  candidate pool is already gated. Hidden products never surface as
 *  "similar". */
export function findSimilarPublicProducts(
  currentProductId: string,
  limit: number = 8,
): ImMockProduct[] {
  const merged = getPublicProducts();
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
