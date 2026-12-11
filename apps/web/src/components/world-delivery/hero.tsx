import Link from 'next/link';
import { PackageSearch, ArrowRight } from 'lucide-react';

/**
 * World Delivery hero.
 *
 * The backdrop photograph lives on the page shell (uniform
 * `h-[90vh]` + fade-to-black) so every page opens at the same hero
 * height; this section only renders a top-left gradient overlay for
 * headline contrast.
 */
export function WorldDeliveryHero() {
  return (
    <section
      aria-labelledby="world-delivery-hero-heading"
      className="relative isolate w-full"
    >
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 z-0 bg-gradient-to-br from-black/70 via-black/35 to-black/10"
      />

      <div className="relative z-10 mx-auto flex max-w-container flex-col px-5 pt-24 pb-10 sm:px-8 sm:pt-28 sm:pb-14">
        <p className="text-[0.65rem] font-semibold uppercase tracking-[0.2em] text-brand-gold drop-shadow sm:text-xs">
          International parcel &middot; Courier &middot; Air freight &middot; Sea freight
        </p>
        <h1
          id="world-delivery-hero-heading"
          className="mt-3 font-bold uppercase leading-[0.95] tracking-tight text-white drop-shadow-[0_2px_10px_rgba(0,0,0,0.7)]"
        >
          <span className="block text-3xl sm:text-5xl">Worldwide Delivery.</span>
          <span className="mt-1 block text-3xl text-brand-gold sm:text-5xl">
            From Indonesia
          </span>
          <span className="mt-1 block text-3xl text-brand-gold sm:text-5xl">
            to Your Door.
          </span>
        </h1>

        <p className="mt-5 max-w-[20rem] text-sm leading-relaxed text-white drop-shadow sm:max-w-xl sm:text-base">
          Whether you are ordering a product sample, a small parcel or a full
          commercial consignment, IndonesianMade can help coordinate suitable
          international delivery arrangements through available postal, courier
          and freight providers.
        </p>
        <p className="mt-3 max-w-[20rem] text-sm leading-relaxed text-white drop-shadow sm:max-w-xl sm:text-base">
          From collection at the supplier to export preparation, freight
          coordination and destination delivery arrangements, we help you
          understand the journey and the costs involved.
        </p>

        <div className="mt-7 flex flex-col gap-3 sm:flex-row">
          <Link
            href="#delivery-enquiry"
            className="inline-flex items-center justify-center gap-2 rounded-full bg-brand-gold px-5 py-3 text-xs font-bold uppercase tracking-wide text-brand-navy shadow-lg transition hover:bg-brand-gold-deep focus:outline-none focus:ring-2 focus:ring-brand-gold focus:ring-offset-2 focus:ring-offset-black/20 sm:text-sm"
          >
            <PackageSearch className="h-4 w-4" aria-hidden="true" />
            Request a Delivery Quote
          </Link>
          <Link
            href="#methods"
            className="inline-flex items-center justify-center gap-2 rounded-full border border-white/70 bg-black/30 px-5 py-3 text-xs font-bold uppercase tracking-wide text-white backdrop-blur-sm transition hover:bg-black/50 focus:outline-none focus:ring-2 focus:ring-white sm:text-sm"
          >
            Explore Delivery Methods
            <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </Link>
        </div>
      </div>
    </section>
  );
}
