// Playwright POC — drive ONE Shopee cycle-4 product URL in headless
// Chromium, capture every JSON response, and emit:
//   - captured/<product_id>.all-responses.ndjson  (one line per response)
//   - captured/<product_id>.rendered-price.txt    (price as rendered in DOM)
//   - captured/<product_id>.screenshot.png
//
// We do not bypass CAPTCHAs; if one appears we flag it and bail.
// This POC is intended to let us identify which XHR carries the price
// data so the full-batch script can target it precisely.

import { chromium, Response } from 'playwright';
import * as fs from 'node:fs';
import * as path from 'node:path';

const URL = process.argv[2] ?? 'https://shopee.co.id/product/1059328130/53517612834';
const PRODUCT_ID = (URL.match(/\/product\/\d+\/(\d+)/) || [])[1] || 'unknown';

const OUT_DIR = path.resolve('./scripts/price-scrape/captured');
fs.mkdirSync(OUT_DIR, { recursive: true });

async function main() {
  console.log(`POC scrape → ${URL}`);
  console.log(`Product ID: ${PRODUCT_ID}`);

  const browser = await chromium.launch({ headless: true });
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

  const ndjsonPath = path.join(OUT_DIR, `${PRODUCT_ID}.all-responses.ndjson`);
  const ndjson = fs.createWriteStream(ndjsonPath, { flags: 'w' });
  const summaries: Array<{ url: string; status: number; size: number; hasPriceToken: boolean }> = [];

  page.on('response', async (resp: Response) => {
    const url = resp.url();
    const status = resp.status();
    const ct = (resp.headers()['content-type'] || '').toLowerCase();
    if (!ct.includes('json')) return;
    try {
      const text = await resp.text();
      const hasPriceToken = /"price"\s*:\s*[1-9]/.test(text) || /price_min|price_max|flash_sale_price/.test(text);
      summaries.push({ url, status, size: text.length, hasPriceToken });
      ndjson.write(JSON.stringify({ url, status, size: text.length, hasPriceToken, body: text.slice(0, 50_000) }) + '\n');
    } catch {
      /* body may be closed */
    }
  });

  let gotoErr: unknown = null;
  try {
    await page.goto(URL, { waitUntil: 'domcontentloaded', timeout: 30_000 });
    // give XHRs time to settle
    await page.waitForLoadState('networkidle', { timeout: 20_000 }).catch(() => undefined);
    // Extra wait for Shopee to populate price area
    await page.waitForTimeout(3000);
  } catch (e) {
    gotoErr = e;
  }

  // Try to extract the rendered price text from the DOM
  let renderedPrice: string | null = null;
  try {
    renderedPrice = await page.evaluate(() => {
      const candidates = Array.from(document.querySelectorAll('div,span')).filter((el) => {
        const t = (el.textContent || '').trim();
        return /^Rp\s?[\d.]+(\s*-\s*Rp\s?[\d.]+)?$/.test(t) && t.length < 80;
      });
      return candidates.length ? (candidates[0].textContent || '').trim() : null;
    });
  } catch {
    /* ignore */
  }

  const captchaDetected = await page.evaluate(() => {
    return /captcha|verifikasi|verification/i.test(document.body.innerText || '');
  }).catch(() => false);

  const title = await page.title().catch(() => '');
  const screenshotPath = path.join(OUT_DIR, `${PRODUCT_ID}.screenshot.png`);
  await page.screenshot({ path: screenshotPath, fullPage: false }).catch(() => undefined);

  fs.writeFileSync(
    path.join(OUT_DIR, `${PRODUCT_ID}.rendered-price.txt`),
    `URL: ${URL}\nTitle: ${title}\nRendered price: ${renderedPrice ?? '(not found)'}\nCAPTCHA token: ${captchaDetected}\nGoto error: ${gotoErr ? String(gotoErr) : 'none'}\n`,
  );

  ndjson.end();
  await browser.close();

  // Summary
  console.log(`\nCaptured ${summaries.length} JSON responses.`);
  const priceCarrying = summaries.filter((s) => s.hasPriceToken);
  console.log(`With price tokens: ${priceCarrying.length}`);
  for (const p of priceCarrying.slice(0, 20)) {
    const short = p.url.length > 120 ? p.url.slice(0, 117) + '...' : p.url;
    console.log(`  [${p.status}]  ${p.size}B  ${short}`);
  }
  console.log(`\nRendered price in DOM: ${renderedPrice ?? '(not found)'}`);
  console.log(`CAPTCHA detected: ${captchaDetected}`);
  console.log(`Title: ${title}`);
  console.log(`\nOutputs:`);
  console.log(`  ${ndjsonPath}`);
  console.log(`  ${screenshotPath}`);
}

main().catch((e) => {
  console.error('FATAL:', e);
  process.exit(1);
});
