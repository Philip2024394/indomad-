import { Info, Scale } from 'lucide-react';

/**
 * Important distinction about European standards (brief §5).
 *
 * Draws a clean line between "inspecting to European buyer expectations"
 * and "certifying regulatory compliance". The latter is NOT a service
 * IndonesianMade provides, and the brief insists on precise contractual
 * wording to avoid buyers assuming otherwise.
 */
const EXAMPLES = [
  'EU general product safety.',
  'CE marking, where applicable to the product.',
  'Chemical restrictions (e.g. REACH).',
  'Packaging and environmental obligations.',
] as const;

export function EuropeanStandardsNote() {
  return (
    <section
      aria-labelledby="eu-note-heading"
      className="relative mx-auto w-full max-w-container px-5 py-12 sm:px-8"
    >
      <p className="text-[0.65rem] font-semibold uppercase tracking-[0.2em] text-brand-gold">
        Section 5 &middot; Important distinction about European standards
      </p>
      <h2 id="eu-note-heading" className="mt-2 text-xl font-bold text-white sm:text-2xl">
        We Are Precise About What &ldquo;European Quality Standard&rdquo; Means.
      </h2>
      <p className="mt-3 max-w-3xl text-sm leading-relaxed text-neutral-300">
        European quality expectations are not a single universal
        certification. The actual legal and technical requirements that apply
        to a specific product depend on the product itself and the
        destination market.
      </p>

      <div className="mt-6 grid grid-cols-1 gap-5 lg:grid-cols-2">
        <div className="rounded-2xl border border-brand-card-border bg-brand-card-dark p-5">
          <div className="flex items-center gap-3">
            <span className="inline-flex h-10 w-10 items-center justify-center rounded-lg bg-brand-gold/15 text-brand-gold ring-1 ring-brand-gold/40">
              <Scale className="h-5 w-5" aria-hidden="true" />
            </span>
            <h3 className="text-sm font-bold text-white sm:text-base">
              Examples of relevant frameworks
            </h3>
          </div>
          <p className="mt-3 text-xs leading-relaxed text-neutral-300 sm:text-sm">
            Where applicable to the product and destination market, the
            following frameworks may be relevant and are checked for during
            the supervision:
          </p>
          <ul className="mt-3 space-y-1.5 text-xs leading-relaxed text-neutral-200 sm:text-sm">
            {EXAMPLES.map((e) => (
              <li key={e} className="flex gap-2">
                <span className="mt-1.5 h-1 w-1 flex-none rounded-full bg-brand-gold" aria-hidden="true" />
                <span>{e}</span>
              </li>
            ))}
          </ul>
        </div>

        <div className="rounded-2xl border border-brand-gold/40 bg-gradient-to-br from-brand-gold/15 via-brand-gold/5 to-transparent p-5">
          <div className="flex items-start gap-3">
            <span className="inline-flex h-10 w-10 flex-none items-center justify-center rounded-lg bg-brand-gold/20 text-brand-gold ring-1 ring-brand-gold/50">
              <Info className="h-5 w-5" aria-hidden="true" />
            </span>
            <div>
              <h3 className="text-sm font-bold text-white sm:text-base">
                What our service does and does not do
              </h3>
              <p className="mt-2 text-xs leading-relaxed text-neutral-100 sm:text-sm">
                Our inspection service verifies the agreed inspection
                criteria for the shipment and records any compliance
                evidence that is available at the point of inspection.
              </p>
              <p className="mt-3 text-xs leading-relaxed text-neutral-100 sm:text-sm">
                Our inspection service does{' '}
                <span className="font-bold text-brand-gold">not</span> itself
                certify regulatory compliance. Formal regulatory
                certification is issued by accredited certification bodies,
                not by IndonesianMade.
              </p>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
