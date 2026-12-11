import Link from 'next/link';
import { ArrowRight, Handshake } from 'lucide-react';

/**
 * Closing &ldquo;Our approach&rdquo; section + final submit CTA.
 *
 * Carries the Founder-stated positioning: we don&rsquo;t judge projects
 * by initial order size, and a first sample today can be a long-term
 * relationship tomorrow. Ends with a prominent &ldquo;Get my quotation&rdquo;
 * anchor back to the form above.
 */
export function Approach() {
  return (
    <section
      aria-labelledby="quotation-approach-heading"
      className="relative mx-auto w-full max-w-container px-5 py-12 sm:px-8"
    >
      <div className="rounded-2xl border border-brand-card-border bg-brand-card-dark p-6 sm:p-8">
        <p className="inline-flex items-center gap-2 text-[0.65rem] font-semibold uppercase tracking-[0.2em] text-brand-gold">
          <Handshake className="h-3.5 w-3.5" aria-hidden="true" />
          Our approach
        </p>
        <h2
          id="quotation-approach-heading"
          className="mt-3 text-xl font-bold text-white sm:text-2xl"
        >
          Good business begins with understanding the customer.
        </h2>

        <div className="mt-4 space-y-3 text-sm leading-relaxed text-neutral-200">
          <p>
            We do not judge a project by its initial order size, and we do
            not try to fit every customer into the same service package. We
            focus on the requirements, the agreed standards and the work
            needed to deliver the service professionally.
          </p>
          <p>
            A first sample request today may become a long-term business
            relationship tomorrow. We value both.
          </p>
          <p className="text-brand-gold">
            <strong>
              Start with your enquiry. Let&rsquo;s build the right foundations
              together.
            </strong>
          </p>
        </div>

        <div className="mt-6 flex flex-col gap-3 sm:flex-row">
          <Link
            href="#quotation-form"
            className="inline-flex items-center justify-center gap-2 rounded-full bg-brand-gold px-5 py-3 text-xs font-bold uppercase tracking-wide text-brand-navy shadow-lg transition hover:bg-brand-gold-deep focus:outline-none focus:ring-2 focus:ring-brand-gold sm:text-sm"
          >
            Get my quotation
            <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </Link>
        </div>
      </div>
    </section>
  );
}
