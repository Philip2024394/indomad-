import { Factory, Plane, MapPinned, Coins } from 'lucide-react';

/**
 * The costs buyers can overlook (brief §4).
 *
 * Three columns: origin / international transport / destination. Deliberately
 * no numbers — the brief forbids inventing freight prices, duties or tariff
 * rates. Final disclosure block distinguishes tariffs from port handling
 * from carrier fees from customs brokerage from conditional charges, so
 * "port tariff" is never used as a lazy umbrella term.
 */
const ORIGIN = [
  'Factory collection and inland transport.',
  'Export packing and handling.',
  'Export declaration and documentation services.',
  'Origin terminal handling.',
  'Port and cargo handling.',
  'Consolidation or container loading.',
  'Origin freight-forwarding fees.',
] as const;

const TRANSPORT = [
  'Air freight or sea freight.',
  'Fuel and applicable carrier surcharges.',
  'Freight insurance, if selected.',
  'Special cargo handling where required.',
] as const;

const DESTINATION = [
  'Destination terminal handling.',
  'Customs clearance and broker fees.',
  'Import duties and taxes.',
  'Inspection and regulatory charges.',
  'Port storage or demurrage where applicable.',
  'Final delivery to the buyer.',
] as const;

const DISTINCTIONS = [
  { label: 'Customs tariffs and duties', body: 'Imposed by the destination government. Rates depend on product classification, origin and value.' },
  { label: 'Port and terminal handling', body: 'Charged by the terminal operator for handling cargo at origin or destination.' },
  { label: 'Carrier and freight-forwarder fees', body: 'Charged by the shipping line, airline or forwarder for the transport and services booked.' },
  { label: 'Customs brokerage and administrative fees', body: 'Charged by the customs broker preparing and filing clearance entries on the importer\u2019s behalf.' },
  { label: 'Storage, demurrage and conditional charges', body: 'Triggered only when documentation or clearance is delayed, or when cargo exceeds the free storage window.' },
] as const;

export function CostLayers() {
  return (
    <section
      aria-labelledby="costs-heading"
      className="relative mx-auto w-full max-w-container px-5 py-12 sm:px-8"
    >
      <p className="text-[0.65rem] font-semibold uppercase tracking-[0.2em] text-brand-gold">
        The costs buyers can overlook
      </p>
      <h2 id="costs-heading" className="mt-2 text-xl font-bold text-white sm:text-2xl">
        The Freight Quote Is Not Always the Final Landed Cost.
      </h2>
      <p className="mt-3 max-w-3xl text-sm leading-relaxed text-neutral-300">
        An international freight quotation is only one part of the cost of
        delivering commercial goods. Port handling, export processing, customs
        requirements, documentation, import tariffs, taxes and destination
        charges may all affect the final amount payable. These charges differ
        depending on the shipment, the product, the origin and destination,
        the applicable regulations and the contracted logistics provider.
      </p>

      <div className="mt-6 grid grid-cols-1 gap-3 lg:grid-cols-3">
        <Column
          label="Possible origin costs in Indonesia"
          Icon={Factory}
          items={ORIGIN}
        />
        <Column
          label="International transport costs"
          Icon={Plane}
          items={TRANSPORT}
        />
        <Column
          label="Possible destination costs"
          Icon={MapPinned}
          items={DESTINATION}
        />
      </div>

      <p className="mt-5 rounded-md border border-brand-card-border bg-brand-card-dark px-4 py-3 text-[0.72rem] italic leading-relaxed text-neutral-300 sm:text-xs">
        Not every shipment incurs every charge. The applicable list is confirmed
        for a specific shipment once the route, provider and destination
        regulations have been identified.
      </p>

      {/* Distinction block */}
      <div className="mt-8 rounded-2xl border border-brand-gold/30 bg-brand-gold/5 p-5 sm:p-6">
        <div className="flex items-start gap-3">
          <span className="inline-flex h-9 w-9 flex-none items-center justify-center rounded-lg bg-brand-gold/15 text-brand-gold ring-1 ring-brand-gold/40">
            <Coins className="h-4 w-4" aria-hidden="true" />
          </span>
          <div>
            <p className="text-[0.65rem] font-bold uppercase tracking-[0.2em] text-brand-gold">
              Not all charges are the same thing
            </p>
            <h3 className="mt-1 text-sm font-bold text-white sm:text-base">
              Five categories buyers should distinguish.
            </h3>
          </div>
        </div>
        <ul className="mt-4 space-y-3">
          {DISTINCTIONS.map((d) => (
            <li key={d.label} className="rounded-lg border border-brand-card-border bg-brand-card-dark p-3">
              <p className="text-xs font-bold text-white sm:text-sm">{d.label}</p>
              <p className="mt-1 text-[0.72rem] leading-relaxed text-neutral-300 sm:text-xs">{d.body}</p>
            </li>
          ))}
        </ul>
        <p className="mt-4 text-[0.7rem] italic text-neutral-400">
          Describing all of these as a single &ldquo;port tariff&rdquo; is misleading.
          Each is set by a different party and behaves differently per shipment.
        </p>
      </div>
    </section>
  );
}

function Column({
  label,
  Icon,
  items,
}: {
  label: string;
  Icon: typeof Factory;
  items: ReadonlyArray<string>;
}) {
  return (
    <div className="rounded-2xl border border-brand-card-border bg-brand-card-dark p-5">
      <div className="flex items-start gap-3">
        <span className="inline-flex h-9 w-9 flex-none items-center justify-center rounded-lg bg-brand-gold/15 text-brand-gold ring-1 ring-brand-gold/40">
          <Icon className="h-4 w-4" aria-hidden="true" />
        </span>
        <h3 className="text-sm font-bold text-white">{label}</h3>
      </div>
      <ul className="mt-3 space-y-1.5 text-xs leading-relaxed text-neutral-200">
        {items.map((it) => (
          <li key={it} className="flex gap-2">
            <span className="mt-1.5 h-1 w-1 flex-none rounded-full bg-brand-gold" aria-hidden="true" />
            <span>{it}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}
