// __tests__/im-chat-routing.test.ts
//
// Owner authorisation 2026-12-15 — LOCAL DIRECT TRADE / INTERNATIONAL
// MANAGED TRADE. Pure-function coverage for the routing resolver + the
// WhatsApp message builder. No I/O.

import { describe, expect, it } from 'vitest';

import {
  buildWaMeUrl,
  buildWhatsAppMessage,
  resolveRouting,
  type ListingRoutingAttributes,
} from '@/lib/im-chat/routing';

const ADMIN_DEFAULT = '+6281392000050';

const LISTING_ADMIN_ID: ListingRoutingAttributes = {
  listing_kind: 'admin_listed',
  seller_country_iso: 'ID',
  whatsapp_number_e164: null,
  whatsapp_approved_at_iso: null,
  whatsapp_enabled: true,
};

const LISTING_INDEP_APPROVED: ListingRoutingAttributes = {
  listing_kind: 'independent_seller',
  seller_country_iso: 'ID',
  whatsapp_number_e164: '+628123456789',
  whatsapp_approved_at_iso: '2026-12-15T00:00:00.000Z',
  whatsapp_enabled: true,
};

const LISTING_INDEP_PENDING: ListingRoutingAttributes = {
  listing_kind: 'independent_seller',
  seller_country_iso: 'ID',
  whatsapp_number_e164: '+628123456789',
  whatsapp_approved_at_iso: null,
  whatsapp_enabled: true,
};

const LISTING_FACTORY_DISABLED: ListingRoutingAttributes = {
  listing_kind: 'factory',
  seller_country_iso: 'ID',
  whatsapp_number_e164: '+628987654321',
  whatsapp_approved_at_iso: '2026-12-15T00:00:00.000Z',
  whatsapp_enabled: false,
};

const LISTING_FACTORY_UNVERIFIED: ListingRoutingAttributes = {
  listing_kind: 'factory',
  seller_country_iso: null,
  whatsapp_number_e164: null,
  whatsapp_approved_at_iso: null,
  whatsapp_enabled: false,
};

function base(overrides?: Partial<Parameters<typeof resolveRouting>[0]>): Parameters<typeof resolveRouting>[0] {
  return {
    buyer_phone_country_prefix: '+62',
    listing: LISTING_ADMIN_ID,
    enquiry_reference: 'conv_test',
    share_contact_with_seller: false,
    feature_flag_enabled: true,
    admin_default_whatsapp_e164: ADMIN_DEFAULT,
    ...overrides,
  };
}

describe('resolveRouting — the 10 authorised scenarios', () => {
  it('Indonesian buyer + Indonesian admin listing → LOCAL_WA with platform default number', () => {
    const r = resolveRouting(base());
    expect(r.kind).toBe('LOCAL_WA');
    if (r.kind === 'LOCAL_WA') {
      expect(r.whatsapp_destination_e164).toBe(ADMIN_DEFAULT);
      expect(r.listing_kind).toBe('admin_listed');
    }
  });

  it('Indonesian buyer + unverified/foreign seller → HQ (seller_country_unverified)', () => {
    const r = resolveRouting(base({ listing: LISTING_FACTORY_UNVERIFIED }));
    expect(r).toEqual({ kind: 'INTERNATIONAL_HQ', reason: 'seller_country_unverified' });
  });

  it('International buyer + Indonesian listing → HQ (buyer_not_indonesian)', () => {
    const r = resolveRouting(base({ buyer_phone_country_prefix: '+44' }));
    expect(r).toEqual({ kind: 'INTERNATIONAL_HQ', reason: 'buyer_not_indonesian' });
  });

  it('Indonesian buyer + independent seller with pending WhatsApp approval → HQ', () => {
    const r = resolveRouting(base({ listing: LISTING_INDEP_PENDING }));
    expect(r).toEqual({ kind: 'INTERNATIONAL_HQ', reason: 'wa_number_not_hq_approved' });
  });

  it('Indonesian buyer + factory listing with WhatsApp disabled → HQ', () => {
    const r = resolveRouting(base({ listing: LISTING_FACTORY_DISABLED }));
    expect(r).toEqual({ kind: 'INTERNATIONAL_HQ', reason: 'wa_disabled_on_listing' });
  });

  it('feature flag disabled → HQ regardless of listing', () => {
    const r = resolveRouting(base({ feature_flag_enabled: false }));
    expect(r).toEqual({ kind: 'INTERNATIONAL_HQ', reason: 'feature_flag_disabled' });
  });

  it('Indonesian buyer + approved independent seller → LOCAL_WA with the seller number', () => {
    const r = resolveRouting(base({ listing: LISTING_INDEP_APPROVED }));
    expect(r.kind).toBe('LOCAL_WA');
    if (r.kind === 'LOCAL_WA') {
      expect(r.whatsapp_destination_e164).toBe('+628123456789');
      expect(r.listing_kind).toBe('independent_seller');
    }
  });

  it('non-ID explicit seller_country → HQ (seller_not_indonesian)', () => {
    const r = resolveRouting(base({
      listing: { ...LISTING_INDEP_APPROVED, seller_country_iso: 'MY' },
    }));
    expect(r).toEqual({ kind: 'INTERNATIONAL_HQ', reason: 'seller_not_indonesian' });
  });

  it('admin-listed but wa_enabled explicitly false on override → HQ', () => {
    const r = resolveRouting(base({
      listing: { ...LISTING_ADMIN_ID, whatsapp_enabled: false },
    }));
    expect(r).toEqual({ kind: 'INTERNATIONAL_HQ', reason: 'wa_disabled_on_listing' });
  });

  it('independent seller approved but wa_enabled false → HQ', () => {
    const r = resolveRouting(base({
      listing: { ...LISTING_INDEP_APPROVED, whatsapp_enabled: false },
    }));
    expect(r).toEqual({ kind: 'INTERNATIONAL_HQ', reason: 'wa_disabled_on_listing' });
  });
});

describe('resolveRouting — carries buyer consent onto the routing record', () => {
  it('share_contact_with_seller flag propagates to the LOCAL_WA routing', () => {
    const r = resolveRouting(base({ share_contact_with_seller: true }));
    expect(r.kind).toBe('LOCAL_WA');
    if (r.kind === 'LOCAL_WA') expect(r.share_contact_with_seller).toBe(true);
  });
});

describe('buildWhatsAppMessage — privacy-safe default', () => {
  const COMMON = {
    customer_name: 'Ada Lovelace',
    product_name: 'Teak sideboard',
    product_reference: 'prod-abc-123',
    product_page_url: 'https://indoniseamade.test/find-products/prod-abc-123',
    question: 'Is this available in a larger size?',
    enquiry_reference: 'conv_demo',
  } as const;

  it('omits buyer email + phone by default', () => {
    const body = buildWhatsAppMessage({ ...COMMON, include_buyer_contact: false });
    expect(body).toContain('Customer: Ada Lovelace');
    expect(body).toContain('Product: Teak sideboard');
    expect(body).toContain('Reference: prod-abc-123');
    expect(body).toContain('IndoniseaMade enquiry ref: conv_demo');
    expect(body).toContain('Question: Is this available in a larger size?');
    expect(body).toContain('Product link: https://indoniseamade.test/find-products/prod-abc-123');
    expect(body).not.toContain('@');
    expect(body).not.toContain('Contact email');
    expect(body).not.toContain('Contact phone');
  });

  it('includes buyer email + phone ONLY when include_buyer_contact is true', () => {
    const body = buildWhatsAppMessage({
      ...COMMON,
      include_buyer_contact: true,
      buyer_email: 'ada@example.com',
      buyer_phone_e164: '+447700900000',
    });
    expect(body).toContain('Contact email: ada@example.com');
    expect(body).toContain('Contact phone: +447700900000');
  });
});

describe('buildWaMeUrl', () => {
  it('strips the leading + and url-encodes the message', () => {
    const url = buildWaMeUrl('+6281392000050', 'Hello World & Co');
    expect(url.startsWith('https://wa.me/6281392000050?text=')).toBe(true);
    expect(url).toContain(encodeURIComponent('Hello World & Co'));
  });
});
