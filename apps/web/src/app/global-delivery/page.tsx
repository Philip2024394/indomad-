import type { Metadata } from 'next';
import Image from 'next/image';
import { LandingHeader } from '@/components/landing/header';
import { FooterNav } from '@/components/landing/footer-nav';
import { WorldDeliveryHero } from '@/components/world-delivery/hero';
import { WorldDeliveryMethods } from '@/components/world-delivery/methods';
import { CostLayers } from '@/components/world-delivery/cost-layers';
import { HiddenCharges } from '@/components/world-delivery/hidden-charges';
import { WorkedExample } from '@/components/world-delivery/worked-example';
import { CoordinationChain } from '@/components/world-delivery/coordination-chain';
import { DocumentsChecklist } from '@/components/world-delivery/documents';
import { Providers } from '@/components/world-delivery/providers';
import { DeliveryEnquiry } from '@/components/world-delivery/enquiry';
import { WorldDeliveryFAQ } from '@/components/world-delivery/faq';
import { JsonLd } from '@/components/seo/json-ld';
import { getLocale } from '@/i18n/get-locale';
import { createTranslator } from '@/i18n/translate';
import { breadcrumbJsonLd, buildPageMetadata } from '@/lib/seo';

/**
 * World Delivery page (Founder brief).
 *
 * Explains how IndonesianMade coordinates international delivery from
 * Indonesia — from a single sample to a full container consignment — across
 * postal, courier, air-freight and sea-freight routes.
 *
 * Boundaries honoured throughout:
 *  - No claim that IndonesianMade is itself a courier, shipping line,
 *    customs authority or licensed freight forwarder.
 *  - No fabricated freight prices, duty rates, transit times or partner
 *    relationships.
 *  - Named providers (Pos Indonesia, DHL, FedEx, Maersk) are referenced
 *    illustratively, with an explicit no-partnership disclaimer on the
 *    providers section.
 *  - The enquiry endpoint is dev-only and returns 503 in production.
 */
export async function generateMetadata(): Promise<Metadata> {
  const locale = await getLocale();
  const t = createTranslator(locale);
  return buildPageMetadata({
    path: '/global-delivery',
    title: t('pages.globalDelivery.title'),
    description: t('pages.globalDelivery.description'),
    locale,
  });
}

export default async function WorldDeliveryPage() {
  const locale = await getLocale();
  const t = createTranslator(locale);
  const breadcrumbs = breadcrumbJsonLd([
    { name: t('nav.home.label'), path: '/' },
    { name: t('nav.worldDelivery.label'), path: '/global-delivery' },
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
          src="/brand/hero-bg.png"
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
      <WorldDeliveryHero />
      <WorldDeliveryMethods />
      <CostLayers />
      <HiddenCharges />
      <WorkedExample />
      <CoordinationChain />
      <DocumentsChecklist />
      <Providers />
      <DeliveryEnquiry />
      <WorldDeliveryFAQ />
      <FooterNav />
    </main>
  );
}
