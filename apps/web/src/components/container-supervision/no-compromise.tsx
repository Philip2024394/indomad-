import { ShieldAlert, Handshake } from 'lucide-react';

/**
 * Independent inspection &mdash; no compromise (brief §3).
 *
 * Renders as a Requirement / Standard table on desktop, card list on mobile.
 * The brief explicitly asks us to close with "treat everyone respectfully"
 * so the standard does not read as hostile to Indonesian suppliers.
 */
const ROWS = [
  { requirement: 'Personal relationships', standard: 'Never influence inspection results.' },
  { requirement: 'Religious or cultural considerations', standard: 'Never override quality requirements.' },
  { requirement: 'Supplier pressure', standard: 'No acceptance of defective goods.' },
  { requirement: 'Poor finishing', standard: 'Record and report.' },
  { requirement: 'Incorrect packaging', standard: 'Record and report.' },
  { requirement: 'Quantity discrepancies', standard: 'Record and report.' },
  { requirement: 'Failed inspection', standard: 'Buyer informed before release.' },
  { requirement: 'Evidence', standard: 'Photographs and written findings.' },
] as const;

export function NoCompromise() {
  return (
    <section
      aria-labelledby="no-compromise-heading"
      className="relative mx-auto w-full max-w-container px-5 py-12 sm:px-8"
    >
      <p className="text-[0.65rem] font-semibold uppercase tracking-[0.2em] text-brand-gold">
        Section 3 &middot; Independent inspection &mdash; no compromise
      </p>
      <h2 id="no-compromise-heading" className="mt-2 text-xl font-bold text-white sm:text-2xl">
        Mandatory Rules for Every IndonesianMade Representative.
      </h2>
      <p className="mt-3 max-w-3xl text-sm leading-relaxed text-neutral-300">
        The requirements below apply to every IndonesianMade representative
        and every inspection partner carrying out work on our instructions.
        They are not aspirational &mdash; they are the operating standard.
      </p>

      {/* Table — desktop */}
      <div className="mt-6 hidden overflow-hidden rounded-2xl border border-brand-card-border bg-brand-card-dark md:block">
        <table className="w-full border-collapse text-left">
          <thead>
            <tr className="bg-brand-navy/70 text-[0.65rem] uppercase tracking-[0.18em] text-brand-gold">
              <th scope="col" className="px-5 py-3 font-bold">
                Requirement
              </th>
              <th scope="col" className="px-5 py-3 font-bold">
                Our standard
              </th>
            </tr>
          </thead>
          <tbody className="divide-y divide-brand-card-border text-sm">
            {ROWS.map((r) => (
              <tr key={r.requirement} className="hover:bg-brand-card-input/40">
                <th scope="row" className="px-5 py-3 font-semibold text-white">
                  {r.requirement}
                </th>
                <td className="px-5 py-3 text-neutral-200">{r.standard}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* Card list — mobile */}
      <ul className="mt-6 space-y-2 md:hidden">
        {ROWS.map((r) => (
          <li
            key={r.requirement}
            className="rounded-xl border border-brand-card-border bg-brand-card-dark p-4"
          >
            <p className="text-[0.62rem] font-bold uppercase tracking-[0.18em] text-brand-gold">
              Requirement
            </p>
            <p className="mt-1 text-sm font-semibold text-white">{r.requirement}</p>
            <p className="mt-3 text-[0.62rem] font-bold uppercase tracking-[0.18em] text-brand-gold">
              Our standard
            </p>
            <p className="mt-1 text-xs leading-relaxed text-neutral-200">{r.standard}</p>
          </li>
        ))}
      </ul>

      <div className="mt-6 rounded-2xl border border-brand-gold/40 bg-brand-gold/5 p-5">
        <div className="flex items-start gap-3">
          <span className="inline-flex h-10 w-10 flex-none items-center justify-center rounded-lg bg-brand-gold/15 text-brand-gold ring-1 ring-brand-gold/40">
            <ShieldAlert className="h-5 w-5" aria-hidden="true" />
          </span>
          <p className="text-sm font-bold leading-snug text-white sm:text-base">
            A local representative is working under IndonesianMade&rsquo;s
            inspection instructions &mdash; not the supplier&rsquo;s
            instructions.
          </p>
        </div>
      </div>

      <div className="mt-4 rounded-2xl border border-brand-card-border bg-brand-card-dark p-5">
        <div className="flex items-start gap-3">
          <span className="inline-flex h-10 w-10 flex-none items-center justify-center rounded-lg bg-brand-gold/15 text-brand-gold ring-1 ring-brand-gold/40">
            <Handshake className="h-5 w-5" aria-hidden="true" />
          </span>
          <p className="text-xs leading-relaxed text-neutral-200 sm:text-sm">
            Representatives must treat everyone respectfully. Our standards
            are firm, but our inspections remain objective, professional and
            evidence-based.
          </p>
        </div>
      </div>
    </section>
  );
}
