import Link from 'next/link';
import { ShieldCheck, ArrowRight } from 'lucide-react';
import { ImageSlot } from '@/components/shared/image-slot';

/**
 * Container Supervision hero.
 *
 * Positions the service as premium, independent, buyer-side. Reinforces
 * "European-standard" expectations without claiming regulatory certification
 * (the §5 section on the page explains that distinction).
 */
export function ContainerSupervisionHero() {
  return (
    <section
      aria-labelledby="supervision-hero-heading"
      className="relative isolate w-full overflow-hidden"
    >
      {/* Background slot — admin uploads a real on-site photograph. */}
      <div className="absolute inset-0 -z-10">
        <ImageSlot
          label="Hero backdrop photograph"
          brief="Container being loaded at an Indonesian factory or warehouse — wide landscape framing, workers loading cartons, container doors visible. Dark exposure or shot in natural shade so the overlaid text remains legible. No faces identifiable."
          aspect="h-full"
          assetKey="container-supervision/hero-backdrop.jpg"
          className="h-full w-full rounded-none"
        />
      </div>
      <div
        aria-hidden="true"
        className="absolute inset-0 -z-10 bg-gradient-to-br from-black/85 via-black/60 to-black/40"
      />

      <div className="mx-auto flex max-w-container flex-col px-5 pt-24 pb-10 sm:px-8 sm:pt-28 sm:pb-14">
        <p className="inline-flex items-center gap-2 text-[0.65rem] font-semibold uppercase tracking-[0.2em] text-brand-gold drop-shadow sm:text-xs">
          <ShieldCheck className="h-3.5 w-3.5" aria-hidden="true" />
          IndonesianMade European Quality Standard
        </p>
        <h1
          id="supervision-hero-heading"
          className="mt-3 font-bold uppercase leading-[0.95] tracking-tight text-white drop-shadow-[0_2px_10px_rgba(0,0,0,0.7)]"
        >
          <span className="block text-3xl sm:text-5xl">
            Independent Quality Control.
          </span>
          <span className="mt-1 block text-3xl text-brand-gold sm:text-5xl">
            Professional Container Supervision.
          </span>
          <span className="mt-1 block text-3xl text-brand-gold sm:text-5xl">
            Across Every Indonesian Island.
          </span>
        </h1>

        <p className="mt-5 max-w-[20rem] text-sm leading-relaxed text-white drop-shadow sm:max-w-2xl sm:text-base">
          A premium on-site inspection and container-loading supervision
          service, carried out to European buyer expectations. Independent of
          the supplier, professionally accountable, and available for
          commercial consignments anywhere in the Indonesian archipelago.
        </p>
        <p className="mt-3 max-w-[20rem] text-sm leading-relaxed text-white drop-shadow sm:max-w-2xl sm:text-base">
          We represent the overseas buyer&rsquo;s interests. Local
          relationships, cultural expectations and religious considerations
          are respected &mdash; but they never override the buyer&rsquo;s
          agreed specifications or our inspection requirements.
        </p>

        <div className="mt-7 flex flex-col gap-3 sm:flex-row">
          <Link
            href="#supervision-enquiry"
            className="inline-flex items-center justify-center gap-2 rounded-full bg-brand-gold px-5 py-3 text-xs font-bold uppercase tracking-wide text-brand-navy shadow-lg transition hover:bg-brand-gold-deep focus:outline-none focus:ring-2 focus:ring-brand-gold sm:text-sm"
          >
            <ShieldCheck className="h-4 w-4" aria-hidden="true" />
            Book a supervision
          </Link>
          <Link
            href="#tariff"
            className="inline-flex items-center justify-center gap-2 rounded-full border border-white/70 bg-black/30 px-5 py-3 text-xs font-bold uppercase tracking-wide text-white backdrop-blur-sm transition hover:bg-black/50 focus:outline-none focus:ring-2 focus:ring-white sm:text-sm"
          >
            View the tariff
            <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </Link>
        </div>
      </div>
    </section>
  );
}
