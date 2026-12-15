// POC v2 — Playwright with stealth patches + direct API call via page
// context (so cookies + risk-token + headers Shopee sets on the page
// request also apply to our API call).
//
// Tries two Shopee endpoints:
//   - /api/v4/pdp/get_pc?item_id=X&shop_id=Y         (PDP full)
//   - /api/v4/item/get?itemid=X&shopid=Y             (classic item)
// Reports which responds with populated price fields.

import { chromium, Page } from 'playwright';
import * as fs from 'node:fs';
import * as path from 'node:path';

const URL = process.argv[2] ?? 'https://shopee.co.id/product/1059328130/53517612834';
const m = URL.match(/\/product\/(\d+)\/(\d+)/);
if (!m) throw new Error('bad URL');
const SHOP_ID = m[1];
const ITEM_ID = m[2];

const OUT_DIR = path.resolve('./scripts/price-scrape/captured');
fs.mkdirSync(OUT_DIR, { recursive: true });

async function stealthInit(page: Page) {
  await page.addInitScript(() => {
    // navigator.webdriver → undefined
    Object.defineProperty(navigator, 'webdriver', { get: () => undefined });
    // languages
    Object.defineProperty(navigator, 'languages', { get: () => ['id-ID', 'id', 'en-US', 'en'] });
    // plugins
    Object.defineProperty(navigator, 'plugins', { get: () => [1, 2, 3, 4, 5] });
    // chrome runtime
    (window as any).chrome = { runtime: {} };
    // permissions
    const origQuery = window.navigator.permissions.query;
    window.navigator.permissions.query = (p: any) =>
      p.name === 'notifications' ? Promise.resolve({ state: 'default' } as any) : origQuery(p);
  });
}

async function main() {
  console.log(`POC v2 → item=${ITEM_ID} shop=${SHOP_ID}`);

  const browser = await chromium.launch({
    headless: true,
    args: [
      '--disable-blink-features=AutomationControlled',
      '--disable-features=IsolateOrigins,site-per-process',
      '--no-sandbox',
    ],
  });
  const ctx = await browser.newContext({
    userAgent:
      'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36',
    locale: 'id-ID',
    timezoneId: 'Asia/Jakarta',
    viewport: { width: 1280, height: 900 },
    extraHTTPHeaders: {
      'Accept-Language': 'id-ID,id;q=0.9,en;q=0.8',
    },
  });
  const page = await ctx.newPage();
  await stealthInit(page);

  // Load Shopee homepage first so cookies + risk-token are set
  await page.goto('https://shopee.co.id/', { waitUntil: 'domcontentloaded', timeout: 30_000 }).catch(() => undefined);
  await page.waitForTimeout(2000);

  // Now navigate to the actual product page
  await page.goto(URL, { waitUntil: 'domcontentloaded', timeout: 30_000 }).catch(() => undefined);
  await page.waitForLoadState('networkidle', { timeout: 20_000 }).catch(() => undefined);
  await page.waitForTimeout(5000);

  // Call candidate endpoints via Playwright's APIRequestContext, which
  // reuses cookies + headers from the browser context. Avoids the
  // tsx-helper injection issue when evaluating async code in-page.
  async function tryFetch(url: string) {
    const r = await ctx.request.get(url, {
      headers: {
        'af-ac-enc-dat': 'null',
        'x-api-source': 'pc',
        'referer': URL,
      },
    });
    const text = await r.text();
    return { url, status: r.status(), size: text.length, body: text.slice(0, 20_000) };
  }
  const results = {
    a: await tryFetch(`https://shopee.co.id/api/v4/pdp/get_pc?item_id=${ITEM_ID}&shop_id=${SHOP_ID}&tz_offset_in_minutes=420&detail_level=0`),
    b: await tryFetch(`https://shopee.co.id/api/v4/item/get?itemid=${ITEM_ID}&shopid=${SHOP_ID}`),
    c: await tryFetch(`https://shopee.co.id/api/v4/pdp/get_sidebar_adsgetitemlist?item_id=${ITEM_ID}&shop_id=${SHOP_ID}`),
  };

  const outFile = path.join(OUT_DIR, `${ITEM_ID}.v2-direct-calls.json`);
  fs.writeFileSync(outFile, JSON.stringify(results, null, 2));

  for (const [k, v] of Object.entries(results)) {
    console.log(`\n--- ${k}: ${(v as any).url}`);
    console.log(`status=${(v as any).status} size=${(v as any).size}`);
    const body = (v as any).body || '';
    // Try to detect populated price
    const priceMatches = body.match(/"price"\s*:\s*[^,\}]+/g) || [];
    const priceMinMatch = body.match(/"price_min"\s*:\s*[^,\}]+/);
    const priceMaxMatch = body.match(/"price_max"\s*:\s*[^,\}]+/);
    if (priceMatches.length) {
      console.log('  price tokens found:', priceMatches.slice(0, 5));
    }
    if (priceMinMatch) console.log('  ', priceMinMatch[0]);
    if (priceMaxMatch) console.log('  ', priceMaxMatch[0]);
    if (body.includes('"error"')) {
      const errMatch = body.match(/"error"\s*:\s*[^,\}]+/);
      if (errMatch) console.log('  ERROR TOKEN:', errMatch[0]);
    }
    console.log('  body preview:', body.slice(0, 300).replace(/\s+/g, ' '));
  }

  await browser.close();
  console.log(`\nFull payloads: ${outFile}`);
}

main().catch((e) => {
  console.error('FATAL:', e);
  process.exit(1);
});
