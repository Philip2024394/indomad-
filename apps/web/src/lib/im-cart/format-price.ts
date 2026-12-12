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

/**
 * Same inputs as `formatPrice`, but returns the currency marker and the
 * numeric amount as two separate strings so the product page can render
 * the currency label smaller than the amount on a single row (owner
 * direction 2026-12-12 PM: "price on product page 1 row line — with
 * currency smaller · IDR 35,000").
 *
 * Preserves the existing locale-aware whitespace fix. The currency
 * string is whatever Intl emits for that currency in that locale —
 * e.g. "IDR" in `en-GB`, "Rp" in `id-ID` for the Indonesian rupiah.
 */
export function formatPriceParts(input: {
  priceMinor: number;
  currency: string;
  locale: string;
}): { currencyText: string; amountText: string } {
  const bcp47 = BCP47_BY_LOCALE[input.locale] ?? 'en-GB';
  const whole = WHOLE_UNIT_CURRENCIES.has(input.currency)
    ? input.priceMinor
    : input.priceMinor / 100;
  const parts = new Intl.NumberFormat(bcp47, {
    style: 'currency',
    currency: input.currency,
    maximumFractionDigits: WHOLE_UNIT_CURRENCIES.has(input.currency) ? 0 : 2,
  }).formatToParts(whole);

  let currencyText = '';
  let amountText = '';
  for (const p of parts) {
    if (p.type === 'currency') {
      currencyText += p.value;
    } else if (p.type === 'literal') {
      // Drop literal whitespace between currency and digits; the caller
      // owns the gap via CSS. Keep any non-whitespace literals (rare).
      if (/\S/.test(p.value)) amountText += p.value;
    } else {
      amountText += p.value;
    }
  }
  return {
    currencyText: currencyText.replace(/[\u00A0\u202F]/g, ' ').trim(),
    amountText: amountText.replace(/[\u00A0\u202F]/g, ' ').trim(),
  };
}
