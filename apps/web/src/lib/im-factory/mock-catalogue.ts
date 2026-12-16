// src/lib/im-factory/mock-catalogue.ts
//
// Hand-authored demonstration factory directory. Every record is
// visibly MOCK — the detail page + card render a MOCK indicator
// and every factual field carries its own basis flag per the sealed
// four-state listing-honesty framework.
//
// Admin-seeded entries attach to a verified supplier identity, but
// the listing itself is still MOCK (clarification 2026-12-13:
// supplier verification ≠ listing authenticity).

import type { ImMockFactory } from './types';

export const IM_MOCK_FACTORIES: ReadonlyArray<ImMockFactory> = [
  {
    id: 'mock-factory-bandung-leather',
    db_id: '11111111-1111-1111-1111-000000000001',
    name: 'Bandung leather goods workshop',
    public_display_name: 'Supplier No. 012',
    public_short_description:
      'Independent Indonesian workshop producing handcrafted goods for export.',
    short_description:
      'Demonstration listing — small-batch leather goods workshop in Bandung, West Java.',
    long_description:
      'Demonstration profile for layout + journey testing. In a genuine listing this would describe the workshop, its machinery, materials and production rhythm. The content shown here is MOCK — it is not a live factory profile. Do not treat any factual claim on this page as verified.',
    supplier: {
      id: 'sup-im-admin',
      slug: 'indoniseamade-admin',
      display_name: 'Verified supplier',
      city: 'Bandung',
      region: 'West Java',
      country: 'Indonesia',
      verified: true,
    },
    image_urls: ['/factories/mock-leather-workshop-cover.svg'],
    manufacturing_categories: ['Leather goods', 'Bags', 'Small accessories'],
    products_manufactured: [
      'Handmade leather wallets',
      'Belts and straps',
      'Cardholders and passport sleeves',
    ],
    capabilities: [
      'Full-grain and top-grain leather cutting',
      'Hand-stitched and machine-sewn construction',
      'Edge painting, burnishing and skiving in house',
    ],
    capacity: {
      basis: 'seller_declared',
      value: '~1,200 units per month',
      note:
        'Seller-declared capacity for demonstration. Final capacity depends on specification and leather availability.',
    },
    workforce: {
      basis: 'seller_declared',
      value: '12 artisans',
      note: 'Seller-declared. Independently verified workforce data is not shown on MOCK listings.',
    },
    certifications: {
      basis: 'seller_declared',
      items: ['Small-business tax registration (NPWP)'],
      note:
        'Seller-declared certifications for MOCK demonstration. Certification evidence has not been verified.',
    },
    classification: {
      declared: 'manufacturer',
      status: 'declared_unverified',
      note:
        '"Manufacturer" is seller-declared. A verified manufacturer classification requires separate evidence review (§9.C). This listing has not been through that review.',
    },
    moq: { basis: 'seller_declared', value: '50 units per style' },
    lead_time_note:
      '3–4 weeks on bespoke orders, typical. Seller-declared for demonstration.',
    tags: ['leather', 'bandung', 'bags', 'wallets', 'accessories'],
    is_mock: true,
  },
  {
    id: 'mock-factory-jepara-furniture',
    db_id: '11111111-1111-1111-1111-000000000002',
    name: 'Jepara hardwood furniture workshop',
    public_display_name: 'Supplier No. 013',
    public_short_description:
      'Independent Indonesian workshop producing handcrafted goods for export.',
    short_description:
      'Demonstration listing — teak and mahogany furniture workshop in Jepara, Central Java.',
    long_description:
      'Demonstration profile for layout + journey testing. In a genuine listing this would describe the mill, kiln drying setup, joinery methods and finishing capacity. The content shown here is MOCK — it is not a live factory profile. Do not treat any factual claim on this page as verified.',
    supplier: {
      id: 'sup-im-admin',
      slug: 'indoniseamade-admin',
      display_name: 'Verified supplier',
      city: 'Jepara',
      region: 'Central Java',
      country: 'Indonesia',
      verified: true,
    },
    image_urls: ['/factories/mock-furniture-workshop-cover.svg'],
    manufacturing_categories: ['Solid wood furniture', 'Case goods', 'Joinery'],
    products_manufactured: [
      'Dining tables and chairs',
      'Bedroom sets',
      'Custom cabinetry',
    ],
    capabilities: [
      'Legally sourced teak and mahogany',
      'Kiln drying and moisture testing',
      'Hand joinery with CNC-assisted repeatability',
      'Water-based and oil finishes',
    ],
    capacity: {
      basis: 'seller_declared',
      value: '~40 cubic metres per month',
      note:
        'Seller-declared throughput for demonstration. Actual throughput depends on species, drying time and container-loading efficiency.',
    },
    workforce: {
      basis: 'seller_declared',
      value: '34 workers',
      note: 'Seller-declared.',
    },
    certifications: {
      basis: 'seller_declared',
      items: ['SVLK legal timber registration (claimed)'],
      note:
        'Seller-declared. SVLK evidence has not been independently verified on this MOCK listing.',
    },
    classification: {
      declared: 'factory',
      status: 'declared_unverified',
      note:
        '"Factory" is seller-declared. A verified classification requires separate evidence review.',
    },
    moq: { basis: 'seller_declared', value: '1 container (20ft) mixed load' },
    lead_time_note:
      '8–12 weeks on bespoke orders, typical. Seller-declared for demonstration.',
    tags: ['furniture', 'jepara', 'teak', 'mahogany', 'joinery'],
    is_mock: true,
  },
  {
    id: 'mock-factory-surabaya-metal',
    db_id: '11111111-1111-1111-1111-000000000003',
    name: 'Surabaya metal fabrication plant',
    public_display_name: 'Supplier No. 014',
    public_short_description:
      'Independent Indonesian workshop producing handcrafted goods for export.',
    short_description:
      'Demonstration listing — sheet metal fabrication and powder coating in Surabaya, East Java.',
    long_description:
      'Demonstration profile for layout + journey testing. In a genuine listing this would describe the plant, its tooling, capacity and quality controls. The content shown here is MOCK — it is not a live factory profile. Do not treat any factual claim on this page as verified.',
    supplier: {
      id: 'sup-im-admin',
      slug: 'indoniseamade-admin',
      display_name: 'Verified supplier',
      city: 'Surabaya',
      region: 'East Java',
      country: 'Indonesia',
      verified: true,
    },
    image_urls: ['/factories/mock-metal-workshop-cover.svg'],
    manufacturing_categories: ['Sheet metal', 'Welded assemblies', 'Powder coating'],
    products_manufactured: [
      'Equipment enclosures',
      'Shelving and racking',
      'Custom brackets and frames',
    ],
    capabilities: [
      'CNC turret punching and laser cutting',
      'MIG + TIG welding',
      'In-house powder coating line',
      'Basic PPAP-style documentation on request',
    ],
    capacity: {
      basis: 'not_declared',
      value: null,
      note:
        'Capacity has not been declared on this MOCK listing. On a real listing a capacity statement with its basis would be mandatory before publishing.',
    },
    workforce: {
      basis: 'seller_declared',
      value: '58 workers',
      note: 'Seller-declared.',
    },
    certifications: {
      basis: 'seller_declared',
      items: ['ISO 9001 (claimed)'],
      note:
        'Seller-declared. ISO evidence has not been independently verified on this MOCK listing.',
    },
    classification: {
      declared: 'contract_manufacturer',
      status: 'declared_unverified',
      note:
        '"Contract manufacturer" is seller-declared. A verified classification requires separate evidence review.',
    },
    moq: { basis: 'not_declared', value: null },
    lead_time_note:
      'Project-dependent. A bespoke tool and process-engineering stage typically precedes production.',
    tags: ['metal', 'fabrication', 'surabaya', 'coating', 'enclosures'],
    is_mock: true,
  },
];

// Module-load integrity: every seeded factory must be visibly MOCK,
// classification cannot start at `classification_verified` without an
// evidence review record, and every db_id must be a unique UUID that
// matches a seeded row in migration 008.
const UUID_RE =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const seenFactoryDbIds = new Set<string>();
for (const f of IM_MOCK_FACTORIES) {
  if (!f.is_mock) {
    throw new Error(
      `[im-factory] Seeded factory ${f.id} must carry is_mock: true. Fix the record or wire a non-mock publication path.`,
    );
  }
  if (f.classification.status === 'classification_verified') {
    throw new Error(
      `[im-factory] Seeded factory ${f.id} cannot start at classification_verified without an evidence review record.`,
    );
  }
  if (!UUID_RE.test(f.db_id)) {
    throw new Error(
      `[im-factory] Seeded factory ${f.id} has an invalid db_id (${f.db_id}). Expected a UUID matching migration 008.`,
    );
  }
  if (seenFactoryDbIds.has(f.db_id)) {
    throw new Error(
      `[im-factory] Duplicate db_id (${f.db_id}) across seeded factories.`,
    );
  }
  seenFactoryDbIds.add(f.db_id);
}
