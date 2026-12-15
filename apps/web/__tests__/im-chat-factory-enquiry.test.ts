// __tests__/im-chat-factory-enquiry.test.ts
//
// Owner authorisation 2026-12-15 — FACTORY DIRECTORY COMPLETION CYCLE §3.
// Proves the factory_id reference survives the whole guest-enquiry
// journey: Zod validation at the route boundary → server-store
// persistence → HQ projection. Two shapes must round-trip:
//   (a) factory-scope enquiry: product_id === factory_id
//   (b) gallery-product enquiry: product_id !== factory_id
//
// These tests also lock in the backwards-compat invariant that enquiries
// opened from a plain product page (no factory context) keep validating
// with factory_id absent — pre-cycle records read `factory_id ===
// undefined` and must not throw.

import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

import {
  createQuestionBodySchema,
  productContextSchema,
} from '@/lib/im-chat/validation';
import {
  __resetChatStoreForTests,
  __setChatStorePathForTests,
  createConversation,
  getConversationForGuest,
  getConversationForHQ,
} from '@/lib/im-chat/server-store';
import type {
  ImChatGuestContact,
  ImChatProductContext,
  ImChatRouting,
} from '@/lib/im-chat/types';

const CONTACT: ImChatGuestContact = {
  name: 'Ada Lovelace',
  email: 'ada@example.com',
  phone_country_iso: 'GB',
  phone_country_prefix: '+44',
  phone_national: '7700900000',
  phone_e164: '+447700900000',
  consent_privacy: true,
  consent_at_iso: '2026-12-15T10:00:00.000Z',
};

const HQ_ROUTING: ImChatRouting = {
  kind: 'INTERNATIONAL_HQ',
  reason: 'buyer_not_indonesian',
};

let tmpPath: string;

beforeEach(() => {
  tmpPath = path.join(
    os.tmpdir(),
    `im-chat-factory-test-${process.pid}-${Date.now()}-${Math.random()
      .toString(36)
      .slice(2)}.json`,
  );
  __setChatStorePathForTests(tmpPath);
  __resetChatStoreForTests();
});

afterEach(() => {
  try {
    if (fs.existsSync(tmpPath)) fs.unlinkSync(tmpPath);
  } catch {
    // tmp cleanup is best-effort
  }
  __setChatStorePathForTests(null);
  __resetChatStoreForTests();
});

describe('productContextSchema · factory_id', () => {
  const base = {
    product_id: 'prod-a',
    product_name: 'Teak sideboard',
    product_image_url: null,
    product_page_path: '/find-products/prod-a',
    supplier_display_name: 'Pengrajin A',
    variants: [],
  };

  it('accepts a factory-scope context where product_id === factory_id', () => {
    const parsed = productContextSchema.parse({
      ...base,
      product_id: 'posteak-furniture',
      product_name: 'Posteak Furniture CV',
      product_page_path: '/factories/posteak-furniture',
      factory_id: 'posteak-furniture',
    });
    expect(parsed.factory_id).toBe('posteak-furniture');
    expect(parsed.product_id).toBe(parsed.factory_id);
  });

  it('accepts a gallery-product context where factory_id !== product_id', () => {
    const parsed = productContextSchema.parse({
      ...base,
      factory_id: 'posteak-furniture',
    });
    expect(parsed.factory_id).toBe('posteak-furniture');
    expect(parsed.product_id).toBe('prod-a');
    expect(parsed.factory_id).not.toBe(parsed.product_id);
  });

  it('accepts null factory_id (direct product-page enquiry)', () => {
    const parsed = productContextSchema.parse({ ...base, factory_id: null });
    expect(parsed.factory_id).toBeNull();
  });

  it('accepts omitted factory_id (backwards compat — pre-cycle records)', () => {
    const parsed = productContextSchema.parse(base);
    // Missing optional field decodes to undefined, which the server-store
    // normalises to null on persist.
    expect(parsed.factory_id).toBeUndefined();
  });

  it('rejects an oversize factory_id (>128 chars)', () => {
    expect(() =>
      productContextSchema.parse({ ...base, factory_id: 'x'.repeat(129) }),
    ).toThrow();
  });
});

describe('createQuestionBodySchema · factory_id end-to-end', () => {
  it('threads factory_id into the parsed body', () => {
    const parsed = createQuestionBodySchema.parse({
      guest_contact: {
        name: 'Ada Lovelace',
        email: 'ada@example.com',
        phone_country_iso: 'gb',
        phone_country_prefix: '+44',
        phone_national: '7700900000',
        consent_privacy: true,
      },
      product: {
        product_id: 'prod-a',
        product_name: 'Teak sideboard',
        product_image_url: null,
        product_page_path: '/find-products/prod-a',
        supplier_display_name: 'Pengrajin A',
        variants: [],
        factory_id: 'posteak-furniture',
      },
      message: 'Hello, is this handmade?',
    });
    expect(parsed.product.factory_id).toBe('posteak-furniture');
  });
});

describe('server-store · factory_id round-trip', () => {
  function run(product: ImChatProductContext) {
    const { conversation, guest_token } = createConversation({
      guest_contact: CONTACT,
      product,
      routing: HQ_ROUTING,
      first_message_body: 'Hello.',
    });
    return { conversation, guest_token };
  }

  it('preserves factory_id when product_id === factory_id (factory-scope)', () => {
    const product: ImChatProductContext = {
      product_id: 'posteak-furniture',
      product_name: 'Posteak Furniture CV',
      product_image_url: null,
      product_page_path: '/factories/posteak-furniture',
      supplier_display_name: 'Posteak Furniture CV',
      variants: [],
      factory_id: 'posteak-furniture',
    };
    const { conversation, guest_token } = run(product);

    const hq = getConversationForHQ(conversation.id);
    expect(hq?.product.factory_id).toBe('posteak-furniture');
    expect(hq?.product.product_id).toBe(hq?.product.factory_id);

    const guestView = getConversationForGuest(conversation.id, guest_token);
    expect(guestView?.product.factory_id).toBe('posteak-furniture');
  });

  it('preserves factory_id + product_id when they differ (gallery-product)', () => {
    const product: ImChatProductContext = {
      product_id: 'teak-side-table-01',
      product_name: 'Teak side table',
      product_image_url: null,
      product_page_path: '/find-products/teak-side-table-01',
      supplier_display_name: 'Posteak Furniture CV',
      variants: [],
      factory_id: 'posteak-furniture',
    };
    const { conversation } = run(product);

    const hq = getConversationForHQ(conversation.id);
    expect(hq?.product.factory_id).toBe('posteak-furniture');
    expect(hq?.product.product_id).toBe('teak-side-table-01');
    expect(hq?.product.factory_id).not.toBe(hq?.product.product_id);
  });

  it('keeps direct product enquiries working with factory_id absent', () => {
    const product: ImChatProductContext = {
      product_id: 'plain-product',
      product_name: 'Plain product',
      product_image_url: null,
      product_page_path: '/find-products/plain-product',
      supplier_display_name: 'Some supplier',
      variants: [],
      // factory_id intentionally omitted — simulates a pre-cycle record
      // or an enquiry opened on a product page with no factory context.
    };
    const { conversation } = run(product);

    const hq = getConversationForHQ(conversation.id);
    // Store may either persist undefined or normalise to null; both are
    // acceptable — the invariant is "no factory reference leaks in".
    expect(hq?.product.factory_id ?? null).toBeNull();
  });
});
