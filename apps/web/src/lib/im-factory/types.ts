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
//
// 2026-12-15 owner-directed Factory Directory expansion extends this
// contract with: a wider classification taxonomy; contact fields with
// per-field basis flags; a research-provenance block; an
// `is_research_sample` flag; a `publication_status` controlled by HQ;
// and `associated_product_ids` to link a factory to products managed
// in the main catalogue (one product, many factory associations — never
// duplicate the underlying product record).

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

/**
 * Factory classification taxonomy — owner-sealed 2026-12-15.
 *
 * - `manufacturer`             Produces finished goods at own facility.
 * - `factory`                  Industrial-scale production site.
 * - `contract_manufacturer`    OEM/ODM manufacturer that builds to spec.
 * - `workshop`                 Small-scale, artisanal production unit.
 * - `artisan`                  Individual or very small craft operator.
 * - `cooperative`              Legally-recognised koperasi or MPIG with
 *                              shared production / collection model.
 * - `agricultural_producer`    Farm-level grower or smallholder group.
 * - `exporter`                 Primary identity is export trading, not
 *                              own-facility production.
 * - `trading_company`          Reseller / distributor; may not produce.
 * - `intermediary`             Represents or advocates for underlying
 *                              producers (yayasan, NGO). Must disclose
 *                              the representation relationship.
 * - `state_owned_enterprise`   Government-owned entity (e.g. PTPN).
 *                              Must disclose state ownership.
 * - `gi_organisation`          Geographical-Indication protection body
 *                              (MPIG, Subak). Not a producer. Belongs
 *                              in the GI section, not the general
 *                              factory grid.
 *
 * Expanding this union is a deliberate schema change — update
 * `CLASSIFICATION_LABEL` in `_factory-page-client.tsx` and the badge
 * chooser in `FactoryTile` whenever a value is added.
 */
export type ImFactoryClassificationDeclared =
  | 'manufacturer'
  | 'factory'
  | 'contract_manufacturer'
  | 'workshop'
  | 'artisan'
  | 'cooperative'
  | 'agricultural_producer'
  | 'exporter'
  | 'trading_company'
  | 'intermediary'
  | 'state_owned_enterprise'
  | 'gi_organisation';

/**
 * Publication state controlled by HQ. `draft` entries are visible only
 * in `/hq/factories`; `published` entries render on the public
 * `/factories` grid and `/factories/[factoryId]` profile. `pending_review`
 * is the state a seller-submitted record enters before admin review.
 * `unpublished` is an explicit take-down (distinct from `draft`).
 *
 * Research-sample records (`is_research_sample: true`) can be
 * `published` so they appear on the directory, but the card and profile
 * surface the research-sample disclosure and gate the Ask Seller CTA.
 */
export type ImFactoryPublicationStatus =
  | 'draft'
  | 'pending_review'
  | 'published'
  | 'unpublished';

/** Per-field contact-value basis. Mirrors `ImFactoryBasis` but adds a
 *  `research_source` state — the field was captured from a public
 *  research source, has not been confirmed by the business itself, and
 *  must be displayed with a research-source caveat. */
export type ImFactoryContactBasis =
  | 'not_declared'
  | 'research_source'
  | 'supplier_declared'
  | 'independently_verified';

/** A single contact-value field carrying its own basis flag. */
export interface ImFactoryContactField<T> {
  readonly value: T | null;
  readonly basis: ImFactoryContactBasis;
}

/** Research source captured for this factory record. */
export interface ImFactoryResearchSource {
  readonly url: string;
  /** The snippet text that supported the research claim. Optional —
   *  a source may be retained without its full snippet. */
  readonly snippet?: string | null;
  /** List of record claims this source supports (free-form tags). */
  readonly supports_claims?: ReadonlyArray<string>;
}

/** Research-provenance block attached to records populated from
 *  public research rather than a seller dossier. */
export interface ImFactoryResearchProvenance {
  readonly sources: ReadonlyArray<ImFactoryResearchSource>;
  /** ISO-8601 timestamp of the research pass. */
  readonly research_timestamp: string;
  readonly verification_status: 'unverified' | 'in_review' | 'verified';
  readonly evidence_level:
    | 'none'
    | 'search_snippet_only'
    | 'single_confirmed_source'
    | 'multi_source_corroborated'
    | 'first_party_confirmed';
  readonly confidence: 'low' | 'medium' | 'high';
  /** Known gaps in the record the owner should chase before publishing
   *  as fully verified. Rendered on the profile page only when the
   *  record is a research sample. */
  readonly outstanding_questions: ReadonlyArray<string>;
}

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
  /**
   * Owner-sealed 2026-12-16: public-facing pseudonym. The real `name`
   * above is HQ-only reference data; every public surface (public
   * `/factories` grid, `/factories/[id]`, SEO metadata, breadcrumbs,
   * banners, share titles) must render `public_display_name` via the
   * `getPublicFactoryName()` helper so the real identity is never
   * exposed to the buyer. Leaving this unset falls back to a generic
   * "Workshop {…}" code.
   */
  readonly public_display_name?: string;
  /**
   * Owner-sealed 2026-12-16: public-facing short description. The real
   * `short_description` may contain identity clues (dates, cities,
   * sub-brands). Public surfaces must prefer this field via
   * `getPublicFactoryShortDescription()`.
   */
  readonly public_short_description?: string;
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
    readonly declared: ImFactoryClassificationDeclared;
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
  /**
   * Research-sample flag. When `true`, this record was populated from
   * HQ public research rather than a signed supplier dossier. The
   * factory profile carries a research-sample disclosure and the
   * "Ask Seller" CTA is gated — never present a research-sample record
   * to customers as a fully verified business.
   */
  readonly is_research_sample?: boolean;
  /**
   * HQ-controlled publication state. Public `/factories` list renders
   * only `published` entries; `/hq/factories` renders all. Optional for
   * backwards compatibility with pre-2026-12-15 mock entries — those
   * default to `published` at the public-list layer.
   */
  readonly publication_status?: ImFactoryPublicationStatus;
  /**
   * Structured contact block. Each field carries its own basis flag so
   * a research-sourced address can co-exist with a supplier-declared
   * phone number without conflating their evidence weight.
   *
   * Optional — pre-2026-12-15 mock entries rely on `supplier.city /
   * region / country` instead.
   */
  readonly contact?: {
    readonly address: ImFactoryContactField<string>;
    readonly email: ImFactoryContactField<string>;
    readonly telephone: ImFactoryContactField<string>;
    readonly website: ImFactoryContactField<string>;
    readonly latitude: ImFactoryContactField<number>;
    readonly longitude: ImFactoryContactField<number>;
  };
  /**
   * Research-provenance block. Populated for research-sample records
   * so the profile page can honestly surface sources + evidence level
   * + outstanding questions. Absent for admin-seeded mock entries.
   */
  readonly research?: ImFactoryResearchProvenance;
  /**
   * Product IDs this factory is associated with. Products themselves
   * live in `IM_MOCK_PRODUCTS` / `IM_CYCLE4_RESEARCH_PRODUCTS` — the
   * directory never duplicates the underlying product record. HQ adds
   * and removes entries here through `/hq/factories/[factoryId]`.
   *
   * Optional — absence or empty array both render "No associated
   * products yet" on the profile. The same product MAY appear in
   * multiple factories' `associated_product_ids` when evidence
   * supports the relationship (owner directive 2026-12-15).
   */
  readonly associated_product_ids?: ReadonlyArray<string>;
}
