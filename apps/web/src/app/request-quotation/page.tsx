import type { Metadata } from 'next';
import Image from 'next/image';
import { LandingHeader } from '@/components/landing/header';
import { FooterNav } from '@/components/landing/footer-nav';
import { RequestQuotationHero } from '@/components/request-quotation/hero';
import { QuotationForm } from '@/components/request-quotation/quotation-form';
import { ContinuingFromBanner } from '@/components/request-quotation/continuing-from-banner';
import { parseDirection } from '@/components/request-quotation/direction';
import { ProcessSteps } from '@/components/request-quotation/process-steps';
import { Approach } from '@/components/request-quotation/approach';
import { JsonLd } from '@/components/seo/json-ld';
import { getLocale } from '@/i18n/get-locale';
import { createTranslator } from '@/i18n/translate';
import { breadcrumbJsonLd, buildPageMetadata } from '@/lib/seo';

/**
 * Request a Quote page (Founder brief).
 *
 * Opens an interactive quotation flow for every customer type &mdash;
 * first-time sample buyers through to full-container importers. Honours
 * the Founder&rsquo;s stated principles:
 *   - No fixed service price list (every project is different).
 *   - No obligation to accept a quotation.
 *   - Chargeable work only begins after the customer agrees.
 *
 * The submit endpoint is dev-only and returns 503 in production.
 */
export async function generateMetadata(): Promise<Metadata> {
  const locale = await getLocale();
  const t = createTranslator(locale);
  return buildPageMetadata({
    path: '/request-quotation',
    title: t('pages.requestQuotation.title'),
    description: t('pages.requestQuotation.description'),
    locale,
  });
}

export default async function RequestQuotationPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const locale = await getLocale();
  const t = createTranslator(locale);
  const params = await searchParams;
  const direction = parseDirection(params.direction);
  const breadcrumbs = breadcrumbJsonLd([
    { name: t('nav.home.label'), path: '/' },
    { name: t('nav.requestQuote.label'), path: '/request-quotation' },
  ]);
  return (
    <main className="relative isolate flex min-h-dvh flex-col bg-white pb-24">
      <JsonLd data={breadcrumbs} />
      {/* Uniform page-level hero backdrop (h-[90vh] + fade-to-white, 2026-12-13 M). */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 top-0 z-0 h-[90vh] overflow-hidden bg-white"
      >
        <Image
          src="/brand/request-quotation-bg.png"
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
      <RequestQuotationHero />
      <ContinuingFromBanner direction={direction} />
      <QuotationForm direction={direction} />
      <ProcessSteps />
      <Approach />
      <FooterNav />
    </main>
  );
}
