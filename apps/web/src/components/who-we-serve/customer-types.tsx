import { UserPlus, ShoppingCart, Store, Container, Factory, type LucideIcon } from 'lucide-react';
import { ImageSlot } from '@/components/shared/image-slot';

/**
 * Five customer-type panels &mdash; the heart of "Who We Work With".
 *
 * Each panel pairs an admin-upload photograph slot (so the visual
 * identity of each buyer archetype is real, not fabricated) with the
 * Founder's exact prose. The five archetypes match the brief:
 *   1. First-time buyers + entrepreneurs (samples, test runs).
 *   2. eBay / Amazon / marketplace sellers.
 *   3. Independent retailers + shops.
 *   4. Established importers + distributors (pallets to containers).
 *   5. OEM / private-label manufacturers.
 *
 * Preservation rule #1 (Founder): no archetype is positioned as more
 * important than another. Order is scale-ascending for narrative
 * clarity only; sample-buyers appear with the same visual weight as
 * container-buyers.
 */
type Archetype = {
  id: string;
  Icon: LucideIcon;
  eyebrow: string;
  title: string;
  paragraphs: ReadonlyArray<string>;
  imageBrief: string;
  assetKey: string;
};

const ARCHETYPES: ReadonlyArray<Archetype> = [
  {
    id: 'first-time',
    Icon: UserPlus,
    eyebrow: 'First-time buyers & entrepreneurs',
    title: 'You do not need to be an experienced importer to start.',
    paragraphs: [
      'You may never have sourced products internationally before.',
      'You might have an idea, a product you want manufactured or a small quantity you would like to purchase as a test.',
      'We help you understand the sourcing process, investigate suppliers, explore possibilities and take informed first steps.',
    ],
    imageBrief:
      'A first-time buyer holding a small handcrafted Indonesian sample (silver jewellery, a leather cardholder, a small carved piece). Hands and sample in focus; warm daylight. Not a stock photograph of a generic "entrepreneur".',
    assetKey: 'who-we-serve/first-time-buyers.jpg',
  },
  {
    id: 'marketplace',
    Icon: ShoppingCart,
    eyebrow: 'eBay, Amazon & online marketplace sellers',
    title: 'Dependable supply, consistent quality, competitive products.',
    paragraphs: [
      'Online sellers need competitive products, dependable supply and consistent quality.',
      'We help marketplace sellers investigate Indonesian manufacturers and products that may suit their business.',
      'Whether you are testing a new product, expanding an existing range or exploring private-label manufacturing, we help you establish the right supplier relationships.',
    ],
    imageBrief:
      'A seller\u2019s workspace: laptop open on a product listing, a small tray of ready-to-ship Indonesian products beside it, soft daylight. Avoid branded marketplace logos on screen.',
    assetKey: 'who-we-serve/marketplace-sellers.jpg',
  },
  {
    id: 'retailers',
    Icon: Store,
    eyebrow: 'Independent retailers & shops',
    title: 'Products that make commercial sense for your market.',
    paragraphs: [
      'You might own a jewellery shop, furniture store, clothing business, homeware shop, garden centre or specialist retail outlet.',
      'We help retailers investigate Indonesian products, compare manufacturers and explore opportunities for wholesale purchasing.',
      'Our objective is to help you find products that make commercial sense for your market.',
    ],
    imageBrief:
      'A well-curated independent shop interior with Indonesian products on display \u2014 a mix of jewellery, homeware and furniture. Warm lighting. No shop-front signage.',
    assetKey: 'who-we-serve/independent-retailers.jpg',
  },
  {
    id: 'importers',
    Icon: Container,
    eyebrow: 'Established importers & distributors',
    title: 'Accuracy, consistency and dependable communication at scale.',
    paragraphs: [
      'For established businesses purchasing larger quantities, we offer sourcing and manufacturing coordination, supplier assessment, production communication, quality inspections, packaging coordination and export logistics.',
      'Whether you are purchasing several pallets or multiple full containers, we understand that accuracy, consistency and dependable communication matter.',
    ],
    imageBrief:
      'Container being loaded at an Indonesian port. Wide framing, workers in high-visibility vests, dusk or late-afternoon lighting. No shipping-line branding.',
    assetKey: 'who-we-serve/importers-distributors.jpg',
  },
  {
    id: 'oem',
    Icon: Factory,
    eyebrow: 'Manufacturers & businesses requiring OEM production',
    title: 'Your designs, your drawings, your specifications.',
    paragraphs: [
      'Perhaps you have your own designs, drawings, product specifications or brand identity.',
      'We can help investigate Indonesian manufacturing capabilities, discuss production requirements, coordinate OEM packaging and support the development of products made to your specifications.',
    ],
    imageBrief:
      'Technical drawings or a sample on a workbench next to a prototype Indonesian product (carved furniture detail, stitched leather goods, hand-woven textile). Tape measure, pencils. Daylight.',
    assetKey: 'who-we-serve/oem-manufacturing.jpg',
  },
];

export function CustomerTypes() {
  return (
    <section
      id="who-we-work-with"
      aria-labelledby="who-we-work-with-heading"
      className="relative mx-auto w-full max-w-container px-5 py-14 sm:px-8"
    >
      <p className="text-[0.65rem] font-semibold uppercase tracking-[0.2em] text-brand-gold">
        Who we work with
      </p>
      <h2
        id="who-we-work-with-heading"
        className="mt-2 text-2xl font-bold leading-tight text-white sm:text-3xl"
      >
        Five kinds of buyer. One standard of attention.
      </h2>
      <p className="mt-3 max-w-3xl text-sm leading-relaxed text-neutral-200 sm:text-base">
        The size of your order does not determine the attention you
        deserve. Every archetype below gets the same professional
        communication, the same honest information and the same quality
        standards.
      </p>

      <div className="mt-8 flex flex-col gap-6">
        {ARCHETYPES.map((a, i) => {
          const Icon = a.Icon;
          const reverse = i % 2 === 1;
          return (
            <article
              key={a.id}
              className="overflow-hidden rounded-2xl border border-brand-card-border bg-brand-card-dark/90 backdrop-blur-sm"
            >
              <div
                className={`grid grid-cols-1 gap-0 md:grid-cols-5 ${reverse ? 'md:[&>*:first-child]:order-2' : ''}`}
              >
                <div className="md:col-span-2">
                  <ImageSlot
                    label={`${a.eyebrow} \u2014 photograph`}
                    brief={a.imageBrief}
                    aspect="aspect-[4/3] md:aspect-auto md:h-full"
                    assetKey={a.assetKey}
                    className="h-full rounded-none border-0"
                  />
                </div>
                <div className="p-5 sm:p-7 md:col-span-3">
                  <span className="inline-flex h-10 w-10 items-center justify-center rounded-lg bg-brand-gold/15 text-brand-gold ring-1 ring-brand-gold/40">
                    <Icon className="h-5 w-5" aria-hidden="true" />
                  </span>
                  <p className="mt-3 text-[0.65rem] font-bold uppercase tracking-[0.2em] text-brand-gold">
                    {a.eyebrow}
                  </p>
                  <h3 className="mt-1 text-lg font-bold text-white sm:text-xl">
                    {a.title}
                  </h3>
                  <div className="mt-3 space-y-2.5">
                    {a.paragraphs.map((p, idx) => (
                      <p key={idx} className="text-sm leading-relaxed text-neutral-200">
                        {p}
                      </p>
                    ))}
                  </div>
                </div>
              </div>
            </article>
          );
        })}
      </div>
    </section>
  );
}
