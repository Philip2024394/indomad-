import {
  MessagesSquare,
  ClipboardList,
  Activity,
  ShieldCheck,
  PackageCheck,
} from 'lucide-react';
import type { LucideIcon } from 'lucide-react';

/**
 * How We Work (brief §3).
 *
 * Five-step process description. Explains how the team protects the
 * buyer&rsquo;s interests through clear communication, agreed
 * specifications, production follow-up, quality checks and shipment
 * coordination.
 *
 * Deliberately *not* framed as a guarantee ("we promise your deadlines
 * will be met") per the owner&rsquo;s explicit recommendation. The
 * language describes how milestones are monitored and how delays are
 * communicated, not a promise of perfect delivery.
 */
type Step = {
  Icon: LucideIcon;
  title: string;
  body: string;
};

const STEPS: ReadonlyArray<Step> = [
  {
    Icon: MessagesSquare,
    title: 'Clear communication',
    body: 'A single professional point of contact. Requirements, questions and progress updates in plain English, translated into Indonesian for the supplier where needed.',
  },
  {
    Icon: ClipboardList,
    title: 'Agreed specifications',
    body: 'Before anything is produced, product specifications are documented and agreed. That becomes the reference every subsequent sample, check and shipment is measured against.',
  },
  {
    Icon: Activity,
    title: 'Production follow-up',
    body: 'We follow production against the agreed milestones. If a milestone slips, we tell the buyer honestly, propose a corrective action and keep the plan realistic rather than optimistic.',
  },
  {
    Icon: ShieldCheck,
    title: 'Documented quality checks',
    body: 'Independent, documented quality checks against the agreed specification. Findings are shared in writing with photographs. We do not quietly approve work that does not meet the standard.',
  },
  {
    Icon: PackageCheck,
    title: 'Shipment coordination',
    body: 'Export preparation, documentation and freight coordination through to dispatch. Where container supervision is agreed, the loading is attended and recorded.',
  },
];

export function WhoWeAreHowWeWork() {
  return (
    <section
      id="how-we-work"
      aria-labelledby="how-we-work-heading"
      className="relative mx-auto w-full max-w-container px-5 py-14 sm:px-8"
    >
      <p className="text-[0.65rem] font-semibold uppercase tracking-[0.2em] text-brand-gold">
        How We Work
      </p>
      <h2
        id="how-we-work-heading"
        className="mt-2 text-2xl font-bold leading-tight text-white sm:text-4xl"
      >
        Local knowledge.
        <span className="mt-1 block text-brand-gold">
          International expectations.
        </span>
      </h2>
      <p className="mt-3 max-w-3xl text-sm leading-relaxed text-neutral-300 sm:text-base">
        Our work brings together manufacturing experience, local Indonesian
        representation and an understanding of international buyers. We aim to
        establish relationships that last beyond a single transaction &mdash;
        understanding the customer&rsquo;s requirements, communicating clearly
        with suppliers, monitoring agreed production milestones and addressing
        issues before they become unnecessary delays.
      </p>

      <ol className="mt-8 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {STEPS.map((s, i) => {
          const Icon = s.Icon;
          return (
            <li
              key={s.title}
              className="rounded-2xl border border-brand-card-border bg-brand-card-dark p-5 shadow-sm"
            >
              <div className="flex items-center gap-3">
                <span className="inline-flex h-9 w-9 flex-none items-center justify-center rounded-lg bg-brand-gold/10 text-brand-gold ring-1 ring-brand-gold/30">
                  <Icon className="h-4 w-4" aria-hidden="true" />
                </span>
                <p className="text-[0.6rem] font-semibold uppercase tracking-[0.2em] text-brand-gold">
                  Step {String(i + 1).padStart(2, '0')}
                </p>
              </div>
              <h3 className="mt-3 text-sm font-bold text-white sm:text-base">
                {s.title}
              </h3>
              <p className="mt-1 text-[0.78rem] leading-relaxed text-neutral-300">
                {s.body}
              </p>
            </li>
          );
        })}
      </ol>

      <p className="mt-8 max-w-3xl text-sm leading-relaxed text-neutral-300 sm:text-base">
        We believe successful sourcing is not simply about finding the lowest
        price. It is about finding the right supplier, achieving the required
        standard and building a dependable process that works for everyone
        involved.
      </p>
    </section>
  );
}
