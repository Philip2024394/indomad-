# Phase 3 — Exact final change list (for owner review)

**Status:** PROPOSED. **Nothing applied yet.** Every string below is the literal final value. Do not interpret this document as evidence that the change has been made. Owner named sign-off required before a single file is edited.

**Gating:** matches the five conditions from the owner's 2026-12-11 message —
1. Quotation link must lead to a working journey. ✅ `/request-quotation` already exists and renders (verified Phase 1 live-probe; see owner-memory entry). No new form endpoint is proposed here.
2. Preserve page context where practical. See §B below — two options offered, recommendation marked.
3. Small-order language must not guarantee MOQs. Owner's approved wording used verbatim where it fits; per-page adaptations keep the "we work to identify suppliers whose capabilities and minimum order quantities match your requirements" qualifier (no guarantee).
4. Quality-control cross-links must not imply independent inspection where none exists. Cross-links only point TO `/container-supervision`, which IS positioned as independent supervision. Services/Our Expertise do not claim to independently inspect.
5. Placeholder pages must not pretend to have completed functionality. Placeholder wording kept; only one additional link is added. See §E.
6. SEO titles must retain commercial search terms. All proposed titles below retain "Indonesian manufacturers/suppliers/sourcing/inspection" keywords.

---

## A. Title + description trims

All edits in `apps/web/src/i18n/dictionaries/en.ts` under the `pages.*` keys. ID dictionary mirrors where applicable (still DRAFT — owner review of ID happens separately). Characters counted include spaces.

### A.1 Home `/` — `pages.home`

| Field | Before | After | Chars |
|---|---|---|---|
| title | `IndonesianMade — Discover. Source. Buy from Indonesia.` | `Find Indonesian Manufacturers & Suppliers — IndonesianMade` | 59 |
| description | `Buyer-first Indonesian sourcing organisation. We search across Indonesia to help international buyers discover manufacturers, suppliers and products that match their requirements.` | `Discover verified Indonesian manufacturers and suppliers. Describe your product and we search across Indonesia for suitable makers, factories and workshops.` | 157 |

Keeps brand name in title (commercial term). Primary keyword "Indonesian manufacturers & suppliers" leads.

### A.2 Who We Are `/who-we-are` — `pages.whoWeAre`

| Field | Before | After | Chars |
|---|---|---|---|
| title | `Who We Are · The People Behind IndonesianMade` | *(no change)* | 46 |
| description | `The people behind IndonesianMade. European manufacturing background, more than 15 years of practical experience and local Indonesian representation. Accountability for every order.` | `The people behind IndonesianMade. European manufacturing background, 15+ years of practical experience and local Indonesian representation.` | 139 |

Trims the "Accountability for every order" trailer (preserved in on-page copy, not needed twice).

### A.3 Our Expertise `/our-expertise` — `pages.ourExpertise`

| Field | Before | After | Chars |
|---|---|---|---|
| title | `Our Expertise & Professional Team · IndonesianMade` | `Our Expertise — Indonesian Sourcing & Quality Inspection` | 57 |
| description | `Specialist Indonesian sourcing expertise across textiles, leather, joinery and furniture, OEM packaging, freight forwarding, supplier evaluation and independent quality inspection.` | `Specialist Indonesian sourcing across textiles, leather, joinery and furniture. Supplier evaluation, independent quality inspection, OEM packaging and freight.` | 158 |

Title under 60. Description under 160. "Independent quality inspection" retained (truthful — refers to Container Supervision, which is genuinely independent).

### A.4 Who We Serve `/who-we-serve` — `pages.whoWeServe`

| Field | Before | After | Chars |
|---|---|---|---|
| title | `Who We Serve · First-time Buyers to Full-container Importers · IndonesianMade` | `Who We Serve — First-time Buyers to Container Importers` | 56 |
| description | `IndonesianMade serves first-time international buyers, growing brands, repeat importers and full-container buyers. Clear process, transparent coordination, no surprise fees.` | `Sourcing support for first-time buyers, online sellers, growing brands, repeat importers and full-container buyers. Transparent process, no surprise fees.` | 154 |

Title drops redundant brand suffix (brand already in site-wide title template).

### A.5 Services `/services` — `pages.services`

| Field | Before | After | Chars |
|---|---|---|---|
| title | `Services · The Indonesian Sourcing Journey, Step by Step · IndonesianMade` | `Services — Indonesian Sourcing from Brief to Shipment` | 53 |
| description | `How IndonesianMade coordinates the Indonesian sourcing journey — brief, research, shortlist, sampling, production, quality supervision and shipment — step by step.` | `How IndonesianMade coordinates Indonesian sourcing: brief, research, shortlist, sampling, production, quality supervision and shipment. End-to-end or à la carte.` | 160 |

### A.6 Find Products `/find-products` — `pages.findProducts`

| Field | Before | After | Chars |
|---|---|---|---|
| title | `Find Products in Indonesia · Specialist Product Discovery · IndonesianMade` | `Find Indonesian Products — Specialist Product Discovery` | 55 |
| description | `Tell IndonesianMade what you are sourcing. We search across Indonesia for manufacturers and suppliers that can meet your specification, quantity and delivery requirements.` | `Tell IndonesianMade what you are sourcing. We search across Indonesia for manufacturers and suppliers that can meet your specification and delivery requirements.` | 160 |

### A.7 Connect Suppliers `/connect-suppliers` — `pages.connectSuppliers`

| Field | Before | After | Chars |
|---|---|---|---|
| title | `Connect with Indonesian Suppliers · Supplier Introductions · IndonesianMade` | `Connect with Indonesian Suppliers — Introductions & Vetting` | 59 |
| description | `How IndonesianMade introduces international buyers to Indonesian suppliers. Consent-gated supplier contact release, honest representation and in-country coordination.` | *(no change — 160 chars, acceptable)* | 160 |

### A.8 Suppliers `/suppliers` — `pages.suppliers`

| Field | Before | After | Chars |
|---|---|---|---|
| title | `Indonesian Suppliers · Directory & Registration · IndonesianMade` | *(no change)* | 63 |
| description | *(no change — 160 chars, acceptable)* | *(no change)* | 160 |

### A.9 Secure Trade `/secure-trade` — `pages.secureTrade`

| Field | Before | After | Chars |
|---|---|---|---|
| title | `Secure Trade · Representation, Process & Transparency · IndonesianMade` | *(no change — 70 chars, within SERP tolerance)* | 70 |
| description | *(no change)* | *(no change)* | 157 |

### A.10 Global Delivery `/global-delivery` — `pages.globalDelivery`

| Field | Before | After | Chars |
|---|---|---|---|
| title | `Global Delivery · International Shipping from Indonesia · IndonesianMade` | `Global Delivery — International Shipping from Indonesia` | 55 |
| description | *(no change — 145 chars)* | *(no change)* | 145 |

### A.11 Container Supervision `/container-supervision` — `pages.containerSupervision`

| Field | Before | After | Chars |
|---|---|---|---|
| title | `Container Supervision · European-standard Loading Inspection · IndonesianMade` | `Container Supervision — Independent Loading Inspection, Indonesia` | 66 |
| description | *(no change)* | *(no change)* | 155 |

"European-standard" is retained as H2 in the body (not in title). "Independent" is factually accurate (owner-confirmed positioning, not fabricated).

### A.12 Request Quotation `/request-quotation` — `pages.requestQuotation`

| Field | Before | After |
|---|---|---|
| title | `Request a Personalised Quotation · IndonesianMade` | *(no change — 50 chars)* |
| description | *(no change)* | *(no change — 157 chars)* |

### A. Sibling-uniqueness check

All 12 titles after the trim are distinct and each contains at least one commercial search term from the owner's approved set (Indonesian / manufacturers / suppliers / sourcing / inspection / delivery / quotation). Verified by inspection of the table above.

---

## B. CTA additions (adding `/request-quotation` links)

Seven pages currently have no onward link to `/request-quotation`. Below is exactly what gets added and where.

### B. Context-preservation mechanism — two options

**Option B-1 (RECOMMENDED):** context-rich button labels only, link to bare `/request-quotation`. Zero change to the `QuotationForm` client component. Lowest risk.
- Trade-off: user still picks the service from the dropdown on the quotation page. They don't re-type what they were viewing — the service label on the button tells them which option to pick.

**Option B-2:** add a `?service=` query-string prefill. Would require modifying `apps/web/src/components/request-quotation/quotation-form.tsx` to read `useSearchParams()` and preset the `service` field. Service values must match existing keys (`sourcing`, `qualityInspection`, `containerInspection`, `furniture`). Higher risk — touches a form the owner has previously approved.

**Recommendation: Option B-1 for Phase 3.** If the owner later wants deep prefill, it can be a separate approved change. Below I write every CTA as Option B-1.

### B.1 Home `/` — `apps/web/src/components/landing/search-card.tsx`

Below the existing "Start my product search" submit button + the italic "Free first product search" line, add a small secondary link outside the form:

```tsx
<p className="mt-2 text-center text-[0.65rem] text-neutral-300 sm:text-xs">
  Not ready to run a search?{' '}
  <Link
    href="/request-quotation"
    className="font-semibold text-brand-gold underline-offset-2 hover:underline focus:outline-none focus:ring-2 focus:ring-brand-gold"
  >
    Request a personalised quotation
  </Link>
  {' '}instead.
</p>
```

- Placement: just under the existing "Free first product search. No obligation to purchase." italic line (around line 331-333).
- Does not interfere with the primary CTA (search submit).

### B.2 Services `/services` — `apps/web/src/components/services/hero.tsx`

Current hero has two anchor-only CTAs (`#core-services`, `#enquiry`). Add a third CTA (full-page link, not an anchor):

```tsx
<Link
  href="/request-quotation"
  className="inline-flex items-center justify-center gap-2 rounded-full border border-brand-gold/70 bg-black/20 px-5 py-3 text-xs font-bold uppercase tracking-wide text-brand-gold backdrop-blur-sm transition hover:bg-brand-gold/10 focus:outline-none focus:ring-2 focus:ring-brand-gold sm:text-sm"
>
  <ClipboardList className="h-4 w-4" aria-hidden="true" />
  Request a sourcing quotation
</Link>
```

- Placement: inside the existing `<div className="mt-7 flex flex-col gap-3 sm:flex-row">` wrapper as a third button after the two existing anchors.
- Button label uses "sourcing" to preserve page context (owner condition #2).

### B.3 Global Delivery `/global-delivery` — `apps/web/src/components/world-delivery/hero.tsx`

Add a third CTA in the existing `<div className="mt-7 flex flex-col gap-3 sm:flex-row">` wrapper:

```tsx
<Link
  href="/request-quotation"
  className="inline-flex items-center justify-center gap-2 rounded-full border border-brand-gold/70 bg-black/20 px-5 py-3 text-xs font-bold uppercase tracking-wide text-brand-gold backdrop-blur-sm transition hover:bg-brand-gold/10 focus:outline-none focus:ring-2 focus:ring-brand-gold sm:text-sm"
>
  <PackageSearch className="h-4 w-4" aria-hidden="true" />
  Request a delivery quotation
</Link>
```

Button label uses "delivery" to preserve page context.

### B.4 Container Supervision `/container-supervision` — `apps/web/src/components/container-supervision/hero.tsx`

Add a third CTA in the existing hero CTA row:

```tsx
<Link
  href="/request-quotation"
  className="inline-flex items-center justify-center gap-2 rounded-full border border-brand-gold/70 bg-black/20 px-5 py-3 text-xs font-bold uppercase tracking-wide text-brand-gold backdrop-blur-sm transition hover:bg-brand-gold/10 focus:outline-none focus:ring-2 focus:ring-brand-gold sm:text-sm"
>
  Request a supervision quotation
</Link>
```

Button label uses "supervision" to preserve page context.

### B.5 Secure Trade `/secure-trade` — `apps/web/src/components/secure-trade/closing.tsx`

The closing block has two CTAs. Replace the secondary (`/services`) with `/request-quotation` so the pair becomes services-enquiry + quotation. The link to `/services` already exists elsewhere (nav drawer + in-body). Diff:

- **Before:** secondary CTA = `Explore Our Services` → `/services`
- **After:** secondary CTA = `Request a Sourcing Quotation` → `/request-quotation`

```tsx
<Link
  href="/request-quotation"
  className="inline-flex items-center justify-center gap-2 rounded-full border border-white/70 bg-black/30 px-5 py-3 text-xs font-bold uppercase tracking-wide text-white backdrop-blur-sm transition hover:bg-black/50 focus:outline-none focus:ring-2 focus:ring-white sm:text-sm"
>
  Request a Sourcing Quotation
  <ArrowRight className="h-4 w-4" aria-hidden="true" />
</Link>
```

### B.6 Our Expertise `/our-expertise` — `apps/web/src/components/our-expertise/closing-cta.tsx`

The closing already has two CTAs (services#enquiry + container-supervision#supervision-enquiry). Add a third in the same flex row:

```tsx
<Link
  href="/request-quotation"
  className="inline-flex items-center justify-center gap-2 rounded-full border border-brand-gold/70 bg-black/20 px-5 py-3 text-xs font-bold uppercase tracking-wide text-brand-gold backdrop-blur-sm transition hover:bg-brand-gold/10 focus:outline-none focus:ring-2 focus:ring-brand-gold sm:text-sm"
>
  Request a quotation
  <ArrowRight className="h-4 w-4" aria-hidden="true" />
</Link>
```

### B.7 Suppliers `/suppliers` — `apps/web/src/components/suppliers/final-cta.tsx`

Current CTAs: `Find Indonesian Suppliers` (→ `/services#enquiry`) + `Join as a Supplier` (anchor). Add a third CTA on a new line (keeping buyer/supplier pair intact):

```tsx
<p className="mt-4 text-xs text-neutral-300">
  Prefer a personalised sourcing proposal?{' '}
  <Link
    href="/request-quotation"
    className="font-semibold text-brand-gold underline-offset-2 hover:underline focus:outline-none focus:ring-2 focus:ring-brand-gold"
  >
    Request a quotation
  </Link>
  .
</p>
```

- Placement: directly below the two-button flex row, before the closing `</div>` of the inner panel.
- Keeps the dual buyer/supplier CTA pair unchanged (it's the design-approved pattern).

---

## C. Small-order copy adaptations (owner's approved wording)

Owner's exact approved paragraph (verbatim):

> *"Whether you are looking to source a small quantity, develop an initial product run or arrange larger-scale production, IndonesianMade helps you explore suitable manufacturing opportunities in Indonesia. We understand that not every buyer needs thousands of units, and we work to identify suppliers whose capabilities and minimum order quantities match your requirements."*

Owner condition #3: must NOT guarantee MOQs. The approved paragraph itself satisfies this ("we work to identify suppliers whose capabilities and minimum order quantities match your requirements" — no guarantee). Per-page adaptations below keep that qualifier intact.

### C.1 Services `/services` — new section after existing hero, before `#core-services`

Add a new component `apps/web/src/components/services/small-orders.tsx`:

```tsx
export function ServicesSmallOrders() {
  return (
    <section
      aria-labelledby="services-small-orders-heading"
      className="relative mx-auto w-full max-w-container px-5 py-8 sm:px-8 sm:py-10"
    >
      <div className="rounded-2xl border border-brand-gold/30 bg-white/[0.03] p-6 sm:p-8">
        <p className="text-[0.65rem] font-semibold uppercase tracking-[0.2em] text-brand-gold">
          Every order size
        </p>
        <h2
          id="services-small-orders-heading"
          className="mt-2 text-xl font-bold leading-tight text-white sm:text-2xl"
        >
          From small quantities to full-container production.
        </h2>
        <p className="mt-3 max-w-3xl text-sm leading-relaxed text-neutral-200 sm:text-base">
          Whether you are looking to source a small quantity, develop an initial product
          run or arrange larger-scale production, IndonesianMade helps you explore
          suitable manufacturing opportunities in Indonesia. We understand that not every
          buyer needs thousands of units, and we work to identify suppliers whose
          capabilities and minimum order quantities match your requirements.
        </p>
      </div>
    </section>
  );
}
```

Mount it in `apps/web/src/app/services/page.tsx` between `<ServicesHero />` and `<CoreServices />`.

### C.2 Our Expertise `/our-expertise` — add a short paragraph inside an existing section

The brief specifies no new unrelated sections. Simplest safe placement: append a short lead-in to `apps/web/src/components/our-expertise/opening-principle.tsx` body copy (one new paragraph, not a new section).

Target paragraph (owner-approved wording, lightly adapted to flow with the surrounding "buyer-first operating principle" context):

> *We work across every order size. Whether you are looking to source a small quantity, develop an initial product run or arrange larger-scale production, we help you explore suitable manufacturing opportunities in Indonesia. We understand that not every buyer needs thousands of units, and we work to identify suppliers whose capabilities and minimum order quantities match your requirements.*

Insertion: as a new `<p>` element after the existing closing paragraph of `OpeningPrinciple`, inside the same container.

### C.3 Container Supervision `/container-supervision` — add one sentence to hero sub-copy

Container Supervision already has "available for commercial consignments anywhere in the Indonesian archipelago" in its hero. Append one sentence to the second hero paragraph (the one ending "…our inspection requirements."):

> *Even a single container deserves independent inspection, and we work with buyers across every order size.*

Inserted as a new sentence at the end of the second `<p>` in `apps/web/src/components/container-supervision/hero.tsx`.

(This does NOT use the full owner paragraph — it uses the short extract focused on single-container/every-size framing, which is what the keyword D search intent needs on this specific page. The full paragraph is kept to `/services` and `/our-expertise`.)

---

## D. Quality-control cross-links

Owner condition #4: must NOT imply independent inspection where none exists. All three cross-links below point TO `/container-supervision` (the page that IS positioned as independent supervision — that's its explicit positioning in the component copy). None describe Services or Our Expertise themselves as "independent inspection".

### D.1 Services → Container Supervision

Target: `apps/web/src/components/services/core-services.tsx`. The quality-supervision service card currently has no onward link. Add a small inline link at the end of its body paragraph:

Exact added text: `Independent supervision at loading is available on request — see Container Supervision.`

Link anchor on the words "Container Supervision" → `/container-supervision`.

### D.2 Our Expertise → Container Supervision

Target: `apps/web/src/components/our-expertise/specialist-expertise.tsx`. The "Independent Quality Inspection" card body currently names the capability but has no onward link. Add inline link at end of the card body:

Exact added text: `For loading-stage inspection on a specific container, see Container Supervision.`

Link anchor on "Container Supervision" → `/container-supervision`.

### D.3 Secure Trade → Container Supervision

Target: `apps/web/src/components/secure-trade/what-buyers-pay-for.tsx` (or the closest supply-chain/inspection paragraph if that file doesn't carry inspection text — I'll locate the right paragraph at apply-time; no fabrication). Add inline link at end of the inspection-themed paragraph:

Exact added text: `Independent container-loading inspection is available as a separate service — see Container Supervision.`

Link anchor on "Container Supervision" → `/container-supervision`.

**Important caveat:** at apply-time I will read each target file first and confirm the inline link lives in a paragraph that genuinely discusses inspection/quality. If the target file does not contain a suitable host paragraph, I will report back and not force-fit the link.

---

## E. Placeholder page handling

Owner condition #5: placeholder pages must not pretend to have completed functionality. Both pages retain their current placeholder notice. Only one additional link is added.

### E.1 `/find-products` — `apps/web/src/app/find-products/page.tsx`

The page currently has one link: "Back to home". Add a second link below the existing "Back to home" button, in the same flex row or on a new line:

```tsx
<Link
  href="/request-quotation"
  className="mt-6 inline-flex rounded-md border border-brand-gold px-4 py-2 text-sm font-semibold text-brand-gold hover:bg-brand-gold/10 focus:outline-none focus:ring-2 focus:ring-brand-gold sm:ml-3"
>
  Request a quotation instead
</Link>
```

- Placeholder paragraph remains unchanged.
- No new fake form, no new fake search UI, no implication that product-discovery works yet.

### E.2 `/connect-suppliers` — `apps/web/src/app/connect-suppliers/page.tsx`

Same pattern. Add a second link below "Back to home":

```tsx
<Link
  href="/request-quotation"
  className="mt-6 inline-flex rounded-md border border-brand-gold px-4 py-2 text-sm font-semibold text-brand-gold hover:bg-brand-gold/10 focus:outline-none focus:ring-2 focus:ring-brand-gold sm:ml-3"
>
  Request a quotation instead
</Link>
```

- Placeholder paragraph (including the §6.F consent-gating note) remains unchanged.
- No fake supplier directory, no fake introduction form.

---

## F. Files that will be touched

Exact list (14 files). Before/after summary each.

| # | File | Change summary |
|---|---|---|
| 1 | `apps/web/src/i18n/dictionaries/en.ts` | Trim 9 titles + 7 descriptions per §A tables |
| 2 | `apps/web/src/i18n/dictionaries/id.ts` | Mirror A.1–A.11 where ID copy exists; DRAFT mode preserved |
| 3 | `apps/web/src/components/landing/search-card.tsx` | Add §B.1 secondary link below submit button |
| 4 | `apps/web/src/components/services/hero.tsx` | Add §B.2 third CTA button |
| 5 | `apps/web/src/components/services/small-orders.tsx` | **NEW FILE** — §C.1 approved-wording section |
| 6 | `apps/web/src/components/services/core-services.tsx` | Add §D.1 inline link at end of quality-supervision card body |
| 7 | `apps/web/src/app/services/page.tsx` | Mount `<ServicesSmallOrders />` between hero and core-services |
| 8 | `apps/web/src/components/world-delivery/hero.tsx` | Add §B.3 third CTA button |
| 9 | `apps/web/src/components/container-supervision/hero.tsx` | Add §B.4 third CTA + §C.3 single-container sentence |
| 10 | `apps/web/src/components/secure-trade/closing.tsx` | Replace secondary CTA with §B.5 quotation link |
| 11 | `apps/web/src/components/secure-trade/what-buyers-pay-for.tsx` | Add §D.3 inline link (conditional on finding suitable host paragraph) |
| 12 | `apps/web/src/components/our-expertise/closing-cta.tsx` | Add §B.6 third CTA button |
| 13 | `apps/web/src/components/our-expertise/opening-principle.tsx` | Add §C.2 approved-wording paragraph |
| 14 | `apps/web/src/components/our-expertise/specialist-expertise.tsx` | Add §D.2 inline link |
| 15 | `apps/web/src/components/suppliers/final-cta.tsx` | Add §B.7 tertiary link line |
| 16 | `apps/web/src/app/find-products/page.tsx` | Add §E.1 second link |
| 17 | `apps/web/src/app/connect-suppliers/page.tsx` | Add §E.2 second link |

Total: 17 files touched (14 edited, 1 new, 2 page-level app route files).

**Explicitly not touched:**
- `apps/web/src/lib/seo.ts`, `robots.ts`, `sitemap.ts`, `layout.tsx` — Phase 2 artefacts are frozen.
- `apps/web/src/components/request-quotation/*` — quotation form untouched (Option B-1 recommended).
- Founder copy, team names, factory partners, certifications, statistics — unchanged.
- Any image asset — unchanged.
- `MEMORY.md`, `CLAUDE.md`, `.env*`, DNS, git — unchanged.

---

## G. Verification gates after apply

Once (and only when) owner approves and the edits are made, the apply-phase will run:

1. `pnpm --filter @indoniseamade/web typecheck`
2. `pnpm --filter @indoniseamade/web lint` (strict `--max-warnings=0` already in the script)
3. `pnpm --filter @indoniseamade/web test` (vitest 7/7 must still pass)
4. Dev-server live-probe on `/`, `/services`, `/our-expertise`, `/container-supervision`, `/secure-trade`, `/global-delivery`, `/suppliers`, `/find-products`, `/connect-suppliers` — confirm the new strings render and the new CTAs navigate.
5. `curl -s localhost:PORT/ | grep -o '<title>[^<]*</title>'` for each of the 9 pages whose title changed — confirm the exact new string appears.

No commit. No push. No DNS. No deploy.

---

## H. What to approve

The owner's reply should indicate one of:

- **Approve as-is (Option B-1, no form prefill):** proceed to apply §A–§F exactly as listed.
- **Approve with Option B-2 (add `?service=` prefill to quotation form):** same §A–§F, plus a separate change to `quotation-form.tsx` (~15 lines of `useSearchParams` + `useEffect` to pre-select the service dropdown). I will present that diff for a second review before applying.
- **Approve only some sections:** name the section letters/numbers to apply (e.g. "A only, hold B/C/D/E/F").
- **Reject specific strings:** identify the §A row(s) to re-draft; I will not apply any of §A until every row is approved.

No edits will be made until one of these is sent.
