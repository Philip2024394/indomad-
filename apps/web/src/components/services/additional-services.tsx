import { Beaker, Container, Warehouse, FlaskConical, Tag } from 'lucide-react';

/**
 * Additional services grid (brief §2 + §H–K).
 * Compact 2-column mobile / 3-column tablet grid of secondary services
 * that round out the "complete journey" positioning.
 */
const ITEMS = [
  {
    Icon: Beaker,
    title: 'Samples & product development',
    body: 'Arrange prototypes, samples and revisions before bulk production.',
  },
  {
    Icon: Container,
    title: 'Cargo consolidation',
    body: 'Coordinate products from multiple suppliers into one shipment where practical.',
  },
  {
    Icon: Warehouse,
    title: 'Storage & dispatch coordination',
    body: 'Coordinate temporary storage and shipment readiness where facilities are available.',
  },
  {
    Icon: FlaskConical,
    title: 'Product testing & compliance support',
    body: 'Identify relevant testing requirements and arrange independent testing where needed.',
  },
  {
    Icon: Tag,
    title: 'Private label & branding',
    body: 'Explore custom labels, logos, branded packaging and product presentation.',
  },
] as const;

export function AdditionalServices() {
  return (
    <section
      aria-labelledby="additional-heading"
      className="relative mx-auto w-full max-w-container px-5 py-12 sm:px-8"
    >
      <p className="text-[0.65rem] font-semibold uppercase tracking-[0.2em] text-brand-gold">
        Additional services
      </p>
      <h2
        id="additional-heading"
        className="mt-2 text-xl font-bold text-white sm:text-2xl"
      >
        Everything else that keeps a sourcing journey moving.
      </h2>

      <ul className="mt-5 grid grid-cols-1 gap-3 sm:grid-cols-2">
        {ITEMS.map(({ Icon, title, body }) => (
          <li
            key={title}
            className="rounded-xl border border-brand-card-border bg-brand-card-dark p-4"
          >
            <span className="inline-flex h-9 w-9 items-center justify-center rounded-lg bg-brand-gold/15 text-brand-gold ring-1 ring-brand-gold/40">
              <Icon className="h-4 w-4" aria-hidden="true" />
            </span>
            <h3 className="mt-3 text-sm font-bold text-white">{title}</h3>
            <p className="mt-1 text-xs leading-relaxed text-neutral-300">{body}</p>
          </li>
        ))}
      </ul>
    </section>
  );
}
