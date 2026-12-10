import type { Metadata } from 'next';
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
  title: 'Services · IndonesiaMade',
  description:
    'Sourcing, custom production, quality control, packaging, export documentation and freight coordination — managed from brief to shipment.',
};

export default function ServicesPage() {
  return (
    <main className="relative isolate flex min-h-dvh flex-col bg-brand-navy pb-24">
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
