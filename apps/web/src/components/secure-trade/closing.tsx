import Link from 'next/link';
import { Handshake, ArrowRight, UserCircle2 } from 'lucide-react';

/**
 * Strong closing section (brief §11).
 *
 * Final buyer CTA block. Primary routes to the services enquiry form so
 * a buyer can act now; secondary routes to the Services page overview.
 */
export function SecureTradeClosing() {
  return (
    <section
      aria-labelledby="closing-heading"
      className="relative mx-auto w-full max-w-container px-5 py-14 sm:px-8"
    >
      <div className="rounded-2xl border border-brand-gold/40 bg-gradient-to-br from-brand-navy via-brand-card-dark to-brand-card-dark p-6 shadow-xl sm:p-10">
        <p className="text-[0.65rem] font-semibold uppercase tracking-[0.2em] text-brand-gold">
          Closing
        </p>
        <h2
          id="closing-heading"
          className="mt-2 text-2xl font-bold leading-tight text-white sm:text-4xl"
        >
          Don&rsquo;t Just Source From Indonesia.
          <span className="mt-1 block text-brand-gold">
            Have Someone Representing Your Interests There.
          </span>
        </h2>
        <p className="mt-3 max-w-2xl text-sm leading-relaxed text-neutral-200 sm:text-base">
          You can search for suppliers from anywhere in the world. The
          difference is having knowledgeable local professionals to help you
          assess opportunities, coordinate the process and represent your
          agreed interests on the ground. Let IndonesianMade help you build the
          right supply relationships in Indonesia.
        </p>

        <div className="mt-6 flex flex-col gap-3 sm:flex-row">
          <Link
            href="/services#enquiry"
            className="inline-flex items-center justify-center gap-2 rounded-full bg-brand-gold px-5 py-3 text-xs font-bold uppercase tracking-wide text-brand-navy shadow-lg transition hover:bg-brand-gold-deep focus:outline-none focus:ring-2 focus:ring-brand-gold focus:ring-offset-2 focus:ring-offset-black/20 sm:text-sm"
          >
            <Handshake className="h-4 w-4" aria-hidden="true" />
            Discuss Your Sourcing Requirements
          </Link>
          <Link
            href="/services"
            className="inline-flex items-center justify-center gap-2 rounded-full border border-white/70 bg-black/30 px-5 py-3 text-xs font-bold uppercase tracking-wide text-white backdrop-blur-sm transition hover:bg-black/50 focus:outline-none focus:ring-2 focus:ring-white sm:text-sm"
          >
            Explore Our Services
            <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </Link>
        </div>

        <p className="mt-6 flex flex-wrap items-center gap-2 text-[0.72rem] leading-relaxed text-neutral-300 sm:text-xs">
          <UserCircle2 className="h-3.5 w-3.5 text-brand-gold" aria-hidden="true" />
          <span>
            Representation is only as credible as the people behind it.{' '}
            <Link
              href="/who-we-are"
              className="font-semibold text-brand-gold underline-offset-2 hover:underline focus:outline-none focus:ring-2 focus:ring-brand-gold"
            >
              Meet the team behind IndonesianMade
            </Link>
            .
          </span>
        </p>
      </div>
    </section>
  );
}
