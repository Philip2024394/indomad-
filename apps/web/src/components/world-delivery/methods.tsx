import { Package, Plane, Ship, ArrowRight } from 'lucide-react';
import { cn } from '@/lib/utils';

/**
 * Three delivery methods (brief §3 A/B/C).
 *
 * Each method is its own editorial panel with:
 *  - possible providers / arrangements (as examples, not partners)
 *  - selection criteria
 *  - an illustrative route string
 *  - a transparency note scoped to that method
 *
 * No fixed prices, no guaranteed transit times, no partner badges.
 */
type Method = {
  id: string;
  number: string;
  tag: string;
  title: string;
  Icon: typeof Package;
  intro: string;
  providersLabel: string;
  providers: ReadonlyArray<string>;
  criteriaLabel: string;
  criteria: ReadonlyArray<string>;
  route: ReadonlyArray<string>;
  note: string;
};

const METHODS: ReadonlyArray<Method> = [
  {
    id: 'parcels',
    number: 'A',
    tag: 'Small parcels & samples',
    title: 'Small Packages. Worldwide Connections.',
    Icon: Package,
    intro:
      'Samples, documents and smaller packages may be sent through suitable Indonesian postal services and international courier networks.',
    providersLabel: 'Potential providers (examples, subject to availability)',
    providers: [
      'Pos Indonesia and available international postal services.',
      'DHL Express.',
      'FedEx.',
      'Other suitable international courier providers, subject to origin, destination, commodity and service availability.',
    ],
    criteriaLabel: 'Courier selection depends on',
    criteria: [
      'Destination country and postcode.',
      'Package weight and dimensions.',
      'Volumetric weight.',
      'Product contents and shipping restrictions.',
      'Required delivery speed.',
      'Available collection and delivery coverage.',
      'Customs and import requirements.',
    ],
    route: [
      'Supplier / Factory',
      'Local Collection',
      'Courier Network',
      'Export Processing',
      'International Transit',
      'Destination Customs',
      'Recipient',
    ],
    note: 'Guaranteed delivery times and fixed prices are not published here. Every quotation is confirmed by the chosen provider against the actual shipment.',
  },
  {
    id: 'air-freight',
    number: 'B',
    tag: 'Larger packages & air freight',
    title: 'When Your Shipment Needs More Capacity.',
    Icon: Plane,
    intro:
      'Larger or heavier commercial shipments may be better suited to air-freight services rather than standard express parcel services.',
    providersLabel: 'Possible arrangements',
    providers: [
      'Airport-to-airport cargo.',
      'Door-to-airport freight.',
      'Door-to-door freight through an appropriate provider.',
      'Consolidated air cargo where available.',
      'Commercial freight handling and destination coordination.',
    ],
    criteriaLabel: 'Air freight may suit your shipment when',
    criteria: [
      'Speed is commercially important.',
      'Chargeable weight and volume make it cost-effective.',
      'The destination airport and route are serviced by appropriate providers.',
      'The commodity and service level are supported.',
      'Additional carrier surcharges have been accounted for.',
    ],
    route: [
      'Supplier / Factory',
      'Inland Transport',
      'Origin Airport',
      'Air Cargo Flight',
      'Destination Airport',
      'Destination Clearance',
      'Final Delivery',
    ],
    note: 'Air freight cost depends on chargeable weight, dimensions, destination, commodity, service level and additional charges. No fixed rate is implied on this page.',
  },
  {
    id: 'sea-freight',
    number: 'C',
    tag: 'Commercial sea freight',
    title: "Move Larger Orders Through Indonesia's International Ports.",
    Icon: Ship,
    intro:
      'Larger commercial orders may be transported by sea through suitable Indonesian ports using established freight forwarders and shipping lines.',
    providersLabel: 'Potential shipment arrangements',
    providers: [
      'LCL \u2014 Less than Container Load, where cargo shares container space.',
      'FCL \u2014 Full Container Load.',
      '20-foot containers.',
      '40-foot containers.',
      'Specialised container services, subject to cargo requirements and availability.',
      'Port-to-port freight.',
      'Door-to-port or door-to-door arrangements through the contracted logistics providers.',
    ],
    criteriaLabel: 'The suitable port depends on',
    criteria: [
      "The factory's location.",
      'Cargo type and dimensions.',
      'Route availability and carrier schedules.',
      'Freight economics for the shipment.',
    ],
    route: [
      'Supplier / Factory',
      'Inland Haulage',
      'Origin Port',
      'Sea Freight',
      'Destination Port',
      'Destination Customs',
      'Final Delivery',
    ],
    note: 'Not every shipping line serves every Indonesian port, and not every container type is available at every location. Route options are confirmed per shipment before any freight booking.',
  },
];

export function WorldDeliveryMethods() {
  return (
    <section
      id="methods"
      aria-labelledby="methods-heading"
      className="relative mx-auto w-full max-w-container px-5 py-12 sm:px-8"
    >
      <p className="text-[0.65rem] font-semibold uppercase tracking-[0.2em] text-brand-gold">
        Three delivery routes
      </p>
      <h2 id="methods-heading" className="mt-2 text-xl font-bold text-white sm:text-2xl">
        The right transport method depends on the shipment.
      </h2>
      <p className="mt-2 text-sm text-neutral-300">
        From a product sample to a full container consignment, each route has its
        own providers, requirements and economics.
      </p>

      <ul className="mt-6 space-y-5">
        {METHODS.map((m, idx) => {
          const Icon = m.Icon;
          return (
            <li
              key={m.id}
              id={m.id}
              className={cn(
                'relative overflow-hidden rounded-2xl border border-brand-card-border bg-brand-card-dark p-5 shadow-xl',
                'sm:p-7',
              )}
            >
              <span
                aria-hidden="true"
                className={cn(
                  'pointer-events-none absolute -top-4 text-[6rem] font-black leading-none text-brand-gold/10 select-none',
                  idx % 2 === 0 ? 'right-2' : 'left-2',
                )}
              >
                {m.number}
              </span>

              <div className="relative flex items-start gap-3">
                <span className="inline-flex h-10 w-10 flex-none items-center justify-center rounded-lg bg-brand-gold/15 text-brand-gold ring-1 ring-brand-gold/40">
                  <Icon className="h-5 w-5" aria-hidden="true" />
                </span>
                <div className="min-w-0 flex-1">
                  <p className="text-[0.62rem] font-semibold uppercase tracking-[0.2em] text-brand-gold">
                    {m.number} &middot; {m.tag}
                  </p>
                  <h3 className="mt-1 text-base font-bold leading-snug text-white sm:text-lg">
                    {m.title}
                  </h3>
                  <p className="mt-2 text-sm leading-relaxed text-neutral-200">{m.intro}</p>
                </div>
              </div>

              <div className="relative mt-5 grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <p className="text-[0.65rem] font-bold uppercase tracking-[0.18em] text-brand-gold">
                    {m.providersLabel}
                  </p>
                  <ul className="mt-2 space-y-1.5 text-xs leading-relaxed text-neutral-200">
                    {m.providers.map((p) => (
                      <li key={p} className="flex gap-2">
                        <span className="mt-1.5 h-1 w-1 flex-none rounded-full bg-brand-gold" aria-hidden="true" />
                        <span>{p}</span>
                      </li>
                    ))}
                  </ul>
                </div>
                <div>
                  <p className="text-[0.65rem] font-bold uppercase tracking-[0.18em] text-brand-gold">
                    {m.criteriaLabel}
                  </p>
                  <ul className="mt-2 space-y-1.5 text-xs leading-relaxed text-neutral-200">
                    {m.criteria.map((c) => (
                      <li key={c} className="flex gap-2">
                        <span className="mt-1.5 h-1 w-1 flex-none rounded-full bg-brand-gold" aria-hidden="true" />
                        <span>{c}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              </div>

              {/* Illustrative route strip */}
              <div className="relative mt-5">
                <p className="text-[0.65rem] font-bold uppercase tracking-[0.18em] text-brand-gold">
                  Illustrative route
                </p>
                <ol className="mt-2 flex flex-wrap items-center gap-1.5 text-[0.7rem] text-neutral-200">
                  {m.route.map((step, i) => (
                    <li key={step} className="flex items-center gap-1.5">
                      <span className="rounded-full border border-brand-card-border bg-brand-card-input px-2.5 py-1">
                        {step}
                      </span>
                      {i < m.route.length - 1 ? (
                        <ArrowRight className="h-3 w-3 text-brand-gold/70" aria-hidden="true" />
                      ) : null}
                    </li>
                  ))}
                </ol>
              </div>

              <p className="relative mt-4 rounded-md border border-brand-gold/20 bg-brand-gold/5 px-3 py-2 text-[0.72rem] leading-snug text-neutral-300 sm:text-xs">
                <span className="font-semibold text-brand-gold">Note: </span>
                {m.note}
              </p>
            </li>
          );
        })}
      </ul>
    </section>
  );
}
