// src/lib/im-factory/types.ts
//
// Factory directory data contract. Parallel to ImMockProduct in shape
// so the shared landscape card + rotators can render both without
// adapters divergence. Every factual claim (capacity, workforce,
// certifications, classification) carries its own basis flag per the
// mock-values-not-verified-facts doctrine — a supplier.verified === true
// on the owning supplier does NOT make these fields authentic.
//
// 2026-12-13 supplier-verification-vs-listing-authenticity clarification
// is binding here: a MOCK/DEMO factory listing must carry visible MOCK
// indicators on every fabricated field even when the listing is attached
// to an admin-verified supplier.

/**
 * Factory-level basis flag for factual claims (capacity, workforce,
 * certifications, machinery, address). Mirrors ImPriceBasis in intent.
 */
export type ImFactoryBasis =
  | 'prototype_mock'
  | 'seller_declared'
  | 'independently_verified';

/** Seller classification evidence state — separate from supplier.verified. */
export type ImFactoryClassificationStatus =
  | 'declared_unverified'
  | 'evidence_submitted'
  | 'classification_verified';

export interface ImMockFactory {
  readonly id: string;
  /**
   * Deterministic database UUID matching the seeded row in migration
   * `008_marketplace_seed_mock.sql`. Used wherever the DB expects a
   * `listing.id` (saves, likes, enquiries, share telemetry). Separate
   * from the string `id` which remains the URL slug for routing.
   *
   * Prefix convention: factories use `11111111-1111-1111-1111-…`.
   * Honesty: these UUIDs point at MOCK_DEMO rows — they must never be
   * presented to buyers as real listings.
   */
  readonly db_id: string;
  readonly name: string;
  /** Short one-line description for card display. */
  readonly short_description: string;
  /** Long marketing / about copy for the detail page. */
  readonly long_description: string;
  readonly supplier: {
    readonly id: string;
    readonly slug: string;
    readonly display_name: string;
    readonly city: string;
    readonly region: string;
    readonly country: string;
    /** Admin-verified supplier identity. Separate from listing authenticity
     *  and factory classification — a verified supplier can still run a
     *  MOCK factory listing (clarification sealed 2026-12-13). */
    readonly verified?: boolean;
  };
  /** Gallery — square images, same spec as products (JPG/PNG, ≥ 1200×1200,
   *  ≤ 2 MB, max 10). Hero index 0 is the card thumbnail. */
  readonly image_urls: ReadonlyArray<string>;
  /** Primary manufacturing categories — buyer-facing tags. */
  readonly manufacturing_categories: ReadonlyArray<string>;
  /** Example products the factory manufactures. */
  readonly products_manufactured: ReadonlyArray<string>;
  /** Production capability free-text lines (e.g. "Injection moulding up to
   *  200 tonnes", "In-house tool room"). */
  readonly capabilities: ReadonlyArray<string>;
  /** Monthly production capacity with basis flag. `null` capacity means
   *  "not declared" — the UI must render "Capacity not declared" instead
   *  of inventing a figure. */
  readonly capacity: {
    readonly basis: ImFactoryBasis | 'not_declared';
    readonly value: string | null;
    readonly note: string;
  };
  /** Workforce size (same honest-provenance pattern). */
  readonly workforce: {
    readonly basis: ImFactoryBasis | 'not_declared';
    readonly value: string | null;
    readonly note: string;
  };
  /** Certifications — seller-declared list. Visible basis flag applies to
   *  the list as a whole; buyers see "Independently verified" only when
   *  basis === 'independently_verified'. */
  readonly certifications: {
    readonly basis: ImFactoryBasis;
    readonly items: ReadonlyArray<string>;
    readonly note: string;
  };
  /** Classification declaration + its own verification gate. A seller
   *  declaring "manufacturer" does NOT make them a verified manufacturer
   *  — separate audit (§9.C blueprint item + BUY/SELL Safeguard 1). */
  readonly classification: {
    readonly declared:
      | 'manufacturer'
      | 'factory'
      | 'contract_manufacturer'
      | 'trading_company';
    readonly status: ImFactoryClassificationStatus;
    readonly note: string;
  };
  /** Minimum order quantity (where applicable) — same basis pattern. */
  readonly moq: {
    readonly basis: ImFactoryBasis | 'not_declared';
    readonly value: string | null;
  };
  /** Lead-time guidance — prose line, not a hard number. */
  readonly lead_time_note: string;
  /** Hand-drawn tags for search / filtering. */
  readonly tags: ReadonlyArray<string>;
  /** Mock flag — true for every seeded factory in this prototype.
   *  Drives the visible MOCK indicator on every factual field per
   *  the four-state listing-honesty framework. */
  readonly is_mock: boolean;
}
