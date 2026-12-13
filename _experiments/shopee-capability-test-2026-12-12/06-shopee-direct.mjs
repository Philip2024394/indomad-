// 06-shopee-direct.mjs
// Direct Shopee product-URL test. We use publicly-known Shopee URL
// patterns and a Google cache discovery hint — the goal is to document
// exactly what a first-party researcher with ordinary permitted access
// can retrieve from a Shopee product page.
//
// We try Playwright default headless. If Shopee serves a JS shell with
// no product content (i.e. the page relies on authenticated or
// fingerprint-gated client-side fetches we are not permitted to spoof),
// we record the outcome and move on. No bypass.

import { chromium } from 'playwright';
import { writeFile, mkdir } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';

const __dirname = dirname(fileURLToPath(import.meta.url));
const RAW_DIR = join(__dirname, 'raw');
await mkdir(RAW_DIR, { recursive: true });

// Shopee URL pattern: https://shopee.co.id/<slug>-i.<shopid>.<itemid>
// These IDs are examples drawn from publicly indexed URLs. We test a
// few known popular product URL shapes.
const TARGETS = [
  { id: 'shopee-prod-a', url: 'https://shopee.co.id/Sarung-tangan-safety-rajut-putih-polkadot-i.99.3717' },
  { id: 'shopee-prod-b', url: 'https://shopee.co.id/Jual-Furniture-i.1.1' },
  // Shopee's own sitemap + robots.txt — these should give us legitimate
  // insight into what the site exposes without automation at all.
  { id: 'shopee-robots', url: 'https://shopee.co.id/robots.txt' },
  { id: 'shopee-sitemap', url: 'https://shopee.co.id/sitemap.xml' },
];

const results = [];
const browser = await chromium.launch({ headless: true });
const ctx = await browser.newContext({ locale: 'id-ID', timezoneId: 'Asia/Jakarta' });

for (const t of TARGETS) {
  const page = await ctx.newPage();
  const start = Date.now();
  const rec = {
    id: t.id,
    url: t.url,
    attempted_at: new Date().toISOString(),
    http_status: null,
    final_url: null,
    page_title: null,
    body_text_length: 0,
    body_text_sample: null,
    detected_signals: [],
    product_data_present: false,
    error: null,
    elapsed_ms: 0,
  };
  try {
    const resp = await page.goto(t.url, { waitUntil: 'domcontentloaded', timeout: 30000 });
    rec.http_status = resp?.status() || null;
    rec.final_url = page.url();
    await page.waitForLoadState('networkidle', { timeout: 15000 }).catch(() => {});
    // For robots.txt and sitemap.xml we want the raw response body.
    const isText = /robots\.txt|sitemap\.xml/.test(t.url);
    if (isText) {
      const raw = resp ? await resp.text().catch(() => '') : '';
      rec.body_text_length = raw.length;
      rec.body_text_sample = raw.slice(0, 800);
    } else {
      rec.page_title = await page.title().catch(() => null);
      const text = await page.evaluate(() => document.body?.innerText || '');
      rec.body_text_length = text.length;
      rec.body_text_sample = text.slice(0, 800);
      const html = await page.content();
      await writeFile(join(RAW_DIR, `${t.id}.html`), html, 'utf8');
      const signals = [];
      if (/Rp\s?\d/.test(text)) signals.push('rupiah_price_pattern');
      if (/"@type"\s*:\s*"Product"/.test(html)) signals.push('schema_org_product');
      if (/captcha|just a moment|verify you are human|anti-?spam/i.test(text)) signals.push('possible_challenge');
      if (/Sorry, the page/i.test(text)) signals.push('page_not_found');
      rec.detected_signals = signals;
      rec.product_data_present = signals.includes('schema_org_product') || signals.includes('rupiah_price_pattern');
    }
  } catch (err) {
    rec.error = err.message;
  }
  rec.elapsed_ms = Date.now() - start;
  console.log(`[${t.id}] ${rec.http_status} signals=${rec.detected_signals.join(',')} body_len=${rec.body_text_length} ${rec.elapsed_ms}ms`);
  results.push(rec);
  await page.close();
}

await browser.close();
await writeFile(join(RAW_DIR, 'shopee-direct.json'), JSON.stringify(results, null, 2), 'utf8');
console.log(`\nWrote ${results.length} shopee-direct records → raw/shopee-direct.json`);
