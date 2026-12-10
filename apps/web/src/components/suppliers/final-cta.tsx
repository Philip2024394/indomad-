import Link from 'next/link';
import { Search, Factory } from 'lucide-react';

/**
 * Final dual CTA (brief §8). Buyers path first, supplier path second.
 */
export function SuppliersFinalCta() {
  return (
    <section
      aria-labelledby="final-cta-heading"
      className="relative mx-auto w-full max-w-container px-5 py-14 sm:px-8"
    >
      <div className="rounded-2xl border border-brand-gold/40 bg-gradient-to-br from-brand-navy via-brand-card-dark to-brand-card-dark p-6 shadow-xl sm:p-10">
        <p className="text-[0.65rem] font-semibold uppercase tracking-[0.2em] text-brand-gold">
          Indonesia has more to offer
        </p>
        <h2
          id="final-cta-heading"
          className="mt-2 text-2xl font-bold leading-tight text-white sm:text-4xl"
        >
          Find Your Next Supplier.
        </h2>
        <p className="mt-3 max-w-2xl text-sm leading-relaxed text-neutral-200 sm:text-base">
          Buyers submit an enquiry and we identify suitable Indonesian suppliers
          against the brief. Suppliers register to be considered when a buyer
          enquiry matches their capabilities.
        </p>

        <div className="mt-6 flex flex-col gap-3 sm:flex-row">
          <Link
            href="/services#enquiry"
            className="inline-flex items-center justify-center gap-2 rounded-full bg-brand-gold px-5 py-3 text-xs font-bold uppercase tracking-wide text-brand-navy shadow-lg transition hover:bg-brand-gold-deep focus:outline-none focus:ring-2 focus:ring-brand-gold focus:ring-offset-2 focus:ring-offset-black/20 sm:text-sm"
          >
            <Search className="h-4 w-4" aria-hidden="true" />
            Find Indonesian Suppliers
          </Link>
          <Link
            href="#become-supplier"
            className="inline-flex items-center justify-center gap-2 rounded-full border border-white/70 bg-black/30 px-5 py-3 text-xs font-bold uppercase tracking-wide text-white backdrop-blur-sm transition hover:bg-black/50 focus:outline-none focus:ring-2 focus:ring-white sm:text-sm"
          >
            <Factory className="h-4 w-4" aria-hidden="true" />
            Join as a Supplier
          </Link>
        </div>
      </div>
    </section>
  );
}
