import { Calculator, Info } from 'lucide-react';

/**
 * Worked example (brief §6).
 *
 * The brief explicitly asks for an illustrative 2,000-garment UK import
 * breakdown. The brief ALSO forbids inventing freight prices, duties or
 * tariff rates.
 *
 * Reconciliation: we present the 9 line-item CATEGORIES as the brief lists
 * them, but every amount is left blank and labelled as something the buyer
 * must obtain from the supplier, carrier, broker and HMRC for their own
 * shipment. No fabricated rates. The disclosure is very explicit.
 */
type Line = {
  key: string;
  label: string;
  note: string;
};

const LINES: ReadonlyArray<Line> = [
  { key: 'goods', label: 'Factory price of the goods', note: 'Confirmed by the supplier against the order.' },
  { key: 'origin', label: 'Origin handling and export processing', note: 'Confirmed by the origin freight forwarder.' },
  { key: 'freight', label: 'International freight', note: 'Confirmed by the carrier or forwarder once routing is booked.' },
  { key: 'surcharges', label: 'Fuel and carrier surcharges', note: 'Confirmed by the carrier for the sailing or flight.' },
  { key: 'insurance', label: 'Freight insurance (if selected)', note: 'Confirmed by the insurer against the declared cargo value.' },
  { key: 'destination', label: 'Destination terminal handling', note: 'Confirmed by the destination terminal operator.' },
  { key: 'duty', label: 'Import duties and taxes', note: 'Set by HMRC according to the HS classification, origin and value.' },
  { key: 'brokerage', label: 'Customs brokerage and clearance', note: 'Confirmed by the appointed UK customs broker.' },
  { key: 'delivery', label: 'Final UK delivery to the buyer', note: 'Confirmed by the UK delivery agent.' },
] as const;

export function WorkedExample() {
  return (
    <section
      aria-labelledby="worked-example-heading"
      className="relative mx-auto w-full max-w-container px-5 py-12 sm:px-8"
    >
      <p className="text-[0.65rem] font-semibold uppercase tracking-[0.2em] text-brand-gold">
        A worked example
      </p>
      <h2 id="worked-example-heading" className="mt-2 text-xl font-bold text-white sm:text-2xl">
        A Competitive Factory Price Is Only a Good Deal When the Complete
        Delivery Cost Is Understood.
      </h2>
      <p className="mt-3 max-w-3xl text-sm leading-relaxed text-neutral-300">
        Consider a United Kingdom buyer importing 2,000 units of a garment
        from an Indonesian factory. The factory quote is only one line in the
        final landed cost. The structure below shows the categories that
        typically combine to produce the buyer&rsquo;s total.
      </p>

      <div className="mt-6 rounded-2xl border border-brand-card-border bg-brand-card-dark p-5 sm:p-6">
        <div className="flex items-start gap-3">
          <span className="inline-flex h-10 w-10 flex-none items-center justify-center rounded-lg bg-brand-gold/15 text-brand-gold ring-1 ring-brand-gold/40">
            <Calculator className="h-5 w-5" aria-hidden="true" />
          </span>
          <div>
            <p className="text-[0.62rem] font-semibold uppercase tracking-[0.2em] text-brand-gold">
              Illustrative structure &middot; 2,000 UK garment import
            </p>
            <h3 className="mt-1 text-sm font-bold text-white sm:text-base">
              Nine categories that build the landed cost.
            </h3>
          </div>
        </div>

        <ol className="mt-5 space-y-2">
          {LINES.map((l, idx) => (
            <li
              key={l.key}
              className="flex items-start gap-3 rounded-lg border border-brand-card-border bg-brand-card-input/60 p-3"
            >
              <span className="mt-0.5 inline-flex h-7 w-7 flex-none items-center justify-center rounded-full border border-brand-gold/40 bg-brand-gold/10 text-[0.65rem] font-bold text-brand-gold">
                {String(idx + 1).padStart(2, '0')}
              </span>
              <div className="min-w-0 flex-1">
                <p className="text-xs font-bold text-white sm:text-sm">{l.label}</p>
                <p className="mt-1 text-[0.72rem] leading-relaxed text-neutral-300 sm:text-xs">
                  {l.note}
                </p>
              </div>
              <span className="mt-0.5 inline-flex flex-none items-center rounded-md border border-brand-card-border bg-brand-card-dark px-2.5 py-1 text-[0.6rem] font-semibold uppercase tracking-wide text-neutral-400">
                Amount per shipment
              </span>
            </li>
          ))}
        </ol>

        {/* Honest closer */}
        <div className="mt-5 rounded-xl border border-brand-gold/30 bg-brand-gold/5 p-4">
          <div className="flex items-start gap-3">
            <Info className="mt-0.5 h-4 w-4 flex-none text-brand-gold" aria-hidden="true" />
            <div className="text-[0.72rem] leading-relaxed text-neutral-200 sm:text-xs">
              <p>
                No fixed amounts are published here. Freight, surcharges,
                duties, broker fees and UK delivery depend on the specific
                shipment, product, route, carrier, HS classification,
                commercial value and timing. The buyer&rsquo;s final figure is
                built from quotations confirmed by the supplier, the chosen
                freight provider, the appointed customs broker and HMRC.
              </p>
              <p className="mt-2">
                The point of this example is structural, not numerical: the
                factory quote is one line of nine. A competitive factory
                price is only a good deal when every line has been
                understood.
              </p>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
