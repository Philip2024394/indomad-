// src/lib/im-cart/build-checkout-summary.ts
//
// ─────────────────────────────────────────────────────────────────────────
// Owner authorisation 2026-12-16 — CHECKOUT-TO-CHAT HANDOFF.
//
// Pure formatter. Produces the human-readable string that becomes the
// FIRST buyer message on a checkout-opened conversation. HQ reads it in
// `/hq/enquiries/[conversationId]`; the buyer sees the same text in the
// in-page chat window above their cart snapshot.
//
// Honesty rules:
//   - Prices are formatted per line in whatever currency the line
//     declared when it was added to the cart. We NEVER collapse mixed
//     currencies into a single "total" — the summary lists one subtotal
//     per currency. See IndoniseaMade pricing doctrine (§5 of the
//     checkout authorising instruction).
//   - Buyer contact lines reproduce the value the buyer entered. No
//     normalisation beyond what the schema already applied.
//   - No invented fields. If `notes` is empty, the Notes line is
//     omitted; it is never rendered as "Notes: n/a".
// ─────────────────────────────────────────────────────────────────────────

import type { ImCartItem } from './cart-types';

export interface CheckoutSummaryBuyer {
  readonly name: string;
  readonly email: string;
  readonly phone_e164: string;
}

export interface CheckoutSummaryInput {
  readonly items: ReadonlyArray<ImCartItem>;
  readonly buyer: CheckoutSummaryBuyer;
  readonly notes?: string | null;
}

/** Minor-unit → human string for a single currency line. */
function formatMinor(minor: number, currency: string): string {
  // GBP uses 2dp pence. IDR/USD/EUR/others: treat as whole units stored
  // as minor (matches ImMockProduct convention — see cart-types.ts).
  if (currency === 'GBP') {
    return `£${(minor / 100).toFixed(2)}`;
  }
  // Format with locale-friendly grouping. We use en-GB consistently so
  // the HQ-side read is stable regardless of the server's locale.
  const whole = Math.round(minor);
  const grouped = whole.toLocaleString('en-GB');
  return `${currency} ${grouped}`;
}

/**
 * Build the first-message body. Deterministic for the same inputs so
 * the unit test can snapshot it. Line separator is `\n` throughout —
 * the chat UI renders with white-space: pre-wrap.
 */
export function buildCheckoutSummary(input: CheckoutSummaryInput): string {
  const { items, buyer } = input;
  const notes = (input.notes ?? '').trim();

  // Per-currency subtotals for the header. Preserves add-order so the
  // same cart always renders the same header string.
  const byCurrency = new Map<string, number>();
  for (const it of items) {
    const subtotal = it.price_minor * it.quantity;
    byCurrency.set(it.currency, (byCurrency.get(it.currency) ?? 0) + subtotal);
  }
  const headerTotals = Array.from(byCurrency.entries())
    .map(([c, m]) => formatMinor(m, c))
    .join(' · ');

  const totalQty = items.reduce((s, it) => s + it.quantity, 0);

  const lines: string[] = [];
  lines.push(
    `Order enquiry — ${totalQty} ${totalQty === 1 ? 'item' : 'items'}${
      headerTotals ? ` (${headerTotals})` : ''
    }`,
  );
  lines.push('');

  for (const it of items) {
    const perUnit = formatMinor(it.price_minor, it.currency);
    const lineTotal = formatMinor(it.price_minor * it.quantity, it.currency);
    lines.push(
      `${it.quantity}× ${it.name} (${it.supplier_display_name || 'Supplier pending'})`,
    );
    if (it.variants && it.variants.length > 0) {
      lines.push(`   Variant: ${it.variants.join(', ')}`);
    }
    if (it.quantity === 1) {
      lines.push(`   ${lineTotal}`);
    } else {
      lines.push(`   ${perUnit} ea · ${lineTotal}`);
    }
  }

  lines.push('');
  lines.push(`Buyer: ${buyer.name}`);
  lines.push(`Email: ${buyer.email}`);
  lines.push(`Phone: ${buyer.phone_e164}`);

  if (notes.length > 0) {
    lines.push('');
    lines.push(`Notes: ${notes}`);
  }

  return lines.join('\n');
}
