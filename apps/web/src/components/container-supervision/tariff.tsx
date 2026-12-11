import { CheckCircle2, ShieldCheck, Plus } from 'lucide-react';

/**
 * Official customer tariff (brief §6).
 *
 * Two price cards (one-day inclusive + each additional day) + the brief's
 * guarantee-of-service statement + the mandatory business rule about
 * conditional release authorisation.
 */
const DAY_INCLUDES = [
  'One full working day of inspection and supervision.',
  'Agreed travel arrangements within the Bali assignment area.',
  'Accommodation and normal attendance expenses.',
  'Photographic and video evidence.',
  'Final written inspection and loading report.',
] as const;

const ADDITIONAL_INCLUDES = [
  'Each additional working day beyond the first.',
  'Same inspection standard, same reporting method.',
  'Applied when the shipment, production or loading requires more than one day.',
] as const;

export function Tariff() {
  return (
    <section
      id="tariff"
      aria-labelledby="tariff-heading"
      className="relative mx-auto w-full max-w-container px-5 py-12 sm:px-8"
    >
      <p className="text-[0.65rem] font-semibold uppercase tracking-[0.2em] text-brand-gold">
        Section 6 &middot; Official customer tariff
      </p>
      <h2 id="tariff-heading" className="mt-2 text-xl font-bold text-white sm:text-2xl">
        Bali Container Supervision &mdash; The Published Tariff.
      </h2>
      <p className="mt-3 max-w-3xl text-sm leading-relaxed text-neutral-300">
        Transparent, flat-fee pricing. One all-inclusive working day for the
        premium IndonesianMade supervision, and a clearly published rate for
        each additional day where the shipment requires it.
      </p>

      <div className="mt-6 grid grid-cols-1 gap-4 lg:grid-cols-2">
        {/* Primary — one-day */}
        <div className="relative overflow-hidden rounded-3xl border border-brand-gold/50 bg-gradient-to-br from-brand-gold/15 via-brand-gold/5 to-transparent p-6 sm:p-8 shadow-2xl">
          <span
            aria-hidden="true"
            className="pointer-events-none absolute -right-6 -top-6 text-[8rem] font-black leading-none text-brand-gold/10 select-none"
          >
            01
          </span>
          <p className="text-[0.62rem] font-bold uppercase tracking-[0.2em] text-brand-gold">
            Premium IndonesianMade service
          </p>
          <h3 className="mt-1 text-xl font-bold text-white sm:text-2xl">
            Bali Container Supervision
          </h3>
          <div className="mt-5 flex items-baseline gap-2">
            <span className="text-5xl font-black text-white sm:text-6xl">&pound;1,000</span>
            <span className="text-xs font-semibold uppercase tracking-wide text-brand-gold">
              one full working day
            </span>
          </div>
          <p className="mt-2 text-xs italic text-neutral-300">All inclusive.</p>
          <ul className="mt-5 space-y-2">
            {DAY_INCLUDES.map((i) => (
              <li key={i} className="flex items-start gap-2">
                <CheckCircle2 className="mt-0.5 h-4 w-4 flex-none text-brand-gold" aria-hidden="true" />
                <span className="text-xs leading-relaxed text-white sm:text-sm">{i}</span>
              </li>
            ))}
          </ul>
        </div>

        {/* Secondary — additional day */}
        <div className="relative overflow-hidden rounded-3xl border border-brand-card-border bg-brand-card-dark p-6 sm:p-8">
          <span
            aria-hidden="true"
            className="pointer-events-none absolute -right-6 -top-6 text-[8rem] font-black leading-none text-brand-gold/10 select-none"
          >
            +
          </span>
          <p className="text-[0.62rem] font-bold uppercase tracking-[0.2em] text-brand-gold">
            Additional attendance
          </p>
          <h3 className="mt-1 text-xl font-bold text-white sm:text-2xl">
            Each Additional Working Day
          </h3>
          <div className="mt-5 flex items-baseline gap-2">
            <span className="text-5xl font-black text-white sm:text-6xl">&pound;750</span>
            <span className="text-xs font-semibold uppercase tracking-wide text-brand-gold">
              per working day
            </span>
          </div>
          <p className="mt-2 text-xs italic text-neutral-300">Confirmed in advance.</p>
          <ul className="mt-5 space-y-2">
            {ADDITIONAL_INCLUDES.map((i) => (
              <li key={i} className="flex items-start gap-2">
                <Plus className="mt-0.5 h-4 w-4 flex-none text-brand-gold" aria-hidden="true" />
                <span className="text-xs leading-relaxed text-white sm:text-sm">{i}</span>
              </li>
            ))}
          </ul>
        </div>
      </div>

      {/* Guarantee of service */}
      <div className="mt-8 rounded-2xl border border-brand-gold/40 bg-gradient-to-br from-brand-gold/15 via-brand-gold/5 to-transparent p-5 sm:p-6">
        <div className="flex items-start gap-3">
          <span className="inline-flex h-10 w-10 flex-none items-center justify-center rounded-lg bg-brand-gold/20 text-brand-gold ring-1 ring-brand-gold/50">
            <ShieldCheck className="h-5 w-5" aria-hidden="true" />
          </span>
          <div>
            <p className="text-[0.62rem] font-bold uppercase tracking-[0.2em] text-brand-gold">
              Our guarantee of service
            </p>
            <p className="mt-2 text-sm font-bold leading-snug text-white sm:text-base">
              Independent inspection. European buyer expectations.
              Documented findings. No compromise on agreed quality
              requirements.
            </p>
          </div>
        </div>
      </div>

      {/* Mandatory business rule — unconditional release */}
      <div className="mt-4 rounded-2xl border border-brand-card-border bg-brand-card-dark p-5 sm:p-6">
        <p className="text-[0.62rem] font-bold uppercase tracking-[0.2em] text-brand-gold">
          Mandatory business rule
        </p>
        <p className="mt-2 text-sm leading-relaxed text-white sm:text-base">
          No container receives an unconditional release recommendation if
          significant defects remain unresolved. The buyer must be informed
          and must authorise any decision to proceed despite outstanding
          issues.
        </p>
        <p className="mt-3 text-xs italic leading-relaxed text-neutral-300 sm:text-sm">
          That is how IndonesianMade builds an international reputation: we
          represent the buyer, not the supplier.
        </p>
      </div>
    </section>
  );
}
