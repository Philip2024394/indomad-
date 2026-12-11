import type { Metadata } from 'next';
import Image from 'next/image';
import { LandingHeader } from '@/components/landing/header';
import { FooterNav } from '@/components/landing/footer-nav';
import { RequestQuotationHero } from '@/components/request-quotation/hero';
import { QuotationForm } from '@/components/request-quotation/quotation-form';
import { ProcessSteps } from '@/components/request-quotation/process-steps';
import { Approach } from '@/components/request-quotation/approach';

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
export const metadata: Metadata = {
  title: 'Request a Quote \u00B7 IndonesianMade',
  description:
    'Tell us what you are looking for and we will prepare a quotation based on your particular needs. No fixed price list; no obligation to accept; no chargeable work begins without your agreement.',
};

export default function RequestQuotationPage() {
  return (
    <main className="relative isolate flex min-h-dvh flex-col bg-black pb-24">
      {/* Uniform page-level hero backdrop (h-[90vh] + fade-to-black). */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 top-0 z-0 h-[90vh] overflow-hidden bg-black"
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
        className="pointer-events-none absolute inset-x-0 top-0 z-0 h-[90vh] bg-gradient-to-b from-transparent via-transparent via-70% to-black"
      />

      <LandingHeader />
      <RequestQuotationHero />
      <QuotationForm />
      <ProcessSteps />
      <Approach />
      <FooterNav />
    </main>
  );
}
