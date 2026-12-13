/**
 * IndonesiaMade account model — demo scaffold only.
 *
 * ⚠️ This module does NOT constitute real authentication, real identity
 * verification, or real KTP handling. It is a local-only demonstration
 * scaffold that models the agreed data shape so the UX journeys (BUY
 * registration, SELL registration, KTP upload UI, role switching) can
 * be built and exercised against the sealed specification.
 *
 * Production requirements that are explicitly out of scope here:
 *   - Supabase auth user creation + email verification
 *   - Encrypted at-rest KTP storage (private bucket, server-only URLs)
 *   - KTP review workflow with a human reviewer + audit log
 *   - PII redaction in logs and analytics
 *   - Manufacturer vs reseller classification evidence pipeline
 *
 * When any of these become live, the same `ImAccount` shape is still
 * valid — the storage backend changes, not the shape.
 */

export type ImAccountRole = 'buyer' | 'seller';

/**
 * Seller classification — the owner-sealed 11 category direction (BUY/SELL
 * split + manufacturer vs reseller distinction). Field is REQUIRED for
 * sellers at the point of listing their first product / factory / property.
 * It is independent of listing authenticity and independent of supplier
 * verification — all three axes stay separate.
 */
export type ImSellerCategory =
  | 'manufacturer_factory'
  | 'manufacturer_workshop'
  | 'distributor'
  | 'wholesaler'
  | 'retailer'
  | 'exporter'
  | 'service_provider'
  // property_owner / property_developer / property_agent removed
  // 2026-12-14 — IndoniseaMade no longer offers commercial property
  // listings. Existing seller records in these categories must be
  // migrated to 'other' before this type change can roll to prod.
  | 'other';

/**
 * KTP (Kartu Tanda Penduduk — Indonesian national ID) verification
 * status. Required only for Indonesian-resident sellers who are natural
 * persons; corporate sellers submit different documents under the
 * business-verification flow which is a separate axis.
 *
 * The 5-state machine is owner-sealed. Only an admin may transition to
 * `verified` or `rejected`. `additional_information_required` is a
 * reviewer-driven state used when the submitted document is unclear and
 * the seller must re-submit or clarify.
 */
export type ImKtpStatus =
  | 'not_submitted'
  | 'submitted_awaiting_review'
  | 'additional_information_required'
  | 'verified'
  | 'rejected';

/**
 * Business verification status — distinct from KTP identity verification.
 * A seller may be identity-verified but NOT business-verified (e.g.
 * verified natural person who has not yet produced a trade licence /
 * NIB / NPWP).
 */
export type ImBusinessVerificationStatus =
  | 'not_submitted'
  | 'submitted_awaiting_review'
  | 'additional_information_required'
  | 'verified'
  | 'rejected';

/**
 * Classification verification — the "manufacturer vs reseller" distinction.
 * A seller declaring `manufacturer_factory` must have this axis in
 * `verified` before the system will tag any of their listings with the
 * verified-manufacturer badge. Separate from supplier identity verification.
 */
export type ImClassificationStatus =
  | 'not_submitted'
  | 'submitted_awaiting_review'
  | 'classification_verified'
  | 'classification_rejected';

/**
 * Minimum buyer fields collected at account creation. Address, business
 * details and categories are collected later at point-of-need per sealed
 * registration direction (never at account creation).
 */
export interface ImBuyerProfile {
  full_name: string;
  email: string;
  country: string;
  phone_e164: string;
  marketing_opt_in: boolean;
  created_at_iso: string;
}

/**
 * Seller profile — collected post-signup when the seller chooses what
 * to list. Fields here cover the shared seller shape; type-specific
 * detail (products vs factory vs property) lives on the listing records.
 */
export interface ImSellerProfile {
  display_name: string;
  seller_category: ImSellerCategory;
  business_legal_name: string | null;
  business_registration_number: string | null;
  city: string | null;
  region: string | null;
  country: string;
  ktp_status: ImKtpStatus;
  ktp_submitted_at_iso: string | null;
  business_verification_status: ImBusinessVerificationStatus;
  business_verification_submitted_at_iso: string | null;
  classification_status: ImClassificationStatus;
  classification_submitted_at_iso: string | null;
  created_at_iso: string;
}

/**
 * Root account record. Single identity + roles array per sealed BUY/SELL
 * direction: one account, switchable roles. `roles` controls which
 * dashboards the holder may enter; adding a role is additive, never
 * destructive to the other profile.
 */
export interface ImAccount {
  id: string;
  roles: ReadonlyArray<ImAccountRole>;
  active_role: ImAccountRole;
  buyer: ImBuyerProfile | null;
  seller: ImSellerProfile | null;
}

export const SELLER_CATEGORY_LABELS: Record<ImSellerCategory, string> = {
  manufacturer_factory: 'Manufacturer — factory',
  manufacturer_workshop: 'Manufacturer — workshop / artisan',
  distributor: 'Distributor',
  wholesaler: 'Wholesaler',
  retailer: 'Retailer',
  exporter: 'Exporter',
  service_provider: 'Service provider',
  // property_* labels removed 2026-12-14 (commercial property dropped).
  other: 'Other',
};

export const KTP_STATUS_LABELS: Record<ImKtpStatus, string> = {
  not_submitted: 'Not submitted',
  submitted_awaiting_review: 'Submitted — awaiting review',
  additional_information_required: 'Additional information required',
  verified: 'Identity verified',
  rejected: 'Rejected',
};
