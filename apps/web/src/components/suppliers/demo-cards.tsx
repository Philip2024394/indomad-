import { MapPin, Factory, ShieldAlert } from 'lucide-react';

/**
 * Supplier profile cards (brief §4).
 *
 * EXPLICITLY LABELLED DEMONSTRATION LAYOUT — no real supplier is named,
 * no verification badge is shown. Three placeholder shapes illustrate the
 * future profile format only. Verification status is deliberately rendered
 * as "Example layout — no verification claim" to satisfy the brief's rule:
 * "Never display a verification badge unless the required checks have
 * actually been completed."
 */
type DemoSupplier = {
  id: string;
  type: string;
  location: string;
  categories: ReadonlyArray<string>;
  moq: string;
  custom: string;
  samples: string;
  blurb: string;
};

const DEMOS: ReadonlyArray<DemoSupplier> = [
  {
    id: 'demo-a',
    type: 'Furniture manufacturer',
    location: 'Central Java',
    categories: ['Furniture', 'Woodwork', 'Interiors'],
    moq: 'From small quantities',
    custom: 'Custom production supported',
    samples: 'Samples available on request',
    blurb:
      'This is an illustrative supplier card. A real listing would describe the manufacturer, its facility, product focus and the quantities and specifications it typically produces for international buyers.',
  },
  {
    id: 'demo-b',
    type: 'Textile workshop',
    location: 'West Java',
    categories: ['Clothing', 'Textiles', 'Uniforms'],
    moq: 'Workshop-scale MOQs',
    custom: 'Custom patterns and sizing',
    samples: 'Sample runs supported',
    blurb:
      'Placeholder only. A real textile workshop profile would include materials, finishing capabilities, approved compliance evidence where applicable and recent production examples.',
  },
  {
    id: 'demo-c',
    type: 'Handicraft trading company',
    location: 'Bali',
    categories: ['Handicrafts', 'Décor', 'Gifts'],
    moq: 'Mixed-item orders welcome',
    custom: 'Private-label options',
    samples: 'Sample pack available',
    blurb:
      'Example tile only. Real trading-company profiles would describe the supplier network being represented and how orders are consolidated through the trader.',
  },
];

export function SupplierDemoCards() {
  return (
    <section
      aria-labelledby="demo-cards-heading"
      className="relative mx-auto w-full max-w-container px-5 py-6 sm:px-8"
    >
      <div className="rounded-xl border border-dashed border-brand-gold/40 bg-brand-card-dark/60 px-4 py-3">
        <p className="text-[0.65rem] font-semibold uppercase tracking-[0.2em] text-brand-gold">
          Example profile layout &mdash; not a real supplier listing
        </p>
        <h2 id="demo-cards-heading" className="mt-1 text-sm font-bold text-white">
          Illustrative cards only. Live suppliers will appear here once published.
        </h2>
      </div>

      <ul className="mt-5 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {DEMOS.map((s) => (
          <li
            key={s.id}
            className="relative overflow-hidden rounded-2xl border border-brand-card-border bg-brand-card-dark shadow-xl"
          >
            {/* Image placeholder — intentionally not a fabricated factory photo */}
            <div
              aria-hidden="true"
              className="relative h-28 w-full border-b border-brand-card-border bg-gradient-to-br from-brand-gold/20 via-brand-card-input to-brand-navy"
            >
              <div className="absolute inset-0 flex items-center justify-center">
                <Factory className="h-10 w-10 text-brand-gold/60" aria-hidden="true" />
              </div>
              <span className="absolute left-3 top-3 rounded-full border border-dashed border-brand-gold/50 bg-black/40 px-2 py-0.5 text-[0.6rem] font-semibold uppercase tracking-wide text-brand-gold">
                Example
              </span>
            </div>

            <div className="p-4">
              <div className="flex items-start justify-between gap-2">
                <div>
                  <h3 className="text-sm font-bold text-white">{s.type}</h3>
                  <p className="mt-0.5 flex items-center gap-1 text-[0.7rem] text-neutral-300">
                    <MapPin className="h-3 w-3 text-brand-gold" aria-hidden="true" />
                    {s.location}
                  </p>
                </div>
                <span
                  className="inline-flex items-center gap-1 rounded-full border border-neutral-500/50 bg-neutral-500/10 px-2 py-0.5 text-[0.55rem] font-semibold uppercase tracking-wide text-neutral-300"
                  title="No verification claim — demonstration layout only"
                >
                  <ShieldAlert className="h-3 w-3" aria-hidden="true" />
                  No verification claim
                </span>
              </div>

              <ul className="mt-3 flex flex-wrap gap-1.5">
                {s.categories.map((c) => (
                  <li
                    key={c}
                    className="rounded-full border border-brand-card-border bg-brand-card-input px-2 py-0.5 text-[0.6rem] text-neutral-200"
                  >
                    {c}
                  </li>
                ))}
              </ul>

              <dl className="mt-3 grid grid-cols-1 gap-1 text-[0.7rem] text-neutral-300">
                <div className="flex gap-1.5">
                  <dt className="font-semibold text-neutral-400">MOQ:</dt>
                  <dd>{s.moq}</dd>
                </div>
                <div className="flex gap-1.5">
                  <dt className="font-semibold text-neutral-400">Custom:</dt>
                  <dd>{s.custom}</dd>
                </div>
                <div className="flex gap-1.5">
                  <dt className="font-semibold text-neutral-400">Samples:</dt>
                  <dd>{s.samples}</dd>
                </div>
              </dl>

              <p className="mt-3 text-xs leading-relaxed text-neutral-300">{s.blurb}</p>

              <p className="mt-3 text-[0.6rem] italic text-neutral-500">
                Enquiries are routed through IndonesianMade. No supplier contact
                details are shared until suitability has been reviewed.
              </p>
            </div>
          </li>
        ))}
      </ul>
    </section>
  );
}
