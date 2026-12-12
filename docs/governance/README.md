# IndoniseaMade Governance Package — Seller Registration & Paid Catalogue

**Status: PROPOSED — NOTHING SIGNED, NOTHING IMPLEMENTED**
**Created: 2026-12-12**
**Prepared by:** Claude (engineering assistant), at founder instruction 2026-12-12.

---

## What this folder contains

Four governance documents that together authorise (or decline to authorise) the seller-registration + paid-catalogue expansion of IndoniseaMade. None of them is a code change. None of them has been signed. Nothing in the application has moved.

| # | File | Purpose |
|---|---|---|
| 1 | [`44-v1.5-amendment.md`](./44-v1.5-amendment.md) | Blueprint §44 amendment that, on founder signature, conditionally opens the §44.D UX + §44.E route prohibitions for the new workstream. |
| 2 | [`f-decisions-f19-fnew56-fnew63.md`](./f-decisions-f19-fnew56-fnew63.md) | The nine F-decisions (F19 unseal + Fnew56–Fnew63) each with statement, options, recommended default, risks, dependencies and a sign-off field. |
| 3 | [`counsel-engagement-brief.md`](./counsel-engagement-brief.md) | Brief for Indonesian counsel + buyer-jurisdiction counsel covering PDP Law UU27/2022, consumer protection on digital goods, seller-reference obfuscation, PDF copyright, payment rail, and takedown jurisdictional model. Six sections A–F. |
| 4 | [`implementation-sequence.md`](./implementation-sequence.md) | Phased build order (A → I) for after approval lands. Each phase names the exact gate (signed F-decision + counsel section) that must be satisfied before it may start. |

---

## What this folder does **not** do

- Not a code change. No files in `apps/`, `packages/`, or any migration folder are touched.
- Not approval. Every file is explicitly `PROPOSED` in its header and sign-off block. The seal in blueprint §44 v1.4 is unchanged until the founder signs the amendment.
- Not a commitment to implement. The founder may read these documents and decide not to proceed; in that case the seal remains and this folder becomes archival record of the option having been considered and declined.
- Not a counsel engagement. The counsel brief is drafted but not yet sent. The founder chooses the counsel and the engagement date.

---

## Preservation note — lanyard + mock catalogue

The founder's 2026-12-12 instruction preserves the existing product-directory + lanyard work. This governance package:

- does **not** modify `apps/web/src/lib/im-cart/mock-catalogue.ts`,
- does **not** modify `apps/web/src/app/find-products/page.tsx`,
- does **not** modify `apps/web/src/app/find-products/[productId]/_product-page-client.tsx`,
- does **not** revert, commit, push or deploy anything.

The in-progress lanyard verification tasks (listing-page iteration + product-detail `price_note`) remain paused in the task list, with a note that resumption requires fresh founder authorisation. Current working-tree state:

- 30/30 vitest tests green.
- Typecheck fix (locale narrowing on `find-products/page.tsx`) applied — green.
- Lint has one pending error (two literal `"` characters inside the §44 caveat paragraph, line 147). No further edit attempted after the founder interrupt.
- Nothing committed. Nothing pushed.

Those files will not be touched by any phase of the implementation sequence either, until the founder explicitly retires the mock entries once real approved catalogues exist (per `implementation-sequence.md` Phase D).

---

## Sign-off tracker

Two separate signature points. The amendment Sign-off block **adopts** the amended §44 text. The **Activation Certificate** (Appendix A of the amendment) is the single authoritative moment at which implementation becomes authorised — it is countersigned on a later date than the amendment Sign-off, after every precondition below has been verified.

### Stage 1 — Adopt the amended §44 text

| Artefact | Signed? | Date | Notes |
|---|---|---|---|
| `44-v1.5-amendment.md` §8 Sign-off block | ☐ | — | Adopts the amended text; does **not** activate implementation. |

### Stage 2 — Precondition completion

Every row must be independently verified and ticked before the Activation Certificate can be countersigned.

| Artefact | Signed? | Date | Notes |
|---|---|---|---|
| F19 unseal (narrow) | ☐ | — | — |
| Fnew56 — Pricing model | ☐ | — | Counsel §B required. |
| Fnew57 — Identity collection (KTP) | ☐ | — | Counsel §A required. |
| Fnew58 — Payment rail | ☐ | — | Counsel §E required. |
| Fnew59 — Random public-reference | ☐ | — | — |
| Fnew60 — Admin SOP + roles | ☐ | — | Counsel §A retention input required. |
| Fnew61 — PDF licensing + gate | ☐ | — | Counsel §D required. |
| Fnew62 — Persistent session + sign-out | ☐ | — | — |
| Fnew63 — Takedown workflow | ☐ | — | Counsel §F required. |
| Counsel engagement sent | ☐ | — | Founder names counsel. |
| Counsel §A finding received + accepted | ☐ | — | PDP Law / KTP. |
| Counsel §B finding received + accepted | ☐ | — | Consumer protection on digital goods. |
| Counsel §C finding received + accepted | ☐ | — | Seller-reference obfuscation. |
| Counsel §D finding received + accepted | ☐ | — | PDF copyright / safe-harbour. |
| Counsel §E finding received + accepted | ☐ | — | Payment rail / entity / VAT. |
| Counsel §F finding received + accepted | ☐ | — | Takedown / notice-and-takedown. |
| Phase 0 validation budget released | ☐ | — | Per blueprint §4. |
| Legal entity-of-record live | ☐ | — | Per counsel §E. |
| Working-tree baseline fingerprint re-verified | ☐ | — | Aggregate hash matches `fa1dfdf3…cc561`. |

### Stage 3 — Activation Certificate countersigned

| Artefact | Signed? | Date | Notes |
|---|---|---|---|
| Activation Certificate (Appendix A of `44-v1.5-amendment.md`) | ☐ | — | **This is the single authoritative activation of the amendment. Phase A of `implementation-sequence.md` begins only after this row is ticked and dated.** |

Only when Stage 3 is countersigned may Phase A of `implementation-sequence.md` begin. Stage 1 alone adopts the text; Stage 2 completes the preconditions; Stage 3 is the go-live trigger.

---

## How to read this folder (recommended order)

1. **This README** — scope and status.
2. **`44-v1.5-amendment.md`** — the one-page shape of what you are being asked to sign.
3. **`f-decisions-f19-fnew56-fnew63.md`** — the nine decisions, each with its recommended default. If any default is wrong, change the chosen option in the sign-off block.
4. **`counsel-engagement-brief.md`** — the questions counsel must answer. If any section is out of scope or needs revision, edit before engagement.
5. **`implementation-sequence.md`** — what gets built, in what order, under what gates. Consume last; this is downstream of the three above.

---

## BUILT / WIRED / VERIFIED / REMAINING / BLOCKED (governance package itself)

- **BUILT:** `README.md`, `44-v1.5-amendment.md` (now includes Appendix A — Activation Certificate), `f-decisions-f19-fnew56-fnew63.md`, `counsel-engagement-brief.md`, `implementation-sequence.md`, `working-tree-baseline-2026-12-12.md` — six markdown documents under `docs/governance/`.
- **WIRED:** Cross-references between the six documents are internally consistent (amendment Sign-off ↔ Stage 1 tracker · F-decisions ↔ Stage 2 tracker · counsel sections ↔ Stage 2 tracker · Activation Certificate ↔ Stage 3 tracker ↔ implementation Phase A gate). Reversion procedure §44.H names initiators, suspension list, buyer-entitlement protection, and evidence bucket. Lanyard work preservation stated in all content documents + fingerprinted in the baseline.
- **VERIFIED:** Content verified against sealed memory (F19 seal, §44.D/E prohibitions, blueprint v1.3 structure, 15% success-fee separation). Application code untouched — `apps/web/` and `packages/` not modified by this package. Working-tree aggregate hash `fa1dfdf3…cc561` recorded.
- **REMAINING:** Founder review. Stage-1 adoption signature. Counsel firm selection. Counsel findings. Phase 0 budget. Legal entity. Stage-3 Activation Certificate countersignature.
- **BLOCKED:**
  - Nothing is blocked from a governance drafting perspective — all six documents are complete drafts.
  - Everything else is blocked on the three-stage sign-off path above.

---

## Change log

- **2026-12-12 (initial)** — Package created by Claude at founder instruction. Status: PROPOSED.
- **2026-12-12 (baseline)** — Added `working-tree-baseline-2026-12-12.md` capturing aggregate hash `fa1dfdf3…cc561` over the 15 modified + 16 untracked paths of the paused engineering work.
- **2026-12-12 (tightening)** — Added Activation Certificate to the amendment as the single authoritative activation artefact. Expanded §44.H into a reversion procedure. Restructured the sign-off tracker in this README into three stages: adopt text → complete preconditions → countersign Activation Certificate. Updated cross-references in `f-decisions-*.md` and `implementation-sequence.md` from §44.F.4 to §44.F.6 (renumbering caused by inserting the legal-entity and Activation Certificate sub-sections).
