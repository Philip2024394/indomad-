import {
  Info,
  Receipt,
  Handshake,
  Factory,
  ShieldCheck,
  MessageSquare,
  Repeat,
  type LucideIcon,
} from 'lucide-react';

/**
 * "We want to grow with your business" &mdash; relationship commitments.
 *
 * Preservation rule #3 (Founder, tree analogy): the arc from a single
 * sample to regular container shipments is framed as possibility, not
 * promise. The seven commitments below describe what "successful
 * relationship" means to IndonesianMade in the Founder's exact words.
 */
type Promise = {
  Icon: LucideIcon;
  label: string;
};

const PROMISES: ReadonlyArray<Promise> = [
  { Icon: Info,          label: 'You receive honest information.' },
  { Icon: Receipt,       label: 'You understand the costs involved.' },
  { Icon: Handshake,     label: 'Your requirements are taken seriously.' },
  { Icon: Factory,       label: 'Manufacturers understand your specifications.' },
  { Icon: ShieldCheck,   label: 'Quality expectations are maintained.' },
  { Icon: MessageSquare, label: 'Communication remains professional.' },
  { Icon: Repeat,        label: 'Both parties benefit from an ongoing relationship.' },
];

export function GrowTogether() {
  return (
    <section
      aria-labelledby="grow-together-heading"
      className="relative mx-auto w-full max-w-container px-5 py-14 sm:px-8"
    >
      <p className="text-[0.65rem] font-semibold uppercase tracking-[0.2em] text-brand-gold">
        We want to grow with your business
      </p>
      <h2
        id="grow-together-heading"
        className="mt-2 text-2xl font-bold leading-tight text-white sm:text-3xl"
      >
        We are not interested in treating customers as one-off enquiries.
      </h2>
      <div className="mt-4 max-w-3xl space-y-3 text-sm leading-relaxed text-neutral-200 sm:text-base">
        <p>
          We want to develop relationships where we understand your
          business, your products, your customers and your long-term
          objectives.
        </p>
        <p>
          As your business develops, your sourcing requirements may
          change. Today you might need assistance obtaining a sample.
          Tomorrow you might need a manufacturer producing hundreds of
          units. Later, you may require regular container shipments.
        </p>
        <p className="font-semibold text-brand-gold">
          We want to be there throughout that journey.
        </p>
      </div>

      <p className="mt-8 text-[0.65rem] font-semibold uppercase tracking-[0.2em] text-brand-gold">
        A successful relationship means
      </p>
      <ul className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {PROMISES.map(({ Icon, label }) => (
          <li
            key={label}
            className="flex items-start gap-3 rounded-xl border border-brand-card-border bg-brand-card-dark/90 p-4 backdrop-blur-sm"
          >
            <span className="inline-flex h-9 w-9 flex-none items-center justify-center rounded-lg bg-brand-gold/15 text-brand-gold ring-1 ring-brand-gold/40">
              <Icon className="h-4 w-4" aria-hidden="true" />
            </span>
            <p className="min-w-0 text-sm leading-relaxed text-neutral-100">
              {label}
            </p>
          </li>
        ))}
      </ul>
    </section>
  );
}
