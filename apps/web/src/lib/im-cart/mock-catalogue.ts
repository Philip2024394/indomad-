// src/lib/im-cart/mock-catalogue.ts
//
// Hand-authored mock product catalogue for the /find-products listing
// + product-detail prototype. Prices are stored in minor units so the
// shared formatter works identically for GBP (pence) and IDR (whole
// rupiah, flagged as a no-minor-unit currency).

import type { ImVariantGroup } from '@/lib/im-variants/types';
//
// Images are inline SVG data URIs so the thumbnail strip has something
// to render in the absence of real supplier photography. Every item is
// explicitly marked `is_mock: true` so a QA sweep can assert that no
// live listing carries these values.

/**
 * Price basis — honest provenance flag for each listing's price.
 *
 * - `prototype_mock`       Design-only stub carrying a placeholder price
 *                          with no real product behind it. Rendered with
 *                          a "Mock" pill.
 * - `indicative_reference` Real product. Price is an indicative market
 *                          reference pending a manufacturer / supplier
 *                          quotation. Rendered with an "Indicative" pill
 *                          and the explanatory `price_note` next to the
 *                          figure so buyers see the status without
 *                          clicking through.
 * - `supplier_confirmed`   Real product with a supplier-confirmed price
 *                          backed by a written quotation. No pill.
 *
 * `is_mock` remains on every record while the directory is still in the
 * prototype phase — it captures "no verified publication-grade supplier
 * dossier yet" — and will be driven to false per-record as the §9.C
 * supplier classification is completed.
 */
export type ImPriceBasis =
  | 'prototype_mock'
  | 'indicative_reference'
  | 'supplier_confirmed';

/**
 * Product category — launch taxonomy. Drives the similar-products
 * carousel (prioritise same category, fall back to others) and the
 * category pill on each carousel card. Sealed 2026-12-13 scoped build
 * exception.
 *
 * Deferred design decision: once the full 11-category registration-spec
 * taxonomy ships, this enum tightens / renames. Kept deliberately
 * small for the current 4-product catalogue to avoid inventing
 * categories we can't populate.
 */
export type ImProductCategorySlug =
  | 'workshop-and-tools'
  | 'fashion-and-leather'
  | 'furniture-and-interior';

/**
 * Human-readable labels for the launch categories. Used on the
 * similar-products carousel card as a small pill, and anywhere else
 * a slug needs to render.
 */
export const IM_PRODUCT_CATEGORIES: ReadonlyArray<{
  readonly slug: ImProductCategorySlug;
  readonly label: string;
}> = [
  { slug: 'workshop-and-tools', label: 'Workshop & tools' },
  { slug: 'fashion-and-leather', label: 'Fashion & leather' },
  { slug: 'furniture-and-interior', label: 'Furniture & interior' },
];

export function categoryLabel(slug: ImProductCategorySlug): string {
  const c = IM_PRODUCT_CATEGORIES.find((x) => x.slug === slug);
  return c ? c.label : slug;
}

export interface ImMockProduct {
  readonly id: string;
  /**
   * Deterministic database UUID matching the seeded row in migration
   * `008_marketplace_seed_mock.sql`. Used wherever the DB expects a
   * `listing.id` (saves, likes, enquiries, share telemetry). Separate
   * from the string `id` which remains the URL slug for routing.
   *
   * Prefix convention: products use `33333333-3333-3333-3333-…`.
   * Honesty: these UUIDs point at MOCK_DEMO rows — they must never be
   * presented to buyers as real listings.
   */
  readonly db_id: string;
  readonly name: string;
  readonly sku: string;
  /** Directory-assigned seller reference number. Rendered as "Seller #N"
   *  on the product-page hero, top-right. One per listing, owner-set at
   *  record creation. Not a verified-identity claim — it is an internal
   *  catalogue reference like a lot number at auction. */
  readonly seller_number: number;
  readonly supplier: {
    readonly id: string;
    readonly slug: string;
    readonly display_name: string;
    readonly city: string;
    readonly region: string;
    readonly country: string;
    /**
     * Verified-supplier flag. Doctrine sealed by owner 2026-12-12:
     * "All suppliers that we add are confirmed suppliers. For the user
     * that creates an account, admin must verify the seller."
     *
     * - `true`  — admin-seeded entries are verified by definition, OR a
     *             user-created seller has completed admin verification.
     *             UI renders a green-tick "Verified supplier" badge.
     * - `false` / absent — user-created supplier awaiting admin review.
     *             UI renders "Pending verification" caveat.
     */
    readonly verified?: boolean;
  };
  readonly short_description: string;
  readonly long_description: string;
  readonly spec: ReadonlyArray<{ readonly label: string; readonly value: string }>;
  /** Locale-indexed price in minor units (pence for GBP, whole rupiah
   *  for IDR). Key order matches the i18n registry. Products priced in
   *  a single Indonesian-market-reference currency store the same IDR
   *  entry under both locales — FX conversion to another currency is
   *  not fabricated. */
  readonly price_by_locale: Readonly<
    Record<'en' | 'id', { readonly minor: number; readonly currency: 'GBP' | 'IDR' }>
  >;
  /** Product gallery — the first image is the hero and participates in
   *  the carousel as index 0 (it is NOT a separate slot). Maximum 10
   *  images per listing, enforced by a module-load assertion below.
   *
   *  Seller / admin image upload spec (sealed 2026-12-12):
   *    - Format: JPG or PNG (PNG preferred for cut-outs on white/neutral).
   *    - Dimensions: square, minimum 1200 × 1200 px, recommended
   *      2000 × 2000 px for retina displays.
   *    - File size: ≤ 2 MB per image, ideally < 1 MB.
   *    - Background: neutral white or light grey for hero; context
   *      photography permitted from index 1 onwards.
   *    - Count: up to 10 images per listing. Hero (index 0) is the
   *      card thumbnail; gallery indices 1-9 appear on the detail page.
   */
  readonly image_urls: ReadonlyArray<string>;
  /** Optional 30-second (or shorter) product video for the page carousel
   *  and the SEO `VideoObject` payload. One per listing (the enforcement
   *  comes from the field being a single object, not an array). `null`
   *  when the product has no video. Max 30 s is asserted at module load. */
  readonly video: Readonly<{
    readonly url: string;
    readonly duration_seconds: number;
    readonly thumbnail_url: string;
    readonly caption: string;
  }> | null;
  /** Product-level search tags — lowercase, 3–8 entries. Used by the
   *  product-detail page `generateMetadata` for Open Graph + meta
   *  keywords, and by the forthcoming `VideoObject.keywords` payload so
   *  the product video can surface in Google Video search for these
   *  terms. */
  readonly tags: ReadonlyArray<string>;
  readonly stock_status: 'in_stock' | 'made_to_order' | 'sold_out';
  readonly is_mock: boolean;
  /** Price provenance. Optional only because older entries predate this
   *  field; new entries should always set it. */
  readonly price_basis?: ImPriceBasis;
  /** Short caveat line rendered next to the price on the listing card
   *  and the product-detail page when present. Used to surface the
   *  indicative-reference status in plain language. */
  readonly price_note?: string;
  /** Original supplier product URL (e.g. Shopee listing). Carried
   *  through to the cart + WhatsApp enquiry message. Absent until the
   *  product is populated from its source. */
  readonly supplier_url?: string | null;
  /** Product condition. Seller-declared at submission time. `null`
   *  indicates the seller has not yet declared a condition — the
   *  UI MUST hide the badge in that case rather than inventing a
   *  default (per mock-values-as-facts doctrine 2026-12-12). */
  readonly condition: 'new' | 'used' | null;
  /**
   * Stock quantity with honest provenance.
   *
   * - `seller_declared`              Seller entered the count themselves.
   *                                  `count` must be a non-negative integer.
   * - `independently_verified`       HQ verified the count against an
   *                                  invoice / warehouse count / supplier
   *                                  system. `count` must be a non-negative
   *                                  integer.
   * - `awaiting_supplier_confirmation` No seller has confirmed stock yet.
   *                                  `count` MUST be null; the UI renders
   *                                  "Awaiting supplier confirmation"
   *                                  rather than a fabricated figure.
   *
   * We NEVER invent a stock number to fill a required field (owner
   * directive 2026-12-12 — mock-values-as-facts doctrine).
   */
  readonly stock: {
    readonly basis:
      | 'seller_declared'
      | 'independently_verified'
      | 'awaiting_supplier_confirmation';
    readonly count: number | null;
    readonly as_of?: string;
  };
  /** Round profile image used on the landing-page directory carousel.
   *  Separate upload from the product photographs (image_urls[]) — the
   *  seller supplies a dedicated square source which the UI renders as a
   *  circle. `null` until the seller has uploaded one. */
  readonly profile_image_url: string | null;
  /** Optional seller-supplied PDF catalogue. When present, the product
   *  card surfaces a "View Catalogue" entry that opens a paywall modal.
   *  The PDF itself (containing seller name, address, phone, email) is
   *  gated behind payment — the field here is the data contract only;
   *  the payment integration is not yet wired. */
  readonly catalogue_pdf: {
    readonly url: string;
    readonly download_price_minor: number;
    readonly download_price_currency: 'USD' | 'GBP' | 'IDR';
  } | null;
  /**
   * Optional variant group. When present, the product page renders a
   * variant picker with per-variant quantity + optional size chart and
   * creates one cart line per selected variant on add-to-cart.
   *
   * Direct owner command 2026-12-12: "when the seller or admin gives
   * you product listings with color or size you will activate the
   * variant section so buyer can add quantity for each".
   *
   * Absent/`undefined` → product page behaves as before (single qty
   * stepper, one cart line).
   */
  readonly variants?: ImVariantGroup;
  /**
   * Product category slug. Drives the similar-products carousel and the
   * eventual directory filter rows. Sealed 2026-12-13.
   */
  readonly category_slug: ImProductCategorySlug;
  /**
   * Editorial FAQ for this product — platform-authored questions and
   * answers researched from real search queries (People Also Ask,
   * autocomplete, related searches). Rendered as an inline accordion
   * and emitted as `FAQPage` JSON-LD for structured-markup discipline.
   *
   * STRICT HONESTY RULE (owner-sealed 2026-12-13):
   *   - NO customer identity, NO date, NO country on these entries.
   *   - This array is editorial content, not customer UGC.
   *   - When real customer questions ship, they live in a SEPARATE
   *     DB-backed section, never inside this field.
   *   - Answers reflect what the catalogue honestly knows; where a
   *     fact is not confirmed, answer prose says "has not been
   *     confirmed" or "has not been verified" rather than inventing.
   *
   * May be empty for products whose FAQ has not been seeded yet;
   * when empty, the accordion is skipped and no FAQ JSON-LD emits.
   *
   * Future admin HQ workflow (deferred to a later exception):
   *   1. Admin uploads a product.
   *   2. Research pipeline pulls candidate questions from Google.
   *   3. Draft answers prepared from verified product information.
   *   4. Admin reviews, edits, approves.
   *   5. Approved entries land in this array.
   */
  readonly faqs: ReadonlyArray<{
    readonly question: string;
    readonly answer: string;
  }>;
}

/** Inline SVG placeholder — square, brand-navy backdrop, large label,
 *  "MOCK IMAGE" footer. Used in place of real supplier photography. */
function mockSvg(label: string, tint: string): string {
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 400 400">
    <defs>
      <linearGradient id="g" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0" stop-color="${tint}"/>
        <stop offset="1" stop-color="#0B1220"/>
      </linearGradient>
    </defs>
    <rect width="400" height="400" fill="url(#g)"/>
    <g fill="#F4C842" opacity="0.92" font-family="Arial, sans-serif" text-anchor="middle">
      <text x="200" y="195" font-size="54" font-weight="900">${label}</text>
      <text x="200" y="245" font-size="18" font-weight="700" letter-spacing="4">MOCK IMAGE</text>
    </g>
    <rect x="12" y="12" width="376" height="376" fill="none" stroke="#F4C842" stroke-opacity="0.35" stroke-width="2" rx="16"/>
  </svg>`;
  return 'data:image/svg+xml;utf8,' + encodeURIComponent(svg);
}

export const IM_MOCK_PRODUCTS: ReadonlyArray<ImMockProduct> = [
  {
    id: 'mock-01',
    db_id: '33333333-3333-3333-3333-000000000001',
    name: 'Mock Dining Table — Natural Teak (demo listing)',
    sku: 'IM-MOCK-001',
    category_slug: 'furniture-and-interior',
    faqs: [
      {
        question: 'What is the dining table made of?',
        answer:
          'Solid teak with a natural oil finish. All material values on this listing are indicative until the workshop confirms the final specification in writing.',
      },
      {
        question: 'What are the table dimensions?',
        answer:
          'Indicative dimensions are 180 cm long, 90 cm wide and 75 cm high. Final dimensions will be confirmed by the workshop at the enquiry stage.',
      },
      {
        question: 'Where is the table made?',
        answer:
          'In Jepara, Central Java, Indonesia — a region known internationally for teak furniture workshops.',
      },
      {
        question: 'How long does production take?',
        answer:
          'Indicative lead-time is 6 to 8 weeks from order confirmation. Actual production time is confirmed per order.',
      },
      {
        question: 'What is the minimum order quantity?',
        answer:
          'One unit for the demonstration listing. Workshop MOQ for production orders is agreed at the enquiry stage.',
      },
    ],
    seller_number: 1,
    supplier: {
      id: 'sup-mock-01',
      slug: 'mock-teak-atelier',
      display_name: 'Mock Teak Atelier (demo supplier)',
      city: 'Jepara',
      region: 'Central Java',
      country: 'Indonesia',
    },
    short_description:
      'Prototype landscape card. Real product copy, dimensions and material specification will be captured per the §9.C supplier classification fields when live listings are authorised.',
    long_description:
      'This is a mock product used only to prove the open-product-listing + product-detail + cart layouts render correctly end to end. The sample copy here is placeholder text — no real supplier has authorised this content for publication. When a live listing is authorised, the product name, description, dimensions, material composition, finish, workshop lead-time and minimum-order quantity will be captured from the supplier under the §9.C supplier-classification framework before publication. Buyers should treat every figure below as indicative only until the supplier has confirmed it in writing.',
    spec: [
      { label: 'Material', value: 'Solid teak (indicative)' },
      { label: 'Finish', value: 'Natural oil (indicative)' },
      { label: 'Length', value: '180 cm (indicative)' },
      { label: 'Width', value: '90 cm (indicative)' },
      { label: 'Height', value: '75 cm (indicative)' },
      { label: 'Weight', value: '~55 kg (indicative)' },
      { label: 'Workshop', value: 'Jepara, Central Java' },
      { label: 'Lead-time', value: '6–8 weeks (indicative)' },
      { label: 'MOQ', value: '1 unit (indicative)' },
      { label: 'Packing', value: 'Export-grade crate (indicative)' },
    ],
    price_by_locale: {
      en: { minor: 48000, currency: 'GBP' },
      id: { minor: 9_600_000, currency: 'IDR' },
    },
    image_urls: [
      mockSvg('1', '#1A2234'),
      mockSvg('2', '#2A3344'),
      mockSvg('3', '#1F2A3F'),
      mockSvg('4', '#263048'),
    ],
    stock_status: 'made_to_order',
    is_mock: true,
    price_basis: 'prototype_mock',
    video: null,
    tags: [
      'mock product',
      'teak dining table',
      'jepara furniture',
      'indonesian furniture',
      'solid teak',
    ],
    // Prototype entry — seller has not declared a condition and no
    // supplier has confirmed stock. Both fields hide in the UI rather
    // than inventing placeholder values.
    condition: null,
    stock: {
      basis: 'awaiting_supplier_confirmation',
      count: null,
    },
    profile_image_url: null,
    catalogue_pdf: null,
  },

  // First real directory entry — added 2026-12-12 per Founder instruction.
  // Price is an indicative Indonesian market reference (Rp 35,000) only;
  // no supplier has been identified or confirmed in writing yet, and no
  // supplier product URL / photograph has been supplied. The
  // `price_basis: 'indicative_reference'` flag drives the "Indicative"
  // pill + the `price_note` caveat on both the listing card and the
  // product-detail page so this status is visible without clicking
  // through.
  {
    id: 'tool-safety-lanyard-90',
    db_id: '33333333-3333-3333-3333-000000000002',
    name: 'Industrial Tool Safety Lanyard – 90 cm',
    sku: 'IM-LANYARD-90',
    category_slug: 'workshop-and-tools',
    faqs: [
      {
        question: 'How long is the lanyard?',
        answer: 'The listed lanyard is 90 cm in length.',
      },
      {
        question: 'What is the lanyard made of?',
        answer:
          'Material has not been confirmed by the supplier. The final specification will be captured before the listing moves out of the demonstration phase.',
      },
      {
        question: 'What tools can the lanyard carry?',
        answer:
          'The lanyard is designed as a general safety tether for hand tools. Specific load ratings have not been verified.',
      },
      {
        question: 'Is the lanyard adjustable?',
        answer: 'Adjustability has not been confirmed on this listing.',
      },
    ],
    seller_number: 56,
    supplier: {
      id: 'sup-pending-lanyard-90',
      slug: 'pending-supplier-confirmation',
      display_name: 'Pending supplier confirmation',
      city: '—',
      region: '—',
      country: 'Indonesia',
    },
    short_description:
      'Suggested reference price · Final price subject to supplier quotation.',
    long_description:
      'Industrial tool safety lanyard, 90 cm. The price shown is a suggested reference figure — the final price will be confirmed by the supplier when you enquire. The supplier identity, full specification, product photographs and the original supplier product URL will be confirmed before this listing moves beyond its reference state. The 15% IndoniseaMade sourcing and administration fee that appears at enquiry stage is calculated against the current reference price and will be recalculated against the confirmed supplier quotation once available.',
    spec: [{ label: 'Length', value: '90 cm' }],
    price_by_locale: {
      // Original seller price = IDR 35,000 (Indonesian supplier
      // reference). English-locale display uses an indicative GBP
      // figure at the ~20,000:1 rate consistent with mock-01's
      // IDR 9,600,000 ↔ GBP 480.00 pairing. `price_basis:
      // 'indicative_reference'` + `price_note` keep the caveat
      // visible on the card. A live rate service (Workstream C
      // Phase 1) will replace this frozen indicative when authorised.
      en: { minor: 175, currency: 'GBP' },
      id: { minor: 35_000, currency: 'IDR' },
    },
    image_urls: [
      '/products/tool-safety-lanyard-90.png',
      '/products/tool-safety-lanyard-90-cord-webbing.png',
    ],
    stock_status: 'made_to_order',
    is_mock: true,
    price_basis: 'indicative_reference',
    price_note:
      'Suggested reference price · Final price subject to supplier quotation.',
    video: null,
    tags: [
      'tool safety lanyard',
      'elastic paracord lanyard',
      '90cm lanyard',
      'industrial lanyard',
      'tool tether',
      'webbing lanyard',
    ],
    // Seller has not yet declared condition and no supplier has confirmed
    // a stock quantity. Per the mock-values-as-facts doctrine both fields
    // stay null until the seller submits + a supplier confirms — the UI
    // renders "Awaiting supplier confirmation" rather than a seeded number.
    condition: null,
    stock: {
      basis: 'awaiting_supplier_confirmation',
      count: null,
    },
    // Round directory-carousel profile image not yet supplied by owner.
    // When provided it will be saved to
    // /public/products/tool-safety-lanyard-90-profile.png (square source,
    // rendered as a circle).
    profile_image_url: null,
    // No seller PDF catalogue yet. When a seller uploads one, this field
    // becomes a `{ url, download_price_minor, download_price_currency }`
    // record and the "View Catalogue" entry becomes visible on the card.
    catalogue_pdf: null,
  },

  // Demo listing proving the variant picker. Direct owner command
  // 2026-12-12 — carries the belt_cm size template (11 sizes between
  // 70cm and 120cm). Price shown on the card is the parent product
  // price; selecting a specific belt size on the product page activates
  // a per-size qty stepper and creates one cart line per selected size.
  // Stock figures on individual variants use the seller_declared basis
  // so the UI renders the soft stock warning when qty exceeds the
  // declared count (buyer-facing copy doctrine — never block).
  {
    id: 'demo-belt-genuine-leather',
    db_id: '33333333-3333-3333-3333-000000000003',
    name: 'Demo Belt — Full-Grain Leather (variants demo)',
    sku: 'IM-DEMO-BELT-01',
    category_slug: 'fashion-and-leather',
    faqs: [
      {
        question: 'What type of leather is used for the belt?',
        answer:
          'Full-grain leather. All material values on this demonstration listing are indicative until the workshop confirms the final specification.',
      },
      {
        question: 'How wide is the belt?',
        answer: 'Indicative width is 3.5 cm.',
      },
      {
        question: 'What is the buckle made of?',
        answer: 'Brushed stainless steel (indicative).',
      },
      {
        question: 'Where is the belt made?',
        answer:
          'In a workshop in Yogyakarta, Indonesia. Workshop-level confirmation is pending.',
      },
      {
        question: 'How long does production take?',
        answer:
          'Indicative lead-time is 3 to 4 weeks from order confirmation.',
      },
      {
        question: 'What belt sizes are available?',
        answer:
          'Sizes from 70 cm to 120 cm in 5 cm increments. Individual size availability is set at the variant level.',
      },
    ],
    seller_number: 99,
    supplier: {
      id: 'sup-pending-demo-belt',
      slug: 'pending-supplier-confirmation',
      display_name: 'Pending supplier confirmation',
      city: '—',
      region: '—',
      country: 'Indonesia',
    },
    short_description:
      'Demo product for the variants + per-variant quantity picker. Select one or more sizes below; each size becomes its own enquiry line.',
    long_description:
      'This belt listing exists to prove the variant picker workflow end to end. A buyer may select any combination of sizes (70 cm through 120 cm) and set an individual quantity for each one. On add-to-cart, every selected size is written as its own cart line so the supplier enquiry shows exactly which sizes and quantities the buyer requested. No supplier has been confirmed for this listing — the price is a suggested reference figure only.',
    spec: [
      { label: 'Material', value: 'Full-grain leather (indicative)' },
      { label: 'Width', value: '3.5 cm (indicative)' },
      { label: 'Buckle', value: 'Brushed stainless steel (indicative)' },
      { label: 'Workshop', value: 'Yogyakarta (pending confirmation)' },
      { label: 'Lead-time', value: '3–4 weeks (indicative)' },
    ],
    price_by_locale: {
      // Original seller price = IDR 42,000. Indicative GBP at the
      // ~20,000:1 mock-01 rate. Replaced by live FX under
      // Workstream C Phase 1 when authorised.
      en: { minor: 210, currency: 'GBP' },
      id: { minor: 42_000, currency: 'IDR' },
    },
    image_urls: [mockSvg('BELT', '#2A1F18')],
    stock_status: 'in_stock',
    is_mock: true,
    price_basis: 'indicative_reference',
    price_note:
      'Suggested reference price · Final price subject to supplier quotation.',
    video: null,
    tags: [
      'demo belt',
      'full grain leather belt',
      'indonesian leather',
      'yogyakarta leather',
      'variants demo',
    ],
    condition: null,
    stock: {
      basis: 'seller_declared',
      count: 24,
    },
    profile_image_url: null,
    catalogue_pdf: null,
    variants: {
      label: 'Size (cm)',
      template_key: 'belt_cm',
      rows: [
        { id: 'belt-70', name: '70', axis: 'size', stock_count: 2, stock_basis: 'seller_declared' },
        { id: 'belt-75', name: '75', axis: 'size', stock_count: 3, stock_basis: 'seller_declared' },
        { id: 'belt-80', name: '80', axis: 'size', stock_count: 4, stock_basis: 'seller_declared' },
        { id: 'belt-85', name: '85', axis: 'size', stock_count: 5, stock_basis: 'seller_declared' },
        { id: 'belt-90', name: '90', axis: 'size', stock_count: 4, stock_basis: 'seller_declared' },
        { id: 'belt-95', name: '95', axis: 'size', stock_count: 3, stock_basis: 'seller_declared' },
        { id: 'belt-100', name: '100', axis: 'size', stock_count: 2, stock_basis: 'seller_declared' },
        { id: 'belt-105', name: '105', axis: 'size', stock_count: 1, stock_basis: 'seller_declared' },
        { id: 'belt-110', name: '110', axis: 'size', stock_count: 0, stock_basis: 'seller_declared' },
        { id: 'belt-115', name: '115', axis: 'size', stock_count: 0, stock_basis: 'seller_declared' },
        { id: 'belt-120', name: '120', axis: 'size', stock_count: 0, stock_basis: 'seller_declared' },
      ],
    },
  },

  // ZENTOR ZT2511X — Tool Storage Bag.
  //
  // Research-register entry added 2026-12-12. Publication status per
  // owner brief: RESEARCH ONLY — NOT APPROVED FOR LIVE DIRECTORY
  // PUBLICATION. The page-level `robots: { index: false, follow: false }`
  // on `find-products/[productId]/page.tsx` already enforces that at
  // the HTTP level; this comment records the status in the data source.
  //
  // Variants updated 2026-12-12 per owner-supplied marketplace research:
  // the six configurations are confirmed as three sizes × two accessory
  // options (bag only, bag with strap) at the prices listed below. No
  // longer "pending supplier confirmation" on the variant count — the
  // six-variant layout is now established.
  //
  // Prices remain `price_basis: 'indicative_reference'` because the
  // figures are observed marketplace values, not a direct wholesale /
  // supplier quotation. `price_note` carries the plain-English range
  // (Rp 52,000 – Rp 127,000) onto the card + page.
  //
  // Unconfirmed spec fields carry the INTERNAL signal string
  // "Supplier confirmation required" so the research + verification
  // workload remains trackable in the catalogue. The customer-facing
  // render layer (`toCustomerSpecValue` in lib/im-cart/spec-display.ts)
  // translates every internal missing-signal phrase to `----` before it
  // reaches the product page — owner presentation rule sealed
  // 2026-12-13. No fabricated dimensions, weight, closure, colours.
  //
  // Primary image updated to the owner-supplied product photograph at
  // /products/zentor-zt2511x-tool-storage-bag.png (source: owner's
  // Pictures\BAG1.png, 2026-12-12).
  {
    id: 'zentor-zt2511x-tool-storage-bag',
    db_id: '33333333-3333-3333-3333-000000000004',
    name: 'ZENTOR ZT2511X Single-Layer Six-Pocket Tool Storage Bag',
    sku: 'IM-ZENTOR-ZT2511X',
    category_slug: 'workshop-and-tools',
    faqs: [
      {
        question: 'What tools can this bag hold?',
        answer:
          'The ZT2511X is designed for carrying and organising hand tools and general workshop accessories. Exact capacity depends on the selected size.',
      },
      {
        question: 'Does it come with a shoulder strap?',
        answer:
          'The bag is listed in two configurations: bag only, and bag plus strap. The shoulder strap is included in the latter configuration.',
      },
      {
        question: 'Is the bag waterproof?',
        answer: 'Waterproof performance has not been confirmed.',
      },
      {
        question: 'What sizes are available?',
        answer:
          'Three sizes are listed: 13-inch, 16-inch and 18-inch. Each size is available as bag only or bag plus strap.',
      },
      {
        question: 'Can the bag carry heavy tools?',
        answer: 'Maximum load capacity has not been verified.',
      },
      {
        question: 'How many pockets does the bag have?',
        answer:
          'The ZT2511X is a single-layer bag with six pockets to help separate and organise tools.',
      },
    ],
    seller_number: 57,
    // Admin-seeded supplier → verified by definition under the sealed
    // doctrine 2026-12-12: "All suppliers that we add are confirmed
    // suppliers." No fabricated company name — the display name reads
    // "Verified supplier" until a seller account is attached.
    supplier: {
      id: 'sup-zentor-zt2511x',
      slug: 'zentor-admin-added',
      display_name: 'Verified supplier',
      city: '—',
      region: '—',
      country: 'Indonesia',
      verified: true,
    },
    short_description:
      'Practical single-layer tool storage bag with six pockets for hand tools and workshop accessories. Suggested reference price · Final price subject to supplier quotation.',
    long_description:
      'The ZENTOR ZT2511X is a practical tool storage bag designed to organise and carry hand tools, maintenance equipment and general workshop accessories. Its single-layer construction features six pockets to help separate and organise tools, and the product is offered in three stated sizes (13-inch, 16-inch and 18-inch) with a choice of bag-only or bag-plus-strap configurations — six SKUs in total. The seller description identifies reinforced polyester fabric. It is suitable for general tool storage and transport by tradespeople, maintenance technicians and DIY users. The prices shown are indicative Indonesian marketplace references, not a supplier or wholesale quotation — the final figures will be confirmed by the supplier at enquiry.',
    spec: [
      { label: 'Brand', value: 'ZENTOR' },
      { label: 'Model', value: 'ZT2511X' },
      { label: 'Product type', value: 'Tool storage bag' },
      { label: 'Construction', value: 'Single layer' },
      { label: 'Pocket count', value: '6' },
      { label: 'Available sizes', value: '13", 16", 18"' },
      { label: 'Accessory options', value: 'Bag only · Bag + strap' },
      // Direct spec row — specs chart never carries seller-attribution
      // wording (sealed 2026-12-13). Attribution/provenance is tracked
      // in internal research records, not on the customer-facing chart.
      { label: 'Material', value: 'Reinforced polyester' },
      { label: 'Carrying style', value: 'Supplier confirmation required' },
      { label: 'Colour options', value: 'Supplier confirmation required' },
      { label: 'Closure type', value: 'Supplier confirmation required' },
      { label: 'Empty product weight', value: 'Supplier confirmation required' },
      { label: 'External dimensions', value: 'Supplier confirmation required' },
      { label: 'Load capacity', value: 'Supplier confirmation required' },
      // Country of manufacture is ALWAYS Indonesia on IndoniseaMade —
      // the platform's identity is Indonesian-made sourcing. Sealed
      // 2026-12-13. This value is a platform constant, not a
      // supplier-confirmation field.
      { label: 'Country of manufacture', value: 'Indonesia' },
    ],
    // Parent price anchors to the lowest observed variant (13" bag only)
    // so the directory card shows the entry-point figure. Each variant
    // row below carries its own `price_minor_override`.
    price_by_locale: {
      // Original seller price = IDR 52,000. Indicative GBP at the
      // ~20,000:1 mock-01 rate. Replaced by live FX under
      // Workstream C Phase 1 when authorised. The variant-row
      // `price_minor_override` values remain IDR and will be
      // converted by the same service at that time.
      en: { minor: 260, currency: 'GBP' },
      id: { minor: 52_000, currency: 'IDR' },
    },
    image_urls: [
      '/products/zentor-zt2511x-tool-storage-bag.png',
      '/products/zentor-zt2511x-tool-storage-bag-2.png',
      '/products/zentor-zt2511x-tool-storage-bag-3.png',
    ],
    // Admin-seeded stock figure (sealed 2026-12-12). Declared as
    // seller_declared because the admin acting on behalf of the supplier
    // is the authority for ZENTOR within the IndoniseaMade directory
    // (admin-added supplier doctrine). Count = 167 units.
    stock_status: 'in_stock',
    is_mock: true,
    price_basis: 'indicative_reference',
    price_note:
      'Indicative Indonesian marketplace references (observed Rp 52,000–Rp 127,000 across the six size + accessory variants). Final prices subject to supplier quotation.',
    // Owner-supplied product video (2026-12-13). 15-second silent clip
    // (no audio track) placed in `public/products/`. Poster thumbnail
    // reuses the hero still so the carousel strip + VideoObject fall
    // back to a brand-consistent image when the video has not yet
    // loaded. Surfaced in the detail-page carousel as an additional
    // media entry and in the SEO payload as a Schema.org `VideoObject`.
    video: {
      url: '/products/zentor-zt2511x-tool-storage-bag.mp4',
      duration_seconds: 15,
      thumbnail_url: '/products/zentor-zt2511x-tool-storage-bag.png',
      caption:
        'ZENTOR ZT2511X single-layer six-pocket tool storage bag — product video (silent, 15 s).',
    },
    tags: [
      'zentor tool bag',
      'zentor zt2511x',
      'tool storage bag',
      'six pocket tool bag',
      'portable tool bag',
      'tradesman tool bag',
    ],
    condition: null,
    // Admin-seeded seller-declared stock (sealed 2026-12-12). Admin is
    // the authority for admin-added ZENTOR entry per the verified-supplier
    // doctrine, so basis is `seller_declared` and count is 167.
    stock: {
      basis: 'seller_declared',
      count: 167,
    },
    profile_image_url: null,
    catalogue_pdf: null,
    // Six confirmed variants (owner-supplied marketplace research
    // 2026-12-12): three sizes × bag-only / bag+strap. Per-variant
    // `price_minor_override` carries the observed per-SKU figures.
    // Per-variant stock is left unset — no seller has confirmed counts.
    // `template_key: null` so the page does NOT render the empty-values
    // size-chart block (axis is now a size + accessory combination,
    // not a plain size scale).
    //
    // `image_url` reuses the parent product photograph for all six
    // variants because they ARE the same physical bag in different size
    // + accessory configurations — truthful reuse under the four-state
    // listing-honesty framework, not fabricated per-variant imagery.
    variants: {
      label: 'Variants',
      template_key: null,
      rows: [
        { id: 'zentor-13-bag',       name: '13 inch · Bag only',    axis: 'size', price_minor_override: 52_000,  image_url: '/products/zentor-zt2511x-tool-storage-bag.png' },
        { id: 'zentor-13-bag-strap', name: '13 inch · Bag + strap', axis: 'size', price_minor_override: 83_000,  image_url: '/products/zentor-zt2511x-tool-storage-bag.png' },
        { id: 'zentor-16-bag',       name: '16 inch · Bag only',    axis: 'size', price_minor_override: 66_000,  image_url: '/products/zentor-zt2511x-tool-storage-bag.png' },
        { id: 'zentor-16-bag-strap', name: '16 inch · Bag + strap', axis: 'size', price_minor_override: 126_000, image_url: '/products/zentor-zt2511x-tool-storage-bag.png' },
        { id: 'zentor-18-bag',       name: '18 inch · Bag only',    axis: 'size', price_minor_override: 78_000,  image_url: '/products/zentor-zt2511x-tool-storage-bag.png' },
        { id: 'zentor-18-bag-strap', name: '18 inch · Bag + strap', axis: 'size', price_minor_override: 127_000, image_url: '/products/zentor-zt2511x-tool-storage-bag.png' },
      ],
    },
  },
];

// ---------------------------------------------------------------------
// Module-load integrity assertions. These run once when the catalogue
// module is first imported (server + client). A violation throws at
// build time or page-render time rather than quietly serving bad data.
// ---------------------------------------------------------------------
const MAX_IMAGES_PER_PRODUCT = 10;
const MAX_VIDEO_DURATION_SECONDS = 30;
const PRODUCT_UUID_RE =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const seenProductDbIds = new Set<string>();

for (const p of IM_MOCK_PRODUCTS) {
  if (!PRODUCT_UUID_RE.test(p.db_id)) {
    throw new Error(
      `[mock-catalogue] Product "${p.id}" has an invalid db_id (${p.db_id}). Expected a UUID matching migration 008.`,
    );
  }
  if (seenProductDbIds.has(p.db_id)) {
    throw new Error(
      `[mock-catalogue] Duplicate db_id (${p.db_id}) across seeded products.`,
    );
  }
  seenProductDbIds.add(p.db_id);
  if (p.image_urls.length > MAX_IMAGES_PER_PRODUCT) {
    throw new Error(
      `[mock-catalogue] Product "${p.id}" has ${p.image_urls.length} images; maximum is ${MAX_IMAGES_PER_PRODUCT}.`,
    );
  }
  if (p.video && p.video.duration_seconds > MAX_VIDEO_DURATION_SECONDS) {
    throw new Error(
      `[mock-catalogue] Product "${p.id}" video duration is ${p.video.duration_seconds}s; maximum is ${MAX_VIDEO_DURATION_SECONDS}s.`,
    );
  }
  if (p.video && p.video.duration_seconds <= 0) {
    throw new Error(
      `[mock-catalogue] Product "${p.id}" video duration must be positive.`,
    );
  }
  if (p.tags.length === 0) {
    throw new Error(
      `[mock-catalogue] Product "${p.id}" must have at least one search tag.`,
    );
  }
  // Category integrity — every product must declare a category_slug so
  // the similar-products carousel has a deterministic bucket. TypeScript
  // enforces this at compile time; the runtime check catches bad JSON
  // imports if the field ever becomes DB-sourced.
  if (!p.category_slug) {
    throw new Error(
      `[mock-catalogue] Product "${p.id}" missing category_slug.`,
    );
  }
  // FAQ integrity — editorial Q&A entries must have non-empty question
  // AND answer. Owner-sealed 2026-12-13: no empty placeholders, no
  // customer identity, no dates. Per-entry schema is enforced here;
  // honesty discipline is enforced at authoring time.
  for (const f of p.faqs) {
    if (!f.question.trim() || !f.answer.trim()) {
      throw new Error(
        `[mock-catalogue] Product "${p.id}" has a FAQ entry with empty question or answer.`,
      );
    }
    // Belt-and-braces: reject any FAQ answer that leaks internal
    // placeholder phrasing banned on customer surfaces (same list as
    // the specs-chart doctrine).
    const loweredAnswer = f.answer.toLowerCase();
    if (
      loweredAnswer.includes('supplier confirmation required') ||
      loweredAnswer.includes('awaiting supplier confirmation')
    ) {
      throw new Error(
        `[mock-catalogue] Product "${p.id}" FAQ answer contains banned internal phrasing: "${f.answer}". Rephrase editorially (e.g. "has not been confirmed").`,
      );
    }
  }
  // Stock integrity — a numeric count is REQUIRED for seller_declared and
  // independently_verified basis; count MUST be null for the awaiting
  // basis. Enforces the mock-values-as-facts doctrine at module load.
  if (
    p.stock.basis === 'awaiting_supplier_confirmation' &&
    p.stock.count !== null
  ) {
    throw new Error(
      `[mock-catalogue] Product "${p.id}" has stock.basis awaiting_supplier_confirmation but a non-null count (${p.stock.count}). Count MUST be null until a supplier confirms.`,
    );
  }
  if (
    (p.stock.basis === 'seller_declared' ||
      p.stock.basis === 'independently_verified') &&
    (p.stock.count === null ||
      !Number.isInteger(p.stock.count) ||
      p.stock.count < 0)
  ) {
    throw new Error(
      `[mock-catalogue] Product "${p.id}" has stock.basis ${p.stock.basis} but count is not a non-negative integer (${p.stock.count}).`,
    );
  }
  // Variant integrity — when present, every row must have a non-empty
  // id + name, and per-row stock figures (when set) must be a non-neg
  // integer. Ids within a product must be unique so cart dedupe keys
  // never collide.
  if (p.variants) {
    const seen = new Set<string>();
    for (const r of p.variants.rows) {
      if (!r.id || !r.name) {
        throw new Error(
          `[mock-catalogue] Product "${p.id}" has a variant row with empty id or name.`,
        );
      }
      if (seen.has(r.id)) {
        throw new Error(
          `[mock-catalogue] Product "${p.id}" has duplicate variant id "${r.id}".`,
        );
      }
      seen.add(r.id);
      if (
        r.stock_count !== undefined &&
        r.stock_count !== null &&
        (!Number.isInteger(r.stock_count) || r.stock_count < 0)
      ) {
        throw new Error(
          `[mock-catalogue] Product "${p.id}" variant "${r.id}" has invalid stock_count "${r.stock_count}".`,
        );
      }
    }
  }
  // Catalogue PDF integrity — when present, download price must be a
  // positive integer in minor units.
  if (p.catalogue_pdf) {
    if (
      !Number.isInteger(p.catalogue_pdf.download_price_minor) ||
      p.catalogue_pdf.download_price_minor <= 0
    ) {
      throw new Error(
        `[mock-catalogue] Product "${p.id}" catalogue_pdf.download_price_minor must be a positive integer.`,
      );
    }
  }
}

export function findMockProduct(id: string): ImMockProduct | null {
  return IM_MOCK_PRODUCTS.find((p) => p.id === id) ?? null;
}

/**
 * Similar-products resolver for the product-page carousel.
 *
 * Rules (owner-sealed 2026-12-13 scoped exception):
 *   - Exclude the current product.
 *   - Prioritise products in the same category.
 *   - Fall back to products in other categories so the carousel is
 *     never rendered with a single lonely card.
 *   - Deterministic order — catalogue order preserved within each
 *     bucket; no random shuffle (random order would make the
 *     carousel look like it has "social activity" when it does not).
 *   - Cap at `limit` items.
 *
 * Returns `[]` when the current product id is not found. Callers
 * should hide the carousel when the list is empty.
 */
export function findSimilarMockProducts(
  currentProductId: string,
  limit: number = 8,
): ImMockProduct[] {
  const current = findMockProduct(currentProductId);
  if (!current) return [];
  const others = IM_MOCK_PRODUCTS.filter((p) => p.id !== currentProductId);
  const sameCategory = others.filter(
    (p) => p.category_slug === current.category_slug,
  );
  const otherCategory = others.filter(
    (p) => p.category_slug !== current.category_slug,
  );
  return [...sameCategory, ...otherCategory].slice(0, Math.max(0, limit));
}
