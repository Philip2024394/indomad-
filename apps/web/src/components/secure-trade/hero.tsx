import Link from 'next/link';
import { Handshake, ArrowRight } from 'lucide-react';

/**
 * Secure Trade hero.
 *
 * The backdrop photograph lives on the page shell (uniform
 * `h-[90vh]` + fade-to-black) so every page opens at the same hero
 * height; this section only renders a top-left gradient overlay for
 * headline contrast.
 */
export function SecureTradeHero() {
  return (
    <section
      aria-labelledby="secure-trade-hero-heading"
      className="relative isolate w-full"
    >
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 z-0 bg-gradient-to-br from-black/70 via-black/35 to-black/10"
      />

      <div className="relative z-10 mx-auto flex max-w-container flex-col px-5 pt-24 pb-10 sm:px-8 sm:pt-28 sm:pb-14">
        <p className="text-[0.65rem] font-semibold uppercase tracking-[0.2em] text-brand-gold drop-shadow sm:text-xs">
          Buyer protection &middot; Professional representation &middot; Local trade support
        </p>
        <h1
          id="secure-trade-hero-heading"
          className="mt-3 font-bold uppercase leading-[0.95] tracking-tight text-white drop-shadow-[0_2px_10px_rgba(0,0,0,0.7)]"
        >
          <span className="block text-3xl sm:text-5xl">Your Business.</span>
          <span className="mt-1 block text-3xl text-brand-gold sm:text-5xl">
            Your Interests.
          </span>
          <span className="mt-1 block text-3xl text-brand-gold sm:text-5xl">
            Represented in Indonesia.
          </span>
        </h1>

        <p className="mt-5 max-w-[20rem] text-sm leading-relaxed text-white drop-shadow sm:max-w-xl sm:text-base">
          Sourcing internationally involves more than finding a manufacturer. You need
          to know who you are dealing with, understand local business practices,
          negotiate clearly, establish product requirements, coordinate checks and
          manage the process through to shipment.
        </p>
        <p className="mt-3 max-w-[20rem] text-sm leading-relaxed text-white drop-shadow sm:max-w-xl sm:text-base">
          IndonesianMade provides a local sourcing and trade coordination service
          designed to represent your interests on the ground in Indonesia. You deal
          with one professional point of contact who helps coordinate the people,
          suppliers and services involved in your sourcing journey.
        </p>

        <div className="mt-7 flex flex-col gap-3 sm:flex-row">
          <Link
            href="/services#enquiry"
            className="inline-flex items-center justify-center gap-2 rounded-full bg-brand-gold px-5 py-3 text-xs font-bold uppercase tracking-wide text-brand-navy shadow-lg transition hover:bg-brand-gold-deep focus:outline-none focus:ring-2 focus:ring-brand-gold focus:ring-offset-2 focus:ring-offset-black/20 sm:text-sm"
          >
            <Handshake className="h-4 w-4" aria-hidden="true" />
            Request Professional Representation
          </Link>
          <Link
            href="#how-it-works"
            className="inline-flex items-center justify-center gap-2 rounded-full border border-white/70 bg-black/30 px-5 py-3 text-xs font-bold uppercase tracking-wide text-white backdrop-blur-sm transition hover:bg-black/50 focus:outline-none focus:ring-2 focus:ring-white sm:text-sm"
          >
            How Secure Trade Works
            <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </Link>
        </div>
      </div>
    </section>
  );
}
