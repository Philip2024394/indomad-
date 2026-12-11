import {
  Shirt,
  Sofa,
  Gift,
  Leaf,
  Cog,
  Sparkles,
  HardHat,
  Package,
  Footprints,
  Briefcase,
  Home,
  Cpu,
} from 'lucide-react';

/**
 * Supplier category directory (brief §2).
 *
 * The Founder brief recommends category photography. Approved brand assets
 * do not currently include dedicated category imagery, so each tile uses a
 * distinctive gradient + icon + category-specific colour wash. When real
 * photography is approved later, the tile component can swap in a CSS
 * background-image without touching the directory data.
 */
type Category = {
  id: string;
  title: string;
  body: string;
  Icon: typeof Shirt;
  tint: string;
};

const CATEGORIES: ReadonlyArray<Category> = [
  {
    id: 'clothing-textiles',
    title: 'Clothing & Textiles',
    body: 'Garments, fabrics, uniforms and fashion.',
    Icon: Shirt,
    tint: 'from-rose-500/30 via-rose-400/10 to-transparent',
  },
  {
    id: 'furniture-woodwork',
    title: 'Furniture & Woodwork',
    body: 'Furniture, timber products and interiors.',
    Icon: Sofa,
    tint: 'from-amber-500/30 via-amber-400/10 to-transparent',
  },
  {
    id: 'handicrafts-gifts',
    title: 'Handicrafts & Gifts',
    body: 'Decorative products, crafts and gifts.',
    Icon: Gift,
    tint: 'from-fuchsia-500/30 via-fuchsia-400/10 to-transparent',
  },
  {
    id: 'food-agriculture',
    title: 'Food & Agriculture',
    body: 'Agricultural products and processed foods.',
    Icon: Leaf,
    tint: 'from-emerald-500/30 via-emerald-400/10 to-transparent',
  },
  {
    id: 'industrial-engineering',
    title: 'Industrial & Engineering',
    body: 'Metalwork, components and equipment.',
    Icon: Cog,
    tint: 'from-slate-400/30 via-slate-300/10 to-transparent',
  },
  {
    id: 'beauty-personal-care',
    title: 'Beauty & Personal Care',
    body: 'Personal care, cosmetics and ingredients.',
    Icon: Sparkles,
    tint: 'from-pink-500/30 via-pink-400/10 to-transparent',
  },
  {
    id: 'building-materials',
    title: 'Building Materials',
    body: 'Construction materials, fittings and finishes.',
    Icon: HardHat,
    tint: 'from-orange-500/30 via-orange-400/10 to-transparent',
  },
  {
    id: 'packaging',
    title: 'Packaging',
    body: 'Cartons, labels and shipment packaging.',
    Icon: Package,
    tint: 'from-yellow-500/30 via-yellow-400/10 to-transparent',
  },
  {
    id: 'footwear-leather',
    title: 'Footwear & Leather',
    body: 'Footwear, leather goods and accessories.',
    Icon: Footprints,
    tint: 'from-stone-400/30 via-stone-300/10 to-transparent',
  },
  {
    id: 'homewares',
    title: 'Homewares',
    body: 'Kitchenware, décor and household items.',
    Icon: Home,
    tint: 'from-teal-500/30 via-teal-400/10 to-transparent',
  },
  {
    id: 'electronics',
    title: 'Electronics',
    body: 'Electronic components and assembled products.',
    Icon: Cpu,
    tint: 'from-sky-500/30 via-sky-400/10 to-transparent',
  },
  {
    id: 'other',
    title: 'Other Products',
    body: 'Additional categories as the directory expands.',
    Icon: Briefcase,
    tint: 'from-indigo-500/30 via-indigo-400/10 to-transparent',
  },
];

export function SupplierCategories() {
  return (
    <section
      id="categories"
      aria-labelledby="suppliers-categories-heading"
      className="relative mx-auto w-full max-w-container px-5 py-12 sm:px-8"
    >
      <p className="text-[0.65rem] font-semibold uppercase tracking-[0.2em] text-brand-gold">
        Supplier categories
      </p>
      <h2
        id="suppliers-categories-heading"
        className="mt-2 text-xl font-bold text-white sm:text-2xl"
      >
        Explore Indonesian supplier categories.
      </h2>
      <p className="mt-2 text-sm text-neutral-300">
        Categories expand as suppliers join IndonesianMade. Tiles are a visual guide
        &mdash; actual supplier availability is confirmed during an enquiry.
      </p>

      <ul className="mt-6 grid grid-cols-2 gap-3 sm:grid-cols-3">
        {CATEGORIES.map(({ id, title, body, Icon, tint }) => (
          <li key={id}>
            <a
              href={`#supplier-search`}
              aria-label={`Browse ${title}`}
              className="group relative block overflow-hidden rounded-xl border border-brand-card-border bg-brand-card-dark p-4 transition hover:border-brand-gold focus:outline-none focus:ring-2 focus:ring-brand-gold"
            >
              <div
                aria-hidden="true"
                className={`pointer-events-none absolute inset-0 bg-gradient-to-br ${tint}`}
              />
              <div className="relative flex flex-col gap-2">
                <span className="inline-flex h-9 w-9 flex-none items-center justify-center rounded-lg bg-brand-gold/15 text-brand-gold ring-1 ring-brand-gold/40">
                  <Icon className="h-4 w-4" aria-hidden="true" />
                </span>
                <h3 className="text-sm font-bold leading-tight text-white group-hover:text-brand-gold">
                  {title}
                </h3>
                <p className="text-[0.7rem] leading-snug text-neutral-300">{body}</p>
              </div>
            </a>
          </li>
        ))}
      </ul>
    </section>
  );
}
