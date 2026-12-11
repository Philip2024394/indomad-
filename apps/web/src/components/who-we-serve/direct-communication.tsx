import {
  Phone,
  Scissors,
  Ruler,
  Hammer,
  PackageOpen,
  Clock,
  BadgeCheck,
  Ship,
  ShieldAlert,
  type LucideIcon,
} from 'lucide-react';

/**
 * Direct communication section.
 *
 * Preservation rule #2 (Founder): direct expertise is a selling point.
 * Customers can speak with people who understand the product, its
 * finish and manufacturing requirements &mdash; not merely a sales
 * intermediary.
 *
 * The trailing "agreed specifications are our reference point" block
 * carries over the Container Supervision page's no-compromise doctrine
 * so the two surfaces are consistent.
 */
type Topic = {
  Icon: LucideIcon;
  label: string;
};

const TOPICS: ReadonlyArray<Topic> = [
  { Icon: BadgeCheck,  label: 'The level of finish expected.' },
  { Icon: Scissors,    label: 'Product materials and specifications.' },
  { Icon: Hammer,      label: 'Workmanship and construction.' },
  { Icon: PackageOpen, label: 'Packaging and presentation.' },
  { Icon: Clock,       label: 'Manufacturing timescales.' },
  { Icon: Ruler,       label: 'Quality expectations.' },
  { Icon: Ship,        label: 'Production and shipping arrangements.' },
];

export function DirectCommunication() {
  return (
    <section
      aria-labelledby="direct-communication-heading"
      className="relative mx-auto w-full max-w-container px-5 py-14 sm:px-8"
    >
      <p className="text-[0.65rem] font-semibold uppercase tracking-[0.2em] text-brand-gold">
        Direct communication
      </p>
      <h2
        id="direct-communication-heading"
        className="mt-2 text-2xl font-bold leading-tight text-white sm:text-3xl"
      >
        Talk to people who understand your product
        <span className="mt-1 block text-brand-gold">&mdash; not just a sales intermediary.</span>
      </h2>

      <div className="mt-6 grid grid-cols-1 gap-5 lg:grid-cols-5">
        <div className="space-y-3 lg:col-span-3">
          <p className="text-sm leading-relaxed text-neutral-200 sm:text-base">
            One of the biggest difficulties with international sourcing
            is communication. A buyer may have very specific
            expectations concerning product finish, materials,
            dimensions, construction, packaging, production schedules
            and delivery deadlines.
          </p>
          <p className="text-sm leading-relaxed text-neutral-200 sm:text-base">
            Those requirements need to be understood correctly by the
            manufacturer.
          </p>
          <p className="text-sm font-semibold leading-relaxed text-brand-gold sm:text-base">
            At IndonesianMade, we place importance on direct
            communication with people who understand the products and
            the standards being requested.
          </p>
          <p className="text-sm leading-relaxed text-neutral-200 sm:text-base">
            Where appropriate, customers can communicate by telephone
            with personnel who understand their particular
            manufacturing requirements and can discuss:
          </p>
        </div>
        <div className="lg:col-span-2">
          <div className="rounded-2xl border border-brand-card-border bg-brand-card-dark/90 p-5 backdrop-blur-sm">
            <p className="inline-flex items-center gap-2 text-[0.65rem] font-bold uppercase tracking-[0.2em] text-brand-gold">
              <Phone className="h-3.5 w-3.5" aria-hidden="true" />
              Topics you can raise directly
            </p>
            <ul className="mt-4 space-y-2.5">
              {TOPICS.map(({ Icon, label }) => (
                <li key={label} className="flex items-start gap-2.5">
                  <Icon className="mt-0.5 h-4 w-4 flex-none text-brand-gold" aria-hidden="true" />
                  <span className="text-sm leading-relaxed text-neutral-100">{label}</span>
                </li>
              ))}
            </ul>
          </div>
        </div>
      </div>

      <div className="mt-8 rounded-2xl border border-brand-gold/40 bg-brand-gold/10 p-5 sm:p-6">
        <p className="inline-flex items-center gap-2 text-[0.65rem] font-bold uppercase tracking-[0.2em] text-brand-gold">
          <ShieldAlert className="h-3.5 w-3.5" aria-hidden="true" />
          Your agreed specifications are our reference point
        </p>
        <p className="mt-3 text-sm leading-relaxed text-neutral-100 sm:text-base">
          We believe that clear conversations at the beginning can
          prevent expensive misunderstandings later.
        </p>
        <p className="mt-2 text-sm leading-relaxed text-neutral-100 sm:text-base">
          We do not lower the agreed quality, finish or packaging
          requirements simply to accommodate a manufacturer&rsquo;s
          preferences. If a change is necessary, it must be discussed,
          verified and approved by you before it is accepted.
        </p>
        <p className="mt-3 text-sm font-semibold leading-relaxed text-brand-gold sm:text-base">
          Nothing below your agreed requirements is acceptable without
          your approval.
        </p>
      </div>
    </section>
  );
}
