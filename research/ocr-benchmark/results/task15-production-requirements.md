# Task #15 — Production requirements investigation report

**Generated**: 2026-12-14
**Scope**: HQ product management + HQ image editor + AI translation feature
**Mode**: Investigation only. No source code, DB, migrations, Supabase,
storage, auth, commits, pushes, deployments, installs, or paid API calls
were made during this investigation. Every claim below cites a specific
file path or stage-document section.

---

## 1. BUILT

Components that exist as code in the repository today.

| Surface | Path | Notes |
|---|---|---|
| HQ products list (dev-only) | `apps/web/src/app/hq/products/page.tsx` | Rendered server-side. `notFound()` in prod unless `HQ_DEV_API_ENABLED=true`. |
| HQ product edit screen | `apps/web/src/app/hq/products/[productId]/page.tsx` + `_edit-client.tsx` | Client-side state + PATCH-diff pattern. Loads override on mount, writes via `/api/hq-dev/products/:id`. |
| HQ categories viewer | `apps/web/src/app/hq/categories/page.tsx` | Read-only tree of `lib/im-cart/categories.ts`. `notFound()` in prod. |
| HQ image editor dialog | `apps/web/src/app/hq/products/[productId]/_image-editor.tsx` | Canvas editor; writes `<stem>-edited-<ts>.<ext>` via `/api/hq-dev/.../images`. |
| Dev-only override + audit I/O | `apps/web/src/lib/im-cart/hq-overrides.ts` | Atomic file writes (`.tmp.<pid>` + rename), append-only audit, `readOverrides()`, `getMergedProducts()`. |
| Dev-only PATCH endpoint | `apps/web/src/app/api/hq-dev/products/[productId]/route.ts` | Field validator incl. `image_history` (max 100 entries, required `url`/`original_url`/`saved_at`/`saved_by`). Publication gate: `is_active=true` requires non-blank effective image URL. |
| Dev-only image save endpoint | `apps/web/src/app/api/hq-dev/products/[productId]/images/route.ts` | Path whitelist `/^[a-z0-9][a-z0-9-/]*\.(?:jpg\|jpeg\|png)$/i`, 500B–8MB size bound, versioned filename, original never overwritten. |
| Persistent restore-to-original (Task #13) | `_edit-client.tsx` + server validator | Chain-resolving `historyEntryFor()`, "edited" badge + "Restore original" button, `image_history` in PATCH diff. |
| Supabase client/server libs | `apps/web/src/lib/supabase/{client,server}.ts` | Anon key only. `persistSession: false, autoRefreshToken: false, detectSessionInUrl: false`. Foundation A — no tables, no auth features. |
| Security headers (basic) | `apps/web/next.config.mjs` | X-Content-Type-Options, X-Frame-Options DENY, Referrer-Policy, Permissions-Policy. |
| DB migration plan-of-record | `packages/db/migrations/001–008` | 29 tables under `imade` schema (001), RLS helpers `current_user_is_staff()` + `current_user_id()` (002), triggers (003), marketplace listings (004), saves/likes/enquiries (005), marketplace RLS (006), 4 storage buckets with RLS (007), seed mock (008). |
| OCR + translation research artefacts | `research/ocr-benchmark/scripts/` + `research/ocr-benchmark/results/` | Tesseract.js benchmark (Stage 1), argos translation benchmark (Stage 2), vision comparison (Stage 3), editor UI contract (Stage 4), audit schema (Stage 5). Isolated — zero touches to `apps/web/`. |

## 2. WIRED

Built components connected to a working data flow in dev.

- **HQ list → edit → PATCH → override JSON** — end-to-end roundtrip
  verified by owner 2026-12-14 (memory: project_indoniseamade_hq_product_mgmt_poc_2026_12_14).
- **Image editor → save route → image_history → restore** — chain
  resolution works. `image_history` entries persist into
  `apps/web/data/hq-product-overrides.json` and survive reload.
- **Catalogue merge** — `getMergedProducts()` in `hq-overrides.ts`
  applies override JSON on top of sealed catalogue in `lib/im-cart/mock-catalogue.ts`.
- **Publication gate** — `/api/hq-dev/.../route.ts` rejects
  `is_active=true` PATCH if resolved image_urls has no non-blank entry.
- **Audit log** — every PATCH appends to
  `apps/web/data/hq-product-audit.log.json` (currently 56 lines). Append-only.

## 3. VERIFIED

Claims tested in this session or confirmed against the live source:

- `notFound()` dev gate: `hq/products/page.tsx:35-38`, `hq/categories/page.tsx` — both evaluate `process.env.HQ_DEV_API_ENABLED === 'true'` first, then fall back to `NODE_ENV !== 'production'`. **Effect: production build of these routes returns 404.**
- Anon-only Supabase: `supabase/client.ts` + `supabase/server.ts` disable
  `persistSession`, `autoRefreshToken`, `detectSessionInUrl`. **Effect:
  there is no auth session machinery in the running app.** No service-role key is wired.
- `.env.local` contains only `NEXT_PUBLIC_SUPABASE_URL` +
  `NEXT_PUBLIC_SUPABASE_ANON_KEY`. No `SUPABASE_SERVICE_ROLE_KEY`, no
  `HQ_DEV_API_ENABLED` set. **Effect: HQ pages are reachable in dev
  because `NODE_ENV !== 'production'`, not because an env flag is set.**
- OCR baseline (Stage 1): 25 images, 100% success rate, mean 766ms,
  mean word confidence 60.71, total elapsed 19.1s on this laptop (CPU WASM).
- Translation baseline (Stage 2): 25 records, 100% translation
  success, mean 703ms per record, 3 records had brand tokens flagged
  (`ISKU`, `MALL`).
- Vision comparison (Stage 3) found a **brand-flag false negative**
  on `socket-and-drill-bit-kit-53pc-quarter-inch/1.jpg` — ISKU logo
  visible to vision read, missed by Tesseract. Flag would not have
  fired. Documented in `stage3-vision-comparison.md`.
- No `middleware.ts`, no `vercel.json`, no production deployment
  config present in repo.
- `apps/web/data/` is excluded via `.gitignore` — override JSON and
  audit log are **not tracked**, i.e. **local to this laptop**.

## 4. MISSING

What production needs that the repo does not yet contain.

### 4.1 HQ authentication boundary
- No `hq_user` or `hq_role` table. Migration 001 has `user_account` + `user_role` but no distinct HQ role separation.
- No JWT verification middleware for `/hq/*` or `/api/hq-dev/*` routes.
- Current `updated_by` is a hardcoded string `'hq-dev-ui'` + the `x-hq-dev-user` header (both trivially spoofable).
- No session issuance (login page, MFA, token refresh, logout, lockout).
- No per-permission scoping — any caller who reaches the dev endpoints has full edit power on every product.

### 4.2 Persistent storage (DB)
- `hq-product-overrides.json` (7 lines) and `hq-product-audit.log.json` (56 lines) live on the laptop filesystem. No DB table for either.
- Image files live under `apps/web/public/product-images/<slug>/` — Next.js static directory. Suitable for POC but not for a multi-user HQ (no versioning in a shared store, no CDN, no concurrent-write arbitration beyond the filename-timestamp trick).
- No equivalent Supabase Storage bucket is provisioned (migration 007 defines `listing-media` but the file is unapplied).
- No `image_analyses` table or column exists to persist Stage 4/5 OCR+translation records.

### 4.3 AI translation feature (Stages 4+5)
- No `/api/hq-dev/products/[productId]/images/analyze` endpoint.
- No `ImImageAnalysisProvider` interface or implementations.
- No `tesseract.js` or `argos-translate` dependency in `apps/web/package.json` (benchmark ran from the isolated `research/ocr-benchmark/` tree).
- No UI pane for the 3-pane editor layout described in `stage4-editor-ui-contract.md`.
- No `image_analysis` audit entry kind.

### 4.4 Audit history extension
- Current audit shape is `{ product_id, field_path, before, after, updated_by, updated_at }`. Does not yet have the `kind: 'image_analysis'` discriminant described in Stage 5.
- No retention policy. Audit log grows unbounded.

### 4.5 Failure handling
- No OCR-failure or translation-failure UI state — the analyze endpoint doesn't exist.
- No concurrent-edit guard. Two HQ users editing the same product can clobber each other because the PATCH diff uses "last write wins" against a single JSON file.
- No upload-interruption protection. If image save fails mid-rename the `<stem>-edited-<ts>` file could be partially written. (Atomic rename pattern is used for JSON but not for images.)
- No rate limiting on `/api/hq-dev/*`.

## 5. PROPOSED ARCHITECTURE

Investigation conclusions only. **No code written.**

### 5.1 HQ auth (Workstream A — still blocked)

- **Session**: Supabase Auth email+password initially, with required MFA for the HQ role (Supabase Auth supports TOTP). Service-role key never shipped to the browser.
- **Role model**: new `hq_user` row keyed to `auth.users.id`, with an enum column `hq_role IN ('owner','admin','editor','read_only')`. Owner-only grants new HQ seats.
- **Permission matrix** (proposed):

  | Action | owner | admin | editor | read_only |
  |---|:-:|:-:|:-:|:-:|
  | View product list | ✓ | ✓ | ✓ | ✓ |
  | View product detail | ✓ | ✓ | ✓ | ✓ |
  | Edit product fields | ✓ | ✓ | ✓ |   |
  | Toggle `is_active` | ✓ | ✓ |   |   |
  | Save edited image | ✓ | ✓ | ✓ |   |
  | Restore original image | ✓ | ✓ | ✓ |   |
  | Run OCR analyze | ✓ | ✓ | ✓ |   |
  | Approve translation box | ✓ | ✓ | ✓ |   |
  | Grant/revoke HQ seat | ✓ |   |   |   |
  | View KTP bucket | ✓ | ✓ |   |   |

- **Middleware**: a Next.js middleware (file to be added at `apps/web/middleware.ts`) that verifies the Supabase JWT, resolves `hq_role` from the DB, and 403s requests to `/hq/*` and `/api/hq/*` that lack the required role.
- **Logging**: every HQ action logs `hq_user_id`, IP, UA, action, product_id, timestamp into `hq_action_log` (new table).

### 5.2 Persistent storage

- **Products** remain sealed in `lib/im-cart/mock-catalogue.ts` for now; eventual migration to a `product` table (schema already drafted in migration 001 as `marketplace_listings` adjacent).
- **Overrides** move from JSON to a new `hq_product_override` table (cols: `product_id PK`, jsonb patches, `is_active`, `updated_by`, `updated_at`, `version int`). Version column enables optimistic concurrency (reject PATCH if `version` has advanced).
- **Image history** moves from `override.image_history` JSON array to a new `hq_image_history` table keyed by `(product_id, image_slot_index, saved_at)`. Row carries both current URL and original URL. Restore = row insert with `original_url` as new `url`.
- **Image files** move from `public/product-images/` to the `listing-media` Supabase Storage bucket (migration 007). Edited versions use filename convention `<listing_id>/<slot>/<saved_at_epoch>-<uuid>.<ext>`. Originals pinned read-only by tag.
- **Audit log** moves to a new `hq_audit_log` table, append-only (no UPDATE/DELETE grant), with retention policy (rotate to cold storage after 12 months).
- **OCR/translation analyses** stored in a new `hq_image_analysis` table (fields from `stage5-audit-schema.md`'s `ImImageAnalysis` + `ImImageOcrBox` types). One row per image, boxes in a jsonb column, approval state at image level.

### 5.3 AI translation workflow

Three deployment tiers, all pluggable through the Stage 4 interface:

```
interface ImImageAnalysisProvider {
  ocr(imageUrl: string): Promise<ImOcrResult>;
  translateIdToEn(text: string): Promise<ImTranslationResult>;
}
```

| Tier | OCR | Translation | Where runs | Max throughput |
|---|---|---|---|---|
| T1 Local (default) | Tesseract.js WASM | argos-translate (Python sidecar) | Vercel serverless function (Node runtime) | ~1 image/sec/invocation |
| T2 Local-vision | Tesseract.js + heuristic brand-mask | argos-translate | Same | Same |
| T3 Paid-API | Google Cloud Vision OR GPT-4V | DeepL API | External | API-limited |

Default is T1. T3 is opt-in per-request via an env flag + an owner-reviewed cost log. T2 is deferred — brand-mask heuristics have the false-negative risk Stage 3 documented.

**Workflow**:
1. Admin clicks "Analyze" on an image in the editor.
2. `POST /api/hq/.../analyze` runs the configured provider's `ocr()` on the public image URL, then `translateIdToEn()` on each detected box.
3. Server persists an `hq_image_analysis` row with `approval_status='in_review'` and one `ocr_detected` + one `translation_drafted` audit entry per box.
4. Editor renders Pane B (per Stage 4 contract) with raw ID + draft EN side-by-side.
5. Admin edits / approves / discards each box.
6. Every admin edit emits an `admin_edited` audit row (debounced on blur per Stage 5).
7. On "Save translation" button: `approval_status='approved'`, `approved_at`, `approved_by` filled. **The image file itself is not modified.** Final EN text is metadata.
8. Customer surface renders the approved EN text as an overlay or caption near the image (surface design is NOT in Task #15 scope).

### 5.4 Audit extension

Append-only. One discriminated union table or two-table split:
- Field-change rows (existing shape).
- Image-analysis rows (new Stage 5 shape).

Use the `kind` column as discriminant. Partition the table by month after 12 months of data.

### 5.5 Failure handling

| Scenario | Proposed response |
|---|---|
| OCR provider timeout / error | `hq_image_analysis` row created with `approval_status='in_review'`, `boxes=[]`, UI shows "OCR failed — try again or add text manually". Audit row `event='ocr_detected'` is NOT written; add a new `event='ocr_failed'`. |
| Translation provider error | Box created with `draft_en=''`, confidence pill red, admin forced to type EN manually. Audit row `event='translation_drafted'` written with empty `after.draft_en`. |
| Concurrent edit on same product | Optimistic-concurrency via `version` column. PATCH rejected if stale; UI shows "Another admin edited this product since you opened it. Reload?" with diff. |
| Upload interrupted mid-save | Multipart upload goes to a staging path; only moved into `listing-media/<listing_id>/…` after full-byte verification. Partial objects are TTL-deleted after 1h. |
| Audit log write failure | **Fail the request.** Never silently drop an audit row. Return 500. |
| Rogue edit discovered later | Append-only log means the before/after is always reconstructible. Restore from history row. |

## 6. COSTS

Every figure labelled by evidence class. All figures are approximate order-of-magnitude.

### 6.1 Tier 1 (Tesseract.js + argos) — VERIFIED on 25-image sample

- **CPU time**: Tesseract 19.1s + argos 17.6s = **36.7s for 25 images** = ~1.47s/image. VERIFIED (Stage 1 + Stage 2 benchmark).
- **Infra cost on Vercel serverless**: ESTIMATE. At 1.47s/image on a 1024MB Vercel function (the smallest that runs Tesseract comfortably), 25 images = ~37.5 GB-seconds. Vercel free tier is 100 GB-hours (360,000 GB-s) / month. ESTIMATE: 10,000 images/month = ~14.7k GB-s = within free tier. ASSUMPTION: cold-start of the WASM model is amortised across a warm worker; actual cold starts add ~4-8s each.
- **Model storage**: tesseract.js `ind` + `eng` traineddata ~4–8 MB each. argos `id→en` package ~100 MB (ESTIMATE from historical argos package sizes; UNKNOWN exact size on this laptop until inspected).
- **Marginal cost per analysis**: ~$0 (no per-call API fee). VERIFIED by absence of any network call.

### 6.2 Tier 3 (Google Cloud Vision + DeepL) — ESTIMATE

- **Google Cloud Vision Text Detection**: ESTIMATE US$1.50 per 1000 images after 1000-image free tier. 10,000 images/month → ~US$13.50/month.
- **DeepL API Pro**: ESTIMATE US$5.49/month base + US$0.025 per 1000 chars. Typical product image yields ~300 chars OCR → 10,000 images = 3M chars = ~US$75 + base = ~US$80/month.
- **Combined Tier 3 ESTIMATE**: ~US$95/month at 10k images; ~US$950 at 100k.

### 6.3 Supabase project — ESTIMATE

- Supabase free tier covers 500MB DB, 1GB file storage, 2GB egress. ASSUMPTION: HQ POC fits. Production needs Pro tier: US$25/month base.
- Image storage: ESTIMATE 200KB avg × 10k images = 2GB. Fits free tier; grows linearly.
- Egress: UNKNOWN until live traffic exists.

### 6.4 Developer time to production — NOT ESTIMATED

Per Claude's directive to avoid time estimates. Owner decides scope and sequence.

## 7. SECURITY RISKS

Ranked by proposed severity.

| # | Risk | Current exposure | Mitigation |
|---|---|---|---|
| 1 | No HQ auth — anyone reaching `/api/hq-dev/*` in a dev-mode deploy edits any product | HIGH if dev endpoints ever reach prod | Hard-gate route by `NODE_ENV === 'production'` server-side before rendering (**already in place for pages**; audit all `/api/hq-dev/*` similarly). Replace with Workstream A auth before prod. |
| 2 | Spoofable `updated_by` header | HIGH | Replace header read with JWT claim. |
| 3 | Override + audit JSON lives on the laptop | MEDIUM | DB migration. |
| 4 | No CSP / HSTS header | MEDIUM | Add in `next.config.mjs` headers. Strict-Transport-Security, Content-Security-Policy with explicit script/style/img sources, upgrade-insecure-requests. |
| 5 | Supabase anon key is in `.env.local` + `NEXT_PUBLIC_*` → ships to browser | ACCEPTABLE by design (anon key is public-safe when RLS is complete). Confirm RLS is applied before enabling any write path. |
| 6 | Image save path whitelist is `/^[a-z0-9][a-z0-9-/]*\.(?:jpg\|jpeg\|png)$/i` — no `..` traversal possible, but **also no MIME validation of the uploaded bytes** | MEDIUM | Validate magic-byte signature of uploaded file matches declared extension. Reject SVG, EXE, or any HTML-sniffable content. Set `Content-Disposition: attachment` + fixed Content-Type on serve. |
| 7 | KTP bucket (migration 007) is defined but not applied — if images were uploaded to a public bucket by mistake, leakage | HIGH if ever activated without staff-only policy | The `ktp_staff_read` policy in 007 is correct; enforce migration order so KTP policies land before any upload UI is wired. |
| 8 | Audit log unprotected — anyone with laptop file access can delete `hq-product-audit.log.json` and destroy history | LOW today (POC laptop) / HIGH in prod | DB append-only grants (no DELETE for HQ roles), separate owner-only role for audit maintenance. |
| 9 | Brand-flag false negatives (Stage 3) — stylized logos escape detection | Reputation/legal if customers see unlicensed brand marks | Document the limitation in HQ UI; require admin visual review before publish. Flag is advisory only (already so per Stage 4). |
| 10 | OCR provider sees image bytes — if Tier 3 cloud providers are chosen, images leave the server | MEDIUM | Owner approval per-call + cost log + data-processing agreement check. Default to T1 local. |

## 8. IMPLEMENTATION SEQUENCE

Order is a dependency graph, not a schedule.

1. **Workstream A auth** lands first — nothing else is safe without it.
   - Supabase Auth config + MFA for HQ role.
   - `hq_user` + `hq_role` tables.
   - Middleware for `/hq/*` + `/api/hq/*`.
   - Replace `x-hq-dev-user` header reads with JWT claim.

2. **DB migrations 001–008 applied** to a real Supabase project.
   - Verify RLS helpers (`current_user_is_staff`, `current_user_id`) resolve against the live JWT.
   - KTP policies land before any upload UI.

3. **HQ override persistence**: `hq_product_override` + `hq_audit_log` + `hq_image_history` tables added. Rename `/api/hq-dev/*` → `/api/hq/*`. JSON files become import-once backfill, then archive.

4. **Image storage migration**: images move to `listing-media` bucket. Code reads `image_urls` as bucket paths or signed URLs. Keep `public/product-images/` as read-only fallback during cutover.

5. **AI translation feature — Stages 4+5 build**:
   - `ImImageAnalysisProvider` interface + T1 `TesseractArgosProvider` impl.
   - `/api/hq/products/[productId]/images/analyze` endpoint.
   - `hq_image_analysis` table.
   - Editor Pane A/B/C UI per Stage 4 contract.
   - Audit `kind: 'image_analysis'` rows per Stage 5.
   - Zero-confidence warning + manual-review workflow.

6. **Vision upgrade path** (optional): T3 provider impl + cost log + per-call owner approval + data-processing-agreement review.

7. **Hardening**: CSP, HSTS, rate limiting, concurrent-edit optimistic lock, magic-byte MIME validation, audit retention policy.

8. **Customer surface render** of approved translations (OUT OF Task #15 scope; separate spec).

## 9. OWNER DECISIONS REQUIRED

Points where the investigation cannot proceed without an owner choice.

1. **Production OCR engine** — T1 Tesseract.js (free, good enough for review-first) vs T3 cloud (better accuracy, ongoing cost). Stage 3 recommends: T1 for MVP, T3 only for bulk re-OCR.
2. **Production translation engine** — argos (free, draft-quality only) vs DeepL (paid, publishable-draft quality). Stage 2 shows argos fails on noisy OCR input.
3. **Which Supabase project** — the migration files repeatedly state they are "unapplied" until the owner confirms the real project. A production Supabase project reference is still missing from the repo.
4. **HQ role granularity** — the 4-role matrix in §5.1 is proposed; owner may want more or fewer roles.
5. **Audit retention** — how long before cold-storage rotation? Legal counsel input may be needed.
6. **Tier 3 opt-in gating** — is per-call cost-log + owner approval sufficient, or should a monthly budget cap enforce a hard stop?
7. **Image storage cutover plan** — big-bang move to Supabase Storage, or dual-write for a cutover window?
8. **Ownership of `hq_action_log` + audit tables** — same HQ roles, or a separate compliance role?

## 10. BLOCKED

Items that cannot proceed until external dependencies land.

- Any production deployment of HQ or AI-translation features: blocked on §44 v1.5 Activation.
- Any DB write path: blocked on Workstream A auth + Supabase project confirmation.
- Image storage migration: blocked on Supabase project confirmation + bucket creation (via migration 007 apply).
- Tier 3 provider activation: blocked on owner approval + DPA review + budget decision.
- Customer surface rendering of approved translations: blocked on Stage 4/5 build completing.

## 11. NOT EXECUTED

Explicit confirmation of the owner's investigation-only boundaries.

- **No source files in `apps/web/` were modified** during this
  investigation. Only `research/ocr-benchmark/results/` files were
  written (this report is one of them).
- **No new DB migrations were authored.**
- **No changes to Supabase configuration.**
- **No new storage buckets created.**
- **No authentication / authorisation code added.**
- **No changes to any image, product record, catalogue entry, price,
  stock figure, or audit log.**
- **No new npm or Python packages installed.** (argos + tesseract.js
  were installed earlier in the session for the Stage 1–2 benchmark
  inside the isolated `research/ocr-benchmark/.venv/` + per-folder
  `node_modules` — outside `apps/web/`.)
- **No git commits made during this investigation.**
- **No pushes, remote branches, or PRs created.**
- **No paid APIs called** (Google Cloud Vision, DeepL, Anthropic API
  for image analysis). Stage 3 vision comparison was performed by
  Claude reading the files in this conversation — no third-party
  vision API was invoked.
- **No production deployments triggered.**

Report ends here per owner instruction *"Stop after presenting the
report. Do not automatically continue into implementation."*
