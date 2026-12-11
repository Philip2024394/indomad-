import { FileCheck2, CheckCircle2, AlertTriangle, XCircle } from 'lucide-react';
import { ImageSlot } from '@/components/shared/image-slot';

/**
 * Inspection report (brief §4).
 *
 * Ten report sections, three final-status chips, and a one-line integrity
 * rule the brief marks as non-negotiable: a report must never say a product
 * passed if it did not.
 */
const SECTIONS = [
  'Supplier and factory identification.',
  'Buyer order and product references.',
  'Inspection date and location.',
  'Products and quantities checked.',
  'Product finish and workmanship findings.',
  'Packaging and carton findings.',
  'Photographic evidence.',
  'Defects and discrepancies.',
  'Corrective actions required.',
  'Final inspection recommendation.',
] as const;

type Status = {
  label: string;
  description: string;
  Icon: typeof CheckCircle2;
  tone: 'accept' | 'conditional' | 'reject';
};

const STATUSES: ReadonlyArray<Status> = [
  {
    label: 'ACCEPTABLE',
    description: 'The shipment meets the agreed inspection criteria.',
    Icon: CheckCircle2,
    tone: 'accept',
  },
  {
    label: 'ACCEPTABLE SUBJECT TO CORRECTION',
    description: 'The shipment is acceptable only after the documented corrective action has been completed.',
    Icon: AlertTriangle,
    tone: 'conditional',
  },
  {
    label: 'REJECTED',
    description: 'Significant non-conformities have been identified; the shipment does not meet the agreed inspection criteria.',
    Icon: XCircle,
    tone: 'reject',
  },
];

const TONE_RING: Record<Status['tone'], string> = {
  accept: 'border-emerald-500/40 bg-emerald-500/10 text-emerald-300',
  conditional: 'border-brand-gold/50 bg-brand-gold/10 text-brand-gold',
  reject: 'border-red-500/40 bg-red-500/10 text-red-300',
};

export function InspectionReport() {
  return (
    <section
      aria-labelledby="report-heading"
      className="relative mx-auto w-full max-w-container px-5 py-12 sm:px-8"
    >
      <p className="text-[0.65rem] font-semibold uppercase tracking-[0.2em] text-brand-gold">
        Section 4 &middot; Inspection report
      </p>
      <h2 id="report-heading" className="mt-2 text-xl font-bold text-white sm:text-2xl">
        Every Paid Assignment Receives a Formal Written Report.
      </h2>
      <p className="mt-3 max-w-3xl text-sm leading-relaxed text-neutral-300">
        The report is the single document that tells the buyer what was
        inspected, what was found, what evidence was captured and what
        action the shipment requires. It is issued whether the result is
        acceptable, conditional or rejected.
      </p>

      <div className="mt-6 grid grid-cols-1 gap-5 lg:grid-cols-5">
        <div className="lg:col-span-3 rounded-2xl border border-brand-card-border bg-brand-card-dark p-5">
          <div className="flex items-center gap-3">
            <span className="inline-flex h-10 w-10 items-center justify-center rounded-lg bg-brand-gold/15 text-brand-gold ring-1 ring-brand-gold/40">
              <FileCheck2 className="h-5 w-5" aria-hidden="true" />
            </span>
            <h3 className="text-sm font-bold text-white sm:text-base">
              The ten sections of every report
            </h3>
          </div>
          <ol className="mt-4 space-y-2">
            {SECTIONS.map((s, idx) => (
              <li
                key={s}
                className="flex items-start gap-3 rounded-lg border border-brand-card-border bg-brand-card-input/60 p-3"
              >
                <span className="inline-flex h-7 w-7 flex-none items-center justify-center rounded-full border border-brand-gold/40 bg-brand-gold/10 text-[0.65rem] font-bold text-brand-gold">
                  {String(idx + 1).padStart(2, '0')}
                </span>
                <p className="text-xs leading-relaxed text-white sm:text-sm">{s}</p>
              </li>
            ))}
          </ol>
        </div>

        <div className="lg:col-span-2 space-y-4">
          <ImageSlot
            label="Report cover / sample page"
            brief="Mock-up of the first page of an IndonesianMade inspection report on a desk — assignment title, order reference, photograph grid visible but not legible. Landscape 4:3. Do NOT include third-party inspector logos."
            assetKey="container-supervision/report-cover.jpg"
          />
          <ImageSlot
            label="Photographic evidence sheet"
            brief="Report page showing a grid of thumbnail photographs with captions. 4:3 landscape. Deliberately blurred at text level."
            assetKey="container-supervision/report-evidence.jpg"
          />
        </div>
      </div>

      <div className="mt-6">
        <p className="text-[0.65rem] font-bold uppercase tracking-[0.18em] text-brand-gold">
          Final status
        </p>
        <ul className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-3">
          {STATUSES.map(({ label, description, Icon, tone }) => (
            <li
              key={label}
              className={`rounded-xl border p-4 ${TONE_RING[tone]}`}
            >
              <div className="flex items-center gap-2">
                <Icon className="h-4 w-4" aria-hidden="true" />
                <p className="text-xs font-bold uppercase tracking-wide">{label}</p>
              </div>
              <p className="mt-2 text-[0.72rem] leading-relaxed text-white/90 sm:text-xs">
                {description}
              </p>
            </li>
          ))}
        </ul>
      </div>

      <p className="mt-5 rounded-xl border border-brand-gold/40 bg-brand-gold/5 px-4 py-3 text-sm font-semibold text-brand-gold sm:text-base">
        A report must never say a product passed if it did not.
      </p>
    </section>
  );
}
