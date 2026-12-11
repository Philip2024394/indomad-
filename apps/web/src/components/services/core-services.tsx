import { Search, HandCoins, Hammer, ShieldCheck, PackageOpen, FileCheck2, Ship } from 'lucide-react';
import { cn } from '@/lib/utils';

/**
 * Core service sections A–G, laid out as alternating "editorial panels"
 * (left/right swap on desktop, stacked on mobile) per Founder brief §3.
 *
 * Deliberately no fabricated factory/warehouse photography — each panel uses
 * a large numbered gold display + lucide icon + bulleted capability list.
 * Where the brief mandates a transparency note (certificates, inspection
 * scope, freight variability), it is included as a muted disclaimer.
 */
type CoreService = {
  id: string;
  number: string;
  tag: string;
  title: string;
  Icon: typeof Search;
  points: readonly string[];
  disclaimer?: string;
};

const SERVICES: ReadonlyArray<CoreService> = [
  {
    id: 'sourcing',
    number: '01',
    tag: 'Sourcing',
    title: 'Product sourcing & supplier discovery',
    Icon: Search,
    points: [
      'Find Indonesian manufacturers, workshops and suppliers.',
      'Source products against buyer specifications.',
      'Compare supplier quotations and minimum order quantities.',
      'Investigate supplier capabilities and available production capacity.',
      'Request product photographs, specifications and samples.',
      'Explore alternatives to sourcing from China.',
    ],
  },
  {
    id: 'negotiation',
    number: '02',
    tag: 'Procurement',
    title: 'Supplier negotiation & procurement support',
    Icon: HandCoins,
    points: [
      'Request supplier quotations.',
      'Discuss wholesale pricing.',
      'Negotiate quantities and lead times.',
      'Clarify payment and production terms.',
      'Compare supplier offers.',
      'Coordinate order requirements.',
    ],
  },
  {
    id: 'custom-production',
    number: '03',
    tag: 'Custom Production',
    title: 'Made to your specifications',
    Icon: Hammer,
    points: [
      'Custom sizes, dimensions, colours and finishes.',
      'Custom logos, branding and private-label options.',
      'Technical drawings and product specifications.',
      'Samples, prototypes and revisions.',
      'Packaging and finishing requirements.',
      'Production against an agreed specification.',
    ],
  },
  {
    id: 'quality',
    number: '04',
    tag: 'Quality',
    title: 'Quality inspection & verification',
    Icon: ShieldCheck,
    points: [
      'Pre-production checks where available.',
      'Production-stage inspections.',
      'Finished-product inspections.',
      'Product measurements and specification checks.',
      'Visual inspection, photographs and defect reporting.',
      'Corrective-action follow-up and inspection reports.',
    ],
    disclaimer:
      'Inspection scope is agreed in advance. We distinguish clearly between supplier self-inspection, IndonesianMade-coordinated checks and independent third-party inspection.',
  },
  {
    id: 'packaging',
    number: '05',
    tag: 'Packaging',
    title: 'Packaging, labelling & preparation',
    Icon: PackageOpen,
    points: [
      'Retail-ready and wholesale packaging.',
      'Cartons, protective wrapping and pallet preparation.',
      'Product labels, barcodes and shipping marks.',
      'Custom branded packaging where suppliers support it.',
      'Packing lists and shipment preparation.',
    ],
  },
  {
    id: 'documents',
    number: '06',
    tag: 'Export Documents',
    title: 'Documentation & export coordination',
    Icon: FileCheck2,
    points: [
      'Commercial invoices and packing lists.',
      'Certificates of origin where applicable.',
      'Product and shipment documentation.',
      'Export requirements coordination.',
      'Customs broker and freight-agent liaison.',
    ],
    disclaimer:
      'Document availability and regulatory responsibility depend on the product, origin, destination and exporter. IndonesianMade does not itself issue certificates and does not guarantee customs clearance.',
  },
  {
    id: 'freight',
    number: '07',
    tag: 'Freight',
    title: 'International freight services',
    Icon: Ship,
    points: [
      'Air freight for urgent and smaller shipments.',
      'Sea freight for larger and heavier consignments.',
      'Freight quotations and shipping options.',
      'Cargo consolidation where available.',
      'Shipment tracking and logistics coordination.',
    ],
    disclaimer:
      'Freight costs, transit times, customs duties, taxes and delivery arrangements depend on the destination, shipment and selected logistics provider. Estimates are confirmed by the provider at booking.',
  },
];

export function CoreServices() {
  return (
    <section
      id="core-services"
      aria-labelledby="core-services-heading"
      className="relative mx-auto w-full max-w-container px-5 py-6 sm:px-8"
    >
      <h2 id="core-services-heading" className="sr-only">
        Core services
      </h2>
      <ul className="space-y-6">
        {SERVICES.map((svc, idx) => (
          <li
            key={svc.id}
            id={svc.id}
            className={cn(
              'relative overflow-hidden rounded-2xl border border-brand-card-border bg-brand-card-dark p-5 shadow-xl',
              'sm:p-7',
            )}
          >
            {/* Large faint number — editorial touch */}
            <span
              aria-hidden="true"
              className={cn(
                'pointer-events-none absolute -top-4 text-[6rem] font-black leading-none text-brand-gold/10 select-none',
                idx % 2 === 0 ? 'right-2' : 'left-2',
              )}
            >
              {svc.number}
            </span>

            <div className="relative flex items-start gap-3">
              <span className="inline-flex h-10 w-10 flex-none items-center justify-center rounded-lg bg-brand-gold/15 text-brand-gold ring-1 ring-brand-gold/40">
                <svc.Icon className="h-5 w-5" aria-hidden="true" />
              </span>
              <div className="min-w-0 flex-1">
                <p className="text-[0.62rem] font-semibold uppercase tracking-[0.2em] text-brand-gold">
                  {svc.number} · {svc.tag}
                </p>
                <h3 className="mt-1 text-base font-bold leading-snug text-white sm:text-lg">
                  {svc.title}
                </h3>
              </div>
            </div>

            <ul className="relative mt-4 space-y-1.5 text-sm leading-relaxed text-neutral-200">
              {svc.points.map((p) => (
                <li key={p} className="flex gap-2">
                  <span className="mt-2 h-1 w-1 flex-none rounded-full bg-brand-gold" aria-hidden="true" />
                  <span>{p}</span>
                </li>
              ))}
            </ul>

            {svc.disclaimer ? (
              <p className="relative mt-4 rounded-md border border-brand-gold/20 bg-brand-gold/5 px-3 py-2 text-[0.68rem] leading-snug text-neutral-300">
                <span className="font-semibold text-brand-gold">Important:</span> {svc.disclaimer}
              </p>
            ) : null}
          </li>
        ))}
      </ul>
    </section>
  );
}
