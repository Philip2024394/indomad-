/**
 * Seller-authored listing drafts — demo scaffold only.
 *
 * ⚠️ localStorage-only. Stores listings created by the current demo
 * account inside the visitor's browser. Clearing site data wipes them.
 *
 * When the real seller-listing pipeline is wired (Supabase `listing` +
 * `product_listing` rows, RLS scoped to `seller_user_id = auth.uid()`,
 * media upload to a public bucket, HQ review before PUBLISHED), the
 * shape here maps 1:1 onto that record and the storage backend swaps
 * without a shape change.
 *
 * Four-state listing-honesty framework (sealed 2026-12-12) is enforced:
 * every draft carries `is_mock: true` and a visible `status: 'DRAFT'`
 * so the listing cannot be mistaken for a genuine, HQ-reviewed listing.
 */

export type ImSellerListingStatus =
  | 'DRAFT'           // Seller is editing; never shown to buyers in a real system
  | 'DEMO_VISIBLE';   // Demo-mode only — surfaced in /find-products so the
                      // owner can inspect the end-to-end flow on localhost.
                      // Real system transitions: DRAFT → PENDING_REVIEW →
                      // PUBLISHED (gated on KTP + business verification).

export type ImSellerListingCategory =
  | 'furniture'
  | 'homeware'
  | 'textiles'
  | 'food_beverage'
  | 'cosmetics'
  | 'fashion'
  | 'jewellery'
  | 'handicraft'
  | 'industrial_supplies'
  | 'other';

export const SELLER_LISTING_CATEGORY_LABELS: Record<ImSellerListingCategory, string> = {
  furniture: 'Furniture',
  homeware: 'Homeware',
  textiles: 'Textiles',
  food_beverage: 'Food & beverage',
  cosmetics: 'Cosmetics',
  fashion: 'Fashion',
  jewellery: 'Jewellery',
  handicraft: 'Handicraft',
  industrial_supplies: 'Industrial supplies',
  other: 'Other',
};

export interface ImSellerListing {
  /** Stable id used in URLs + as the React list key. Minted on create. */
  readonly id: string;
  /** Owning demo-account id — scopes reads to the current seller. */
  readonly seller_account_id: string;
  /** Snapshot of the seller display name at create-time; carried on the
   *  listing card so the directory can render the supplier line without
   *  a cross-store read. */
  readonly seller_display_name: string;
  readonly name: string;
  readonly short_description: string;
  readonly long_description: string;
  readonly category: ImSellerListingCategory;
  /** Price in minor units. GBP → pence, IDR → whole rupiah. */
  readonly price_minor: number;
  readonly currency: 'GBP' | 'IDR' | 'USD' | 'EUR';
  /** City + region + country snapshot from the seller profile. */
  readonly city: string | null;
  readonly region: string | null;
  readonly country: string;
  /**
   * Image urls — in demo mode these may be data: URLs from the seller's
   * device OR /products/* paths typed by hand. No upload is wired yet.
   * Up to 10 per sealed seller image spec (2026-12-12).
   */
  readonly image_urls: ReadonlyArray<string>;
  readonly status: ImSellerListingStatus;
  /** Always true for seller-drafts — mirrors the sealed four-state
   *  framework (never mistakable for a HQ-reviewed listing). */
  readonly is_mock: true;
  readonly created_at_iso: string;
  readonly updated_at_iso: string;
}

/**
 * Create-input — fields the seller supplies. The store fills in the
 * ownership + housekeeping fields (id, seller_account_id, timestamps,
 * is_mock, status).
 */
export interface ImSellerListingDraftInput {
  readonly name: string;
  readonly short_description: string;
  readonly long_description: string;
  readonly category: ImSellerListingCategory;
  readonly price_minor: number;
  readonly currency: 'GBP' | 'IDR' | 'USD' | 'EUR';
  readonly image_urls: ReadonlyArray<string>;
}
