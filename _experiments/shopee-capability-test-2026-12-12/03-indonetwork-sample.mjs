// 03-indonetwork-sample.mjs
// Retrieve 1 product detail page from Indonetwork and inspect fields.

import { chromium } from 'playwright';
import { writeFile, mkdir } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';

const __dirname = dirname(fileURLToPath(import.meta.url));
const RAW_DIR = join(__dirname, 'raw');
await mkdir(RAW_DIR, { recursive: true });

const URL = 'https://www.indonetwork.co.id/product/glasswool-peredam-panas-25mm-x-120cm-x30m-7689046';

const browser = await chromium.launch({ headless: true });
const ctx = await browser.newContext({ locale: 'id-ID', timezoneId: 'Asia/Jakarta' });
const page = await ctx.newPage();
const response = await page.goto(URL, { waitUntil: 'domcontentloaded', timeout: 30000 });
await page.waitForLoadState('networkidle', { timeout: 15000 }).catch(() => {});

const data = await page.evaluate(() => {
  const txt = (sel) => document.querySelector(sel)?.textContent?.trim() || null;
  const attr = (sel, a) => document.querySelector(sel)?.getAttribute(a) || null;

  // Try meta tags
  const meta = (name) => document.querySelector(`meta[property="${name}"], meta[name="${name}"]`)?.getAttribute('content') || null;

  // Pull any JSON-LD Product block
  const ldBlocks = Array.from(document.querySelectorAll('script[type="application/ld+json"]'))
    .map((s) => { try { return JSON.parse(s.textContent || '{}'); } catch { return null; } })
    .filter(Boolean);
  const productLD = ldBlocks.find((b) => {
    const t = b['@type'];
    return (Array.isArray(t) ? t.includes('Product') : t === 'Product');
  });

  return {
    page_title: document.title || null,
    h1: txt('h1'),
    meta_description: meta('description'),
    og_title: meta('og:title'),
    og_description: meta('og:description'),
    og_image: meta('og:image'),
    product_price_text: Array.from(document.querySelectorAll('*'))
      .map((e) => e.textContent?.trim() || '')
      .find((t) => /^Rp\s?[\d.,]+/.test(t)) || null,
    all_rp_prices: Array.from(new Set(
      (document.body.innerText.match(/Rp\s?[\d.,]+/g) || [])
    )).slice(0, 10),
    company_name: txt('[class*="company"] a, [class*="supplier"] a, a[href*="/company/"]') || null,
    body_text_snippet: (document.body.innerText || '').slice(0, 2000),
    ld_product: productLD,
    all_ld_blocks: ldBlocks,
    image_count: document.querySelectorAll('img').length,
    sample_images: Array.from(document.querySelectorAll('img'))
      .map((i) => i.getAttribute('src') || i.getAttribute('data-src'))
      .filter(Boolean)
      .slice(0, 10),
  };
});

const result = {
  url: URL,
  final_url: page.url(),
  http_status: response?.status(),
  retrieved_at: new Date().toISOString(),
  data,
};

await writeFile(join(RAW_DIR, 'indonetwork-product-sample.json'), JSON.stringify(result, null, 2), 'utf8');
await writeFile(join(RAW_DIR, 'indonetwork-product-sample.html'), await page.content(), 'utf8');
console.log('Title:', data.page_title);
console.log('H1:', data.h1);
console.log('Price text:', data.product_price_text);
console.log('All prices:', data.all_rp_prices);
console.log('OG image:', data.og_image);
console.log('Image count:', data.image_count);
console.log('LD blocks:', data.all_ld_blocks.length);
console.log('LD product:', data.ld_product ? 'YES' : 'no');
console.log('Body snippet:', data.body_text_snippet.slice(0, 500));
await browser.close();
