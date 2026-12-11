import { FileText, ClipboardCheck, Users, SearchCheck, FileSpreadsheet, PackageCheck, Factory, Boxes, Ship, FileArchive } from 'lucide-react';

/**
 * Documented process from enquiry to shipment (brief §7).
 *
 * Ten-stage process. Each row shows the stage and what the buyer can
 * EXPECT TO RECEIVE in terms of records or evidence. The brief is explicit:
 * do not promise a document, check or service that has not been implemented.
 * Records are described in general terms the current scope can honestly
 * support (email summaries, written confirmations, forwarded supplier docs).
 */
const STAGES = [
  { Icon: FileText, title: 'Buyer submits product requirements', record: 'Written enquiry record and acknowledgement of scope.' },
  { Icon: ClipboardCheck, title: 'IndonesianMade reviews the project and scope', record: 'Clarifying questions, initial feasibility notes and agreed next steps.' },
  { Icon: SearchCheck, title: 'Suitable suppliers are identified', record: 'A shortlist with supplier type, location and relevance notes.' },
  { Icon: Users, title: 'Supplier information and capabilities are assessed', record: 'A summary of the checks that were actually performed for each shortlisted supplier.' },
  { Icon: FileSpreadsheet, title: 'Buyer receives quotations and relevant findings', record: 'Supplier quotations, indicative MOQs, lead times and any flagged observations.' },
  { Icon: PackageCheck, title: 'Samples and specifications are agreed', record: 'Written specification and agreed sample scope prior to any production.' },
  { Icon: Factory, title: 'Production and quality arrangements are coordinated', record: 'Milestone updates and agreed inspection scope.' },
  { Icon: Boxes, title: 'Packaging and export arrangements are confirmed', record: 'Packaging brief and summary of the export documentation being prepared by the responsible parties.' },
  { Icon: Ship, title: 'Shipment is coordinated with the selected logistics provider', record: 'Freight booking summary and provider-issued tracking information.' },
  { Icon: FileArchive, title: 'Buyer receives the agreed documentation and updates', record: 'A final handover of the documentation and records that were produced during the engagement.' },
] as const;

export function SecureTradeProcess() {
  return (
    <section
      id="how-it-works"
      aria-labelledby="process-heading"
      className="relative mx-auto w-full max-w-container px-5 py-12 sm:px-8"
    >
      <p className="text-[0.65rem] font-semibold uppercase tracking-[0.2em] text-brand-gold">
        Our professional process
      </p>
      <h2 id="process-heading" className="mt-2 text-xl font-bold text-white sm:text-2xl">
        A Documented Process From Enquiry to Shipment.
      </h2>
      <p className="mt-3 max-w-3xl text-sm leading-relaxed text-neutral-300">
        Each stage produces a record. The records reflect what was actually
        done &mdash; not a template. You see evidence of the work carried out
        on your behalf.
      </p>

      <ol className="mt-6 grid grid-cols-1 gap-3 lg:grid-cols-2">
        {STAGES.map(({ Icon, title, record }, idx) => (
          <li
            key={title}
            className="relative overflow-hidden rounded-xl border border-brand-card-border bg-brand-card-dark p-4 sm:p-5"
          >
            <span
              aria-hidden="true"
              className="pointer-events-none absolute -top-3 right-3 select-none text-[4.5rem] font-black leading-none text-brand-gold/10"
            >
              {String(idx + 1).padStart(2, '0')}
            </span>
            <div className="relative flex items-start gap-3">
              <span className="inline-flex h-9 w-9 flex-none items-center justify-center rounded-lg bg-brand-gold/15 text-brand-gold ring-1 ring-brand-gold/40">
                <Icon className="h-4 w-4" aria-hidden="true" />
              </span>
              <div className="min-w-0">
                <p className="text-[0.6rem] font-semibold uppercase tracking-[0.18em] text-brand-gold">
                  Stage {String(idx + 1).padStart(2, '0')}
                </p>
                <h3 className="mt-0.5 text-sm font-bold text-white">{title}</h3>
                <p className="mt-2 text-xs leading-relaxed text-neutral-300">
                  <span className="font-semibold text-neutral-200">What you receive: </span>
                  {record}
                </p>
              </div>
            </div>
          </li>
        ))}
      </ol>

      <p className="mt-5 rounded-md border border-brand-card-border bg-brand-card-dark px-4 py-3 text-[0.72rem] italic leading-relaxed text-neutral-300 sm:text-xs">
        Records are shared in the formats currently supported by IndonesianMade
        (for example, written summaries, email updates and forwarded supplier
        documents). A client dashboard area is on the development roadmap and
        is not yet implemented.
      </p>
    </section>
  );
}
