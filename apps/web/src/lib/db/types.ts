// apps/web/src/lib/db/types.ts
//
// TypeScript shapes that mirror the imade schema defined in
// packages/db/migrations. These are the shapes the data-access layer
// resolves to after a Supabase query. They are NOT generated from the
// live database (no verified project ref yet, Exception-L 2026-12-13);
// they are kept in sync with migrations 001–008 by hand.
//
// When a verified IndoniseaMade Supabase project is provisioned and
// migrations are applied, we can switch to `supabase gen types
// typescript --schema imade` and replace this file.

export type ListingKind = 'PRODUCT' | 'FACTORY' | 'PROPERTY';

export type ListingStatus =
  | 'DRAFT'
  | 'PENDING_REVIEW'
  | 'PUBLISHED'
  | 'SUSPENDED'
  | 'REMOVED'
  | 'DEMO';

export type ListingAuthenticity =
  | 'GENUINE'
  | 'MOCK_DEMO'
  | 'UNVERIFIED'
  | 'DISPUTED';

export type PropertyType =
  | 'LAND'
  | 'RESIDENTIAL'
  | 'COMMERCIAL'
  | 'INDUSTRIAL'
  | 'HOTEL'
  | 'VILLA'
  | 'WAREHOUSE'
  | 'MIXED_USE';

export interface ListingRow {
  id: string;
  kind: ListingKind;
  slug: string;
  status: ListingStatus;
  authenticity: ListingAuthenticity;
  is_mock: boolean;
  seller_user_id: string | null;
  title: string;
  short_description: string;
  long_description: string | null;
  country_code: string;
  city: string | null;
  region: string | null;
  taxonomy_id: string | null;
  published_at: string | null;
  created_at: string;
  updated_at: string;
}

export interface ListingMediaRow {
  id: string;
  listing_id: string;
  position: number;
  storage_key: string;
  mime_type: string;
  width: number | null;
  height: number | null;
  alt_text: string | null;
  is_cover: boolean;
  created_at: string;
}

export interface ProductListingRow {
  listing_id: string;
  brand_name: string | null;
  price_minor: number | null;
  price_currency: string | null;
  price_basis: 'prototype_mock' | 'indicative_reference' | 'seller_confirmed';
  price_note: string | null;
  stock_count: number | null;
  stock_count_basis: 'seller_declared' | 'independently_verified' | 'not_declared';
  dispatch_days_min: number | null;
  dispatch_days_max: number | null;
  moq: number | null;
  own_brand_declared: boolean;
}

export interface FactoryListingRow {
  listing_id: string;
  manufacturing_categories: string[];
  capabilities: string[];
  products_manufactured: string[];
  capacity_note: string | null;
  workforce_note: string | null;
  moq: number | null;
  lead_time_note: string | null;
  certifications: string[];
  certifications_basis: 'seller_declared' | 'independently_verified' | 'not_declared';
}

export interface PropertyListingRow {
  listing_id: string;
  property_type: PropertyType;
  land_area_m2: number | null;
  building_area_m2: number | null;
  asking_price_minor: number | null;
  asking_price_currency: string | null;
  asking_price_basis: 'prototype_mock' | 'indicative_reference' | 'seller_confirmed';
  permitted_use: string | null;
  ownership_evidence:
    | 'not_submitted'
    | 'declared_unverified'
    | 'authority_to_market_submitted'
    | 'independently_verified';
  locality_note: string | null;
  features: string[];
}

export type ListingWithKind =
  | (ListingRow & { kind: 'PRODUCT'; product: ProductListingRow; media: ListingMediaRow[] })
  | (ListingRow & { kind: 'FACTORY'; factory: FactoryListingRow; media: ListingMediaRow[] })
  | (ListingRow & { kind: 'PROPERTY'; property: PropertyListingRow; media: ListingMediaRow[] });

export interface ListingSaveRow {
  user_id: string;
  listing_id: string;
  note: string | null;
  created_at: string;
}

export interface ListingLikeRow {
  user_id: string;
  listing_id: string;
  created_at: string;
}

export type ListingEnquiryStatus =
  | 'OPEN'
  | 'SELLER_RESPONDED'
  | 'BUYER_RESPONDED'
  | 'CLOSED_BY_BUYER'
  | 'CLOSED_BY_SELLER'
  | 'CLOSED_BY_HQ'
  | 'ESCALATED_TO_PIPELINE';

export interface BuyerListingEnquiryRow {
  id: string;
  listing_id: string;
  buyer_user_id: string | null;
  buyer_email: string;
  buyer_name: string;
  buyer_country: string;
  buyer_company: string | null;
  subject: string;
  message: string;
  requested_quantity: number | null;
  requested_quantity_exceeds_declared_stock: boolean;
  status: ListingEnquiryStatus;
  terms_version: string;
  consent_panel_version: string;
  escalated_to_enquiry_id: string | null;
  created_at: string;
  updated_at: string;
}

export type EnquiryMessageSender = 'BUYER' | 'SELLER' | 'HQ' | 'SYSTEM';

export interface EnquiryMessageRow {
  id: string;
  enquiry_id: string;
  sender: EnquiryMessageSender;
  sender_user_id: string | null;
  body: string;
  attachment_storage_keys: string[];
  hidden_at: string | null;
  hidden_by_user_id: string | null;
  hidden_reason: string | null;
  created_at: string;
}

export type ShareChannel =
  | 'FACEBOOK'
  | 'INSTAGRAM'
  | 'TIKTOK'
  | 'X'
  | 'WHATSAPP'
  | 'PINTEREST'
  | 'LINKEDIN'
  | 'REDDIT'
  | 'TELEGRAM'
  | 'EMAIL'
  | 'COPY_LINK'
  | 'NATIVE_SHARE';

/**
 * Error raised by the DB layer when the Supabase project reference has
 * not yet been confirmed by the owner. UI should present an honest
 * empty-state ("The marketplace database is not connected yet.")
 * rather than retrying.
 */
export class DbNotProvisionedError extends Error {
  readonly code = 'DB_NOT_PROVISIONED';
  constructor(detail: string) {
    super(`Marketplace database not provisioned: ${detail}`);
    this.name = 'DbNotProvisionedError';
  }
}
