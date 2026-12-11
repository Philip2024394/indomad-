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
export const metadata: Metadata = {
  title: 'Secure Trade · IndonesianMade',
  description:
    'Professional local representation for international buyers sourcing from Indonesia. Transparent process, documented checks, clear responsibility at every stage.',
};

export default function SecureTradePage() {
  return (
    <main className="relative isolate flex min-h-dvh flex-col bg-black pb-24">
      {/* Uniform page-level hero backdrop (h-[90vh] + fade-to-black). */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 top-0 z-0 h-[90vh] overflow-hidden bg-black"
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
        className="pointer-events-none absolute inset-x-0 top-0 z-0 h-[90vh] bg-gradient-to-b from-transparent via-transparent via-70% to-black"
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
