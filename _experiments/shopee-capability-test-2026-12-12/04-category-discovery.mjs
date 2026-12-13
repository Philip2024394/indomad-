// 04-category-discovery.mjs
// Discover Indonetwork category URLs and gather product listing links
// across multiple commercially-relevant categories. Writes a product-url
// register that the next stage will consume.

import { chromium } from 'playwright';
import { writeFile, readFile, mkdir } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';

const __dirname = dirname(fileURLToPath(import.meta.url));
const RAW_DIR = join(__dirname, 'raw');
await mkdir(RAW_DIR, { recursive: true });

// Category slugs explored. Mix of production/manufacturer-flavoured
// categories mandated by the directive (workwear, tools, construction,
// safety, bags, textiles, household, furniture, packaging).
// Verified real category slugs from the homepage sidebar on 2026-12-12.
// The site uses `/k/<slug>` not `/c/<slug>`.
const CATEGORY_SLUGS = [
  'bahan-bangunan',                     // Construction materials
  'bangunan-konstruksi',                // Construction & building
  'mechanical-tools-and-spare-parts',   // Tools & spare parts
  'industrial-equipment-1',             // Industrial equipment
  'furnitur',                           // Furniture
  'clothing-and-textiles',              // Clothing & textiles
  'kemasan',                            // Packaging
  'rumah-tangga',                       // Household
  'kerajinan-dan-souvenir',             // Handicrafts
  'besi-baja',                          // Iron & steel
  'karet-plastik',                      // Rubber & plastic
  'agrobisnis-produk-pangan',           // Agribusiness & food
  'peralatan-olahraga-dan-outdoor',     // Sports & outdoor
  'otomotif',                           // Automotive
];

const browser = await chromium.launch({ headless: true });
const ctx = await browser.newContext({ locale: 'id-ID', timezoneId: 'Asia/Jakarta' });

const register = [];
const seenProductUrls = new Set();

for (const slug of CATEGORY_SLUGS) {
  const catUrl = `https://www.indonetwork.co.id/k/${slug}`;
  const page = await ctx.newPage();
  const start = Date.now();
  const rec = {
    category_slug: slug,
    category_url: catUrl,
    attempted_at: new Date().toISOString(),
    http_status: null,
    product_urls_found: [],
    elapsed_ms: 0,
    error: null,
  };
  try {
    const resp = await page.goto(catUrl, { waitUntil: 'domcontentloaded', timeout: 30000 });
    rec.http_status = resp?.status() || null;
    await page.waitForLoadState('networkidle', { timeout: 10000 }).catch(() => {});
    const html = await page.content();
    // Extract /product/<slug>-<id> links from the HTML.
    const urls = Array.from(new Set(
      (html.match(/\/product\/[a-z0-9-]+-\d+/gi) || [])
        .map((p) => `https://www.indonetwork.co.id${p}`)
    ));
    rec.product_urls_found = urls;
    urls.forEach((u) => seenProductUrls.add(u));
  } catch (err) {
    rec.error = err.message;
  }
  rec.elapsed_ms = Date.now() - start;
  console.log(`[${slug}] ${rec.http_status} urls=${rec.product_urls_found.length} ${rec.elapsed_ms}ms`);
  await page.close();
  register.push(rec);
}

await browser.close();

const flatProductUrls = Array.from(seenProductUrls);
await writeFile(join(RAW_DIR, 'category-register.json'), JSON.stringify(register, null, 2), 'utf8');
await writeFile(join(RAW_DIR, 'product-urls.json'), JSON.stringify(flatProductUrls, null, 2), 'utf8');
console.log(`\nCategories scanned: ${register.length}`);
console.log(`Unique product URLs discovered: ${flatProductUrls.length}`);
