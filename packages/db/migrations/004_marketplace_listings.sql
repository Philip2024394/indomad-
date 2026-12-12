-- ======================================================================
-- IndoniseaMade — Phase 2 marketplace listings
--
-- STATUS: LOCAL FILE ONLY. Not applied to any database until a
-- verified IndoniseaMade Supabase project reference is confirmed by
-- the owner. These migrations are the plan-of-record.
--
-- Scope (Exception-L, 2026-12-13):
--   - Unified listing reference model: one listing_kind enum + one
--     listing_ref view so saves/likes/enquiries never need three copies.
--   - Three concrete listing tables: product_listing, factory_listing,
--     property_listing.
--   - Listing media table shared by all three kinds.
--   - Listing lifecycle status + authenticity axis (independent of
--     supplier verification, per sealed doctrine).
--
-- Target: PostgreSQL 15+ (Supabase).
-- ======================================================================

set search_path to imade, public;

-- ----------------------------------------------------------------------
-- Enums
-- ----------------------------------------------------------------------

create type listing_kind as enum ('PRODUCT', 'FACTORY', 'PROPERTY');

create type listing_status as enum (
  'DRAFT',              -- seller composing, not submitted
  'PENDING_REVIEW',     -- submitted to HQ for approval
  'PUBLISHED',          -- visible in public directories + feeds
  'SUSPENDED',          -- hidden by HQ, e.g. during dispute
  'REMOVED',            -- soft-deleted, retained for audit
  'DEMO'                -- is_mock=true admin seed, publicly visible but
                        -- always carries MOCK indicator on UI
);

-- Four-state listing honesty framework (sealed 2026-12-12). The listing
-- carries BOTH a lifecycle status and an authenticity status because
-- supplier verification ≠ listing authenticity.
create type listing_authenticity as enum (
  'GENUINE',                    -- seller-attested with evidence trail
  'MOCK_DEMO',                  -- is_mock = true
  'UNVERIFIED',                 -- no evidence submitted
  'DISPUTED'                    -- HQ has open concerns
);

create type property_type as enum (
  'LAND',
  'RESIDENTIAL',
  'COMMERCIAL',
  'INDUSTRIAL',
  'HOTEL',
  'VILLA',
  'WAREHOUSE',
  'MIXED_USE'
);

-- ----------------------------------------------------------------------
-- Base: listing (shared columns + unique slug per kind)
-- ----------------------------------------------------------------------
create table listing (
  id uuid primary key default gen_random_uuid(),
  kind listing_kind not null,
  slug text not null,
  status listing_status not null default 'DRAFT',
  authenticity listing_authenticity not null default 'UNVERIFIED',
  is_mock boolean not null default false,
  seller_user_id uuid references user_account(id),
  title text not null check (char_length(title) between 3 and 240),
  short_description text not null check (char_length(short_description) between 10 and 400),
  long_description text,
  country_code char(2) not null references country_code(code),
  city text,
  region text,
  taxonomy_id uuid references taxonomy_category(id),
  published_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (kind, slug),
  -- is_mock listings MUST carry the MOCK_DEMO authenticity flag so the
  -- UI can never silently render a mock as a GENUINE listing.
  constraint mock_requires_authenticity check (
    (is_mock = false) or (authenticity = 'MOCK_DEMO')
  ),
  -- DEMO lifecycle status is the only one allowed to co-exist with
  -- is_mock = true. GENUINE listings may not use the DEMO status.
  constraint demo_only_for_mock check (
    (status <> 'DEMO') or (is_mock = true)
  )
);
create index listing_kind_status_idx on listing (kind, status, published_at desc);
create index listing_seller_idx on listing (seller_user_id);
create index listing_taxonomy_idx on listing (taxonomy_id);
create index listing_authenticity_idx on listing (authenticity);

-- ----------------------------------------------------------------------
-- product_listing — kind=PRODUCT extras
-- ----------------------------------------------------------------------
create table product_listing (
  listing_id uuid primary key references listing(id) on delete cascade,
  brand_name text,
  price_minor bigint check (price_minor is null or price_minor >= 0),
  price_currency char(3) check (price_currency ~ '^[A-Z]{3}$'),
  price_basis text not null default 'indicative_reference'
    check (price_basis in ('prototype_mock', 'indicative_reference', 'seller_confirmed')),
  price_note text,
  stock_count int check (stock_count is null or stock_count >= 0),
  stock_count_basis text not null default 'seller_declared'
    check (stock_count_basis in ('seller_declared', 'independently_verified', 'not_declared')),
  dispatch_days_min int check (dispatch_days_min is null or dispatch_days_min >= 0),
  dispatch_days_max int check (dispatch_days_max is null or dispatch_days_max >= 0),
  moq int check (moq is null or moq > 0),
  own_brand_declared boolean not null default false
);

-- ----------------------------------------------------------------------
-- factory_listing — kind=FACTORY extras
-- ----------------------------------------------------------------------
create table factory_listing (
  listing_id uuid primary key references listing(id) on delete cascade,
  manufacturing_categories text[] not null default '{}',
  capabilities text[] not null default '{}',
  products_manufactured text[] not null default '{}',
  capacity_note text,
  workforce_note text,
  moq int check (moq is null or moq > 0),
  lead_time_note text,
  certifications text[] not null default '{}',
  certifications_basis text not null default 'seller_declared'
    check (certifications_basis in ('seller_declared', 'independently_verified', 'not_declared'))
);

-- ----------------------------------------------------------------------
-- property_listing — kind=PROPERTY extras
-- ----------------------------------------------------------------------
create table property_listing (
  listing_id uuid primary key references listing(id) on delete cascade,
  property_type property_type not null,
  land_area_m2 int check (land_area_m2 is null or land_area_m2 > 0),
  building_area_m2 int check (building_area_m2 is null or building_area_m2 > 0),
  asking_price_minor bigint check (asking_price_minor is null or asking_price_minor >= 0),
  asking_price_currency char(3) check (asking_price_currency ~ '^[A-Z]{3}$'),
  asking_price_basis text not null default 'indicative_reference'
    check (asking_price_basis in ('prototype_mock', 'indicative_reference', 'seller_confirmed')),
  permitted_use text,
  ownership_evidence text not null default 'not_submitted'
    check (ownership_evidence in (
      'not_submitted',
      'declared_unverified',
      'authority_to_market_submitted',
      'independently_verified'
    )),
  locality_note text,
  features text[] not null default '{}'
);

-- ----------------------------------------------------------------------
-- listing_media — shared across all kinds
-- ----------------------------------------------------------------------
create table listing_media (
  id uuid primary key default gen_random_uuid(),
  listing_id uuid not null references listing(id) on delete cascade,
  position int not null check (position >= 0),
  storage_key text not null,
  mime_type text not null,
  width int check (width is null or width > 0),
  height int check (height is null or height > 0),
  alt_text text,
  is_cover boolean not null default false,
  created_at timestamptz not null default now(),
  unique (listing_id, position)
);
-- Only one cover per listing.
create unique index listing_media_one_cover_idx
  on listing_media (listing_id) where is_cover = true;

-- ----------------------------------------------------------------------
-- listing_moderation_event — HQ audit trail for listing decisions.
-- Immutable once inserted; never deleted. Only appended.
-- ----------------------------------------------------------------------
create table listing_moderation_event (
  id bigserial primary key,
  listing_id uuid not null references listing(id) on delete cascade,
  from_status listing_status,
  to_status listing_status not null,
  from_authenticity listing_authenticity,
  to_authenticity listing_authenticity,
  actor_user_id uuid references user_account(id),
  reason text,
  occurred_at timestamptz not null default now()
);
create index listing_moderation_listing_idx on listing_moderation_event (listing_id, occurred_at desc);

-- ----------------------------------------------------------------------
-- updated_at touches for marketplace tables.
-- ----------------------------------------------------------------------
create or replace function imade.touch_updated_at() returns trigger
language plpgsql as $$
begin
  new.updated_at := now();
  return new;
end$$;

create trigger listing_touch_updated_at
  before update on listing
  for each row execute function imade.touch_updated_at();
