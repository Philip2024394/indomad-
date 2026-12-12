-- ======================================================================
-- IndoniseaMade — Phase 2 marketplace RLS
--
-- STATUS: LOCAL FILE ONLY. Not applied to any database until a
-- verified IndoniseaMade Supabase project reference is confirmed by
-- the owner. These migrations are the plan-of-record.
--
-- Covers the tables introduced in 004_marketplace_listings.sql and
-- 005_saves_likes_enquiries.sql. Deny-by-default, allow narrowly.
--
-- Core access patterns:
--   - Public listings (status = PUBLISHED or DEMO): readable by anon.
--   - Draft / pending / suspended / removed listings: seller + staff.
--   - A buyer owns their own saves + likes.
--   - A seller sees enquiries + messages on listings they own.
--   - A buyer sees enquiries + messages they originated.
--   - HQ staff sees everything in both directions for moderation.
-- ======================================================================

set search_path to imade, public;

-- Enable RLS on every new table.
alter table listing                  enable row level security;
alter table product_listing          enable row level security;
alter table factory_listing          enable row level security;
alter table property_listing         enable row level security;
alter table listing_media            enable row level security;
alter table listing_moderation_event enable row level security;
alter table listing_save             enable row level security;
alter table listing_like             enable row level security;
alter table buyer_listing_enquiry    enable row level security;
alter table enquiry_message          enable row level security;
alter table enquiry_read_state       enable row level security;
alter table share_event              enable row level security;

-- ----------------------------------------------------------------------
-- Helper: is the caller the seller of this listing?
-- ----------------------------------------------------------------------
create or replace function imade.current_user_owns_listing(lid uuid) returns boolean
language sql stable as $$
  select exists (
    select 1 from imade.listing l
    where l.id = lid
      and l.seller_user_id is not null
      and l.seller_user_id = imade.current_user_id()
  )
$$;

-- Helper: is the listing publicly visible right now?
create or replace function imade.listing_is_public(lid uuid) returns boolean
language sql stable as $$
  select exists (
    select 1 from imade.listing l
    where l.id = lid
      and l.status in ('PUBLISHED','DEMO')
  )
$$;

-- ----------------------------------------------------------------------
-- listing — public reads for PUBLISHED + DEMO; seller sees own at any
-- status; staff sees everything. Writes are seller-or-staff.
-- ----------------------------------------------------------------------
create policy listing_public_read on listing
  for select
  using (
    status in ('PUBLISHED','DEMO')
    or (seller_user_id is not null and seller_user_id = imade.current_user_id())
    or imade.current_user_is_staff()
  );

create policy listing_seller_write on listing
  for all
  using (
    (seller_user_id is not null and seller_user_id = imade.current_user_id())
    or imade.current_user_is_staff()
  )
  with check (
    (seller_user_id is not null and seller_user_id = imade.current_user_id())
    or imade.current_user_is_staff()
  );

-- ----------------------------------------------------------------------
-- Kind-specific extras follow the listing's visibility exactly.
-- ----------------------------------------------------------------------
create policy product_listing_via_listing on product_listing
  for select
  using (
    imade.listing_is_public(listing_id)
    or imade.current_user_owns_listing(listing_id)
    or imade.current_user_is_staff()
  );
create policy product_listing_write on product_listing
  for all
  using (imade.current_user_owns_listing(listing_id) or imade.current_user_is_staff())
  with check (imade.current_user_owns_listing(listing_id) or imade.current_user_is_staff());

create policy factory_listing_via_listing on factory_listing
  for select
  using (
    imade.listing_is_public(listing_id)
    or imade.current_user_owns_listing(listing_id)
    or imade.current_user_is_staff()
  );
create policy factory_listing_write on factory_listing
  for all
  using (imade.current_user_owns_listing(listing_id) or imade.current_user_is_staff())
  with check (imade.current_user_owns_listing(listing_id) or imade.current_user_is_staff());

create policy property_listing_via_listing on property_listing
  for select
  using (
    imade.listing_is_public(listing_id)
    or imade.current_user_owns_listing(listing_id)
    or imade.current_user_is_staff()
  );
create policy property_listing_write on property_listing
  for all
  using (imade.current_user_owns_listing(listing_id) or imade.current_user_is_staff())
  with check (imade.current_user_owns_listing(listing_id) or imade.current_user_is_staff());

-- ----------------------------------------------------------------------
-- listing_media — same visibility as the parent listing.
-- ----------------------------------------------------------------------
create policy listing_media_via_listing on listing_media
  for select
  using (
    imade.listing_is_public(listing_id)
    or imade.current_user_owns_listing(listing_id)
    or imade.current_user_is_staff()
  );
create policy listing_media_write on listing_media
  for all
  using (imade.current_user_owns_listing(listing_id) or imade.current_user_is_staff())
  with check (imade.current_user_owns_listing(listing_id) or imade.current_user_is_staff());

-- ----------------------------------------------------------------------
-- listing_moderation_event — HQ-only writes, HQ-only reads. Sellers
-- do NOT see internal moderation reasoning; they see status changes
-- on their listing directly.
-- ----------------------------------------------------------------------
create policy moderation_staff_only on listing_moderation_event
  for all
  using (imade.current_user_is_staff())
  with check (imade.current_user_is_staff());

-- ----------------------------------------------------------------------
-- listing_save — the user owns their own saves. Staff may read for
-- aggregate analytics but may not write on a buyer's behalf.
-- ----------------------------------------------------------------------
create policy listing_save_owner on listing_save
  for all
  using (user_id = imade.current_user_id())
  with check (user_id = imade.current_user_id());

create policy listing_save_staff_read on listing_save
  for select
  using (imade.current_user_is_staff());

-- ----------------------------------------------------------------------
-- listing_like — same shape as save.
-- ----------------------------------------------------------------------
create policy listing_like_owner on listing_like
  for all
  using (user_id = imade.current_user_id())
  with check (user_id = imade.current_user_id());

create policy listing_like_staff_read on listing_like
  for select
  using (imade.current_user_is_staff());

-- ----------------------------------------------------------------------
-- buyer_listing_enquiry — the buyer who sent it, the seller who owns
-- the listing, and HQ can all see the enquiry.
--
-- Writes: the buyer creates it; the seller may update status
-- (CLOSED_BY_SELLER / SELLER_RESPONDED); HQ may set any status including
-- CLOSED_BY_HQ and ESCALATED_TO_PIPELINE.
-- ----------------------------------------------------------------------
create policy enquiry_read on buyer_listing_enquiry
  for select
  using (
    (buyer_user_id is not null and buyer_user_id = imade.current_user_id())
    or imade.current_user_owns_listing(listing_id)
    or imade.current_user_is_staff()
  );

create policy enquiry_insert on buyer_listing_enquiry
  for insert
  with check (
    buyer_user_id is null
    or buyer_user_id = imade.current_user_id()
    or imade.current_user_is_staff()
  );

create policy enquiry_update on buyer_listing_enquiry
  for update
  using (
    (buyer_user_id is not null and buyer_user_id = imade.current_user_id())
    or imade.current_user_owns_listing(listing_id)
    or imade.current_user_is_staff()
  )
  with check (
    (buyer_user_id is not null and buyer_user_id = imade.current_user_id())
    or imade.current_user_owns_listing(listing_id)
    or imade.current_user_is_staff()
  );

-- ----------------------------------------------------------------------
-- enquiry_message — the three parties on the thread can read; a user
-- may only insert messages attributed to themselves (sender_user_id
-- must equal their own id, or they must be staff writing as HQ).
-- Soft-hide (hidden_at) is restricted to the author or staff.
-- ----------------------------------------------------------------------
create policy enquiry_message_read on enquiry_message
  for select
  using (
    exists (
      select 1 from buyer_listing_enquiry e
      where e.id = enquiry_id
        and (
          (e.buyer_user_id is not null and e.buyer_user_id = imade.current_user_id())
          or imade.current_user_owns_listing(e.listing_id)
          or imade.current_user_is_staff()
        )
    )
  );

create policy enquiry_message_insert on enquiry_message
  for insert
  with check (
    exists (
      select 1 from buyer_listing_enquiry e
      where e.id = enquiry_id
        and (
          (sender = 'BUYER'  and e.buyer_user_id = imade.current_user_id())
          or (sender = 'SELLER' and imade.current_user_owns_listing(e.listing_id))
          or (sender in ('HQ','SYSTEM') and imade.current_user_is_staff())
        )
    )
    and (sender_user_id is null or sender_user_id = imade.current_user_id() or imade.current_user_is_staff())
  );

create policy enquiry_message_hide on enquiry_message
  for update
  using (
    sender_user_id = imade.current_user_id()
    or imade.current_user_is_staff()
  )
  with check (
    sender_user_id = imade.current_user_id()
    or imade.current_user_is_staff()
  );

-- ----------------------------------------------------------------------
-- enquiry_read_state — purely per-user; the user owns their own
-- last-read pointer. Nobody else needs to see it.
-- ----------------------------------------------------------------------
create policy enquiry_read_state_self on enquiry_read_state
  for all
  using (user_id = imade.current_user_id() or imade.current_user_is_staff())
  with check (user_id = imade.current_user_id() or imade.current_user_is_staff());

-- ----------------------------------------------------------------------
-- share_event — append-only telemetry. Anyone may insert (logged-out
-- share clicks are allowed and have user_id = null); only staff may
-- read the stream.
-- ----------------------------------------------------------------------
create policy share_event_insert_anyone on share_event
  for insert
  with check (
    user_id is null
    or user_id = imade.current_user_id()
  );

create policy share_event_read_staff on share_event
  for select
  using (imade.current_user_is_staff());
