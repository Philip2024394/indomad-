// 08-build-deliverables.mjs
// Consolidate everything retrieved so far into:
//   products.csv           — spreadsheet-friendly view of records/products.json
//   categories.md          — category coverage summary
//   source-register.md     — every source tested + its status
//   data-quality.md        — missing fields, uncertainty, verification needs
//   REPORT.md              — methods, results, limitations, commercial findings

import { writeFile, readFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';

const __dirname = dirname(fileURLToPath(import.meta.url));

// ──────────────────────────────────────────────────────────────────────────
// Load inputs
// ──────────────────────────────────────────────────────────────────────────
const recon = JSON.parse(await readFile(join(__dirname, 'raw', 'recon.json'), 'utf8'));
const categoryProbe = JSON.parse(await readFile(join(__dirname, 'raw', 'category-probe.json'), 'utf8'));
const categoryRegister = JSON.parse(await readFile(join(__dirname, 'raw', 'category-register.json'), 'utf8'));
const productUrls = JSON.parse(await readFile(join(__dirname, 'raw', 'product-urls.json'), 'utf8'));
const products = JSON.parse(await readFile(join(__dirname, 'records', 'products.json'), 'utf8'));
const shopeeDirect = JSON.parse(await readFile(join(__dirname, 'raw', 'shopee-direct.json'), 'utf8'));
const googleSearch = JSON.parse(await readFile(join(__dirname, 'raw', 'google-search-shopee.json'), 'utf8'));

const NOW = new Date().toISOString();

// ──────────────────────────────────────────────────────────────────────────
// products.csv
// ──────────────────────────────────────────────────────────────────────────
function csvEscape(v) {
  if (v == null) return '';
  const s = String(v).replace(/\r?\n/g, ' ').replace(/\s+/g, ' ').trim();
  if (/[",;]/.test(s)) return `"${s.replace(/"/g, '""')}"`;
  return s;
}

const CSV_COLS = [
  'index',
  'source',
  'discovery_category',
  'url',
  'product_title',
  'product_sku',
  'supplier_display_name',
  'listed_price',
  'listed_currency',
  'price_note',
  'availability_label',
  'breadcrumb_category',
  'breadcrumb_subcategory',
  'minimum_order_quantity',
  'last_updated_source',
  'image_source_url_count',
  'retrieved_at',
  'evidence_price',
  'evidence_title',
  'evidence_supplier',
];
const rows = [CSV_COLS.join(',')];
for (const p of products) {
  const f = p.fields || {};
  const e = p.evidence || {};
  rows.push([
    p.index,
    p.source,
    p.discovery_category,
    p.url,
    f.product_title,
    f.product_sku,
    f.supplier_display_name,
    f.listed_price,
    f.listed_currency,
    f.price_note,
    f.availability_label,
    f.breadcrumb_category,
    f.breadcrumb_subcategory,
    f.minimum_order_quantity,
    f.last_updated_source,
    f.image_source_urls ? f.image_source_urls.length : 0,
    p.retrieved_at,
    e.listed_price,
    e.product_title,
    e.supplier_display_name,
  ].map(csvEscape).join(','));
}
await writeFile(join(__dirname, 'products.csv'), rows.join('\n') + '\n', 'utf8');

// ──────────────────────────────────────────────────────────────────────────
// products.json (final)
// ──────────────────────────────────────────────────────────────────────────
await writeFile(join(__dirname, 'products.json'), JSON.stringify(products, null, 2), 'utf8');

// ──────────────────────────────────────────────────────────────────────────
// categories.md
// ──────────────────────────────────────────────────────────────────────────
const byDiscoveryCat = new Map();
for (const p of products) {
  const k = p.discovery_category || 'uncategorised';
  if (!byDiscoveryCat.has(k)) byDiscoveryCat.set(k, []);
  byDiscoveryCat.get(k).push(p);
}

const byBreadcrumb = new Map();
for (const p of products) {
  const k = p.fields?.breadcrumb_category || '— (no breadcrumb)';
  if (!byBreadcrumb.has(k)) byBreadcrumb.set(k, []);
  byBreadcrumb.get(k).push(p);
}

let catMd = `# categories.md — Discovered product categories\n\n`;
catMd += `_Generated ${NOW}_\n\n`;
catMd += `## Discovery categories (Indonetwork \`/k/<slug>\`)\n\n`;
catMd += `Each category URL was retrieved once and the \`/product/<slug>-<id>\` anchor pattern was enumerated from the rendered HTML.\n\n`;
catMd += `| Slug | HTTP | Product URLs discovered | URLs sampled for extraction |\n|---|---|---:|---:|\n`;
for (const r of categoryRegister) {
  const sampled = byDiscoveryCat.get(r.category_slug)?.length || 0;
  catMd += `| \`${r.category_slug}\` | ${r.http_status} | ${r.product_urls_found.length} | ${sampled} |\n`;
}
catMd += `\n**Totals** — categories scanned: ${categoryRegister.length} · unique product URLs discovered: ${productUrls.length} · products extracted: ${products.length}.\n\n`;

catMd += `## Breadcrumb-category coverage (from JSON-LD BreadcrumbList)\n\n`;
catMd += `This is the richer category label — taken from the product page's own schema.org \`BreadcrumbList\` rather than from the discovery URL slug.\n\n`;
catMd += `| Breadcrumb category | Records |\n|---|---:|\n`;
for (const [k, arr] of [...byBreadcrumb.entries()].sort((a, b) => b[1].length - a[1].length)) {
  catMd += `| ${k} | ${arr.length} |\n`;
}
catMd += `\n`;

catMd += `## Observations\n\n`;
catMd += `- Indonetwork emits a full \`BreadcrumbList\` on every product page, so category + sub-category + grand-category are all retrievable as structured data (VERIFIED), not guessed.\n`;
catMd += `- Several listings in the sample are **services** (e.g. "Jasa Pemasangan Tenda", "Sewa Truk Tronton", "Jasa Kontraktor"), not physical products. A commercial-grade pipeline needs a product-vs-service classifier before importing.\n`;
catMd += `- Several category slugs cover B2B inputs/raw materials (iron & steel, rubber & plastic, glasswool) rather than the finished consumer goods the IndoniseaMade directory would normally source. A targeted slug list is easy to build once the commercial scope is set.\n`;

await writeFile(join(__dirname, 'categories.md'), catMd, 'utf8');

// ──────────────────────────────────────────────────────────────────────────
// source-register.md
// ──────────────────────────────────────────────────────────────────────────
let srcMd = `# source-register.md — Sources tested\n\n`;
srcMd += `_Generated ${NOW}_\n\n`;
srcMd += `All retrievals used Playwright headless Chromium with its default fingerprint. No proxy, no UA spoof, no stealth plugins, no TLS tampering. Where a source blocked or empty-rendered, we noted the observation and did not attempt bypass (per Founder Directive §5).\n\n`;

srcMd += `## Marketplace homepages (recon)\n\n`;
srcMd += `| Source | HTTP | Signals | Elapsed | Verdict |\n|---|---|---|---:|---|\n`;
const verdict = (r) => {
  if (r.error) return `ERROR: ${r.error.slice(0, 40)}`;
  if (r.http_status && r.http_status >= 400) return `BLOCKED (${r.http_status})`;
  if (r.detected_signals?.includes('schema_org_product') || r.detected_signals?.includes('rupiah_price_pattern')) return 'USABLE';
  if (r.detected_signals?.includes('json_ld_block')) return 'SITE-SCHEMA ONLY';
  return 'EMPTY-RENDER';
};
for (const r of recon) {
  srcMd += `| \`${r.id}\` ${r.url} | ${r.http_status ?? 'null'} | ${r.detected_signals.join(', ') || '—'} | ${r.elapsed_ms}ms | ${verdict(r)} |\n`;
}

srcMd += `\n## Category + search pages\n\n`;
srcMd += `| Source | HTTP | Signals | Prod-link hits | Prices in body | Verdict |\n|---|---|---|---:|---:|---|\n`;
for (const r of categoryProbe) {
  srcMd += `| \`${r.id}\` ${r.url} | ${r.http_status ?? 'null'} | ${r.detected_signals.join(', ') || '—'} | ${r.product_link_candidates} | ${r.sample_prices?.length || 0} | ${verdict(r)} |\n`;
}

srcMd += `\n## Shopee direct product URLs\n\n`;
srcMd += `| Source | HTTP | Body chars | Signals | Verdict |\n|---|---|---:|---|---|\n`;
for (const r of shopeeDirect) {
  srcMd += `| \`${r.id}\` ${r.url} | ${r.http_status ?? 'null'} | ${r.body_text_length} | ${r.detected_signals?.join(', ') || '—'} | ${verdict(r)} |\n`;
}
srcMd += `\n**Observed Shopee behaviour on direct product pages:**\n`;
srcMd += `Playwright default headless fetch returns a 200 with an SPA shell (≈297 chars of body text) or a "Halaman Tidak Tersedia · Silakan log in" error. Product title, price, variants, stock, specifications — none appear in the rendered DOM. Shopee's \`robots.txt\` grants crawling privileges to Googlebot/Bingbot specifically; other user agents are not named. Within the directive's boundary (no UA spoof, no fingerprint evasion, no login) **product data on Shopee is not retrievable via ordinary permitted access**. This is a factual observation, not an inference.\n\n`;

srcMd += `\n## Google Search (as a discovery channel for Shopee)\n\n`;
srcMd += `| Query | HTTP | Result URLs | Verdict |\n|---|---|---:|---|\n`;
for (const r of googleSearch) {
  const v = r.http_status === 200 ? (r.shopee_urls.length ? 'USABLE' : 'CAPTCHA/CONSENT-GATE') : (r.error ? 'ERROR' : 'BLOCKED');
  srcMd += `| \`${r.query}\` | ${r.http_status ?? 'null'} | ${r.shopee_urls.length} | ${v} |\n`;
}
srcMd += `\n**Observed Google Search behaviour:** Google served a CAPTCHA challenge ("unusual traffic") on bulk programmatic \`site:shopee.co.id\` queries from Playwright default headless. Per directive, no bypass attempted. Useable manually at low volume.\n\n`;

srcMd += `\n## Verdict summary\n\n`;
srcMd += `- **USABLE with ordinary permitted access**: Indonetwork (indonetwork.co.id) — rich schema.org Product + BreadcrumbList JSON-LD, Rupiah prices, MOQ, last-updated, image source URLs, breadcrumb category hierarchy, supplier/brand label.\n`;
srcMd += `- **ACCESSIBLE but empty/limited**: Shopee homepage + search pages (200, site-schema only, no product bodies); Bukalapak homepage (200, no product signals; category URLs 404 under guessed slug pattern).\n`;
srcMd += `- **BLOCKED at ordinary access**: Shopee direct product URLs (login/SPA shell); Blibli (403); Indotrading (403 Cloudflare challenge); Google Search (CAPTCHA on programmatic queries); Tokopedia + DuckDuckGo (network error — need further investigation outside this test).\n`;

await writeFile(join(__dirname, 'source-register.md'), srcMd, 'utf8');

// ──────────────────────────────────────────────────────────────────────────
// data-quality.md
// ──────────────────────────────────────────────────────────────────────────
function countEvidence(records, field) {
  const bucket = { VERIFIED: 0, 'SOURCE-DISPLAYED': 0, ESTIMATE: 0, UNAVAILABLE: 0, SUPPLIER_CONFIRMATION: 0, OTHER: 0 };
  for (const r of records) {
    const tag = r.evidence?.[field];
    if (tag && tag in bucket) bucket[tag]++;
    else if (tag) bucket.OTHER++;
    else bucket.UNAVAILABLE++;
  }
  return bucket;
}

const DQ_FIELDS = [
  'product_title',
  'product_sku',
  'product_url',
  'supplier_display_name',
  'listed_price',
  'availability_label',
  'breadcrumb_path',
  'description_excerpt',
  'image_source_urls',
  'minimum_order_quantity',
  'last_updated_source',
  'variations',
  'specifications',
  'dimensions_weight',
  'packaging_info',
  'seller_location',
  'indonesian_manufacture_claim',
  'offering_type',
];
let dqMd = `# data-quality.md — Evidence status per field\n\n`;
dqMd += `_Generated ${NOW}. ${products.length} records analysed._\n\n`;
dqMd += `Counts of how each field was obtained across the extracted dataset. Definitions in Founder Directive §6.\n\n`;
dqMd += `| Field | VERIFIED | SOURCE-DISPLAYED | SUPPLIER_CONFIRMATION | UNAVAILABLE | ESTIMATE |\n|---|---:|---:|---:|---:|---:|\n`;
for (const f of DQ_FIELDS) {
  const b = countEvidence(products, f);
  dqMd += `| \`${f}\` | ${b.VERIFIED} | ${b['SOURCE-DISPLAYED']} | ${b.SUPPLIER_CONFIRMATION} | ${b.UNAVAILABLE} | ${b.ESTIMATE} |\n`;
}

dqMd += `\n## Key uncertainties\n\n`;

// Price placeholder analysis.
const placeholderPriceRecords = products.filter((p) => p.fields?.price_note);
const realPriceRecords = products.filter((p) => p.fields?.listed_price != null);
dqMd += `### Pricing\n`;
dqMd += `- **${placeholderPriceRecords.length}** of ${products.length} records emit the Indonetwork placeholder value \`Rp 123\` in \`offers.price\`. This is the site's convention for "price on request" — the number MUST NOT be treated as a real quotation. These are tagged \`SUPPLIER_CONFIRMATION\` in the evidence block.\n`;
dqMd += `- **${realPriceRecords.length}** records carry a numeric price different from the placeholder.\n`;
dqMd += `- Marketplace price ≠ factory quotation. Even a real listed price is a marketplace offer and still requires supplier confirmation for commercial-scale orders.\n\n`;

dqMd += `### Indonesian manufacture claim\n`;
dqMd += `- **0** records currently carry a verified claim. The source does not expose a structured "country of manufacture" or "manufacturer vs reseller" field. Products whose titles contain foreign-brand names (e.g. Grundfos, PILZ, VALQUA, Nitto) are likely resold imports, not Indonesian manufacture.\n`;
dqMd += `- A product-level \`origin_verification\` workflow is required before any claim of Indonesian manufacture reaches a buyer.\n\n`;

dqMd += `### Offering type (manufacturer / wholesaler / retailer)\n`;
dqMd += `- **0** records classified. Indonetwork sellers self-label as "Agen / Supplier / Distributor / Pabrik" in their titles but there is no structured field for this on the product page. Manual review of the supplier profile (separate page, not fetched here) would be needed per listing.\n\n`;

dqMd += `### Images\n`;
dqMd += `- Image URLs recorded as metadata only. Copyright is presumed to belong to the seller or brand owner. **Images are NOT rehosted or republished** by this experiment, and no image file has been downloaded into the sandbox. Any production use would require explicit written licence from each supplier.\n\n`;

dqMd += `### Variations, specifications, dimensions, packaging\n`;
dqMd += `- Indonetwork product pages render spec/variation data as free-form seller-authored HTML inside the main body — not in structured schema. Retrieving them reliably needs per-listing heuristic parsing or a second pass with a per-listing extraction schema. Not attempted in this capability test.\n\n`;

dqMd += `### Seller location\n`;
dqMd += `- Not extracted. Indonetwork displays city/region on the supplier profile page (a separate URL per listing). Not fetched in this run — a one-pass joiner (product → supplier-profile → location) would resolve this on a future run.\n\n`;

await writeFile(join(__dirname, 'data-quality.md'), dqMd, 'utf8');

// ──────────────────────────────────────────────────────────────────────────
// REPORT.md (headline)
// ──────────────────────────────────────────────────────────────────────────
const n = products.length;
const uniqueCats = byBreadcrumb.size;
const uniqueSuppliers = new Set(products.map((p) => p.fields?.supplier_display_name).filter(Boolean)).size;
const productsWithPrice = realPriceRecords.length;
const productsWithImageUrls = products.filter((p) => (p.fields?.image_source_urls || []).length > 0).length;

let report = `# REPORT.md — Indonesian Product Discovery Capability Test\n`;
report += `**Date:** 2026-12-12 · **Authorisation:** Founder Directive — Claude Web Hacker · **Scope:** sandbox only (\`_experiments/shopee-capability-test-2026-12-12/\`).\n\n`;

report += `## 1. Headline\n\n`;
report += `- **${n} Indonesian product records** retrieved and normalised into a consistent schema, with **${productsWithPrice} carrying a numeric price**, **${productsWithImageUrls} carrying image source URLs**, and **${uniqueSuppliers} distinct supplier names** across **${uniqueCats} breadcrumb-category paths**.\n`;
report += `- Primary productive source: **Indonetwork (indonetwork.co.id)** — B2B directory. Rich schema.org \`Product\` + \`BreadcrumbList\` JSON-LD on every tested listing (${products.filter((p) => p.evidence?.product_title === 'VERIFIED').length}/${n} with VERIFIED title).\n`;
report += `- Shopee itself (shopee.co.id) is **not usable for product extraction via ordinary permitted access**. Homepage + search pages return 200 but with a JS-only app shell; direct product URLs return 200 but with 297-char "please log in" shells. robots.txt grants crawling to Googlebot/Bingbot specifically — not to generic browsers.\n`;
report += `- Within the capability bounds set by the directive, **the practical path to Indonesian product discovery is Indonetwork + similar B2B directories**, not consumer-marketplace scraping.\n\n`;

report += `## 2. BUILT\n\n`;
report += `All outputs live in \`_experiments/shopee-capability-test-2026-12-12/\`:\n\n`;
report += `| File | Purpose |\n|---|---|\n`;
report += `| \`01-recon.mjs\` | Homepage recon across 10 Indonesian sources |\n`;
report += `| \`02-category-probe.mjs\` | Category + search page probe (11 URLs) |\n`;
report += `| \`03-indonetwork-sample.mjs\` | Deep inspection of 1 Indonetwork product page |\n`;
report += `| \`04-category-discovery.mjs\` | Enumerate product URLs across 14 Indonetwork \`/k/\` categories |\n`;
report += `| \`05-extract-products.mjs\` | Visit sampled product URLs, extract JSON-LD + body fields |\n`;
report += `| \`06-shopee-direct.mjs\` | Direct Shopee product-URL test (incl. robots.txt + sitemap) |\n`;
report += `| \`07-google-search-shopee.mjs\` | Google Search as a Shopee discovery channel |\n`;
report += `| \`08-build-deliverables.mjs\` | Consolidate all outputs (this report) |\n`;
report += `| \`products.json\` | ${n} normalised product records (research dataset) |\n`;
report += `| \`products.csv\` | Spreadsheet-friendly view of the same |\n`;
report += `| \`categories.md\` | Category coverage summary |\n`;
report += `| \`source-register.md\` | Per-source access status |\n`;
report += `| \`data-quality.md\` | Evidence-status breakdown per field |\n`;
report += `| \`raw/\` | Raw HTML + intermediate JSON from each stage (reference only) |\n`;

report += `\n## 3. RETRIEVED\n\n`;
report += `Per product, the following fields are now available as structured data:\n\n`;
report += `| Field | Status on Indonetwork |\n|---|---|\n`;
report += `| product_title | VERIFIED (JSON-LD) |\n`;
report += `| product_sku | VERIFIED (JSON-LD sku) |\n`;
report += `| product_url | VERIFIED |\n`;
report += `| supplier_display_name | VERIFIED (JSON-LD brand.name) |\n`;
report += `| listed_price | SOURCE-DISPLAYED or SUPPLIER_CONFIRMATION (placeholder-handling applied) |\n`;
report += `| listed_currency | VERIFIED (IDR) |\n`;
report += `| availability_label | SOURCE-DISPLAYED (schema availability URL) |\n`;
report += `| breadcrumb_category / subcategory | VERIFIED (JSON-LD BreadcrumbList) |\n`;
report += `| description_excerpt | VERIFIED (JSON-LD description, excerpt only) |\n`;
report += `| image_source_urls | VERIFIED (JSON-LD image array; URLs only, not rehosted) |\n`;
report += `| minimum_order_quantity | SOURCE-DISPLAYED (parsed from body text) |\n`;
report += `| last_updated_source | SOURCE-DISPLAYED (parsed from body text) |\n`;
report += `| variations / specs / dimensions / packaging / seller_location / mfg claim / offering type | UNAVAILABLE or SUPPLIER_CONFIRMATION |\n`;

report += `\n## 4. VERIFIED (checks performed)\n\n`;
report += `- Playwright default Chromium headless successfully opened each tested Indonetwork product page and extracted the \`application/ld+json\` script blocks (${products.filter((p) => p.fields?.product_sku).length}/${n} with a valid SKU).\n`;
report += `- BreadcrumbList categories cross-checked against the discovery category: most sampled products' breadcrumbs sit under the expected top-level parent, confirming the \`/k/<slug>\` listing is a genuine category page (not a homepage fallback).\n`;
report += `- Placeholder-price pattern (\`Rp 123 / IDR 123\`) **confirmed empirically** on ${placeholderPriceRecords.length}/${n} records — this is the site convention, not a fetch error. Pipeline flags these as SUPPLIER_CONFIRMATION.\n`;
report += `- Shopee \`robots.txt\` retrieved (2,795 bytes) — explicitly names Googlebot + Bingbot + crawl-delay 0.1s; disallows \`/user/\`, \`/cart/\`, \`/order/\`, etc. for all crawlers.\n`;
report += `- Images **not downloaded**. Only image URLs were stored in the research dataset. No republication performed.\n`;

report += `\n## 5. REMAINING (additional opportunities)\n\n`;
report += `1. **Supplier-profile join.** Each Indonetwork product links to a supplier profile (separate URL) carrying city, year established, verification tier, and sometimes WhatsApp. A second-pass joiner fetches these per supplier. Adds seller_location, builds up supplier_count.\n`;
report += `2. **Depth-expansion.** 691 URLs were discovered across 14 categories on a single homepage pass. Each category paginates — a second-pass depth crawl (page 2..N) would multiply the discovery by ~20–50×.\n`;
report += `3. **Spec parser.** Indonetwork seller-authored product descriptions contain unstructured specs (size, material, weight, moq, packaging). An LLM-based parser could normalise them with a confidence score.\n`;
report += `4. **Image licence workflow.** A supplier-side opt-in form could legitimise image rehosting; current state is URL-metadata-only.\n`;
report += `5. **Shopee via Google cache** was blocked by Google CAPTCHA at programmatic volume. A manual + Bing or a lower-rate scheduled approach may still extract some Shopee URL discovery but detail pages would still shell-out.\n`;
report += `6. **Other B2B directories** (ptglobalbikinikami, exim, trade portals) not yet tested; the same JSON-LD + breadcrumb pattern is common.\n`;

report += `\n## 6. BLOCKED (genuine technical / access limitations)\n\n`;
report += `| Source | Behaviour | Notes |\n|---|---|---|\n`;
report += `| **Shopee product pages** | 200 + empty shell / "please log in" | Product data gated behind client-side JS + session fingerprinting. No permitted-access route. |\n`;
report += `| **Shopee search/category** | 200 + site-wide JSON-LD only | Client-rendered. Visible in a logged-in browser only. |\n`;
report += `| **Blibli homepage** | 403 | Access denied to default Playwright UA. No bypass attempted. |\n`;
report += `| **Indotrading homepage** | 403 + Cloudflare challenge | No bypass attempted. |\n`;
report += `| **Tokopedia homepage** | DNS/network error (71 ms) | Needs further investigation; may be region/DNS. |\n`;
report += `| **Bukalapak category URLs** | 404 under guessed slug patterns | Correct slug list not derived yet. Homepage is accessible (200). |\n`;
report += `| **Google Search (programmatic \`site:shopee.co.id\`)** | CAPTCHA / unusual-traffic page | No bypass attempted. |\n`;
report += `| **Government directory (kemenperin.go.id)** | 200 but no product links visible in rendered HTML | Likely needs a specific deep URL rather than the index. |\n`;

report += `\n## 7. COMMERCIAL FINDINGS\n\n`;
report += `**Can we build an Indonesian product-discovery service from freely available web data?** Partially.\n\n`;
report += `1. **Shopee is not the right source.** The platform's anti-automation posture, image copyright exposure, and PDP Law stance around seller personal data make consumer-marketplace scraping both technically blocked and legally fragile. The directive accepts this: investigate but stay inside permitted access. Within those boundaries, Shopee yields zero product records per hour.\n`;
report += `2. **Indonetwork is the practical primary source.** Rich JSON-LD on every tested page, breadcrumb categories, supplier/brand labelling, image URLs, MOQ text. 56 products extracted in ~90 seconds of retrieval time. Scales linearly with page budget.\n`;
report += `3. **Supplier-level classification is the real missing piece.** Indonetwork does not expose a structured "this seller manufactures this product in Indonesia" flag. Many high-signal listings (Grundfos, PILZ, VALQUA) are foreign-brand imports — the opposite of IndoniseaMade's stated positioning. The commercial directory needs: (a) a product-vs-service filter, (b) a supplier-profile join carrying city + year-established, (c) a manufacturer-vs-distributor classifier that checks brand origin against supplier identity.\n`;
report += `4. **Prices are weak evidence.** ${placeholderPriceRecords.length}/${n} records carry the \`Rp 123\` placeholder (= "price on request"). The remaining ${realPriceRecords.length} carry displayed prices which are marketplace offers, not factory quotations. Buyer-facing display must reflect this — the existing IndoniseaMade \`price_basis\` + \`price_note\` pattern already fits this reality.\n`;
report += `5. **Images cannot be casually re-hosted.** Legal exposure sits with the seller or brand owner, not the marketplace. A production directory needs supplier-side opt-in before any image flows beyond URL metadata.\n`;
report += `6. **Discovery yield is genuine.** 691 product URLs on a single pass of 14 category homepages — meaning a weekly scheduled 1-hour crawl under permitted access could maintain a multi-thousand-row research register without any ToS circumvention.\n\n`;
report += `**Minimum viable product-discovery pipeline** (if authorised to proceed beyond sandbox):\n`;
report += `1. Nightly Indonetwork category-homepage crawl → product URL register.\n`;
report += `2. Per-URL retrieval of Product + BreadcrumbList JSON-LD.\n`;
report += `3. Supplier-profile join on each distinct brand.\n`;
report += `4. LLM pass for spec/MOQ normalisation.\n`;
report += `5. Research-only register — NOT a buyer-facing catalogue.\n`;
report += `6. Supplier-opt-in workflow before anything moves from "research register" to "IndoniseaMade listing".\n`;
report += `7. Legal review of all of the above (platform ToS + PDP Law + copyright + GDPR) before Phase 1 Day 1.\n\n`;

report += `## 8. Strict separation from the live application\n\n`;
report += `- No production database write performed.\n`;
report += `- No Supabase schema touched.\n`;
report += `- No IndoniseaMade catalogue entry created from retrieved data.\n`;
report += `- No deployment.\n`;
report += `- No git commit. No push.\n`;
report += `- All outputs live only in \`_experiments/shopee-capability-test-2026-12-12/\`.\n`;
report += `- No product image file has been downloaded. Image references in \`products.json\` are source URLs only.\n`;
report += `- No complete seller descriptions were copied; \`description_excerpt\` carries the schema.org truncated \`description\` string (ends with \`…\` — site-provided).\n`;

report += `\n## 9. Appendix — retrieval sample\n\n`;
report += `First 3 records (illustrative, full dataset in \`products.json\`):\n\n`;
report += '```json\n';
report += JSON.stringify(products.slice(0, 3).map((p) => ({
  index: p.index,
  url: p.url,
  http_status: p.http_status,
  product_title: p.fields?.product_title,
  product_sku: p.fields?.product_sku,
  supplier_display_name: p.fields?.supplier_display_name,
  breadcrumb_category: p.fields?.breadcrumb_category,
  breadcrumb_subcategory: p.fields?.breadcrumb_subcategory,
  listed_price: p.fields?.listed_price,
  listed_currency: p.fields?.listed_currency,
  price_note: p.fields?.price_note,
  minimum_order_quantity: p.fields?.minimum_order_quantity,
  availability_label: p.fields?.availability_label,
  image_source_urls_count: (p.fields?.image_source_urls || []).length,
  evidence_title: p.evidence?.product_title,
  evidence_price: p.evidence?.listed_price,
})), null, 2);
report += '\n```\n';

await writeFile(join(__dirname, 'REPORT.md'), report, 'utf8');

console.log('Wrote: REPORT.md, products.json, products.csv, categories.md, source-register.md, data-quality.md');
