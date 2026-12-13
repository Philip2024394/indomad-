import type { Metadata } from 'next';
import Image from 'next/image';
import { LandingHeader } from '@/components/landing/header';
import { FooterNav } from '@/components/landing/footer-nav';
import { SuppliersHero } from '@/components/suppliers/hero';
import { SupplierCategories } from '@/components/suppliers/categories';
import { SupplierSearch } from '@/components/suppliers/search';
import { SupplierDemoCards } from '@/components/suppliers/demo-cards';
import { SuppliersHowWeWork } from '@/components/suppliers/how-we-work';
import { BecomeSupplier } from '@/components/suppliers/become-supplier';
import { SupplierStandards } from '@/components/suppliers/standards';
import { SuppliersFAQ } from '@/components/suppliers/faq';
import { SuppliersFinalCta } from '@/components/suppliers/final-cta';
import { JsonLd } from '@/components/seo/json-ld';
import { getLocale } from '@/i18n/get-locale';
import { createTranslator } from '@/i18n/translate';
import { breadcrumbJsonLd, buildPageMetadata } from '@/lib/seo';

/**
 * Suppliers page (Founder brief).
 *
 * Two-sided: buyers (primary) first via search + categories + demo profile
 * layout, then supplier registration as the secondary conversion journey.
 * No fabricated supplier records are displayed and no verification badge is
 * shown unless backed by completed checks (currently none — so none appear).
 */
export async function generateMetadata(): Promise<Metadata> {
  const locale = await getLocale();
  const t = createTranslator(locale);
  return buildPageMetadata({
    path: '/suppliers',
    title: t('pages.suppliers.title'),
    description: t('pages.suppliers.description'),
    locale,
  });
}

export default async function SuppliersPage() {
  const locale = await getLocale();
  const t = createTranslator(locale);
  const breadcrumbs = breadcrumbJsonLd([
    { name: t('nav.home.label'), path: '/' },
    { name: t('nav.suppliers.label'), path: '/suppliers' },
  ]);
  return (
    <main className="relative isolate flex min-h-dvh flex-col bg-white pb-24 text-neutral-900">
      <JsonLd data={breadcrumbs} />
      {/* Uniform page-level hero backdrop (h-[90vh] + fade-to-white). */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 top-0 z-0 h-[90vh] overflow-hidden bg-white"
      >
        <Image
          src="/brand/suppliers-bg.png"
          alt=""
          role="presentation"
          fill
          priority
          sizes="100vw"
          className="object-cover object-top"
        />
      </div>
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 top-0 z-0 h-[90vh] bg-gradient-to-b from-transparent via-transparent via-70% to-white"
      />

      <LandingHeader />
      <SuppliersHero />
      <SupplierCategories />
      <SupplierSearch />
      <SupplierDemoCards />
      <SuppliersHowWeWork />
      <BecomeSupplier />
      <SupplierStandards />
      <SuppliersFAQ />
      <SuppliersFinalCta />
      <FooterNav />
    </main>
  );
}
