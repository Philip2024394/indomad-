// src/lib/im-cart/format-price.ts
//
// Locale-aware price formatter shared by the product page, listing card
// and cart. Takes a minor-unit amount + ISO currency and an active
// locale, returns a formatted string.

const BCP47_BY_LOCALE: Record<string, string> = {
  en: 'en-GB',
  id: 'id-ID',
};

/** Currencies that have no minor unit — `price_minor` is treated as
 *  the whole-unit value for display. */
const WHOLE_UNIT_CURRENCIES = new Set(['IDR', 'JPY', 'KRW', 'VND']);

export function formatPrice(input: {
  priceMinor: number;
  currency: string;
  locale: string;
}): string {
  const bcp47 = BCP47_BY_LOCALE[input.locale] ?? 'en-GB';
  const whole = WHOLE_UNIT_CURRENCIES.has(input.currency)
    ? input.priceMinor
    : input.priceMinor / 100;
  const raw = new Intl.NumberFormat(bcp47, {
    style: 'currency',
    currency: input.currency,
    maximumFractionDigits: WHOLE_UNIT_CURRENCIES.has(input.currency) ? 0 : 2,
  }).format(whole);
  // Normalise ICU-version-sensitive whitespace between currency symbol
  // and digits. Node's ICU emits U+00A0 (NBSP) or a regular space; modern
  // Chromium emits U+202F (narrow no-break space). Collapsing both to a
  // single regular space prevents the SSR/CSR text diff that triggers
  // React hydration mismatches on every price we render.
  return raw.replace(/[\u00A0\u202F]/g, ' ');
}
