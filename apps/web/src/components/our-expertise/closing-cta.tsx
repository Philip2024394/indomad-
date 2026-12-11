import Link from 'next/link';
import { Mail, ArrowRight } from 'lucide-react';

/**
 * Closing tagline + contact CTA.
 *
 * Brings the page back to the brief's closing statement: "Indonesian
 * Manufacturing Expertise. International Buyer Expectations." Mirrors the
 * services-enquiry wording to keep the site-wide language consistent and
 * avoids overclaiming ("make informed decisions", not "guaranteed success").
 */
export function OurExpertiseClosing() {
  return (
    <section
      id="expertise-contact"
      aria-labelledby="our-expertise-closing-heading"
      className="relative mx-auto w-full max-w-container px-5 py-12 sm:px-8"
    >
      <div className="relative overflow-hidden rounded-3xl border border-brand-gold/40 bg-gradient-to-br from-brand-gold/15 via-brand-gold/5 to-transparent p-6 sm:p-10">
        <p className="text-[0.65rem] font-bold uppercase tracking-[0.2em] text-brand-gold">
          IndonesianMade
        </p>
        <h2
          id="our-expertise-closing-heading"
          className="mt-2 text-2xl font-bold leading-tight text-white sm:text-3xl"
        >
          Indonesian Manufacturing Expertise.
          <span className="mt-1 block text-brand-gold">International Buyer Expectations.</span>
        </h2>
        <p className="mt-4 max-w-3xl text-sm leading-relaxed text-neutral-100 sm:text-base">
          Whether you are sourcing one product, developing a private-label
          range, commissioning furniture, purchasing garments or arranging a
          full container shipment, we want to help you make informed
          decisions.
        </p>
        <p className="mt-3 max-w-3xl text-sm italic leading-relaxed text-brand-gold sm:text-base">
          Your requirements come first. Our expertise supports your
          investment.
        </p>

        <div className="mt-6 flex flex-col gap-3 sm:flex-row">
          <Link
            href="/services#enquiry"
            className="inline-flex items-center justify-center gap-2 rounded-full bg-brand-gold px-5 py-3 text-xs font-bold uppercase tracking-wide text-brand-navy shadow-lg transition hover:bg-brand-gold-deep focus:outline-none focus:ring-2 focus:ring-brand-gold sm:text-sm"
          >
            <Mail className="h-4 w-4" aria-hidden="true" />
            Discuss your project
            <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </Link>
          <Link
            href="/container-supervision#supervision-enquiry"
            className="inline-flex items-center justify-center gap-2 rounded-full border border-white/70 bg-black/30 px-5 py-3 text-xs font-bold uppercase tracking-wide text-white backdrop-blur-sm transition hover:bg-black/50 focus:outline-none focus:ring-2 focus:ring-white sm:text-sm"
          >
            Book a container supervision
          </Link>
        </div>
      </div>
    </section>
  );
}
