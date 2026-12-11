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
export const metadata: Metadata = {
  title: 'Container Supervision \u00B7 IndonesianMade European Quality Standard',
  description:
    'Independent container-loading supervision and pre-shipment inspection in Indonesia, carried out to European buyer expectations. Flat-fee tariff, documented evidence, written inspection report.',
};

export default function ContainerSupervisionPage() {
  return (
    <main className="relative isolate flex min-h-dvh flex-col bg-black pb-24">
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
