# F-Decision Package — F19 Unseal + Fnew56–Fnew63

**Status:** PROPOSED — NONE SIGNED
**Prepared:** 2026-12-12
**Prepared by:** Claude (engineering assistant), at founder instruction 2026-12-12
**Governs:** `§44 v1.5 Amendment` (`44-v1.5-amendment.md`).
**Pairs with:** `counsel-engagement-brief.md`, `implementation-sequence.md`.

> Every decision below is the recommended default from Claude's analysis. Each is explicitly subject to founder override. No decision is approved until it bears the founder's initials and a date in its sign-off block. Counsel brief sections marked as a dependency must be returned before the conditional decisions can be treated as cleared.

---

## Reading guide

Each decision uses this shape:

- **Statement** — what is being decided, in one sentence.
- **Options** — A/B/C/… with recommended default marked.
- **Recommended default** — Claude's recommendation + why.
- **Risks** — what can go wrong.
- **Dependencies** — what has to be true for this decision to hold.
- **Sign-off** — founder initials + date.

---

## F19 (UNSEAL) — Paid supplier/directory tier scope

**Current state (sealed v1.3):** No paid supplier/directory tier.

**Statement:** Unseal F19 to permit **catalogue-purchase revenue** (buyer pays US$4.99 for a specific catalogue edition), while keeping every other paid-tier model sealed.

**Options:**
- A. Keep F19 sealed. Drop the paid-catalogue proposal entirely. ❌
- B. **Unseal F19 narrowly — catalogue-purchase revenue only.** Explicit carve-out language prevents mission creep. ✅ **Recommended default**
- C. Unseal F19 broadly. Permit paid supplier ranking, featured listings, premium seller profiles, directory subscriptions. ❌

**Recommended default:** B. The founder's authorising instruction asks for US$4.99 catalogue purchases only; it does not ask for ranking payments or subscription tiers. A narrow carve-out preserves the "separation of concerns" rule (§44.F.6) and keeps the system auditable.

**Risks:**
- Mission creep: once a payment rail exists, requests to "also charge for X" multiply. Mitigated by the narrow wording below and by requiring a new F-decision for any additional revenue route.
- Perception that IndoniseaMade is monetising supplier identity rather than service. Mitigated by the public-reference obfuscation (Fnew59) and the service-centric framing of the catalogue product.

**Dependencies:**
- Fnew56 (pricing) must be signed in the same decision window.
- Fnew58 (payment rail) must be signed in the same decision window.
- §44.F.6 "separation of concerns" must remain enforceable.

**Sign-off:**
- Founder: ☐  Initials: ______  Date: ______  Chosen option: ______

---

## Fnew56 — Catalogue pricing model

**Statement:** Catalogue purchase price is a single centrally configured value. Default launch value is US$4.99 per catalogue edition. No per-seller price overrides, no regional price variation, no discounts in v1.

**Options:**
- A. US$4.99 flat, central config, no overrides. ✅ **Recommended default**
- B. Per-seller price (seller sets their own). ❌ — breaks the "don't let sellers set revenue surfaces" rule and creates a price-floor race.
- C. Dynamic pricing (based on catalogue page-count, product count, category). ❌ — reader confusion, unknown WTP curve, no data yet to calibrate.

**Recommended default:** A. One price, one place in config, one authorised admin role to change it. Everything else is premature.

**Risks:**
- US$4.99 may be the wrong price. Mitigated by making the value a single config value and reviewing per §44.H.
- Currency conversion at purchase time — must use provider-of-record rate (Fnew58).

**Dependencies:**
- F19 unsealed (narrow).
- Fnew58 signed.
- Counsel brief §B (consumer-protection on digital goods) returned.

**Sign-off:**
- Founder: ☐  Initials: ______  Date: ______  Chosen option: ______

---

## Fnew57 — Seller identity collection (KTP)

**Statement:** Collect KTP front + back from Indonesian sellers for verification, storing in private, access-controlled storage. Non-Indonesian sellers follow an alternate identity path.

**Options for Indonesian sellers:**
- A. KTP front + back + explicit consent + retention policy + access log. ✅ **Recommended default**, subject to counsel brief §A clearance.
- B. KTP + selfie-with-KTP liveness check. ⚠️ Stronger assurance; higher PII handling burden. Candidate for v2.
- C. Business registration (NIB/NPWP) only, no KTP. ❌ — admits sole-trader fraud via throwaway company names.

**Options for non-Indonesian sellers:**
- D. Government photo-ID + proof of business address. ✅ **Recommended default for v1 non-ID sellers**, subject to counsel brief §A.
- E. No non-Indonesian sellers in v1. ✅ **Alternative** — simplest; founder can allow in-country only at launch and open international later.

**Recommended default:** A + E. Start Indonesia-only, KTP-only, keep PII surface minimal. Revisit non-Indonesian onboarding in v2 with its own F-decision.

**Risks:**
- PDP Law UU27/2022 compliance. Mitigated by counsel brief §A + the explicit §44.H review clause.
- KTP leak = severe reputational + legal harm. Mitigated by private storage, signed short-lived URLs, access log, named admin role (Fnew60).
- Consent framing must not mislead sellers about retention. Counsel-reviewed consent copy required.

**Dependencies:**
- Counsel brief §A (PDP Law) returned.
- Fnew60 (admin SOP) signed — defines who may view KTP.
- Blueprint §18 security table extended with KTP handling rows.

**Sign-off:**
- Founder: ☐  Initials: ______  Date: ______  Chosen Indonesian option: ______  Chosen non-ID option: ______

---

## Fnew58 — Payment rail for catalogue purchases

**Statement:** Choose the payment provider(s), the verification flow, and the entitlement grant model.

**Options (provider):**
- A. **Stripe (card + Apple Pay / Google Pay).** Global reach, strong tooling, mature webhooks. Indonesia support exists but is not primary market; onboarding needs PT PMA legal entity. ✅ **Recommended default for v1** subject to counsel brief §E.
- B. Xendit (Indonesia-native, QRIS, OVO, GoPay, bank transfer). Better for ID buyers paying in IDR; v2 candidate once ID-buyer volume justifies.
- C. Midtrans (similar profile to Xendit).
- D. PayPal. Easier onboarding but higher dispute friction + poorer UX for younger buyers.

**Options (verification):**
- A. **Server-side verification via provider webhook with idempotent entitlement grant.** ✅ **Recommended default** — the only option consistent with the spec's "never trust a browser payment success message".
- B. Grant on client-side success callback. ❌ — unsafe.

**Options (entitlement):**
- A. **Per buyer × per catalogue edition.** Permanent for that edition. New editions are separate purchases. ✅ **Recommended default** — matches §10–§13 of the founder spec.
- B. Per buyer, all future editions included. ❌ — removes incentive to ship v2 of a catalogue, confuses pricing.

**Risks:**
- Chargebacks on digital goods. Set threshold per §44.H. Buyer entitlement remains valid regardless of chargeback unless payment reverses — define reversal behaviour in SOP (Fnew60).
- Currency-conversion display mismatch (buyer sees X, provider charges Y). Show both amounts pre-purchase.
- PCI scope — mitigated by keeping all card data in provider-hosted elements; IndoniseaMade stores only provider payment ID.

**Dependencies:**
- F19 unsealed narrow.
- Fnew56 signed.
- Counsel brief §E (payment-provider ToS, PT PMA entity, consumer protection on digital goods, VAT treatment) returned.
- Blueprint §34 commercial-model section updated to reflect provider choice.

**Sign-off:**
- Founder: ☐  Initials: ______  Date: ______  Chosen provider: ______  Chosen verification: ______  Chosen entitlement: ______

---

## Fnew59 — Random public-reference scheme

**Statement:** Each published product receives a public reference of the form `Seller #<n>`. References are generated independently per product. Multiple products from the same internal seller receive different references. References do not reveal the internal seller ID, are not sequential, and cannot be reverse-mapped to the seller from any public response.

**Options (scheme):**
- A. **Random 32-bit integer per product, uniqueness-checked at insert, stored alongside internal seller_id, never exposed as a sequential sequence.** ✅ **Recommended default**
- B. UUID-style opaque string (`Seller #a7f3-29b1`). Less readable; equally opaque.
- C. Sequential per seller (`Seller #1`, `Seller #2`). ❌ — leaks seller identity by cluster.
- D. Per-product hash of (internal_id, product_id, secret). Deterministic from inputs; weaker against a known-plaintext attack.

**Recommended default:** A. Readable (matches §6 founder spec examples), random enough that an adversary cannot infer relationships, backed by a uniqueness index.

**Rules that must hold:**
- Reference is stable per product (edits preserve it).
- Reference is not exposed in product URL, API path, metadata, sitemap, or in any API response adjacent to a seller identifier.
- A deleted-then-re-created product gets a new reference.
- No admin surface exposes reference → seller mapping to any non-admin role.
- No buyer-facing feature of the form "Show me other products by Seller #817".

**Risks:**
- Collision at insert — mitigated by UNIQUE constraint + retry.
- Statistical linkage attack (adversary correlates listing timestamps + categories to infer same-seller clusters). Mitigated by never exposing any seller-adjacent field and by rate-limiting listing-pattern enumeration.
- Buyer confusion ("why can't I contact this seller directly?"). Mitigated by the existing enquiry flow directing all buyer intent through the IndoniseaMade WhatsApp enquiry route.

**Dependencies:**
- §44.D.1 amendment signed.
- Fnew60 signed (admin can see mapping; no other role can).

**Sign-off:**
- Founder: ☐  Initials: ______  Date: ______  Chosen option: ______

---

## Fnew60 — Admin SOP + role model

**Statement:** Define the admin role model, who can view KTP, who can approve products, who can approve catalogues, who can issue takedowns, and the audit-log shape.

**Options (role model):**
- A. **Three roles.** `admin_superuser` (everything + role assignment), `verifier` (KTP + seller verification only), `catalogue_reviewer` (catalogue + product approval only). Separation of duties. ✅ **Recommended default**
- B. Single `admin` role. ❌ — insufficient separation for PII handling.
- C. Four roles with explicit `takedown_officer`. Overkill in v1; takedowns are rare.

**Options (audit scope):**
- A. **Every KTP view, every product approval, every catalogue approval, every takedown, every price-config change, every role assignment logged.** ✅ **Recommended default**
- B. Approvals only. ❌ — fails §18 security requirements.

**Options (KTP viewing):**
- A. **Server-rendered thumbnail + audit log of every view.** No raw-file download by default; downloads require second admin approval. ✅ **Recommended default**
- B. Direct signed-URL access for `verifier` role. Weaker.

**Risks:**
- Admin collusion (one role approves a bad catalogue). Mitigated by having two distinct review roles.
- Audit-log tampering. Mitigated by append-only storage + regular export.
- KTP exfiltration by compromised admin. Mitigated by view-not-download + second-approval-for-download + alerting on bulk access.

**Dependencies:**
- Fnew57 signed.
- Counsel brief §A clearance on access-log retention period.
- Blueprint §18 extended with admin-role rows.

**Sign-off:**
- Founder: ☐  Initials: ______  Date: ______  Chosen role model: ______  Chosen audit: ______  Chosen KTP view: ______

---

## Fnew61 — PDF licensing + copyright gate

**Statement:** Before a catalogue is approved, the seller must warrant distribution authority and the content must pass a copyright + content-screening gate. Preview scope is bounded.

**Options (warranty):**
- A. **Seller clicks a signed distribution-authority warranty + indemnity on upload.** Counsel-reviewed wording. ✅ **Recommended default**
- B. No warranty; rely on takedown only. ❌ — exposes IndoniseaMade to primary-liability risk.

**Options (screening):**
- A. **Malware scan + MIME check + size cap + manual content review by `catalogue_reviewer` role.** ✅ **Recommended default**
- B. Automated only. ❌ — misses defamatory product claims, counterfeit-brand imagery, etc.

**Options (preview scope):**
- A. **Cover + contents page (if present) + 2 non-contiguous sample pages (randomised at generation time).** Buyer can assess; buyer cannot reconstruct. ✅ **Recommended default**
- B. First 10 pages. ❌ — reconstructable value.
- C. Cover only. Too thin to inform a US$4.99 purchase.

**Options (version model):**
- A. **New edition = new approval + new entitlement.** Previous entitlements remain valid for the edition they were sold against. ✅ **Recommended default** — matches §12 founder spec.
- B. Overwrite in place. ❌ — buyers lose purchased content.

**Risks:**
- Infringement claim from third party. Mitigated by warranty + takedown workflow (Fnew63).
- Buyer complains preview didn't represent the catalogue. Mitigated by randomised-but-bounded preview sampling + clear "preview is a sample" disclosure.
- Seller tries to re-upload a rejected catalogue unchanged. Mitigated by content-hash check at upload.

**Dependencies:**
- Counsel brief §D (PDF copyright + takedown jurisdictional model) returned.
- Fnew60 signed (reviewer role).
- Blueprint §17 data model extended with catalogue + catalogue_version tables.

**Sign-off:**
- Founder: ☐  Initials: ______  Date: ______  Chosen warranty: ______  Chosen screening: ______  Chosen preview: ______  Chosen version model: ______

---

## Fnew62 — Persistent-session + sign-out doctrine

**Statement:** Sellers and buyers remain signed in across sessions on mobile, tablet and desktop. A door icon in the side drawer header opens a Sign Out / Cancel confirmation. After sign-out, a Sign In link appears in the drawer.

**Options (persistence):**
- A. **HTTP-only secure cookie, rolling 30-day expiry on activity, absolute 90-day cap.** ✅ **Recommended default**
- B. Browser localStorage token. ❌ — XSS-exposed.
- C. Session cookie only (lost on browser close). Fails founder spec.

**Options (sign-out UI):**
- A. **Door icon in drawer header → confirmation container with Sign Out + Cancel.** ✅ **Recommended default** — matches founder spec.
- B. Direct one-click sign-out. Weaker UX, risk of accidental sign-out on shared devices.

**Options (post sign-out):**
- A. **Drawer shows "Sign In" link in the same slot.** ✅ **Recommended default**
- B. Hide the slot entirely. Fails discoverability.

**Options (device scope):**
- A. **Per-device sessions; sign-out signs out that device only.** ✅ **Recommended default**
- B. Global sign-out. Available as an explicit "Sign out everywhere" secondary action.

**Risks:**
- Stolen-cookie replay. Mitigated by IP + user-agent pin + rotation on privileged action.
- Admin role persistence. Admin sessions use a shorter absolute cap (e.g. 8 hours) + required re-auth for KTP view.

**Dependencies:**
- Fnew57 signed.
- §44.D.4 amendment signed.
- Blueprint §34 session-architecture section added.

**Sign-off:**
- Founder: ☐  Initials: ______  Date: ______  Chosen persistence: ______  Chosen UI: ______  Chosen post-signout: ______  Chosen device scope: ______

---

## Fnew63 — Catalogue takedown workflow

**Statement:** Any catalogue can be taken down by admin at any time. Buyers who already purchased retain access to their purchased edition unless counsel-advised otherwise (e.g. copyright-infringement order).

**Options (trigger):**
- A. **Admin-initiated or third-party-notice-initiated. Notice follows a documented intake form.** ✅ **Recommended default**
- B. Admin-only. Fails real-world notice-and-takedown obligations.

**Options (buyer impact):**
- A. **Default: purchased buyers retain access to the edition they paid for. Exception: counsel-advised removal (e.g. court order, verified copyright claim) revokes entitlement + refunds as service-recovery credit per §5.C.9.** ✅ **Recommended default**
- B. Always revoke. ❌ — breaks the founder spec promise "permanent buyer access".
- C. Never revoke. ❌ — unsafe in face of court order.

**Options (visibility):**
- A. **Taken-down catalogue is hidden from public surfaces immediately; admin retains an archive copy for the audit period.** ✅ **Recommended default**
- B. Hard-delete. ❌ — destroys evidence.

**Risks:**
- Abusive takedown notices used to suppress legitimate catalogues. Mitigated by counsel-reviewed notice intake + appeal path.
- Buyer complains their access was revoked. Mitigated by service-recovery credit + clear policy statement at purchase time.

**Dependencies:**
- Counsel brief §F (notice-and-takedown jurisdictional model) returned.
- Fnew60 signed.

**Sign-off:**
- Founder: ☐  Initials: ______  Date: ______  Chosen trigger: ______  Chosen buyer-impact: ______  Chosen visibility: ______

---

## Approval register summary

| ID | Decision | Default | Counsel dep? | Signed? |
|---|---|---|---|---|
| F19 | Paid-tier unseal (narrow) | Option B | — | ☐ |
| Fnew56 | Pricing model | A (US$4.99 central) | §B | ☐ |
| Fnew57 | Identity collection | A + E | §A | ☐ |
| Fnew58 | Payment rail | A/A/A (Stripe / webhook / per-edition) | §E | ☐ |
| Fnew59 | Public reference scheme | A (random int) | — | ☐ |
| Fnew60 | Admin SOP + roles | A/A/A | §A | ☐ |
| Fnew61 | PDF licensing + gate | A/A/A/A | §D | ☐ |
| Fnew62 | Persistent session | A/A/A/A | — | ☐ |
| Fnew63 | Takedown workflow | A/A/A | §F | ☐ |

Until every row in the Signed column is ticked and every "Counsel dep?" item is received in writing, no application code may be written to implement any of these decisions.

---

## Change log

- **2026-12-12** — Package drafted by Claude. Status: PROPOSED. No decisions signed.
