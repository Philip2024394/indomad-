// 09-google-bing-product-check.mjs
// Re-test Google + Bing as discovery channels for a SPECIFIC Shopee
// product URL — the "Holder Perkakas Pinggang" drill-holster listing
// the founder pasted. No CAPTCHA bypass. Default Playwright UA. One
// request per engine. If an engine challenges us, we record that and
// move on.
//
// Goal: answer the empirical question "can Google / Bing give us the
// product data for this Shopee item without touching Shopee itself?"

import { chromium } from 'playwright';
import { writeFile, mkdir } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';

const __dirname = dirname(fileURLToPath(import.meta.url));
const RAW_DIR = join(__dirname, 'raw');
await mkdir(RAW_DIR, { recursive: true });

// The founder-supplied product URL (shop id 1041229060, item 42883283292).
const PRODUCT_SLUG = 'Holder-Perkakas-Pinggang-Gantungan-Bor-Listrik-Self-Lock-Praktis-untuk-Tukang';
const PRODUCT_URL = `https://shopee.co.id/${PRODUCT_SLUG}-i.1041229060.42883283292`;

const TARGETS = [
  {
    id: 'google-plain-query',
    engine: 'google',
    url: `https://www.google.com/search?q=${encodeURIComponent('Holder Perkakas Pinggang Gantungan Bor Listrik Self Lock')}&num=20&gbv=1`,
  },
  {
    id: 'google-site-shopee',
    engine: 'google',
    url: `https://www.google.com/search?q=${encodeURIComponent('site:shopee.co.id Holder Perkakas Pinggang Gantungan Bor Listrik Self Lock')}&num=20&gbv=1`,
  },
  {
    id: 'google-exact-url',
    engine: 'google',
    url: `https://www.google.com/search?q=${encodeURIComponent('"42883283292" site:shopee.co.id')}&num=20&gbv=1`,
  },
  {
    id: 'bing-plain-query',
    engine: 'bing',
    url: `https://www.bing.com/search?q=${encodeURIComponent('Holder Perkakas Pinggang Gantungan Bor Listrik Self Lock')}`,
  },
  {
    id: 'bing-site-shopee',
    engine: 'bing',
    url: `https://www.bing.com/search?q=${encodeURIComponent('site:shopee.co.id Holder Perkakas Pinggang Gantungan Bor Listrik Self Lock')}`,
  },
  {
    id: 'ddg-plain-query',
    engine: 'duckduckgo',
    url: `https://html.duckduckgo.com/html/?q=${encodeURIComponent('site:shopee.co.id Holder Perkakas Pinggang Gantungan Bor Listrik Self Lock')}`,
  },
];

const browser = await chromium.launch({ headless: true });
const ctx = await browser.newContext({ locale: 'id-ID' });
const results = [];

for (const t of TARGETS) {
  const page = await ctx.newPage();
  const start = Date.now();
  const rec = {
    id: t.id,
    engine: t.engine,
    url: t.url,
    attempted_at: new Date().toISOString(),
    http_status: null,
    body_length: 0,
    is_challenge: false,
    challenge_signals: [],
    shopee_urls_seen: [],
    mentions_product_title: false,
    mentions_item_id: false,
    error: null,
    elapsed_ms: 0,
  };
  try {
    const resp = await page.goto(t.url, { waitUntil: 'domcontentloaded', timeout: 30000 });
    rec.http_status = resp?.status() || null;
    await page.waitForLoadState('networkidle', { timeout: 10000 }).catch(() => {});
    const html = await page.content();
    rec.body_length = html.length;
    await writeFile(join(RAW_DIR, `${t.id}.html`), html, 'utf8');
    // Challenge detection.
    if (/recaptcha|captcha-form|unusual traffic|solveSimpleChallenge/i.test(html)) {
      rec.is_challenge = true;
      rec.challenge_signals.push('google_recaptcha');
    }
    if (/bing\.com\/challenge|verify you are a human/i.test(html)) {
      rec.is_challenge = true;
      rec.challenge_signals.push('bing_challenge');
    }
    // Shopee URL extraction.
    const shopeeLinks = Array.from(new Set((html.match(/https?:\/\/shopee\.co\.id\/[^"'\s<>]+/gi) || [])))
      .filter((u) => !/\.(png|jpg|svg|ico|css|js)(\?|$)/i.test(u))
      .slice(0, 20);
    rec.shopee_urls_seen = shopeeLinks;
    // Content signals.
    rec.mentions_product_title = /Holder\s+Perkakas\s+Pinggang/i.test(html);
    rec.mentions_item_id = /42883283292/.test(html);
  } catch (err) {
    rec.error = err.message;
  }
  rec.elapsed_ms = Date.now() - start;
  console.log(`[${t.id}] ${rec.http_status} challenge=${rec.is_challenge} shopee_urls=${rec.shopee_urls_seen.length} mentions_title=${rec.mentions_product_title} mentions_id=${rec.mentions_item_id} ${rec.elapsed_ms}ms`);
  results.push(rec);
  await page.close();
}

await browser.close();
await writeFile(join(RAW_DIR, 'google-bing-product-check.json'), JSON.stringify(results, null, 2), 'utf8');
console.log(`\nWrote ${results.length} records → raw/google-bing-product-check.json`);
