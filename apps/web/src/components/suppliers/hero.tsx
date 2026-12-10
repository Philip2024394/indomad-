import Image from 'next/image';
import Link from 'next/link';
import { Search, Factory } from 'lucide-react';

/**
 * Suppliers hero.
 *
 * Reuses the approved brand backdrop (hero-bg.png) — no fabricated factory
 * photography anywhere on this page. Two-sided positioning: buyers first,
 * suppliers second, reflecting the brief's audience priority.
 */
export function SuppliersHero() {
  return (
    <section
      aria-labelledby="suppliers-hero-heading"
      className="relative isolate w-full overflow-hidden"
    >
      <Image
        src="/brand/hero-bg.png"
        alt=""
        role="presentation"
        fill
        priority
        sizes="100vw"
        className="object-cover object-center"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 bg-gradient-to-br from-black/80 via-black/55 to-black/25"
      />

      <div className="relative z-10 mx-auto flex max-w-container flex-col px-5 pt-24 pb-10 sm:px-8 sm:pt-28 sm:pb-14">
        <p className="text-[0.65rem] font-semibold uppercase tracking-[0.2em] text-brand-gold drop-shadow sm:text-xs">
          Supplier directory
        </p>
        <h1
          id="suppliers-hero-heading"
          className="mt-3 font-bold uppercase leading-[0.95] tracking-tight text-white drop-shadow-[0_2px_10px_rgba(0,0,0,0.7)]"
        >
          <span className="block text-3xl sm:text-5xl">Discover Indonesian</span>
          <span className="mt-1 block text-3xl text-brand-gold sm:text-5xl">
            Manufacturers
          </span>
          <span className="mt-1 block text-3xl text-brand-gold sm:text-5xl">
            and Suppliers.
          </span>
        </h1>

        <p className="mt-5 max-w-[20rem] text-sm leading-relaxed text-white drop-shadow sm:max-w-md sm:text-base">
          Connect with Indonesian manufacturers, workshops and product suppliers.
          Explore sourcing opportunities, compare capabilities and find businesses
          that match your product requirements.
        </p>

        <div className="mt-7 flex flex-col gap-3 sm:flex-row">
          <Link
            href="#supplier-search"
            className="inline-flex items-center justify-center gap-2 rounded-full bg-brand-gold px-5 py-3 text-xs font-bold uppercase tracking-wide text-brand-navy shadow-lg transition hover:bg-brand-gold-deep focus:outline-none focus:ring-2 focus:ring-brand-gold focus:ring-offset-2 focus:ring-offset-black/20 sm:text-sm"
          >
            <Search className="h-4 w-4" aria-hidden="true" />
            Find a Supplier
          </Link>
          <Link
            href="#become-supplier"
            className="inline-flex items-center justify-center gap-2 rounded-full border border-white/70 bg-black/30 px-5 py-3 text-xs font-bold uppercase tracking-wide text-white backdrop-blur-sm transition hover:bg-black/50 focus:outline-none focus:ring-2 focus:ring-white sm:text-sm"
          >
            <Factory className="h-4 w-4" aria-hidden="true" />
            Become a Supplier
          </Link>
        </div>
      </div>
    </section>
  );
}
