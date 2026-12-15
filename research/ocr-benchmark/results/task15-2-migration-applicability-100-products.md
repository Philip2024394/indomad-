# Task #15.2 — Migration applicability + schema mapping for 100-product upload

**Generated**: 2026-12-14 (background Explore agent, audit of migrations 001–008 + mock-catalogue.ts shape)
**Status**: Research report. No source files modified by this task.
**Supersedes**: nothing. Adds to Task #15.1 Stage 1 freeze.
**Purpose**: answer the owner's directive to upload 100 real Indonesian products to the live IndoniseaMade Supabase project (`yhjbhovxzjpfsdktqenb`). This document maps what has to land in DB terms and what owner decisions are still open.

---

## MIGRATIONS REQUIRED

| Migration | Status | Rationale |
|-----------|--------|-----------|
| `001_schema.sql` | **STRICTLY REQUIRED** | Core Phase 1 tables (user_account, supplier, research pipeline, audit, taxonomy). Foundation for everything else. |
| `002_rls.sql` | **STRICTLY REQUIRED** | RLS helpers + policies on 001 tables. Without it, all users see all data. |
| `003_triggers.sql` | **STRICTLY REQUIRED** | `touch_updated_at()` + zero-fabrication guards referenced by schema. |
| `004_marketplace_listings.sql` | **STRICTLY REQUIRED** | Defines `listing`, `product_listing`, `listing_media`, enums. Primary tables for the 100 products. |
| `005_saves_likes_enquiries.sql` | **STRICTLY REQUIRED** | Buyer interaction tables. Enquiry flow depends on these. |
| `006_marketplace_rls.sql` | **STRICTLY REQUIRED** | RLS policies for 004 + 005. Prevents anon write / cross-seller leakage. |
| `007_storage_buckets.sql` | **STRICTLY REQUIRED FOR IMAGE UPLOAD** | Defines the `images` bucket (public-read, renamed from `listing-media` 2026-12-14). Required for storing product photos. Owner must verify live bucket's `public` flag before applying. |
| `008_marketplace_seed_mock.sql` | **MUST NOT APPLY** (for 100-product launch) | Inserts 7 demo rows (3 factories + 3 property rows for a surface that was removed 2026-12-14 + 1 mock product) under deterministic UUIDs + a sentinel user. Real-product launch should keep this out until (and if) a demo carousel is explicitly wanted. |

**Ordering constraint**: apply strictly in order `001` → `007`. Skip `008`.

---

## SCHEMA-TO-CATALOGUE FIELD MAP

Mapping of mock-catalogue `ImMockProduct` to database columns:

| mock-catalogue field | DB column(s) | Table | Notes / mismatch |
|---|---|---|---|
| `id` (slug) | `slug` | `listing` | URL slug. Not the primary key. |
| `db_id` (uuid) | `id` | `listing` | Primary key. |
| `name` | `title` | `listing` | varchar, 3–240. |
| `short_description` | `short_description` | `listing` | varchar, 10–400. |
| `long_description` | `long_description` | `listing` | text, nullable. |
| `supplier.city` | `city` | `listing` | nullable. |
| `supplier.region` | `region` | `listing` | nullable. |
| `supplier.country` | `country_code` | `listing` | **MISMATCH**: mock stores `'Indonesia'`; DB wants ISO-2 code `'ID'`. Transform at insert. |
| `category_slug` | `taxonomy_id` | `listing` | **MISMATCH**: DB uses uuid FK to `taxonomy_category`. Slug→id lookup required at insert, and `taxonomy_category` must be seeded first. |
| `price_by_locale[*].minor` | `price_minor` | `product_listing` | bigint, minor units. |
| `price_by_locale[*].currency` | `price_currency` | `product_listing` | char(3). |
| `price_basis` | `price_basis` | `product_listing` | enum. DB default `indicative_reference`; set explicitly. |
| `price_note` | `price_note` | `product_listing` | nullable text. |
| `stock.basis` | `stock_count_basis` | `product_listing` | **MISMATCH**: mock uses `'awaiting_supplier_confirmation'` which is NOT in DB enum. Three DB variants: `seller_declared` / `independently_verified` / `not_declared`. |
| `stock.count` | `stock_count` | `product_listing` | nullable int. |
| `stock.as_of` | — | — | **MISMATCH**: no DB column. |
| `is_mock` | `is_mock` | `listing` | bool. Real products must be `false`. |
| authenticity derived | `authenticity` | `listing` | enum. Real products use `UNVERIFIED` or `GENUINE`. `MOCK_DEMO` only when `is_mock=true` (CHECK constraint). |
| status derived | `status` | `listing` | `PUBLISHED` for live, `DRAFT` for pending gate. `DEMO` only for `is_mock=true` (CHECK constraint). |
| `image_urls[]` | `storage_key` (one row per image) | `listing_media` | Multiple rows joined by `listing_id`. `is_cover=true` on position 0. **Note**: column is `storage_key` + `mime_type` + `is_cover` + `width` + `height` + `alt_text`, NOT `url`+`kind`. |
| `video` | — | — | **MISMATCH**: no DB columns. |
| `tags` | — | — | **MISMATCH**: no DB column. |
| `supplier.{id,slug,display_name,verified}` | — | — | **MISMATCH**: only `seller_user_id` exists on `listing`. Supplier profile not modelled on the listing side. |
| `condition` | — | — | **MISMATCH**: no DB column. |
| `sku` | — | — | **MISMATCH**: no DB column. |
| `seller_number` | — | — | **MISMATCH**: no DB column. |
| `spec[]` | — | — | **MISMATCH**: specs chart data has no DB column. |
| `profile_image_url` | — | — | **MISMATCH**: no DB column. |
| `catalogue_pdf` | — | — | **MISMATCH**: no DB column. |
| `variants` (ImVariantGroup) | — | — | **MISMATCH**: no DB column. |
| `faqs` | — | — | **MISMATCH**: no DB column. |
| `is_research_sample` | — | — | **MISMATCH**: no DB column. |
| `supplier_url` | — | — | **MISMATCH**: no DB column (lives privately in HQ research). |

---

## GAPS AND MISMATCHES

Fields in mock-catalogue with no home in the DB — each needs a decision (JSONB vs new column) in a future migration 010+:

1. `video` — recommend JSONB on `listing` or new `listing_media` rows with `mime_type='video/*'`.
2. `tags` — recommend `listing.tags jsonb not null default '[]'::jsonb` (enables FTS later).
3. `condition` — recommend JSONB attrs on `product_listing`, or new `condition varchar check (condition in ('new','used'))`.
4. `stock.as_of` — recommend `product_listing.stock_count_updated_at timestamptz`.
5. `stock.basis='awaiting_supplier_confirmation'` — recommend either extending the enum, OR treating null `stock_count` + default basis as "awaiting".
6. `sku` — recommend `product_listing.sku varchar` or JSONB.
7. `seller_number` — recommend deriving at query time (`row_number()`) or storing on `product_listing`.
8. supplier profile — recommend reusing `user_account` via `listing.seller_user_id`. For admin-seeded bulk upload, either link to a new staff user or to a sentinel user (see "Supplier identity" open question).
9. `spec[]` — recommend `product_listing.spec jsonb not null default '[]'::jsonb`.
10. `profile_image_url` — recommend separate `seller_profile_media` table OR extend `listing_media` with a `media_type` discriminator.
11. `catalogue_pdf` — recommend `listing_media` row with `mime_type='application/pdf'`.
12. `variants` — recommend `product_listing.variants jsonb` for MVP; normalise later.
13. `faqs` — recommend `listing.faqs jsonb` for MVP.
14. `is_research_sample` — recommend `listing.is_research_sample bool default false`.
15. `supplier_url` — recommend `product_listing.supplier_url_private text` + explicit "never emitted to customer surface" rule.

**None of these are required for the 100-product upload to physically succeed**, but omitting them means the DB rows are thinner than the mock catalogue. The app currently renders richer product pages than the DB can round-trip. Pattern recommendation: add a single `product_listing.extra jsonb not null default '{}'::jsonb` column in a migration 010 to carry everything not yet formally modelled, so the first 100 live rows do not lose data.

---

## CATEGORY SLUG HANDLING

- Mock-catalogue stores `category_slug: 'furniture-and-interior'` (string from `categories.ts` registry).
- DB `imade.taxonomy_category` has `id uuid`, `slug text unique`, `display_name`, `enabled`, `version_pin`.
- Migrations 004–006 do NOT seed `taxonomy_category` rows.
- `/find-products` currently reads from `mock-catalogue.ts`; DB-backed reads would hit `listings.ts:50-57` which selects from `imade.listing` with no join to taxonomy.

### Required before any product insert

Either:
- **Option A** — a one-time seed migration (call it `009_taxonomy_seed.sql`) that inserts rows from `IM_CATEGORY_REGISTRY` into `taxonomy_category`. Needs a TypeScript-to-SQL generator OR a hand-written seed.
- **Option B** — manual seeding of only the slugs the 100 products actually use.

### At insert time

`listing.taxonomy_id = (SELECT id FROM imade.taxonomy_category WHERE slug = :slug)` — the upload script must do this lookup.

### At read time

Current `listings.ts` does not return a `category_slug`. Either:
- Add a denormalised `listing.category_slug text` column (fast reads, needs sync-on-update trigger).
- Or join to `taxonomy_category` in the server-side query and project the slug.

**Recommendation**: denormalised `category_slug text` column on `listing` for speed, with a BEFORE INSERT/UPDATE trigger that resolves from `taxonomy_id`.

---

## IMAGE STORAGE

- Current local path: `apps/web/public/product-images/<slug>/*.jpg` served by Next.js.
- Migration 007 bucket: `images` (public-read, renamed from `listing-media`).
- Path convention (from 007 comments): `images/<listing_id>/<position>-<uuid>.<ext>`.
- Public URL shape: `https://yhjbhovxzjpfsdktqenb.supabase.co/storage/v1/object/public/images/<listing_id>/<position>-<uuid>.<ext>`.

### `listing_media` row shape

`storage_key` holds the path inside the bucket. `mime_type`, `is_cover`, `width`, `height`, `alt_text` round out. URL is derived at read time from the Supabase project URL + bucket + `storage_key`.

### Public vs private trade-off

- **Public** (currently declared in 007): any user reads images directly; CDN cache-friendly; no signed-URL round-trip per page load; standard for a public marketplace.
- **Private**: writes via staff only, reads via signed URL from the server. Adds complexity + per-request overhead. Gives finer control over what's enumerable from the bucket.

**Owner must confirm** the live bucket's `public` flag matches `007_storage_buckets.sql`'s declared value before applying. Applying `public=true` to a currently-private live bucket is a destructive privacy change.

---

## RLS BLOCKERS FOR BULK UPLOAD

Walk-through of what happens when the import script tries to INSERT.

### `listing` table (006):

```sql
create policy listing_seller_write on listing
  for all
  using (seller_user_id = imade.current_user_id() or imade.current_user_is_staff())
  with check (seller_user_id = imade.current_user_id() or imade.current_user_is_staff());
```

Uploading identity must satisfy `imade.current_user_is_staff() = true`.

### `product_listing` + `listing_media` (006):

Same pattern — `current_user_owns_listing(listing_id)` OR `current_user_is_staff()`.

### `images` bucket (007):

```sql
create policy images_seller_write on storage.objects
  for insert with check (
    bucket_id = 'images' and (
      imade.current_user_is_staff()
      or imade.current_user_owns_listing((split_part(name,'/',1))::uuid)
    )
  );
```

Same staff-or-owner pattern.

### Two execution options

1. **Service-role key** — bypasses RLS entirely. Fastest to run, but the key must never be committed, never ship to the browser, and the upload script must verify the target project before applying.
2. **Verified staff JWT** — safer audit trail. Requires creating a staff user first (`INSERT INTO user_account (email, is_staff=true, is_active=true)` + role assignment) and signing a JWT with Supabase Auth.

Owner decision #2 below.

---

## MIGRATION 008 — KEEP OR DROP

008 inserts 7 demo rows under `is_mock=true, authenticity='MOCK_DEMO', status='DEMO'` with a sentinel seller user. It is idempotent (`ON CONFLICT DO NOTHING`).

**Recommendation**: SKIP for the 100-product launch. The real products carry `is_mock=false`. Mixing in demo rows clutters the feed unless explicitly wanted. If the owner wants a demo carousel later, apply 008 as a post-launch hotfix.

---

## RECOMMENDED APPLICATION ORDER

1. **Pre-migration**:
   - Owner confirms live `images` bucket `public` flag matches 007's declared value.
   - Owner decides supplier-identity model (sentinel user vs real staff user).
   - Owner decides category-seed strategy (full registry vs subset).
   - Owner approves JSONB `extra` column (migration 010) OR accepts thinner rows.
   - Service-role key (if that path chosen) placed in an untracked env file; never printed.

2. **Migrations in order**: `001` → `002` → `003` → `004` → `005` → `006` → `007`. Skip `008`.

3. **Post-migration verification**:
   - `select tablename, rowsecurity from pg_tables where schemaname = 'imade'` — every table `rowsecurity=true`.
   - `select count(*) from imade.taxonomy_category` — ≥ the number of distinct slugs the 100 products use.
   - Anon REST probe on `imade.listing` returns empty array (not an error) — schema is exposed and RLS is working.

4. **Bulk upload**:
   - Script authored at `apps/web/scripts/import-catalogue.ts` (background agent in progress).
   - Default dry-run. `--apply` requires `SUPABASE_SERVICE_ROLE_KEY` (or staff JWT).
   - Project-URL guard refuses if env points at the wrong project.

5. **Customer-facing verification**:
   - `/find-products` renders 100 products from DB (not from mock-catalogue fallthrough).
   - Product detail pages load, images retrieve, category filter works.
   - HQ edit round-trip succeeds for a sample row.

---

## OPEN QUESTIONS FOR OWNER

1. **Category seed strategy**: full registry (new migration 009) or subset of slugs the 100 products use?
2. **Supplier identity**: link each of the 100 products to a real `user_account` (one per supplier), or use the mock-seed sentinel `00000000-0000-0000-0000-000000000001`, or create one staff "platform curator" user and use that?
3. **Migration 008 demo seed**: skip (recommended), apply alongside, or apply later as a separate hotfix?
4. **Stock basis mismatch**: extend DB enum to include `awaiting_supplier_confirmation`, or treat null `stock_count` + default basis as "awaiting"?
5. **JSONB `extra` column**: approve a single migration 010 adding `product_listing.extra jsonb default '{}'` to carry variants/faqs/spec/tags/video/etc, or defer and ship thinner rows?
6. **Upload identity**: service-role key (faster, needs custody decision) or staff JWT (slower, cleaner audit)?
7. **Image dimension validation**: enforce ≥ 1200×1200 at upload time, or treat as a pre-upload QA step?
8. **Rollback plan**: accept re-initialise-if-broken (acceptable because no customer data yet), or add a rollback script (`009_rollback_*.sql`)?

---

**End of Task #15.2 report.** Author: background Explore agent, consolidated 2026-12-14.
