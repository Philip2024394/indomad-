import Link from 'next/link';
import { LandingHeader } from '@/components/landing/header';
import { FooterNav } from '@/components/landing/footer-nav';

export const metadata = { title: 'Global Delivery — IndoniseaMade' };

export default function GlobalDeliveryPage() {
  return (
    <main className="relative flex min-h-dvh flex-col bg-brand-navy pb-24">
      <LandingHeader />
      <section className="mx-auto w-full max-w-container px-4 py-8">
        <h1 className="text-xl font-semibold text-brand-gold">Global Delivery</h1>
        <p className="mt-2 text-sm text-brand-cream/80">
          Suppliers arrange freight on Incoterms agreed with each buyer. IndoniseaMade does not
          guarantee transit times or costs.
        </p>
        <p className="mt-4 rounded-md bg-white/5 p-3 text-xs text-brand-cream/60">
          Placeholder page. Freight-reference tooling and delivery disclaimers are Phase 1
          deliverables and are not implemented in this local foundation.
        </p>
        <Link
          href="/"
          className="mt-6 inline-flex rounded-md bg-brand-gold px-4 py-2 text-sm font-semibold text-brand-navy"
        >
          Back to home
        </Link>
      </section>
      <FooterNav />
    </main>
  );
}
