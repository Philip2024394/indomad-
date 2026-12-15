# Task #15.3 — Migrations 001–007 Safety Audit

**Target project**: `yhjbhovxzjpfsdktqenb.supabase.co` (owner-designated 2026-12-14).
**Scope**: 100-product launch milestone (Cycle 2).
**Status**: AUDIT COMPLETE. OWNER APPROVAL REQUIRED BEFORE APPLY.
**Date**: 2026-12-14.
**Pairs with**: `task15-2-migration-applicability-100-products.md` (schema-mapping audit).

Migration 008 is EXCLUDED from this audit and this launch per sealed decision
2026-12-14 — it seeds demo property listings for a surface removed the same
day. It must not be applied.

## Summary verdict

| Migration | Verdict | Apply order | Depends on |
|-----------|---------|-------------|------------|
| 001_schema.sql | APPLY | 1 | (extensions pgcrypto, citext) |
| 002_rls.sql | APPLY | 2 | 001 |
| 003_triggers.sql | APPLY | 3 | 001 |
| 004_marketplace_listings.sql | APPLY | 4 | 001 |
| 005_saves_likes_enquiries.sql | APPLY | 5 | 004 |
| 006_marketplace_rls.sql | APPLY | 6 | 004, 005, 002 helpers |
| 007_storage_buckets.sql | APPLY | 7 | 002 helpers, 004 |
| 008_marketplace_seed_mock.sql | **SKIP** | — | — |

All seven required migrations are forward-only. None drop tables, truncate,
or alter existing data on first apply. Re-apply is NOT idempotent at the
table-creation level — `CREATE TABLE` will fail if the table already
exists. Idempotency only exists for `CREATE OR REPLACE FUNCTION` and the
`INSERT ... ON CONFLICT` in 007.

## Per-migration findings

### 001_schema.sql

- Creates `imade` schema + 29 Phase-1 tables (user_account, user_profile,
  user_role, user_session, mfa_factor, country_code, taxonomy_category,
  commercial_config, buyer_enquiry, enquiry_item, enquiry_attachment,
  free_research_task, free_research_source, supplier, supplier_contact,
  supplier_classification, supplier_evidence, supplier_introduction,
  introduction_consent, paid_report, report_section, report_coverage,
  fee_invoice, fee_transaction, service_recovery_credit,
  capacity_envelope, sla_config_snapshot, audit_log, system_notification).
- Enables `pgcrypto`, `citext` extensions in `public`.
- Reference tables `country_code` and `taxonomy_category` are created
  **empty**. The `listing.country_code` FK (migration 004) requires a row
  with code='ID' or the first product insert fails. Preflight in the
  import script surfaces this.
- Destructive: none on first apply.
- Rollback: `DROP SCHEMA imade CASCADE;` — destroys all data in the
  schema. No non-destructive rollback exists.

### 002_rls.sql

- Enables RLS on every Phase-1 table (29 tables).
- Creates `imade.current_user_id()`, `current_user_has_role(staff_role)`,
  `current_user_is_staff()` — SQL stable functions reading
  `request.jwt.claim.sub` with `app.user_id` fallback.
- `country_code` policy: `select using (true)` — any caller may read
  country list. Safe for a reference table.
- `taxonomy_category` policy: `select using (enabled or is_staff)` —
  non-staff only see enabled categories. The script preflight checks
  `enabled=true` for every referenced slug.
- Destructive: none. All helpers use `create or replace`.
- Rollback: `DROP POLICY ... CASCADE` + `ALTER TABLE ... DISABLE ROW
  LEVEL SECURITY` on 29 tables + `DROP FUNCTION` on the three helpers.

### 003_triggers.sql

- Research-task state-machine triggers + zero-fabrication guards for
  Phase 1 research pipeline. Independent of the marketplace path the
  100-product launch exercises.
- Destructive: none.
- Rollback: `DROP TRIGGER` + `DROP FUNCTION` on named handlers.

### 004_marketplace_listings.sql

- Creates enums: `listing_kind`, `listing_status`, `listing_authenticity`,
  `property_type`.
- Creates tables: `listing`, `product_listing`, `factory_listing`,
  `property_listing`, `listing_media`, `listing_moderation_event`.
- CHECK constraints enforced in the DB (not just the UI):
  - `mock_requires_authenticity`: `is_mock=true ⇒ authenticity='MOCK_DEMO'`.
  - `demo_only_for_mock`: `status='DEMO' ⇒ is_mock=true`.
  - `title` 3–240 chars, `short_description` 10–400 chars.
  - `country_code char(2)` with FK to `country_code(code)`.
  - `listing_media.position >= 0`, unique `(listing_id, position)`.
  - Partial unique index: only one `is_cover=true` per listing.
- Destructive: none.
- Rollback: `DROP TABLE` in reverse dependency order, then `DROP TYPE`
  for each enum.

### 005_saves_likes_enquiries.sql

- Adds buyer-facing interaction tables: `listing_save`, `listing_like`,
  `buyer_listing_enquiry`, `enquiry_message`, `enquiry_read_state`,
  `share_event`.
- Trigger `bump_enquiry_on_message` auto-updates thread status on new
  message.
- Destructive: none.
- Rollback: `DROP TRIGGER` + `DROP TABLE` in reverse dependency order.

### 006_marketplace_rls.sql

- Enables RLS on all tables from 004 + 005.
- Policies:
  - `listing_public_read`: anon may read `PUBLISHED` + `DEMO` rows only.
  - `listing_seller_write`: seller + staff may mutate own rows.
  - `listing_media`: same access envelope as parent `listing`.
  - `buyer_listing_enquiry`: visibility scoped to the three parties on
    the thread.
- Helpers `current_user_owns_listing(lid)`, `listing_is_public(lid)`.
- Public-read of `DEMO` rows means mock-catalogue rows are visible to
  anon callers once seeded. Combined with the UI's MOCK banner this
  satisfies the four-state honesty framework.
- Destructive: none.
- Rollback: `DROP POLICY ... CASCADE` + `ALTER TABLE ... DISABLE ROW
  LEVEL SECURITY`.

### 007_storage_buckets.sql (REVISED 2026-12-14 Cycle 2)

- Declares four Supabase Storage buckets:
  - `images` (product/factory/property images) — declared `public=false`
    per owner recommendation 2026-12-14.
  - `listing-documents` — private.
  - `ktp-verification` — private (strictest, KTP_REVIEWER capability).
  - `enquiry-attachments` — private.
- **Bucket privacy preservation (fixed this cycle)**: the
  `ON CONFLICT (id) DO UPDATE` clause now only updates `name`. It
  deliberately OMITS the `public` column. This means a re-apply against
  a project where the `images` bucket already exists **cannot change its
  public flag in either direction** — the live dashboard setting wins.
  This resolves the owner's specific concern about Route A rename not
  flipping the private live bucket to public.
- Storage object policies:
  - `images_public_read`: anon may SELECT via the authenticated path
    when the bucket is private, Supabase blocks `/storage/v1/object/public/`
    at the gateway regardless of policy. Signed URLs are the intended
    customer-render path.
  - `images_seller_write`/`update`/`delete`: writes gated by
    `current_user_is_staff()` OR `current_user_owns_listing(listing_id)`
    (listing_id derived from first path segment).
  - `ktp-verification`: strictest. Only the owning user may INSERT their
    own KTP. SELECT/UPDATE/DELETE require `current_user_is_staff()`. No
    public read; no self-read (the owning user cannot read their KTP
    back out).
  - `enquiry-attachments`: readable by buyer + seller + staff on the
    thread.
- Function `current_user_can_access_enquiry(eid)` created for the
  attachments bucket policies.
- Destructive: none — bucket insert is idempotent, policies are
  additive.
- Rollback: `DROP POLICY` on each storage.objects policy + `DELETE FROM
  storage.buckets` for the four buckets (will fail if any object has
  been uploaded; manual cleanup required first).

## Open gaps BEFORE first apply

These items are preconditions for any product insert on
`yhjbhovxzjpfsdktqenb`:

1. **Expose `imade` schema**. Current `PGRST106` confirms it's not in the
   Supabase project's exposed-schema list. Owner must add `imade` via
   Settings → API → Exposed Schemas (dashboard-only — no migration).
2. **Seed `imade.country_code`** with the Indonesia row:
   ```sql
   insert into imade.country_code (code, name) values ('ID', 'Indonesia');
   ```
   The script's preflight fails loudly if this is missing.
3. **Seed `imade.taxonomy_category`** with every referenced slug (enabled).
   For the existing-9 dry-run catalogue that is three slugs:
   `furniture-and-interior`, `workshop-and-tools`, `fashion-and-leather`.
   For the full 100-product launch this must cover every category slug
   in the catalogue — the preflight enumerates and reports the gap.
   Template:
   ```sql
   insert into imade.taxonomy_category (slug, display_name, enabled)
   values ('workshop-and-tools', 'Workshop & tools', true);
   ```
4. **Verify `images` bucket privacy** via dashboard (Owner Action #24).
   Migration 007 cannot determine or affect the live flag — it only
   declares the intent for first-time creation on a fresh project.
5. **Service-role key custody** — key is held by owner, not in repo.
   Decide placement before `--apply`.

## Rollback procedure (combined)

PostgreSQL migrations are not natively reversible. For 001–007 the
rollback is destructive:

```sql
-- Marketplace surface (reverse of 004–007)
drop policy if exists ... on storage.objects;  -- all 007 policies
delete from storage.buckets where id in ('images','listing-documents','ktp-verification','enquiry-attachments');

drop table if exists imade.share_event, imade.enquiry_read_state, imade.enquiry_message,
                     imade.buyer_listing_enquiry, imade.listing_like, imade.listing_save cascade;

drop table if exists imade.listing_moderation_event, imade.listing_media,
                     imade.property_listing, imade.factory_listing, imade.product_listing,
                     imade.listing cascade;

drop type if exists imade.property_type, imade.listing_authenticity,
                    imade.listing_status, imade.listing_kind;

-- Phase 1 (reverse of 001–003)
drop schema if exists imade cascade;  -- nukes everything including user data
```

Rollback deletes all data in the `imade` schema. Only run on an empty
project or after a verified backup.

## Owner go/no-go checklist for FIRST APPLY

- [ ] Owner has verified `images` bucket privacy via Supabase dashboard.
- [ ] Owner has added `imade` to exposed-schemas list in dashboard.
- [ ] Owner has seeded `country_code ('ID','Indonesia')`.
- [ ] Owner has seeded `taxonomy_category` rows for every catalogue slug
      (and `enabled=true`).
- [ ] Owner authorises application of migrations 001–007 in order.
- [ ] Owner confirms migration 008 is skipped.
- [ ] Owner provides service-role key via `SUPABASE_URL` +
      `SUPABASE_SERVICE_ROLE_KEY` env to the script host.
- [ ] Dry-run against the chosen catalogue shows the expected
      publishable count.
- [ ] Owner issues explicit "apply" instruction — Claude does not apply
      without it.
