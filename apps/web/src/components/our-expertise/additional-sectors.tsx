import {
  Armchair,
  Leaf,
  Home,
  Hotel,
  TreePine,
  Hammer,
  Wrench,
  Briefcase,
  Footprints,
  Flower2,
  Gift,
  Boxes,
  type LucideIcon,
} from 'lucide-react';

/**
 * Additional sectors (brief: Additional Areas of Manufacturing Expertise).
 *
 * Framed as "can also investigate" — never as current capacity. Honours the
 * brief's "subject to supplier verification and specialist availability"
 * qualifier.
 */
type Sector = { label: string; Icon: LucideIcon };

const SECTORS: ReadonlyArray<Sector> = [
  { label: 'Rattan and wicker products', Icon: Armchair },
  { label: 'Bamboo products', Icon: TreePine },
  { label: 'Wooden homeware and decorations', Icon: Home },
  { label: 'Home furnishings', Icon: Home },
  { label: 'Hospitality and hotel supplies', Icon: Hotel },
  { label: 'Outdoor furniture and garden products', Icon: Flower2 },
  { label: 'Metal fabrication', Icon: Wrench },
  { label: 'Industrial and commercial goods', Icon: Hammer },
  { label: 'Bags and travel accessories', Icon: Briefcase },
  { label: 'Footwear and leather accessories', Icon: Footprints },
  { label: 'Natural materials and handicrafts', Icon: Leaf },
  { label: 'Retail and promotional products', Icon: Gift },
  { label: 'Custom OEM and private-label goods', Icon: Boxes },
];

export function AdditionalSectors() {
  return (
    <section
      aria-labelledby="additional-sectors-heading"
      className="relative mx-auto w-full max-w-container px-5 py-12 sm:px-8"
    >
      <p className="text-[0.65rem] font-semibold uppercase tracking-[0.2em] text-brand-gold">
        Additional areas of manufacturing expertise
      </p>
      <h2 id="additional-sectors-heading" className="mt-2 text-xl font-bold text-white sm:text-2xl">
        A Broader Indonesian Manufacturing Base.
      </h2>
      <p className="mt-3 max-w-3xl text-sm leading-relaxed text-neutral-300">
        Indonesia has a diverse manufacturing and production base. Beyond
        our seven specialist disciplines, our sourcing network can
        investigate opportunities in other sectors, subject to supplier
        verification and specialist availability.
      </p>

      <ul className="mt-6 grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-3">
        {SECTORS.map(({ label, Icon }) => (
          <li
            key={label}
            className="flex items-start gap-3 rounded-xl border border-brand-card-border bg-brand-card-dark p-4"
          >
            <span className="inline-flex h-8 w-8 flex-none items-center justify-center rounded-lg bg-brand-gold/10 text-brand-gold ring-1 ring-brand-gold/30">
              <Icon className="h-4 w-4" aria-hidden="true" />
            </span>
            <p className="text-xs leading-relaxed text-neutral-100 sm:text-sm">{label}</p>
          </li>
        ))}
      </ul>

      <p className="mt-5 rounded-md border border-brand-card-border bg-brand-card-dark px-4 py-3 text-[0.72rem] italic leading-relaxed text-neutral-300 sm:text-xs">
        Where specialist technical knowledge or independent certification is
        required for a product category, we arrange appropriate professional
        support from qualified third parties.
      </p>
    </section>
  );
}
