import { BadgeCheck, FileSearch, Scale3d, Factory, MessagesSquare, PackageCheck, ShieldCheck, FileCheck2 } from 'lucide-react';

/**
 * Supplier standards and transparency (brief §7).
 *
 * Plain statement of the standards suppliers are expected to meet, and of
 * the boundaries of what IndonesianMade can and cannot promise about any
 * given listing.
 */
const STANDARDS = [
  { Icon: BadgeCheck, title: 'Business identity and documentation', body: 'Suppliers provide verifiable business identity details and the documentation applicable to their business type.' },
  { Icon: FileSearch, title: 'Product information accuracy', body: 'Product descriptions, specifications, materials and photographs are expected to reflect what the supplier actually produces.' },
  { Icon: Scale3d, title: 'Honest MOQ and pricing information', body: 'Minimum order quantities, lead times and indicative pricing are stated honestly and distinguished from confirmed quotations.' },
  { Icon: Factory, title: 'Production capability', body: 'Suppliers describe capacity, machinery and production processes they can genuinely deliver against buyer orders.' },
  { Icon: MessagesSquare, title: 'Communication expectations', body: 'Suppliers respond to buyer enquiries within a reasonable timeframe through IndonesianMade coordination.' },
  { Icon: PackageCheck, title: 'Sample and specification commitments', body: 'Samples and specification commitments made to buyers are honoured in production runs.' },
  { Icon: ShieldCheck, title: 'Quality requirements', body: 'Agreed quality standards and inspection criteria are respected for each order.' },
  { Icon: FileCheck2, title: 'Export documentation where applicable', body: 'Suppliers cooperate with export documentation requirements according to the shipment and destination.' },
] as const;

export function SupplierStandards() {
  return (
    <section
      aria-labelledby="standards-heading"
      className="relative mx-auto w-full max-w-container px-5 py-12 sm:px-8"
    >
      <p className="text-[0.65rem] font-semibold uppercase tracking-[0.2em] text-brand-gold">
        Supplier standards &amp; transparency
      </p>
      <h2 id="standards-heading" className="mt-2 text-xl font-bold text-white sm:text-2xl">
        What suppliers listed through IndonesianMade are expected to uphold.
      </h2>

      <ul className="mt-6 grid grid-cols-1 gap-3 sm:grid-cols-2">
        {STANDARDS.map(({ Icon, title, body }) => (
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

      <div className="mt-6 rounded-xl border border-brand-card-border bg-brand-card-dark p-4 sm:p-5">
        <p className="text-[0.65rem] font-bold uppercase tracking-[0.18em] text-brand-gold">
          What IndonesianMade does not promise
        </p>
        <ul className="mt-2 space-y-1.5 text-xs leading-relaxed text-neutral-300 sm:text-sm">
          <li>&bull; A guarantee of international orders for any registered supplier.</li>
          <li>&bull; A guarantee that every supplier has passed a factory audit.</li>
          <li>&bull; A guarantee of quality, export eligibility or delivery times for any specific order.</li>
          <li>&bull; Any representation beyond the checks that have actually been completed for a given listing.</li>
        </ul>
        <p className="mt-2 text-[0.7rem] italic text-neutral-400">
          Supplier information and verification status are evidence-based.
          Product, export and regulatory requirements vary by destination and
          are confirmed on a per-enquiry basis.
        </p>
      </div>
    </section>
  );
}
