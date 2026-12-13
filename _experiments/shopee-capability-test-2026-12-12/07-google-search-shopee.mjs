// 07-google-search-shopee.mjs
// Shopee's robots.txt explicitly allows Googlebot. That means Google
// has indexed Shopee pages and can be queried as a public search
// interface. We test the public-HTML variant (`&gbv=1`) which returns
// server-rendered search results without client-side JS requirements.
//
// Permitted method: ordinary Google Search HTTP request, default UA,
// no bypass. We extract Shopee product URLs that Google is actually
// showing in its index.

import { chromium } from 'playwright';
import { writeFile, mkdir } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';

const __dirname = dirname(fileURLToPath(import.meta.url));
const RAW_DIR = join(__dirname, 'raw');
await mkdir(RAW_DIR, { recursive: true });

const QUERIES = [
  'site:shopee.co.id sarung tangan safety',
  'site:shopee.co.id furniture rotan',
  'site:shopee.co.id baju kerja',
  'site:shopee.co.id tas kulit indonesia',
  'site:shopee.co.id kerajinan bali',
];

const browser = await chromium.launch({ headless: true });
const ctx = await browser.newContext({ locale: 'id-ID' });
const results = [];

for (const q of QUERIES) {
  const url = `https://www.google.com/search?q=${encodeURIComponent(q)}&num=20&gbv=1`;
  const page = await ctx.newPage();
  const start = Date.now();
  const rec = { query: q, url, attempted_at: new Date().toISOString(), http_status: null, shopee_urls: [], all_result_urls: [], error: null, elapsed_ms: 0 };
  try {
    const resp = await page.goto(url, { waitUntil: 'domcontentloaded', timeout: 30000 });
    rec.http_status = resp?.status() || null;
    await page.waitForLoadState('networkidle', { timeout: 10000 }).catch(() => {});
    const html = await page.content();
    await writeFile(join(RAW_DIR, `google-${q.replace(/[^a-z0-9]/gi, '-')}.html`), html, 'utf8');
    // Google redirects clicks through /url?q=<target>&... — extract the target.
    const redirects = Array.from(new Set((html.match(/\/url\?q=([^&]+)/g) || []).map((m) => decodeURIComponent(m.replace('/url?q=', '')))));
    rec.all_result_urls = redirects.slice(0, 30);
    rec.shopee_urls = redirects.filter((u) => /^https?:\/\/shopee\.co\.id\//.test(u)).slice(0, 20);
  } catch (err) {
    rec.error = err.message;
  }
  rec.elapsed_ms = Date.now() - start;
  console.log(`[${q}] ${rec.http_status} shopee_urls=${rec.shopee_urls.length} all=${rec.all_result_urls.length} ${rec.elapsed_ms}ms`);
  results.push(rec);
  await page.close();
}

await browser.close();
await writeFile(join(RAW_DIR, 'google-search-shopee.json'), JSON.stringify(results, null, 2), 'utf8');
const totalShopee = results.reduce((s, r) => s + r.shopee_urls.length, 0);
console.log(`\nTotal Shopee URLs discovered via Google: ${totalShopee}`);
