import { FileText } from 'lucide-react';

/**
 * Request a Personalised Quotation hero.
 *
 * Opens the page with the Founder-stated positioning: every project is
 * different, so IndonesianMade does not publish a fixed service price
 * list. Tone is reassuring and plain-English, framed as an invitation
 * rather than a sales pitch.
 */
export function RequestQuotationHero() {
  return (
    <section
      aria-labelledby="request-quotation-hero-heading"
      className="relative isolate w-full"
    >
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 z-0 bg-gradient-to-br from-black/70 via-black/40 to-black/10"
      />

      <div className="relative z-10 mx-auto flex max-w-container flex-col px-5 pt-24 pb-10 sm:px-8 sm:pt-28 sm:pb-14">
        <p className="inline-flex items-center gap-2 text-[0.65rem] font-semibold uppercase tracking-[0.2em] text-brand-gold drop-shadow sm:text-xs">
          <FileText className="h-3.5 w-3.5" aria-hidden="true" />
          Personalised Quotation
        </p>
        <h1
          id="request-quotation-hero-heading"
          className="mt-3 font-bold uppercase leading-[0.95] tracking-tight text-white drop-shadow-[0_2px_10px_rgba(0,0,0,0.7)]"
        >
          <span className="block text-3xl sm:text-5xl">Request a Personalised</span>
          <span className="mt-1 block text-3xl text-brand-gold sm:text-5xl">Quotation.</span>
        </h1>

        <p className="mt-5 max-w-[20rem] text-sm leading-relaxed text-white drop-shadow sm:max-w-2xl sm:text-base">
          Tell us what you need. We&rsquo;ll work out the right solution with
          you.
        </p>

        <p className="mt-4 max-w-[20rem] text-sm leading-relaxed text-white drop-shadow sm:max-w-2xl sm:text-base">
          Every project is different. The work involved in sourcing one
          product is different from developing a new product, coordinating
          several manufacturers or managing a container shipment. That is
          why IndonesianMade does not publish a fixed service price list.
        </p>
        <p className="mt-3 max-w-[20rem] text-sm leading-relaxed text-white drop-shadow sm:max-w-2xl sm:text-base">
          Instead, we invite you to tell us what you are looking for. We
          will review your requirements, understand the work involved and
          prepare a quotation based on your particular needs.
        </p>
        <p className="mt-3 max-w-[20rem] text-sm leading-relaxed text-white drop-shadow sm:max-w-2xl sm:text-base">
          Whether you are requesting your first sample, sourcing products
          for an online business, developing a retail range or arranging a
          larger commercial shipment, we are here to help you take the next
          step.
        </p>
      </div>
    </section>
  );
}
