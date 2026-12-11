import Link from 'next/link';
import { Mail, ArrowRight, Sprout } from 'lucide-react';

/**
 * Closing CTA &mdash; the Founder's favourite line as the hero of the
 * closing block:
 *
 *   "You bring the ambition. We help you establish the foundations."
 *
 * Paired with a concrete next step (Discuss your project) and a direct
 * link to the services enquiry form so the page converts without
 * forcing a visitor to hunt for the right route.
 */
export function WhoWeServeClosing() {
  return (
    <section
      id="who-we-serve-contact"
      aria-labelledby="who-we-serve-closing-heading"
      className="relative mx-auto w-full max-w-container px-5 py-14 sm:px-8"
    >
      <div className="relative overflow-hidden rounded-3xl border border-brand-gold/40 bg-gradient-to-br from-brand-gold/20 via-brand-gold/8 to-transparent p-6 sm:p-10">
        <p className="inline-flex items-center gap-2 text-[0.65rem] font-bold uppercase tracking-[0.2em] text-brand-gold">
          <Sprout className="h-3.5 w-3.5" aria-hidden="true" />
          IndonesianMade
        </p>
        <h2
          id="who-we-serve-closing-heading"
          className="mt-2 text-2xl font-bold leading-tight text-white sm:text-3xl"
        >
          Your business has to start somewhere.
          <span className="mt-1 block text-brand-gold">Let us help you build it properly.</span>
        </h2>

        <p className="mt-4 max-w-3xl text-sm leading-relaxed text-neutral-100 sm:text-base">
          Whether you are exploring your first Indonesian product or
          managing established international purchasing operations,
          IndonesianMade welcomes the opportunity to work with you.
        </p>
        <p className="mt-3 max-w-3xl text-sm leading-relaxed text-neutral-100 sm:text-base">
          We bring together Indonesian manufacturing knowledge,
          specialist product expertise, supplier coordination,
          quality-control services, OEM packaging support and
          international freight-forwarding capabilities.
        </p>

        <p className="mt-6 text-lg font-bold leading-tight text-white sm:text-xl">
          You bring the ambition.
          <span className="mt-1 block italic text-brand-gold">
            We help you establish the foundations.
          </span>
        </p>

        <p className="mt-6 text-xs italic leading-relaxed text-neutral-300 sm:text-sm">
          From the first seed to a growing international business.
          Start your Indonesian sourcing journey with us today.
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
            href="/our-expertise"
            className="inline-flex items-center justify-center gap-2 rounded-full border border-white/70 bg-black/30 px-5 py-3 text-xs font-bold uppercase tracking-wide text-white backdrop-blur-sm transition hover:bg-black/50 focus:outline-none focus:ring-2 focus:ring-white sm:text-sm"
          >
            See our specialist expertise
          </Link>
        </div>
      </div>
    </section>
  );
}
