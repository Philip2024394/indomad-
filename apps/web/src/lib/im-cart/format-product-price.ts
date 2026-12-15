// src/lib/im-cart/format-product-price.ts
//
// Price-display gate for customer-facing surfaces.
//
// Owner directive 2026-12-14 (sealed): "A product with an unknown
// price must never show £0.00, even if the page also says 'Not for
// sale'. Those warnings do not correct the false monetary value."
//
// Owner directive 2026-12-14 (EXECUTION ORDER — MOVE FROM AUDIT TO
// DEVELOPMENT CATALOGUE DELIVERY, step 4):
//   "If a product has no captured price, show a clear 'Price on
//    request' label with a message that the buyer can enquire. Do not
//    block an eligible product from appearing just because the price
//    has not been captured yet. A proper sourcing marketplace can show
//    a product and let buyers request a quotation."
//
//   - is_research_sample === true → explicit not-for-sale. Show
//     "Price unavailable — research sample" (takes precedence over
//     price_basis — we have no captured price for the 95 cycle4
//     scrape).
//   - price_basis === 'prototype_mock' (and not research-sample) →
//     no captured price. Show "Price on request" (never £0.00 /
//     Rp0 / $0.00). Paired copy elsewhere: an Enquire CTA so the
//     buyer can request a quotation.
//   - price_basis === 'indicative_reference' → render the stored
//     indicative figure as currency. An indicative figure captured
//     during research is the product's original price and must
//     display. The `price_note` italic caveat beneath the price
//     continues to tell the customer the figure is indicative.
//   - price_basis === 'supplier_confirmed' (or omitted + is_mock
//     omitted) → render formatPrice as before.
//
// The helper returns a small discriminated union so a caller can pick
// where to put the label without re-plumbing an untyped string. It
// does NOT invent a figure, change the stored price_basis, or let a
// zero-minor value slip through as currency.

import { formatPrice, formatPriceParts } from './format-price';

export type ImPriceBasisLike =
  | 'prototype_mock'
  | 'indicative_reference'
  | 'supplier_confirmed'
  | undefined;

export interface ProductPriceInput {
  readonly price_basis?: ImPriceBasisLike;
  readonly is_research_sample?: boolean;
  readonly is_mock?: boolean;
}

export type ProductPriceDisplay =
  | { kind: 'formatted'; text: string; currencyText: string; amountText: string }
  | { kind: 'unavailable'; text: string };

/**
 * Derive the effective basis the way customer-facing surfaces must
 * treat it:
 *   - `price_basis` wins when present.
 *   - Otherwise an `is_mock: true` record is treated as `prototype_mock`
 *     (parity with `<LandscapeListing>`'s pre-existing fallback).
 *   - Otherwise treated as `supplier_confirmed`.
 */
export function effectivePriceBasis(
  p: ProductPriceInput,
): 'prototype_mock' | 'indicative_reference' | 'supplier_confirmed' {
  if (p.price_basis) return p.price_basis;
  return p.is_mock ? 'prototype_mock' : 'supplier_confirmed';
}

/**
 * True iff a monetary amount may be rendered for this product.
 * Callers that want a simple boolean guard (cart entry, checkout totals)
 * can use this directly.
 */
export function canRenderMoney(p: ProductPriceInput): boolean {
  if (p.is_research_sample) return false;
  const basis = effectivePriceBasis(p);
  return basis === 'supplier_confirmed' || basis === 'indicative_reference';
}

/**
 * Customer-facing price render. Returns a discriminated union so a
 * caller can swap the label without a string sniff.
 */
export function formatProductPrice(input: {
  product: ProductPriceInput;
  priceMinor: number;
  currency: string;
  locale: string;
}): ProductPriceDisplay {
  const { product } = input;
  if (product.is_research_sample) {
    // Visible "research sample" label removed 2026-12-14 per owner
    // direction. The flag is retained for HQ admin + for the detail-page
    // purchase gate ("Supplier terms have not yet been confirmed").
    return {
      kind: 'unavailable',
      text: 'Price on request',
    };
  }
  const basis = effectivePriceBasis(product);
  if (basis === 'prototype_mock') {
    return { kind: 'unavailable', text: 'Price on request' };
  }
  // `indicative_reference` falls through to currency rendering. The
  // italic `price_note` beneath the figure continues to disclose that
  // the figure is indicative, not supplier-confirmed.
  const text = formatPrice({
    priceMinor: input.priceMinor,
    currency: input.currency,
    locale: input.locale,
  });
  const parts = formatPriceParts({
    priceMinor: input.priceMinor,
    currency: input.currency,
    locale: input.locale,
  });
  return {
    kind: 'formatted',
    text,
    currencyText: parts.currencyText,
    amountText: parts.amountText,
  };
}
