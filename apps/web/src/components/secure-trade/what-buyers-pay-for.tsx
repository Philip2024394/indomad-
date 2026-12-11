import { Search, ShieldCheck, Handshake, ClipboardCheck, MessageSquare, Ship } from 'lucide-react';
import { cn } from '@/lib/utils';

/**
 * What buyers are actually paying for (brief §6).
 *
 * Six premium service panels 01–06, numbered editorial style consistent
 * with the Services page core-services section. Every claim is anchored
 * to a verification note so buyers aren't led to assume more than is
 * agreed in a given engagement.
 */
type Service = {
  number: string;
  tag: string;
  title: string;
  body: string;
  Icon: typeof Search;
  note?: string;
};

const SERVICES: ReadonlyArray<Service> = [
  {
    number: '01',
    tag: 'Discovery',
    title: 'Supplier discovery',
    body: 'Find suitable Indonesian manufacturers, factories, workshops and suppliers based on your product requirements, specification, quantity and destination.',
    Icon: Search,
  },
  {
    number: '02',
    tag: 'Verification',
    title: 'Business and capability checks',
    body: 'Review available business information, supplier identity, claimed capabilities and supporting evidence to the scope agreed for your engagement.',
    Icon: ShieldCheck,
    note: 'The level of verification performed is stated explicitly for each supplier. It never exceeds the checks that have actually been completed.',
  },
  {
    number: '03',
    tag: 'Procurement',
    title: 'Negotiation and procurement support',
    body: 'Help communicate requirements, discuss quotations, clarify minimum order quantities, establish specifications and coordinate commercial discussions.',
    Icon: Handshake,
  },
  {
    number: '04',
    tag: 'Quality',
    title: 'Samples and quality coordination',
    body: 'Coordinate samples and agreed inspection requirements. Where independent inspection is needed, arrange or refer you to an appropriately qualified independent provider.',
    Icon: ClipboardCheck,
    note: 'IndonesianMade-coordinated checks are not the same as independent third-party inspection. Scope and limits are agreed before work begins.',
  },
  {
    number: '05',
    tag: 'Coordination',
    title: 'Local production and supplier coordination',
    body: 'Maintain communication with the relevant parties, follow up agreed milestones and help address issues during the sourcing process.',
    Icon: MessageSquare,
  },
  {
    number: '06',
    tag: 'Freight',
    title: 'Export and freight coordination',
    body: 'Help coordinate packaging, documentation and freight arrangements with the relevant providers.',
    Icon: Ship,
    note: 'Customs clearance, certification and transport remain the responsibility of the respective providers and are governed by applicable regulations.',
  },
];

export function WhatBuyersPayFor() {
  return (
    <section
      aria-labelledby="what-buyers-pay-heading"
      className="relative mx-auto w-full max-w-container px-5 py-12 sm:px-8"
    >
      <p className="text-[0.65rem] font-semibold uppercase tracking-[0.2em] text-brand-gold">
        What buyers are paying for
      </p>
      <h2
        id="what-buyers-pay-heading"
        className="mt-2 text-xl font-bold text-white sm:text-2xl"
      >
        More Than Sourcing. Professional Support on the Ground.
      </h2>

      <ul className="mt-6 space-y-4">
        {SERVICES.map((svc, idx) => (
          <li
            key={svc.number}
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
              {svc.number}
            </span>
            <div className="relative flex items-start gap-3">
              <span className="inline-flex h-10 w-10 flex-none items-center justify-center rounded-lg bg-brand-gold/15 text-brand-gold ring-1 ring-brand-gold/40">
                <svc.Icon className="h-5 w-5" aria-hidden="true" />
              </span>
              <div className="min-w-0 flex-1">
                <p className="text-[0.62rem] font-semibold uppercase tracking-[0.2em] text-brand-gold">
                  {svc.number} &middot; {svc.tag}
                </p>
                <h3 className="mt-1 text-base font-bold leading-snug text-white sm:text-lg">
                  {svc.title}
                </h3>
                <p className="mt-2 text-sm leading-relaxed text-neutral-200">{svc.body}</p>
                {svc.note ? (
                  <p className="mt-3 rounded-md border border-brand-gold/20 bg-brand-gold/5 px-3 py-2 text-[0.72rem] leading-snug text-neutral-300 sm:text-xs">
                    <span className="font-semibold text-brand-gold">Note: </span>
                    {svc.note}
                  </p>
                ) : null}
              </div>
            </div>
          </li>
        ))}
      </ul>
    </section>
  );
}
