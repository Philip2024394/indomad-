import { FileText, ClipboardCheck, SearchCheck, Handshake, MessageSquare, Boxes } from 'lucide-react';

/**
 * How IndonesianMade works with suppliers (brief §5).
 *
 * Numbered six-step process. The card at the end makes the registered /
 * information-reviewed / independently-verified distinction explicit, so
 * the reader never assumes every supplier has passed a factory audit.
 */
const STEPS = [
  {
    Icon: FileText,
    title: 'Supplier submits company and product information',
    body: 'Indonesian manufacturers, workshops and traders register with company details, product categories and capability information.',
  },
  {
    Icon: ClipboardCheck,
    title: 'IndonesianMade reviews the submitted information',
    body: 'Submitted details are screened for completeness, plausibility and relevance to international sourcing.',
  },
  {
    Icon: SearchCheck,
    title: 'Capabilities and documents are checked where applicable',
    body: 'Depending on the supplier type and product category, supporting documents and capability evidence are reviewed where available.',
  },
  {
    Icon: Handshake,
    title: 'Suitable suppliers are matched with buyer requirements',
    body: 'When an enquiry fits a supplier\u2019s declared capabilities, IndonesianMade introduces the relevant suppliers for that specific brief.',
  },
  {
    Icon: MessageSquare,
    title: 'Buyers request quotations, samples or production discussions',
    body: 'Buyers compare quotations, review samples where available and discuss specifications, timelines and terms before any commitment.',
  },
  {
    Icon: Boxes,
    title: 'Orders and additional services are coordinated',
    body: 'Once a buyer approves a quotation and specification, IndonesianMade coordinates production, inspection, packaging, documentation and freight according to the agreed arrangement.',
  },
] as const;

export function SuppliersHowWeWork() {
  return (
    <section
      id="how-it-works"
      aria-labelledby="how-we-work-heading"
      className="relative mx-auto w-full max-w-container px-5 py-12 sm:px-8"
    >
      <p className="text-[0.65rem] font-semibold uppercase tracking-[0.2em] text-brand-gold">
        How we work with suppliers
      </p>
      <h2
        id="how-we-work-heading"
        className="mt-2 text-xl font-bold text-white sm:text-2xl"
      >
        From supplier registration to buyer orders.
      </h2>

      <ol className="mt-6 grid grid-cols-1 gap-3 sm:grid-cols-2">
        {STEPS.map(({ Icon, title, body }, idx) => (
          <li
            key={title}
            className="relative overflow-hidden rounded-xl border border-brand-card-border bg-brand-card-dark p-4 sm:p-5"
          >
            <span
              aria-hidden="true"
              className="pointer-events-none absolute -top-3 right-3 select-none text-[4.5rem] font-black leading-none text-brand-gold/10"
            >
              {String(idx + 1).padStart(2, '0')}
            </span>
            <div className="relative flex items-start gap-3">
              <span className="inline-flex h-9 w-9 flex-none items-center justify-center rounded-lg bg-brand-gold/15 text-brand-gold ring-1 ring-brand-gold/40">
                <Icon className="h-4 w-4" aria-hidden="true" />
              </span>
              <div>
                <h3 className="text-sm font-bold text-white">{title}</h3>
                <p className="mt-1 text-xs leading-relaxed text-neutral-300">{body}</p>
              </div>
            </div>
          </li>
        ))}
      </ol>

      {/* Verification-levels disclosure */}
      <div className="mt-6 rounded-2xl border border-brand-gold/30 bg-brand-gold/5 p-5 sm:p-6">
        <p className="text-[0.65rem] font-semibold uppercase tracking-[0.2em] text-brand-gold">
          Verification levels
        </p>
        <h3 className="mt-1 text-sm font-bold text-white sm:text-base">
          What a supplier status actually means.
        </h3>
        <ul className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-3">
          <li className="rounded-lg border border-brand-card-border bg-brand-card-dark p-3">
            <p className="text-[0.65rem] font-bold uppercase tracking-wide text-neutral-300">
              Registered
            </p>
            <p className="mt-1 text-xs leading-relaxed text-neutral-200">
              Supplier has completed the self-service registration. Submitted
              information has not yet been reviewed.
            </p>
          </li>
          <li className="rounded-lg border border-brand-card-border bg-brand-card-dark p-3">
            <p className="text-[0.65rem] font-bold uppercase tracking-wide text-neutral-300">
              Information reviewed
            </p>
            <p className="mt-1 text-xs leading-relaxed text-neutral-200">
              IndonesianMade has reviewed the submitted company and product
              details for completeness and plausibility.
            </p>
          </li>
          <li className="rounded-lg border border-brand-gold/40 bg-brand-gold/10 p-3">
            <p className="text-[0.65rem] font-bold uppercase tracking-wide text-brand-gold">
              Independently verified
            </p>
            <p className="mt-1 text-xs leading-relaxed text-neutral-200">
              Capability evidence or documentation has been independently
              checked for the areas stated on the profile. Status covers only
              the checks that were actually completed.
            </p>
          </li>
        </ul>
        <p className="mt-3 text-[0.7rem] italic text-neutral-400">
          No supplier is listed as independently verified without the
          corresponding checks having been completed. Registration alone is
          never presented as verification.
        </p>
      </div>
    </section>
  );
}
