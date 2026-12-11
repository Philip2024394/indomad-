import {
  MapPin,
  Boxes,
  ClipboardCheck,
  Hammer,
  Hash,
  Package,
  Tag,
  Camera,
  FileWarning,
  FileText,
} from 'lucide-react';
import { ImageSlot } from '@/components/shared/image-slot';

/**
 * Service inclusions (brief §1).
 *
 * Ten inclusions, each tied to an icon so the premium positioning reads
 * instantly. The inclusive-fee paragraph is lifted from the brief verbatim
 * and anchored to the Bali assignment — exceptional / third-party charges
 * must be agreed in advance.
 */
const INCLUSIONS = [
  { Icon: MapPin, label: 'Professional attendance at the agreed Indonesian loading location.' },
  { Icon: Boxes, label: 'Independent supervision of container loading.' },
  { Icon: ClipboardCheck, label: 'Verification of products against the buyer\u2019s purchase order and specifications.' },
  { Icon: Hammer, label: 'Product finish and workmanship checks.' },
  { Icon: Hash, label: 'Quantity and carton verification.' },
  { Icon: Package, label: 'Packaging quality and protection checks.' },
  { Icon: Tag, label: 'Checking labelling and shipping marks.' },
  { Icon: Camera, label: 'Photographic and video evidence.' },
  { Icon: FileWarning, label: 'Recording discrepancies and non-conformities.' },
  { Icon: FileText, label: 'Final written inspection and loading report.' },
] as const;

export function ServiceIncludes() {
  return (
    <section
      aria-labelledby="service-includes-heading"
      className="relative mx-auto w-full max-w-container px-5 py-12 sm:px-8"
    >
      <p className="text-[0.65rem] font-semibold uppercase tracking-[0.2em] text-brand-gold">
        Section 1 &middot; What the service includes
      </p>
      <h2 id="service-includes-heading" className="mt-2 text-xl font-bold text-white sm:text-2xl">
        Ten Inclusions in a Single Working Day.
      </h2>
      <p className="mt-3 max-w-3xl text-sm leading-relaxed text-neutral-300">
        The supervision is designed to cover the full handover point between
        the supplier&rsquo;s production and the international logistics
        chain. Every inclusion below is performed on-site and recorded in the
        final inspection report.
      </p>

      <div className="mt-6 grid grid-cols-1 gap-5 lg:grid-cols-3">
        <ul className="lg:col-span-2 grid grid-cols-1 gap-3 sm:grid-cols-2">
          {INCLUSIONS.map(({ Icon, label }, idx) => (
            <li
              key={label}
              className="flex items-start gap-3 rounded-xl border border-brand-card-border bg-brand-card-dark p-4"
            >
              <span className="inline-flex h-9 w-9 flex-none items-center justify-center rounded-lg bg-brand-gold/15 text-brand-gold ring-1 ring-brand-gold/40">
                <Icon className="h-4 w-4" aria-hidden="true" />
              </span>
              <div className="min-w-0 flex-1">
                <p className="text-[0.6rem] font-semibold uppercase tracking-[0.18em] text-brand-gold">
                  {String(idx + 1).padStart(2, '0')}
                </p>
                <p className="mt-1 text-xs leading-relaxed text-white sm:text-sm">
                  {label}
                </p>
              </div>
            </li>
          ))}
        </ul>

        <ImageSlot
          label="On-site supervision in action"
          brief="IndonesianMade inspector at the factory holding a clipboard or tablet, cartons being checked in the background. Portrait orientation. No supplier logos or faces identifiable."
          aspect="aspect-[3/4] lg:h-full"
          assetKey="container-supervision/inspector-on-site.jpg"
        />
      </div>

      <p className="mt-6 rounded-xl border border-brand-gold/30 bg-brand-gold/5 px-4 py-3 text-xs leading-relaxed text-neutral-200 sm:text-sm">
        <span className="font-semibold text-brand-gold">Inclusive fee. </span>
        The £1,000 fee includes one working day, agreed travel arrangements,
        accommodation and normal attendance expenses within the agreed Bali
        assignment. Exceptional additional expenses or third-party charges
        must be agreed in advance.
      </p>
    </section>
  );
}
