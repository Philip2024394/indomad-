import {
  Gem,
  Package,
  Shirt,
  Briefcase,
  Sofa,
  Lamp,
  Boxes,
  Tag,
  PackageCheck,
  Container,
  type LucideIcon,
} from 'lucide-react';

/**
 * Order-sizes grid &mdash; small orders matter, large orders matter.
 *
 * Preservation rule #1 (Founder): the smallest line item (an individual
 * jewellery sample) sits in the same grid, with the same visual
 * weight, as the largest (a full 40-foot high-cube container). The
 * footer sentence is the Founder's exact words.
 */
type Slot = {
  Icon: LucideIcon;
  label: string;
};

const SLOTS: ReadonlyArray<Slot> = [
  { Icon: Gem,          label: 'Individual jewellery samples' },
  { Icon: Package,      label: 'Small product trial orders' },
  { Icon: Shirt,        label: 'Clothing and garment samples' },
  { Icon: Briefcase,    label: 'Leather goods and accessories' },
  { Icon: Sofa,         label: 'Furniture and kitchen sets' },
  { Icon: Lamp,         label: 'Homeware and decorative products' },
  { Icon: Boxes,        label: 'Wholesale retail purchases' },
  { Icon: Tag,          label: 'Private-label manufacturing' },
  { Icon: PackageCheck, label: 'Pallet and consolidated shipments' },
  { Icon: Container,    label: 'Full 20-foot and 40-foot container consignments' },
];

export function OrderSizes() {
  return (
    <section
      aria-labelledby="order-sizes-heading"
      className="relative mx-auto w-full max-w-container px-5 py-14 sm:px-8"
    >
      <p className="text-[0.65rem] font-semibold uppercase tracking-[0.2em] text-brand-gold">
        Order sizes we accommodate
      </p>
      <h2
        id="order-sizes-heading"
        className="mt-2 text-2xl font-bold leading-tight text-white sm:text-3xl"
      >
        Small orders matter. Large orders matter.
        <span className="mt-1 block text-brand-gold">Quality always matters.</span>
      </h2>
      <p className="mt-3 max-w-3xl text-sm leading-relaxed text-neutral-200 sm:text-base">
        Our services are designed to accommodate different purchasing
        requirements &mdash; from:
      </p>

      <ul className="mt-6 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {SLOTS.map(({ Icon, label }) => (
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

      <div className="mt-6 rounded-2xl border border-brand-gold/30 bg-brand-gold/5 p-5 sm:p-6">
        <p className="text-sm leading-relaxed text-neutral-100 sm:text-base">
          We recognise that a small initial order can be the beginning
          of a substantial commercial relationship.
        </p>
        <p className="mt-2 text-sm font-semibold leading-relaxed text-brand-gold sm:text-base">
          We will not judge your potential by the size of your first
          purchase.
        </p>
      </div>
    </section>
  );
}
