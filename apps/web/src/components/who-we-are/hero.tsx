import Link from 'next/link';
import { ArrowRight, Users } from 'lucide-react';

/**
 * Who We Are hero.
 *
 * The backdrop photograph lives on the page shell (uniform
 * `h-[90vh]` + fade-to-black) so every page opens at the same hero
 * height; this section only renders a top-left gradient overlay for
 * headline contrast.
 *
 * Positioning (per owner brief 2026-12-11): the differentiator is the
 * *combination* of European manufacturing experience, 15+ years of
 * practical knowledge, ongoing factory investment, and local
 * Indonesian representation. The hero names the combination without
 * claiming superlatives.
 */
export function WhoWeAreHero() {
  return (
    <section
      aria-labelledby="who-we-are-hero-heading"
      className="relative isolate w-full"
    >
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 z-0 bg-gradient-to-br from-black/70 via-black/35 to-black/10"
      />

      <div className="relative z-10 mx-auto flex max-w-container flex-col px-5 pt-24 pb-10 sm:px-8 sm:pt-28 sm:pb-14">
        <p className="text-[0.65rem] font-semibold uppercase tracking-[0.2em] text-brand-gold drop-shadow sm:text-xs">
          Who We Are &middot; People &middot; Experience &middot; Accountability
        </p>
        <h1
          id="who-we-are-hero-heading"
          className="mt-3 font-bold uppercase leading-[0.95] tracking-tight text-white drop-shadow-[0_2px_10px_rgba(0,0,0,0.7)]"
        >
          <span className="block text-3xl sm:text-5xl">The People Behind</span>
          <span className="mt-1 block text-3xl text-brand-gold sm:text-5xl">
            IndonesianMade.
          </span>
        </h1>

        <p className="mt-5 max-w-[20rem] text-sm leading-relaxed text-white drop-shadow sm:max-w-xl sm:text-base">
          Experience, accountability and a commitment to doing things properly.
          International buyers deserve more than a supplier&rsquo;s telephone
          number. They deserve knowledgeable people on the ground who understand
          manufacturing, take responsibility for coordination and recognise the
          importance of every investment made by the customer.
        </p>

        <div className="mt-7 flex flex-col gap-3 sm:flex-row">
          <Link
            href="#founder"
            className="inline-flex items-center justify-center gap-2 rounded-full bg-brand-gold px-5 py-3 text-xs font-bold uppercase tracking-wide text-brand-navy shadow-lg transition hover:bg-brand-gold-deep focus:outline-none focus:ring-2 focus:ring-brand-gold focus:ring-offset-2 focus:ring-offset-black/20 sm:text-sm"
          >
            <Users className="h-4 w-4" aria-hidden="true" />
            Meet the Founder
          </Link>
          <Link
            href="#how-we-work"
            className="inline-flex items-center justify-center gap-2 rounded-full border border-white/70 bg-black/30 px-5 py-3 text-xs font-bold uppercase tracking-wide text-white backdrop-blur-sm transition hover:bg-black/50 focus:outline-none focus:ring-2 focus:ring-white sm:text-sm"
          >
            How We Work
            <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </Link>
        </div>
      </div>
    </section>
  );
}
