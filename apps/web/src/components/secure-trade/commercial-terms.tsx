import { FileText, CircleDollarSign, ShieldAlert } from 'lucide-react';

/**
 * Clear commercial terms (brief §10).
 *
 * Eight topics buyers should understand. The closing disclaimer makes
 * explicit that IndonesianMade does NOT currently hold, insure or guarantee
 * buyer funds — the brief forbids implying this unless legal and
 * operational arrangements actually exist.
 */
const TERMS = [
  'What the sourcing or representation fee covers.',
  'What is explicitly excluded from the fee.',
  'Whether supplier payments are made directly to the supplier.',
  'Whether inspections, samples, freight and third-party services are separately charged.',
  'Whether IndonesianMade receives any supplier commission or referral payment.',
  'What happens if a supplier cannot fulfil the order.',
  'What happens if the buyer changes specifications part-way through.',
  'What cancellation and refund terms apply.',
] as const;

export function CommercialTerms() {
  return (
    <section
      aria-labelledby="commercial-terms-heading"
      className="relative mx-auto w-full max-w-container px-5 py-12 sm:px-8"
    >
      <p className="text-[0.65rem] font-semibold uppercase tracking-[0.2em] text-brand-gold">
        Commercial terms
      </p>
      <h2
        id="commercial-terms-heading"
        className="mt-2 text-xl font-bold text-white sm:text-2xl"
      >
        Transparent Terms Agreed Before Work Begins.
      </h2>
      <p className="mt-3 max-w-3xl text-sm leading-relaxed text-neutral-300">
        Service fees are transparent and agreed in writing before any sourcing
        work starts. Buyers should understand the following before signing an
        engagement.
      </p>

      <ul className="mt-6 grid grid-cols-1 gap-3 sm:grid-cols-2">
        {TERMS.map((t) => (
          <li
            key={t}
            className="flex gap-3 rounded-xl border border-brand-card-border bg-brand-card-dark p-4"
          >
            <span className="inline-flex h-9 w-9 flex-none items-center justify-center rounded-lg bg-brand-gold/15 text-brand-gold ring-1 ring-brand-gold/40">
              <FileText className="h-4 w-4" aria-hidden="true" />
            </span>
            <p className="text-xs leading-relaxed text-neutral-200 sm:text-sm">{t}</p>
          </li>
        ))}
      </ul>

      <div className="mt-6 rounded-xl border border-brand-gold/30 bg-brand-gold/5 p-4 sm:p-5">
        <div className="flex items-start gap-3">
          <span className="inline-flex h-9 w-9 flex-none items-center justify-center rounded-lg bg-brand-gold/15 text-brand-gold ring-1 ring-brand-gold/40">
            <CircleDollarSign className="h-4 w-4" aria-hidden="true" />
          </span>
          <div>
            <p className="text-[0.65rem] font-bold uppercase tracking-[0.2em] text-brand-gold">
              On buyer funds
            </p>
            <p className="mt-1 text-xs leading-relaxed text-neutral-200 sm:text-sm">
              IndonesianMade does not currently hold, insure or guarantee buyer
              funds. Payments to suppliers and service providers are made by
              the buyer under the commercial terms agreed with each party.
              Escrow and fund-holding arrangements are not offered and are not
              implied anywhere on this page.
            </p>
          </div>
        </div>
      </div>

      <div className="mt-4 rounded-xl border border-brand-card-border bg-brand-card-dark p-4 sm:p-5">
        <div className="flex items-start gap-3">
          <span className="inline-flex h-9 w-9 flex-none items-center justify-center rounded-lg bg-neutral-500/15 text-neutral-300 ring-1 ring-neutral-500/40">
            <ShieldAlert className="h-4 w-4" aria-hidden="true" />
          </span>
          <p className="text-[0.72rem] italic leading-relaxed text-neutral-300 sm:text-xs">
            Any statement about insurance, protection or guarantees would only
            appear once the corresponding legal and operational arrangements
            were in place. Until then, this page does not promise them.
          </p>
        </div>
      </div>
    </section>
  );
}
