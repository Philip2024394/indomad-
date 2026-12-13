import type { Metadata } from 'next';
import Image from 'next/image';
import { LandingHeader } from '@/components/landing/header';
import { FooterNav } from '@/components/landing/footer-nav';
import { ServicesHero } from '@/components/services/hero';
import { CommercialDirections } from '@/components/services/commercial-directions';
import { SourcingJourney } from '@/components/services/journey';
import { CoreServices } from '@/components/services/core-services';
import { AdditionalServices } from '@/components/services/additional-services';
import { ServicesEnquiry } from '@/components/services/enquiry';
import { ServicesTrust } from '@/components/services/trust';
import { ServicesFAQ } from '@/components/services/faq';
import { JsonLd } from '@/components/seo/json-ld';
import { getLocale } from '@/i18n/get-locale';
import { createTranslator } from '@/i18n/translate';
import { breadcrumbJsonLd, buildPageMetadata } from '@/lib/seo';

/**
 * Services page (Founder brief).
 *
 * Composition only — the premium look-and-feel lives inside each component.
 * No fabricated factory imagery, no invented stats, no unsigned commercial
 * promises. Enquiry submission routes to the dev-only API endpoint that
 * returns 503 in production.
 */
export async function generateMetadata(): Promise<Metadata> {
  const locale = await getLocale();
  const t = createTranslator(locale);
  return buildPageMetadata({
    path: '/services',
    title: t('pages.services.title'),
    description: t('pages.services.description'),
    locale,
  });
}

export default async function ServicesPage() {
  const locale = await getLocale();
  const t = createTranslator(locale);
  const breadcrumbs = breadcrumbJsonLd([
    { name: t('nav.home.label'), path: '/' },
    { name: t('nav.services.label'), path: '/services' },
  ]);
  return (
    <main className="relative isolate flex min-h-dvh flex-col bg-white pb-24 text-neutral-900">
      <JsonLd data={breadcrumbs} />
      {/* Uniform page-level hero backdrop (h-[90vh] + fade-to-white).
          Same pattern used on every page so the fade lands at the same
          place regardless of which page the visitor is on. */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 top-0 z-0 h-[90vh] overflow-hidden bg-white"
      >
        <Image
          src="/brand/services-bg.png"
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
      <ServicesHero />
      <CommercialDirections />
      <SourcingJourney />
      <CoreServices />
      <AdditionalServices />
      <ServicesEnquiry />
      <ServicesTrust />
      <ServicesFAQ />
      <FooterNav />
    </main>
  );
}
