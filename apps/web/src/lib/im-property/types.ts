// src/lib/im-property/types.ts
//
// Property directory data contract. Same honest-provenance pattern as
// ImMockProduct + ImMockFactory — every factual claim (land size,
// building size, asking price, permitted use, ownership) carries a
// basis flag. Supplier verification (verified property agent / owner)
// is separate from listing authenticity; a MOCK/DEMO property listing
// must still carry visible MOCK indicators.

export type ImPropertyBasis =
  | 'prototype_mock'
  | 'seller_declared'
  | 'independently_verified';

export type ImPropertyType =
  | 'land'
  | 'residential'
  | 'commercial'
  | 'industrial'
  | 'hotel'
  | 'villa'
  | 'warehouse'
  | 'mixed_use';

export type ImPropertyOwnershipRole =
  | 'owner'
  | 'agent'
  | 'developer';

export type ImPropertyOwnershipEvidence =
  | 'not_submitted'
  | 'declared_unverified'
  | 'authority_to_market_submitted'
  | 'independently_verified';

export interface ImMockProperty {
  readonly id: string;
  /**
   * Deterministic database UUID matching the seeded row in migration
   * `008_marketplace_seed_mock.sql`. Used wherever the DB expects a
   * `listing.id` (saves, likes, enquiries, share telemetry). Separate
   * from the string `id` which remains the URL slug for routing.
   *
   * Prefix convention: property / business premises use
   * `22222222-2222-2222-2222-…`. Honesty: these UUIDs point at
   * MOCK_DEMO rows and must never be presented as real listings.
   */
  readonly db_id: string;
  readonly name: string;
  readonly short_description: string;
  readonly long_description: string;
  readonly property_type: ImPropertyType;
  readonly location: {
    readonly city: string;
    readonly region: string;
    readonly country: string;
    /** Free-text locality line — e.g. "Near Canggu, 10 min to the beach".
     *  Not a precise address; precise addresses are collected privately
     *  at enquiry per buyer-facing-copy doctrine. */
    readonly locality_note: string;
  };
  readonly supplier: {
    readonly id: string;
    readonly slug: string;
    readonly display_name: string;
    readonly role: ImPropertyOwnershipRole;
    readonly verified?: boolean;
  };
  readonly image_urls: ReadonlyArray<string>;
  /** Land area in square metres + basis flag. `null` value means
   *  "not declared" on this listing — the UI MUST render
   *  "Land area not declared" rather than invent a figure. */
  readonly land_area_m2: {
    readonly basis: ImPropertyBasis | 'not_declared';
    readonly value: number | null;
    readonly note: string;
  };
  /** Building area in square metres + basis flag. */
  readonly building_area_m2: {
    readonly basis: ImPropertyBasis | 'not_declared';
    readonly value: number | null;
    readonly note: string;
  };
  /** Asking price with explicit basis. Same enum shape as products. */
  readonly asking_price: {
    readonly basis: 'prototype_mock' | 'indicative_reference' | 'seller_confirmed';
    readonly minor: number | null;
    readonly currency: 'GBP' | 'IDR' | 'USD';
    readonly note: string;
  };
  /** Permitted use — zoning / licensing summary. Not legal advice. */
  readonly permitted_use: {
    readonly basis: ImPropertyBasis | 'not_declared';
    readonly value: string | null;
    readonly note: string;
  };
  /** Ownership / authority-to-market evidence. */
  readonly ownership_evidence: ImPropertyOwnershipEvidence;
  /** Short list of notable features for the card + detail hero. */
  readonly features: ReadonlyArray<string>;
  readonly tags: ReadonlyArray<string>;
  readonly is_mock: boolean;
}
