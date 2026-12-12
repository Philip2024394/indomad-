# Implementation Sequence — Seller Registration & Paid Catalogue

**Status:** PROPOSED — NOT YET AUTHORISED TO BEGIN
**Prepared:** 2026-12-12
**Prepared by:** Claude (engineering assistant), at founder instruction 2026-12-12
**Governed by:** `44-v1.5-amendment.md`, `f-decisions-f19-fnew56-fnew63.md`, `counsel-engagement-brief.md`.

> This document specifies the order of implementation phases **after** every item in §44.F of the amendment is satisfied. Nothing below is authorised to begin now. Each phase names the exact gate (signed F-decision + counsel section) that must be satisfied for that phase to start.

---

## Preconditions (unchanged from §44.F of the amendment)

Implementation cannot start until **all of**:

1. §44 v1.5 amendment signed by founder.
2. F19, Fnew56, Fnew57, Fnew58, Fnew59, Fnew60, Fnew61, Fnew62, Fnew63 — all nine signed.
3. Counsel engagement brief sections A–F — all six returned in writing.
4. Phase 0 validation sprint budget released.
5. Legal entity-of-record for payments established (per counsel §E).

If any single precondition is unmet, **no implementation phase below may begin**.

---

## Guiding rules for every phase

- **No fabrication.** No product record, catalogue record, seller record, price or review may contain invented content.
- **No conflation.** Catalogue-purchase revenue, 15% sourcing fee, Standard paid-tier, and Bespoke paid-tier remain four separately ledgered mechanisms (§44.F.6).
- **Preserve the lanyard.** The current mock catalogue + lanyard product listing is untouched by any phase below. It is replaced only when real seller-uploaded products with approved catalogues exist and the founder explicitly retires the mock entries.
- **Server-authoritative always.** No trust in client-side identity, payment status or entitlement claim.
- **Gate check before every phase.** The engineering workbook must contain evidence that the preconditions + the phase's named gates are satisfied before the first commit of that phase.
- **BUILT / WIRED / VERIFIED / REMAINING / BLOCKED** reporting at the end of every phase.

---

## Phase A — Schema & storage scaffolding

**Gate:** §44 v1.5 signed · F19/Fnew56/Fnew57/Fnew58/Fnew59/Fnew60/Fnew61/Fnew62/Fnew63 all signed · Counsel §A + §D + §E returned · Phase 0 budget released · Legal entity live.

**Inputs:**
- Blueprint §17 table list (32 tables currently; this phase adds the net tables below).
- Supabase (or chosen host) project provisioned, private storage buckets reserved.
- Counsel-approved KTP retention period.

**New tables (indicative):**
- `seller_account` — internal identity, verification status, retention clocks.
- `seller_identity_document` — KTP references; file is in private bucket, not in a public URL.
- `seller_address` — structured address + optional coordinates.
- `seller_public_reference` — product-id → random public reference; unique index.
- `seller_product` — individual product submission state (draft / submitted / approved / rejected / suspended).
- `catalogue` — catalogue identity, seller owner, approval state.
- `catalogue_version` — immutable editions; each sale is against a specific version.
- `catalogue_purchase` — buyer × catalogue_version entitlements with ledger.
- `catalogue_download_event` — append-only download log.
- `catalogue_takedown_notice` — intake + response.
- `payment_transaction` — provider-of-record payment facts + webhook idempotency key.
- `admin_audit_event` — append-only admin action log (KTP views, approvals, takedowns, role changes, price-config changes).

**Storage:**
- Private bucket `seller-identity` — KTP only. Zero public access. Signed URL only to `admin_superuser` role after second-admin approval.
- Private bucket `seller-catalogue-pdf` — full PDFs. Signed URL only to entitled buyer on confirmed webhook.
- Public bucket `seller-catalogue-preview` — cover + contents + 2 sample pages (generated at approval time, immutable).

**Outputs:**
- Schema migration files (not yet applied to production).
- Storage policy definitions (not yet activated).

**Verification (completes the phase):**
- `pnpm typecheck + lint + test` green.
- Local-only end-to-end test against sandbox Supabase: no production DB write.
- Row-level security policies tested for every table — verifier cannot write a seller record, seller cannot read another seller's records, buyer cannot read any seller identity.
- Audit-log append-only behaviour tested.

---

## Phase B — Authentication, session, sign-out

**Gate:** Phase A complete · Fnew62 signed · §44.D.4 effective.

**Inputs:**
- Chosen session persistence (cookie, TTL, pin rules).
- Session architecture section added to blueprint §34.

**Builds:**
- `POST /api/auth/sign-in` (seller + buyer flows).
- `POST /api/auth/sign-out`.
- Side-drawer door-icon component (confirmation container: Sign Out / Cancel).
- Post-sign-out drawer Sign In link.
- Per-device session store; "Sign out everywhere" secondary action.
- Admin session with shorter absolute cap.

**Verification:**
- Session survives browser restart on desktop + mobile + tablet.
- Sign-out confirmation cannot be bypassed on single-click.
- Admin re-auth required for KTP view.
- Stolen-cookie replay prevented by IP + user-agent pin + privileged-action rotation.
- Lint + typecheck + tests green.

---

## Phase C — Seller registration + KTP intake

**Gate:** Phase B complete · Fnew57 signed · Counsel §A findings reflected in consent copy + retention.

**Builds:**
- `GET /sell` landing route (§44.D.2 CTA target).
- Registration popup/route (responsive).
- Google Maps Places Autocomplete integration (if founder opts in; otherwise manual-only).
- "Use my location" + "Enter address manually" paths.
- KTP front + back private upload (admin-only visibility).
- Explicit consent screen in Bahasa Indonesia + English (counsel-approved copy).
- Verification status rendering: Registration Incomplete / Submitted / Verification Pending / Verified / Rejected / Additional Information Required / Suspended.
- Seller dashboard shell (read-only).

**Verification:**
- KTP upload blocked for non-Indonesian sellers in v1 (per Fnew57 default E).
- Unverified seller cannot publish a product.
- Admin audit-log entry generated for every KTP view.
- Signed URL to raw KTP requires second-admin approval; direct bucket access returns 403.
- Retention clock starts on upload.
- Consent capture is auditable (timestamp + exact text version).

---

## Phase D — Individual product uploads + public reference generator

**Gate:** Phase C complete · Fnew59 signed · F19 unsealed narrow.

**Builds:**
- `POST /api/seller/product` submission.
- Seller dashboard product management.
- Admin product-approval queue (role `catalogue_reviewer`).
- Public reference generator: random 32-bit int, uniqueness-checked, stable per product.
- `GET /find-products` listing extended to include real approved products alongside the preserved mock entries.
- `GET /find-products/:id` detail extended with `Seller #<n>` display.

**Verification:**
- Multiple products from same seller receive different, non-sequential references.
- No API response adjacent to a seller identifier leaks the mapping.
- Deleted-and-recreated product receives a new reference.
- Public product URL does not contain or hash the internal seller id.
- Rejected product cannot be published.
- Mock catalogue entries and lanyard remain untouched.

---

## Phase E — PDF catalogue upload + preview + storage

**Gate:** Phase D complete · Fnew61 signed · Counsel §D warranty wording in place.

**Builds:**
- `POST /api/seller/catalogue` with warranty + indemnity sign step.
- Malware scan + MIME + size cap.
- Admin catalogue-review queue.
- Preview page generator: cover + contents (if detected) + 2 randomised sample pages. Preview stored immutably in public bucket.
- Content-hash check prevents re-upload of rejected catalogue unchanged.
- Catalogue version lifecycle: new edition = new approval + new entitlement row.

**Verification:**
- Rejected catalogue cannot be associated with products.
- Previously purchased edition remains downloadable after a new edition is approved.
- Buyer cannot reconstruct the full PDF from preview pages.
- Preview generator is deterministic per edition (same inputs → same preview).
- Content hash mismatch logged.

---

## Phase F — Payment rail + purchase + entitlement + download

**Gate:** Phase E complete · Fnew56 + Fnew58 signed · Counsel §B + §E findings in place · Legal entity + VAT/GST registration where required.

**Builds:**
- `POST /api/catalogue/:id/purchase` initiating provider-hosted payment element.
- Provider webhook listener with idempotency.
- Server-side payment verification before entitlement grant.
- `GET /api/catalogue/:id/download` entitled-only, short-lived signed URL.
- Repeat downloads allowed for the entitled edition (no re-payment).
- Buyer account view listing purchased catalogues.
- Pre-purchase disclosure block with counsel-approved waiver-of-withdrawal wording where required.
- VAT/GST calculation + invoice emission.

**Verification:**
- No entitlement granted on client-side success only.
- Idempotent webhook — replaying the same webhook does not grant a second entitlement.
- Unentitled buyer cannot access the signed download URL.
- Entitled buyer can re-download; 7th redownload still works.
- Chargeback-defence document bundle generated per transaction.
- Catalogue-purchase ledger is strictly separate from the 15% sourcing-fee display.
- The existing WhatsApp enquiry route is unchanged.

---

## Phase G — Admin controls + audit + takedown

**Gate:** Phase F complete · Fnew60 signed · Fnew63 signed · Counsel §F findings in place.

**Builds:**
- Admin role model: `admin_superuser`, `verifier`, `catalogue_reviewer`.
- Role-assignment UI (superuser only).
- Verifier UI: pending KTP queue, verify / reject / request-more-info.
- Reviewer UI: pending catalogue queue, approve / reject / suspend.
- Takedown intake form (admin + third-party notice paths).
- Appeal path for sellers.
- Audit log viewer (append-only, filterable).
- Price-config change surface (superuser only, audit-logged).

**Verification:**
- Non-superuser cannot assign a role.
- Verifier cannot approve a catalogue.
- Reviewer cannot view a KTP without second-admin approval.
- Every KTP view, approval, takedown, role-change, price-change produces an audit row.
- Taken-down catalogue is hidden from public listings within one request cycle.
- Buyers who already purchased retain access unless counsel-advised revocation is explicitly applied (and service-recovery credit issued).

---

## Phase H — Acceptance test pass (founder spec §19)

**Gate:** Phases A–G complete.

**Scope:**
- Every scenario in §19 of the founder spec, run end-to-end on a staging environment.
- Security + access-control tests:
  - KTP cannot be reached by direct storage URL manipulation.
  - Public Seller reference cannot be reverse-mapped from any public API/page/metadata/sitemap.
  - Payment cannot be forged client-side.
  - Entitlement cannot be forged client-side.
  - Admin role boundaries are enforced.
  - Audit log cannot be tampered with.
- Separation-of-concerns audit:
  - Catalogue revenue line never appears in a WhatsApp enquiry message.
  - 15% sourcing fee never appears in a catalogue purchase receipt.
  - Four revenue mechanisms produce four separate ledger reports.
- Regression on the existing feature set:
  - Lanyard listing still renders with its indicative-reference pill + caveat.
  - Existing WhatsApp enquiry message format unchanged.
  - Existing homepage carousel untouched.

**Exit:**
- All §19 scenarios pass with evidence captured.
- Counsel receives a pre-launch review of the live surfaces before public launch (final clearance step).
- Founder signs off on launch.

---

## Phase I — Public launch

**Gate:** Phase H complete · Counsel pre-launch clearance · Founder sign-off.

**Scope:**
- Open the SELL CTA in the production directory header.
- Open catalogue purchase flow in production.
- Begin §44.H quarterly review clock.
- Hold Phase 0 validation sprint findings alongside first-30-day live metrics for founder review.

---

## Non-goals of this sequence

These are explicitly **not** part of the implementation sequence:

- No seller-shop or seller-storefront page.
- No seller advertising, paid ranking, featured listings, promoted carousels.
- No buyer marketing-email collection beyond existing policies.
- No non-Indonesian seller onboarding in v1 (deferred to v2 per Fnew57 default E).
- No changes to the existing 15% sourcing-fee WhatsApp message format.
- No deletion or alteration of the current lanyard listing or mock catalogue entries.
- No "Who sells this?" affordance on any public surface.
- No batch catalogue download endpoint.

---

## Revert triggers (§44.H summary — unchanged)

This entire expansion reverts and §44 v1.4 seal is reinstated if any of the following occur:

- Public leak of a seller's internal identity on an IndoniseaMade surface.
- OJK / Kominfo enforcement action on KTP handling.
- Counsel finding that PDF copyright model is unsafe to continue.
- Chargeback rate over the Fnew58 threshold.

---

## Change log

- **2026-12-12** — Sequence drafted by Claude. Status: PROPOSED. No phase authorised to start.
