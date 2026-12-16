import Link from 'next/link';
import type { ImMockProduct } from '@/lib/im-cart/mock-catalogue';
import { categoryLabel } from '@/lib/im-cart/categories';
import { formatProductPrice } from '@/lib/im-cart/format-product-price';
import { effectivePriceBasis } from '@/lib/im-cart/format-product-price';

/**
 * Pinterest-style product tile for the Product Directory masonry grid.
 *
 * Image is the dominant element (image-led layout, PINTEREST build
 * directive §1). Card height varies with image aspect ratio so the
 * masonry flows. Below the image sits a compact meta strip:
 *
 *   1. Product name (max 2 lines)
 *   2. Category chip
 *   3. Short product-specific description (max 2 lines)
 *   4. Price — honest: formatProductPrice() returns:
 *        - "Price on request" for prototype_mock / unconfirmed
 *        - A formatted price for indicative_reference / supplier_confirmed
 *      plus the `price_note` on a smaller line when present (§3 honest
 *      price surface).
 *   5. Status badges when applicable (Supplier-confirmed price, Mock).
 *
 * The whole card is a single <Link> to the product's detail page under
 * /find-products/[productId], keeping crawlers happy (one anchor per
 * card, no nested interactive elements).
 */
export function ProductTile({
  product,
  locale,
}: {
  product: ImMockProduct;
  locale: 'en' | 'id';
  /** Retained in the type for caller compatibility; the visible
   *  "Coming soon" badge was removed 2026-12-14 per owner direction. */
  comingSoon?: boolean;
}) {
  const priceEntry =
    product.price_by_locale[locale] ?? product.price_by_locale.en;
  const bcp47 = locale === 'id' ? 'id-ID' : 'en-GB';
  const priceDisplay = formatProductPrice({
    product,
    priceMinor: priceEntry.minor,
    currency: priceEntry.currency,
    locale: bcp47,
  });

  const basis = effectivePriceBasis(product);
  const heroSrc = product.image_urls[0];

  return (
    <Link
      href={`/find-products/${product.id}`}
      prefetch={false}
      aria-label={product.name}
      className="group relative flex flex-col overflow-hidden rounded-xl border border-white/10 bg-brand-navy-card text-white shadow-md transition hover:-translate-y-0.5 hover:border-brand-gold/60"
    >
      <div className="relative w-full overflow-hidden bg-white">
        {heroSrc ? (
          // Intrinsic sizing keeps the natural aspect ratio — this is
          // what gives the masonry its Pinterest-style variable heights.
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={heroSrc}
            alt=""
            loading="lazy"
            decoding="async"
            className="block h-auto w-full"
          />
        ) : (
          // No image on record → honest placeholder (never fabricate
          // a stock photo). Keeps the card shape consistent.
          <div
            aria-hidden="true"
            className="flex aspect-[4/5] w-full items-center justify-center bg-gradient-to-br from-slate-700/80 to-slate-900 text-center text-[11px] font-semibold uppercase tracking-wider text-brand-gold/80"
          >
            Image pending
          </div>
        )}

        {/* Top-left badge: mock only. "Coming soon" and "Research sample"
            visible labels removed 2026-12-14 per owner direction — the
            underlying is_research_sample and lifecycle=COMING_SOON flags
            remain in the data layer for HQ admin visibility. */}
        <div className="pointer-events-none absolute left-2 top-2 flex flex-col gap-1">
          {product.is_mock ? (
            <span className="rounded bg-black/55 px-1.5 py-0.5 text-[9px] font-semibold uppercase tracking-wide text-white/90">
              Mock
            </span>
          ) : null}
        </div>

        {basis === 'supplier_confirmed' ? (
          <span className="pointer-events-none absolute right-2 top-2 rounded bg-emerald-600/90 px-1.5 py-0.5 text-[9px] font-semibold uppercase tracking-wide text-white shadow">
            Verified price
          </span>
        ) : null}
      </div>

      <div className="flex flex-1 flex-col gap-1 p-2.5 sm:p-3">
        <div className="line-clamp-2 text-[12px] font-semibold leading-snug text-white sm:text-sm">
          {product.name}
        </div>
        <div className="text-[10px] uppercase tracking-wide text-brand-gold/80 sm:text-[11px]">
          {categoryLabel(product.category_slug, locale)}
        </div>
        <p className="line-clamp-2 text-[10px] leading-snug text-white/70 sm:text-[11px]">
          {product.short_description}
        </p>

        <div className="mt-1 flex flex-col">
          <span className="text-[12px] font-bold text-brand-gold sm:text-sm">
            {priceDisplay.text}
          </span>
          {product.price_note ? (
            <span className="text-[9px] italic leading-tight text-white/55 sm:text-[10px]">
              {product.price_note}
            </span>
          ) : null}
        </div>
      </div>
    </Link>
  );
}
