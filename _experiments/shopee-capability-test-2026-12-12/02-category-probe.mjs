// 02-category-probe.mjs
// Probe actual category, search and product listing pages — the recon
// pass only touched homepages. Also tries Google Search's static HTML
// result page for product discovery via public indexing.

import { chromium } from 'playwright';
import { writeFile, mkdir } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';

const __dirname = dirname(fileURLToPath(import.meta.url));
const RAW_DIR = join(__dirname, 'raw');
await mkdir(RAW_DIR, { recursive: true });

const TARGETS = [
  // Shopee — category + search URLs (publicly accessible without login)
  { id: 'shopee-search-sarung',       url: 'https://shopee.co.id/search?keyword=sarung%20tangan%20safety', kind: 'shopee-search' },
  { id: 'shopee-search-rotan',        url: 'https://shopee.co.id/search?keyword=furniture%20rotan',       kind: 'shopee-search' },
  { id: 'shopee-mall',                url: 'https://shopee.co.id/mall',                                   kind: 'shopee-category' },
  // Indonetwork — product + category pages
  { id: 'indonetwork-cat-safety',     url: 'https://www.indonetwork.co.id/c/alat-keselamatan-kerja',      kind: 'indonetwork-category' },
  { id: 'indonetwork-cat-furniture',  url: 'https://www.indonetwork.co.id/c/furniture-rumah-tangga',      kind: 'indonetwork-category' },
  { id: 'indonetwork-search',         url: 'https://www.indonetwork.co.id/search?q=sarung+tangan',        kind: 'indonetwork-search' },
  // Bukalapak — category listing
  { id: 'bukalapak-cat-tools',        url: 'https://www.bukalapak.com/c/perkakas',                        kind: 'bukalapak-category' },
  { id: 'bukalapak-search',           url: 'https://www.bukalapak.com/products?search%5Bkeywords%5D=sarung+tangan+safety', kind: 'bukalapak-search' },
  // Public search engines — static HTML pages that index Indonesian products
  { id: 'google-rattan',              url: 'https://www.google.com/search?q=rattan+furniture+manufacturer+indonesia+site%3A.co.id&num=20&gbv=1', kind: 'google-search-static' },
  { id: 'bing-workwear',              url: 'https://www.bing.com/search?q=indonesia+workwear+manufacturer+wholesale', kind: 'bing-search' },
  // Other Indonesian B2B / public directories
  { id: 'kompas100-mfg',              url: 'https://www.kemenperin.go.id/direktori-perusahaan',           kind: 'gov-directory' },
];

const results = [];
const browser = await chromium.launch({ headless: true });
const context = await browser.newContext({
  viewport: { width: 1280, height: 900 },
  locale: 'id-ID',
  timezoneId: 'Asia/Jakarta',
});

for (const t of TARGETS) {
  const page = await context.newPage();
  const start = Date.now();
  const rec = {
    id: t.id,
    url: t.url,
    kind: t.kind,
    attempted_at: new Date().toISOString(),
    final_url: null,
    http_status: null,
    page_title: null,
    body_text_length: 0,
    html_length: 0,
    detected_signals: [],
    product_link_candidates: 0,
    sample_product_links: [],
    sample_prices: [],
    error: null,
    elapsed_ms: 0,
  };
  try {
    const response = await page.goto(t.url, { waitUntil: 'domcontentloaded', timeout: 30000 });
    rec.http_status = response ? response.status() : null;
    rec.final_url = page.url();
    rec.page_title = await page.title().catch(() => null);
    await page.waitForLoadState('networkidle', { timeout: 15000 }).catch(() => {});
    const html = await page.content();
    rec.html_length = html.length;
    const text = await page.evaluate(() => document.body?.innerText || '');
    rec.body_text_length = text.length;

    const signals = [];
    if (/Rp\s?\d/.test(text)) signals.push('rupiah_price_pattern');
    if (/application\/ld\+json/.test(html)) signals.push('json_ld_block');
    if (/"@type"\s*:\s*"Product"/.test(html)) signals.push('schema_org_product');
    if (/"@type"\s*:\s*"ItemList"/.test(html)) signals.push('schema_org_itemlist');
    if (/captcha|cloudflare|just a moment|verify you are human/i.test(text)) signals.push('possible_challenge');
    rec.detected_signals = signals;

    // Collect candidate product links (href patterns typical of each marketplace).
    const links = await page.evaluate(() => {
      const hrefs = Array.from(document.querySelectorAll('a[href]'))
        .map((a) => a.getAttribute('href') || '');
      return hrefs.slice(0, 10000);
    });
    const productPatterns = [
      /shopee\.co\.id\/.*-i\.\d+\.\d+/,
      /\/product\//,
      /\/p\//,
      /bukalapak\.com\/p\//,
      /indonetwork\.co\.id\/p\//,
    ];
    const candidates = links.filter((h) => productPatterns.some((p) => p.test(h)));
    rec.product_link_candidates = candidates.length;
    rec.sample_product_links = Array.from(new Set(candidates)).slice(0, 10);

    // Sample prices visible in body text.
    const priceMatches = text.match(/Rp\s?[\d.,]+/g) || [];
    rec.sample_prices = Array.from(new Set(priceMatches)).slice(0, 10);

    await writeFile(join(RAW_DIR, `${t.id}.html`), html, 'utf8');
  } catch (err) {
    rec.error = err.message;
  }
  rec.elapsed_ms = Date.now() - start;
  results.push(rec);
  console.log(`[${t.id}] ${rec.http_status} signals=${rec.detected_signals.join(',')} prod_links=${rec.product_link_candidates} prices=${rec.sample_prices.length} ${rec.elapsed_ms}ms`);
  await page.close();
}

await browser.close();
await writeFile(join(RAW_DIR, 'category-probe.json'), JSON.stringify(results, null, 2), 'utf8');
console.log(`\nWrote ${results.length} category-probe records → raw/category-probe.json`);
