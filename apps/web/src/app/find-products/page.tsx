import type { Metadata } from 'next';
import Image from 'next/image';
import { Search } from 'lucide-react';
import { LandingHeader } from '@/components/landing/header';
import { FooterNav } from '@/components/landing/footer-nav';
import { JsonLd } from '@/components/seo/json-ld';
import { LandscapeListing } from '@/components/products/landscape-listing';
import { SellerDraftsSection } from '@/components/products/seller-drafts-section';
import { getLocale } from '@/i18n/get-locale';
import { createTranslator } from '@/i18n/translate';
import { breadcrumbJsonLd, buildPageMetadata } from '@/lib/seo';
import { getMergedProducts } from '@/lib/im-cart/hq-overrides';

export const dynamic = 'force-dynamic';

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

  // Owner direction 2026-12-14: customer surfaces read through the HQ
  // overrides layer so admin edits (name, images, category, stock, price,
  // is_active) propagate without mutating the sealed catalogue source.
  const mergedProducts = getMergedProducts();

  return (
    <main className="relative flex min-h-dvh flex-col overflow-hidden bg-white pb-24">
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
          {mergedProducts.map((product) => (
            <li key={product.id}>
              <LandscapeListing product={product} locale={locale} />
            </li>
          ))}
        </ul>
        <p className="mt-6 text-[0.68rem] leading-relaxed text-brand-cream/50">
          Showing {mergedProducts.length}{' '}
          {mergedProducts.length === 1 ? 'listing' : 'listings'}. The live
          directory, additional listings, supplier contact, images and pricing
          surfaces are gated on §44 v1.5 sign-off, F49-F55 and Fnew56-Fnew63
          resolution, image-licensing framework, and defamation/PDP counsel
          review. Where a listing shows &ldquo;Suggested reference price&rdquo;,
          the final figure will be confirmed by the supplier at enquiry.
        </p>
      </section>

      {/* Demo-mode seller drafts — client-only, appended after the mock
          catalogue. Renders nothing when the visitor has no local drafts. */}
      <SellerDraftsSection locale={locale} />

      <FooterNav />
    </main>
  );
}
