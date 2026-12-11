import Link from 'next/link';
import { Handshake, ArrowRight } from 'lucide-react';

/**
 * Who We Are closing CTA.
 *
 * Final identity statement + two routes: discuss a sourcing requirement
 * (primary) or read about Secure Trade representation (secondary).
 */
export function WhoWeAreClosing() {
  return (
    <section
      aria-labelledby="who-we-are-closing-heading"
      className="relative mx-auto w-full max-w-container px-5 py-14 sm:px-8"
    >
      <div className="rounded-2xl border border-brand-gold/40 bg-gradient-to-br from-brand-navy via-brand-card-dark to-brand-card-dark p-6 shadow-xl sm:p-10">
        <p className="text-[0.65rem] font-semibold uppercase tracking-[0.2em] text-brand-gold">
          IndonesianMade
        </p>
        <h2
          id="who-we-are-closing-heading"
          className="mt-2 text-2xl font-bold leading-tight text-white sm:text-4xl"
        >
          Local representation.
          <span className="mt-1 block text-brand-gold">
            Manufacturing understanding. International ambition.
          </span>
        </h2>
        <p className="mt-3 max-w-2xl text-sm leading-relaxed text-neutral-200 sm:text-base">
          The people behind IndonesianMade are the reason we can represent an
          international buyer&rsquo;s interests in Indonesia. If you are
          considering sourcing from here, we would be happy to discuss what
          you need and how we would approach it.
        </p>

        <div className="mt-6 flex flex-col gap-3 sm:flex-row">
          <Link
            href="/request-quotation"
            className="inline-flex items-center justify-center gap-2 rounded-full bg-brand-gold px-5 py-3 text-xs font-bold uppercase tracking-wide text-brand-navy shadow-lg transition hover:bg-brand-gold-deep focus:outline-none focus:ring-2 focus:ring-brand-gold focus:ring-offset-2 focus:ring-offset-black/20 sm:text-sm"
          >
            <Handshake className="h-4 w-4" aria-hidden="true" />
            Discuss a Sourcing Requirement
          </Link>
          <Link
            href="/secure-trade"
            className="inline-flex items-center justify-center gap-2 rounded-full border border-white/70 bg-black/30 px-5 py-3 text-xs font-bold uppercase tracking-wide text-white backdrop-blur-sm transition hover:bg-black/50 focus:outline-none focus:ring-2 focus:ring-white sm:text-sm"
          >
            How We Represent Buyers
            <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </Link>
        </div>
      </div>
    </section>
  );
}
