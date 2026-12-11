'use client';

import { useState } from 'react';
import { cn } from '@/lib/utils';

/**
 * Interactive sourcing journey — 7 stages per Founder brief §4.
 * Visitor selects a stage; the right-hand panel shows a short explanation.
 * Works on both mobile (stacked) and desktop (two-column).
 */
type Stage = {
  id: string;
  number: string;
  title: string;
  body: string;
};

const STAGES: ReadonlyArray<Stage> = [
  {
    id: 's1',
    number: '01',
    title: 'Tell us what you need',
    body: 'Share your product, photographs, specifications, target quantity and destination. A rough idea is fine — we help refine the brief.',
  },
  {
    id: 's2',
    number: '02',
    title: 'Find suitable suppliers',
    body: 'We research Indonesian manufacturers, workshops and verified traders that can produce against your specification.',
  },
  {
    id: 's3',
    number: '03',
    title: 'Compare quotations and samples',
    body: 'Collect supplier quotations, minimum order quantities, lead-time estimates and sample availability so you can compare like-for-like.',
  },
  {
    id: 's4',
    number: '04',
    title: 'Approve specifications',
    body: 'Confirm materials, dimensions, colours, finishes and agreed quality criteria before production begins.',
  },
  {
    id: 's5',
    number: '05',
    title: 'Production and quality checks',
    body: 'Monitor agreed production milestones. Inspection scope is confirmed in advance — pre-production, in-line or finished-goods.',
  },
  {
    id: 's6',
    number: '06',
    title: 'Packaging and export preparation',
    body: 'Coordinate packaging, labelling, packing lists and the export documentation that your shipment and destination require.',
  },
  {
    id: 's7',
    number: '07',
    title: 'Freight and shipment coordination',
    body: 'Choose an air or sea freight option, coordinate with the freight forwarder and follow the shipment to its destination port.',
  },
];

export function SourcingJourney() {
  const [activeId, setActiveId] = useState<string>(STAGES[0]!.id);
  const active = STAGES.find((s) => s.id === activeId) ?? STAGES[0]!;

  return (
    <section
      id="journey"
      aria-labelledby="journey-heading"
      className="relative mx-auto w-full max-w-container px-5 py-14 sm:px-8"
    >
      <p className="text-[0.65rem] font-semibold uppercase tracking-[0.2em] text-brand-gold">
        Your order. Managed step by step.
      </p>
      <h2
        id="journey-heading"
        className="mt-2 text-2xl font-bold leading-tight text-white sm:text-3xl"
      >
        A visual journey from brief to shipment.
      </h2>
      <p className="mt-3 text-sm text-neutral-300">
        Use one service at any single stage, or let IndonesianMade coordinate the whole journey.
      </p>

      {/* Stage selector */}
      <ol
        role="tablist"
        aria-label="Sourcing stages"
        className="mt-6 grid grid-cols-7 gap-1 sm:gap-2"
      >
        {STAGES.map((stage) => {
          const selected = stage.id === activeId;
          return (
            <li key={stage.id} className="min-w-0">
              <button
                type="button"
                role="tab"
                aria-selected={selected}
                aria-controls={`panel-${stage.id}`}
                id={`tab-${stage.id}`}
                onClick={() => setActiveId(stage.id)}
                className={cn(
                  'flex h-14 w-full flex-col items-center justify-center rounded-md border px-1 text-center transition',
                  'focus:outline-none focus:ring-2 focus:ring-brand-gold',
                  selected
                    ? 'border-brand-gold bg-brand-gold/15 text-brand-gold'
                    : 'border-white/20 bg-black/30 text-neutral-200 hover:border-brand-gold/60',
                )}
              >
                <span className="text-[0.8rem] font-bold leading-none sm:text-sm">
                  {stage.number}
                </span>
                <span
                  className={cn(
                    'mt-0.5 h-1 w-6 rounded-full',
                    selected ? 'bg-brand-gold' : 'bg-white/30',
                  )}
                  aria-hidden="true"
                />
              </button>
            </li>
          );
        })}
      </ol>

      {/* Active panel */}
      <div
        role="tabpanel"
        id={`panel-${active.id}`}
        aria-labelledby={`tab-${active.id}`}
        className="mt-5 rounded-xl border border-brand-card-border bg-brand-card-dark p-5 shadow-xl"
      >
        <p className="text-[0.65rem] font-semibold uppercase tracking-[0.18em] text-brand-gold">
          Stage {active.number}
        </p>
        <h3 className="mt-1 text-lg font-bold text-white sm:text-xl">{active.title}</h3>
        <p className="mt-2 text-sm leading-relaxed text-neutral-200">{active.body}</p>
      </div>
    </section>
  );
}
