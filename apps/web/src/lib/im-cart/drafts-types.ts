// src/lib/im-cart/drafts-types.ts
//
// ─────────────────────────────────────────────────────────────────────────
// HQ Drafts — type definitions (owner-approved spec 2026-12-15)
// ─────────────────────────────────────────────────────────────────────────
//
// Drafts are scraped product records that have NOT been admitted to the
// sealed catalogue. Each required field is wrapped in a `DraftField<T>`
// so we can distinguish between (a) scraped-but-unattested, (b) null,
// and (c) founder-attested. Nothing in this shape permits auto-fill:
//   - no AI-generated EN description (sealed golden-listing-rule)
//   - no auto-stamp of "Indonesia" (sealed country-of-manufacture rule)
//   - no fabricated stock counts (sealed stock-never-implies-confirmed)
//
// Draft records live in `apps/web/data/hq-drafts.json`. On publish they
// become an ImMockProduct in `apps/web/data/drafts-published.json` plus
// an `ImProductOverride` keyed by the new product id.

/** One attestable field on a draft. `attested=false` means the value is
 *  either null or scraped; it does NOT satisfy the publish gate. */
export type DraftField<T> = {
  value: T | null;
  attested: boolean;
  attested_by?: string;
  attested_at?: string;
  basis?: string;
  note?: string;
};

export type DraftImageRightsStatus =
  | 'PENDING'
  | 'APPROVED'
  | 'REJECTED'
  | 'OWNER_OVERRIDE_IMPORTED';

export type DraftImageRole = 'main' | 'gallery' | 'excluded';

export type DraftImage = {
  url: string;
  rights_status: DraftImageRightsStatus;
  rights_basis?: string;
  role: DraftImageRole;
};

export type DraftVariant = {
  name: string;
  option_indexes?: number[];
};

export type DraftScrapedAttribute = {
  label: string;
  value: string;
};

export type DraftCountry = 'Indonesia' | 'other';

export type DraftPriceBasis = 'indicative_reference' | 'supplier_confirmed';

export type DraftStockBasis =
  | 'awaiting'
  | 'seller_declared'
  | 'independently_verified'
  | 'founder_attested';

export type DraftStockStatus = 'in_stock' | 'out_of_stock' | 'made_to_order';

export type DraftProduct = {
  draft_id: string;
  source: {
    platform: 'shopee';
    shop_id: number;
    product_id: number;
    url: string;
  };

  /** Scraped Indonesian title (raw). Reference panel only. */
  title_raw_id: string;
  /** Normalized Indonesian title (promo tokens stripped). Reference. */
  title_clean_id: string;
  /** Founder-written English title. REQUIRED for publish. */
  title_en: DraftField<string>;

  /** Scraped Indonesian description. Reference panel only. */
  description_raw_id: string;
  /** Founder-written English description. REQUIRED for publish. */
  description_en: DraftField<string>;

  images: DraftImage[];

  variants: DraftVariant[];

  attributes_scraped: DraftScrapedAttribute[];
  category_slug: DraftField<string>;

  /** Scraped brand label. Used by the imported-brand detector. */
  brand?: string | null;

  country_of_manufacture: DraftField<DraftCountry>;

  price_idr_normal: DraftField<number>;
  price_basis: DraftPriceBasis;
  /** Required when price_basis === 'supplier_confirmed'. Free-form text
   *  recording when/how supplier confirmation happened. */
  price_supplier_proof?: string;

  stock_status: DraftField<DraftStockStatus>;
  stock_count: DraftField<number>;
  stock_basis: DraftStockBasis;

  /** Product weight in grams. REQUIRED (positive integer) before a draft
   *  can go live — feeds the 1-Box shipping calculator. Added 2026-12-15
   *  user add-on alongside the base §12 build. */
  weight_grams: DraftField<number>;
  /** Optional product dimensions in centimetres. Rendered on the product
   *  page specifications table only when all three are populated; the
   *  shipping calculator does NOT consume dimensions (weight-only). */
  dimensions_cm: {
    length: number | null;
    width: number | null;
    height: number | null;
  } | null;

  /** DERIVED — never hand-flipped. See `isDraftPublicationReady`. */
  publication_ready: boolean;

  created_at: string;
  updated_at: string;
  updated_by: string;
};

/** Fields that MUST be attested before Save & Go Live is enabled. */
export const REQUIRED_FOR_LIVE = [
  'title_en',
  'description_en',
  'category_slug',
  'country_of_manufacture',
  'price_idr_normal',
  'stock_status',
  'weight_grams',
] as const;

export type RequiredFieldKey = typeof REQUIRED_FOR_LIVE[number];

/** Minimum EN description length that satisfies the golden-listing-rule
 *  "fresh founder description" heuristic. */
export const EN_DESCRIPTION_MIN_LENGTH = 120;

/** Red-flag badge codes used by the list page. */
export type DraftBadge = {
  key: 'title' | 'desc' | 'country' | 'price' | 'stock' | 'images';
  state: 'ok' | 'red' | 'amber';
  note?: string;
};
