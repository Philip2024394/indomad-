// src/lib/im-cart/mock-catalogue.ts
//
// Hand-authored mock product catalogue for the /find-products listing
// + product-detail prototype. Prices are stored in minor units so the
// shared formatter works identically for GBP (pence) and IDR (whole
// rupiah, flagged as a no-minor-unit currency).
//
// Explicitly mock — flagged with `is_mock: true` on every entry so a
// future QA sweep can assert that no live listing carries it.

export interface ImMockProduct {
  readonly id: string;
  readonly name: string;
  readonly sku: string;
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
   *  for IDR). Key order matches the i18n registry. */
  readonly price_by_locale: Readonly<
    Record<'en' | 'id', { readonly minor: number; readonly currency: 'GBP' | 'IDR' }>
  >;
  readonly image_urls: ReadonlyArray<string>;
  readonly stock_status: 'in_stock' | 'made_to_order' | 'sold_out';
  readonly is_mock: true;
}

export const IM_MOCK_PRODUCTS: ReadonlyArray<ImMockProduct> = [
  {
    id: 'mock-01',
    name: 'Mock Dining Table — Natural Teak (demo listing)',
    sku: 'IM-MOCK-001',
    supplier: {
      id: 'sup-mock-01',
      slug: 'mock-teak-atelier',
      display_name: 'Mock Teak Atelier (demo supplier)',
      city: 'Jepara',
      region: 'Central Java',
      country: 'Indonesia',
    },
    short_description:
      'Prototype landscape card. Real product copy, dimensions and material spec will be captured per the §9.C supplier classification fields when live listings are authorised.',
    long_description:
      'This is a mock product used only to prove the open-product-listing + product-detail + cart layouts render correctly end to end. The sample copy here is placeholder text — no real supplier has authorised this content for publication. When a live listing is authorised, the product name, description, dimensions, material composition, finish, workshop lead-time and minimum-order quantity will be captured from the supplier under the §9.C supplier-classification framework before publication.',
    spec: [
      { label: 'Material', value: 'Solid teak (indicative)' },
      { label: 'Finish', value: 'Natural oil (indicative)' },
      { label: 'Length', value: '180 cm (indicative)' },
      { label: 'Width', value: '90 cm (indicative)' },
      { label: 'Height', value: '75 cm (indicative)' },
      { label: 'Workshop', value: 'Jepara, Central Java' },
      { label: 'Lead-time', value: 'Confirmed per order (indicative 6–8 weeks)' },
      { label: 'MOQ', value: '1 unit (indicative)' },
    ],
    price_by_locale: {
      en: { minor: 48000, currency: 'GBP' },
      id: { minor: 9_600_000, currency: 'IDR' },
    },
    image_urls: [],
    stock_status: 'made_to_order',
    is_mock: true,
  },
];

export function findMockProduct(id: string): ImMockProduct | null {
  return IM_MOCK_PRODUCTS.find((p) => p.id === id) ?? null;
}
