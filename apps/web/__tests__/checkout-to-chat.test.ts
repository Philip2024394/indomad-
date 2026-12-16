// __tests__/checkout-to-chat.test.ts
//
// ─────────────────────────────────────────────────────────────────────────
// Owner authorisation 2026-12-16 — CHECKOUT-TO-CHAT HANDOFF.
//
// Round-trip coverage for the new checkout endpoint:
//   1. `buildCheckoutSummary` renders a deterministic, mixed-currency-
//      safe first message body.
//   2. The checkout zod schema rejects empty carts, wrong currency
//      codes, and missing consent — the three invariants the route
//      depends on before calling the store.
//   3. A buyer POST → store persistence → HQ reply via `appendMessage`
//      → buyer GET sees the reply. Exercises the SAME `server-store`
//      the API route uses, without booting Next.js.
//
// The route handler itself is thin glue; its honest contract is that
// it (a) validates with the schema under test here, and (b) calls
// `createConversation` with a cart-synthesised product context and a
// server-built first message body. Both of those are covered.
// ─────────────────────────────────────────────────────────────────────────

import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

import { buildCheckoutSummary } from '@/lib/im-cart/build-checkout-summary';
import { checkoutBodySchema } from '@/lib/im-chat/validation';
import {
  __resetChatStoreForTests,
  __setChatStorePathForTests,
  appendMessage,
  createConversation,
  getConversationForGuest,
  getConversationForHQ,
} from '@/lib/im-chat/server-store';
import {
  __resetCheckoutIdempotencyForTests,
  lookupCheckoutIdempotency,
  recordCheckoutIdempotency,
} from '@/lib/im-chat/checkout-idempotency';
import {
  CHECKOUT_SESSION_COOKIE_NAME,
  buildCheckoutSessionSetCookie,
  encodeCheckoutSessionCookieValue,
  parseCheckoutSessionCookieFromHeader,
} from '@/lib/im-chat/checkout-session-cookie';
import type { ImCartItem } from '@/lib/im-cart/cart-types';
import type {
  ImChatCartLineSnapshot,
  ImChatGuestContact,
  ImChatProductContext,
  ImChatRouting,
} from '@/lib/im-chat/types';

const CONTACT: ImChatGuestContact = {
  name: 'Jane Smith',
  email: 'jane@example.com',
  phone_country_iso: 'GB',
  phone_country_prefix: '+44',
  phone_national: '7700900000',
  phone_e164: '+447700900000',
  consent_privacy: true,
  consent_at_iso: '2026-12-16T10:00:00.000Z',
};

const HQ_ROUTING: ImChatRouting = {
  kind: 'INTERNATIONAL_HQ',
  reason: 'cart_enquiry',
};

function cartItem(overrides: Partial<ImCartItem> & Pick<ImCartItem, 'id' | 'name' | 'price_minor' | 'currency' | 'quantity'>): ImCartItem {
  return {
    key: overrides.id,
    kind: 'product',
    supplier_id: 's',
    supplier_slug: 's',
    supplier_display_name: 'Pengrajin A',
    variants: [],
    image_url: null,
    added_at: 0,
    ...overrides,
  };
}

let tmpPath: string;

beforeEach(() => {
  tmpPath = path.join(
    os.tmpdir(),
    `checkout-chat-test-${process.pid}-${Date.now()}-${Math.random().toString(36).slice(2)}.json`,
  );
  __setChatStorePathForTests(tmpPath);
  __resetChatStoreForTests();
  __resetCheckoutIdempotencyForTests();
});

afterEach(() => {
  __setChatStorePathForTests(null);
  if (fs.existsSync(tmpPath)) fs.unlinkSync(tmpPath);
});

describe('buildCheckoutSummary', () => {
  it('formats a single-line, single-currency cart deterministically', () => {
    const body = buildCheckoutSummary({
      items: [
        cartItem({
          id: 'sku-1',
          name: 'Teak Branch Floor Lamp',
          supplier_display_name: 'Wisanka',
          price_minor: 5600,
          currency: 'GBP',
          quantity: 1,
        }),
      ],
      buyer: {
        name: 'Jane Smith',
        email: 'jane@example.com',
        phone_e164: '+447700900000',
      },
    });
    expect(body).toContain('Order enquiry — 1 item (£56.00)');
    expect(body).toContain('1× Teak Branch Floor Lamp (Wisanka)');
    expect(body).toContain('£56.00');
    expect(body).toContain('Buyer: Jane Smith');
    expect(body).toContain('Email: jane@example.com');
    expect(body).toContain('Phone: +447700900000');
    // No "Notes:" line when notes omitted.
    expect(body).not.toContain('Notes:');
  });

  it('breaks totals out per currency without inventing a combined figure', () => {
    const body = buildCheckoutSummary({
      items: [
        cartItem({
          id: 'sku-1',
          name: 'Teak Lamp',
          price_minor: 5600,
          currency: 'GBP',
          quantity: 2,
        }),
        cartItem({
          id: 'sku-2',
          name: 'Rattan Pendant',
          supplier_display_name: 'Pengrajin B',
          price_minor: 180_000,
          currency: 'IDR',
          quantity: 1,
        }),
      ],
      buyer: {
        name: 'Jane Smith',
        email: 'jane@example.com',
        phone_e164: '+447700900000',
      },
      notes: 'Prefer natural finish.',
    });
    expect(body).toContain('(£112.00 · IDR 180,000)');
    expect(body).toContain('£56.00 ea · £112.00');
    expect(body).toContain('Notes: Prefer natural finish.');
  });

  it('includes variant line when the cart line carries variants', () => {
    const body = buildCheckoutSummary({
      items: [
        cartItem({
          id: 'sku-1',
          name: 'Side Table',
          price_minor: 4325,
          currency: 'GBP',
          quantity: 2,
          variants: ['Oak oil', '60 cm'],
        }),
      ],
      buyer: {
        name: 'Jane Smith',
        email: 'jane@example.com',
        phone_e164: '+447700900000',
      },
    });
    expect(body).toContain('Variant: Oak oil, 60 cm');
  });
});

describe('checkoutBodySchema', () => {
  const okItem = {
    id: 'sku-1',
    name: 'Teak Lamp',
    supplier_display_name: 'Wisanka',
    price_minor: 5600,
    currency: 'GBP',
    quantity: 1,
    variants: [],
    image_url: null,
  };

  it('accepts an idempotency_key when supplied', () => {
    const r = checkoutBodySchema.parse({
      guest_contact: {
        name: 'Jane Smith',
        email: 'jane@example.com',
        phone_country_iso: 'GB',
        phone_country_prefix: '+44',
        phone_national: '7700900000',
        consent_privacy: true,
      },
      items: [okItem],
      idempotency_key: 'k_abc-123.def_456',
    });
    expect(r.idempotency_key).toBe('k_abc-123.def_456');
  });

  it('rejects an idempotency_key with non-URL-safe chars', () => {
    expect(() =>
      checkoutBodySchema.parse({
        guest_contact: {
          name: 'Jane Smith',
          email: 'jane@example.com',
          phone_country_iso: 'GB',
          phone_country_prefix: '+44',
          phone_national: '7700900000',
          consent_privacy: true,
        },
        items: [okItem],
        idempotency_key: 'k_abc 123', // contains space
      }),
    ).toThrow();
  });

  it('accepts a minimal valid cart + contact payload', () => {
    const r = checkoutBodySchema.parse({
      guest_contact: {
        name: 'Jane Smith',
        email: 'jane@example.com',
        phone_country_iso: 'GB',
        phone_country_prefix: '+44',
        phone_national: '7700900000',
        consent_privacy: true,
      },
      items: [okItem],
    });
    expect(r.items).toHaveLength(1);
    expect(r.items[0]!.currency).toBe('GBP');
  });

  it('rejects an empty cart', () => {
    expect(() =>
      checkoutBodySchema.parse({
        guest_contact: {
          name: 'Jane Smith',
          email: 'jane@example.com',
          phone_country_iso: 'GB',
          phone_country_prefix: '+44',
          phone_national: '7700900000',
          consent_privacy: true,
        },
        items: [],
      }),
    ).toThrow();
  });

  it('rejects when privacy consent is missing', () => {
    expect(() =>
      checkoutBodySchema.parse({
        guest_contact: {
          name: 'Jane Smith',
          email: 'jane@example.com',
          phone_country_iso: 'GB',
          phone_country_prefix: '+44',
          phone_national: '7700900000',
          consent_privacy: false,
        },
        items: [okItem],
      }),
    ).toThrow();
  });

  it('rejects non-ISO currency codes', () => {
    expect(() =>
      checkoutBodySchema.parse({
        guest_contact: {
          name: 'Jane Smith',
          email: 'jane@example.com',
          phone_country_iso: 'GB',
          phone_country_prefix: '+44',
          phone_national: '7700900000',
          consent_privacy: true,
        },
        items: [{ ...okItem, currency: 'pounds' }],
      }),
    ).toThrow();
  });
});

describe('checkout → chat round trip against the server-store', () => {
  const PRODUCT_CART: ImChatProductContext = {
    product_id: 'checkout_abc',
    product_name: 'Shopping cart checkout (2 items)',
    product_image_url: null,
    product_page_path: '/checkout',
    supplier_display_name: 'Multiple suppliers (2)',
    variants: [],
    factory_id: null,
  };

  it('persists the cart-scope first message and surfaces an HQ reply on the next buyer poll', () => {
    const first = buildCheckoutSummary({
      items: [
        cartItem({
          id: 'sku-1',
          name: 'Teak Lamp',
          price_minor: 5600,
          currency: 'GBP',
          quantity: 2,
        }),
        cartItem({
          id: 'sku-2',
          name: 'Rattan Pendant',
          supplier_display_name: 'Pengrajin B',
          price_minor: 180_000,
          currency: 'IDR',
          quantity: 1,
        }),
      ],
      buyer: {
        name: CONTACT.name,
        email: CONTACT.email,
        phone_e164: CONTACT.phone_e164,
      },
    });

    const opened = createConversation({
      guest_contact: CONTACT,
      product: PRODUCT_CART,
      first_message_body: first,
      routing: HQ_ROUTING,
    });

    expect(opened.conversation.messages).toHaveLength(1);
    expect(opened.conversation.messages[0]!.author_kind).toBe('buyer');
    expect(opened.conversation.messages[0]!.body).toContain('Teak Lamp');
    expect(opened.conversation.status).toBe('OPEN');

    // HQ replies.
    const replied = appendMessage({
      conversation_id: opened.id,
      author_kind: 'hq',
      author_name: 'HQ sales',
      body: 'Thanks Jane — we have the teak in stock. Checking pendant lead-time.',
    });
    expect(replied.ok).toBe(true);

    // Buyer polls — sees reply + status flipped to HQ_REPLIED.
    const polled = getConversationForGuest(opened.id, opened.guest_token);
    expect(polled).not.toBeNull();
    expect(polled!.messages).toHaveLength(2);
    expect(polled!.messages[1]!.author_kind).toBe('hq');
    expect(polled!.status).toBe('HQ_REPLIED');
  });

  it('persists a structured cart_snapshot + cart_notes and surfaces them to both guest and HQ projections', () => {
    const snapshot: ReadonlyArray<ImChatCartLineSnapshot> = [
      {
        id: 'sku-1',
        name: 'Teak Lamp',
        supplier_display_name: 'Wisanka',
        price_minor: 5600,
        currency: 'GBP',
        quantity: 2,
        variants: ['Natural', '45 cm'],
        image_url: null,
      },
      {
        id: 'sku-2',
        name: 'Rattan Pendant',
        supplier_display_name: 'Pengrajin B',
        price_minor: 180_000,
        currency: 'IDR',
        quantity: 1,
        variants: [],
        image_url: null,
      },
    ];
    const opened = createConversation({
      guest_contact: CONTACT,
      product: PRODUCT_CART,
      first_message_body: 'first',
      routing: HQ_ROUTING,
      cart_snapshot: snapshot,
      cart_notes: 'Prefer natural finish.',
    });

    // Guest projection carries the structured record.
    const guest = getConversationForGuest(opened.id, opened.guest_token);
    expect(guest).not.toBeNull();
    expect(guest!.cart_snapshot).toHaveLength(2);
    expect(guest!.cart_snapshot![0]!.name).toBe('Teak Lamp');
    expect(guest!.cart_snapshot![0]!.variants).toEqual(['Natural', '45 cm']);
    expect(guest!.cart_notes).toBe('Prefer natural finish.');

    // HQ projection carries the same record (and does not leak the token).
    const hq = getConversationForHQ(opened.id);
    expect(hq).not.toBeNull();
    expect(hq!.cart_snapshot).toHaveLength(2);
    expect(hq!.cart_snapshot![1]!.currency).toBe('IDR');
    expect(hq!.cart_snapshot![1]!.price_minor).toBe(180_000);
    expect(hq!.cart_notes).toBe('Prefer natural finish.');
    expect((hq as unknown as { guest_token?: string }).guest_token).toBeUndefined();
  });

  it('omits cart_snapshot when the caller did not supply one (product-scope path)', () => {
    const opened = createConversation({
      guest_contact: CONTACT,
      product: PRODUCT_CART,
      first_message_body: 'first',
      routing: HQ_ROUTING,
    });
    const hq = getConversationForHQ(opened.id);
    expect(hq).not.toBeNull();
    expect(hq!.cart_snapshot).toBeUndefined();
    expect(hq!.cart_notes).toBeUndefined();
  });

  it('refuses the buyer poll when the guest token is wrong', () => {
    const opened = createConversation({
      guest_contact: CONTACT,
      product: PRODUCT_CART,
      first_message_body: 'any',
      routing: HQ_ROUTING,
    });
    const polled = getConversationForGuest(opened.id, 'wrong-token');
    expect(polled).toBeNull();
  });
});

describe('checkout idempotency store', () => {
  it('returns the same (conversation_id, guest_token) pair on replay', () => {
    const key = 'test-key-aaaaaaaa';
    expect(lookupCheckoutIdempotency(key)).toBeNull();
    const first = recordCheckoutIdempotency(key, 'conv_abc', 'tok_xyz');
    const replay = lookupCheckoutIdempotency(key);
    expect(replay).not.toBeNull();
    expect(replay!.conversation_id).toBe('conv_abc');
    expect(replay!.guest_token).toBe('tok_xyz');
    expect(replay!.created_at_ms).toBe(first.created_at_ms);
  });

  it('refuses to overwrite an unexpired entry', () => {
    const key = 'test-key-stable';
    const a = recordCheckoutIdempotency(key, 'conv_1', 'tok_1');
    const b = recordCheckoutIdempotency(key, 'conv_2', 'tok_2');
    expect(b.conversation_id).toBe(a.conversation_id);
    expect(b.guest_token).toBe(a.guest_token);
  });
});

describe('checkout session cookie', () => {
  it('round-trips a (conversation_id, guest_token) pair through the header', () => {
    const encoded = encodeCheckoutSessionCookieValue({
      conversation_id: 'conv_abc',
      guest_token: 'tok_xyz',
    });
    const header = `${CHECKOUT_SESSION_COOKIE_NAME}=${encoded}; other=foo`;
    const parsed = parseCheckoutSessionCookieFromHeader(header);
    expect(parsed).not.toBeNull();
    expect(parsed!.conversation_id).toBe('conv_abc');
    expect(parsed!.guest_token).toBe('tok_xyz');
  });

  it('returns null when the cookie is absent or malformed', () => {
    expect(parseCheckoutSessionCookieFromHeader(null)).toBeNull();
    expect(parseCheckoutSessionCookieFromHeader('')).toBeNull();
    expect(parseCheckoutSessionCookieFromHeader('other=foo')).toBeNull();
    expect(
      parseCheckoutSessionCookieFromHeader(`${CHECKOUT_SESSION_COOKIE_NAME}=no-dot-here`),
    ).toBeNull();
  });

  it('builds a Set-Cookie header with HttpOnly, SameSite=Lax and Path=/', () => {
    const header = buildCheckoutSessionSetCookie({
      conversation_id: 'conv_abc',
      guest_token: 'tok_xyz',
    });
    expect(header).toContain(`${CHECKOUT_SESSION_COOKIE_NAME}=conv_abc.tok_xyz`);
    expect(header).toContain('HttpOnly');
    expect(header).toContain('SameSite=Lax');
    expect(header).toContain('Path=/');
    expect(header).toContain('Max-Age=');
  });
});
