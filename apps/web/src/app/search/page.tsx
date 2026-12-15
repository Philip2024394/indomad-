import type { Metadata } from 'next';
import Image from 'next/image';
import { LandingHeader } from '@/components/landing/header';
import { FooterNav } from '@/components/landing/footer-nav';
import { SearchCard } from '@/components/landing/search-card';
import { JsonLd } from '@/components/seo/json-ld';
import { getLocale } from '@/i18n/get-locale';
import { createTranslator } from '@/i18n/translate';
import { breadcrumbJsonLd, buildPageMetadata } from '@/lib/seo';
import { getPublicMarqueeItems } from '@/lib/im-cart/public-marquee';

export async function generateMetadata(): Promise<Metadata> {
  const locale = await getLocale();
  return buildPageMetadata({
    path: '/search',
    title: 'Refined Search · IndonesianMade',
    description:
      'Describe what you are sourcing from Indonesia. Upload photographs, specify industry, category, subcategory and additional requirements. IndonesianMade will help you discover suitable Indonesian suppliers.',
    locale,
  });
}

/**
 * /search — the refined-search surface moved off the landing page.
 *
 * Hosts the existing SearchCard component verbatim. No redesign and no
 * new filters in this pass per owner direction 2026-12-12. The landing
 * page now carries the Product Rotator instead of the full form, and
 * the "Refined search" link under that rotator points here.
 */
export default async function SearchPage() {
  const locale = await getLocale();
  const t = createTranslator(locale);
  const breadcrumbs = breadcrumbJsonLd([
    { name: t('nav.home.label'), path: '/' },
    { name: 'Refined search', path: '/search' },
  ]);

  return (
    <main className="relative isolate flex min-h-dvh flex-col bg-white pb-24">
      <JsonLd data={breadcrumbs} />

      {/* Top-of-page backdrop photograph — 2026-12-13 M white flip. */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 top-0 z-0 h-[70vh] overflow-hidden bg-white"
      >
        <Image
          src="/brand/hero-bg.png"
          alt=""
          role="presentation"
          fill
          priority
          sizes="100vw"
          className="object-cover object-top"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 bg-gradient-to-b from-black/25 via-transparent to-transparent"
        />
      </div>
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 top-0 z-0 h-[70vh] bg-gradient-to-b from-transparent via-transparent via-70% to-white"
      />

      <LandingHeader />

      <section className="relative z-10 mx-auto w-full max-w-container px-4 pt-24 sm:pt-28">
        <h1 className="text-xl font-bold text-brand-gold sm:text-2xl">
          Refined search
        </h1>
        <p className="mt-2 text-sm leading-relaxed text-brand-cream/80">
          Describe what you are sourcing from Indonesia. Add reference
          photographs, select the industry and category, and tell us your
          requirements. We&apos;ll help you find suitable Indonesian
          suppliers.
        </p>
      </section>

      <SearchCard marqueeItems={getPublicMarqueeItems()} />

      <FooterNav />
    </main>
  );
}
