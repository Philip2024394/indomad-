import Link from 'next/link';
import { LandingHeader } from '@/components/landing/header';
import { FooterNav } from '@/components/landing/footer-nav';

export const metadata = { title: 'Secure Trade — IndoniseaMade' };

export default function SecureTradePage() {
  return (
    <main className="relative flex min-h-dvh flex-col bg-brand-navy pb-24">
      <LandingHeader />
      <section className="mx-auto w-full max-w-container px-4 py-8">
        <h1 className="text-xl font-semibold text-brand-gold">Secure Trade</h1>
        <p className="mt-2 text-sm text-brand-cream/80">
          IndoniseaMade does not hold buyer funds or process supplier payments. Buyers transact
          with suppliers directly on agreed Incoterms.
        </p>
        <p className="mt-4 rounded-md bg-white/5 p-3 text-xs text-brand-cream/60">
          Placeholder page. Commercial safeguards (fee invoicing, service-recovery credits,
          zero-fabrication audit) are Phase 1 deliverables and are not implemented here.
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
