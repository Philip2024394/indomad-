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
export const metadata: Metadata = {
  title: 'World Delivery · IndonesianMade',
  description:
    'Coordinated international delivery from Indonesia — postal, courier, air freight and sea freight — explained honestly, with every cost category and every party in the chain named.',
};

export default function WorldDeliveryPage() {
  return (
    <main className="relative isolate flex min-h-dvh flex-col bg-black pb-24">
      {/* Uniform page-level hero backdrop (h-[90vh] + fade-to-black). */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 top-0 z-0 h-[90vh] overflow-hidden bg-black"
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
        className="pointer-events-none absolute inset-x-0 top-0 z-0 h-[90vh] bg-gradient-to-b from-transparent via-transparent via-70% to-black"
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
