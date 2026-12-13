# REPORT.md — Indonesian Product Discovery Capability Test
**Date:** 2026-12-12 · **Authorisation:** Founder Directive — Claude Web Hacker · **Scope:** sandbox only (`_experiments/shopee-capability-test-2026-12-12/`).

## 1. Headline

- **56 Indonesian product records** retrieved and normalised into a consistent schema, with **3 carrying a numeric price**, **56 carrying image source URLs**, and **25 distinct supplier names** across **14 breadcrumb-category paths**.
- Primary productive source: **Indonetwork (indonetwork.co.id)** — B2B directory. Rich schema.org `Product` + `BreadcrumbList` JSON-LD on every tested listing (56/56 with VERIFIED title).
- Shopee itself (shopee.co.id) is **not usable for product extraction via ordinary permitted access**. Homepage + search pages return 200 but with a JS-only app shell; direct product URLs return 200 but with 297-char "please log in" shells. robots.txt grants crawling to Googlebot/Bingbot specifically — not to generic browsers.
- Within the capability bounds set by the directive, **the practical path to Indonesian product discovery is Indonetwork + similar B2B directories**, not consumer-marketplace scraping.

## 2. BUILT

All outputs live in `_experiments/shopee-capability-test-2026-12-12/`:

| File | Purpose |
|---|---|
| `01-recon.mjs` | Homepage recon across 10 Indonesian sources |
| `02-category-probe.mjs` | Category + search page probe (11 URLs) |
| `03-indonetwork-sample.mjs` | Deep inspection of 1 Indonetwork product page |
| `04-category-discovery.mjs` | Enumerate product URLs across 14 Indonetwork `/k/` categories |
| `05-extract-products.mjs` | Visit sampled product URLs, extract JSON-LD + body fields |
| `06-shopee-direct.mjs` | Direct Shopee product-URL test (incl. robots.txt + sitemap) |
| `07-google-search-shopee.mjs` | Google Search as a Shopee discovery channel |
| `08-build-deliverables.mjs` | Consolidate all outputs (this report) |
| `products.json` | 56 normalised product records (research dataset) |
| `products.csv` | Spreadsheet-friendly view of the same |
| `categories.md` | Category coverage summary |
| `source-register.md` | Per-source access status |
| `data-quality.md` | Evidence-status breakdown per field |
| `raw/` | Raw HTML + intermediate JSON from each stage (reference only) |

## 3. RETRIEVED

Per product, the following fields are now available as structured data:

| Field | Status on Indonetwork |
|---|---|
| product_title | VERIFIED (JSON-LD) |
| product_sku | VERIFIED (JSON-LD sku) |
| product_url | VERIFIED |
| supplier_display_name | VERIFIED (JSON-LD brand.name) |
| listed_price | SOURCE-DISPLAYED or SUPPLIER_CONFIRMATION (placeholder-handling applied) |
| listed_currency | VERIFIED (IDR) |
| availability_label | SOURCE-DISPLAYED (schema availability URL) |
| breadcrumb_category / subcategory | VERIFIED (JSON-LD BreadcrumbList) |
| description_excerpt | VERIFIED (JSON-LD description, excerpt only) |
| image_source_urls | VERIFIED (JSON-LD image array; URLs only, not rehosted) |
| minimum_order_quantity | SOURCE-DISPLAYED (parsed from body text) |
| last_updated_source | SOURCE-DISPLAYED (parsed from body text) |
| variations / specs / dimensions / packaging / seller_location / mfg claim / offering type | UNAVAILABLE or SUPPLIER_CONFIRMATION |

## 4. VERIFIED (checks performed)

- Playwright default Chromium headless successfully opened each tested Indonetwork product page and extracted the `application/ld+json` script blocks (56/56 with a valid SKU).
- BreadcrumbList categories cross-checked against the discovery category: most sampled products' breadcrumbs sit under the expected top-level parent, confirming the `/k/<slug>` listing is a genuine category page (not a homepage fallback).
- Placeholder-price pattern (`Rp 123 / IDR 123`) **confirmed empirically** on 19/56 records — this is the site convention, not a fetch error. Pipeline flags these as SUPPLIER_CONFIRMATION.
- Shopee `robots.txt` retrieved (2,795 bytes) — explicitly names Googlebot + Bingbot + crawl-delay 0.1s; disallows `/user/`, `/cart/`, `/order/`, etc. for all crawlers.
- Images **not downloaded**. Only image URLs were stored in the research dataset. No republication performed.

## 5. REMAINING (additional opportunities)

1. **Supplier-profile join.** Each Indonetwork product links to a supplier profile (separate URL) carrying city, year established, verification tier, and sometimes WhatsApp. A second-pass joiner fetches these per supplier. Adds seller_location, builds up supplier_count.
2. **Depth-expansion.** 691 URLs were discovered across 14 categories on a single homepage pass. Each category paginates — a second-pass depth crawl (page 2..N) would multiply the discovery by ~20–50×.
3. **Spec parser.** Indonetwork seller-authored product descriptions contain unstructured specs (size, material, weight, moq, packaging). An LLM-based parser could normalise them with a confidence score.
4. **Image licence workflow.** A supplier-side opt-in form could legitimise image rehosting; current state is URL-metadata-only.
5. **Shopee via Google cache** was blocked by Google CAPTCHA at programmatic volume. A manual + Bing or a lower-rate scheduled approach may still extract some Shopee URL discovery but detail pages would still shell-out.
6. **Other B2B directories** (ptglobalbikinikami, exim, trade portals) not yet tested; the same JSON-LD + breadcrumb pattern is common.

## 6. BLOCKED (genuine technical / access limitations)

| Source | Behaviour | Notes |
|---|---|---|
| **Shopee product pages** | 200 + empty shell / "please log in" | Product data gated behind client-side JS + session fingerprinting. No permitted-access route. |
| **Shopee search/category** | 200 + site-wide JSON-LD only | Client-rendered. Visible in a logged-in browser only. |
| **Blibli homepage** | 403 | Access denied to default Playwright UA. No bypass attempted. |
| **Indotrading homepage** | 403 + Cloudflare challenge | No bypass attempted. |
| **Tokopedia homepage** | DNS/network error (71 ms) | Needs further investigation; may be region/DNS. |
| **Bukalapak category URLs** | 404 under guessed slug patterns | Correct slug list not derived yet. Homepage is accessible (200). |
| **Google Search (programmatic `site:shopee.co.id`)** | CAPTCHA / unusual-traffic page | No bypass attempted. |
| **Government directory (kemenperin.go.id)** | 200 but no product links visible in rendered HTML | Likely needs a specific deep URL rather than the index. |

## 7. COMMERCIAL FINDINGS

**Can we build an Indonesian product-discovery service from freely available web data?** Partially.

1. **Shopee is not the right source.** The platform's anti-automation posture, image copyright exposure, and PDP Law stance around seller personal data make consumer-marketplace scraping both technically blocked and legally fragile. The directive accepts this: investigate but stay inside permitted access. Within those boundaries, Shopee yields zero product records per hour.
2. **Indonetwork is the practical primary source.** Rich JSON-LD on every tested page, breadcrumb categories, supplier/brand labelling, image URLs, MOQ text. 56 products extracted in ~90 seconds of retrieval time. Scales linearly with page budget.
3. **Supplier-level classification is the real missing piece.** Indonetwork does not expose a structured "this seller manufactures this product in Indonesia" flag. Many high-signal listings (Grundfos, PILZ, VALQUA) are foreign-brand imports — the opposite of IndoniseaMade's stated positioning. The commercial directory needs: (a) a product-vs-service filter, (b) a supplier-profile join carrying city + year-established, (c) a manufacturer-vs-distributor classifier that checks brand origin against supplier identity.
4. **Prices are weak evidence.** 19/56 records carry the `Rp 123` placeholder (= "price on request"). The remaining 3 carry displayed prices which are marketplace offers, not factory quotations. Buyer-facing display must reflect this — the existing IndoniseaMade `price_basis` + `price_note` pattern already fits this reality.
5. **Images cannot be casually re-hosted.** Legal exposure sits with the seller or brand owner, not the marketplace. A production directory needs supplier-side opt-in before any image flows beyond URL metadata.
6. **Discovery yield is genuine.** 691 product URLs on a single pass of 14 category homepages — meaning a weekly scheduled 1-hour crawl under permitted access could maintain a multi-thousand-row research register without any ToS circumvention.

**Minimum viable product-discovery pipeline** (if authorised to proceed beyond sandbox):
1. Nightly Indonetwork category-homepage crawl → product URL register.
2. Per-URL retrieval of Product + BreadcrumbList JSON-LD.
3. Supplier-profile join on each distinct brand.
4. LLM pass for spec/MOQ normalisation.
5. Research-only register — NOT a buyer-facing catalogue.
6. Supplier-opt-in workflow before anything moves from "research register" to "IndoniseaMade listing".
7. Legal review of all of the above (platform ToS + PDP Law + copyright + GDPR) before Phase 1 Day 1.

## 8. Strict separation from the live application

- No production database write performed.
- No Supabase schema touched.
- No IndoniseaMade catalogue entry created from retrieved data.
- No deployment.
- No git commit. No push.
- All outputs live only in `_experiments/shopee-capability-test-2026-12-12/`.
- No product image file has been downloaded. Image references in `products.json` are source URLs only.
- No complete seller descriptions were copied; `description_excerpt` carries the schema.org truncated `description` string (ends with `…` — site-provided).

## 9. Appendix — retrieval sample

First 3 records (illustrative, full dataset in `products.json`):

```json
[
  {
    "index": 1,
    "url": "https://www.indonetwork.co.id/product/glasswool-peredam-panas-25mm-x-120cm-x30m-7689046",
    "http_status": 200,
    "product_title": "Glasswool Peredam panas 25mm x 120cm x30m",
    "product_sku": "7689046",
    "supplier_display_name": "Sarana Packing Jakarta",
    "breadcrumb_category": "Bahan Bangunan",
    "breadcrumb_subcategory": "Peredam Panas Atap",
    "listed_price": null,
    "listed_currency": null,
    "price_note": "Indonetwork placeholder value (Rp 123) — supplier has not published a numeric price; quote on request.",
    "minimum_order_quantity": "1 Roll",
    "availability_label": "https://schema.org/InStock",
    "image_source_urls_count": 1,
    "evidence_title": "VERIFIED",
    "evidence_price": "SUPPLIER_CONFIRMATION"
  },
  {
    "index": 2,
    "url": "https://www.indonetwork.co.id/product/glasswool-aluminium-peredam-tahan-panas-density-16kg-m3-tebal-25mm-7689045",
    "http_status": 200,
    "product_title": "Glasswool Aluminium Peredam Tahan Panas Density 16Kg m3 Tebal 25mm",
    "product_sku": "7689045",
    "supplier_display_name": "Sarana Packing Jakarta",
    "breadcrumb_category": "Bahan Bangunan",
    "breadcrumb_subcategory": "Peredam Panas Atap",
    "listed_price": null,
    "listed_currency": null,
    "price_note": null,
    "minimum_order_quantity": "1 Roll",
    "availability_label": null,
    "image_source_urls_count": 1,
    "evidence_title": "VERIFIED",
    "evidence_price": "UNAVAILABLE"
  },
  {
    "index": 3,
    "url": "https://www.indonetwork.co.id/product/aklirik-sheet-bening-potongan-3mm-x-425cm-x-90-cm-aklirik-lembaran-7350661",
    "http_status": 200,
    "product_title": "aklirik sheet bening potongan 3mm x 42,5cm x 90 cm ( aklirik lembaran)",
    "product_sku": "7350661",
    "supplier_display_name": "Bayu Jaya Packing",
    "breadcrumb_category": "Bahan Bangunan",
    "breadcrumb_subcategory": "Kaca & Cermin",
    "listed_price": null,
    "listed_currency": null,
    "price_note": "Indonetwork placeholder value (Rp 123) — supplier has not published a numeric price; quote on request.",
    "minimum_order_quantity": "1 Pcs",
    "availability_label": "https://schema.org/InStock",
    "image_source_urls_count": 1,
    "evidence_title": "VERIFIED",
    "evidence_price": "SUPPLIER_CONFIRMATION"
  }
]
```
