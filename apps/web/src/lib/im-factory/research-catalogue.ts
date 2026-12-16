// src/lib/im-factory/research-catalogue.ts
//
// Research-sample factory records — owner-authorised Phase 1 Factory
// Directory load (2026-12-15). Each record below is:
//
//   - `is_research_sample: true`  → disclosure visible on card + profile
//   - `is_mock: true`             → still prototype phase; no signed
//                                   supplier dossier backs these claims
//   - `publication_status: 'published'` → enters the public /factories
//                                   grid for Phase 1
//   - classification.status: `declared_unverified` for every record
//     (owner decision 2026-12-15: manufacturer classification requires
//     separate verification even when the business publicly describes
//     itself as a manufacturer)
//   - image_urls: []  (owner: "text-only cards until image rights are
//     established" — Phase 1 image-rights path not yet open)
//
// Contact basis per field (owner directive §4, 2026-12-15 — corrected):
// `research_source` for every value in this file, because IndoniseaMade
// has NOT yet contacted any of these 11 businesses directly. Values
// captured from a supplier's own website still count as research-sourced
// from IndoniseaMade's position — the supplier has not declared anything
// *to IndoniseaMade*. The `supplier_declared` label is reserved for
// fields the business attested to IndoniseaMade through a verified
// supplier onboarding or HQ-moderated communication. `independently_verified`
// stays reserved for fields IndoniseaMade has itself confirmed
// (site visit, official registry lookup, cross-document verification).
// Where the research snippets did not include a value, basis is
// `not_declared` and value is `null`.
//
// This file is the WHOLE record list — the 11 unaffected commercial
// manufacturer records from Agent A's shortlist, filtered per the
// owner's §4 "Decisions on nine questions" direction. Research records
// for the other 22 Agent A/B/C entries remain on the Agent E HOLD or
// EXCLUDE list and are NOT loaded here.

import type {
  ImMockFactory,
  ImFactoryContactField,
} from './types';

const UUID_RE =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

function researchContact(value: string | null): ImFactoryContactField<string> {
  return { value, basis: value ? 'research_source' : 'not_declared' };
}
function nullContact<T>(): ImFactoryContactField<T> {
  return { value: null, basis: 'not_declared' };
}

export const IM_RESEARCH_FACTORIES: ReadonlyArray<ImMockFactory> = [
  {
    id: 'posteak-furniture',
    db_id: '11111111-1111-1111-1111-100000000001',
    name: 'Posteak Furniture CV',
    public_display_name: 'Supplier No. 001',
    public_short_description:
      'Independent Indonesian workshop producing handcrafted goods for export.',
    short_description:
      'Research-sample listing — teak furniture manufacturer and exporter in Jepara, Central Java, operating since 1997.',
    long_description:
      'Public research indicates Posteak Furniture is an established teak furniture manufacturer and exporter based in Jepara, Central Java, operating since 1997. Public sources describe an own factory in Jepara that works Grade A teak sourced from Perhutani and local suppliers, with kiln drying, CNC-assisted shaping and hand finishing. Business is reported as serving European, American and Asian markets. All figures on this record are drawn from public research sources and have not been independently verified by IndoniseaMade.',
    supplier: {
      id: 'research-posteak-furniture',
      slug: 'posteak-furniture',
      display_name: 'Posteak Furniture CV',
      city: 'Jepara',
      region: 'Central Java',
      country: 'Indonesia',
      verified: false,
    },
    image_urls: [],
    manufacturing_categories: ['Furniture', 'Teak', 'Wood'],
    products_manufactured: ['Teak garden chairs', 'Teak dining furniture', 'Modern teak case goods'],
    capabilities: [
      'Grade A teak sourced from Perhutani and local suppliers',
      'Kiln drying in-house',
      'CNC-assisted shaping with hand finishing',
    ],
    capacity: { basis: 'not_declared', value: null, note: 'Monthly capacity not captured in public research sources.' },
    workforce: { basis: 'seller_declared', value: '201–500 employees (self-reported range)', note: 'Range captured from public LinkedIn listing; not independently verified.' },
    certifications: { basis: 'seller_declared', items: [], note: 'No certifications captured in public research. FSC / SVLK status unknown.' },
    classification: {
      declared: 'manufacturer',
      status: 'declared_unverified',
      note: 'Public research describes Posteak as a manufacturer with own factory in Jepara. Classification verification against SVLK registry and site inspection has not been completed.',
    },
    moq: { basis: 'not_declared', value: null },
    lead_time_note: 'Lead time not captured in public research. Contact the manufacturer directly for order-specific timing.',
    tags: ['furniture', 'teak', 'jepara', 'central-java', 'export'],
    is_mock: true,
    is_research_sample: true,
    publication_status: 'published',
    contact: {
      address: researchContact('Ds. Kecaci Nganjir Rt 23 Rw 04, Tahunan, Jepara, Jawa Tengah'),
      email: nullContact(),
      telephone: nullContact(),
      website: researchContact('https://www.posteakfurniture.com/'),
      latitude: nullContact(),
      longitude: nullContact(),
    },
    research: {
      sources: [
        { url: 'https://www.posteakfurniture.com/about-us/', snippet: 'Established Indonesia furniture manufacturer and exporter based in Jepara since 1997. In their Jepara factory, Grade A teak from Perhutani and trusted local sources is kiln-dried, shaped with precision machinery and finished by hand.', supports_claims: ['manufacturer', 'jepara_factory', 'est_1997', 'teak_specialisation'] },
        { url: 'https://www.linkedin.com/company/posteak-furniture', snippet: 'Posteak Furniture CV — 201–500 employees, based in Jepara.', supports_claims: ['employee_count_range', 'legal_form_cv'] },
        { url: 'https://rocketreach.co/posteak-furniture-cv-profile_b41ab623ff50e0e5', snippet: 'Address: Ds. Kecaci Nganjir Rt 23 Rw 04, Tahunan, Jepara, Jawa Tengah.', supports_claims: ['address'] },
      ],
      research_timestamp: '2026-12-15T00:00:00Z',
      verification_status: 'unverified',
      evidence_level: 'search_snippet_only',
      confidence: 'low',
      outstanding_questions: [
        'FSC / SVLK / legality certification status not captured.',
        'Owner / director name not captured.',
        'Email and phone contact not captured.',
      ],
    },
    associated_product_ids: [],
  },
  {
    id: 'mobelindo-karya-nusantara',
    db_id: '11111111-1111-1111-1111-100000000002',
    name: 'PT Mobelindo Karya Nusantara',
    public_display_name: 'Supplier No. 002',
    public_short_description:
      'Independent Indonesian workshop producing handcrafted goods for export.',
    short_description:
      'Research-sample listing — teak and rattan furniture manufacturer in Pecangaan, Jepara, with 7 production lines across 3,000–5,000 m² workshop.',
    long_description:
      'Public research indicates PT Mobelindo Karya Nusantara (originally CV Mobelindo Syailendra Kastara, operating since 2019) produces teak furniture at its own factory in Pecangaan, Jepara, Central Java. Rattan furniture is described as being produced at an own workshop in Pecangaan, with teak frames built by craftsmen and rattan hand-woven on site. Business is reported as supplying hotels, resorts and importers worldwide. All figures on this record are drawn from public research sources and have not been independently verified by IndoniseaMade.',
    supplier: {
      id: 'research-mobelindo-karya-nusantara',
      slug: 'mobelindo-karya-nusantara',
      display_name: 'PT Mobelindo Karya Nusantara',
      city: 'Pecangaan, Jepara',
      region: 'Central Java',
      country: 'Indonesia',
      verified: false,
    },
    image_urls: [],
    manufacturing_categories: ['Furniture', 'Teak', 'Rattan', 'Wood'],
    products_manufactured: ['Indoor teak furniture', 'Outdoor teak furniture', 'Rattan furniture for hospitality'],
    capabilities: [
      '7 production lines on reported 3,000–5,000 m² workshop footprint',
      'Teak frame carpentry',
      'Hand-woven rattan',
    ],
    capacity: { basis: 'seller_declared', value: '7 production lines (self-reported)', note: 'Line count captured from public research on the business website; monthly volume not captured.' },
    workforce: { basis: 'not_declared', value: null, note: 'Workforce size not captured in public research.' },
    certifications: { basis: 'seller_declared', items: [], note: 'No certifications captured in public research. FSC / SVLK status unknown.' },
    classification: {
      declared: 'manufacturer',
      status: 'declared_unverified',
      note: 'Public research describes Mobelindo as a manufacturer with own factory in Pecangaan, Jepara. Classification verification has not been completed.',
    },
    moq: { basis: 'not_declared', value: null },
    lead_time_note: 'Lead time not captured in public research.',
    tags: ['furniture', 'teak', 'rattan', 'jepara', 'hospitality'],
    is_mock: true,
    is_research_sample: true,
    publication_status: 'published',
    contact: {
      address: nullContact(),
      email: nullContact(),
      telephone: nullContact(),
      website: researchContact('https://mobelindo.com/'),
      latitude: nullContact(),
      longitude: nullContact(),
    },
    research: {
      sources: [
        { url: 'https://mobelindo.com/about', snippet: 'Mobelindo (PT Mobelindo Karya Nusantara) makes its teak furniture in its own factory in Pecangaan, Jepara, Central Java, with 7 production lines on 3,000–5,000 m².', supports_claims: ['manufacturer', 'pecangaan_jepara_factory', 'production_lines'] },
        { url: 'https://mobelindo.com/', snippet: 'Mobelindo is a teak furniture manufacturer in Jepara, Indonesia, and an Indonesian rattan furniture supplier.', supports_claims: ['category_teak', 'category_rattan'] },
      ],
      research_timestamp: '2026-12-15T00:00:00Z',
      verification_status: 'unverified',
      evidence_level: 'search_snippet_only',
      confidence: 'low',
      outstanding_questions: [
        'Precise street address not captured.',
        'Phone / email contact not captured.',
        'Legality / FSC / SVLK certification status unknown.',
      ],
    },
    associated_product_ids: [],
  },
  {
    id: 'warisan-furniture',
    db_id: '11111111-1111-1111-1111-100000000003',
    name: 'Warisan Furniture',
    public_display_name: 'Supplier No. 003',
    public_short_description:
      'Independent Indonesian workshop producing handcrafted goods for export.',
    short_description:
      'Research-sample listing — Bali-headquartered contract furniture manufacturer for hospitality and residential, with production in East Java and Bali.',
    long_description:
      'Public research indicates Warisan Furniture was founded in 1989, with headquarters in Badung, Bali and a production facility reported in Banyuwangi, East Java. Business is described as specialising in indoor and outdoor hospitality contract furniture using mindi wood, stones, seashells, coconut, bamboo, rattan and polyrattan. Public sources report approximately 450 employees — figure is from a third-party reference and may be stale. All figures on this record are drawn from public research sources and have not been independently verified by IndoniseaMade.',
    supplier: {
      id: 'research-warisan-furniture',
      slug: 'warisan-furniture',
      display_name: 'Warisan Furniture',
      city: 'Badung',
      region: 'Bali',
      country: 'Indonesia',
      verified: false,
    },
    image_urls: [],
    manufacturing_categories: ['Furniture', 'Hospitality contract', 'Mindi wood', 'Bamboo', 'Rattan'],
    products_manufactured: ['Hospitality indoor furniture', 'Hospitality outdoor furniture', 'Residential contract furniture'],
    capabilities: [
      'Mindi wood, stones, seashells, coconut, bamboo, rattan and polyrattan',
      'Reported production footprint across East Java (Banyuwangi) and Bali',
    ],
    capacity: { basis: 'not_declared', value: null, note: 'Monthly capacity not captured in public research.' },
    workforce: { basis: 'seller_declared', value: '≈ 450 employees (self-reported)', note: 'Figure referenced from public third-party source and may be stale; not independently verified.' },
    certifications: { basis: 'seller_declared', items: [], note: 'No certifications captured in public research. FSC / SVLK status unknown.' },
    classification: {
      declared: 'manufacturer',
      status: 'declared_unverified',
      note: 'Public research describes Warisan as a contract furniture manufacturer with facilities in East Java and Bali. Classification verification has not been completed; the Banyuwangi facility\u2019s wholly-owned vs contract status needs independent confirmation.',
    },
    moq: { basis: 'not_declared', value: null },
    lead_time_note: 'Lead time not captured in public research.',
    tags: ['furniture', 'hospitality', 'bali', 'east-java', 'contract-furniture'],
    is_mock: true,
    is_research_sample: true,
    publication_status: 'published',
    contact: {
      address: researchContact('Jl. Raya Padang Luwih No.198, Dalung, Kec. Kuta Utara, Kabupaten Badung, Bali 80365'),
      email: researchContact('sales@warisan.com'),
      telephone: researchContact('+62 361 421 752'),
      website: researchContact('https://www.warisan.com/'),
      latitude: nullContact(),
      longitude: nullContact(),
    },
    research: {
      sources: [
        { url: 'https://www.warisan.com/contact/', snippet: 'Jl. Raya Padang Luwih No.198, Dalung, Kec. Kuta Utara, Kabupaten Badung, Bali 80365. Phone +62 361 421 752. Sales email sales@warisan.com. Production facility: Jl Letjen Suprapto 69 Banyuwangi, East Java.', supports_claims: ['address', 'phone', 'email', 'production_facility_banyuwangi'] },
        { url: 'https://en.wikipedia.org/wiki/Warisan_Furniture', snippet: 'Warisan Furniture is an Indonesian manufacturer specialised in contract indoor or outdoor furniture. Manufactured in East Java and Bali, Warisan employs over 450 people.', supports_claims: ['manufacturer', 'hospitality_sector', 'employee_count', 'bali_east_java'] },
      ],
      research_timestamp: '2026-12-15T00:00:00Z',
      verification_status: 'unverified',
      evidence_level: 'search_snippet_only',
      confidence: 'low',
      outstanding_questions: [
        'Wikipedia-sourced employee count may be stale; confirm with the business.',
        'Certifications (FSC, SVLK) not captured.',
        'Confirm Banyuwangi facility is wholly-owned production vs contract.',
      ],
    },
    associated_product_ids: [],
  },
  {
    id: 'pt-wirasindo-santakarya-wisanka',
    db_id: '11111111-1111-1111-1111-100000000004',
    name: 'PT Wirasindo Santakarya (Wisanka / Cirebon Rattan)',
    public_display_name: 'Supplier No. 004',
    public_short_description:
      'Independent Indonesian workshop producing handcrafted goods for export.',
    short_description:
      'Research-sample listing — rattan furniture manufacturer established 1993, with facilities reported across Solo, Cirebon and Jepara.',
    long_description:
      'Public research indicates Cirebon Rattan is the rattan furniture division of PT Wirasindo Santakarya, operating since 1993. The company self-reports six factories and warehouses across Java (Solo, Cirebon and Jepara). Business is described as producing natural and synthetic rattan furniture, wood-and-rattan furniture, children\u2019s furniture, decorative lighting and home accessories, with OEM/ODM services. All figures on this record are drawn from public research sources and have not been independently verified by IndoniseaMade.',
    supplier: {
      id: 'research-wisanka',
      slug: 'pt-wirasindo-santakarya-wisanka',
      display_name: 'PT Wirasindo Santakarya (Wisanka / Cirebon Rattan)',
      city: 'Cirebon',
      region: 'West Java',
      country: 'Indonesia',
      verified: false,
    },
    image_urls: [],
    manufacturing_categories: ['Rattan', 'Furniture', 'Home accessories'],
    products_manufactured: ['Natural and synthetic rattan furniture', 'Wood-and-rattan furniture', 'Decorative lighting', 'Home accessories'],
    capabilities: [
      'Natural and synthetic rattan weaving',
      'Wood-and-rattan assembly',
      'OEM / ODM services for international hospitality and distribution',
    ],
    capacity: { basis: 'seller_declared', value: 'Six factories and warehouses across Java (self-reported)', note: 'Site count captured from public research; not independently verified.' },
    workforce: { basis: 'not_declared', value: null, note: 'Workforce size not captured in public research.' },
    certifications: { basis: 'seller_declared', items: [], note: 'No certifications captured in public research. SVLK / FSC status unknown.' },
    classification: {
      declared: 'manufacturer',
      status: 'declared_unverified',
      note: 'Public research describes Wisanka as a rattan furniture manufacturer. Classification verification has not been completed.',
    },
    moq: { basis: 'not_declared', value: null },
    lead_time_note: 'Lead time not captured in public research.',
    tags: ['rattan', 'furniture', 'cirebon', 'west-java', 'oem'],
    is_mock: true,
    is_research_sample: true,
    publication_status: 'published',
    contact: {
      address: researchContact('Jl. Kisabalanang No. 46, Desa Kertasari, Weru, Cirebon 45154'),
      email: nullContact(),
      telephone: researchContact('+62 231 325 451'),
      website: researchContact('https://www.cirebonrattan.com/'),
      latitude: nullContact(),
      longitude: nullContact(),
    },
    research: {
      sources: [
        { url: 'https://www.cirebonrattan.com/about-us/', snippet: 'Cirebon Rattan is the rattan furniture division of PT Wirasindo Santakarya, an Indonesian furniture manufacturer and exporter established in 1993.', supports_claims: ['manufacturer', 'est_1993', 'cirebon_facility', 'oem_odm'] },
        { url: 'https://www.cirebonrattan.com/contact/', snippet: 'Jl. Kisabalanang No. 46, Desa Kertasari, Weru, Cirebon 45154, phone +62 231 325 451.', supports_claims: ['address', 'phone'] },
      ],
      research_timestamp: '2026-12-15T00:00:00Z',
      verification_status: 'unverified',
      evidence_level: 'search_snippet_only',
      confidence: 'low',
      outstanding_questions: [
        'Self-reported six-factory figure not independently verified.',
        'Email contact not captured.',
        'SVLK / FSC certification status unknown.',
        'Historical overlap with CV Martino Rattan (both historically used the "Cirebon Rattan" name) — these are maintained as separate records because the current legal entities, addresses and years of founding differ.',
      ],
    },
    associated_product_ids: [],
  },
  {
    id: 'martino-rattan',
    db_id: '11111111-1111-1111-1111-100000000005',
    name: 'CV Martino Rattan Industry',
    public_display_name: 'Supplier No. 005',
    public_short_description:
      'Independent Indonesian workshop producing handcrafted goods for export.',
    short_description:
      'Research-sample listing — Cirebon rattan furniture manufacturer established 1968, with a reported 4,275 m² factory at Tegalwangi.',
    long_description:
      'Public research indicates CV Martino Rattan Industry is a Cirebon-based rattan furniture manufacturer established in 1968, originally operating under the "Cirebon Rattan" name supplying trading companies. Factory is reported as 4,275 m² at Tegalwangi (Weru, Cirebon). The business self-reports more than 200 craftsmen and a capacity of up to 18 × 40HC containers per month. All figures on this record are drawn from public research sources and have not been independently verified by IndoniseaMade.',
    supplier: {
      id: 'research-martino-rattan',
      slug: 'martino-rattan',
      display_name: 'CV Martino Rattan Industry',
      city: 'Cirebon',
      region: 'West Java',
      country: 'Indonesia',
      verified: false,
    },
    image_urls: [],
    manufacturing_categories: ['Rattan', 'Furniture'],
    products_manufactured: ['Rattan chairs', 'Rattan tables', 'Rattan dining chairs'],
    capabilities: [
      'Reported 4,275 m² factory at Tegalwangi, Weru, Cirebon',
      'Reported 200+ craftsmen',
    ],
    capacity: { basis: 'seller_declared', value: 'Up to 18 × 40HC containers/month (self-reported)', note: 'Export capacity captured from public research; not independently verified.' },
    workforce: { basis: 'seller_declared', value: '200+ craftsmen (self-reported)', note: 'Figure captured from public research; not independently verified.' },
    certifications: { basis: 'seller_declared', items: [], note: 'No certifications captured in public research.' },
    classification: {
      declared: 'manufacturer',
      status: 'declared_unverified',
      note: 'Public research describes Martino as a rattan furniture manufacturer with own factory at Tegalwangi. Classification verification has not been completed.',
    },
    moq: { basis: 'not_declared', value: null },
    lead_time_note: 'Lead time not captured in public research.',
    tags: ['rattan', 'furniture', 'cirebon', 'west-java', 'export'],
    is_mock: true,
    is_research_sample: true,
    publication_status: 'published',
    contact: {
      address: researchContact('Jl. Manau No. 40, Tegalwangi, Kec. Weru, Kabupaten Cirebon, Jawa Barat 45154'),
      email: nullContact(),
      telephone: nullContact(),
      website: researchContact('https://rattanmartino.com/'),
      latitude: nullContact(),
      longitude: nullContact(),
    },
    research: {
      sources: [
        { url: 'https://rattanmartino.com/', snippet: 'Based in Cirebon, Indonesia, their factory stands in 4,275 m². Established in 1968. Supported by more than 200 authentic craftsmen, capacity up to 18 × 40HC containers per month.', supports_claims: ['manufacturer', 'factory_size', 'established_1968', 'craftsmen_count', 'export_capacity'] },
        { url: 'https://en.indotrading.com/martinorattan', snippet: 'CV. Martino Rattan Cirebon, Jawa Barat — Jl. Manau No. 40, Tegalwangi, Kec. Weru, Kabupaten Cirebon.', supports_claims: ['address', 'legal_form_cv'] },
      ],
      research_timestamp: '2026-12-15T00:00:00Z',
      verification_status: 'unverified',
      evidence_level: 'search_snippet_only',
      confidence: 'low',
      outstanding_questions: [
        'Self-reported capacity and craftsmen count not independently verified.',
        'Phone and email contact not captured.',
        'Historical overlap with PT Wirasindo Santakarya (both historically used the "Cirebon Rattan" name) noted; the two entities are maintained as separate records.',
      ],
    },
    associated_product_ids: [],
  },
  {
    id: 'pt-micro-garment',
    db_id: '11111111-1111-1111-1111-100000000006',
    name: 'PT Micro Garment',
    public_display_name: 'Supplier No. 006',
    public_short_description:
      'Independent Indonesian workshop producing handcrafted goods for export.',
    short_description:
      'Research-sample listing — Bandung knitwear and apparel manufacturer, incorporated December 1989, with a 7,600 m² factory.',
    long_description:
      'Public research indicates PT Micro Garment was incorporated 26 December 1989, with its head office in Bandung and factory at Rancaekek, Majalaya. The factory is reported as 7,600 m² with computerised knitting, cutting, sewing and quality checks under one roof. Business is described as export-focused, with OEM and ODM production. Top products reported as polo shirts, cardigans and sweaters. All figures on this record are drawn from public research sources and have not been independently verified by IndoniseaMade.',
    supplier: {
      id: 'research-micro-garment',
      slug: 'pt-micro-garment',
      display_name: 'PT Micro Garment',
      city: 'Bandung',
      region: 'West Java',
      country: 'Indonesia',
      verified: false,
    },
    image_urls: [],
    manufacturing_categories: ['Garment', 'Knitwear', 'Apparel'],
    products_manufactured: ['Polo shirts', 'Cardigans', 'Sweaters'],
    capabilities: [
      'Computerised knitting, cutting, sewing and quality check under one roof',
      'Reported 7,600 m² factory',
      'OEM / ODM production',
    ],
    capacity: { basis: 'not_declared', value: null, note: 'Monthly capacity not captured in public research.' },
    workforce: { basis: 'not_declared', value: null, note: 'Workforce size not captured in public research.' },
    certifications: { basis: 'seller_declared', items: [], note: 'No certifications captured in public research. Social / compliance certifications (WRAP, BSCI, OEKO-TEX, GOTS) not captured.' },
    classification: {
      declared: 'manufacturer',
      status: 'declared_unverified',
      note: 'Public research describes Micro Garment as a knitwear manufacturer with own factory in Majalaya. Classification verification has not been completed.',
    },
    moq: { basis: 'not_declared', value: null },
    lead_time_note: 'Lead time not captured in public research.',
    tags: ['garment', 'knitwear', 'apparel', 'bandung', 'oem'],
    is_mock: true,
    is_research_sample: true,
    publication_status: 'published',
    contact: {
      address: researchContact('Jl Raya Rancaekek 389, Solokan Jeruk, Majalaya, Bandung 40382'),
      email: nullContact(),
      telephone: nullContact(),
      website: researchContact('https://microgarment.co.id/'),
      latitude: nullContact(),
      longitude: nullContact(),
    },
    research: {
      sources: [
        { url: 'https://microgarment.co.id/', snippet: 'Export-focused knitwear and apparel manufacturer in Bandung, Indonesia. The factory brings computerised knitting, cutting, sewing, and quality checks under one roof. OEM/ODM production.', supports_claims: ['manufacturer', 'export', 'knitwear', 'oem_odm'] },
        { url: 'https://www.emis.com/php/company-profile/ID/PT_Micro_Garment_en_16484778.html', snippet: 'PT Micro Garment was incorporated on December 26, 1989.', supports_claims: ['incorporation_date', 'going_concern'] },
        { url: 'https://panjiva.com/PT-Micro-Garment/1225154', snippet: 'PT. Micro Garment, Jl Raya Rancaekek, 389, Solokan Jeruk, Majalaya, Bandung, Indonesia, 40382.', supports_claims: ['address', 'factory_location'] },
      ],
      research_timestamp: '2026-12-15T00:00:00Z',
      verification_status: 'unverified',
      evidence_level: 'search_snippet_only',
      confidence: 'low',
      outstanding_questions: [
        'Phone and email contact not captured.',
        'Social / environmental certifications (WRAP, BSCI, OEKO-TEX, GOTS) not captured.',
        'Current MOQ and lead time not captured.',
      ],
    },
    associated_product_ids: [],
  },
  {
    id: 'pt-pan-brothers',
    db_id: '11111111-1111-1111-1111-100000000007',
    name: 'PT Pan Brothers Tbk',
    public_display_name: 'Supplier No. 007',
    public_short_description:
      'Independent Indonesian workshop producing handcrafted goods for export.',
    short_description:
      'Research-sample listing — publicly listed (IDX: PBRX) export garment manufacturer with reported facilities across Banten, West Java and Central Java.',
    long_description:
      'Public research indicates PT Pan Brothers Tbk is a leading export-oriented garment manufacturer, established 1980 and listed on the Indonesia Stock Exchange as PBRX since 1990. Facilities are reported at Tangerang, Bandung, Tasikmalaya, Boyolali, Sragen and Ungaran across Banten, West Java and Central Java. Head office is reported in Tangerang. A 2019 production capacity figure of approximately 117 million garment pieces per year is captured in public research; the figure may be stale. All figures on this record are drawn from public research sources and have not been independently verified by IndoniseaMade.',
    supplier: {
      id: 'research-pan-brothers',
      slug: 'pt-pan-brothers',
      display_name: 'PT Pan Brothers Tbk',
      city: 'Tangerang',
      region: 'Banten',
      country: 'Indonesia',
      verified: false,
    },
    image_urls: [],
    manufacturing_categories: ['Garment', 'Apparel', 'Activewear', 'Woven', 'Knit'],
    products_manufactured: ['Ski and snowboard jackets', 'Polo shirts', 'Golf shirts', 'Track suits'],
    capabilities: [
      'Reported facilities in Tangerang, Bandung, Tasikmalaya, Boyolali, Sragen and Ungaran',
      'Technical and active wear',
      'Woven and cut-and-sewn knit garments',
    ],
    capacity: { basis: 'seller_declared', value: '≈ 117 million pieces/year (2019, self-reported)', note: 'Figure captured from public research and may be stale; not independently verified.' },
    workforce: { basis: 'not_declared', value: null, note: 'Current workforce size not captured in public research.' },
    certifications: { basis: 'seller_declared', items: [], note: 'No certifications captured in public research. Social-compliance certifications likely exist given the tier-1 brand base but have not been captured.' },
    classification: {
      declared: 'manufacturer',
      status: 'declared_unverified',
      note: 'Public research describes Pan Brothers as a publicly listed garment manufacturer. Classification verification has not been completed.',
    },
    moq: { basis: 'not_declared', value: null },
    lead_time_note: 'Lead time not captured in public research.',
    tags: ['garment', 'apparel', 'activewear', 'tangerang', 'export', 'public-listed'],
    is_mock: true,
    is_research_sample: true,
    publication_status: 'published',
    contact: {
      address: nullContact(),
      email: nullContact(),
      telephone: nullContact(),
      website: researchContact('https://www.panbrotherstbk.com/'),
      latitude: nullContact(),
      longitude: nullContact(),
    },
    research: {
      sources: [
        { url: 'https://www.panbrotherstbk.com/business/Garmen', snippet: 'PT. Pan Brothers Tbk — garment. Established 1980, listed under PBRX on the Indonesia Stock Exchange since 1990.', supports_claims: ['manufacturer', 'public_company', 'established_1980'] },
        { url: 'https://www.indonesia-investments.com/business/indonesian-companies/pan-brothers/item5832', snippet: 'PBRX currently owns and operates garment production facilities in Western and Central Java — namely Tangerang, Bandung, Tasikmalaya, Boyolali, Sragen, and Ungaran.', supports_claims: ['facility_locations', 'production_scale'] },
        { url: 'https://www.matilogistics.com/supplier/pt-pan-brothers-tbk', snippet: 'Produces clothing for brands like Adidas, Lacoste, Calvin Klein, Uniqlo and North Face.', supports_claims: ['brand_clients', 'export_evidence'] },
      ],
      research_timestamp: '2026-12-15T00:00:00Z',
      verification_status: 'unverified',
      evidence_level: 'search_snippet_only',
      confidence: 'low',
      outstanding_questions: [
        '2019 capacity figure may be stale.',
        'Head office street address not captured.',
        'Social-compliance certifications not captured.',
      ],
    },
    associated_product_ids: [],
  },
  {
    id: 'pt-ayoe-indotama-textile',
    db_id: '11111111-1111-1111-1111-100000000008',
    name: 'PT Ayoe Indotama Textile (Ayoetex)',
    public_display_name: 'Supplier No. 008',
    public_short_description:
      'Independent Indonesian workshop producing handcrafted goods for export.',
    short_description:
      'Research-sample listing — Bandung knitted fabric manufacturer established 1968 (renamed 1989), with reported 1,000 tons/month capacity.',
    long_description:
      'Public research indicates PT Ayoe Indotama Textile is located in Bandung, West Java, with the business originally established in 1968 as "Cemerlang" and renamed in 1989. Production is described as covering knitting, dyeing and finishing processes, with products including Single Jersey, P/Q, Interlock, Rib, fancy knits and feeder stripe in cotton, rayon, polyester and blends. Self-reported capacity is 1,000 tons per month, and the market mix is reported as 80% local garment and 20% direct and indirect export to USA, Asia and Europe. All figures on this record are drawn from public research sources and have not been independently verified by IndoniseaMade.',
    supplier: {
      id: 'research-ayoetex',
      slug: 'pt-ayoe-indotama-textile',
      display_name: 'PT Ayoe Indotama Textile (Ayoetex)',
      city: 'Bandung',
      region: 'West Java',
      country: 'Indonesia',
      verified: false,
    },
    image_urls: [],
    manufacturing_categories: ['Textile', 'Knitted fabric', 'Dyeing', 'Finishing'],
    products_manufactured: ['Single Jersey', 'Interlock', 'Rib', 'Feeder stripe'],
    capabilities: [
      'Knitting, dyeing and finishing',
      'Cotton, rayon, polyester and blends',
    ],
    capacity: { basis: 'seller_declared', value: '≈ 1,000 tons/month (self-reported)', note: 'Figure captured from the business\u2019s own website; not independently verified.' },
    workforce: { basis: 'not_declared', value: null, note: 'Workforce size not captured in public research.' },
    certifications: { basis: 'seller_declared', items: [], note: 'No certifications captured in public research. OEKO-TEX / ZDHC / BlueSign status not captured.' },
    classification: {
      declared: 'manufacturer',
      status: 'declared_unverified',
      note: 'Public research describes Ayoetex as a knitted fabric manufacturer. Classification verification has not been completed.',
    },
    moq: { basis: 'not_declared', value: null },
    lead_time_note: 'Lead time not captured in public research.',
    tags: ['textile', 'knitted-fabric', 'bandung', 'dyeing', 'export'],
    is_mock: true,
    is_research_sample: true,
    publication_status: 'published',
    contact: {
      address: researchContact('Jl. Leuwigajah No. 205, Bandung, Jawa Barat'),
      email: nullContact(),
      telephone: nullContact(),
      website: researchContact('https://www.ayoetex.co.id/'),
      latitude: nullContact(),
      longitude: nullContact(),
    },
    research: {
      sources: [
        { url: 'https://www.ayoetex.co.id/p/profile.html', snippet: 'PT Ayoe Indotama Textile established in 1968 with the original name "Cemerlang", changing to PT Ayoe Indotama Textile in 1989. Knitting, dyeing, finishing. Capacity 1000 tons/month.', supports_claims: ['manufacturer', 'incorporation_history', 'capacity', 'export_share'] },
        { url: 'https://id44231-pt-ayoe-indotama-textile.contact.page/', snippet: 'PT. Ayoe Indotama Textile, Produsen Tekstil, in BANDUNG. JL Leuwigajah, No. 205, Bandung, Jawa Barat.', supports_claims: ['address', 'sector_textile_producer'] },
      ],
      research_timestamp: '2026-12-15T00:00:00Z',
      verification_status: 'unverified',
      evidence_level: 'search_snippet_only',
      confidence: 'low',
      outstanding_questions: [
        'Capacity is self-reported.',
        'OEKO-TEX / ZDHC / BlueSign certifications not captured.',
        'Direct phone and email contact not captured.',
      ],
    },
    associated_product_ids: [],
  },
  {
    id: 'pt-kharisma-indonesia',
    db_id: '11111111-1111-1111-1111-100000000009',
    name: 'PT Kharisma Indonesia',
    public_display_name: 'Supplier No. 009',
    public_short_description:
      'Independent Indonesian workshop producing handcrafted goods for export.',
    short_description:
      'Research-sample listing — Sidoarjo footwear manufacturer; products include baby, toddler, ladies, safety, firemen, army and winter boots.',
    long_description:
      'Public research indicates PT Kharisma Indonesia is a footwear manufacturer headquartered in Sidoarjo, East Java. Product range is described as covering baby, toddler, ladies\u2019 fashion, sandals, winter boots, safety and work boots, firemen and army boots. Public shipment records list Alpinestars as a reported top customer. All figures on this record are drawn from public research sources and have not been independently verified by IndoniseaMade.',
    supplier: {
      id: 'research-kharisma-indonesia',
      slug: 'pt-kharisma-indonesia',
      display_name: 'PT Kharisma Indonesia',
      city: 'Sidoarjo',
      region: 'East Java',
      country: 'Indonesia',
      verified: false,
    },
    image_urls: [],
    manufacturing_categories: ['Footwear', 'Leather', 'Safety boots', 'Work boots'],
    products_manufactured: ['Safety boots', 'Army boots', 'Firemen boots', 'Winter boots', 'Ladies fashion footwear'],
    capabilities: [
      'Full footwear production described as a "fully integrated production facility"',
    ],
    capacity: { basis: 'not_declared', value: null, note: 'Monthly capacity not captured in public research.' },
    workforce: { basis: 'not_declared', value: null, note: 'Workforce size not captured in public research.' },
    certifications: { basis: 'seller_declared', items: [], note: 'No certifications captured in public research. Social compliance (SMETA / BSCI) not captured.' },
    classification: {
      declared: 'manufacturer',
      status: 'declared_unverified',
      note: 'Public research describes Kharisma as a footwear manufacturer. Classification verification has not been completed.',
    },
    moq: { basis: 'not_declared', value: null },
    lead_time_note: 'Lead time not captured in public research.',
    tags: ['footwear', 'leather', 'sidoarjo', 'east-java', 'safety-boots'],
    is_mock: true,
    is_research_sample: true,
    publication_status: 'published',
    contact: {
      address: researchContact('Jl. Raya Candi No. 20, Sidoarjo 61271'),
      email: nullContact(),
      telephone: researchContact('+62 31 896 2216'),
      website: researchContact('https://www.kharisma-indo.com/en'),
      latitude: nullContact(),
      longitude: nullContact(),
    },
    research: {
      sources: [
        { url: 'https://www.kharisma-indo.com/en', snippet: 'PT. KHARISMA INDONESIA is a manufacturer of world-class quality footwear. Head office in Sidoarjo.', supports_claims: ['manufacturer', 'sidoarjo_hq', 'product_range'] },
        { url: 'https://www.importyeti.com/supplier/kharisma-indonesia', snippet: 'Kharisma Indonesia — Jl Raya Candi No 20 Sidoarjo 61271 ID — supplier report. Top customer: Alpinestars.', supports_claims: ['address', 'alpinestars_customer', 'export_shipments'] },
      ],
      research_timestamp: '2026-12-15T00:00:00Z',
      verification_status: 'unverified',
      evidence_level: 'search_snippet_only',
      confidence: 'low',
      outstanding_questions: [
        '"PT Kharisma Baru Indonesia" appears in an academic paper — possible related entity or renaming; needs clarification.',
        'Social compliance (SMETA / BSCI) not captured.',
        'Email contact not captured.',
      ],
    },
    associated_product_ids: [],
  },
  {
    id: 'pt-gradial-perdana-perkasa',
    db_id: '11111111-1111-1111-1111-100000000010',
    name: 'PT Gradial Perdana Perkasa',
    public_display_name: 'Supplier No. 010',
    public_short_description:
      'Independent Indonesian workshop producing handcrafted goods for export.',
    short_description:
      'Research-sample listing — East Java leather footwear OEM manufacturer since 1980, with reported workforce of approximately 600 employees.',
    long_description:
      'Public research indicates PT Gradial Perdana Perkasa is an East Java leather footwear manufacturer operating since 1980, originally as a family joint venture in Surabaya. Business is described as one of East Java\u2019s first OEM exporters of men\u2019s leather footwear to Europe, following a 1988 Netherlands order. Public references report approximately 600 employees and net sales revenue growth of 11.87% in 2024. Products include infant, toddler and junior shoes, and men\u2019s and women\u2019s leather footwear. All figures on this record are drawn from public research sources and have not been independently verified by IndoniseaMade.',
    supplier: {
      id: 'research-gradial',
      slug: 'pt-gradial-perdana-perkasa',
      display_name: 'PT Gradial Perdana Perkasa',
      city: 'Surabaya',
      region: 'East Java',
      country: 'Indonesia',
      verified: false,
    },
    image_urls: [],
    manufacturing_categories: ['Footwear', 'Leather', 'Children\u2019s shoes', 'Men\u2019s leather shoes'],
    products_manufactured: ['Infant shoes', 'Toddler shoes', 'Junior shoes', 'Men\u2019s leather footwear', 'Women\u2019s leather footwear'],
    capabilities: [
      '30+ years international distribution history',
      'OEM leather footwear production',
    ],
    capacity: { basis: 'not_declared', value: null, note: 'Monthly capacity not captured in public research.' },
    workforce: { basis: 'seller_declared', value: '≈ 600 employees (self-reported)', note: 'Figure captured from public third-party source; not independently verified.' },
    certifications: { basis: 'seller_declared', items: [], note: 'No certifications captured in public research.' },
    classification: {
      declared: 'manufacturer',
      status: 'declared_unverified',
      note: 'Public research describes Gradial as a leather footwear OEM manufacturer. Classification verification has not been completed.',
    },
    moq: { basis: 'not_declared', value: null },
    lead_time_note: 'Lead time not captured in public research.',
    tags: ['footwear', 'leather', 'surabaya', 'east-java', 'oem'],
    is_mock: true,
    is_research_sample: true,
    publication_status: 'published',
    contact: {
      address: researchContact('Jalan Kerajan Dusun Begagah, Desa Kemirisewu, Surabaya 60187'),
      email: nullContact(),
      telephone: researchContact('+62 317492022'),
      website: researchContact('https://gradialshoes.com/'),
      latitude: nullContact(),
      longitude: nullContact(),
    },
    research: {
      sources: [
        { url: 'https://gradialshoes.com/', snippet: 'Gradial Perdana Perkasa is a leading manufacturer of high-quality footwear based in East Java. HQ: Jalan Kerajan Dusun Begagah Desa Kemirisewu, Surabaya 60187. +62 317492022.', supports_claims: ['manufacturer', 'east_java', 'address', 'phone'] },
        { url: 'https://www.emis.com/php/company-profile/ID/PT_Gradial_Perdanaperkasa_en_7301271.html', snippet: '600 employees. Net sales revenue increase of 11.87% in 2024.', supports_claims: ['employee_count', 'going_concern'] },
      ],
      research_timestamp: '2026-12-15T00:00:00Z',
      verification_status: 'unverified',
      evidence_level: 'search_snippet_only',
      confidence: 'low',
      outstanding_questions: [
        '"Kemirisewu" is commonly in Pasuruan regency yet the snippet attaches the Surabaya postal zone 60187 — geographic clarity needed.',
        'Email contact not captured.',
        'Current OEM brand clients not named.',
      ],
    },
    associated_product_ids: [],
  },
  {
    id: 'pt-jenggala-keramik-bali',
    db_id: '11111111-1111-1111-1111-100000000011',
    name: 'PT Jenggala Keramik Bali',
    public_display_name: 'Supplier No. 011',
    public_short_description:
      'Independent Indonesian workshop producing handcrafted goods for export.',
    short_description:
      'Research-sample listing — Bali ceramics manufacturer established 1976; handcrafted tableware and home décor; UNESCO Award of Excellence for Handicrafts 2010.',
    long_description:
      'Public research indicates Jenggala (PT Jenggala Keramik Bali) was established in 1976 in Batujimbar, Sanur as a cottage industry and is now headquartered in Jimbaran. Public sources describe the business as a foremost producer of handcrafted ceramic ware in Indonesia, with all products reported as made by hand on site at the Bali factory. Business describes a library of 7,000+ designs over five decades. UNESCO Award of Excellence for Handicrafts was awarded in 2010 for the Modern Kendi and Rantang collections, per public reporting. All figures on this record are drawn from public research sources and have not been independently verified by IndoniseaMade. Owner direction 2026-12-15: manufacturer classification requires separate verification before this record is published as a verified manufacturer.',
    supplier: {
      id: 'research-jenggala-keramik-bali',
      slug: 'pt-jenggala-keramik-bali',
      display_name: 'PT Jenggala Keramik Bali',
      city: 'Jimbaran',
      region: 'Bali',
      country: 'Indonesia',
      verified: false,
    },
    image_urls: [],
    manufacturing_categories: ['Ceramics', 'Tableware', 'Home décor', 'Handcrafted'],
    products_manufactured: ['Modern Kendi', 'Rantang', 'Handcrafted tableware', 'Ceramic home décor'],
    capabilities: [
      'All products reported as made by hand on site at the Bali factory',
      'Reported design library of 7,000+ designs across five decades',
      'On-site showroom, workshop and cafe (Warung Keramik)',
    ],
    capacity: { basis: 'not_declared', value: null, note: 'Monthly capacity not captured in public research.' },
    workforce: { basis: 'not_declared', value: null, note: 'Workforce size not captured in public research.' },
    certifications: {
      basis: 'seller_declared',
      items: ['UNESCO Award of Excellence for Handicrafts (2010, per public reporting)'],
      note: 'Award captured from public reporting; a UNESCO award is design recognition, not a production or compliance certification.',
    },
    classification: {
      declared: 'manufacturer',
      status: 'declared_unverified',
      note: 'Public research describes Jenggala as a ceramics manufacturer. Owner direction 2026-12-15: manufacturer classification requires separate verification before this record is presented as a verified manufacturer.',
    },
    moq: { basis: 'not_declared', value: null },
    lead_time_note: 'Lead time not captured in public research.',
    tags: ['ceramics', 'tableware', 'home-decor', 'bali', 'handcrafted'],
    is_mock: true,
    is_research_sample: true,
    publication_status: 'published',
    contact: {
      address: nullContact(),
      email: nullContact(),
      telephone: nullContact(),
      website: researchContact('https://www.jenggala.com/'),
      latitude: nullContact(),
      longitude: nullContact(),
    },
    research: {
      sources: [
        { url: 'https://jenggala.com/about-jenggala-2/', snippet: 'Established in 1976, in Bali, Jenggala is the foremost producer of quality handcrafted ceramic ware in Indonesia. All products are made by hand on site in the factory in Bali.', supports_claims: ['manufacturer', 'established_1976', 'handcrafted_on_site_factory'] },
        { url: 'https://senidibali.com/2026/09/25/beyond-tableware-jenggala-and-the-50-year-journey-of-ceramics-tourism-and-design-in-bali/', snippet: 'Over five decades, Jenggala says it has developed more than 7,000 designs and hundreds of glaze colours.', supports_claims: ['design_library', 'longevity'] },
        { url: 'https://www.dnb.com/business-directory/company-profiles.pt_jenggala_keramik_bali.3909f38475278fce780b76604b5458f7.html', snippet: 'PT JENGGALA KERAMIK BALI Company Profile — D&B listing.', supports_claims: ['legal_entity_pt'] },
      ],
      research_timestamp: '2026-12-15T00:00:00Z',
      verification_status: 'unverified',
      evidence_level: 'search_snippet_only',
      confidence: 'low',
      outstanding_questions: [
        'Street address of Jimbaran HQ not captured.',
        'Phone and email contact not captured.',
        'Named export markets and distributors not captured.',
        'Owner direction 2026-12-15: manufacturer classification requires verification before this record is presented as verified.',
      ],
    },
    associated_product_ids: [],
  },
];

// ─── Module-load integrity ───────────────────────────────────────────
// Every research-sample factory must be visibly research + mock, must
// carry a unique UUID db_id, and must declare a research-provenance
// block. Classification must not start at classification_verified — a
// research record is by definition unverified until a separate evidence
// pass is completed.

const seen = new Set<string>();
for (const f of IM_RESEARCH_FACTORIES) {
  if (!f.is_research_sample) {
    throw new Error(
      `[im-factory research] Record ${f.id} must set is_research_sample: true.`,
    );
  }
  if (!f.is_mock) {
    throw new Error(
      `[im-factory research] Record ${f.id} must set is_mock: true until a signed supplier dossier backs the claims.`,
    );
  }
  if (!f.research) {
    throw new Error(
      `[im-factory research] Record ${f.id} must carry a research-provenance block.`,
    );
  }
  if (f.classification.status === 'classification_verified') {
    throw new Error(
      `[im-factory research] Record ${f.id} cannot start at classification_verified.`,
    );
  }
  if (!UUID_RE.test(f.db_id)) {
    throw new Error(
      `[im-factory research] Record ${f.id} has invalid db_id ${f.db_id}.`,
    );
  }
  if (seen.has(f.db_id)) {
    throw new Error(
      `[im-factory research] Duplicate db_id ${f.db_id}.`,
    );
  }
  seen.add(f.db_id);
}
