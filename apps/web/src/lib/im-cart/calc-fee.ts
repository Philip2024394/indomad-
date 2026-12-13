// src/lib/im-cart/calc-fee.ts
//
// IndoniseaMade pricing model (owner-sealed 2026-12-14):
//
//   1. 10% sourcing margin — INCLUDED in the displayed product price.
//      Not a separate line, not shown as a fee. The displayed price is
//      what the buyer pays for the product itself.
//
//   2. 15% order handling + dispatch service fee — calculated on the
//      displayed product value and shown as its own line at checkout.
//      Every order passes through the IndoniseaMade warehouse (quality
//      check, packing, consolidation, dispatch coordination), which is
//      what this fee covers.
//
//   3. International freight — quoted separately, after checkout, and
//      never bundled into this fee.
//
// This file is the single source of truth for the fee maths (item 2).
// The 10% sourcing margin (item 1) is already baked into the catalogue
// price_by_locale values and does not need separate arithmetic here.
//
// Design notes
// ------------
// • The rate is expressed in basis points (15% = 1500 bps) so all
//   arithmetic stays on integers — never float — and the final rounding
//   step is explicit. This is important because the cart stores prices
//   in minor units (pence for GBP, whole rupiah for IDR per the
//   WHOLE_UNIT_CURRENCIES set in format-price.ts).
//
// • Currencies are intentionally NOT combined. Two items in different
//   currencies produce two groups; each group computes its own subtotal,
//   fee and total. This is required by the authorising instruction §5.
//
// • The fee applies to products only. Shipping, customs, inspection and
//   other separately-quoted services are not line items on the cart
//   today; the calc function operates on `ImCartItem[]` so the fee
//   base is scoped by construction.
//
// • No fabricated prices. If a cart item's price_minor is non-finite or
//   negative the item is excluded from the subtotal and reported in the
//   `excluded` array so the UI can flag it. Callers must decide whether
//   to prevent submission.

import type { ImCartItem } from './cart-types';

/** 15.00% expressed in basis points. */
export const IM_SOURCING_FEE_BPS = 1500;

/** Human-readable fee label — shown identically in the on-page summary
 *  and the WhatsApp prefilled message so the buyer sees the same words
 *  in both places. Updated 2026-12-14: now explicitly describes order
 *  handling + dispatch (every order through the IM warehouse), not
 *  sourcing — sourcing is the 10% already included in displayed price. */
export const IM_SOURCING_FEE_LABEL =
  'IndoniseaMade order handling + dispatch service fee (15%)';

/** Disclosure copy shown before checkout commit. Surfaces the fact that
 *  a 10% sourcing margin is already included in the displayed product
 *  price, and that international freight is quoted separately. The 15%
 *  fee itself is already visible as its own line via IM_SOURCING_FEE_LABEL. */
export const IM_PRICING_DISCLOSURE_EN =
  'Pricing: a 10% sourcing margin is already included in each product price shown above. A 15% order handling + dispatch service fee is added at checkout (every order ships through the IndoniseaMade warehouse). International freight is quoted separately after checkout.';

export const IM_PRICING_DISCLOSURE_ID =
  'Harga: margin pengadaan 10% sudah termasuk pada setiap harga produk di atas. Biaya penanganan + pengiriman 15% ditambahkan saat checkout (setiap pesanan melewati gudang IndoniseaMade). Ongkos kirim internasional dihitung terpisah setelah checkout.';

/** One currency group after fee calculation. All amounts are in the
 *  currency's minor unit (pence for GBP, whole rupiah for IDR, etc.). */
export interface ImFeeCurrencyGroup {
  readonly currency: string;
  readonly productSubtotalMinor: number;
  readonly feeMinor: number;
  readonly totalMinor: number;
  readonly itemCount: number;
}

/** Full breakdown returned to the UI + WhatsApp message builder. */
export interface ImFeeBreakdown {
  readonly byCurrency: ReadonlyArray<ImFeeCurrencyGroup>;
  readonly excluded: ReadonlyArray<ImCartItem>;
}

/** Guard: a usable, non-negative, finite integer-ish price in minor
 *  units. Also rejects NaN. We do not coerce — the item is excluded. */
function isUsablePriceMinor(n: number): boolean {
  return Number.isFinite(n) && n >= 0;
}

/** Line subtotal in minor units — exported so the WhatsApp builder and
 *  the on-page summary agree on per-line maths without re-implementing
 *  it. */
export function calcLineSubtotalMinor(item: ImCartItem): number {
  if (!isUsablePriceMinor(item.price_minor)) return 0;
  const qty = Math.max(1, Math.floor(item.quantity));
  return item.price_minor * qty;
}

/** 15% of a minor-unit subtotal, rounded half-away-from-zero to the
 *  nearest minor unit. `Math.round` in JS is half-to-positive-infinity,
 *  which matches "half up" for non-negative values — which is all we
 *  ever see here (prices are non-negative). */
export function calcFeeMinor(subtotalMinor: number): number {
  if (!isUsablePriceMinor(subtotalMinor)) return 0;
  return Math.round((subtotalMinor * IM_SOURCING_FEE_BPS) / 10_000);
}

/** Compute the full per-currency breakdown for a cart. */
export function calcCartFee(items: ReadonlyArray<ImCartItem>): ImFeeBreakdown {
  const groups = new Map<
    string,
    { productSubtotalMinor: number; itemCount: number }
  >();
  const excluded: ImCartItem[] = [];

  for (const it of items) {
    if (!isUsablePriceMinor(it.price_minor)) {
      excluded.push(it);
      continue;
    }
    const cur = it.currency;
    const lineSubtotal = calcLineSubtotalMinor(it);
    const prev = groups.get(cur) ?? { productSubtotalMinor: 0, itemCount: 0 };
    groups.set(cur, {
      productSubtotalMinor: prev.productSubtotalMinor + lineSubtotal,
      itemCount: prev.itemCount + Math.max(1, Math.floor(it.quantity)),
    });
  }

  const byCurrency: ImFeeCurrencyGroup[] = [];
  for (const [currency, g] of groups) {
    const feeMinor = calcFeeMinor(g.productSubtotalMinor);
    byCurrency.push({
      currency,
      productSubtotalMinor: g.productSubtotalMinor,
      feeMinor,
      totalMinor: g.productSubtotalMinor + feeMinor,
      itemCount: g.itemCount,
    });
  }

  return { byCurrency, excluded };
}
