import { AlertTriangle, CheckCircle2 } from 'lucide-react';

/**
 * Why professional representation matters (brief §3).
 *
 * Side-by-side comparison: WITHOUT (risks buyers face unaided) vs. WITH
 * (what IndonesianMade coordinates). The brief is explicit: do not imply
 * all risks are eliminated. The footer note below the grid makes the
 * "reduce, not eliminate" framing explicit.
 */
const WITHOUT = [
  'Searching for suppliers without knowing whether they are genuine manufacturers.',
  'Relying on online photographs and unverified product descriptions.',
  'Negotiating remotely without understanding local business practices.',
  'Difficulty establishing whether quoted prices and production capabilities are realistic.',
  'Managing several suppliers and service providers independently.',
  'Trying to resolve quality or production problems from another country.',
  'Uncertainty about packaging, export paperwork and shipment arrangements.',
  'Having limited local assistance when something goes wrong.',
] as const;

const WITH = [
  'Local supplier discovery and introductions.',
  'Business identity and capability checks appropriate to the engagement.',
  'Clear communication between the buyer and supplier.',
  'Assistance with specifications, quotations and commercial discussions.',
  'Sample coordination and agreed quality-control arrangements.',
  'Coordination with relevant local professionals and service providers.',
  'Assistance with packaging and export documentation processes.',
  'Freight coordination and shipment information.',
  'A local point of contact throughout the agreed service.',
] as const;

export function WhyRepresentation() {
  return (
    <section
      aria-labelledby="why-representation-heading"
      className="relative mx-auto w-full max-w-container px-5 py-12 sm:px-8"
    >
      <p className="text-[0.65rem] font-semibold uppercase tracking-[0.2em] text-brand-gold">
        Why representation matters
      </p>
      <h2
        id="why-representation-heading"
        className="mt-2 text-xl font-bold text-white sm:text-2xl"
      >
        Managing Indonesian sourcing alone versus working with local professionals.
      </h2>

      <div className="mt-6 grid grid-cols-1 gap-4 lg:grid-cols-2">
        {/* WITHOUT */}
        <article
          aria-labelledby="without-heading"
          className="rounded-2xl border border-red-500/30 bg-red-950/20 p-5 sm:p-6"
        >
          <div className="flex items-start gap-3">
            <span className="inline-flex h-9 w-9 flex-none items-center justify-center rounded-lg bg-red-500/15 text-red-300 ring-1 ring-red-500/30">
              <AlertTriangle className="h-4 w-4" aria-hidden="true" />
            </span>
            <div>
              <p className="text-[0.65rem] font-semibold uppercase tracking-wide text-red-300">
                Without professional representation
              </p>
              <h3 id="without-heading" className="mt-1 text-sm font-bold text-white sm:text-base">
                Challenges buyers commonly encounter on their own.
              </h3>
            </div>
          </div>
          <ul className="mt-4 space-y-2 text-xs leading-relaxed text-neutral-200 sm:text-sm">
            {WITHOUT.map((p) => (
              <li key={p} className="flex gap-2">
                <span className="mt-1.5 h-1.5 w-1.5 flex-none rounded-full bg-red-400" aria-hidden="true" />
                <span>{p}</span>
              </li>
            ))}
          </ul>
        </article>

        {/* WITH */}
        <article
          aria-labelledby="with-heading"
          className="rounded-2xl border border-brand-gold/40 bg-brand-gold/10 p-5 sm:p-6"
        >
          <div className="flex items-start gap-3">
            <span className="inline-flex h-9 w-9 flex-none items-center justify-center rounded-lg bg-brand-gold/20 text-brand-gold ring-1 ring-brand-gold/40">
              <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
            </span>
            <div>
              <p className="text-[0.65rem] font-semibold uppercase tracking-wide text-brand-gold">
                With IndonesianMade representation
              </p>
              <h3 id="with-heading" className="mt-1 text-sm font-bold text-white sm:text-base">
                What our professional coordination service covers.
              </h3>
            </div>
          </div>
          <ul className="mt-4 space-y-2 text-xs leading-relaxed text-neutral-100 sm:text-sm">
            {WITH.map((p) => (
              <li key={p} className="flex gap-2">
                <span className="mt-1.5 h-1.5 w-1.5 flex-none rounded-full bg-brand-gold" aria-hidden="true" />
                <span>{p}</span>
              </li>
            ))}
          </ul>
        </article>
      </div>

      <p className="mt-5 rounded-md border border-brand-card-border bg-brand-card-dark px-4 py-3 text-[0.72rem] italic leading-relaxed text-neutral-300 sm:text-xs">
        Professional representation helps buyers identify, manage and reduce
        avoidable risks. It does not eliminate every risk in an international
        sourcing transaction.
      </p>
    </section>
  );
}
