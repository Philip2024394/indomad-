// __tests__/im-listing-routing-attributes.test.ts
//
// Owner authorisation 2026-12-15 — LOCAL DIRECT TRADE / INTERNATIONAL
// MANAGED TRADE.
//
// Pure-function coverage for the product→factory routing-attribute
// assembly layer. Exercises the inheritance rules without touching the
// override store or the filesystem.

import { describe, expect, it } from 'vitest';

import { resolveListingRoutingAttributes } from '@/lib/im-chat/listing-routing-attributes';
import type { ImProductOverride } from '@/lib/im-cart/hq-overrides';
import type { FactoryRoutingProjection } from '@/lib/im-factory/hq-overrides';

// A seeded factory projection matching how a real HQ-approved factory
// would look at read time.
const FACTORY_APPROVED: FactoryRoutingProjection = {
  factory_id: 'mock-factory-jepara-furniture',
  seller_country_iso: 'ID',
  whatsapp_number_e164: '+628111111111',
  whatsapp_approved_at_iso: '2026-12-15T10:00:00.000Z',
  whatsapp_enabled: true,
};

const FACTORY_UNAPPROVED: FactoryRoutingProjection = {
  factory_id: 'mock-factory-jepara-furniture',
  seller_country_iso: 'ID',
  whatsapp_number_e164: null,
  whatsapp_approved_at_iso: null,
  whatsapp_enabled: false,
};

const noFactory = (): null => null;
const factoryIs = (proj: FactoryRoutingProjection) => (): FactoryRoutingProjection => proj;

describe('default admin_listed', () => {
  it('no override → listing_kind=admin_listed, country=ID, wa_enabled=true, number=null', () => {
    const r = resolveListingRoutingAttributes({
      product_override: undefined,
      factory_projection_for: noFactory,
    });
    expect(r.listing_kind).toBe('admin_listed');
    expect(r.seller_country_iso).toBe('ID');
    expect(r.whatsapp_enabled).toBe(true);
    expect(r.whatsapp_number_e164).toBeNull();
    expect(r.whatsapp_approved_at_iso).toBeNull();
  });
});

describe('independent_seller', () => {
  it('country defaults to null and wa_enabled defaults to false', () => {
    const o: ImProductOverride = { listing_kind: 'independent_seller' };
    const r = resolveListingRoutingAttributes({
      product_override: o,
      factory_projection_for: noFactory,
    });
    expect(r.listing_kind).toBe('independent_seller');
    expect(r.seller_country_iso).toBeNull();
    expect(r.whatsapp_enabled).toBe(false);
  });

  it('HQ-set product values pass through unchanged', () => {
    const o: ImProductOverride = {
      listing_kind: 'independent_seller',
      seller_country_iso: 'ID',
      whatsapp_number_e164: '+628999999999',
      whatsapp_approved_at_iso: '2026-12-15T11:00:00.000Z',
      whatsapp_enabled: true,
    };
    const r = resolveListingRoutingAttributes({
      product_override: o,
      factory_projection_for: noFactory,
    });
    expect(r.seller_country_iso).toBe('ID');
    expect(r.whatsapp_number_e164).toBe('+628999999999');
    expect(r.whatsapp_approved_at_iso).toBe('2026-12-15T11:00:00.000Z');
    expect(r.whatsapp_enabled).toBe(true);
  });
});

describe('factory listing — inheritance from factory projection', () => {
  it('product bound to approved factory, no product-level WA fields → inherits all', () => {
    const o: ImProductOverride = {
      listing_kind: 'factory',
      associated_factory_id: 'mock-factory-jepara-furniture',
    };
    const r = resolveListingRoutingAttributes({
      product_override: o,
      factory_projection_for: factoryIs(FACTORY_APPROVED),
    });
    expect(r.listing_kind).toBe('factory');
    expect(r.seller_country_iso).toBe('ID');
    expect(r.whatsapp_number_e164).toBe('+628111111111');
    expect(r.whatsapp_approved_at_iso).toBe('2026-12-15T10:00:00.000Z');
    expect(r.whatsapp_enabled).toBe(true);
  });

  it('product bound to UNapproved factory → inherits null + enabled=false (routing resolver will HQ-route)', () => {
    const o: ImProductOverride = {
      listing_kind: 'factory',
      associated_factory_id: 'mock-factory-jepara-furniture',
    };
    const r = resolveListingRoutingAttributes({
      product_override: o,
      factory_projection_for: factoryIs(FACTORY_UNAPPROVED),
    });
    expect(r.whatsapp_number_e164).toBeNull();
    expect(r.whatsapp_approved_at_iso).toBeNull();
    expect(r.whatsapp_enabled).toBe(false);
  });

  it('product-level WhatsApp number wins over factory projection (explicit HQ decision)', () => {
    const o: ImProductOverride = {
      listing_kind: 'factory',
      associated_factory_id: 'mock-factory-jepara-furniture',
      whatsapp_number_e164: '+628777777777',
      whatsapp_approved_at_iso: '2026-12-16T09:00:00.000Z',
      whatsapp_enabled: true,
    };
    const r = resolveListingRoutingAttributes({
      product_override: o,
      factory_projection_for: factoryIs(FACTORY_APPROVED),
    });
    expect(r.whatsapp_number_e164).toBe('+628777777777');
    expect(r.whatsapp_approved_at_iso).toBe('2026-12-16T09:00:00.000Z');
    expect(r.whatsapp_enabled).toBe(true);
  });

  it('product override whatsapp_enabled=false overrides factory enabled=true (kill switch wins)', () => {
    const o: ImProductOverride = {
      listing_kind: 'factory',
      associated_factory_id: 'mock-factory-jepara-furniture',
      whatsapp_enabled: false,
    };
    const r = resolveListingRoutingAttributes({
      product_override: o,
      factory_projection_for: factoryIs(FACTORY_APPROVED),
    });
    expect(r.whatsapp_enabled).toBe(false);
    // Other fields still inherited.
    expect(r.whatsapp_number_e164).toBe('+628111111111');
  });

  it('factory id unknown → no inheritance, product fields pass through', () => {
    const o: ImProductOverride = {
      listing_kind: 'factory',
      associated_factory_id: 'unknown-factory',
    };
    const r = resolveListingRoutingAttributes({
      product_override: o,
      factory_projection_for: noFactory,
    });
    expect(r.whatsapp_number_e164).toBeNull();
    expect(r.whatsapp_approved_at_iso).toBeNull();
    expect(r.whatsapp_enabled).toBe(false);
    expect(r.seller_country_iso).toBeNull();
  });

  it('factory listing WITHOUT associated_factory_id does not consult the factory lookup', () => {
    let called = false;
    const spy = (): FactoryRoutingProjection | null => {
      called = true;
      return null;
    };
    const o: ImProductOverride = { listing_kind: 'factory' };
    resolveListingRoutingAttributes({
      product_override: o,
      factory_projection_for: spy,
    });
    expect(called).toBe(false);
  });
});
