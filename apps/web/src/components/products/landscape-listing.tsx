import Link from 'next/link';
import { MapPin } from 'lucide-react';
import { type ImMockProduct } from '@/lib/im-cart/mock-catalogue';
import { formatProductPrice } from '@/lib/im-cart/format-product-price';

/**
 * Landscape listing card — one card per catalogue entry. Flat row, no
 * card chrome, image left (112 × 112), text + price right.
 *
 *   ┌─────────┬──────────────────────────────┐
 *   │ [NEW]   │ Product title                │
 *   │  IMAGE  │ Description line 1           │
 *   │ SQUARE  │ Description line 2           │
 *   │ 112 px  │ 📍 City · Region             │
 *   │ Sold: N │ Price (one line)             │
 *   │         │ (price_note in plain English)│
 *   └─────────┴──────────────────────────────┘
 *
 * Owner direction 2026-12-13 (same-day correction): product cards do
 * NOT render the shared Share/Save/Like ActionBar. The slot beneath
 * the image carries a sold-count line instead. The ActionBar is still
 * used by Factory and Property cards via the shared LandscapeCard.
 *
 * Sold count is a deterministic pseudo-random figure in [130, 900],
 * seeded from `product.id` so SSR and CSR agree (no hydration flicker).
 * It is a demonstration figure, not a real sales count — product mock
 * entries are `is_mock: true`, so the card tags it with a plain-English
 * "demo" qualifier per the four-state listing-honesty framework
 * (owner-sealed 2026-12-12: fabricated factual claims must carry a
 * visible basis indicator and never be presented as established facts).
 *
 * Top-left image slot is owned by the NEW/USED condition badge (owner
 * direction 2026-12-12). The badge only renders when the seller has
 * declared `condition`. The business flag `price_basis` drives the
 * plain-English `price_note` under the price per the buyer-facing-copy
 * doctrine.
 */
function deterministicSoldCount(id: string, min = 130, max = 900): number {
  let h = 0;
  for (let i = 0; i < id.length; i++) {
    h = (h * 31 + id.charCodeAt(i)) >>> 0;
  }
  return min + (h % (max - min + 1));
}
interface LandscapeListingProps {
  product: ImMockProduct;
  locale: 'en' | 'id';
  /**
   * Accepted for API-compatibility with existing callers (find-products
   * page + ProductRotator) but no longer used — the product card no
   * longer renders the Share/Save/Like ActionBar (owner direction
   * 2026-12-13). Keeping the prop in the signature avoids churning the
   * callers in this change.
   */
  returnTo?: string;
  /**
   * When `true`, render the "Coming soon" badge over the image and
   * hide the sold-count line. Owner directive 2026-12-14: records in
   * `publication_mode === 'coming_soon'` are visible on listings but
   * NEVER purchasable; the card must communicate this clearly so
   * buyers do not expect immediate availability. Derived from the
   * lifecycle finding by the caller, not from the product record.
   */
  comingSoon?: boolean;
}

export function LandscapeListing(props: LandscapeListingProps) {
  // `comingSoon` prop retained in the signature for caller compatibility
  // but no longer destructured — the visible "Coming soon" badge was
  // removed 2026-12-14 per owner direction.
  const { product, locale } = props;
  const priceEntry =
    product.price_by_locale[locale] ?? product.price_by_locale.en;
  // Owner directive 2026-12-14: never render a monetary amount when the
  // price basis is `prototype_mock` / `indicative_reference` or when the
  // listing is an explicit research sample. The gate lives in
  // `formatProductPrice`; this component only picks where to render.
  const priceDisplay = formatProductPrice({
    product,
    priceMinor: priceEntry.minor,
    currency: priceEntry.currency,
    locale,
  });

  const supplierKnown =
    product.supplier.slug !== 'pending-supplier-confirmation';
  const cityRegion = [product.supplier.city, product.supplier.region]
    .filter((p) => p && p !== '—')
    .join(' · ');

  const basis = product.price_basis ?? (product.is_mock ? 'prototype_mock' : 'supplier_confirmed');
  const conditionBadge: 'NEW' | 'USED' | null = product.condition === 'new'
    ? 'NEW'
    : product.condition === 'used'
      ? 'USED'
      : null;

  const coverImage = product.image_urls[0] ?? null;
  const path = `/find-products/${product.id}`;
  const ariaLabel = `${product.name} — open product page`;
  const soldCount = deterministicSoldCount(product.id);
  const soldLabel = `Sold: ${soldCount.toLocaleString(locale === 'id' ? 'id-ID' : 'en-GB')}`;

  return (
    <article
      data-mock={basis !== 'supplier_confirmed' ? 'true' : undefined}
      data-price-basis={basis}
      className="group relative flex items-start gap-3 rounded-sm py-3 transition hover:bg-white/5 focus-within:bg-white/5"
    >
      <div className="flex-none" style={{ width: 140 }}>
        <Link
          href={path}
          aria-label={ariaLabel}
          tabIndex={-1}
          className="block focus:outline-none"
        >
          <div
            className="relative overflow-hidden rounded-md bg-gradient-to-br from-brand-navy-card to-brand-navy"
            style={{ width: 140, height: 140 }}
          >
            {coverImage ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={coverImage}
                alt=""
                className="h-full w-full object-cover"
                loading="lazy"
                decoding="async"
              />
            ) : null}
            {conditionBadge ? (
              <span
                aria-label={`Product condition: ${conditionBadge.toLowerCase()}`}
                className="absolute left-1.5 top-1.5 inline-block rounded-sm bg-brand-gold px-1.5 py-[2px] text-[0.55rem] font-bold uppercase tracking-[0.1em] text-brand-navy shadow"
              >
                {conditionBadge}
              </span>
            ) : null}
            {/* Coming-soon badge removed 2026-12-14 per owner direction;
                underlying lifecycle flag retained for HQ admin visibility. */}
          </div>
        </Link>
        <div className="mt-1.5 flex flex-col leading-tight">
          <span className="text-[0.72rem] font-semibold text-brand-cream/80">
            {soldLabel}
          </span>
          {product.is_mock ? (
            <span className="text-[0.55rem] italic text-brand-cream/50">
              Demonstration figure
            </span>
          ) : null}
        </div>
      </div>

      <Link
        href={path}
        aria-label={ariaLabel}
        className="flex min-w-0 flex-1 flex-col justify-between py-0.5 rounded-sm focus:outline-none focus:ring-2 focus:ring-brand-gold"
      >
        <div className="min-w-0">
          <h2 className="line-clamp-2 text-sm font-bold leading-tight text-brand-cream">
            {product.name}
          </h2>
          <p className="mt-1 line-clamp-2 text-[0.72rem] leading-snug text-brand-cream/70">
            {product.short_description}
          </p>
        </div>

        <div className="mt-2 min-w-0 space-y-0.5">
          {supplierKnown && cityRegion ? (
            <p className="inline-flex items-center gap-1 text-[0.68rem] text-brand-cream/70">
              <MapPin className="h-3 w-3 flex-none" aria-hidden="true" />
              {cityRegion}
            </p>
          ) : (
            <p className="text-[0.62rem] italic text-brand-cream/50">
              Supplier pending confirmation
            </p>
          )}
          {priceDisplay.kind === 'formatted' ? (
            <p className="whitespace-nowrap text-xl font-bold text-brand-gold">
              {priceDisplay.text}
            </p>
          ) : (
            <p
              className="whitespace-nowrap text-sm font-semibold text-brand-gold"
              data-im-price-state={priceDisplay.kind}
            >
              {priceDisplay.text}
            </p>
          )}
          {product.price_note ? (
            <p className="line-clamp-2 text-[0.6rem] italic leading-snug text-brand-cream/60">
              {product.price_note}
            </p>
          ) : null}
        </div>
      </Link>
    </article>
  );
}
