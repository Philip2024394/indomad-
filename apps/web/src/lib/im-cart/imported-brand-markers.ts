// src/lib/im-cart/imported-brand-markers.ts
//
// ─────────────────────────────────────────────────────────────────────────
// Imported brand markers — hand-copied from the Python scraper.
// ─────────────────────────────────────────────────────────────────────────
//
// Source of truth (do NOT augment this file — port only):
//   C:/Users/Victus/indoniseamade-intelligence/scripts/normalize_listing.py
//   constant: IMPORTED_BRAND_MARKERS
//
// Why this exists:
//   Sealed country-of-manufacture rule
//   (feedback_indoniseamade_country_of_manufacture_always_indonesia_2026-12-13)
//   forbids stamping "Indonesia" on products from brands that are clearly
//   imported. When one of these markers appears in the scraped brand or
//   title the draft editor shows a red banner warning the founder.
//
// Port discipline:
//   - If normalize_listing.py changes, mirror by HAND, not by import.
//   - Entries are lowercase substrings — matched by `.toLowerCase().includes(marker)`.

export const IMPORTED_BRAND_MARKERS: readonly string[] = [
  'iphone',
  'ipad',
  'samsung galaxy',
  'xiaomi',
  'redmi',
  'oppo',
  'vivo',
  'realme',
  'oneplus',
  'poco',
  'nike',
  'adidas',
  'puma',
  'uniqlo',
  'zara',
  'h&m',
  'stanley',
  'makita',
  'bosch',
  'dewalt',
  'milwaukee',
  'honda',
  'yamaha',
  'kawasaki',
];

/** Banned promotional tokens — hand-copied from normalize_listing.py's
 *  BANNED_TOKENS list. Used by the EN-description red-flag rule so the
 *  founder cannot paraphrase seller-promo language into the published
 *  copy. Expressed as literal substrings matched case-insensitively. */
export const BANNED_PROMO_TOKENS: readonly string[] = [
  'shopee',
  'tokopedia',
  'lazada',
  'blibli',
  'bukalapak',
  'flash sale',
  'flashsale',
  'promo',
  'diskon',
  'murah',
  'terlaris',
  'best seller',
  'bestseller',
  'cod',
  'free ongkir',
  'gratis ongkir',
  'sale',
  'discount',
  'terbaru',
  'terbaik',
  'ready stock',
  'original',
  'garansi toko',
];

/** Case-insensitive match helper for imported brand detection. Checks
 *  brand first, then title. Returns the matched marker so the UI banner
 *  can name it. */
export function detectImportedBrand(
  brand: string | null | undefined,
  title: string | null | undefined,
): string | null {
  const haystack = `${brand ?? ''} ${title ?? ''}`.toLowerCase();
  for (const marker of IMPORTED_BRAND_MARKERS) {
    if (haystack.includes(marker)) return marker;
  }
  return null;
}

/** Case-insensitive match for banned promo tokens in a description.
 *  Returns the first marker that triggers, or null. Word-ish boundaries
 *  are approximated with spaces or start/end-of-string. */
export function detectBannedPromoToken(text: string): string | null {
  const lc = text.toLowerCase();
  for (const token of BANNED_PROMO_TOKENS) {
    // Match on whole-word-ish boundaries so e.g. "cod" doesn't fire on
    // "coded". We approximate with non-letter boundaries.
    const re = new RegExp(`(^|[^a-z])${escapeForRegex(token)}($|[^a-z])`, 'i');
    if (re.test(lc)) return token;
  }
  return null;
}

function escapeForRegex(s: string): string {
  return s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}
