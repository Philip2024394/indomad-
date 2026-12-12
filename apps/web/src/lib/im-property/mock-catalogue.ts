// src/lib/im-property/mock-catalogue.ts
//
// Hand-authored demonstration property directory. Every record is
// visibly MOCK — the detail page + card render a MOCK indicator.
// Ownership evidence never starts at `independently_verified` for a
// MOCK listing; that state requires an actual document review record.

import type { ImMockProperty } from './types';

export const IM_MOCK_PROPERTIES: ReadonlyArray<ImMockProperty> = [
  {
    id: 'mock-property-bali-villa-plot',
    db_id: '22222222-2222-2222-2222-000000000001',
    name: 'Bali ridge-top villa plot',
    short_description:
      'Demonstration listing — hillside plot with ocean glimpse, zoned for private villa use.',
    long_description:
      'Demonstration profile for layout + journey testing. In a genuine listing this would describe the land, access, services, zoning and ownership route in full. The content shown here is MOCK — it is not a live property listing. Do not treat any factual claim on this page as verified.',
    property_type: 'land',
    location: {
      city: 'Ubud',
      region: 'Bali',
      country: 'Indonesia',
      locality_note:
        '20 minutes north of Ubud centre. Ridge-top position with partial ocean glimpse to the south.',
    },
    supplier: {
      id: 'sup-im-admin',
      slug: 'indoniseamade-admin',
      display_name: 'Verified supplier',
      role: 'agent',
      verified: true,
    },
    image_urls: ['/property/mock-bali-villa-plot-cover.svg'],
    land_area_m2: {
      basis: 'seller_declared',
      value: 2200,
      note: 'Seller-declared land area for MOCK demonstration.',
    },
    building_area_m2: {
      basis: 'not_declared',
      value: null,
      note: 'Vacant land — no building.',
    },
    asking_price: {
      basis: 'indicative_reference',
      minor: 2_900_000_000,
      currency: 'IDR',
      note:
        'Indicative asking price for demonstration. Final figure subject to seller confirmation and a legal review of title + zoning.',
    },
    permitted_use: {
      basis: 'seller_declared',
      value: 'Residential villa (zoning class claimed by seller)',
      note:
        'Seller-declared. Permitted-use confirmation requires a zoning check on the title certificate — not shown on MOCK listings.',
    },
    ownership_evidence: 'declared_unverified',
    features: [
      'Ridge-top position',
      'Partial ocean glimpse',
      'Mains electricity at plot boundary',
      'Access via sealed road',
    ],
    tags: ['bali', 'ubud', 'land', 'villa', 'plot'],
    is_mock: true,
  },
  {
    id: 'mock-property-jakarta-commercial-unit',
    db_id: '22222222-2222-2222-2222-000000000002',
    name: 'Jakarta Selatan commercial unit',
    short_description:
      'Demonstration listing — ground-floor commercial unit in a mixed-use building in South Jakarta.',
    long_description:
      'Demonstration profile for layout + journey testing. In a genuine listing this would describe the building, the unit layout, services, zoning and permitted use. The content shown here is MOCK — it is not a live property listing. Do not treat any factual claim on this page as verified.',
    property_type: 'commercial',
    location: {
      city: 'Jakarta',
      region: 'DKI Jakarta',
      country: 'Indonesia',
      locality_note:
        'Kebayoran Baru, South Jakarta. Ground-floor retail-ready shell in a mixed-use building.',
    },
    supplier: {
      id: 'sup-im-admin',
      slug: 'indoniseamade-admin',
      display_name: 'Verified supplier',
      role: 'agent',
      verified: true,
    },
    image_urls: ['/property/mock-jakarta-commercial-cover.svg'],
    land_area_m2: {
      basis: 'not_declared',
      value: null,
      note: 'Unit within a mixed-use building — land area not applicable.',
    },
    building_area_m2: {
      basis: 'seller_declared',
      value: 140,
      note: 'Seller-declared unit area for MOCK demonstration.',
    },
    asking_price: {
      basis: 'indicative_reference',
      minor: 6_500_000_000,
      currency: 'IDR',
      note:
        'Indicative asking price for demonstration. Final figure subject to seller confirmation.',
    },
    permitted_use: {
      basis: 'seller_declared',
      value: 'Retail, food & beverage, office — subject to building management',
      note:
        'Seller-declared. Building-management consent letter required on a real listing.',
    },
    ownership_evidence: 'declared_unverified',
    features: [
      'Ground-floor exposure',
      'Shell + core, ready for fit-out',
      'Three-phase electrical supply',
      'Shared on-site parking',
    ],
    tags: ['jakarta', 'commercial', 'retail', 'office'],
    is_mock: true,
  },
  {
    id: 'mock-property-yogyakarta-warehouse',
    db_id: '22222222-2222-2222-2222-000000000003',
    name: 'Yogyakarta logistics warehouse',
    short_description:
      'Demonstration listing — detached warehouse with office frontage, Yogyakarta industrial belt.',
    long_description:
      'Demonstration profile for layout + journey testing. In a genuine listing this would describe the warehouse, its services, loading access, zoning and clear height. The content shown here is MOCK — it is not a live property listing. Do not treat any factual claim on this page as verified.',
    property_type: 'warehouse',
    location: {
      city: 'Yogyakarta',
      region: 'DI Yogyakarta',
      country: 'Indonesia',
      locality_note:
        'Sleman industrial corridor, 25 minutes to the airport.',
    },
    supplier: {
      id: 'sup-im-admin',
      slug: 'indoniseamade-admin',
      display_name: 'Verified supplier',
      role: 'agent',
      verified: true,
    },
    image_urls: ['/property/mock-yogyakarta-warehouse-cover.svg'],
    land_area_m2: {
      basis: 'seller_declared',
      value: 3200,
      note: 'Seller-declared land area for MOCK demonstration.',
    },
    building_area_m2: {
      basis: 'seller_declared',
      value: 2100,
      note: 'Seller-declared warehouse + office footprint.',
    },
    asking_price: {
      basis: 'prototype_mock',
      minor: null,
      currency: 'IDR',
      note:
        'Asking price has not been declared on this MOCK listing. On a real listing a price with its basis would be mandatory before publishing.',
    },
    permitted_use: {
      basis: 'seller_declared',
      value: 'Light industrial, warehousing, logistics',
      note: 'Seller-declared.',
    },
    ownership_evidence: 'authority_to_market_submitted',
    features: [
      '8m clear internal height (claimed)',
      'Two loading docks',
      'Office annexe at frontage',
      'Direct access to arterial road',
    ],
    tags: ['yogyakarta', 'warehouse', 'industrial', 'logistics'],
    is_mock: true,
  },
];

const PROPERTY_UUID_RE =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const seenPropertyDbIds = new Set<string>();
for (const p of IM_MOCK_PROPERTIES) {
  if (!p.is_mock) {
    throw new Error(
      `[im-property] Seeded property ${p.id} must carry is_mock: true.`,
    );
  }
  if (p.ownership_evidence === 'independently_verified') {
    throw new Error(
      `[im-property] Seeded property ${p.id} cannot start at ownership_evidence: independently_verified without a document-review record.`,
    );
  }
  if (!PROPERTY_UUID_RE.test(p.db_id)) {
    throw new Error(
      `[im-property] Seeded property ${p.id} has an invalid db_id (${p.db_id}). Expected a UUID matching migration 008.`,
    );
  }
  if (seenPropertyDbIds.has(p.db_id)) {
    throw new Error(
      `[im-property] Duplicate db_id (${p.db_id}) across seeded properties.`,
    );
  }
  seenPropertyDbIds.add(p.db_id);
}
