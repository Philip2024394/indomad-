-- ======================================================================
-- IndoniseaMade — Phase 2 marketplace mock/demo seed
--
-- STATUS: LOCAL FILE ONLY. Not applied to any database until a
-- verified IndoniseaMade Supabase project reference is confirmed by
-- the owner. These migrations are the plan-of-record.
--
-- Mirrors the hand-authored TypeScript catalogues under
-- apps/web/src/lib/im-{factory,property}/mock-catalogue.ts so that,
-- once a real Supabase project is confirmed, the same demonstration
-- listings exist in the database behind RLS instead of only in the
-- shipped bundle.
--
-- Every row inserted here MUST:
--   - carry is_mock = true
--   - carry authenticity = 'MOCK_DEMO'
--   - carry status = 'DEMO'
-- so the four-state listing-honesty framework is enforced at insert
-- time by the check constraints on `listing`.
--
-- This migration is idempotent against listing.id — re-running won't
-- duplicate rows and won't flip a GENUINE listing into a demo.
-- ======================================================================

set search_path to imade, public;

-- ----------------------------------------------------------------------
-- Guard rail: we insert mock listings against a sentinel seller_user
-- that does not correspond to a real human account. Provision the
-- sentinel if it does not exist. This user is NEVER staff, and the
-- registration pipeline refuses to reuse this email.
-- ----------------------------------------------------------------------
insert into user_account (id, email, display_name, is_staff, is_active)
values (
  '00000000-0000-0000-0000-000000000001',
  'mock-seed@indoniseamade.invalid',
  'Verified supplier (demo seed)',
  false,
  true
)
on conflict (id) do nothing;

-- ----------------------------------------------------------------------
-- Factory: Bandung leather goods workshop
-- ----------------------------------------------------------------------
insert into listing (
  id, kind, slug, status, authenticity, is_mock, seller_user_id,
  title, short_description, long_description,
  country_code, city, region, published_at
) values (
  '11111111-1111-1111-1111-000000000001',
  'FACTORY',
  'mock-factory-bandung-leather',
  'DEMO',
  'MOCK_DEMO',
  true,
  '00000000-0000-0000-0000-000000000001',
  'Bandung leather goods workshop',
  'Demonstration listing — small-batch leather goods workshop in Bandung, West Java.',
  'Demonstration profile for layout + journey testing. In a genuine listing this would describe the workshop, its machinery, materials and production rhythm. The content shown here is MOCK — it is not a live factory profile.',
  'ID', 'Bandung', 'West Java', now()
) on conflict (id) do nothing;

insert into factory_listing (
  listing_id, manufacturing_categories, capabilities, products_manufactured,
  capacity_note, workforce_note, moq, lead_time_note,
  certifications, certifications_basis
) values (
  '11111111-1111-1111-1111-000000000001',
  array['Leather goods','Bags','Small accessories'],
  array['Full-grain and top-grain leather cutting','Hand-stitched and machine-sewn construction','Edge painting, burnishing and skiving in house'],
  array['Handmade leather wallets','Belts and straps','Cardholders and passport sleeves'],
  'Seller-declared capacity ~1,200 units/month. Final capacity depends on specification and leather availability.',
  'Seller-declared 12 artisans.',
  50,
  '3–4 weeks on bespoke orders (seller-declared, demonstration).',
  array['Small-business tax registration (NPWP)'],
  'seller_declared'
) on conflict (listing_id) do nothing;

-- ----------------------------------------------------------------------
-- Factory: Jepara hardwood furniture workshop
-- ----------------------------------------------------------------------
insert into listing (
  id, kind, slug, status, authenticity, is_mock, seller_user_id,
  title, short_description, long_description,
  country_code, city, region, published_at
) values (
  '11111111-1111-1111-1111-000000000002',
  'FACTORY',
  'mock-factory-jepara-furniture',
  'DEMO',
  'MOCK_DEMO',
  true,
  '00000000-0000-0000-0000-000000000001',
  'Jepara hardwood furniture workshop',
  'Demonstration listing — teak and mahogany furniture workshop in Jepara, Central Java.',
  'Demonstration profile for layout + journey testing. In a genuine listing this would describe the mill, kiln drying setup, joinery methods and finishing capacity. The content shown here is MOCK — it is not a live factory profile.',
  'ID', 'Jepara', 'Central Java', now()
) on conflict (id) do nothing;

insert into factory_listing (
  listing_id, manufacturing_categories, capabilities, products_manufactured,
  capacity_note, workforce_note, moq, lead_time_note,
  certifications, certifications_basis
) values (
  '11111111-1111-1111-1111-000000000002',
  array['Solid wood furniture','Case goods','Joinery'],
  array['Legally sourced teak and mahogany','Kiln drying and moisture testing','Hand joinery with CNC-assisted repeatability','Water-based and oil finishes'],
  array['Dining tables and chairs','Bedroom sets','Custom cabinetry'],
  'Seller-declared ~40 cubic metres/month. Actual throughput depends on species, drying time and container-loading efficiency.',
  'Seller-declared 34 workers.',
  null,
  '8–12 weeks on bespoke orders (seller-declared, demonstration).',
  array['SVLK legal timber registration (claimed)'],
  'seller_declared'
) on conflict (listing_id) do nothing;

-- ----------------------------------------------------------------------
-- Factory: Surabaya metal fabrication plant
-- ----------------------------------------------------------------------
insert into listing (
  id, kind, slug, status, authenticity, is_mock, seller_user_id,
  title, short_description, long_description,
  country_code, city, region, published_at
) values (
  '11111111-1111-1111-1111-000000000003',
  'FACTORY',
  'mock-factory-surabaya-metal',
  'DEMO',
  'MOCK_DEMO',
  true,
  '00000000-0000-0000-0000-000000000001',
  'Surabaya metal fabrication plant',
  'Demonstration listing — sheet metal fabrication and powder coating in Surabaya, East Java.',
  'Demonstration profile for layout + journey testing. In a genuine listing this would describe the plant, its tooling, capacity and quality controls. The content shown here is MOCK — it is not a live factory profile.',
  'ID', 'Surabaya', 'East Java', now()
) on conflict (id) do nothing;

insert into factory_listing (
  listing_id, manufacturing_categories, capabilities, products_manufactured,
  capacity_note, workforce_note, moq, lead_time_note,
  certifications, certifications_basis
) values (
  '11111111-1111-1111-1111-000000000003',
  array['Sheet metal','Welded assemblies','Powder coating'],
  array['CNC turret punching and laser cutting','MIG + TIG welding','In-house powder coating line','Basic PPAP-style documentation on request'],
  array['Equipment enclosures','Shelving and racking','Custom brackets and frames'],
  'Capacity not declared on this demonstration listing.',
  'Seller-declared 58 workers.',
  null,
  'Project-dependent; bespoke tooling + process-engineering stage typically precedes production.',
  array['ISO 9001 (claimed)'],
  'seller_declared'
) on conflict (listing_id) do nothing;

-- ----------------------------------------------------------------------
-- Property: Bali ridge-top villa plot
-- ----------------------------------------------------------------------
insert into listing (
  id, kind, slug, status, authenticity, is_mock, seller_user_id,
  title, short_description, long_description,
  country_code, city, region, published_at
) values (
  '22222222-2222-2222-2222-000000000001',
  'PROPERTY',
  'mock-property-bali-villa-plot',
  'DEMO',
  'MOCK_DEMO',
  true,
  '00000000-0000-0000-0000-000000000001',
  'Bali ridge-top villa plot',
  'Demonstration listing — hillside plot with ocean glimpse, zoned for private villa use.',
  'Demonstration profile for layout + journey testing. In a genuine listing this would describe the land, access, services, zoning and ownership route in full. The content shown here is MOCK — it is not a live property listing.',
  'ID', 'Ubud', 'Bali', now()
) on conflict (id) do nothing;

insert into property_listing (
  listing_id, property_type, land_area_m2, building_area_m2,
  asking_price_minor, asking_price_currency, asking_price_basis,
  permitted_use, ownership_evidence, locality_note, features
) values (
  '22222222-2222-2222-2222-000000000001',
  'LAND',
  2200,
  null,
  2900000000, 'IDR', 'indicative_reference',
  'Residential villa (zoning class claimed by seller) — seller-declared; confirmation requires zoning check on the title certificate.',
  'declared_unverified',
  '20 minutes north of Ubud centre. Ridge-top position with partial ocean glimpse to the south.',
  array['Ridge-top position','Partial ocean glimpse','Mains electricity at plot boundary','Access via sealed road']
) on conflict (listing_id) do nothing;

-- ----------------------------------------------------------------------
-- Property: Jakarta Selatan commercial unit
-- ----------------------------------------------------------------------
insert into listing (
  id, kind, slug, status, authenticity, is_mock, seller_user_id,
  title, short_description, long_description,
  country_code, city, region, published_at
) values (
  '22222222-2222-2222-2222-000000000002',
  'PROPERTY',
  'mock-property-jakarta-commercial-unit',
  'DEMO',
  'MOCK_DEMO',
  true,
  '00000000-0000-0000-0000-000000000001',
  'Jakarta Selatan commercial unit',
  'Demonstration listing — ground-floor commercial unit in a mixed-use building in South Jakarta.',
  'Demonstration profile for layout + journey testing. In a genuine listing this would describe the building, the unit layout, services, zoning and permitted use. The content shown here is MOCK — it is not a live property listing.',
  'ID', 'Jakarta', 'DKI Jakarta', now()
) on conflict (id) do nothing;

insert into property_listing (
  listing_id, property_type, land_area_m2, building_area_m2,
  asking_price_minor, asking_price_currency, asking_price_basis,
  permitted_use, ownership_evidence, locality_note, features
) values (
  '22222222-2222-2222-2222-000000000002',
  'COMMERCIAL',
  null,
  180,
  4800000000, 'IDR', 'indicative_reference',
  'Commercial retail (seller-declared classification).',
  'declared_unverified',
  'Kebayoran Baru, South Jakarta. Ground-floor retail-ready shell in a mixed-use building.',
  array['Ground-floor retail frontage','Shared building parking','3-phase power to the unit','Within a mixed-use development']
) on conflict (listing_id) do nothing;

-- ----------------------------------------------------------------------
-- Property: Yogyakarta logistics warehouse
-- ----------------------------------------------------------------------
insert into listing (
  id, kind, slug, status, authenticity, is_mock, seller_user_id,
  title, short_description, long_description,
  country_code, city, region, published_at
) values (
  '22222222-2222-2222-2222-000000000003',
  'PROPERTY',
  'mock-property-yogyakarta-warehouse',
  'DEMO',
  'MOCK_DEMO',
  true,
  '00000000-0000-0000-0000-000000000001',
  'Yogyakarta logistics warehouse',
  'Demonstration listing — detached warehouse with office frontage, Yogyakarta industrial belt.',
  'Demonstration profile for layout + journey testing. In a genuine listing this would describe the warehouse, its services, loading access, zoning and clear height. The content shown here is MOCK — it is not a live property listing.',
  'ID', 'Yogyakarta', 'DI Yogyakarta', now()
) on conflict (id) do nothing;

insert into property_listing (
  listing_id, property_type, land_area_m2, building_area_m2,
  asking_price_minor, asking_price_currency, asking_price_basis,
  permitted_use, ownership_evidence, locality_note, features
) values (
  '22222222-2222-2222-2222-000000000003',
  'WAREHOUSE',
  3200,
  2100,
  null, 'IDR', 'prototype_mock',
  'Light industrial, warehousing, logistics (seller-declared).',
  'authority_to_market_submitted',
  'Sleman industrial corridor, 25 minutes to the airport.',
  array['8m clear internal height (claimed)','Two loading docks','Office annexe at frontage','Direct access to arterial road']
) on conflict (listing_id) do nothing;

-- ----------------------------------------------------------------------
-- Product: Mock Dining Table — Natural Teak (demo listing)
-- ----------------------------------------------------------------------
insert into listing (
  id, kind, slug, status, authenticity, is_mock, seller_user_id,
  title, short_description, long_description,
  country_code, city, region, published_at
) values (
  '33333333-3333-3333-3333-000000000001',
  'PRODUCT',
  'mock-01',
  'DEMO',
  'MOCK_DEMO',
  true,
  '00000000-0000-0000-0000-000000000001',
  'Mock Dining Table — Natural Teak (demo listing)',
  'Prototype landscape card. Real product copy, dimensions and material specification will be captured per the §9.C supplier classification fields when live listings are authorised.',
  'This is a mock product used only to prove the open-product-listing + product-detail + cart layouts render correctly end to end. The sample copy here is placeholder text — no real supplier has authorised this content for publication.',
  'ID', 'Jepara', 'Central Java', now()
) on conflict (id) do nothing;

insert into product_listing (
  listing_id, price_minor, price_currency, price_basis, price_note,
  stock_count, stock_count_basis
) values (
  '33333333-3333-3333-3333-000000000001',
  9600000, 'IDR', 'prototype_mock', null,
  null, 'not_declared'
) on conflict (listing_id) do nothing;

-- ----------------------------------------------------------------------
-- Product: Industrial Tool Safety Lanyard – 90 cm
-- ----------------------------------------------------------------------
insert into listing (
  id, kind, slug, status, authenticity, is_mock, seller_user_id,
  title, short_description, long_description,
  country_code, city, region, published_at
) values (
  '33333333-3333-3333-3333-000000000002',
  'PRODUCT',
  'tool-safety-lanyard-90',
  'DEMO',
  'MOCK_DEMO',
  true,
  '00000000-0000-0000-0000-000000000001',
  'Industrial Tool Safety Lanyard – 90 cm',
  'Suggested reference price · Final price subject to supplier quotation.',
  'Industrial tool safety lanyard, 90 cm. The price shown is a suggested reference figure — the final price will be confirmed by the supplier when you enquire.',
  'ID', null, null, now()
) on conflict (id) do nothing;

insert into product_listing (
  listing_id, price_minor, price_currency, price_basis, price_note,
  stock_count, stock_count_basis
) values (
  '33333333-3333-3333-3333-000000000002',
  35000, 'IDR', 'indicative_reference',
  'Suggested reference price · Final price subject to supplier quotation.',
  null, 'not_declared'
) on conflict (listing_id) do nothing;

-- ----------------------------------------------------------------------
-- Product: Demo Belt — Full-Grain Leather (variants demo)
-- ----------------------------------------------------------------------
insert into listing (
  id, kind, slug, status, authenticity, is_mock, seller_user_id,
  title, short_description, long_description,
  country_code, city, region, published_at
) values (
  '33333333-3333-3333-3333-000000000003',
  'PRODUCT',
  'demo-belt-genuine-leather',
  'DEMO',
  'MOCK_DEMO',
  true,
  '00000000-0000-0000-0000-000000000001',
  'Demo Belt — Full-Grain Leather (variants demo)',
  'Demo product for the variants + per-variant quantity picker. Select one or more sizes below; each size becomes its own enquiry line.',
  'This belt listing exists to prove the variant picker workflow end to end. A buyer may select any combination of sizes (70 cm through 120 cm) and set an individual quantity for each one.',
  'ID', null, null, now()
) on conflict (id) do nothing;

insert into product_listing (
  listing_id, price_minor, price_currency, price_basis, price_note,
  stock_count, stock_count_basis
) values (
  '33333333-3333-3333-3333-000000000003',
  42000, 'IDR', 'indicative_reference',
  'Suggested reference price · Final price subject to supplier quotation.',
  24, 'seller_declared'
) on conflict (listing_id) do nothing;

-- ----------------------------------------------------------------------
-- Product: ZENTOR ZT2511X Tool Storage Bag
-- ----------------------------------------------------------------------
insert into listing (
  id, kind, slug, status, authenticity, is_mock, seller_user_id,
  title, short_description, long_description,
  country_code, city, region, published_at
) values (
  '33333333-3333-3333-3333-000000000004',
  'PRODUCT',
  'zentor-zt2511x-tool-storage-bag',
  'DEMO',
  'MOCK_DEMO',
  true,
  '00000000-0000-0000-0000-000000000001',
  'ZENTOR ZT2511X Single-Layer Six-Pocket Tool Storage Bag',
  'Practical single-layer tool storage bag with six pockets for hand tools and workshop accessories. Suggested reference price · Final price subject to supplier quotation.',
  'The ZENTOR ZT2511X is a practical tool storage bag designed to organise and carry hand tools, maintenance equipment and general workshop accessories.',
  'ID', null, null, now()
) on conflict (id) do nothing;

insert into product_listing (
  listing_id, price_minor, price_currency, price_basis, price_note,
  stock_count, stock_count_basis
) values (
  '33333333-3333-3333-3333-000000000004',
  52000, 'IDR', 'indicative_reference',
  'Indicative Indonesian marketplace references (observed Rp 52,000–Rp 127,000 across the six size + accessory variants). Final prices subject to supplier quotation.',
  167, 'seller_declared'
) on conflict (listing_id) do nothing;

-- ----------------------------------------------------------------------
-- Moderation trail: record the seed as an explicit DEMO publication
-- event so the HQ audit view can distinguish seeded listings from
-- real seller submissions.
-- ----------------------------------------------------------------------
insert into listing_moderation_event (
  listing_id, from_status, to_status, from_authenticity, to_authenticity,
  actor_user_id, reason
)
select id, null, 'DEMO', null, 'MOCK_DEMO',
       '00000000-0000-0000-0000-000000000001',
       'Seeded via migration 008 — demonstration record, not a seller submission.'
  from listing
 where is_mock = true
   and not exists (
     select 1 from listing_moderation_event m
     where m.listing_id = listing.id
       and m.reason like 'Seeded via migration 008%'
   );
