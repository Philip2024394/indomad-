import { Info } from 'lucide-react';

/**
 * International providers (brief §9).
 *
 * The brief mentions Pos Indonesia, DHL, FedEx and Maersk by name. It ALSO
 * says: do NOT imply partnership, agency, affiliation or endorsement, and do
 * NOT use logos or trademarks. We therefore render them as plain text names
 * with a strong, unambiguous disclaimer.
 *
 * Mentions are illustrative of the kind of established providers that
 * operate international services relevant to Indonesia. Nothing on this
 * page is a partner badge.
 */
type Category = {
  key: string;
  label: string;
  names: ReadonlyArray<string>;
  hint: string;
};

const CATEGORIES: ReadonlyArray<Category> = [
  {
    key: 'postal',
    label: 'National postal operator',
    names: ['Pos Indonesia'],
    hint: 'Indonesia\u2019s national postal service, with international postal connections for small items and documents.',
  },
  {
    key: 'courier',
    label: 'International express couriers',
    names: ['DHL Express', 'FedEx'],
    hint: 'Global express courier networks commonly used for samples and smaller commercial parcels.',
  },
  {
    key: 'ocean',
    label: 'International shipping lines',
    names: ['Maersk'],
    hint: 'Container shipping lines that operate international services relevant to larger consignments.',
  },
] as const;

export function Providers() {
  return (
    <section
      aria-labelledby="providers-heading"
      className="relative mx-auto w-full max-w-container px-5 py-12 sm:px-8"
    >
      <p className="text-[0.65rem] font-semibold uppercase tracking-[0.2em] text-brand-gold">
        International providers
      </p>
      <h2 id="providers-heading" className="mt-2 text-xl font-bold text-white sm:text-2xl">
        The Kind of Providers Indonesian Shipments Typically Move Through.
      </h2>
      <p className="mt-3 max-w-3xl text-sm leading-relaxed text-neutral-300">
        International shipments from Indonesia are carried by established
        postal services, international express couriers and container
        shipping lines. The examples below are referenced to help buyers
        recognise the type of provider involved at each stage of a shipment
        &mdash; not as a list of commercial partners.
      </p>

      {/* The important disclaimer, up top so it is seen before the names */}
      <div className="mt-5 rounded-2xl border border-brand-gold/40 bg-brand-gold/5 p-5">
        <div className="flex items-start gap-3">
          <Info className="mt-0.5 h-5 w-5 flex-none text-brand-gold" aria-hidden="true" />
          <div className="text-xs leading-relaxed text-neutral-200 sm:text-sm">
            <p className="font-bold text-white">
              Mentions of these providers are illustrative only.
            </p>
            <p className="mt-2">
              IndonesianMade is not an agent, affiliate, partner or
              representative of Pos Indonesia, DHL, FedEx, Maersk or any
              other named operator. No endorsement by these companies is
              claimed or implied. All marks and trademarks remain the
              property of their respective owners.
            </p>
            <p className="mt-2">
              The actual provider used for any specific shipment is
              confirmed with the buyer based on the route, commodity,
              service level and availability at the time of booking.
            </p>
          </div>
        </div>
      </div>

      <div className="mt-6 grid grid-cols-1 gap-4 lg:grid-cols-3">
        {CATEGORIES.map((c) => (
          <div
            key={c.key}
            className="rounded-2xl border border-brand-card-border bg-brand-card-dark p-5"
          >
            <p className="text-[0.65rem] font-bold uppercase tracking-[0.18em] text-brand-gold">
              {c.label}
            </p>
            <ul className="mt-3 flex flex-wrap gap-2">
              {c.names.map((n) => (
                <li
                  key={n}
                  className="inline-flex items-center rounded-full border border-brand-card-border bg-brand-card-input px-3 py-1 text-xs font-semibold text-white"
                >
                  {n}
                </li>
              ))}
            </ul>
            <p className="mt-3 text-[0.72rem] leading-relaxed text-neutral-300 sm:text-xs">
              {c.hint}
            </p>
          </div>
        ))}
      </div>
    </section>
  );
}
