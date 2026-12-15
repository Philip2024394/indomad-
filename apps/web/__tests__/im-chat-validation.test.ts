// __tests__/im-chat-validation.test.ts
//
// Zod schema coverage for the guest chat request shapes.

import { describe, expect, it } from 'vitest';

import {
  appendMessageBodySchema,
  composeE164,
  createQuestionBodySchema,
  guestContactSchema,
  hqReplyBodySchema,
  productContextSchema,
} from '@/lib/im-chat/validation';

describe('guestContactSchema', () => {
  it('accepts a well-formed contact', () => {
    const parsed = guestContactSchema.parse({
      name: 'Ada Lovelace',
      email: 'ADA@example.COM',
      phone_country_iso: 'gb',
      phone_country_prefix: '+44',
      phone_national: '7700 900 000',
      consent_privacy: true,
    });
    expect(parsed.email).toBe('ada@example.com');
    expect(parsed.phone_country_iso).toBe('GB');
    expect(parsed.phone_national).toBe('7700900000');
  });

  it('rejects when consent_privacy is false', () => {
    expect(() =>
      guestContactSchema.parse({
        name: 'Ada',
        email: 'a@b.co',
        phone_country_iso: 'GB',
        phone_country_prefix: '+44',
        phone_national: '7700900000',
        consent_privacy: false,
      }),
    ).toThrow();
  });

  it('rejects malformed phone', () => {
    expect(() =>
      guestContactSchema.parse({
        name: 'Ada',
        email: 'a@b.co',
        phone_country_iso: 'GB',
        phone_country_prefix: '+44',
        phone_national: '123', // too short — 3 digits
        consent_privacy: true,
      }),
    ).toThrow();
  });

  it('rejects an invalid dial prefix', () => {
    expect(() =>
      guestContactSchema.parse({
        name: 'Ada',
        email: 'a@b.co',
        phone_country_iso: 'GB',
        phone_country_prefix: '44', // missing "+"
        phone_national: '7700900000',
        consent_privacy: true,
      }),
    ).toThrow();
  });
});

describe('productContextSchema', () => {
  it('requires a site-relative product path', () => {
    expect(() =>
      productContextSchema.parse({
        product_id: 'p1',
        product_name: 'Teak',
        product_image_url: null,
        product_page_path: 'https://example.com/find-products/p1',
        supplier_display_name: 'S',
        variants: [],
      }),
    ).toThrow(/site-relative/);
  });

  it('accepts null image_url', () => {
    const parsed = productContextSchema.parse({
      product_id: 'p1',
      product_name: 'Teak',
      product_image_url: null,
      product_page_path: '/find-products/p1',
      supplier_display_name: 'S',
      variants: [],
    });
    expect(parsed.product_image_url).toBeNull();
  });
});

describe('createQuestionBodySchema + appendMessageBodySchema', () => {
  it('rejects empty messages', () => {
    expect(() => appendMessageBodySchema.parse({ message: '   ' })).toThrow();
    expect(() =>
      createQuestionBodySchema.parse({
        guest_contact: {
          name: 'A',
          email: 'a@b.co',
          phone_country_iso: 'GB',
          phone_country_prefix: '+44',
          phone_national: '7700900000',
          consent_privacy: true,
        },
        product: {
          product_id: 'p1',
          product_name: 'Teak',
          product_image_url: null,
          product_page_path: '/find-products/p1',
          supplier_display_name: 'S',
          variants: [],
        },
        message: '',
      }),
    ).toThrow();
  });

  it('strips control characters from messages', () => {
    const parsed = appendMessageBodySchema.parse({
      message: 'Hello\u0000there\u200B\u200C',
    });
    expect(parsed.message).toBe('Hellothere');
  });
});

describe('hqReplyBodySchema', () => {
  it('accepts a reply without an author_name', () => {
    const parsed = hqReplyBodySchema.parse({ message: 'hi there' });
    expect(parsed.message).toBe('hi there');
    expect(parsed.author_name).toBeUndefined();
  });
});

describe('composeE164', () => {
  it('concatenates prefix and national digits only', () => {
    expect(composeE164('+44', '7700 900 000')).toBe('+447700900000');
    // Strips non-digits from both pieces and keeps a leading '+'.
    expect(composeE164('+62', '0812-3456-7890')).toBe('+62081234567890');
    expect(composeE164('+1', '415-555-0000')).toBe('+14155550000');
  });
});
