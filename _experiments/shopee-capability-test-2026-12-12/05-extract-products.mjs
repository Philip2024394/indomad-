// 05-extract-products.mjs
// Visit each discovered product URL, pull JSON-LD Product +
// BreadcrumbList + body-text fields, normalise into a consistent
// record. Keeps raw HTML in raw/products/ for reference.
//
// Evidence-status conventions (per directive §6):
//   VERIFIED              = present in a structured source (JSON-LD, meta)
//   SOURCE-DISPLAYED      = shown on the page body but not structured
//   ESTIMATE              = derived, with method noted
//   UNAVAILABLE           = not retrieved
//   SUPPLIER_CONFIRMATION = must be checked with the supplier

import { chromium } from 'playwright';
import { writeFile, readFile, mkdir } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';

const __dirname = dirname(fileURLToPath(import.meta.url));
const RAW_DIR = join(__dirname, 'raw');
const RAW_PRODUCTS_DIR = join(RAW_DIR, 'products');
const RECORDS_DIR = join(__dirname, 'records');
await mkdir(RAW_PRODUCTS_DIR, { recursive: true });
await mkdir(RECORDS_DIR, { recursive: true });

// Which sample of discovered URLs to fetch. We have 691; sample 50
// across categories to keep run time reasonable and give the dataset
// enough breadth for the commercial findings.
const urls = JSON.parse(await readFile(join(RAW_DIR, 'product-urls.json'), 'utf8'));
const register = JSON.parse(await readFile(join(RAW_DIR, 'category-register.json'), 'utf8'));

// Build a category hint map so we can tag the sampled set by their
// discovery category (independent of what the JSON-LD breadcrumb says).
const urlToDiscoveryCategories = new Map();
for (const r of register) {
  for (const u of r.product_urls_found) {
    const list = urlToDiscoveryCategories.get(u) || [];
    list.push(r.category_slug);
    urlToDiscoveryCategories.set(u, list);
  }
}

// Sample strategy: take up to 4 products per discovery category so the
// dataset shows coverage across the 14 categories rather than piling
// into one.
const perCategory = new Map();
const sampled = [];
const MAX_PER_CAT = 4;
for (const u of urls) {
  const cats = urlToDiscoveryCategories.get(u) || ['uncategorised'];
  const firstCat = cats[0];
  const n = perCategory.get(firstCat) || 0;
  if (n < MAX_PER_CAT) {
    sampled.push({ url: u, discovery_category: firstCat });
    perCategory.set(firstCat, n + 1);
  }
}
console.log(`Sampling ${sampled.length} of ${urls.length} products across ${perCategory.size} categories`);

const browser = await chromium.launch({ headless: true });
const ctx = await browser.newContext({ locale: 'id-ID', timezoneId: 'Asia/Jakarta' });

const records = [];

for (let i = 0; i < sampled.length; i++) {
  const { url, discovery_category } = sampled[i];
  const page = await ctx.newPage();
  const start = Date.now();
  const rec = {
    index: i + 1,
    source: 'indonetwork.co.id',
    discovery_category,
    url,
    final_url: null,
    http_status: null,
    retrieved_at: new Date().toISOString(),
    fields: {},
    evidence: {},
    raw_html_path: null,
    error: null,
    elapsed_ms: 0,
  };
  try {
    const resp = await page.goto(url, { waitUntil: 'domcontentloaded', timeout: 30000 });
    rec.http_status = resp?.status() || null;
    rec.final_url = page.url();
    await page.waitForLoadState('networkidle', { timeout: 10000 }).catch(() => {});

    const extracted = await page.evaluate(() => {
      const ldBlocks = Array.from(document.querySelectorAll('script[type="application/ld+json"]'))
        .map((s) => { try { return JSON.parse(s.textContent || '{}'); } catch { return null; } })
        .filter(Boolean);
      const ldProduct = ldBlocks.find((b) => (Array.isArray(b['@type']) ? b['@type'].includes('Product') : b['@type'] === 'Product'));
      const ldBreadcrumb = ldBlocks.find((b) => b['@type'] === 'BreadcrumbList');
      const meta = (sel) => document.querySelector(sel)?.getAttribute('content') || null;
      const text = document.body?.innerText || '';

      // Attempt to pull MOQ ("Minimum Pembelian ... Satuan"), last update,
      // category labels from the body-text area that Indonetwork renders.
      const moqMatch = text.match(/Minimum Pembelian[\s\S]{0,40}?(\d[\d., ]*\s*[A-Za-z]+)/);
      const lastUpdateMatch = text.match(/Update Terakhir[\s\S]{0,30}?(\d{1,2}\/\d{1,2}\/\d{4})/);
      const categoryMatch = text.match(/Kategori\s*([^\n]+)/);
      const brandMatch = text.match(/Merek\s*([^\n]+)/);

      return {
        title: document.title || null,
        h1: document.querySelector('h1')?.textContent?.trim() || null,
        meta_description: meta('meta[name="description"]'),
        og_title: meta('meta[property="og:title"]'),
        og_description: meta('meta[property="og:description"]'),
        og_image: meta('meta[property="og:image"]'),
        ld_product: ldProduct || null,
        ld_breadcrumb: ldBreadcrumb || null,
        all_prices_in_body: Array.from(new Set((text.match(/Rp\s?[\d.,]+/g) || []))).slice(0, 10),
        moq_text: moqMatch ? moqMatch[1].trim() : null,
        last_update: lastUpdateMatch ? lastUpdateMatch[1] : null,
        body_category: categoryMatch ? categoryMatch[1].trim() : null,
        body_brand: brandMatch ? brandMatch[1].trim() : null,
        body_text_length: text.length,
      };
    });

    // Normalise into our target schema with evidence tags.
    const fields = {};
    const evidence = {};

    fields.product_title = extracted.ld_product?.name || extracted.h1 || extracted.og_title || null;
    evidence.product_title = extracted.ld_product?.name ? 'VERIFIED' : (fields.product_title ? 'SOURCE-DISPLAYED' : 'UNAVAILABLE');

    fields.product_sku = extracted.ld_product?.sku || null;
    evidence.product_sku = fields.product_sku ? 'VERIFIED' : 'UNAVAILABLE';

    fields.product_url = url;
    evidence.product_url = 'VERIFIED';

    fields.supplier_display_name = extracted.ld_product?.brand?.name || extracted.body_brand || null;
    evidence.supplier_display_name = extracted.ld_product?.brand?.name
      ? 'VERIFIED'
      : (fields.supplier_display_name ? 'SOURCE-DISPLAYED' : 'UNAVAILABLE');

    const price = extracted.ld_product?.offers?.price ?? null;
    const currency = extracted.ld_product?.offers?.priceCurrency ?? (price != null ? 'IDR' : null);
    // Placeholder pricing: Indonetwork emits price=123 as "price on request".
    const is_placeholder = price === 123 || price === '123';
    fields.listed_price = is_placeholder ? null : price;
    fields.listed_currency = fields.listed_price != null ? currency : null;
    fields.price_note = is_placeholder
      ? 'Indonetwork placeholder value (Rp 123) — supplier has not published a numeric price; quote on request.'
      : null;
    evidence.listed_price = fields.listed_price != null ? 'SOURCE-DISPLAYED' : (is_placeholder ? 'SUPPLIER_CONFIRMATION' : 'UNAVAILABLE');

    fields.availability_label = extracted.ld_product?.offers?.availability || null;
    evidence.availability_label = fields.availability_label ? 'SOURCE-DISPLAYED' : 'UNAVAILABLE';

    // Category derived from breadcrumb (richer than discovery category).
    let crumbs = null;
    if (extracted.ld_breadcrumb?.itemListElement) {
      crumbs = extracted.ld_breadcrumb.itemListElement
        .sort((a, b) => (a.position || 0) - (b.position || 0))
        .map((x) => x.name)
        .filter(Boolean);
    }
    fields.breadcrumb_path = crumbs;
    fields.breadcrumb_category = crumbs && crumbs.length >= 2 ? crumbs[1] : null;
    fields.breadcrumb_subcategory = crumbs && crumbs.length >= 3 ? crumbs[2] : null;
    evidence.breadcrumb_path = crumbs ? 'VERIFIED' : 'UNAVAILABLE';

    fields.description_excerpt = extracted.ld_product?.description || extracted.og_description || null;
    evidence.description_excerpt = extracted.ld_product?.description ? 'VERIFIED' : (fields.description_excerpt ? 'SOURCE-DISPLAYED' : 'UNAVAILABLE');
    // Note: we store an excerpt as reference for analysis only — the
    // directive explicitly bans copying complete seller descriptions
    // into our own catalogue. This is research metadata, not catalogue
    // content.

    fields.image_source_urls = extracted.ld_product?.image
      ? (Array.isArray(extracted.ld_product.image) ? extracted.ld_product.image : [extracted.ld_product.image])
      : (extracted.og_image ? [extracted.og_image] : []);
    evidence.image_source_urls = fields.image_source_urls.length > 0 ? 'VERIFIED' : 'UNAVAILABLE';
    fields.image_rights_note = 'Image copyright presumed to belong to the seller/brand owner. URLs recorded for research only. NOT rehosted or republished without supplier permission.';

    fields.minimum_order_quantity = extracted.moq_text || null;
    evidence.minimum_order_quantity = fields.minimum_order_quantity ? 'SOURCE-DISPLAYED' : 'UNAVAILABLE';

    fields.last_updated_source = extracted.last_update || null;
    evidence.last_updated_source = fields.last_updated_source ? 'SOURCE-DISPLAYED' : 'UNAVAILABLE';

    // Fields the source does NOT display structurally.
    fields.variations = null;
    evidence.variations = 'UNAVAILABLE';
    fields.specifications = null;
    evidence.specifications = 'UNAVAILABLE';
    fields.dimensions_weight = null;
    evidence.dimensions_weight = 'UNAVAILABLE';
    fields.packaging_info = null;
    evidence.packaging_info = 'UNAVAILABLE';
    fields.seller_location = null;
    evidence.seller_location = 'UNAVAILABLE';

    // Research classifications that need supplier confirmation.
    fields.indonesian_manufacture_claim = null;
    evidence.indonesian_manufacture_claim = 'SUPPLIER_CONFIRMATION';
    fields.offering_type = null; // manufacturer | wholesale | retail — unknown
    evidence.offering_type = 'SUPPLIER_CONFIRMATION';

    rec.fields = fields;
    rec.evidence = evidence;

    // Save a short diagnostic HTML (capped) for audit.
    const html = await page.content();
    const htmlName = url.split('/').pop() + '.html';
    const htmlPath = join(RAW_PRODUCTS_DIR, htmlName);
    await writeFile(htmlPath, html, 'utf8');
    rec.raw_html_path = `raw/products/${htmlName}`;
  } catch (err) {
    rec.error = err.message;
  }
  rec.elapsed_ms = Date.now() - start;
  console.log(`[${i + 1}/${sampled.length}] ${rec.http_status || 'ERR'} ${rec.fields?.product_title?.slice(0, 50) || rec.error || ''} ${rec.elapsed_ms}ms`);
  records.push(rec);
  await page.close();
}

await browser.close();
await writeFile(join(RECORDS_DIR, 'products.json'), JSON.stringify(records, null, 2), 'utf8');
console.log(`\nWrote ${records.length} product records → records/products.json`);
