import { Plane, Search, Users, MessagesSquare, AlertOctagon } from 'lucide-react';

/**
 * Why professional representation is worth the cost (brief §9).
 *
 * Qualitative cost-comparison panel. No invented savings percentages and
 * no guaranteed financial benefits. If a numerical comparison is ever
 * surfaced, it has to be based on real quotes or explicitly labelled as
 * an illustrative example — this section stays qualitative deliberately.
 */
const COSTS = [
  { Icon: Plane, title: 'Independent travel and local visits', body: 'Flights, accommodation, interpreters, transfers and the time away from your business required for one or more supplier visits.' },
  { Icon: Search, title: 'Time spent finding and assessing suppliers', body: 'Research, enquiries, follow-up correspondence and comparison work across multiple candidates.' },
  { Icon: Users, title: 'Arranging separate local service providers', body: 'Sourcing and contracting each inspector, packaging provider, freight forwarder and documentation agent individually.' },
  { Icon: MessagesSquare, title: 'Managing communication across multiple parties', body: 'Timezone-sensitive coordination with suppliers, service providers and your own team.' },
  { Icon: AlertOctagon, title: 'Delays or unsuitable production', body: 'Rework, re-ordering, re-shipping and the commercial impact of an order that does not meet the agreed specification.' },
] as const;

export function CommercialLogic() {
  return (
    <section
      aria-labelledby="commercial-logic-heading"
      className="relative mx-auto w-full max-w-container px-5 py-12 sm:px-8"
    >
      <p className="text-[0.65rem] font-semibold uppercase tracking-[0.2em] text-brand-gold">
        The commercial logic
      </p>
      <h2
        id="commercial-logic-heading"
        className="mt-2 text-xl font-bold text-white sm:text-2xl"
      >
        The Cost of Professional Support Versus the Cost of Getting It Wrong.
      </h2>
      <p className="mt-3 max-w-3xl text-sm leading-relaxed text-neutral-300">
        A sourcing fee should be evaluated against the value of professional
        time, supplier research, local coordination, clearer specifications,
        better documentation and the earlier identification of potential
        problems. An overseas buyer may otherwise need to arrange their own
        local representatives, translators, supplier visits, inspections and
        coordination. A professional service brings those activities together
        under one agreed scope.
      </p>

      <ul className="mt-6 grid grid-cols-1 gap-3 sm:grid-cols-2">
        {COSTS.map(({ Icon, title, body }) => (
          <li
            key={title}
            className="flex gap-3 rounded-xl border border-brand-card-border bg-brand-card-dark p-4"
          >
            <span className="inline-flex h-9 w-9 flex-none items-center justify-center rounded-lg bg-brand-gold/15 text-brand-gold ring-1 ring-brand-gold/40">
              <Icon className="h-4 w-4" aria-hidden="true" />
            </span>
            <div>
              <h3 className="text-sm font-bold text-white">{title}</h3>
              <p className="mt-1 text-xs leading-relaxed text-neutral-300">{body}</p>
            </div>
          </li>
        ))}
      </ul>

      <p className="mt-5 rounded-md border border-brand-card-border bg-brand-card-dark px-4 py-3 text-[0.72rem] italic leading-relaxed text-neutral-300 sm:text-xs">
        No savings percentages or guaranteed financial benefits are stated here.
        Any numerical comparison shared during an engagement is based on real
        quotes or is clearly labelled as an illustrative example.
      </p>
    </section>
  );
}
