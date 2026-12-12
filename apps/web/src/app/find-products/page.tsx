import type { Metadata } from 'next';
import Image from 'next/image';
import Link from 'next/link';
import { Search, MapPin } from 'lucide-react';
import { LandingHeader } from '@/components/landing/header';
import { FooterNav } from '@/components/landing/footer-nav';
import { JsonLd } from '@/components/seo/json-ld';
import { getLocale } from '@/i18n/get-locale';
import { createTranslator } from '@/i18n/translate';
import { breadcrumbJsonLd, buildPageMetadata } from '@/lib/seo';
import {
  IM_MOCK_PRODUCTS,
  type ImMockProduct,
} from '@/lib/im-cart/mock-catalogue';
import { formatPrice } from '@/lib/im-cart/format-price';

export async function generateMetadata(): Promise<Metadata> {
  const locale = await getLocale();
  const t = createTranslator(locale);
  return buildPageMetadata({
    path: '/find-products',
    title: t('pages.findProducts.title'),
    description: t('pages.findProducts.description'),
    locale,
  });
}

/**
 * /find-products — open product listing page.
 *
 * Landscape listing card layout adapted from the nexapp CoverProductCard
 * "landscape" variant (image left 112px square, meta column right, rounded
 * card, subtle backdrop, eyebrow pill). Translated to this app's brand
 * palette (brand.gold / brand.navy / brand.cream) and typography.
 *
 * Product images follow the ImageSlot admin-upload-brief pattern — no
 * fabricated photography.
 *
 * Research-register governance: this page is a layout prototype only. It
 * carries ONE hand-authored mock listing that visibly declares itself a
 * mock (data-mock="true"). No research-register records are published
 * here. No supplier contact information is exposed. The §44.D UX and
 * §44.E route prohibitions are not crossed because nothing on this page
 * is a live supplier contact surface or a paid-tier gate.
 */
export default async function FindProductsPage() {
  const rawLocale = await getLocale();
  // The mock-catalogue price_by_locale only carries 'en' | 'id'. Any
  // other UI locale falls back to the English price entry.
  const locale: 'en' | 'id' = rawLocale === 'id' ? 'id' : 'en';
  const t = createTranslator(rawLocale);
  const breadcrumbs = breadcrumbJsonLd([
    { name: t('nav.home.label'), path: '/' },
    { name: t('footerNav.findProducts'), path: '/find-products' },
  ]);

  return (
    <main className="relative flex min-h-dvh flex-col overflow-hidden bg-brand-navy pb-24">
      <JsonLd data={breadcrumbs} />

      {/* Decorative page background — Futuristic Marketplace Search Scene.
          Covers the top region behind the hero + search + listing, then
          fades into brand-navy so the rest of the page remains legible
          with the existing dark palette. Purely decorative (empty alt). */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 top-0 z-0 h-[85vh] overflow-hidden"
      >
        <Image
          src="/brand/find-products-bg.png"
          alt=""
          fill
          priority
          sizes="100vw"
          className="object-cover object-top"
        />
        {/* Fade overlay — transparent at top, brand-navy at bottom, so
            the image dissolves into the page rather than ending with a
            hard seam. Also dims the midtones slightly so brand-cream /
            brand-gold text keeps its contrast over the busy scene. */}
        <div
          aria-hidden="true"
          className="absolute inset-0 bg-gradient-to-b from-brand-navy/30 via-brand-navy/55 to-brand-navy"
        />
      </div>

      <LandingHeader />

      <section className="relative z-10 mx-auto w-full max-w-container px-4 pt-24 sm:pt-28">
        <h1 className="text-xl font-bold text-brand-gold sm:text-2xl">
          Find Products
        </h1>
        <p className="mt-2 text-sm leading-relaxed text-brand-cream/80">
          Browse open product listings from Indonesian makers, suppliers and
          manufacturers. Every listing is researched and published by our team —
          no supplier-submitted content appears here without evidence review.
        </p>

        {/* Search products field — under header, above the listings.
            Non-functional in this prototype; wiring to a search index is a
            later milestone. */}
        <form
          role="search"
          aria-label="Search products"
          action="/find-products"
          method="get"
          className="mt-5"
        >
          <label htmlFor="products-search" className="sr-only">
            Search products
          </label>
          <div className="relative">
            <Search
              className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-brand-cream/60"
              aria-hidden="true"
            />
            <input
              id="products-search"
              name="q"
              type="search"
              inputMode="search"
              autoComplete="off"
              placeholder="Search products, materials, cities…"
              className="w-full rounded-lg border border-brand-card-border bg-brand-card-input py-2.5 pl-9 pr-3 text-sm text-brand-cream placeholder:text-brand-cream/50 focus:border-brand-gold focus:outline-none focus:ring-2 focus:ring-brand-gold/40"
            />
          </div>
          <p className="mt-2 text-[0.68rem] text-brand-cream/50">
            Mock search field — results not wired in this prototype.
          </p>
        </form>
      </section>

      <section
        aria-label="Open product listings"
        className="relative z-10 mx-auto mt-6 w-full max-w-container px-4"
      >
        <ul className="flex flex-col divide-y divide-brand-card-border/60">
          {IM_MOCK_PRODUCTS.map((product) => (
            <li key={product.id}>
              <LandscapeListing product={product} locale={locale} />
            </li>
          ))}
        </ul>
        <p className="mt-6 text-[0.68rem] leading-relaxed text-brand-cream/50">
          Showing {IM_MOCK_PRODUCTS.length}{' '}
          {IM_MOCK_PRODUCTS.length === 1 ? 'listing' : 'listings'}. The live
          directory, additional listings, supplier contact, images and pricing
          surfaces are gated on §44 v1.5 sign-off, F49-F55 and Fnew56-Fnew63
          resolution, image-licensing framework, and defamation/PDP counsel
          review. Where a listing shows "Suggested reference price", the
          final figure will be confirmed by the supplier at enquiry.
        </p>
      </section>

      <FooterNav />
    </main>
  );
}

/**
 * Landscape listing card — one card per catalogue entry. Flat row, no
 * card chrome, image left (112 × 112), text + price right.
 *
 *   ┌─────────┬──────────────────────────────┐
 *   │ [NEW]   │ Product title                │
 *   │  IMAGE  │ Description line 1           │
 *   │ SQUARE  │ Description line 2           │
 *   │ 112 px  │ 📍 City · Region             │
 *   │         │ Price (one line)             │
 *   │         │ (price_note in plain English)│
 *   └─────────┴──────────────────────────────┘
 *
 * Top-left image slot is now owned by the NEW/USED condition badge
 * (owner direction 2026-12-12 — "Remove the Indicative badge from
 * directory search images. Add a small NEW or USED badge"). The badge
 * only renders when the seller has declared `condition`. The business
 * flag `price_basis` continues to drive the plain-English `price_note`
 * rendered under the price per the buyer-facing-copy doctrine.
 *
 * `data-mock="true"` and `data-price-basis` are retained on the card
 * for QA tooling, but no visible "Mock" or "Indicative" pill is drawn
 * on top of the product image.
 */
function LandscapeListing({
  product,
  locale,
}: {
  product: ImMockProduct;
  locale: 'en' | 'id';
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
  // Image-overlay badge is now the condition (NEW/USED) only — the prior
  // "Indicative" / "Mock" pills have been removed from the hero slot per
  // owner direction 2026-12-12. The underlying `basis` still drives the
  // `price_note` caveat below the price.
  const conditionBadge: 'NEW' | 'USED' | null = product.condition === 'new'
    ? 'NEW'
    : product.condition === 'used'
      ? 'USED'
      : null;

  const coverImage = product.image_urls[0] ?? null;

  return (
    <Link
      href={`/find-products/${product.id}`}
      aria-label={`${product.name} — open product page`}
      data-mock={basis !== 'supplier_confirmed' ? 'true' : undefined}
      data-price-basis={basis}
      className="group flex items-stretch gap-3 rounded-sm py-3 transition hover:bg-white/5 focus:bg-white/5 focus:outline-none focus:ring-2 focus:ring-brand-gold"
    >
      <div
        className="relative flex-none overflow-hidden rounded-md bg-gradient-to-br from-brand-navy-card to-brand-navy"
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

      <div className="flex min-w-0 flex-1 flex-col justify-between py-0.5">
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
      </div>
    </Link>
  );
}
