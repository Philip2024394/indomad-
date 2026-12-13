import type { Metadata } from 'next';
import { LandingHeader } from '@/components/landing/header';
import { FooterNav } from '@/components/landing/footer-nav';
import { ContainerSupervisionHero } from '@/components/container-supervision/hero';
import { Coverage } from '@/components/container-supervision/coverage';
import { ServiceIncludes } from '@/components/container-supervision/service-includes';
import { QualityStandard } from '@/components/container-supervision/quality-standard';
import { NoCompromise } from '@/components/container-supervision/no-compromise';
import { InspectionReport } from '@/components/container-supervision/report';
import { EuropeanStandardsNote } from '@/components/container-supervision/european-standards-note';
import { Tariff } from '@/components/container-supervision/tariff';
import { SupervisionEnquiry } from '@/components/container-supervision/enquiry';
import { JsonLd } from '@/components/seo/json-ld';
import { getLocale } from '@/i18n/get-locale';
import { createTranslator } from '@/i18n/translate';
import { breadcrumbJsonLd, buildPageMetadata } from '@/lib/seo';

/**
 * Container Supervision page (Founder brief).
 *
 * Premium independent inspection + container-loading supervision service
 * carried out to European buyer expectations, available across all
 * Indonesian islands regardless of project size. Honours the brief's
 * commercial positioning: we represent the overseas buyer, not the
 * supplier, and we do NOT claim regulatory certification authority.
 *
 * The enquiry endpoint is dev-only and returns 503 in production.
 */
export async function generateMetadata(): Promise<Metadata> {
  const locale = await getLocale();
  const t = createTranslator(locale);
  return buildPageMetadata({
    path: '/container-supervision',
    title: t('pages.containerSupervision.title'),
    description: t('pages.containerSupervision.description'),
    locale,
  });
}

export default async function ContainerSupervisionPage() {
  const locale = await getLocale();
  const t = createTranslator(locale);
  const breadcrumbs = breadcrumbJsonLd([
    { name: t('nav.home.label'), path: '/' },
    { name: t('nav.containerSupervision.label'), path: '/container-supervision' },
  ]);
  return (
    <main className="relative isolate flex min-h-dvh flex-col bg-white pb-24 text-neutral-900">
      <JsonLd data={breadcrumbs} />
      <LandingHeader />
      <ContainerSupervisionHero />
      <Coverage />
      <ServiceIncludes />
      <QualityStandard />
      <NoCompromise />
      <InspectionReport />
      <EuropeanStandardsNote />
      <Tariff />
      <SupervisionEnquiry />
      <FooterNav />
    </main>
  );
}
