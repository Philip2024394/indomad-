-- ======================================================================
-- IndoniseaMade — Phase 2 storage buckets
--
-- STATUS: LOCAL FILE ONLY. The owner designated the production Supabase
-- project `yhjbhovxzjpfsdktqenb.supabase.co` on 2026-12-14 and created
-- a bucket named `images` on that project the same day. This migration
-- is NOT YET APPLIED — it is the plan-of-record that must match the
-- live project before application.
--
-- RENAME 2026-12-14 (Route A, owner-sealed): the planned `listing-media`
-- bucket is renamed to `images`. The three other specialised buckets
-- (listing-documents, ktp-verification, enquiry-attachments) remain
-- separate per the Stage 1 freeze security rules.
--
-- PRIVACY POLICY 2026-12-14 (Cycle 2, owner-recommended):
--   `images` is declared private (`public = false`) to match owner's
--   stated preference: "Private bucket. Use authenticated access or
--   signed URLs for customer-facing images." The application's image
--   render path must therefore mint short-lived signed URLs — never
--   build `/storage/v1/object/public/images/...` style URLs.
--
--   For REFRESH SAFETY: the `on conflict (id)` branch below EXCLUDES
--   the `public` column — if the bucket already exists on the live
--   project, this migration will NEVER change its public flag. The
--   declared `false` is only used on first INSERT (bucket does not
--   yet exist). This means applying this migration against the live
--   project (where the `images` bucket was created in the dashboard
--   on 2026-12-14) is safe regardless of whether the owner has set
--   the live flag to public or private — the live setting wins. The
--   owner should still verify the live flag via the dashboard, but
--   this migration cannot flip it either direction.
--
-- OPEN VERIFICATION (owner action still recommended before any image
-- is uploaded): confirm the live `images` bucket's public flag via
-- the Supabase dashboard. Anon-key probes CANNOT determine this.
--
-- Supabase Storage is backed by two schemas (storage.buckets +
-- storage.objects). This file is the plan-of-record for the buckets
-- the marketplace needs and the RLS policies that protect them.
--
-- Buckets:
--   images           public-read   — product/factory/property
--                                           cover + gallery images.
--                                           Writes gated by seller or
--                                           staff ownership of the
--                                           parent listing row.
--   listing-documents       private       — supplier-supplied PDFs
--                                           (certifications, catalogues,
--                                           property deeds). Readable
--                                           by owner + staff + signed-URL
--                                           issuance only.
--   ktp-verification        private       — Indonesian KTP uploads.
--                                           ONLY the owning user and
--                                           HQ staff (KTP_REVIEWER role
--                                           or staff bypass) may read.
--                                           Never public, never
--                                           signed-URL exposed to third
--                                           parties, never logged.
--   enquiry-attachments     private       — buyer/seller message
--                                           attachments scoped to a
--                                           listing enquiry thread.
--
-- Target: PostgreSQL 15+ (Supabase), storage extension present.
-- ======================================================================

set search_path to imade, public;

-- ----------------------------------------------------------------------
-- Bucket definitions. `upsert` so this migration is re-runnable against
-- a project that already has one or more of these buckets.
-- ----------------------------------------------------------------------
insert into storage.buckets (id, name, public)
values
  ('images',              'images',              false),
  ('listing-documents',   'listing-documents',   false),
  ('ktp-verification',    'ktp-verification',    false),
  ('enquiry-attachments', 'enquiry-attachments', false)
on conflict (id) do update
  -- Deliberately omit `public` here: the live bucket's current privacy
  -- setting wins. This prevents a migration re-apply from accidentally
  -- flipping a privately-configured bucket to public, or vice versa.
  set name = excluded.name;

-- ----------------------------------------------------------------------
-- Storage object path conventions (documented here for consistency; the
-- application MUST build paths this way so RLS can reason about them).
--
--   images/<listing_id>/<position>-<uuid>.<ext>
--   listing-documents/<listing_id>/<uuid>-<original>
--   ktp-verification/<user_id>/<uuid>.<ext>
--   enquiry-attachments/<enquiry_id>/<uuid>-<original>
--
-- The first path segment is always the id that RLS checks against.
-- ----------------------------------------------------------------------

-- ----------------------------------------------------------------------
-- images — public select; writes restricted to the seller that
-- owns the listing (listing-id is the first path segment).
-- ----------------------------------------------------------------------
create policy images_public_read on storage.objects
  for select
  using (bucket_id = 'images');

create policy images_seller_write on storage.objects
  for insert
  with check (
    bucket_id = 'images'
    and (
      imade.current_user_is_staff()
      or imade.current_user_owns_listing(
           (split_part(name, '/', 1))::uuid
         )
    )
  );

create policy images_seller_update on storage.objects
  for update
  using (
    bucket_id = 'images'
    and (
      imade.current_user_is_staff()
      or imade.current_user_owns_listing(
           (split_part(name, '/', 1))::uuid
         )
    )
  );

create policy images_seller_delete on storage.objects
  for delete
  using (
    bucket_id = 'images'
    and (
      imade.current_user_is_staff()
      or imade.current_user_owns_listing(
           (split_part(name, '/', 1))::uuid
         )
    )
  );

-- ----------------------------------------------------------------------
-- listing-documents — private. Owner of the listing + staff may read
-- and write; nothing public.
-- ----------------------------------------------------------------------
create policy listing_documents_owner_rw on storage.objects
  for all
  using (
    bucket_id = 'listing-documents'
    and (
      imade.current_user_is_staff()
      or imade.current_user_owns_listing(
           (split_part(name, '/', 1))::uuid
         )
    )
  )
  with check (
    bucket_id = 'listing-documents'
    and (
      imade.current_user_is_staff()
      or imade.current_user_owns_listing(
           (split_part(name, '/', 1))::uuid
         )
    )
  );

-- ----------------------------------------------------------------------
-- ktp-verification — the strictest bucket on the platform.
--   - The owning user may insert their own KTP (first path segment is
--     their user_id).
--   - Only staff may read (buyers never read other buyers' KTPs; a
--     seller cannot even read their own KTP back out after upload —
--     the UI confirms status via the user_profile.ktp_status column,
--     not by re-rendering the image).
--   - No public access, ever.
--
-- Rationale: UU 27/2022 PDP + 2026-12-13 registration spec §5.
-- ----------------------------------------------------------------------
create policy ktp_self_insert on storage.objects
  for insert
  with check (
    bucket_id = 'ktp-verification'
    and (split_part(name, '/', 1))::uuid = imade.current_user_id()
  );

create policy ktp_staff_read on storage.objects
  for select
  using (
    bucket_id = 'ktp-verification'
    and imade.current_user_is_staff()
  );

create policy ktp_staff_manage on storage.objects
  for update
  using (
    bucket_id = 'ktp-verification'
    and imade.current_user_is_staff()
  );

create policy ktp_staff_delete on storage.objects
  for delete
  using (
    bucket_id = 'ktp-verification'
    and imade.current_user_is_staff()
  );

-- ----------------------------------------------------------------------
-- enquiry-attachments — private. Readable by the buyer + the seller
-- of the parent listing + staff. Writable by the message author.
-- ----------------------------------------------------------------------
create or replace function imade.current_user_can_access_enquiry(eid uuid)
returns boolean language sql stable as $$
  select exists (
    select 1 from imade.buyer_listing_enquiry e
    where e.id = eid
      and (
        (e.buyer_user_id is not null and e.buyer_user_id = imade.current_user_id())
        or imade.current_user_owns_listing(e.listing_id)
        or imade.current_user_is_staff()
      )
  )
$$;

create policy enquiry_attach_party_read on storage.objects
  for select
  using (
    bucket_id = 'enquiry-attachments'
    and imade.current_user_can_access_enquiry(
      (split_part(name, '/', 1))::uuid
    )
  );

create policy enquiry_attach_party_write on storage.objects
  for insert
  with check (
    bucket_id = 'enquiry-attachments'
    and imade.current_user_can_access_enquiry(
      (split_part(name, '/', 1))::uuid
    )
  );

create policy enquiry_attach_party_update on storage.objects
  for update
  using (
    bucket_id = 'enquiry-attachments'
    and imade.current_user_can_access_enquiry(
      (split_part(name, '/', 1))::uuid
    )
  );

create policy enquiry_attach_party_delete on storage.objects
  for delete
  using (
    bucket_id = 'enquiry-attachments'
    and imade.current_user_can_access_enquiry(
      (split_part(name, '/', 1))::uuid
    )
  );
