// src/lib/im-cart/build-enquiry-message.ts
//
// Pure builder for the WhatsApp prefilled enquiry message. Kept out of
// the checkout React component so (a) the exact text is unit-testable
// and (b) the format can be re-used by any other surface that opens a
// WhatsApp enquiry without duplicating the string shape.
//
// The message format mirrors the authorising instruction §3: header,
// buyer details, per-item blocks (Product · Supplier list price ·
// Quantity · Product subtotal · Supplier product URL when present),
// per-currency fee + total blocks (currencies are never combined),
// confirmation request, and the buyer's understanding statement.

import type { ImCartItem } from './cart-types';
import {
  calcCartFee,
  calcLineSubtotalMinor,
  IM_SOURCING_FEE_LABEL,
} from './calc-fee';
import { formatPrice } from './format-price';

export interface BuildEnquiryMessageInput {
  readonly items: ReadonlyArray<ImCartItem>;
  readonly locale: 'en' | 'id';
  readonly buyer: {
    readonly name: string;
    readonly email: string;
    readonly phoneE164: string;
    readonly street: string;
    readonly city: string;
    readonly region: string;
    readonly postal: string;
    readonly country: string;
  };
  readonly notes?: string;
}

export function buildEnquiryMessage(input: BuildEnquiryMessageInput): string {
  const { items, locale, buyer, notes } = input;
  const feeBreakdown = calcCartFee(items);
  const lines: string[] = [];

  // ── Header ──
  lines.push('INDONISEAMADE — PRODUCT ENQUIRY');
  lines.push('');
  lines.push('I would like to enquire about the following products:');
  lines.push('');

  // ── Buyer details ── kept so the sales team can reply by email /
  // phone without a separate round trip. Not required by the
  // authorising instruction but not forbidden.
  lines.push(`Name: ${buyer.name.trim()}`);
  lines.push(`Email: ${buyer.email.trim()}`);
  lines.push(`Phone: ${buyer.phoneE164}`);
  lines.push('');
  lines.push('Delivery address:');
  lines.push(buyer.street.trim());
  const cityLine = [buyer.city.trim(), buyer.region.trim(), buyer.postal.trim()]
    .filter((p) => p.length > 0)
    .join(', ');
  if (cityLine.length > 0) lines.push(cityLine);
  lines.push(buyer.country.trim());
  lines.push('');

  // ── Per-item blocks ──
  for (const it of items) {
    const unitPrice = formatPrice({
      priceMinor: it.price_minor,
      currency: it.currency,
      locale,
    });
    const lineSubtotal = formatPrice({
      priceMinor: calcLineSubtotalMinor(it),
      currency: it.currency,
      locale,
    });
    lines.push(`Product: ${it.name}`);
    lines.push(`Supplier list price: ${unitPrice}`);
    lines.push(`Quantity: ${it.quantity}`);
    lines.push(`Product subtotal: ${lineSubtotal}`);
    if (it.supplier_url && it.supplier_url.trim().length > 0) {
      lines.push(`Supplier product URL: ${it.supplier_url.trim()}`);
    }
    lines.push(`Supplier: ${it.supplier_display_name}`);
    lines.push('');
  }

  // ── Per-currency fee + total ── one block per currency.
  for (const g of feeBreakdown.byCurrency) {
    const productSubtotal = formatPrice({
      priceMinor: g.productSubtotalMinor,
      currency: g.currency,
      locale,
    });
    const feeAmount = formatPrice({
      priceMinor: g.feeMinor,
      currency: g.currency,
      locale,
    });
    const total = formatPrice({
      priceMinor: g.totalMinor,
      currency: g.currency,
      locale,
    });
    if (feeBreakdown.byCurrency.length > 1) {
      lines.push(`— ${g.currency} —`);
    }
    lines.push(`Combined product subtotal: ${productSubtotal}`);
    lines.push(`${IM_SOURCING_FEE_LABEL}: ${feeAmount}`);
    lines.push(`Estimated enquiry total: ${total}`);
    lines.push('');
  }

  // ── Confirmation request ──
  lines.push('Please confirm:');
  lines.push('- Product availability');
  lines.push('- Final supplier pricing');
  lines.push('- Shipping options and costs');
  lines.push('- Estimated delivery time');
  lines.push('- Any applicable additional charges');
  lines.push('');
  lines.push(
    'I understand that this is an enquiry and that final pricing and availability must be confirmed before proceeding.',
  );

  if (notes && notes.trim().length > 0) {
    lines.push('');
    lines.push('Notes:');
    lines.push(notes.trim());
  }

  return lines.join('\n');
}
