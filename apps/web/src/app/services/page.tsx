import type { Metadata } from 'next';
import Image from 'next/image';
import { LandingHeader } from '@/components/landing/header';
import { FooterNav } from '@/components/landing/footer-nav';
import { ServicesHero } from '@/components/services/hero';
import { SourcingJourney } from '@/components/services/journey';
import { CoreServices } from '@/components/services/core-services';
import { AdditionalServices } from '@/components/services/additional-services';
import { ServicesEnquiry } from '@/components/services/enquiry';
import { ServicesTrust } from '@/components/services/trust';
import { ServicesFAQ } from '@/components/services/faq';

/**
 * Services page (Founder brief).
 *
 * Composition only — the premium look-and-feel lives inside each component.
 * No fabricated factory imagery, no invented stats, no unsigned commercial
 * promises. Enquiry submission routes to the dev-only API endpoint that
 * returns 503 in production.
 */
export const metadata: Metadata = {
  title: 'Services · IndonesianMade',
  description:
    'Sourcing, custom production, quality control, packaging, export documentation and freight coordination — managed from brief to shipment.',
};

export default function ServicesPage() {
  return (
    <main className="relative isolate flex min-h-dvh flex-col bg-black pb-24">
      {/* Uniform page-level hero backdrop (h-[90vh] + fade-to-black).
          Same pattern used on every page so the fade lands at the same
          place regardless of which page the visitor is on. */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 top-0 z-0 h-[90vh] overflow-hidden bg-black"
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
        className="pointer-events-none absolute inset-x-0 top-0 z-0 h-[90vh] bg-gradient-to-b from-transparent via-transparent via-70% to-black"
      />

      <LandingHeader />
      <ServicesHero />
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
