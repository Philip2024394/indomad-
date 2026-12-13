// 01-recon.mjs
// Reconnaissance pass across Indonesian product sources.
// Goal: find out which freely accessible sources permit ordinary
// Playwright-default retrieval of product data. No stealth, no proxy,
// no fingerprint spoofing. If a source challenges / blocks / 403s, we
// record the observation and move on.
//
// Output: raw/recon.json — one record per source attempt.

import { chromium } from 'playwright';
import { writeFile, mkdir } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';

const __dirname = dirname(fileURLToPath(import.meta.url));
const RAW_DIR = join(__dirname, 'raw');
await mkdir(RAW_DIR, { recursive: true });

const TARGETS = [
  // Indonesian marketplaces
  { id: 'shopee-home',    url: 'https://shopee.co.id/',                                              kind: 'marketplace-home' },
  { id: 'tokopedia-home', url: 'https://www.tokopedia.com/',                                         kind: 'marketplace-home' },
  { id: 'bukalapak-home', url: 'https://www.bukalapak.com/',                                         kind: 'marketplace-home' },
  { id: 'blibli-home',    url: 'https://www.blibli.com/',                                            kind: 'marketplace-home' },
  // B2B / wholesale directories
  { id: 'indotrading',    url: 'https://www.indotrading.com/',                                       kind: 'b2b-directory' },
  { id: 'indonetwork',    url: 'https://www.indonetwork.co.id/',                                     kind: 'b2b-directory' },
  // Search engines (public product search)
  { id: 'google-shop',    url: 'https://www.google.com/search?q=sarung+tangan+safety+site%3Ashopee.co.id&num=10', kind: 'search' },
  { id: 'bing-shop',      url: 'https://www.bing.com/search?q=indonesia+manufacturer+workwear',      kind: 'search' },
  { id: 'duckduckgo',     url: 'https://duckduckgo.com/?q=produk+rotan+indonesia+manufacturer',      kind: 'search' },
  // Public manufacturer / brand (control group — expected open)
  { id: 'wikipedia-id',   url: 'https://id.wikipedia.org/wiki/Industri_di_Indonesia',                kind: 'reference' },
];

const results = [];
const browser = await chromium.launch({ headless: true });
const context = await browser.newContext({
  // Playwright default UA. No spoofing.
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
    has_product_info_signals: false,
    detected_signals: [],
    error: null,
    elapsed_ms: 0,
  };
  try {
    const response = await page.goto(t.url, {
      waitUntil: 'domcontentloaded',
      timeout: 25000,
    });
    rec.http_status = response ? response.status() : null;
    rec.final_url = page.url();
    rec.page_title = await page.title().catch(() => null);
    // Give JS a short budget to hydrate.
    await page.waitForLoadState('networkidle', { timeout: 10000 }).catch(() => {});
    const html = await page.content();
    rec.html_length = html.length;
    const text = await page.evaluate(() => document.body?.innerText || '');
    rec.body_text_length = text.length;

    // Signal detection — are there product-like fragments on the page?
    const signals = [];
    if (/Rp\s?\d/.test(text)) signals.push('rupiah_price_pattern');
    if (/application\/ld\+json/.test(html)) signals.push('json_ld_block');
    if (/"@type"\s*:\s*"Product"/.test(html)) signals.push('schema_org_product');
    if (/captcha|Cloudflare|Access denied|Just a moment/i.test(text)) signals.push('possible_challenge');
    if (/Please verify|unusual traffic/i.test(text)) signals.push('verification_wall');
    if (/login|Masuk|Sign in/i.test(text) && text.length < 1500) signals.push('login_wall_short_body');
    rec.detected_signals = signals;
    rec.has_product_info_signals = signals.some((s) =>
      s === 'rupiah_price_pattern' || s === 'schema_org_product' || s === 'json_ld_block'
    );

    // Save HTML for diagnostics (not for republication).
    await writeFile(join(RAW_DIR, `${t.id}.html`), html, 'utf8');
  } catch (err) {
    rec.error = err.message;
  }
  rec.elapsed_ms = Date.now() - start;
  results.push(rec);
  console.log(`[${t.id}] status=${rec.http_status} signals=${rec.detected_signals.join(',')} ${rec.elapsed_ms}ms`);
  await page.close();
}

await browser.close();
await writeFile(join(RAW_DIR, 'recon.json'), JSON.stringify(results, null, 2), 'utf8');
console.log(`\nWrote ${results.length} recon records → raw/recon.json`);
