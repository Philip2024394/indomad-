// src/lib/im-cart/mock-catalogue.ts
//
// Hand-authored mock product catalogue for the /find-products listing
// + product-detail prototype. Prices are stored in minor units so the
// shared formatter works identically for GBP (pence) and IDR (whole
// rupiah, flagged as a no-minor-unit currency).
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

export interface ImMockProduct {
  readonly id: string;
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
   *  images per listing, enforced by a module-load assertion below. */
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
    name: 'Mock Dining Table — Natural Teak (demo listing)',
    sku: 'IM-MOCK-001',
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
    name: 'Industrial Tool Safety Lanyard – 90 cm',
    sku: 'IM-LANYARD-90',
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
      // No FX conversion is fabricated. Both locales see the same
      // indicative Indonesian market reference in IDR; the formatter
      // renders it as "Rp 35,000" for en and "Rp 35.000" for id.
      en: { minor: 35_000, currency: 'IDR' },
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
  },
];

// ---------------------------------------------------------------------
// Module-load integrity assertions. These run once when the catalogue
// module is first imported (server + client). A violation throws at
// build time or page-render time rather than quietly serving bad data.
// ---------------------------------------------------------------------
const MAX_IMAGES_PER_PRODUCT = 10;
const MAX_VIDEO_DURATION_SECONDS = 30;

for (const p of IM_MOCK_PRODUCTS) {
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
}

export function findMockProduct(id: string): ImMockProduct | null {
  return IM_MOCK_PRODUCTS.find((p) => p.id === id) ?? null;
}
