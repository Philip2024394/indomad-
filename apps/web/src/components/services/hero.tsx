import Image from 'next/image';
import Link from 'next/link';
import { ArrowRight, ClipboardList } from 'lucide-react';

/**
 * Services hero.
 *
 * Reuses the approved brand photograph (hero-bg.png) as the backdrop so the
 * page keeps brand continuity. No fabricated "IndonesiaMade factory" imagery
 * is used anywhere on this page per Founder brief §9.
 */
export function ServicesHero() {
  return (
    <section
      aria-labelledby="services-hero-heading"
      className="relative isolate w-full overflow-hidden"
    >
      {/* Backdrop photograph — approved brand asset only. */}
      <Image
        src="/brand/hero-bg.png"
        alt=""
        role="presentation"
        fill
        priority
        sizes="100vw"
        className="object-cover object-center"
      />
      {/* Dark shade overlay so the editorial copy reads clearly. */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 bg-gradient-to-br from-black/80 via-black/55 to-black/25"
      />

      <div className="relative z-10 mx-auto flex max-w-container flex-col px-5 pt-24 pb-10 sm:px-8 sm:pt-28 sm:pb-14">
        <p className="text-[0.65rem] font-semibold uppercase tracking-[0.2em] text-brand-gold drop-shadow sm:text-xs">
          From Specification to Shipment
        </p>
        <h1
          id="services-hero-heading"
          className="mt-3 font-bold uppercase leading-[0.95] tracking-tight text-white drop-shadow-[0_2px_10px_rgba(0,0,0,0.7)]"
        >
          <span className="block text-3xl sm:text-5xl">Your Products.</span>
          <span className="mt-1 block text-3xl text-brand-gold sm:text-5xl">
            Sourced, Made and
          </span>
          <span className="mt-1 block text-3xl text-brand-gold sm:text-5xl">
            Shipped from Indonesia.
          </span>
        </h1>

        <p className="mt-5 max-w-[20rem] text-sm leading-relaxed text-white drop-shadow sm:max-w-md sm:text-base">
          From finding the right manufacturer to checking product quality, arranging custom
          production, preparing export documents and coordinating international freight,
          IndonesiaMade helps manage your sourcing journey.
        </p>

        <ul className="mt-6 flex flex-wrap gap-2 text-[0.65rem] font-semibold uppercase tracking-wide sm:text-xs">
          {['Product sourcing', 'Quality control', 'Freight coordination'].map((tag) => (
            <li
              key={tag}
              className="rounded-full border border-brand-gold/60 bg-black/40 px-3 py-1 text-brand-gold"
            >
              {tag}
            </li>
          ))}
        </ul>

        <div className="mt-7 flex flex-col gap-3 sm:flex-row">
          <Link
            href="#core-services"
            className="inline-flex items-center justify-center gap-2 rounded-full bg-brand-gold px-5 py-3 text-xs font-bold uppercase tracking-wide text-brand-navy shadow-lg transition hover:bg-brand-gold-deep focus:outline-none focus:ring-2 focus:ring-brand-gold focus:ring-offset-2 focus:ring-offset-black/20 sm:text-sm"
          >
            Explore our services
            <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </Link>
          <Link
            href="#enquiry"
            className="inline-flex items-center justify-center gap-2 rounded-full border border-white/70 bg-black/30 px-5 py-3 text-xs font-bold uppercase tracking-wide text-white backdrop-blur-sm transition hover:bg-black/50 focus:outline-none focus:ring-2 focus:ring-white sm:text-sm"
          >
            <ClipboardList className="h-4 w-4" aria-hidden="true" />
            Submit your requirements
          </Link>
        </div>
      </div>
    </section>
  );
}
