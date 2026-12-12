import Link from 'next/link';
import { MapPin } from 'lucide-react';
import { type ImMockProduct } from '@/lib/im-cart/mock-catalogue';
import { formatPrice } from '@/lib/im-cart/format-price';
import { ActionBar } from '@/components/listing-actions/action-bar';
import { SITE_ORIGIN } from '@/lib/seo';

/**
 * Landscape listing card — one card per catalogue entry. Flat row, no
 * card chrome, image left (112 × 112), text + price right.
 *
 *   ┌─────────┬──────────────────────────────┐
 *   │ [NEW]   │ Product title                │
 *   │  IMAGE  │ Description line 1           │
 *   │ SQUARE  │ Description line 2           │
 *   │ 112 px  │ 📍 City · Region             │
 *   │ [S][B][L]│ Price (one line)            │
 *   │         │ (price_note in plain English)│
 *   └─────────┴──────────────────────────────┘
 *
 * Share / Save / Like ActionBar sits directly beneath the image (owner
 * direction 2026-12-13). The ActionBar is NOT wrapped in a Link so its
 * buttons don't bubble into card navigation. Both the image and text
 * columns are themselves Links to the product page; the outer `<article>`
 * carries `focus-within` + `group` styling so hover/focus is unified.
 *
 * Top-left image slot is owned by the NEW/USED condition badge (owner
 * direction 2026-12-12). The badge only renders when the seller has
 * declared `condition`. The business flag `price_basis` drives the
 * plain-English `price_note` under the price per the buyer-facing-copy
 * doctrine.
 */
export function LandscapeListing({
  product,
  locale,
  returnTo,
}: {
  product: ImMockProduct;
  locale: 'en' | 'id';
  returnTo?: string;
}) {
  const priceEntry =
    product.price_by_locale[locale] ?? product.price_by_locale.en;
  const priceLabel = formatPrice({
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
  const canonicalUrl = `${SITE_ORIGIN}${path}`;
  const ariaLabel = `${product.name} — open product page`;

  return (
    <article
      data-mock={basis !== 'supplier_confirmed' ? 'true' : undefined}
      data-price-basis={basis}
      className="group relative flex items-start gap-3 rounded-sm py-3 transition hover:bg-white/5 focus-within:bg-white/5"
    >
      <div className="flex-none" style={{ width: 112 }}>
        <Link
          href={path}
          aria-label={ariaLabel}
          tabIndex={-1}
          className="block focus:outline-none"
        >
          <div
            className="relative overflow-hidden rounded-md bg-gradient-to-br from-brand-navy-card to-brand-navy"
            style={{ width: 112, height: 112 }}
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
          </div>
        </Link>
        <div className="mt-1.5">
          <ActionBar
            listingId={product.db_id}
            canonicalUrl={canonicalUrl}
            title={product.name}
            description={product.short_description}
            returnTo={returnTo ?? path}
            locale={locale}
          />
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
          <p className="whitespace-nowrap text-sm font-bold text-brand-gold">
            {priceLabel}
          </p>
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
