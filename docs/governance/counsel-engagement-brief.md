# Counsel Engagement Brief — IndoniseaMade Seller Registration & Paid Catalogue System

**Status:** PROPOSED — not yet sent to counsel
**Prepared:** 2026-12-12
**Prepared by:** Claude (engineering assistant), at founder instruction 2026-12-12
**Pairs with:** `44-v1.5-amendment.md`, `f-decisions-f19-fnew56-fnew63.md`, `implementation-sequence.md`.

> This brief is addressed to qualified Indonesian legal counsel with a working relationship to a data-protection specialist, plus appropriate buyer-jurisdiction counsel (UK/EU initially). It does not constitute legal advice. Its purpose is to give counsel a complete picture of the proposal in one document so their findings can be returned in a single engagement rather than in rolling clarifications.

---

## 1. Who we are and what we're building

IndoniseaMade is an early-stage Indonesian sourcing discovery platform. Current state: pre-commercial, pre-public-launch, blueprint v1.3, 48 Founder decisions in-flight.

The founder has instructed engineering to prepare governance (this brief + the amendment + F-decisions) for a new seller and paid-catalogue workstream. **No code has been written** for any item in this brief. Counsel findings materially shape whether the system is built at all.

The planned commercial shape:

- Free seller registration for Indonesian (and later overseas) manufacturers and suppliers.
- Mandatory identity verification before any product goes public. Indonesian sellers: KTP front + back. Non-Indonesian: deferred to v2.
- Each published product shows a system-generated **public Seller reference** (e.g. `Seller #817`) instead of the seller's company or personal name. One seller's multiple products receive different, non-sequential references.
- Each seller may upload one or more PDF catalogues for free. Approved catalogues are discoverable from the seller's product pages.
- Buyers purchase an individual catalogue edition for **US$4.99** and receive a permanent entitlement to that edition.
- A separate existing commercial mechanism ("15% sourcing and administration fee") applies only to the WhatsApp product-enquiry route and is disclosed to buyers at the enquiry stage.

Governance seal: nothing above is implemented until the amendment and nine F-decisions are signed and counsel findings here are received.

---

## 2. Scope of counsel review

Six sections, A–F. Each has a question list and the matching F-decision that cannot be approved without counsel's finding.

Where counsel determines a proposal is not safe to proceed, say so plainly. The founder has instructed engineering to stop if counsel flags any section unsafe.

---

## Section A — KTP collection and PDP Law UU27/2022

**F-decision gated:** Fnew57 (identity collection), Fnew60 (admin SOP).

### Facts

- Two images will be collected per Indonesian seller: KTP front + KTP back.
- Images will be stored in private cloud storage (candidate: Supabase private bucket) with access restricted by role.
- Access path: role `verifier` can view a server-rendered thumbnail; a raw-file download requires a second admin approval.
- Every KTP view is logged (timestamp, admin id, seller id, IP, user agent). Audit log retained per counsel finding.
- Explicit informed consent is captured at upload, in Bahasa Indonesia and English, with text drafted per counsel's wording.
- Purposes of collection: (a) verify seller identity to deter fraud, (b) enable platform-safety investigations, (c) comply with lawful requests.
- Retention: TBD by counsel. Preliminary engineering assumption 5 years after account closure; subject to change.
- Deletion: on account closure, documents remain available to admin only until retention period elapses.

### Questions for counsel

1. Does the proposed collection satisfy UU No. 27/2022 lawful basis for processing? If so, which basis (consent, legal obligation, legitimate interest, other)?
2. What is an acceptable retention period for KTP images given the stated purposes? Must the period be shorter for rejected applicants vs. approved sellers?
3. Does the proposed consent copy need to include any additional disclosures (data subject rights, data controller identity, cross-border transfer notice, right to withdraw)?
4. Is Supabase (or an equivalent EU/US-hosted cloud) acceptable as the storage location, or must KTP data be stored on an Indonesian-domiciled service? If cross-border, what safeguards are required?
5. Who must be registered as data controller? Does IndoniseaMade need to register as an Electronic System Operator (PSE Lingkup Privat) with Kominfo before launching this feature?
6. Is a Data Protection Officer required at this scale, or only at a later volume threshold?
7. Breach notification obligations: time window, authorities to notify, individuals to notify. Please quantify the "undue delay" expectation.
8. Can the second-admin-approval-for-raw-download model be strengthened further? Is it necessary to physically block raw-file download in v1?
9. Is it acceptable to store the audit log of KTP views indefinitely, or does the log itself have a retention cap?
10. Any specific risks of collecting KTP from a seller who turns out to be a minor, impersonating another person, or not the beneficial owner of the trading business?
11. Bahasa Indonesia consent wording: can counsel supply the exact text?

### Deliverable expected

- A Yes / Conditional Yes / No finding on KTP collection.
- Specific retention period.
- Approved consent copy (both languages).
- A list of any PSE / DPO / breach-notification registrations required before launch.

---

## Section B — Consumer protection on digital goods (catalogue purchases)

**F-decision gated:** Fnew56 (pricing).

### Facts

- Buyer pays US$4.99 for a specific catalogue edition.
- Buyer receives permanent entitlement to that edition.
- Preview (cover + contents + 2 sample pages) is shown pre-purchase.
- Right of withdrawal is contemplated in EU consumer law for digital content; typically waived at purchase time with explicit disclosure.
- Purchase ledger is kept per buyer per edition.
- Service-recovery credit (not cash refund) is the default remedy.

### Questions for counsel

1. In the primary buyer jurisdictions (UK, EU, Indonesia), is the "preview + US$4.99 + permanent entitlement + no cash refund" model lawful as structured?
2. What specific pre-purchase disclosures are required? (Price, currency, exchange-rate basis if buyer sees a non-USD total, what is being purchased, what is *not* being purchased, provider of record, withdrawal-right waiver wording.)
3. Must the buyer tick a separate "I waive my 14-day right of withdrawal because this is digital content delivered immediately" box in the EU?
4. Does the service-recovery-credit-only model survive consumer-protection review, or is a limited cash-refund path required for certain failure modes (e.g. download technically impossible, catalogue removed within 30 days of purchase for IndoniseaMade-side reasons)?
5. If the catalogue is taken down after purchase, what is the minimum remedy the buyer is entitled to?
6. VAT / GST on digital goods sold to UK, EU, Indonesian buyers. Thresholds, registration points, invoice requirements. Does the seller or IndoniseaMade issue the invoice?
7. Must the preview explicitly declare the page count and the fact that the preview is a sample, not representative of all pages?
8. Any specific risks from Indonesian consumer-protection law (UU No. 8/1999) around digital goods?

### Deliverable expected

- Yes / Conditional Yes / No finding on the pricing model.
- A disclosure checklist for pre-purchase.
- A VAT/GST registration + invoicing plan.

---

## Section C — Public Seller reference obfuscation

**F-decision gated:** Fnew59 (random public reference).

### Facts

- Public product pages show `Seller #<n>` instead of any seller identity.
- The same seller's different products show different `Seller #<n>` references.
- Internal records retain the mapping. Only admin roles can see the mapping.
- Buyers cannot contact a seller directly from the public surfaces; all enquiry goes via the IndoniseaMade WhatsApp route.

### Questions for counsel

1. Does obfuscating seller identity on consumer-facing listings create any specific consumer-protection concern (e.g. "who am I actually buying from?")? How much of the mapping must become visible before a sale is concluded?
2. If a buyer later disputes a product's quality or legitimacy, is IndoniseaMade exposed to liability for concealing the identity of the counter-party? Does the fact that the catalogue purchase is for information, not goods, change the analysis?
3. Is there any Indonesian trade-register obligation to disclose the seller's name on the product listing?
4. Does the model create risk under unfair-trading rules in UK/EU if a buyer could reasonably infer they are buying from a single verified manufacturer when in fact the reference is opaque?
5. If a court or regulator requests the mapping, what is the correct response protocol?
6. Any defamation risk from the public reference itself (e.g. a seller alleges the opaque reference causes them loss of brand value)?

### Deliverable expected

- Yes / Conditional Yes / No finding.
- Any pre-sale disclosures that must appear alongside the public reference.
- A written request-response protocol for lawful disclosure of the mapping.

---

## Section D — PDF catalogue copyright, warranty, and primary-liability exposure

**F-decision gated:** Fnew61 (PDF licensing + gate).

### Facts

- Seller uploads a PDF catalogue.
- On upload, seller signs a distribution-authority warranty + indemnity (counsel-reviewed wording).
- IndoniseaMade performs manual content review before approval (malware, MIME, copyright plausibility, counterfeit imagery, defamatory content).
- Approved catalogues are made available for paid download.
- Takedown workflow exists (Fnew63) for both admin-initiated and third-party-notice-initiated removal.

### Questions for counsel

1. What exact warranty + indemnity wording should the seller sign at upload? Please supply.
2. How much content inspection must IndoniseaMade perform to retain any available hosting-platform safe-harbour? (Indonesia + EU + UK perspectives.)
3. Does charging US$4.99 to the buyer, as opposed to free hosting, change the safe-harbour analysis?
4. If a third party alleges copyright infringement in a catalogue, what is the required takedown-notice intake form and response window per jurisdiction?
5. If the content screened and approved by IndoniseaMade turns out to infringe, is IndoniseaMade jointly liable? Does the warranty+indemnity provide meaningful protection?
6. Does the fact that IndoniseaMade is monetising the catalogue expose IndoniseaMade to the same copyright liability as the seller would face?
7. Must previews be smaller / larger / different in nature to avoid substantial-portion arguments in copyright law?
8. Any specific concerns about Indonesian trademark or indication-of-origin claims when a seller uploads a catalogue including other brands' products as references?

### Deliverable expected

- Warranty + indemnity wording.
- Content-inspection scope recommendation (how much is enough, how much is too much and compromises safe-harbour).
- Takedown-notice intake form.
- A plain-language statement of primary-liability exposure for the founder's record.

---

## Section E — Payment-provider ToS, entity-of-record, VAT

**F-decision gated:** Fnew58 (payment rail).

### Facts

- Candidate provider v1: Stripe.
- IndoniseaMade is pre-launch and does not yet have an operating legal entity. Blueprint v1.3 contemplates a PT PMA (Indonesian foreign-investment company).
- Alternative candidates: Xendit, Midtrans (Indonesian-domiciled), PayPal (global).
- Revenue flow: buyer pays IndoniseaMade for a catalogue entitlement. Seller does not receive catalogue-purchase revenue (the catalogue is IndoniseaMade's product, with seller-granted distribution rights). Separate 15% sourcing fee is captured by WhatsApp message disclosure, not through this payment rail.
- Server-side webhook verifies payment. Entitlement is granted on verified webhook only.

### Questions for counsel

1. Which legal entity must be in place before accepting Stripe payments on this product?
2. Does the "IndoniseaMade is the seller of the catalogue entitlement, not an agent for the seller's goods" characterisation survive counsel review? Is it the right characterisation given Stripe / Xendit ToS and Indonesian law?
3. VAT / GST registration thresholds for IndoniseaMade as seller of digital goods to UK, EU, Indonesian buyers. When must registration happen; who issues the invoice?
4. Does the founder's separation-of-concerns rule (catalogue revenue ≠ 15% sourcing fee ≠ Standard paid tier ≠ Bespoke paid tier) have any legal implication for accounting / invoicing / tax that must be reflected in the payment-rail design?
5. Chargeback + dispute handling: what documentation must IndoniseaMade retain to defend a dispute on a digital catalogue download?
6. Is there any reason to prefer Xendit or Midtrans over Stripe at launch given the Indonesia-first positioning?
7. Any cross-border payment licensing obligation in Indonesia for accepting USD from international buyers?

### Deliverable expected

- Entity-of-record recommendation.
- VAT/GST plan + invoice template.
- Chargeback-defence document checklist.
- A payment-provider recommendation with rationale.

---

## Section F — Takedown jurisdictional model + dispute handling

**F-decision gated:** Fnew63.

### Facts

- Takedown can be admin-initiated or third-party-notice-initiated.
- Default rule: buyers who already purchased the catalogue edition retain access.
- Exception: counsel-advised removal (e.g. court order, verified copyright claim) revokes entitlement, buyer receives service-recovery credit.
- Taken-down content is archived for an audit period before any purge.

### Questions for counsel

1. In each primary jurisdiction (Indonesia, UK, EU), what is the minimum notice intake + response time for a copyright, defamation, or privacy-related takedown request?
2. If a seller disputes a takedown, what appeal path must be offered? Within what timeline?
3. If a buyer's entitlement is revoked due to a takedown, what is the minimum remedy? Is a service-recovery credit lawful, or must a cash refund be offered?
4. Archive-period recommendation: how long must taken-down content be retained before purge, to preserve evidence against potential litigation?
5. Any safe-harbour requirements that mandate a specific agent-for-service designation, publicly listed notice intake address, or similar?

### Deliverable expected

- Jurisdiction-by-jurisdiction notice-and-takedown intake specification.
- Appeal-path specification.
- Minimum-remedy specification on revocation.
- Archive-period recommendation.

---

## 3. Deliverables summary and timing

Counsel is asked to return a single consolidated memorandum containing:

- Section-by-section finding (Yes / Conditional Yes / No).
- Specific drafting (consent copy, warranty + indemnity, waiver-of-withdrawal, notice intake form, invoice template).
- A list of registrations required before launch (PSE, VAT/GST, data-controller).
- A plain-language risk summary the founder can read in one sitting.

**No deadline is imposed in this brief.** Engineering has paused all implementation. The founder will decide the launch schedule after reading counsel's findings.

---

## 4. What counsel does *not* need to review in this engagement

For clarity on scope — these are either out of scope or separately reviewed:

- The existing 15% sourcing-and-administration fee logic. Already live in the WhatsApp enquiry flow. Any changes to its disclosure wording would be a separate engagement.
- The existing lanyard product listing and its indicative-reference pricing. Already live.
- Blueprint v1.3 Phase 0 validation sprint design. Governed separately.
- NEX and Dateflow product lines. Independent legal entities, independent counsel.

---

## 5. Sign-off

> By signing below, I authorise engagement of counsel on the scope above.

| Signatory | Role | Signed? | Date | Counsel engaged (firm / individual) |
|---|---|---|---|---|
| Founder (Philip) | Owner | ☐ | — | — |

---

## Change log

- **2026-12-12** — Brief drafted by Claude. Status: PROPOSED.
