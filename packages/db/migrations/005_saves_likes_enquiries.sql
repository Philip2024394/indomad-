-- ======================================================================
-- IndoniseaMade — Phase 2 saves, likes, and listing-originated enquiries
--
-- STATUS: LOCAL FILE ONLY. Not applied to any database until a
-- verified IndoniseaMade Supabase project reference is confirmed by
-- the owner. These migrations are the plan-of-record.
--
-- Scope (Exception-L, 2026-12-13):
--   - Unified saves + likes against listing.id (works for products,
--     factories, and property without any three-way duplication).
--   - Listing-originated enquiries: new buyer_listing_enquiry table
--     bridges the generic buyer_enquiry (which models the free-research
--     / paid pipelines) with a specific marketplace listing.
--   - enquiry_message: two-way thread between buyer and seller per
--     listing enquiry, used by the My Enquiries / My Conversations
--     dashboard destinations.
--
-- Target: PostgreSQL 15+ (Supabase).
-- ======================================================================

set search_path to imade, public;

-- ----------------------------------------------------------------------
-- listing_save — a user's private "saved for later" bookmark.
-- One row per (user, listing). Save is idempotent: re-saving does
-- nothing, un-saving deletes the row. Independent of likes.
-- ----------------------------------------------------------------------
create table listing_save (
  user_id uuid not null references user_account(id) on delete cascade,
  listing_id uuid not null references listing(id) on delete cascade,
  note text,
  created_at timestamptz not null default now(),
  primary key (user_id, listing_id)
);
create index listing_save_user_recent_idx
  on listing_save (user_id, created_at desc);
create index listing_save_listing_idx
  on listing_save (listing_id);

-- ----------------------------------------------------------------------
-- listing_like — a user's public (to the seller / HQ) signal of
-- interest. Mechanically identical to save, but modelled separately so
-- the two axes stay orthogonal and the dashboard can show both.
-- ----------------------------------------------------------------------
create table listing_like (
  user_id uuid not null references user_account(id) on delete cascade,
  listing_id uuid not null references listing(id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (user_id, listing_id)
);
create index listing_like_user_recent_idx
  on listing_like (user_id, created_at desc);
create index listing_like_listing_idx
  on listing_like (listing_id);

-- ----------------------------------------------------------------------
-- buyer_listing_enquiry — listing-originated enquiry.
--
-- The existing buyer_enquiry table (migration 001) is pipeline-shaped:
-- free-research-HQ, paid-standard, paid-bespoke. Marketplace enquiries
-- are different: a buyer clicks a specific listing and wants to talk
-- to that specific seller. We model this as its own table that can
-- optionally link back to a buyer_enquiry if HQ later escalates the
-- conversation into a pipeline.
-- ----------------------------------------------------------------------
create type listing_enquiry_status as enum (
  'OPEN',              -- buyer has sent, seller has not responded
  'SELLER_RESPONDED',  -- seller has replied at least once
  'BUYER_RESPONDED',   -- buyer has replied to seller
  'CLOSED_BY_BUYER',
  'CLOSED_BY_SELLER',
  'CLOSED_BY_HQ',
  'ESCALATED_TO_PIPELINE'
);

create table buyer_listing_enquiry (
  id uuid primary key default gen_random_uuid(),
  listing_id uuid not null references listing(id) on delete cascade,
  buyer_user_id uuid references user_account(id),
  buyer_email citext not null,
  buyer_name text not null,
  buyer_country char(2) not null references country_code(code),
  buyer_company text,
  subject text not null check (char_length(subject) between 3 and 240),
  message text not null check (char_length(message) between 10 and 5000),
  requested_quantity int check (requested_quantity is null or requested_quantity > 0),
  requested_quantity_exceeds_declared_stock boolean not null default false,
  status listing_enquiry_status not null default 'OPEN',
  terms_version text not null,
  consent_panel_version text not null,
  escalated_to_enquiry_id uuid references buyer_enquiry(id),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index buyer_listing_enquiry_listing_idx
  on buyer_listing_enquiry (listing_id, created_at desc);
create index buyer_listing_enquiry_buyer_idx
  on buyer_listing_enquiry (buyer_user_id, created_at desc);
create index buyer_listing_enquiry_status_idx
  on buyer_listing_enquiry (status, created_at desc);

-- ----------------------------------------------------------------------
-- enquiry_message — two-way thread on a listing enquiry.
-- Messages are append-only from the buyer's + seller's perspective
-- (soft-redact via hidden_at rather than delete, so audit stays intact).
-- ----------------------------------------------------------------------
create type enquiry_message_sender as enum ('BUYER', 'SELLER', 'HQ', 'SYSTEM');

create table enquiry_message (
  id uuid primary key default gen_random_uuid(),
  enquiry_id uuid not null references buyer_listing_enquiry(id) on delete cascade,
  sender enquiry_message_sender not null,
  sender_user_id uuid references user_account(id),
  body text not null check (char_length(body) between 1 and 5000),
  attachment_storage_keys text[] not null default '{}',
  hidden_at timestamptz,
  hidden_by_user_id uuid references user_account(id),
  hidden_reason text,
  created_at timestamptz not null default now()
);
create index enquiry_message_thread_idx
  on enquiry_message (enquiry_id, created_at);
create index enquiry_message_sender_idx
  on enquiry_message (sender_user_id, created_at desc);

-- ----------------------------------------------------------------------
-- enquiry_read_state — per-user last-read pointer for unread badges.
-- Not an audit record; the dashboard uses this to render "N unread"
-- without scanning the whole thread.
-- ----------------------------------------------------------------------
create table enquiry_read_state (
  enquiry_id uuid not null references buyer_listing_enquiry(id) on delete cascade,
  user_id uuid not null references user_account(id) on delete cascade,
  last_read_message_id uuid references enquiry_message(id),
  last_read_at timestamptz not null default now(),
  primary key (enquiry_id, user_id)
);

-- ----------------------------------------------------------------------
-- share_event — lightweight telemetry so the share pop-up can report
-- which channels buyers actually pick (Facebook / X / WhatsApp / etc).
-- Not personally identifying by design: user_id may be null for
-- logged-out visitors, and no IP / UA is stored.
-- ----------------------------------------------------------------------
create type share_channel as enum (
  'FACEBOOK',
  'INSTAGRAM',
  'TIKTOK',
  'X',
  'WHATSAPP',
  'PINTEREST',
  'LINKEDIN',
  'REDDIT',
  'TELEGRAM',
  'EMAIL',
  'COPY_LINK',
  'NATIVE_SHARE'
);

create table share_event (
  id bigserial primary key,
  listing_id uuid not null references listing(id) on delete cascade,
  user_id uuid references user_account(id) on delete set null,
  channel share_channel not null,
  locale text,
  occurred_at timestamptz not null default now()
);
create index share_event_listing_idx on share_event (listing_id, occurred_at desc);
create index share_event_channel_idx on share_event (channel, occurred_at desc);

-- ----------------------------------------------------------------------
-- Triggers: keep buyer_listing_enquiry.updated_at honest, and bump it
-- whenever a new enquiry_message lands on the thread.
-- ----------------------------------------------------------------------
create trigger buyer_listing_enquiry_touch_updated_at
  before update on buyer_listing_enquiry
  for each row execute function imade.touch_updated_at();

create or replace function imade.bump_enquiry_on_message() returns trigger
language plpgsql as $$
begin
  update buyer_listing_enquiry
     set updated_at = now(),
         status = case
           when new.sender = 'BUYER'  and status in ('OPEN','SELLER_RESPONDED')
             then 'BUYER_RESPONDED'::listing_enquiry_status
           when new.sender = 'SELLER' and status in ('OPEN','BUYER_RESPONDED')
             then 'SELLER_RESPONDED'::listing_enquiry_status
           else status
         end
   where id = new.enquiry_id;
  return new;
end$$;

create trigger enquiry_message_bump_parent
  after insert on enquiry_message
  for each row execute function imade.bump_enquiry_on_message();
