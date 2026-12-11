# Factory Lead Search — Evidence-Based Gap Report

**Status:** PROPOSED — awaiting owner review.
**Scope:** Part 1 of the 12-part brief. No Part 2–12 code to be written until the three governance items (§0) are resolved by the owner.
**Author:** Claude (Opus 4), 2026-12-11.
**Repo inspected:** `C:\Users\Victus\indoniseamade-app\` on branch `main` at commit `b867459`.
**NEX/nexapp:** out of scope and untouched per canonical repo rule.

---

## §0 — Governance flags that must be resolved before any build

These three items are blockers to Parts 2–12. None of them block Part 1 (this report).

### 0.1 — Pricing conflict with sealed Blueprint v1.3 (2026-12-11)

The commercial model you sealed six days ago defines three tiers:

| Tier | Price | Deliverable |
|---|---|---|
| Free HQ-Administered Research | £0 + 15% success fee | 1 product, HQ-led, consent-gated introductions |
| Standard Paid | £120 / £180 / £250 | 1/2/3 related products |
| Bespoke | £400+ | 4–10 unrelated/complex products |

The $9.99 Factory Lead Search is a **fourth tier below Standard Paid** with a similar deliverable shape (structured supplier leads). The blueprint states "no code/repo/deploy/supplier-contact/spend until all 48 F-decisions signed + §43.D resolved + Phase 0 passes."

**Decision required:** confirm this is an authorised fourth tier (and reconcile with Standard Paid floor), OR confirm it supersedes the Standard Paid tier, OR reject it as inconsistent with the sealed model.

### 0.2 — Supplier-consent requirement from §6.F

Blueprint §6.F requires **consent-gated supplier-contact release**, with 12-month attribution window and consent per introduction. A $9.99 purchase that releases three supplier contact records to a buyer triggers §6.F for each of those records.

**Decision required:** can the $9.99 product release ONLY supplier records where prior written consent exists (which would initially be zero, since no supplier consent records exist today), or does §6.F need a narrow carve-out for publicly-published business contact details (and who owns that carve-out legally)?

### 0.3 — Phase 0 gate from Blueprint §43.B

The blueprint is explicit: no code or spend until Phase 0 passes. Phase 0 is not yet underway on this machine (no evidence in git log, no PT PMA, no counsel sign-off recorded).

**Decision required:** confirm whether this $9.99 product is a Phase 0 deliverable, a Phase 1+ deliverable requiring the gate to open first, or a scoped exception.

### 0.4 — "Factory lead" vs. "verified factory" distinction (your own ask)

You wrote: *"I would also keep the distinction between a factory lead and a verified factory very clear."* The schema's `evidence_tier` enum (L0–L5) and `verification_status` enum already support this. The product page copy, PDF export and customer email must never imply inspection or endorsement beyond the evidence tier recorded. This is a build-time constraint, not a governance blocker.

---

## §1 — What already exists in this repo (positive findings)

### 1.1 Database SCHEMA is present (source-only, not wired)

Location: `packages/db/migrations/`

- `001_schema.sql` — **29 tables, PostgreSQL 15+/Supabase target**. Covers the exact primitives this product needs:
  - `supplier`, `supplier_contact`, `supplier_classification` (10 compulsory §9.C fields), `supplier_evidence` (L0–L5 tier), `supplier_introduction`, `introduction_consent`
  - `free_research_task` (7-state state machine: `RECEIVED` → `AWAITING_REVIEW` → `ASSIGNED` → `RESEARCHING` → `AWAITING_APPROVAL` → `READY_TO_SEND` → `SENT`)
  - `enquiry`, `fee_invoice`, `fee_transaction`, `service_recovery_credit`, `capacity_envelope`
  - `user_account`, `user_profile`, `user_role`, `user_session`, `mfa_factor`
  - `staff_role` enum: `FOUNDER | COUNTRY_LEAD | SENIOR_RESEARCHER | RESEARCHER | QA | FINANCE | SUPPORT`
  - `supplier_type` enum: `MANUFACTURER | WORKSHOP | TRADER | DISTRIBUTOR | AGENT | MARKETPLACE_SELLER`
  - `pipeline_type` enum: `FREE_HQ | PAID_STANDARD | PAID_BESPOKE`
- `002_rls.sql` — row-level security policies (buyer/supplier/staff separation)
- `003_triggers.sql` — timestamp + state validation + computed-field triggers

**Explicit disclaimer** at `packages/db/src/index.ts:1-27`:
> "Source-only package that ships the Phase 1 SQL schema … intentionally provides NO runtime client — the local foundation never opens a Supabase connection."

**Implication for Factory Lead Search:** the data model exists on disk. A new $9.99 tier does **not** need new tables if we extend `pipeline_type` (e.g. `PAID_LEAD_SEARCH`) and reuse `enquiry` + `free_research_task` + `supplier_introduction` + `fee_invoice`. **Any new tables require explicit justification against the §17.E Table Justification Register in the blueprint.**

### 1.2 Zod types + domain validators exist

Location: `packages/domain/src/index.ts`

- `SupplierTypeSchema`, `SupplierClassificationSchema`, `FreeResearchTaskSchema`, `FreeHqStateSchema`, plus `isClassificationComplete()` guard for the 10 compulsory classification fields.
- Type layer mirrors the SQL schema one-to-one.

### 1.3 i18n infrastructure is complete

- `apps/web/src/i18n/dictionaries/{en,id}.ts` — EN source-of-truth + ID draft. No Factory Lead Search strings exist yet (expected).
- Server-reader `getLocale()`, provider `<LocaleProvider>`, hook `useT()` already working.

### 1.4 Dev-stub API pattern is in place

- 7 API routes under `apps/web/src/app/api/*`: `quotation-submit`, `delivery-enquiry-submit`, `services-enquiry-submit`, `supervision-enquiry-submit`, `supplier-register`, `preview-submit`, `set-locale`.
- All submission stubs: accept Zod-validated input → log redacted summary → return `{ ok: true, enquiryId: '*_dev_...' }` → **return 503 in production** via `NODE_ENV` gate.
- Same pattern can host `/api/lead-search/submit`, `/api/lead-search/status`, `/api/lead-search/download` once wiring exists.

### 1.5 Config placeholder system exists

- `packages/config/src/index.ts` — commercial config keys declared as **BETA_PLACEHOLDER_UNSIGNED**, including `FREE_TIER_SUCCESS_FEE_PCT`, `STANDARD_PRICE_1_PRODUCT_GBP`, `AI_RESEARCH_AID_ENABLED`, `FEE_PAYMENT_PROVIDER_UK`, `FEE_PAYMENT_PROVIDER_INTL`, `ATTACHMENT_MAX_MB`, `ATTACHMENT_MAX_COUNT`.
- Values are never read at runtime; the placeholder schema is the owner's switchboard for signing values in later.

### 1.6 Testing infrastructure

- Vitest + jsdom + React Testing Library configured per workspace. `turbo run test` runs all packages. 7/7 tests currently pass (per 2026-12-11 memory).
- **No Playwright/Cypress** — E2E tests do not exist.

### 1.7 Site surface

12 pages live under `apps/web/src/app/**/page.tsx`: `/`, `/who-we-are`, `/our-expertise`, `/who-we-serve`, `/services`, `/suppliers`, `/find-products`, `/connect-suppliers`, `/secure-trade`, `/global-delivery`, `/container-supervision`, `/request-quotation`. All server-rendered, all localised, all with SEO metadata + breadcrumb JSON-LD.

---

## §2 — What is NOT present in this repo (the real gap list)

Each gap below is **evidence-backed** (no runtime client, no dependency in `package.json`, no files found). In priority order:

### 2.1 No database runtime connection

- `packages/db/` ships SQL files only. Zero `@supabase/supabase-js`, zero `drizzle-orm`, zero `prisma`, zero `pg`, zero `postgres.js`.
- Every API route returns `{ ok: true, enquiryId: 'quo_dev_<rand>' }` in dev and `503` in prod.
- **Blocker for:** every persistence requirement in Parts 2, 3, 4, 5, 7, 10, 11.

### 2.2 No authentication / customer identity

- No NextAuth, Clerk, Lucia, Supabase Auth, Iron Session, or custom cookie session.
- `middleware.ts` only sets the `im_lang` i18n cookie — no user-identity cookie or route guard.
- `user_account`, `user_profile`, `user_session`, `mfa_factor` tables exist in schema, not wired.
- **Blocker for:** Part 3 "persistence across sessions/devices", Part 11 server-side ownership checks.
- **Specifically affecting the persistence requirement you emphasised:** cross-device persistence without authenticated identity would require either (a) a signed token the customer pastes between devices, or (b) email-link resumption. Both are UX compromises. Full auth is the correct path.

### 2.3 No payment infrastructure

- No `stripe`, `@stripe/react-stripe-js`, `paypal`, `paddle`, `square`, `lemon-squeezy`, `braintree`.
- `fee_invoice` + `fee_transaction` tables exist in schema. No payment provider is wired.
- Config keys `FEE_PAYMENT_PROVIDER_UK` / `FEE_PAYMENT_PROVIDER_INTL` are placeholders.
- **Blocker for:** Part 2 "$9.99", Part 11 payment verification, Part 12 payment scenarios.

### 2.4 No email / notification infrastructure

- No `resend`, `sendgrid`, `nodemailer`, `ses`, `postmark`, `mailgun`.
- Every API stub explicitly says "do NOT email anyone".
- **Blocker for:** Part 2 Scenario C email, Part 4 PDF delivery, Part 5 HQ notifications, Part 12 reminder on 48h deadline.

### 2.5 No admin / HQ interface

- No `/admin` or `/hq` route anywhere in the app tree.
- No route guard by `staff_role`.
- `free_research_task` exists in schema, nowhere assigned, researched, reviewed or approved.
- **Blocker for:** Part 5 entire scope, Part 6 research dashboard, Part 9 agent oversight.

### 2.6 No file upload / object storage

- No `@aws-sdk/client-s3`, `@vercel/blob`, `@supabase/storage-js`, `uploadthing`.
- Current images are static assets under `apps/web/public/brand/` (11 PNGs).
- API stubs accept `documentsNote` text only; no `multipart/form-data` handling anywhere.
- **Blocker for:** Part 2 "reference images", Part 4 PDF file delivery, Part 8 supplier images.

### 2.7 No PDF / CSV generation

- No `@react-pdf/renderer`, `pdfkit`, `pdfmake`, `puppeteer`, `playwright` (installed), `papaparse`, `fast-csv`.
- **Blocker for:** Part 4 download functionality, Part 12 download scenarios.

### 2.8 No LLM / research-agent / background-worker infrastructure

- No `@anthropic-ai/sdk`, `openai`, `@google/generative-ai`.
- No `bullmq`, `bull`, `inngest`, `trigger.dev`, `agenda`, `node-cron`.
- Config key `AI_RESEARCH_AID_ENABLED` is an unsigned placeholder.
- **Blocker for:** Part 6 nationwide research, Part 9 agent workflow, Part 12 research scenarios.

### 2.9 No supplier records exist in any store

- Zero suppliers today — not in SQL seed files, not in any JSON fixture, not in any mock array. The schema is empty even conceptually.
- **Direct consequence:** every customer buying the $9.99 product on day 1 falls into Scenario C (48-hour research) because the database contains nothing to match. This is an operational reality to confront before any public launch.

### 2.10 No E2E testing

- Vitest unit tests exist. Playwright/Cypress do not.
- **Blocker for:** Part 12 "payment failed scenario", "another-device scenario", "customer cannot access another customer's search" — these are end-to-end flows that unit tests cannot verify.

---

## §3 — Cross-mapping: brief parts → gap items

| Brief Part | Hard dependency on gap items |
|---|---|
| Part 2 Customer search + $9.99 | 2.1, 2.2, 2.3, 2.6, 2.9 |
| Part 3 Persistent flip container | 2.1, 2.2 (cross-device requires auth) |
| Part 4 Results + download | 2.1, 2.6, 2.7 |
| Part 5 HQ notifications + queue | 2.1, 2.2, 2.4, 2.5 |
| Part 6 Nationwide research | 2.1, 2.5, 2.8, 2.9 |
| Part 7 Supplier DB structure | 2.1 (schema exists on disk, needs to run) |
| Part 8 Supplier images + AI labelling | 2.1, 2.6, 2.8 (for illustrative generation) |
| Part 9 Research agents | 2.1, 2.5, 2.8 |
| Part 10 Matching engine | 2.1, 2.9 |
| Part 11 Security + payment | 2.1, 2.2, 2.3 |
| Part 12 Acceptance tests | 2.10 |

**Takeaway:** 2.1 (no DB client) + 2.2 (no auth) are the two foundations blocking everything else. These need to land before any Part 2–12 work can report `WIRED` or `VERIFIED`.

---

## §4 — Recommended implementation cycles (PROPOSED, not approved)

Each cycle is sized to report BUILT / WIRED / VERIFIED at the end and not stall in planning. Owner approval required before Cycle 1 starts.

**Prerequisites (owner, not Claude):**
- Resolve §0.1, §0.2, §0.3 governance decisions.
- Provision an isolated Supabase project for IndonesianMade (not NEX). Cost + ownership confirmed.
- Provision Stripe (test mode), Resend (test mode), one object-storage bucket. Credentials stored in `.env.local`.
- Confirm IndonesianMade PT PMA / legal entity status and §6.F carve-out stance in writing.

**Cycle 1 — Foundations wired (no product features yet).**
- Add `@supabase/supabase-js` + a thin typed client (`packages/db-client`).
- Run `001_schema.sql` → `002_rls.sql` → `003_triggers.sql` against the isolated Supabase project.
- Add Supabase Auth (email magic-link) OR NextAuth + email provider. One choice, signed by owner.
- Replace one dev stub (`/api/quotation-submit`) with a real insert into `enquiry` as a wiring proof.
- Deliverable: a signed-in user submits the existing quotation form and we can SELECT the row from the enquiry table. Nothing user-facing changes visually.
- NOT EXECUTED: production migrations, DNS, public-facing changes, any new product UI.

**Cycle 2 — Factory Lead Search minimal end-to-end (empty DB).**
- Add `/find-leads` (naming placeholder — rename per owner) page with a Zod-validated form.
- Add `/api/lead-search/submit` that validates, computes match count, persists `enquiry` with `pipeline_type = 'PAID_LEAD_SEARCH'` (new enum value, if owner approves adding it).
- Match engine stub that returns ZERO leads (DB is empty — Scenario C every time).
- Trigger `free_research_task` insert with 48h deadline.
- Email customer a confirmation (Resend test mode, test inbox only).
- Deliverable: a submission creates one enquiry row, one task row, one test email.
- NOT EXECUTED: payment, HQ UI, PDF, cross-device persistence.

**Cycle 3 — Payment + payment gate.**
- Stripe test-mode checkout session for $9.99.
- Server-side payment-intent verification before the form is marked as submitted.
- Refund / credit handling (service-recovery credits per blueprint).
- Scenario B handling: partial fulfilment rule signed by owner (hold, capture, or part-refund).
- Deliverable: a successful test-mode checkout creates a `fee_invoice` row + enquiry; a failed checkout does not.

**Cycle 4 — Persistent flip container.**
- Session-attached search history (requires Cycle 1 auth).
- Server-rendered search container reads most-recent-active search for the signed-in user.
- Explicit "Close Search" updates `closed_at` timestamp.
- Cross-device test: sign in on device A, submit; sign in on device B, see state.
- Deliverable: Part 3 persistence passes the 10 customer scenarios in Part 12.

**Cycle 5 — HQ research queue (staff-only).**
- `/hq` admin route behind `staff_role` guard.
- Queue views: NEW / ASSIGNED / IN_PROGRESS / AWAITING_REVIEW / COMPLETED / OVERDUE.
- Researcher entry form for supplier findings + L0–L5 evidence tier + source URL.
- Approve → inserts `supplier_introduction` + triggers customer email.
- Deliverable: Part 5 end-to-end with one real staff user.

**Cycle 6 — Results, PDF/CSV, download security.**
- Signed, time-limited download URLs.
- `@react-pdf/renderer` for branded PDF. `papaparse` for CSV.
- "Factory lead, not verified factory" disclaimer on every PDF.
- Deliverable: Part 4 end-to-end, including mobile/tablet/desktop download verification.

**Cycle 7 — Nationwide research programme.**
- Agent orchestration (likely `@anthropic-ai/sdk` with explicit per-batch cost budgets signed by owner).
- Research task → candidate supplier records → HQ review queue → never auto-published as VERIFIED.
- Coverage dashboard: records by province + category.
- Deliverable: Part 6 + Part 9 + evidence-based supplier count by category/province.

**Cycle 8 — Supplier images + AI-illustrative labelling.**
- Upload pipeline for genuine factory photos.
- AI-illustrative generation gated behind an explicit `source = 'illustrative'` field that is rendered as a prominent label on every customer-facing surface.
- Deliverable: Part 8 compliance.

**Cycle 9 — Acceptance testing (Playwright).**
- All 18 customer scenarios + 10 HQ scenarios + 6 research scenarios in Part 12.
- No scenario is checkable without the preceding cycles landing.

---

## §5 — Reporting template for every cycle

```
BUILT         — files created, lines added
WIRED         — DB tables written, APIs reachable, real services called (test mode)
VERIFIED      — tests passing with evidence (test IDs, screenshots, DB query output)
RESEARCHED    — suppliers discovered, with stored-record counts (if applicable)
REMAINING     — what's still to do inside this cycle
BLOCKED       — owner decisions, external credentials, legal sign-offs
NOT EXECUTED  — production migrations, external supplier contact, DNS, deployment,
                payment-live-mode, data purchases — never without owner sign-off
```

---

## §6 — Owner's additional points, acknowledged

1. **Prefer small-evidenced database over large unverified directory.** This maps directly to `supplier_evidence.tier` (L0–L5) gating what's publishable. Agents must default to lowest tier until promoted by an HQ-approved reviewer.
2. **48-hour deadline is an operational commitment.** The schema has `free_research_task.deadline_at`; we need an email reminder cron + an "overdue" queue view. If a deadline is going to be missed, the customer receives an honest update *before* the deadline, never silence or fabricated leads.
3. **Factory-lead vs. verified-factory distinction.** Must appear on every customer surface: search container, PDF, CSV, email, supplier card. The schema supports this; the UX wording needs owner sign-off.

---

## §7 — What this report does NOT do

- It does not propose new tables beyond what the blueprint already approved. If the $9.99 tier requires new columns (e.g. `pipeline_type = 'PAID_LEAD_SEARCH'`), that is a blueprint §17.E Table Justification Register amendment requiring owner approval, not a Claude-initiated schema change.
- It does not claim any part of the system is already working. Everything beyond schema + i18n + static site is absent.
- It does not commit, push, migrate, deploy, spend, or contact suppliers.
- It does not touch NEX / `C:/Users/Victus/nexapp`.

---

## REPORTING ENVELOPE

**BUILT** — one file: `docs/factory-lead-search/gap-report.md` (this document).
**WIRED** — nothing. This is a report, not code.
**VERIFIED** — all evidence citations are to files that exist in the repo at commit `b867459`. No fabricated findings.
**RESEARCHED** — n/a this cycle (no supplier research performed; waiting on §0 governance).
**REMAINING** — owner decisions on §0.1, §0.2, §0.3; signing of Phase 0 gate; provisioning of external services (Supabase, Stripe, Resend, storage); then Cycle 1.
**BLOCKED** — §0.1 pricing conflict, §0.2 supplier-consent carve-out, §0.3 Phase 0 lift, Phase 0 budget, PT PMA status, counsel sign-off on V1–V18, §43.D 1/3/7.
**NOT EXECUTED** — no code written for Parts 2–12; no migrations applied; no external services provisioned; no commits; no deploys; no supplier contact; no spend; no NEX impact.
