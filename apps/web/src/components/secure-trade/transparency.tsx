import { User, FileSearch, ClipboardCheck, ShieldCheck, Stamp, Archive, Lock } from 'lucide-react';

/**
 * Transparency & accountability (brief §8).
 *
 * Two parts:
 *   (a) Five-tier legend: who checked what, by whom, with what weight.
 *   (b) A PROPOSED buyer project record area — explicitly labelled as
 *       a proposal, not a working dashboard. The brief is clear: "do not
 *       invent a working dashboard or claim records are available unless
 *       the application already supports them."
 */
const TIERS = [
  { Icon: User, label: 'Supplied by the supplier', body: 'Information the supplier provided. Not independently checked by anyone at this tier.' },
  { Icon: FileSearch, label: 'Reviewed by IndonesianMade', body: 'IndonesianMade has reviewed the submitted information for completeness and plausibility.' },
  { Icon: ClipboardCheck, label: 'Checked directly by IndonesianMade', body: 'IndonesianMade carried out the stated check itself. The scope and limits of the check are recorded.' },
  { Icon: ShieldCheck, label: 'Independently inspected by a third party', body: 'A separately contracted third party performed the inspection against an agreed scope.' },
  { Icon: Stamp, label: 'Official document issued by an authority', body: 'A document issued by a government authority or authorised organisation. The issuing party is responsible for the document.' },
] as const;

const PROPOSED_RECORDS = [
  'Supplier identity and business details.',
  'Product specifications and approved samples.',
  'Quotations and agreed prices.',
  'Production milestones.',
  'Inspection findings.',
  'Packaging requirements.',
  'Export documentation.',
  'Freight arrangements and tracking information.',
  'Important buyer and supplier communications.',
] as const;

export function Transparency() {
  return (
    <section
      aria-labelledby="transparency-heading"
      className="relative mx-auto w-full max-w-container px-5 py-12 sm:px-8"
    >
      <p className="text-[0.65rem] font-semibold uppercase tracking-[0.2em] text-brand-gold">
        Transparency &amp; accountability
      </p>
      <h2 id="transparency-heading" className="mt-2 text-xl font-bold text-white sm:text-2xl">
        Know Who Is Responsible. Know What Has Been Checked.
      </h2>
      <p className="mt-3 max-w-3xl text-sm leading-relaxed text-neutral-300">
        Every verification claim should identify what was checked, when it was
        checked and by whom. We use the following five tiers so you never have
        to guess.
      </p>

      <ol className="mt-6 space-y-3">
        {TIERS.map(({ Icon, label, body }, idx) => (
          <li
            key={label}
            className="flex items-start gap-3 rounded-xl border border-brand-card-border bg-brand-card-dark p-4"
          >
            <span className="inline-flex h-9 w-9 flex-none items-center justify-center rounded-lg bg-brand-gold/15 text-brand-gold ring-1 ring-brand-gold/40">
              <Icon className="h-4 w-4" aria-hidden="true" />
            </span>
            <div className="min-w-0 flex-1">
              <p className="text-[0.6rem] font-bold uppercase tracking-[0.18em] text-brand-gold">
                Tier {idx + 1}
              </p>
              <h3 className="mt-0.5 text-sm font-bold text-white">{label}</h3>
              <p className="mt-1 text-xs leading-relaxed text-neutral-300">{body}</p>
            </div>
          </li>
        ))}
      </ol>

      {/* Proposed buyer project record area — explicitly not a working feature. */}
      <div className="mt-8 rounded-2xl border border-dashed border-brand-gold/50 bg-brand-card-dark p-5 sm:p-6">
        <div className="flex items-start gap-3">
          <span className="inline-flex h-9 w-9 flex-none items-center justify-center rounded-lg bg-brand-gold/15 text-brand-gold ring-1 ring-brand-gold/40">
            <Archive className="h-4 w-4" aria-hidden="true" />
          </span>
          <div>
            <p className="text-[0.65rem] font-bold uppercase tracking-[0.2em] text-brand-gold">
              Proposed &mdash; buyer project record
            </p>
            <h3 className="mt-1 text-sm font-bold text-white sm:text-base">
              The record area each buyer engagement would include.
            </h3>
            <p className="mt-2 text-xs leading-relaxed text-neutral-300 sm:text-sm">
              A consolidated project record is on the development roadmap. The
              items below describe what a buyer engagement would retain &mdash;
              not a working dashboard. Today these records are shared through
              email summaries and forwarded supplier documents.
            </p>
          </div>
        </div>
        <ul className="mt-4 grid grid-cols-1 gap-2 sm:grid-cols-2">
          {PROPOSED_RECORDS.map((r) => (
            <li key={r} className="flex gap-2 text-xs leading-relaxed text-neutral-200">
              <span className="mt-1.5 h-1.5 w-1.5 flex-none rounded-full bg-brand-gold" aria-hidden="true" />
              <span>{r}</span>
            </li>
          ))}
        </ul>
        <p className="mt-3 flex items-center gap-2 text-[0.7rem] italic text-neutral-400">
          <Lock className="h-3 w-3 text-neutral-500" aria-hidden="true" />
          Dashboard, document upload and secure buyer login are not yet implemented.
        </p>
      </div>
    </section>
  );
}
