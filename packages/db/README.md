# @indoniseamade/db

Plan-of-record SQL for the IndoniseaMade Supabase project.

**STATUS — LOCAL FILES ONLY.** These migrations are not applied to any
Supabase database. They are the authoritative description of the schema
we intend to land once a verified IndoniseaMade Supabase project
reference has been confirmed by the owner. Until that confirmation, the
application code reads from local TypeScript catalogues and `localStorage`
demo stores, not from Supabase.

## Migration files

| File | Scope |
| ---- | ----- |
| `001_schema.sql` | Research + HQ pipeline tables. 29 tables: `user_account`, `buyer_enquiry`, `free_research_task`, `supplier`, `supplier_classification`, `fee_invoice`, `audit_log`, etc. |
| `002_rls.sql` | RLS helpers + policies for the Phase 1 tables. Pattern: `imade.current_user_id()` resolves from JWT `sub` claim with an `app.user_id` fallback for non-Supabase local use. |
| `003_triggers.sql` | Zero-fabrication + state-machine triggers for research tasks. |
| `004_marketplace_listings.sql` | Phase 2 marketplace base. Enums: `listing_kind`, `listing_status`, `listing_authenticity`, `property_type`. Tables: `listing`, `product_listing`, `factory_listing`, `property_listing`, `listing_media`, `listing_moderation_event`. Four-state listing honesty framework enforced via CHECK constraints (`mock_requires_authenticity`, `demo_only_for_mock`). |
| `005_saves_likes_enquiries.sql` | Phase 2 buyer-facing interactions. Tables: `listing_save`, `listing_like`, `buyer_listing_enquiry`, `enquiry_message`, `enquiry_read_state`, `share_event`. Thread status auto-updates on new message via `bump_enquiry_on_message` trigger. |
| `006_marketplace_rls.sql` | RLS over everything added in 004 + 005. Public reads for `PUBLISHED`/`DEMO` listings; seller sees own drafts; staff bypass. Enquiry visibility scoped to the three parties on the thread. |
| `007_storage_buckets.sql` | Supabase Storage buckets + policies. `images` public-read (renamed from `listing-media` on 2026-12-14 per owner-sealed Route A); `listing-documents`, `ktp-verification`, `enquiry-attachments` private. KTP bucket is the strictest on the platform (no self-read; only staff read for verification). |
| `008_marketplace_seed_mock.sql` | Demonstration seed rows that mirror `apps/web/src/lib/im-{factory,property}/mock-catalogue.ts`. Every seeded listing carries `is_mock = true`, `authenticity = 'MOCK_DEMO'`, `status = 'DEMO'` — the CHECK constraints make any other combination impossible. |

## How to apply (when the project is confirmed)

When the owner confirms the Supabase project reference, the sequence
is:

1. Create the `imade` schema and enable required extensions:
   ```sql
   create schema if not exists imade;
   create extension if not exists pgcrypto with schema public;
   create extension if not exists citext with schema public;
   ```
2. Apply migrations in order `001` → `008` via `psql` or the Supabase
   CLI (`supabase db push` against a linked project). Each file sets
   `search_path to imade, public;` at the top.
3. Verify RLS is enabled on every table with:
   ```sql
   select tablename, rowsecurity
     from pg_tables
    where schemaname = 'imade'
      and rowsecurity = false;
   ```
   The query should return zero rows.

## What is NOT in these files

- **No application secrets.** `NEXT_PUBLIC_SUPABASE_URL` + `ANON_KEY`
  live in `apps/web/.env.local`.
- **No service-role key.** Server-only mutations use `SUPABASE_SERVICE_ROLE_KEY`
  from env; never commit it.
- **No KTP data.** The `ktp-verification` bucket only exists; no files
  are seeded, and the application never reads a KTP back out to the
  uploading user.
- **No authenticated users.** The demo-seed sentinel
  `00000000-0000-0000-0000-000000000001` is a non-staff placeholder so
  the FK constraints on `listing.seller_user_id` are satisfiable.

## Four-state listing honesty framework

Enforced at the database level, not just the UI:

| State | Allowed combination |
| ----- | ------------------- |
| GENUINE | `is_mock = false` AND `authenticity = 'GENUINE'` |
| MOCK_DEMO | `is_mock = true` AND `authenticity = 'MOCK_DEMO'` (the `mock_requires_authenticity` constraint makes the reverse impossible) |
| UNVERIFIED | `is_mock = false` AND `authenticity = 'UNVERIFIED'` (default) |
| DISPUTED | `is_mock = false` AND `authenticity = 'DISPUTED'` (HQ-set) |

The `status = 'DEMO'` lifecycle value is reserved for `is_mock = true`
by the `demo_only_for_mock` constraint — a GENUINE listing can never
publish with a DEMO banner.

## Related docs

- Memory file: `project_indoniseamade_registration_spec_2026_12_13.md`
- Memory file: `feedback_mock_values_not_verified_facts_2026_12_12.md`
- Memory file: `feedback_indoniseamade_admin_verified_supplier_doctrine_2026_12_12.md`
