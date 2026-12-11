import {
  Scissors,
  Package,
  Hammer,
  Boxes,
  Ship,
  Factory,
  ClipboardCheck,
  Award,
  type LucideIcon,
} from 'lucide-react';
import { ImageSlot, type ImageSlotProps } from '@/components/shared/image-slot';
import { cn } from '@/lib/utils';

/**
 * The seven specialist expertise areas (brief §1-§7).
 *
 * Each area is a full-width panel with:
 *  - numbered chip + title
 *  - intro line
 *  - photo slot (where the brief asked for one)
 *  - items list
 *  - closer sentence
 *
 * Area 3 (joinery) gets the brief's explicit 25-year experience badge in its
 * panel header rather than a separate section, so the prominence is tied to
 * the capability itself.
 */
type Area = {
  key: string;
  number: string;
  title: string;
  Icon: LucideIcon;
  intro: string;
  items: ReadonlyArray<string>;
  closer: string;
  image?: Pick<ImageSlotProps, 'label' | 'brief' | 'assetKey'>;
  badge?: string;
};

const AREAS: ReadonlyArray<Area> = [
  {
    key: 'textiles',
    number: '01',
    title: 'Fabric, Garment & Textile Manufacturing',
    Icon: Scissors,
    intro:
      'We have personnel with specialist expertise in fabric, garment production and textile goods.',
    items: [
      'Clothing and garment manufacturing.',
      'Workwear and industrial clothing.',
      'Uniforms and specialist garments.',
      'Fabric sourcing and material selection.',
      'Textile products and accessories.',
      'Cut, make and trim manufacturing.',
      'Product finishing and quality assessment.',
      'Manufacturing specifications and production requirements.',
    ],
    closer:
      'Fabric quality, stitching, sizing, finishing and consistency are essential to producing goods that meet international buyer expectations.',
    image: {
      label: 'Textiles & garments',
      brief:
        'Show production expertise, fabrics, stitching and finished clothing. Landscape framing, workshop lighting. Hands and sewing machines preferred to faces; no supplier logos.',
      assetKey: 'our-expertise/01-textiles.jpg',
    },
  },
  {
    key: 'leather',
    number: '02',
    title: 'Leather Goods & Leather Production',
    Icon: Package,
    intro: 'Our specialist knowledge extends to leather goods and leather manufacturing.',
    items: [
      'Leather bags and luggage.',
      'Belts and leather accessories.',
      'Wallets and small leather goods.',
      'Leather fashion products.',
      'Work and utility products.',
      'Material selection and finishing.',
      'Stitching, construction and workmanship.',
      'Custom leather product development.',
    ],
    closer:
      'Material quality, construction, durability and consistent finishing are what set professional leather goods apart.',
    image: {
      label: 'Leather production',
      brief:
        'Show leather craftsmanship, bags, belts and quality finishing. Close-up of a hand stitching or edge-finishing a leather bag works well. Landscape.',
      assetKey: 'our-expertise/02-leather.jpg',
    },
  },
  {
    key: 'joinery',
    number: '03',
    title: 'Joinery, Furniture & Wood Manufacturing',
    Icon: Hammer,
    badge: 'Over 25 years of first-hand joinery & furniture experience',
    intro:
      'We have personnel with more than 25 years of first-hand professional experience in joinery and furniture-related work, including technical drawings and manufacturing specifications. This is an important capability for buyers seeking Indonesian furniture and woodworking manufacturers.',
    items: [
      'Furniture design and development.',
      'Technical drawings and specifications.',
      'Joinery and construction methods.',
      'Material and timber selection.',
      'Furniture dimensions and tolerances.',
      'Manufacturing feasibility.',
      'Finishing and workmanship.',
      'Custom furniture production.',
      'OEM furniture development.',
    ],
    closer:
      'A drawing must translate into an accurately manufactured product. Our technical experience helps bridge the gap between what an overseas customer specifies and what a manufacturer actually produces.',
    image: {
      label: 'Furniture & joinery',
      brief:
        'Show technical drawings, workshop production and finished furniture. A cabinetmaker at the bench with a measuring square and a technical drawing on the workbench works well. Landscape.',
      assetKey: 'our-expertise/03-joinery.jpg',
    },
  },
  {
    key: 'packaging',
    number: '04',
    title: 'OEM Packaging, Product Presentation & Design',
    Icon: Boxes,
    intro:
      'Packaging is an important part of the finished product and the customer\u2019s experience. We have specialist personnel with experience in OEM packaging and design coordination.',
    items: [
      'Custom packaging development.',
      'Retail packaging.',
      'Branded product boxes.',
      'Printed packaging.',
      'Product labelling.',
      'Carton specifications.',
      'Export packaging.',
      'Protective packaging.',
      'Private-label packaging.',
      'Packaging design coordination.',
    ],
    closer:
      'Packaging must look professional and also protect products during international transportation.',
    image: {
      label: 'OEM packaging',
      brief:
        'Show branded boxes, packaging design and professional presentation. A branded carton with a protective inner being assembled is ideal. Landscape.',
      assetKey: 'our-expertise/04-packaging.jpg',
    },
  },
  {
    key: 'freight',
    number: '05',
    title: 'Freight Forwarding & International Logistics',
    Icon: Ship,
    intro:
      'We work with an experienced freight-forwarding team to coordinate international cargo movements from Indonesia.',
    items: [
      'International air freight.',
      'International sea freight.',
      'Container shipping.',
      'Less-than-container-load shipments.',
      'Full-container-load shipments.',
      'Cargo consolidation.',
      'Collection from manufacturers.',
      'Port coordination.',
      'Export documentation coordination.',
      'Shipment tracking and communication.',
    ],
    closer:
      'We help customers understand their shipping options, compare quotations and coordinate the movement of goods from Indonesian suppliers to international destinations.',
    image: {
      label: 'International freight',
      brief:
        'Show container operations, freight coordination and export logistics. A container being loaded at an Indonesian port or yard is ideal. Landscape.',
      assetKey: 'our-expertise/05-freight.jpg',
    },
  },
  {
    key: 'evaluation',
    number: '06',
    title: 'Manufacturing & Supplier Evaluation',
    Icon: Factory,
    intro: 'Choosing the right manufacturer is essential. Our sourcing work considers more than price alone.',
    items: [
      'Manufacturing capabilities.',
      'Product experience.',
      'Production capacity.',
      'Minimum order quantities.',
      'Material availability.',
      'Manufacturing processes.',
      'Product consistency.',
      'Communication and responsiveness.',
      'Export experience.',
      'Ability to meet buyer specifications.',
    ],
    closer:
      'Our objective is to identify suitable manufacturing partners rather than simply find the cheapest quotation.',
  },
  {
    key: 'quality',
    number: '07',
    title: 'Product Quality Control & Inspection',
    Icon: ClipboardCheck,
    intro:
      'Quality must be established before goods leave Indonesia. Our inspection approach follows the buyer\u2019s agreed specifications and relevant destination-market requirements.',
    items: [
      'Product inspections.',
      'Manufacturing checks.',
      'Workmanship assessments.',
      'Packaging inspections.',
      'Quantity verification.',
      'Pre-shipment inspections.',
      'Container loading supervision.',
      'Photographic and written inspection reports.',
    ],
    closer:
      'We apply professional inspection procedures based on European buyer expectations and applicable international requirements. We do not accept lower quality simply because goods are manufactured in Indonesia.',
  },
] as const;

export function SpecialistExpertise() {
  return (
    <section
      id="specialist-expertise"
      aria-labelledby="specialist-expertise-heading"
      className="relative mx-auto w-full max-w-container px-5 py-12 sm:px-8"
    >
      <p className="text-[0.65rem] font-semibold uppercase tracking-[0.2em] text-brand-gold">
        Our specialist expertise
      </p>
      <h2 id="specialist-expertise-heading" className="mt-2 text-xl font-bold text-white sm:text-2xl">
        Seven Disciplines. One Professional Team.
      </h2>
      <p className="mt-3 max-w-3xl text-sm leading-relaxed text-neutral-300">
        The depth below is how we distinguish IndonesianMade from a generic
        sourcing agent forwarding supplier quotations. Each discipline is
        staffed by specialists who understand the products, the production
        methods and the expectations of international buyers.
      </p>

      <ol className="mt-6 space-y-5">
        {AREAS.map((a, idx) => {
          const Icon = a.Icon;
          const hasImage = Boolean(a.image);
          return (
            <li
              key={a.key}
              id={`area-${a.key}`}
              className={cn(
                'relative overflow-hidden rounded-3xl border border-brand-card-border bg-brand-card-dark p-5 shadow-xl sm:p-7',
              )}
            >
              <span
                aria-hidden="true"
                className={cn(
                  'pointer-events-none absolute -top-4 text-[6rem] font-black leading-none text-brand-gold/10 select-none',
                  idx % 2 === 0 ? 'right-2' : 'left-2',
                )}
              >
                {a.number}
              </span>

              <div className="relative flex items-start gap-3">
                <span className="inline-flex h-10 w-10 flex-none items-center justify-center rounded-lg bg-brand-gold/15 text-brand-gold ring-1 ring-brand-gold/40">
                  <Icon className="h-5 w-5" aria-hidden="true" />
                </span>
                <div className="min-w-0 flex-1">
                  <p className="text-[0.62rem] font-semibold uppercase tracking-[0.2em] text-brand-gold">
                    {a.number} &middot; Specialist area
                  </p>
                  <h3 className="mt-1 text-base font-bold leading-snug text-white sm:text-lg">
                    {a.title}
                  </h3>
                  {a.badge ? (
                    <p className="mt-2 inline-flex items-center gap-1.5 rounded-full border border-brand-gold/50 bg-brand-gold/10 px-3 py-1 text-[0.65rem] font-bold uppercase tracking-wide text-brand-gold">
                      <Award className="h-3 w-3" aria-hidden="true" />
                      {a.badge}
                    </p>
                  ) : null}
                  <p className="mt-3 text-sm leading-relaxed text-neutral-200">{a.intro}</p>
                </div>
              </div>

              <div
                className={cn(
                  'relative mt-5 grid grid-cols-1 gap-5',
                  hasImage ? 'lg:grid-cols-5' : '',
                )}
              >
                <div className={hasImage ? 'lg:col-span-3' : ''}>
                  <p className="text-[0.65rem] font-bold uppercase tracking-[0.18em] text-brand-gold">
                    Our expertise covers
                  </p>
                  <ul className="mt-2 grid grid-cols-1 gap-1.5 text-xs leading-relaxed text-neutral-100 sm:grid-cols-2 sm:text-sm">
                    {a.items.map((it) => (
                      <li key={it} className="flex gap-2">
                        <span
                          aria-hidden="true"
                          className="mt-1.5 h-1 w-1 flex-none rounded-full bg-brand-gold"
                        />
                        <span>{it}</span>
                      </li>
                    ))}
                  </ul>
                </div>

                {a.image ? (
                  <div className="lg:col-span-2">
                    <ImageSlot
                      label={a.image.label}
                      brief={a.image.brief}
                      assetKey={a.image.assetKey}
                    />
                  </div>
                ) : null}
              </div>

              <p className="relative mt-5 rounded-md border border-brand-gold/20 bg-brand-gold/5 px-4 py-3 text-xs leading-relaxed text-neutral-200 sm:text-sm">
                <span className="font-semibold text-brand-gold">Why it matters: </span>
                {a.closer}
              </p>
            </li>
          );
        })}
      </ol>
    </section>
  );
}
