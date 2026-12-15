# Task #15.1 — Corrected Production Architecture

**Generated**: 2026-12-14
**Status**: **Stage 1 architecture freeze.** Three corrections from the
owner's second-pass review are incorporated below. No further
architecture expansion is authorised until a real defect is found in
implementation.
**Supersedes**: parts of `task15-production-requirements.md` where the
six owner corrections apply. Everything else in Task #15 stands as
original evidence.
**Mode**: Investigation and documentation only. No source files
modified. No DB, migration, Supabase, storage, auth, deployment,
install, paid-API, commit or push action taken.
**Source of corrections**:
- First pass — owner's review of Task #15 dated 2026-12-14 (six
  corrections A–F plus cost caveats and migration-verification rule).
- Second pass — owner's review of Task #15.1 dated 2026-12-14
  (three structural corrections finalised below).

### Stage 1 freeze — second-pass corrections landed in this file

1. **Audit trigger design corrected** — §12.2 replaces the
   never-workable `AFTER INSERT` pattern with Pattern A
   (DB-controlled `SECURITY DEFINER` mutation functions, with the
   application role's direct DML revoked) and Pattern B (deferred
   constraint trigger firing at COMMIT) as a secondary safeguard.
   Rollback-proof tests specified.
2. **Image version consistency integrated** — §4.1 adds a CHECK +
   BEFORE UPDATE trigger that makes `is_current=true` legal **only
   when** `state='live' AND approved=true`. §12.1 customer-visibility
   rule tightened to require all three flags. Concurrent-replacement
   and restoration test cases specified.
3. **OCR input security tightened** — §6 rule 5 removes the browser-
   supplied image URL; the analyzer accepts only `image_version_id`
   and resolves bytes server-side after bucket + state + product-id
   verification. §12.3 KTP verification #5 updated to match. Closes
   the SSRF class.

**Owner decision resolved 2026-12-14**: the designated IndoniseaMade
production Supabase project is `https://yhjbhovxzjpfsdktqenb.supabase.co`
(confirmed by owner in direct response to §11 item 3). This is the
target for migrations 001–008 (after the §8 verification procedure),
storage bucket creation, and HQ auth binding. Applying migrations and
creating buckets still require separate owner approval per the
Stage-3 gate.

---

## 0. Scope of this revision

Task #15 established the evidence base: what is built, what is wired,
what is verified against source. Task #15.1 revises **Section 5
(Proposed Architecture)**, **Section 6 (Costs)**, **Section 7
(Security Risks)**, and **Section 8 (Implementation Sequence)** in
light of the six owner corrections. Sections 1–4, 10 and 11 of Task #15
remain accurate and are referenced rather than repeated.

The approved HQ role model — **owner / admin / editor / read_only** —
is retained unchanged as the starting proposal.

---

## 1. Correction A — The feature must produce a translated image file

### What Task #15 said (and why it was wrong)

Task #15 §5.3 described the feature as: *"The image file itself is not
modified. Final EN text is metadata."* It proposed showing the EN
translation as an overlay or caption **beside** the original image.

This is not the feature we discussed. The owner has clarified: the
administrator must be able to produce a genuine English version of
the actual image — Indonesian wording removed or replaced, English
wording positioned correctly, and the result saved as a new image file.

### Corrected workflow

The pipeline now produces **six persisted artefacts per translated
image**, not four:

| # | Artefact | Who writes it | Mutability |
|---|---|---|---|
| 1 | **Original image** | Importer / seller upload | **Immutable.** Never overwritten, never deleted. |
| 2 | **OCR text extraction** (per-box) | OCR provider | Editable by admin before approval. |
| 3 | **English draft translation** (per-box) | Translation provider | Editable by admin before approval. |
| 4 | **Translated image file** (new raster) | Editor save pipeline | New row per save. Prior versions retained. |
| 5 | **Approval decision** | Admin via HQ UI | Append-only (approved / rejected / withdrawn). |
| 6 | **Full history record** | Audit subsystem | Append-only. Includes all five above. |

The translation image is **not** produced by burning text into the
original. The pipeline is:

1. Load the original image into the editor canvas.
2. For each approved OCR box with an approved EN translation:
   - Mask (paint over) the Indonesian text region with a sampled
     local background colour, OR let the admin supply a manual mask.
   - Render the approved EN string into the masked area with font /
     size / colour chosen by the admin (bounded by a template to keep
     the output legible).
3. Admin previews pane C (annotated + reconstructed) alongside pane
   A (original).
4. On "Save translated image", the editor renders the canvas to a
   new file at a new storage path and writes a new `hq_image_version`
   row referencing both the original file and the translated file.
5. The admin can switch `is_current` for a slot between the original
   and any approved translated version without losing any file.
6. Caption / overlay rendering beside an untranslated image remains
   available as a **secondary** display option for products the admin
   has not yet translated — never as a substitute for the translated
   image.

### Honesty constraints on the translated image

- The translated image is a **derivative of the original**, not a
  substitute for it. The original is always retrievable.
- Brand badges / packaging marks remain **flagged, never
  auto-removed**. Masking a brand is only ever an explicit admin
  action, recorded in audit with the admin's identity.
- If the OCR confidence on a box is zero, the admin cannot approve
  that box (Stage 4 contract) — therefore that box will not be
  masked / overwritten in the translated image.
- The translated image inherits the "best-effort only" disclaimer:
  the admin's manual review is the authority, not the OCR+translation
  draft.

---

## 2. Correction B — Processing deployment architecture is not demonstrated

### What Task #15 said (and why it needs correcting)

Task #15 §5.3 proposed "Tesseract.js (Node runtime) + argos-translate
(Python sidecar) inside a Vercel serverless function" with an
estimated throughput of ~1 image/sec.

Problems:
- **Python sidecars are not a native Vercel Node-runtime capability.**
  Vercel does support Python functions (separate runtime), but running
  a Node function **and** a Python process together inside the same
  invocation is not a demonstrated pattern.
- **The ~1 image/sec figure is a benchmark on this laptop**, not a
  verified production throughput. Serverless cold-starts, WASM init,
  memory ceilings and network image fetch all change the number.

### Corrected processing-tier plan

Keep the pluggable adapter interface from Stage 4, but treat
deployment as **three separate candidate shapes to test**, not an
assumed arrangement:

| Shape | OCR | Translation | Hosting | Status |
|---|---|---|---|---|
| S1 — Node-only serverless | Tesseract.js (WASM) | **Deferred** — or substitute a JS-native ID→EN translator if one is vetted | Single Vercel Node function | Needs proof-of-concept deployment to measure cold-start + memory. |
| S2 — Split-runtime | Tesseract.js in Node function | argos-translate in a **separate** Python function or long-lived worker | Two Vercel endpoints OR Node + a managed container (Fly / Render / Supabase Edge Functions) | Preferred if argos quality is wanted. Requires inter-function call budget. |
| S3 — Private worker | Tesseract.js + argos both in a persistent container | A background worker that polls a queue | Fly.io / Railway / Render container, or self-hosted | Highest control, highest ops cost. Suitable if volume justifies. |

### Rules now binding

- **No assumption that Vercel is the destination.** Hosting is an
  open decision pending a real deployment test.
- **No throughput claim above "benchmark-observed on a single laptop"
  until a real environment is measured.** Any public spec sheet or
  internal plan that quotes images/sec must cite the measurement
  environment (CPU, memory, cold vs warm, image size).
- Tesseract.js remains the default OCR engine.
- argos-translate remains the default **experimental** translation
  engine. It is not promoted to "production" until S1 / S2 / S3 is
  proven in the chosen host.
- A JS-native translator or a paid API (DeepL) is a legitimate
  fallback if argos cannot be hosted reliably.

---

## 3. Correction C — Defence-in-depth security, not middleware alone

### Upgraded requirements

Task #15's single-mitigation table is replaced by a layered rule set.
**Every rule below is mandatory**, not optional.

1. **Independent authentication check inside every HQ API handler.**
   Middleware is a filter, not the boundary. Each handler must
   re-verify the Supabase JWT (or equivalent) before performing any
   mutation. A handler must assume middleware could be misconfigured.

2. **Independent permission check inside every HQ API handler.**
   The handler reads the user's resolved `hq_role` from the DB and
   gates the specific action (edit field / toggle active / save image
   / approve translation) against the role matrix. Never trust a role
   claim embedded in a client request.

3. **Database RLS as the final line.** Every write to
   `hq_product_override`, `hq_image_version`, `hq_image_analysis`,
   `hq_audit_log`, `hq_action_log` must be constrained by an RLS
   policy that checks `imade.current_user_is_staff()` + the specific
   role when applicable. A forged JWT or a bypassed handler must
   still be blocked at the DB.

4. **No browser-supplied admin identity, ever.** The `x-hq-dev-user`
   header read in the current dev endpoints is removed before
   production. `updated_by` comes from the authenticated server-side
   identity derived from the verified JWT.

5. **Audit records carry the authenticated identity.** The `updated_by`
   field in every audit row must equal the server-resolved user id,
   not a client-provided value. If the handler cannot resolve the
   identity, it must **not** write the audit row and must **not**
   perform the mutation.

6. **Fail closed.** If authentication is unavailable (Supabase
   down, JWKS unreachable, DB role lookup fails) the handler returns
   503 and performs **no** writes. There is no "allow when uncertain"
   fallback.

7. **Rate limiting + lockout.** Per-user and per-IP rate limits on
   every HQ API. Repeated 401/403 triggers a short lockout. Logged
   to `hq_action_log`.

### Verified against the current source

A direct grep of `apps/web/src/app/api/hq-dev/` confirms that all
three existing route handlers carry the same env-switch gate as the
pages:

| Route | File | Line | Guard |
|---|---|---|---|
| GET `/api/hq-dev/products` | `.../products/route.ts` | 20–21 | `HQ_DEV_API_ENABLED === 'true'` OR `NODE_ENV !== 'production'` |
| PATCH `/api/hq-dev/products/[productId]` | `.../[productId]/route.ts` | 24–25 | same |
| POST `/api/hq-dev/products/[productId]/images` | `.../[productId]/images/route.ts` | 24–25 | same |

**Corrected finding (updates Task #15 §3):** the API handlers DO have
the equivalent gate, not only the pages. However, this gate is a
build-mode kill-switch, not an authorisation boundary — in any dev
build (or any production build where `HQ_DEV_API_ENABLED=true` is
accidentally set), the handlers currently serve any anonymous caller
with full edit power. All seven rules above must land before this
gate is relaxed.

---

## 4. Correction D — Image version model, not filename+timestamp

### Corrected schema (planning only — not applied)

Every image artefact — original, edited, translated — is a **row** in
`hq_image_version` with the following columns:

| Column | Type | Rule |
|---|---|---|
| `id` | uuid primary key | Stable permanent identifier. Never reused. |
| `product_id` | fk | Which product this image belongs to. |
| `slot` | int | Which image slot on that product (1..N). |
| `kind` | enum | `'original' \| 'edited' \| 'translated'`. |
| `original_version_id` | uuid null | Points to the original row this derives from. Null only when `kind='original'`. |
| `storage_path` | text | Bucket-relative path in `images`. |
| `mime_type` | text | `image/jpeg \| image/png \| image/webp`. |
| `byte_size` | int | File size. |
| `checksum_sha256` | text | Content hash. |
| `width_px`, `height_px` | int | Actual raster dimensions. |
| `created_by` | uuid fk → `hq_user` | Authenticated identity of the creator. |
| `created_at` | timestamptz | Server time of creation. |
| `approved` | bool | Whether an admin has approved this version for display. |
| `approved_by`, `approved_at` | fk / timestamptz | Approval provenance. |
| `is_current` | bool | True for at most one row per `(product_id, slot)` at any time. **Row is only eligible for `is_current=true` if its lifecycle `state='live'` AND `approved=true`** — see §12.1 for state machine and §4.1 below for the integrated eligibility rule. |
| `state` | enum | Lifecycle state (`uploading`/`staged`/`moving`/`live`/`failed_move`/`abandoned`/`superseded`/`retired`). Full semantics in §12.1. |
| `superseded_by` | uuid null | Backlink from an old row to the row that replaced it. Null if still latest. |
| `retention_lock` | bool | True on originals. Blocks delete. |

### Rules enforced at the DB layer

- Originals have `retention_lock=true` and `kind='original'`. A DB
  trigger rejects any UPDATE that mutates `storage_path`, `checksum_sha256`,
  `byte_size`, or `retention_lock` on an original row.
- A translated row's `original_version_id` is required and must point
  to a row with `kind='original'` on the same `(product_id, slot)`.
- Only one row per `(product_id, slot)` has `is_current=true`
  (partial unique index).
- No hard delete on any row with `kind='original'`. Soft-retire via
  `is_current=false` + `superseded_by`.
- Checksum verified on upload. A row whose on-disk file no longer
  matches the stored checksum is marked `corrupt=true` by a
  background verifier (daily scan).

### 4.1 `is_current` eligibility rule (integrated with lifecycle)

`is_current` is **not** a free-standing boolean. It is derived from the
lifecycle state machine in §12.1 and enforced by a **CHECK constraint
plus a BEFORE UPDATE trigger** on `hq_image_version`:

```sql
-- CHECK constraint on insert/update of the is_current flag
CONSTRAINT is_current_requires_live_and_approved
CHECK (is_current = false OR (state = 'live' AND approved = true))
```

Consequences:

- A row in state `uploading`, `staged`, `moving`, `failed_move`,
  `abandoned`, `superseded` or `retired` **cannot** carry
  `is_current=true`. The constraint rejects the UPDATE.
- A row with `approved=false` (OCR/translation pending admin approval,
  or explicit admin rejection) likewise cannot be `is_current`.
- The partial unique index (`UNIQUE (product_id, slot) WHERE
  is_current = true`) together with the CHECK guarantees: **at most
  one `live`+`approved` row is current per slot, at any moment**.
- Transitioning a row out of `live` (e.g. to `superseded` or
  `retired`) must first clear `is_current` — a BEFORE UPDATE trigger
  automates this: if the new state is not `live` and `is_current` was
  true, the trigger sets `is_current=false` as part of the same
  statement.

**Concurrent-replacement rule.** When admin B uploads a replacement
for the current image of a slot while admin A is still editing it:

1. The new row is inserted with `state='staged'`, `is_current=false`,
   `approved=false`. Admin B's edit is not yet live.
2. On admin B approval + reconciler transition to `live`, a single DB
   transaction: (a) sets the old row's `is_current=false` and
   `superseded_by=<new.id>`, (b) sets the new row's `is_current=true`,
   (c) writes one `hq_audit_log` row covering the replacement.
3. If the transaction aborts for any reason, the old row remains
   current and the new row stays `live` but non-current (viewable in
   HQ history, invisible to customers).

**Restoration rule.** "Restore original" is a specific case of
replacement: admin opens the original row (which already has
`kind='original'`, `state='live'`, `approved=true`), and promotes it
via the same atomic swap — old current row → `superseded`, original
row → `is_current=true`. No file copy occurs; the original file on
disk is unchanged (retention-locked).

**Test requirements (land before this schema is applied).**

- Concurrent upload: two admins upload replacements simultaneously;
  assert only one becomes current and the other is `live` +
  non-current with `superseded_by` set correctly.
- Concurrent approve: two admins approve different staged versions
  of the same slot; assert the database serialises the swap so
  exactly one wins, the loser retries and sees the latest state.
- Approval racing with upload: admin A approves version V1 while
  admin B uploads V2; assert either V1 wins and V2 remains staged,
  or V2 is uploaded then reconciled to live but the slot still
  points at V1 until V2 is explicitly approved.
- Restoration race: admin A restores the original while admin B
  approves a different translated version; assert the database
  serialises and the loser's request returns 409.

### Interaction with `image_history` POC

The existing Task #13 `image_history` JSON array (in
`hq-product-overrides.json`) is the **planning precedent** for this
schema — the fields `url`, `original_url`, `saved_at`, `saved_by`,
`is_edited` map onto `storage_path`, the `original_version_id`
reference, `created_at`, `created_by`, and `kind='edited'`. The
migration from POC → table is a data transformation, not a redesign.

---

## 5. Correction E — Atomic transactions, not sequential writes

### What Task #15 missed

Task #15 §5.5 said: *"Audit log write failure → fail the request.
Never silently drop an audit row."* That is correct. But it left the
product write and the audit write as two separate events, which
allows the product to change while the audit record fails to persist.

### Corrected rule

Every HQ mutation that is worth auditing is wrapped in a **single
database transaction** that:

1. Reads the current row (or uses optimistic-concurrency `version`
   column).
2. Writes the mutation to the target table (`hq_product_override`,
   `hq_image_version`, `hq_image_analysis`, etc.).
3. Writes the matching `hq_audit_log` row inside the same transaction.
4. Commits.

If any of those steps fails, the entire transaction aborts; nothing
is persisted; the handler returns 5xx; nothing has changed on disk.

### DB permissions required

- The HQ application role may `INSERT` into `hq_audit_log`.
- The HQ application role **may not** `UPDATE` or `DELETE` on
  `hq_audit_log`. Enforced by `REVOKE UPDATE, DELETE ON hq_audit_log
  FROM hq_app_role`.
- A separate, owner-only `hq_audit_maintainer` role may rotate / age
  out old rows according to the retention policy. HQ users (even
  `owner` role in the application) do not inherit this grant.
- Same pattern applies to `hq_action_log`.

### What about image files, which are not transactional?

File writes to storage cannot participate in a DB transaction. The
corrected pipeline uses a **two-phase write**:

1. **Phase 1**: upload the file bytes to a staging path within the
   same bucket (`images/_staging/<uuid>-<name>`). Storage write
   must succeed and the checksum must match. If anything fails, the
   staging object is TTL-deleted after 1 hour.
2. **Phase 2**: inside a single DB transaction, insert the
   `hq_image_version` row (pointing to the final path) and insert the
   audit row. On commit, move the file from `_staging/` to its final
   path. If the DB transaction fails before the move, the staging
   object is left to TTL. If the DB commits but the move fails, a
   compensating job retries the move; the row is marked
   `pending_move=true` until success.

This means: an audit entry never exists without a corresponding file
being discoverable at its path; a file never exists at a committed
path without an audit entry.

---

## 6. Correction F — KTP remains strictly separate

### Rules now binding

1. **Bucket separation.** `ktp-verification` is a distinct storage
   bucket from `images`. Nothing in the product-management
   path ever reads or writes to `ktp-verification`.
2. **No public URLs.** The `ktp-verification` bucket is `public=false`
   at bucket-definition time (migration 007 already has this
   correct). No signed URL is ever issued to a non-staff principal,
   including the uploader themselves after upload.
3. **No ordinary HQ permission grants read.** The four-role matrix
   in Task #15 §5.1 is amended to **remove** "View KTP bucket" from
   the general `admin` role. A new separate capability
   `KTP_REVIEWER` is required on top of `admin` or `owner` for KTP
   read access. Granted explicitly by `owner` role; recorded in
   `hq_action_log` when granted and when exercised.
4. **No cross-bucket code path.** The product-management code (HQ
   editor, image-save API, OCR analyzer) must have no code reference
   to `ktp-verification`. Enforced by a lint rule or a CI grep.
5. **No KTP in the AI translation pipeline, ever.** The OCR
   `analyze` endpoint **does not accept image URLs from the browser.**
   The request body contains a single field: `image_version_id`
   (uuid, referencing `hq_image_version.id`). The server:
   1. Looks up the row by id. If the row does not exist → 404.
   2. Verifies the row's `storage_path` begins with the
      `images/` bucket prefix. If not → 400 (defence against
      operator error inserting a KTP row by mistake).
   3. Verifies the row's lifecycle `state` is `live` (per §12.1).
      Analyzing non-live rows is rejected 409.
   4. Verifies the row's `product_id` matches the `[productId]` in
      the route. Rejected 400 on mismatch.
   5. Resolves the file **server-side** using the Supabase service
      role, reads the bytes, and feeds them into the OCR pipeline.
   The URL of the file is never derived from client input and is
   never returned to the client. This closes the SSRF class: a
   compromised or hostile admin session cannot ask the server to
   fetch arbitrary URLs (internal metadata endpoints, private hosts,
   other buckets, file://, etc.), because the endpoint has no URL
   parameter at all.
6. **KTP audit is a separate log.** `hq_ktp_access_log` table,
   distinct from `hq_audit_log`. Append-only, strictest DB grant
   model.
7. **Retention + redaction.** KTP images follow the UU 27/2022 PDP
   retention schedule (to be confirmed by counsel). A verified KTP
   status is stored as a boolean on `user_profile.ktp_status`; the
   raw image is deleted after the retention window. The boolean is
   the operational signal, not the image.

### Verified against current source

Migration 007 (`packages/db/migrations/007_storage_buckets.sql`)
already declares `ktp-verification` as `public=false`, with four
policies:

- `ktp_self_insert` (lines 146–151): user can upload their own KTP.
- `ktp_staff_read` (lines 153–158): only staff may read.
- `ktp_staff_manage` (lines 160–165): only staff may update.
- `ktp_staff_delete` (lines 167–172): only staff may delete.

**Finding**: the existing policy is correct in design, but the
"staff" predicate must be tightened to `KTP_REVIEWER` capability
(not just `current_user_is_staff()`). This is a documented required
amendment before migration 007 is applied.

---

## 7. Cost caveats (supersedes Task #15 §6 in part)

### Explicit label changes

| Figure | Task #15 label | Corrected label |
|---|---|---|
| Tesseract + argos marginal cost ~$0 | VERIFIED | **VERIFIED per-call vendor fee only.** Does NOT include Supabase Pro, Vercel beyond free tier, Argos hosting if split-runtime, or developer time. |
| ~1 image/sec throughput | VERIFIED on 25-image sample | **VERIFIED on laptop benchmark only.** Not a production capacity. Needs real-environment measurement. |
| Supabase Pro US$25/mo | ESTIMATE | **ESTIMATE — confirm current plan + project tier at decision time.** |
| Google Vision + DeepL ~US$95/mo @ 10k images | ESTIMATE | ESTIMATE — unchanged label, still an estimate. |
| ~US$950/mo @ 100k images | ESTIMATE | **ESTIMATE — not a guaranteed price. Volume pricing bands are vendor-controlled.** |
| 200 KB avg image size | ASSUMPTION | **ASSUMPTION — now explicitly understates.** See below. |

### Image storage sizing — revised

Every translated product image in production will have **at least three
file artefacts** persisted indefinitely:
- 1 original (preserved).
- 1 approved translated version (current display).
- N intermediate edited versions (admin iterations, retained for
  restore).

Realistic ratio in planning: budget **4–6× the naive "originals only"
footprint**. Example: 10,000 originals at 200 KB avg → ~2 GB of
originals; realistic total storage ~8–12 GB including translated and
edited intermediate versions. Egress scales with display traffic, not
storage — unknown until live.

### Paid AI spend — stricter gating

Task #15 §9.6 asked whether per-call owner approval was sufficient or
whether a monthly budget cap with a hard stop was needed. Owner
decision: **monthly budget cap with hard stop is required**. Per-call
approval alone is insufficient.

Implementation (planning only):
- Config entry `IM_PAID_AI_MONTHLY_BUDGET_USD` (default `0`, i.e.
  paid AI disabled).
- A per-month running-total counter in the DB.
- Every paid-provider call writes a cost row before invocation.
- When running total + estimated-next-call-cost would exceed the
  budget, the call is **refused server-side** with a specific 402-class
  response. Owner approval reopens the budget for the next month;
  there is no "approve and exceed" override.

### Paid AI default

**Disabled** by default. Enabling requires:
1. Owner authorisation.
2. DPA review for the chosen vendor.
3. Monthly budget set > 0.
4. Hard-stop logic verified.

---

## 8. Must-remain-blocked list (confirmed unchanged)

The nine items from the owner's verdict stand:

1. Selecting the production Supabase project.
2. Applying migrations 001–008.
3. Creating production storage buckets.
4. Enabling production HQ authentication.
5. Migrating JSON overrides into the database.
6. Moving product images into persistent storage.
7. Activating any paid vision or translation provider.
8. Deploying HQ product management or image translation.
9. Enabling customer-facing translated images.

§44 v1.5 activation gate remains in place.

### Migration application — corrected rule

Task #15 §8 step 2 said: *"DB migrations 001–008 applied to a real
Supabase project."* Owner correction: **do not blindly apply.** Before
any migration is applied:

1. Each file is re-read and summarised (purpose, tables, policies,
   dependencies, destructive clauses).
2. Dependencies are mapped (e.g. 002 depends on 001, 006 depends on
   004/005, 007 depends on helper functions in 002).
3. RLS + storage policies are cross-checked against the latest
   application shape — including the three new Task #15.1 tables
   (`hq_product_override`, `hq_image_version`, `hq_image_analysis`,
   and the `hq_audit_log` / `hq_action_log` pair).
4. Owner explicitly approves the application plan, ordered.
5. Dry-run on a throwaway Supabase project first. Policies tested
   with fake JWTs for each role.
6. Only then applied to the real project.

Correction D, E, F add new tables + the `KTP_REVIEWER` capability
tightening; a new migration 009+ will be drafted for those at build
time (NOT in this investigation).

---

## 9. Approved direction (owner-sealed 2026-12-14)

Reproduced verbatim as the acceptance criterion for any future
implementation task:

1. **Secure HQ** — real administrator login, MFA, four roles and
   server-side permissions.
2. **Permanent product data** — database-backed product changes,
   audit history and concurrent-edit protection.
3. **Permanent image storage** — original images, edited images,
   translated images and restoration.
4. **AI image translation** — OCR, Indonesian-to-English drafts,
   editable text, **image reconstruction** and human approval.
5. **Optional advanced AI** — vision-model integration only after
   accuracy, privacy and cost approval.
6. **Production verification** — test the entire journey before
   considering activation.

---

## 10. Revised implementation sequence (dependency graph)

Order unchanged in principle, but Correction B, D, E, F additions
inserted.

1. **Workstream A auth** — Supabase Auth + MFA, `hq_user`/`hq_role`
   tables, middleware **plus** per-handler verification per
   Correction C.
2. **Migration verification + staged apply** per §8 above. Includes
   the Correction F KTP_REVIEWER capability tightening.
3. **DB tables** for `hq_product_override`, `hq_image_version`,
   `hq_image_analysis`, `hq_audit_log`, `hq_action_log`,
   `hq_ktp_access_log` — authored as a new migration, verified,
   staged, applied.
4. **Atomic-transaction HQ API** — rewrite `/api/hq/*` handlers to
   commit product mutation + audit row inside one DB transaction
   (Correction E). Remove the `x-hq-dev-user` header read. Replace
   the env-switch gate with real auth.
5. **Image storage migration** — two-phase write pattern (Correction
   E §5 end), `images` bucket, `_staging/` TTL cleanup.
6. **Processing-tier proof of concept** — deploy S1 / S2 / S3 to a
   real host, measure real throughput and cold-start, decide
   (Correction B). No throughput claim promoted to spec until this
   test runs.
7. **AI translation feature** — pluggable `ImImageAnalysisProvider`,
   `/api/hq/.../analyze` endpoint, Stage 4 Pane A/B/C editor,
   zero-confidence manual-review workflow, Stage 5 audit rows.
8. **Translated-image render pipeline** (Correction A) — canvas
   mask + replace + save as new `hq_image_version` row
   (`kind='translated'`).
9. **Monthly budget cap + hard stop** for paid AI (Correction cost
   caveats §7).
10. **Hardening** — CSP, HSTS, rate limiting, lockout, MIME-magic
    validation, retention policy, corruption-scan job.
11. **Customer surface** — admin-approved translated image displayed
    to buyers. Caption/overlay fallback for untranslated products.
    Out of this spec.

---

## 11. Owner decisions still open

Carried forward from Task #15 §9 with Task #15.1 additions:

Original items (still open):
1. Production OCR engine (T1 vs T3).
2. Production translation engine (argos vs DeepL).
3. ~~Which Supabase project.~~ **RESOLVED 2026-12-14** — owner
   designates `https://yhjbhovxzjpfsdktqenb.supabase.co` as the
   production project. Project ref `yhjbhovxzjpfsdktqenb`. `imade`
   schema not yet provisioned (REST probe returned
   `PGRST106 Invalid schema: imade`); the app's `DbNotProvisionedError`
   fall-through is therefore the expected current behaviour.
4. HQ role granularity confirmation (currently approved as a starting
   proposal).
5. Audit retention duration.
6. Tier 3 opt-in gating. **Partially resolved** by owner — monthly
   budget cap + hard stop is required (see §7).
7. Image storage cutover plan (big-bang vs dual-write).
8. Ownership of `hq_action_log` + audit tables.

New Task #15.1 items:
9. **Translated-image rendering template** — font, size palette, mask
   sampling strategy. Owner approval before build.
10. **Processing-tier host** — Vercel split-runtime, Supabase Edge
    Functions, Fly / Render container? Decision gates Step 6 above.
11. **KTP retention window** — concrete day count, pending counsel.
12. **KTP_REVIEWER capability assignment policy** — who may hold it
    beyond `owner` role.
13. **Paid-AI monthly budget cap** (concrete number, in USD, per
    month).

---

## 12. Additional validation checks (owner review 2026-12-14 B)

Four residual gaps flagged on first review of Task #15.1. Treated as
binding additions, not optional.

### 12.1 Image-storage reconciliation state machine (resolves Check #1)

The two-phase write in §5 end is insufficient on its own because the
DB transaction can commit while the final file move fails. A product
row must **never** reference an image file that does not exist.

Corrected rule: every `hq_image_version` row has an explicit **lifecycle
state** column separate from `is_current`:

| State | Meaning | Allowed next states | Visible to customer? |
|---|---|---|---|
| `uploading` | Bytes being streamed to `_staging/`. No DB row yet. | (row insert) | No |
| `staged` | File exists at staging path, DB row inserted, audit row written, transaction committed. Final move not yet attempted. | `moving` / `abandoned` | **No** |
| `moving` | Reconciler has begun the move. | `live` / `failed_move` | No |
| `live` | File at final path, checksum re-verified, `is_current` eligible. | `superseded` / `retired` | Yes — **only when `approved=true` AND `is_current=true`** (see §4.1). A `live` row that is unapproved or non-current is not visible to customers. |
| `failed_move` | Move failed; file still at staging path or partially moved. | `moving` (retry) / `abandoned` | No |
| `abandoned` | Row preserved for audit; file cleaned up. | — | No |
| `superseded` | Replaced by a newer `live` row for the same slot. | `retired` | No |
| `retired` | Soft-retired by admin. File retained per retention policy. | — | No |

Rules:

- A product-page query that resolves an image URL for a slot **only
  reads the row where `state='live'` AND `approved=true` AND
  `is_current=true`** (at most one such row per slot per §4.1). A row
  in any other state, or `live` but unapproved, or `live`+approved but
  non-current, is invisible to customers. If no such row exists for a
  slot, the product falls back to the next slot or to the no-image
  state (which the publication gate already blocks for
  `is_active=true` products).
- A scheduled **reconciler job** runs every N seconds:
  - Picks `staged` rows older than ~10s → transitions to `moving`,
    attempts the move, on success transitions to `live`, on failure
    to `failed_move`.
  - Picks `failed_move` rows with retry-count < K → retransitions to
    `moving` with exponential backoff. After K failures → `abandoned`
    + owner alert.
  - Picks `uploading` staging objects older than the staging TTL
    (default 1h) with no DB row → deletes the orphaned bytes.
- The reconciler is **idempotent**: each transition verifies the file
  checksum at source before the move and at destination after the
  move. A move that does not change the checksum is safe to retry.
- The reconciler writes an audit row per state transition. The audit
  log is therefore the complete lifecycle record.
- The HQ UI shows a "reconciliation pending" badge for any
  `staged`/`moving`/`failed_move` row. Admins cannot approve a row
  while it is in a non-`live` state.
- Operations can query `SELECT count(*) WHERE state IN
  ('failed_move','abandoned')` as a health signal. Non-zero =
  investigation required.

Net effect: a product never points to a missing file because the
customer-facing resolver only ever sees `live` rows. Every other
state is either an in-flight transition or a known failure under
reconciliation.

### 12.2 Audit atomicity — restated as a non-negotiable (resolves Check #2)

This rule is repeated here in isolation so there is no ambiguity:

> **No HQ API handler may commit a mutation outside a database
> transaction that also inserts the matching `hq_audit_log` row.** If
> the audit insert fails, the entire transaction aborts, the mutation
> is not persisted, and the handler returns 5xx. There is no
> "write-then-audit" or "audit-then-write" ordering: both are
> statements inside one `BEGIN … COMMIT`.

#### Why plain `AFTER INSERT` triggers do not work

A naive earlier draft proposed `AFTER INSERT/UPDATE/DELETE` triggers
on the HQ tables that assert a matching audit row exists. That design
is broken: an `AFTER` row trigger fires immediately after the
statement executes, but **inside the same transaction**. If the
handler writes the mutation first and the audit row second, the
trigger fires before the audit row is inserted and sees no match. If
the handler writes the audit row first and the mutation second,
either the trigger has to look backwards (fragile) or the audit row
exists without a mutation if the mutation statement fails.

The correct enforcement is one of the two patterns below. **Pattern
A is the chosen default**; Pattern B is retained as an alternative for
code paths that require fine-grained logic the mutation function
cannot express.

#### Pattern A — DB-controlled mutation functions (the default)

Direct `INSERT`/`UPDATE`/`DELETE` on `hq_product_override`,
`hq_image_version`, `hq_image_analysis` by the application role is
**revoked**:

```sql
REVOKE INSERT, UPDATE, DELETE ON
  imade.hq_product_override,
  imade.hq_image_version,
  imade.hq_image_analysis
FROM hq_app_role;
```

The application can only mutate those tables by calling a
`SECURITY DEFINER` function such as:

```sql
CREATE FUNCTION imade.apply_product_mutation(
  p_product_id uuid,
  p_patch      jsonb,
  p_expected_version int,
  p_actor      uuid
) RETURNS imade.hq_product_override
LANGUAGE plpgsql SECURITY DEFINER AS $$
BEGIN
  -- optimistic concurrency, mutation, THEN audit, in one body
  -- raises on conflict (→ 409) or on policy failure (→ 5xx)
  -- commits or aborts as a single unit
END;
$$;
```

Guarantees:

- The audit row and the mutation are written **by the same function
  body**. Neither can be committed without the other.
- A handler that tries to `UPDATE` the table directly is rejected by
  the DB, not by code review.
- Direct SQL by a developer on the production console is also rejected
  (the application role cannot mutate the tables; only the
  `SECURITY DEFINER` function can, and it writes the audit row).

A matching function exists per HQ action
(`apply_product_mutation`, `insert_image_version`,
`transition_image_state`, `approve_image_translation`, …). Each
function has a required `p_actor uuid` parameter resolved by the
handler from the verified JWT.

#### Pattern B — Deferred constraint trigger (alternative)

When a mutation path cannot be expressed as a single function (rare),
use a `CONSTRAINT TRIGGER … DEFERRABLE INITIALLY DEFERRED`:

```sql
CREATE CONSTRAINT TRIGGER hq_product_override_requires_audit
AFTER INSERT OR UPDATE OR DELETE ON imade.hq_product_override
DEFERRABLE INITIALLY DEFERRED
FOR EACH ROW
EXECUTE FUNCTION imade.assert_audit_row_for_current_txid();
```

A deferred constraint trigger fires **at COMMIT time**, not
immediately after the statement. By then every statement in the
transaction — including the audit `INSERT` — has executed. The
function `assert_audit_row_for_current_txid()` queries
`hq_audit_log` for any row carrying the current transaction id
(`txid_current()`, persisted in an `applied_in_txid bigint` column
on `hq_audit_log`). Missing → `RAISE EXCEPTION` → transaction aborts.

This pattern:

- Fires at COMMIT so the ordering of mutation-then-audit vs
  audit-then-mutation inside the transaction is irrelevant.
- Catches a mutation followed by a mistakenly-rolled-back audit
  insert within a savepoint (the audit row disappeared before
  COMMIT; the trigger sees nothing, aborts).
- Catches direct SQL by mistake (e.g. a maintenance script forgot
  to write an audit row).

It is kept as a secondary safeguard even when Pattern A is in use: if
a future function forgets to write the audit row, the deferred trigger
still fails the commit.

#### Supporting layers

- **Code**: a thin `withAuditedMutation()` wrapper in the handler
  layer calls the DB function with the actor identity and returns
  typed results. Handlers that bypass the wrapper fail code review,
  but even if merged they cannot persist a mutation (Pattern A blocks
  them at the DB).
- **Tests to prove rollback**. Before the schema is applied in
  production the following tests must pass:
  1. Within a transaction, call the mutation function but force the
     audit `INSERT` to fail (e.g. stub the audit insert with a
     constraint violation). Assert the mutation did not persist
     (read-back shows the pre-transaction row).
  2. Within a transaction, perform a successful mutation via the
     function and then explicitly `ROLLBACK`. Assert neither the
     mutation nor the audit row persist.
  3. Attempt a direct `UPDATE` by the application role on one of the
     restricted tables. Assert `permission denied`.
  4. Attempt a successful mutation but have the deferred constraint
     trigger's `assert_audit_row_for_current_txid()` return "no row"
     by rolling back a savepoint containing the audit insert. Assert
     COMMIT fails and nothing persists.
- **CI test**: for every HQ API route, a test runs the mutation then
  kills the DB connection between the mutation and the audit insert;
  asserts that the mutation did not persist.

The image two-phase write (§12.1) does not violate this rule: the
`hq_image_version` row insert and the `hq_audit_log` row insert are
inside the same transaction (and inside a Pattern A function). The
file move happens **after** commit and is governed by the reconciler
state machine, not by the handler.

### 12.3 KTP independent-verification checklist (resolves Check #3)

Bucket separation is necessary but not sufficient. The following six
verifications must each pass independently before the KTP pipeline is
considered isolated. Each is a distinct test, not a shared assertion.

| # | Verification | What is tested | How |
|---|---|---|---|
| 1 | Storage policy — read | A non-staff authenticated user cannot read any object under `ktp-verification/*`. | Run the SQL policy against a user JWT with role != staff and assert the `SELECT` on `storage.objects` returns zero rows for a seeded KTP path. |
| 2 | Storage policy — write | A non-staff user cannot insert into any user_id prefix other than their own, and cannot insert at all if role != registered buyer/seller flow. | Attempt an insert with a mismatched prefix; assert rejection. |
| 3 | Database-column access | `user_profile.ktp_status` is readable by the user (boolean only); the raw image path is **never** stored on `user_profile` or on any other table accessible by role != `KTP_REVIEWER`. | `SELECT column_name FROM information_schema.columns WHERE table_schema = 'imade' AND column_name ILIKE '%ktp%'` audited; assert no `ktp_image_path` column on `user_profile`. |
| 4 | Signed URL issuance | No code path issues a Supabase signed URL for `ktp-verification`. | Grep the application source for `createSignedUrl` + bucket `ktp-verification` → zero results required. CI fails if matches. |
| 5 | OCR analyzer input check | The OCR `analyze` endpoint accepts only an `image_version_id` referencing a row whose `storage_path` is inside `images`. No URL input is accepted. | (a) Call the endpoint with an `image_version_id` referencing a seeded KTP-bucket row (operator-error case); assert 400 and no file read. (b) Attempt to supply an `image_url` field in the body; assert the field is ignored or rejected. (c) Attempt a request with a non-existent uuid; assert 404. (d) Static-grep the handler source for `fetch(` / `request(` of any client-supplied URL; zero matches required. |
| 6 | Staff permission split | `current_user_is_staff()` is **not** the gate for KTP reads; `KTP_REVIEWER` capability is required in addition. Granting `admin` role does not grant KTP read. | Create an `admin` fixture user; attempt KTP read; assert denied. Grant `KTP_REVIEWER`; retry; assert allowed. |

All six verifications land in a dedicated `ktp_isolation` test suite
that runs in CI before any production deployment. A single failing
case blocks the deploy.

### 12.4 Per-route production-mode API testing (resolves Check #4)

The env-switch gate verified in §3 proves that the dev endpoints
return 404 in production. It **does not** prove that the production
HQ endpoints — once built — are safe. A disabled dev endpoint and an
authenticated production endpoint are different objects.

Corrected requirement: **every production HQ API route must pass a
four-axis test matrix before being considered live.**

For each route `R` in `{/api/hq/products [GET], /api/hq/products/:id
[PATCH], /api/hq/products/:id/images [POST], /api/hq/products/:id/images/analyze
[POST], /api/hq/products/:id/images/:versionId/approve [POST], …}`:

| Axis | Scenario | Required response |
|---|---|---|
| A1 | No credentials | 401 |
| A2 | Expired / invalid JWT | 401 |
| A3 | Valid JWT, non-HQ user (ordinary buyer) | 403 |
| A4 | Valid HQ JWT, role lacks the specific permission (e.g. `read_only` attempting `PATCH`) | 403 |
| A5 | Valid HQ JWT, correct role, but target row does not exist | 404 |
| A6 | Valid HQ JWT, correct role, mutation ok | 2xx + audit row written + mutation persisted (verified by read-back) |
| A7 | Valid HQ JWT, correct role, DB simulated unavailable | 5xx, no partial write (verified by read-back) |
| A8 | Valid HQ JWT, concurrent edit with stale `version` | 409 conflict |
| A9 | Rate-limit threshold crossed | 429 |

Additional cross-route checks:

- **Audit coverage**: for every non-GET route, confirm an audit row
  appears for every successful mutation and no audit row appears for
  any rejected request. The absence of an audit row for a mutation
  that did persist is a critical defect.
- **Permission matrix regression**: a parameterised test iterates
  the full matrix (every role × every action) and asserts the
  allow/deny result matches §5.1 of Task #15. Changes to the matrix
  must update the test in the same commit.
- **Dev-vs-prod regression**: every `/api/hq-dev/*` route must return
  404 in a production-mode build. Already true per §3; add it to the
  CI test matrix to prevent regression.

This test suite is a precondition for Step 6 of the revised
implementation sequence (§10) — the "processing-tier proof of
concept" deployment cannot be considered a safe test unless the
auth boundary is validated first.

---

## 13. NOT EXECUTED

Explicit confirmation of the investigation-only boundaries:

- No source files in `apps/web/` modified.
- No new DB migrations authored. (Correction D, E, F describe
  schemas as planning text only; no SQL written.)
- No Supabase configuration changed.
- No new storage buckets created.
- No authentication or authorisation code added.
- No changes to any image, product record, catalogue entry, price,
  stock figure, or audit log.
- No new npm or Python packages installed.
- No commits, pushes, remote branches or PRs.
- No paid APIs called.
- No deployments.

Report ends here. Awaiting owner review of the corrected architecture
before any implementation task is authorised.
