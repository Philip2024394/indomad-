import { describe, it, expect } from 'vitest';
import { buildEnquiryMessage } from '@/lib/im-cart/build-enquiry-message';
import type { ImCartItem } from '@/lib/im-cart/cart-types';

function item(overrides: Partial<ImCartItem>): ImCartItem {
  return {
    key: 'k',
    kind: 'product',
    id: 'id',
    supplier_id: 'sup',
    supplier_slug: 'sup',
    supplier_display_name: 'Mock Supplier',
    name: 'Item',
    price_minor: 0,
    currency: 'USD',
    image_url: null,
    quantity: 1,
    variants: [],
    added_at: 0,
    ...overrides,
  };
}

const BUYER = {
  name: 'Jane Buyer',
  email: 'jane@example.com',
  phoneE164: '+447700900123',
  street: '12 Example Street',
  city: 'London',
  region: 'Greater London',
  postal: 'W1A 1AA',
  country: 'United Kingdom',
};

describe('buildEnquiryMessage — authorised US$4 × 50 example', () => {
  const msg = buildEnquiryMessage({
    items: [
      item({
        name: 'Industrial Work Gloves',
        price_minor: 400,
        currency: 'USD',
        quantity: 50,
        supplier_url: 'https://shopee.co.id/example-product',
        supplier_display_name: 'Example Supplier',
      }),
    ],
    locale: 'en',
    buyer: BUYER,
  });

  it('opens with the IndoniseaMade product-enquiry header', () => {
    expect(msg.startsWith('INDONISEAMADE — PRODUCT ENQUIRY')).toBe(true);
  });

  it('includes product name, supplier list price, quantity and product subtotal', () => {
    expect(msg).toContain('Product: Industrial Work Gloves');
    expect(msg).toContain('Supplier list price: US$4.00');
    expect(msg).toContain('Quantity: 50');
    expect(msg).toContain('Product subtotal: US$200.00');
  });

  it('shows the 15% fee labelled as the IndoniseaMade sourcing and administration fee', () => {
    expect(msg).toContain(
      'IndoniseaMade sourcing and administration fee (15%): US$30.00',
    );
  });

  it('shows the estimated enquiry total', () => {
    expect(msg).toContain('Estimated enquiry total: US$230.00');
  });

  it('includes the supplier product URL when present', () => {
    expect(msg).toContain(
      'Supplier product URL: https://shopee.co.id/example-product',
    );
  });

  it("includes the buyer's understanding statement", () => {
    expect(msg).toContain(
      'I understand that this is an enquiry and that final pricing and availability must be confirmed before proceeding.',
    );
  });

  it('asks the sales team to confirm availability, pricing, shipping, delivery and additional charges', () => {
    expect(msg).toContain('Please confirm:');
    expect(msg).toContain('- Product availability');
    expect(msg).toContain('- Final supplier pricing');
    expect(msg).toContain('- Shipping options and costs');
    expect(msg).toContain('- Estimated delivery time');
    expect(msg).toContain('- Any applicable additional charges');
  });
});

describe('buildEnquiryMessage — no supplier URL present', () => {
  it('omits the Supplier product URL line entirely (never emits an empty one)', () => {
    const msg = buildEnquiryMessage({
      items: [
        item({
          name: 'Teak Table',
          price_minor: 48_000,
          currency: 'GBP',
          quantity: 1,
        }),
      ],
      locale: 'en',
      buyer: BUYER,
    });
    expect(msg).not.toMatch(/Supplier product URL:/);
  });
});

describe('buildEnquiryMessage — multi-currency', () => {
  const msg = buildEnquiryMessage({
    items: [
      item({
        name: 'Teak Table',
        price_minor: 48_000,
        currency: 'GBP',
        quantity: 1,
      }),
      item({
        name: 'Work Gloves',
        price_minor: 400,
        currency: 'USD',
        quantity: 50,
      }),
    ],
    locale: 'en',
    buyer: BUYER,
  });

  it('shows a separate fee block per currency', () => {
    expect(msg).toContain('— GBP —');
    expect(msg).toContain('— USD —');
    expect(msg).toContain('Combined product subtotal: £480.00');
    expect(msg).toContain('Combined product subtotal: US$200.00');
  });

  it('never fabricates a combined cross-currency total', () => {
    // The only "Estimated enquiry total" lines should be per-currency,
    // never a single combined figure.
    const totals = msg.match(/Estimated enquiry total: [^\n]+/g) ?? [];
    expect(totals).toHaveLength(2);
    expect(totals.some((t) => t.includes('£'))).toBe(true);
    expect(totals.some((t) => t.includes('US$'))).toBe(true);
  });
});
