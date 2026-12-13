# source-register.md — Sources tested

_Generated 2026-12-12T14:35:16.249Z_

All retrievals used Playwright headless Chromium with its default fingerprint. No proxy, no UA spoof, no stealth plugins, no TLS tampering. Where a source blocked or empty-rendered, we noted the observation and did not attempt bypass (per Founder Directive §5).

## Marketplace homepages (recon)

| Source | HTTP | Signals | Elapsed | Verdict |
|---|---|---|---:|---|
| `shopee-home` https://shopee.co.id/ | 200 | json_ld_block | 11162ms | SITE-SCHEMA ONLY |
| `tokopedia-home` https://www.tokopedia.com/ | null | — | 71ms | ERROR: page.goto: net::ERR_HTTP2_PROTOCOL_ERROR |
| `bukalapak-home` https://www.bukalapak.com/ | 200 | — | 2522ms | EMPTY-RENDER |
| `blibli-home` https://www.blibli.com/ | 403 | — | 10385ms | BLOCKED (403) |
| `indotrading` https://www.indotrading.com/ | 403 | possible_challenge | 10320ms | BLOCKED (403) |
| `indonetwork` https://www.indonetwork.co.id/ | 200 | rupiah_price_pattern, json_ld_block | 2733ms | USABLE |
| `google-shop` https://www.google.com/search?q=sarung+tangan+safety+site%3Ashopee.co.id&num=10 | 200 | — | 2229ms | EMPTY-RENDER |
| `bing-shop` https://www.bing.com/search?q=indonesia+manufacturer+workwear | 200 | — | 3552ms | EMPTY-RENDER |
| `duckduckgo` https://duckduckgo.com/?q=produk+rotan+indonesia+manufacturer | null | — | 69ms | ERROR: page.goto: net::ERR_CERT_COMMON_NAME_INV |
| `wikipedia-id` https://id.wikipedia.org/wiki/Industri_di_Indonesia | 404 | — | 4346ms | BLOCKED (404) |

## Category + search pages

| Source | HTTP | Signals | Prod-link hits | Prices in body | Verdict |
|---|---|---|---:|---:|---|
| `shopee-search-sarung` https://shopee.co.id/search?keyword=sarung%20tangan%20safety | 200 | json_ld_block | 0 | 0 | SITE-SCHEMA ONLY |
| `shopee-search-rotan` https://shopee.co.id/search?keyword=furniture%20rotan | 200 | json_ld_block | 0 | 0 | SITE-SCHEMA ONLY |
| `shopee-mall` https://shopee.co.id/mall | 200 | json_ld_block | 0 | 0 | SITE-SCHEMA ONLY |
| `indonetwork-cat-safety` https://www.indonetwork.co.id/c/alat-keselamatan-kerja | 200 | rupiah_price_pattern, json_ld_block | 90 | 10 | USABLE |
| `indonetwork-cat-furniture` https://www.indonetwork.co.id/c/furniture-rumah-tangga | 200 | rupiah_price_pattern, json_ld_block | 90 | 10 | USABLE |
| `indonetwork-search` https://www.indonetwork.co.id/search?q=sarung+tangan | 200 | rupiah_price_pattern, json_ld_block | 90 | 1 | USABLE |
| `bukalapak-cat-tools` https://www.bukalapak.com/c/perkakas | 404 | — | 0 | 0 | BLOCKED (404) |
| `bukalapak-search` https://www.bukalapak.com/products?search%5Bkeywords%5D=sarung+tangan+safety | 404 | — | 0 | 0 | BLOCKED (404) |
| `google-rattan` https://www.google.com/search?q=rattan+furniture+manufacturer+indonesia+site%3A.co.id&num=20&gbv=1 | 200 | — | 0 | 0 | EMPTY-RENDER |
| `bing-workwear` https://www.bing.com/search?q=indonesia+workwear+manufacturer+wholesale | 200 | — | 0 | 0 | EMPTY-RENDER |
| `kompas100-mfg` https://www.kemenperin.go.id/direktori-perusahaan | 200 | — | 0 | 0 | EMPTY-RENDER |

## Shopee direct product URLs

| Source | HTTP | Body chars | Signals | Verdict |
|---|---|---:|---|---|
| `shopee-prod-a` https://shopee.co.id/Sarung-tangan-safety-rajut-putih-polkadot-i.99.3717 | 200 | 296 | — | EMPTY-RENDER |
| `shopee-prod-b` https://shopee.co.id/Jual-Furniture-i.1.1 | 200 | 297 | — | EMPTY-RENDER |
| `shopee-robots` https://shopee.co.id/robots.txt | 200 | 2795 | — | EMPTY-RENDER |
| `shopee-sitemap` https://shopee.co.id/sitemap.xml | 200 | 412758 | — | EMPTY-RENDER |

**Observed Shopee behaviour on direct product pages:**
Playwright default headless fetch returns a 200 with an SPA shell (≈297 chars of body text) or a "Halaman Tidak Tersedia · Silakan log in" error. Product title, price, variants, stock, specifications — none appear in the rendered DOM. Shopee's `robots.txt` grants crawling privileges to Googlebot/Bingbot specifically; other user agents are not named. Within the directive's boundary (no UA spoof, no fingerprint evasion, no login) **product data on Shopee is not retrievable via ordinary permitted access**. This is a factual observation, not an inference.


## Google Search (as a discovery channel for Shopee)

| Query | HTTP | Result URLs | Verdict |
|---|---|---:|---|
| `site:shopee.co.id sarung tangan safety` | 200 | 0 | CAPTCHA/CONSENT-GATE |
| `site:shopee.co.id furniture rotan` | 200 | 0 | CAPTCHA/CONSENT-GATE |
| `site:shopee.co.id baju kerja` | 200 | 0 | CAPTCHA/CONSENT-GATE |
| `site:shopee.co.id tas kulit indonesia` | 200 | 0 | CAPTCHA/CONSENT-GATE |
| `site:shopee.co.id kerajinan bali` | 200 | 0 | CAPTCHA/CONSENT-GATE |

**Observed Google Search behaviour:** Google served a CAPTCHA challenge ("unusual traffic") on bulk programmatic `site:shopee.co.id` queries from Playwright default headless. Per directive, no bypass attempted. Useable manually at low volume.


## Verdict summary

- **USABLE with ordinary permitted access**: Indonetwork (indonetwork.co.id) — rich schema.org Product + BreadcrumbList JSON-LD, Rupiah prices, MOQ, last-updated, image source URLs, breadcrumb category hierarchy, supplier/brand label.
- **ACCESSIBLE but empty/limited**: Shopee homepage + search pages (200, site-schema only, no product bodies); Bukalapak homepage (200, no product signals; category URLs 404 under guessed slug pattern).
- **BLOCKED at ordinary access**: Shopee direct product URLs (login/SPA shell); Blibli (403); Indotrading (403 Cloudflare challenge); Google Search (CAPTCHA on programmatic queries); Tokopedia + DuckDuckGo (network error — need further investigation outside this test).
