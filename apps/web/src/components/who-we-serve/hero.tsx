import Link from 'next/link';
import { Sprout, ArrowRight } from 'lucide-react';

/**
 * Who We Serve &mdash; hero.
 *
 * Opens with the Founder's chosen headline: "From Your First Sample to
 * Your Next 40-Foot Container." Deliberately welcoming to the smallest
 * buyer (a single jewellery sample) and the largest (a full 40-foot
 * high-cube container) in the same sentence, so neither feels out of
 * place on the page.
 *
 * Preservation rule #1 (Founder): a &pound;30 sample enquiry deserves
 * the same professional communication as a &pound;30,000 container
 * order. This hero codifies that promise in the first paragraph.
 */
export function WhoWeServeHero() {
  return (
    <section
      aria-labelledby="who-we-serve-hero-heading"
      className="relative isolate w-full overflow-hidden"
    >
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 bg-gradient-to-br from-black/80 via-black/55 to-black/25"
      />
      <div className="relative z-10 mx-auto flex max-w-container flex-col px-5 pt-24 pb-10 sm:px-8 sm:pt-28 sm:pb-14">
        <p className="inline-flex items-center gap-2 text-[0.65rem] font-semibold uppercase tracking-[0.2em] text-brand-gold drop-shadow sm:text-xs">
          <Sprout className="h-3.5 w-3.5" aria-hidden="true" />
          Who Is IndonesianMade For?
        </p>
        <h1
          id="who-we-serve-hero-heading"
          className="mt-3 font-bold leading-[0.95] tracking-tight text-white drop-shadow-[0_2px_10px_rgba(0,0,0,0.7)]"
        >
          <span className="block text-3xl sm:text-5xl">From Your First Sample</span>
          <span className="mt-1 block text-3xl text-brand-gold sm:text-5xl">
            to Your Next 40-Foot Container.
          </span>
        </h1>

        <p className="mt-6 max-w-[20rem] text-sm leading-relaxed text-white drop-shadow sm:max-w-2xl sm:text-base">
          Whatever the size of your ambition, you are welcome at
          IndonesianMade. You might be an individual looking for a single
          jewellery sample, an entrepreneur developing your first
          product, an eBay or Amazon seller looking for a reliable
          manufacturer, an established retailer expanding its product
          range, or an international importer purchasing full 40-foot
          high-cube containers.
        </p>

        <p className="mt-4 max-w-[20rem] text-sm font-semibold leading-relaxed text-brand-gold drop-shadow sm:max-w-2xl sm:text-base">
          We cater for all of them.
        </p>

        <p className="mt-4 max-w-[20rem] text-sm leading-relaxed text-white drop-shadow sm:max-w-2xl sm:text-base">
          At IndonesianMade, we believe every successful business starts
          somewhere. The size of your first order does not determine the
          value of your business, and it certainly does not determine
          the attention you deserve.
        </p>

        <p className="mt-5 inline-flex max-w-fit items-center rounded-full border border-brand-gold/50 bg-brand-gold/10 px-3 py-1.5 text-[0.7rem] font-semibold uppercase tracking-wide text-brand-gold">
          You bring the ambition &middot; We help you establish the foundations
        </p>

        <div className="mt-7 flex flex-col gap-3 sm:flex-row">
          <Link
            href="#who-we-work-with"
            className="inline-flex items-center justify-center gap-2 rounded-full bg-brand-gold px-5 py-3 text-xs font-bold uppercase tracking-wide text-brand-navy shadow-lg transition hover:bg-brand-gold-deep focus:outline-none focus:ring-2 focus:ring-brand-gold sm:text-sm"
          >
            See who we work with
            <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </Link>
          <Link
            href="/services#enquiry"
            className="inline-flex items-center justify-center gap-2 rounded-full border border-white/70 bg-black/30 px-5 py-3 text-xs font-bold uppercase tracking-wide text-white backdrop-blur-sm transition hover:bg-black/50 focus:outline-none focus:ring-2 focus:ring-white sm:text-sm"
          >
            Start your enquiry
          </Link>
        </div>
      </div>
    </section>
  );
}
