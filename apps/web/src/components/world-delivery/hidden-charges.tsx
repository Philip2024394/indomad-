import { AlertTriangle, FileWarning, CalendarClock, ShieldAlert } from 'lucide-react';

/**
 * The costs buyers do not see (brief §5).
 *
 * Framed as hidden-risk items that cause additional charges / delays / holds
 * / clearance refusal. No scare tactics, no fabricated incidents. Finishes
 * with the brief's required prominent message about checking documentation
 * BEFORE cargo leaves the supplier, and a clear statement that IndonesianMade
 * cannot guarantee customs clearance or override customs decisions.
 */
const CAUSES = [
  'Incorrect or incomplete commodity descriptions.',
  'Incorrect or unconfirmed HS classification.',
  'Missing export declarations.',
  'Product-specific export permits.',
  'Certificates of origin where applicable.',
  'Destination-country import licences.',
  'Packaging or labelling requirements.',
  'Special inspection requirements.',
  'Incorrect shipment values or commercial invoices.',
  'Port storage when documents or clearance are delayed.',
] as const;

const CONSEQUENCES = [
  { Icon: FileWarning, label: 'Additional charges you did not quote for.' },
  { Icon: CalendarClock, label: 'Delays to the agreed arrival window.' },
  { Icon: ShieldAlert, label: 'Cargo holds pending further documentation.' },
  { Icon: AlertTriangle, label: 'Clearance refusal in the destination country.' },
] as const;

export function HiddenCharges() {
  return (
    <section
      aria-labelledby="hidden-charges-heading"
      className="relative mx-auto w-full max-w-container px-5 py-12 sm:px-8"
    >
      <p className="text-[0.65rem] font-semibold uppercase tracking-[0.2em] text-brand-gold">
        The costs buyers do not see
      </p>
      <h2 id="hidden-charges-heading" className="mt-2 text-xl font-bold text-white sm:text-2xl">
        The Charges You Don&rsquo;t See Can Become the Most Expensive.
      </h2>
      <p className="mt-3 max-w-3xl text-sm leading-relaxed text-neutral-300">
        A buyer arranging international shipments alone may focus on the
        supplier&rsquo;s product price and the initial freight quotation.
        However, additional requirements can arise long after a shipment has
        left the factory. The items below are the most common sources of
        unexpected cost in commercial shipments from Indonesia.
      </p>

      <div className="mt-6 grid grid-cols-1 gap-5 lg:grid-cols-5">
        <div className="lg:col-span-3 rounded-2xl border border-brand-card-border bg-brand-card-dark p-5 sm:p-6">
          <p className="text-[0.65rem] font-bold uppercase tracking-[0.18em] text-brand-gold">
            Typical causes of unexpected charges
          </p>
          <ul className="mt-3 space-y-2 text-xs leading-relaxed text-neutral-200 sm:text-sm">
            {CAUSES.map((c) => (
              <li key={c} className="flex gap-2">
                <span className="mt-1.5 h-1 w-1 flex-none rounded-full bg-brand-gold" aria-hidden="true" />
                <span>{c}</span>
              </li>
            ))}
          </ul>
        </div>

        <div className="lg:col-span-2 rounded-2xl border border-brand-card-border bg-brand-card-dark p-5 sm:p-6">
          <p className="text-[0.65rem] font-bold uppercase tracking-[0.18em] text-brand-gold">
            What these issues can lead to
          </p>
          <ul className="mt-3 space-y-3">
            {CONSEQUENCES.map(({ Icon, label }) => (
              <li
                key={label}
                className="flex items-start gap-3 rounded-lg border border-brand-card-border bg-brand-card-input/60 p-3"
              >
                <span className="inline-flex h-8 w-8 flex-none items-center justify-center rounded-lg bg-brand-gold/15 text-brand-gold ring-1 ring-brand-gold/40">
                  <Icon className="h-4 w-4" aria-hidden="true" />
                </span>
                <p className="text-xs leading-relaxed text-neutral-200 sm:text-sm">{label}</p>
              </li>
            ))}
          </ul>
        </div>
      </div>

      {/* Prominent message */}
      <div className="mt-8 overflow-hidden rounded-2xl border border-brand-gold/40 bg-gradient-to-br from-brand-gold/15 via-brand-gold/5 to-transparent p-5 sm:p-6">
        <div className="flex items-start gap-3">
          <span className="inline-flex h-10 w-10 flex-none items-center justify-center rounded-lg bg-brand-gold/20 text-brand-gold ring-1 ring-brand-gold/50">
            <AlertTriangle className="h-5 w-5" aria-hidden="true" />
          </span>
          <div>
            <p className="text-[0.62rem] font-bold uppercase tracking-[0.2em] text-brand-gold">
              Before the cargo leaves the supplier
            </p>
            <p className="mt-2 text-sm font-bold leading-snug text-white sm:text-base">
              The right documentation and freight arrangements should be
              checked before cargo leaves the supplier &mdash; not after it
              reaches the port.
            </p>
            <p className="mt-3 text-xs leading-relaxed text-neutral-200 sm:text-sm">
              IndonesianMade&rsquo;s proposed role is to help identify the
              relevant requirements for a specific shipment and to coordinate
              with the responsible supplier, freight forwarder, courier or
              customs professional so that documentation is prepared in
              advance. We do not guarantee customs clearance and cannot
              override customs decisions in the origin or destination
              country.
            </p>
          </div>
        </div>
      </div>
    </section>
  );
}
