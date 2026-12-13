import type { Metadata } from 'next';
import Image from 'next/image';
import { LandingHeader } from '@/components/landing/header';
import { FooterNav } from '@/components/landing/footer-nav';
import { SecureTradeHero } from '@/components/secure-trade/hero';
import { WhyRepresentation } from '@/components/secure-trade/why-representation';
import { LocalPresence } from '@/components/secure-trade/local-presence';
import { SupplyChain } from '@/components/secure-trade/supply-chain';
import { WhatBuyersPayFor } from '@/components/secure-trade/what-buyers-pay-for';
import { SecureTradeProcess } from '@/components/secure-trade/process';
import { Transparency } from '@/components/secure-trade/transparency';
import { CommercialLogic } from '@/components/secure-trade/commercial-logic';
import { CommercialTerms } from '@/components/secure-trade/commercial-terms';
import { SecureTradeClosing } from '@/components/secure-trade/closing';
import { SecureTradeFAQ } from '@/components/secure-trade/faq';
import { JsonLd } from '@/components/seo/json-ld';
import { getLocale } from '@/i18n/get-locale';
import { createTranslator } from '@/i18n/translate';
import { breadcrumbJsonLd, buildPageMetadata } from '@/lib/seo';

/**
 * Secure Trade page (Founder brief).
 *
 * Buyer protection, professional representation and local trade support.
 * The page is premium and persuasive, while remaining honest about the
 * authority, responsibility and protection IndonesianMade can actually
 * provide today. No registration numbers, licences, legal powers or
 * supplier/inspector/freight agreements are claimed. Every verification
 * tier is backed only by the checks that have actually been performed.
 * No dashboard, fund-holding, insurance or guarantee is implied.
 */
export async function generateMetadata(): Promise<Metadata> {
  const locale = await getLocale();
  const t = createTranslator(locale);
  return buildPageMetadata({
    path: '/secure-trade',
    title: t('pages.secureTrade.title'),
    description: t('pages.secureTrade.description'),
    locale,
  });
}

export default async function SecureTradePage() {
  const locale = await getLocale();
  const t = createTranslator(locale);
  const breadcrumbs = breadcrumbJsonLd([
    { name: t('nav.home.label'), path: '/' },
    { name: t('nav.secureTrade.label'), path: '/secure-trade' },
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
          src="/brand/secure-trade-bg.png"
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
      <SecureTradeHero />
      <WhyRepresentation />
      <LocalPresence />
      <SupplyChain />
      <WhatBuyersPayFor />
      <SecureTradeProcess />
      <Transparency />
      <CommercialLogic />
      <CommercialTerms />
      <SecureTradeClosing />
      <SecureTradeFAQ />
      <FooterNav />
    </main>
  );
}
