// POC v3 — non-headless Chromium with a persistent user-data-dir,
// warmed by visiting the homepage and scrolling, then navigating to
// the product. We listen for /api/v4/pdp/get_pc on the product URL and
// capture its JSON if it comes back non-error. Also listen for
// /api/v4/item/get_shop_info and other likely price carriers.
//
// If this still returns error 90309999, Shopee's anti-crawler has
// locked out this egress IP entirely for the product endpoint, and we
// must fall back to manual price capture.

import { chromium } from 'playwright';
import * as fs from 'node:fs';
import * as path from 'node:path';

const URL = process.argv[2] ?? 'https://shopee.co.id/product/1059328130/53517612834';
const m = URL.match(/\/product\/(\d+)\/(\d+)/);
if (!m) throw new Error('bad URL');
const ITEM_ID = m[2];

const OUT_DIR = path.resolve('./scripts/price-scrape/captured');
const DATA_DIR = path.resolve('./scripts/price-scrape/user-data');
fs.mkdirSync(OUT_DIR, { recursive: true });
fs.mkdirSync(DATA_DIR, { recursive: true });

async function main() {
  console.log(`POC v3 → item=${ITEM_ID}`);

  const ctx = await chromium.launchPersistentContext(DATA_DIR, {
    headless: false,
    args: [
      '--disable-blink-features=AutomationControlled',
      '--no-sandbox',
    ],
    userAgent:
      'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36',
    locale: 'id-ID',
    timezoneId: 'Asia/Jakarta',
    viewport: { width: 1280, height: 900 },
  });
  const page = ctx.pages()[0] ?? (await ctx.newPage());

  await page.addInitScript(() => {
    Object.defineProperty(navigator, 'webdriver', { get: () => undefined });
  });

  const priceResponses: Array<{ url: string; status: number; body: string }> = [];
  page.on('response', async (resp) => {
    const u = resp.url();
    if (!u.includes('/api/v4/pdp/get_pc') && !u.includes('/api/v4/item/get')) return;
    try {
      const text = await resp.text();
      priceResponses.push({ url: u, status: resp.status(), body: text.slice(0, 50_000) });
      console.log(`  intercepted ${resp.status()} ${u.slice(0, 120)} — ${text.length}B`);
    } catch { /* ignore */ }
  });

  // Warm session on homepage + category
  console.log('Warming session on homepage...');
  await page.goto('https://shopee.co.id/', { waitUntil: 'domcontentloaded', timeout: 30_000 }).catch(() => undefined);
  await page.waitForTimeout(3000);
  await page.mouse.move(500, 400);
  await page.mouse.wheel(0, 500);
  await page.waitForTimeout(1500);
  await page.mouse.wheel(0, 500);
  await page.waitForTimeout(1500);

  console.log('Navigating to product page...');
  await page.goto(URL, { waitUntil: 'domcontentloaded', timeout: 30_000 }).catch(() => undefined);
  await page.waitForLoadState('networkidle', { timeout: 20_000 }).catch(() => undefined);
  await page.waitForTimeout(8000);

  // Try to extract rendered price
  const renderedPrice = await page.evaluate(() => {
    const matches: string[] = [];
    document.querySelectorAll('*').forEach((el) => {
      const t = (el.textContent || '').trim();
      if (/^Rp\s?[\d.]+(\s*-\s*Rp\s?[\d.]+)?$/.test(t) && t.length < 80) matches.push(t);
    });
    return matches.slice(0, 5);
  }).catch(() => []);

  const title = await page.title();

  fs.writeFileSync(
    path.join(OUT_DIR, `${ITEM_ID}.v3-trace.json`),
    JSON.stringify({ title, renderedPrice, priceResponses }, null, 2),
  );

  console.log(`\nTitle: ${title}`);
  console.log(`Rendered Rp tokens: ${JSON.stringify(renderedPrice)}`);
  console.log(`Intercepted price-ish responses: ${priceResponses.length}`);
  for (const r of priceResponses) {
    const hasError = r.body.includes('"error":9');
    const priceM = r.body.match(/"price"\s*:\s*\d+/);
    console.log(`  [${r.status}]  err=${hasError}  priceToken=${priceM ? priceM[0] : 'none'}`);
    console.log(`    ${r.url.slice(0, 140)}`);
    if (!hasError && priceM) console.log(`    body preview: ${r.body.slice(0, 300)}`);
  }

  await ctx.close();
}

main().catch((e) => {
  console.error('FATAL:', e);
  process.exit(1);
});
