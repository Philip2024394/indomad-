import Link from 'next/link';
import { Award, ArrowRight } from 'lucide-react';

/**
 * Our Expertise hero.
 *
 * Positions IndonesianMade as a professional sourcing organisation with
 * specialist knowledge, not a generic sourcing agent forwarding supplier
 * quotes. Deliberately avoids superlative claims ("best in Indonesia") per
 * the brief &mdash; demonstrates credibility through concrete specialist
 * disciplines instead.
 *
 * The photographic backdrop ("Sunset at Indonesia's Global Trade Port")
 * lives on the page shell so it spans header-to-footer; this section
 * only renders a gradient overlay to keep the gold + white text
 * readable on top of it.
 */
export function OurExpertiseHero() {
  return (
    <section
      aria-labelledby="our-expertise-hero-heading"
      className="relative isolate w-full"
    >
      {/* Gradient overlay &mdash; lighter than a traditional hero so the
          sunset trade-port backdrop photograph (set at page level) is
          readable through the top-left where the gold+white headline
          sits. Matches the home-page hero's gradient intensity. */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 z-0 bg-gradient-to-br from-black/70 via-black/35 to-black/10"
      />

      <div className="relative z-10 mx-auto flex max-w-container flex-col px-5 pt-24 pb-10 sm:px-8 sm:pt-28 sm:pb-14">
        <p className="inline-flex items-center gap-2 text-[0.65rem] font-semibold uppercase tracking-[0.2em] text-brand-gold drop-shadow sm:text-xs">
          <Award className="h-3.5 w-3.5" aria-hidden="true" />
          Expertise, Experience &amp; Professional Standards
        </p>
        <h1
          id="our-expertise-hero-heading"
          className="mt-3 font-bold uppercase leading-[0.95] tracking-tight text-white drop-shadow-[0_2px_10px_rgba(0,0,0,0.7)]"
        >
          <span className="block text-3xl sm:text-5xl">Your Trusted Professional Partner</span>
          <span className="mt-1 block text-3xl text-brand-gold sm:text-5xl">
            for Manufacturing &amp; Sourcing
          </span>
          <span className="mt-1 block text-3xl text-brand-gold sm:text-5xl">in Indonesia.</span>
        </h1>

        <p className="mt-5 max-w-[20rem] text-sm leading-relaxed text-white drop-shadow sm:max-w-2xl sm:text-base">
          Finding the right manufacturer is only the beginning. Successful
          international sourcing requires experience, technical knowledge,
          product understanding, manufacturing expertise and professional
          export coordination.
        </p>
        <p className="mt-3 max-w-[20rem] text-sm leading-relaxed text-white drop-shadow sm:max-w-2xl sm:text-base">
          IndonesianMade brings together specialist personnel and experienced
          industry professionals across Indonesia to help international
          buyers source, develop, manufacture, inspect and export products
          with confidence.
        </p>

        <p className="mt-5 inline-flex max-w-fit items-center rounded-full border border-brand-gold/50 bg-brand-gold/10 px-3 py-1.5 text-[0.7rem] font-semibold uppercase tracking-wide text-brand-gold">
          Professional expertise across Indonesia &middot; International buyer standards
        </p>

        <div className="mt-7 flex flex-col gap-3 sm:flex-row">
          <Link
            href="#specialist-expertise"
            className="inline-flex items-center justify-center gap-2 rounded-full bg-brand-gold px-5 py-3 text-xs font-bold uppercase tracking-wide text-brand-navy shadow-lg transition hover:bg-brand-gold-deep focus:outline-none focus:ring-2 focus:ring-brand-gold sm:text-sm"
          >
            See our specialist expertise
            <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </Link>
          <Link
            href="#expertise-contact"
            className="inline-flex items-center justify-center gap-2 rounded-full border border-white/70 bg-black/30 px-5 py-3 text-xs font-bold uppercase tracking-wide text-white backdrop-blur-sm transition hover:bg-black/50 focus:outline-none focus:ring-2 focus:ring-white sm:text-sm"
          >
            Discuss your project
          </Link>
        </div>
      </div>
    </section>
  );
}
