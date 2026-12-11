import { MapPinned, Users2, FileText, Network, Languages, ClipboardCheck, BookOpenCheck } from 'lucide-react';

/**
 * Why our local presence matters (brief §4).
 *
 * The Founder's strongest guidance for this section: distinguish
 * LEGITIMATE LOCAL BUSINESS PRESENCE from LEGAL AUTHORITY. Registration
 * establishes commercial credibility; it does not grant special legal
 * powers over suppliers. No specific registration numbers, licences or
 * official affiliations are rendered here — those appear only after
 * verification and explicit publication approval.
 */
const VALUE_POINTS = [
  { Icon: MapPinned, title: 'A legitimate local business presence', body: 'Operating through a properly registered Indonesian business, with identifiable local representatives.' },
  { Icon: Users2, title: 'Identifiable business representatives', body: 'Buyers deal with named people, not anonymous intermediaries.' },
  { Icon: Network, title: 'Documented supplier and service relationships', body: 'A record of the manufacturers, inspectors, freight providers and other professionals we work with.' },
  { Icon: ClipboardCheck, title: 'Clear responsibility at each stage', body: 'Who is responsible for which part of the transaction is stated in writing.' },
  { Icon: Languages, title: 'Local communication with suppliers', body: 'Direct communication with manufacturers and service providers in their working language.' },
  { Icon: FileText, title: 'Coordination of relevant checks and evidence', body: 'Arranging and documenting the capability, quality and specification checks that apply to each order.' },
  { Icon: BookOpenCheck, title: 'A documented record of the sourcing decisions', body: 'Important decisions, agreed specifications and commercial terms are recorded so the buyer has a reference.' },
] as const;

export function LocalPresence() {
  return (
    <section
      aria-labelledby="local-presence-heading"
      className="relative mx-auto w-full max-w-container px-5 py-12 sm:px-8"
    >
      <p className="text-[0.65rem] font-semibold uppercase tracking-[0.2em] text-brand-gold">
        Local presence
      </p>
      <h2
        id="local-presence-heading"
        className="mt-2 text-xl font-bold text-white sm:text-2xl"
      >
        Local Knowledge Makes a Commercial Difference.
      </h2>
      <p className="mt-3 max-w-3xl text-sm leading-relaxed text-neutral-300">
        International buyers may have limited visibility of the companies,
        facilities, people and service providers involved in a transaction.
        A legitimate registered Indonesian sourcing business provides a local
        commercial presence and a recognised business identity &mdash; and that
        changes what buyers can realistically coordinate from overseas.
      </p>

      <ul className="mt-6 grid grid-cols-1 gap-3 sm:grid-cols-2">
        {VALUE_POINTS.map(({ Icon, title, body }) => (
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

      {/* Credibility vs. authority — explicit and prominent. */}
      <div className="mt-6 rounded-2xl border border-brand-gold/30 bg-brand-gold/5 p-5 sm:p-6">
        <p className="text-[0.65rem] font-bold uppercase tracking-[0.2em] text-brand-gold">
          Important &mdash; credibility, not authority
        </p>
        <h3 className="mt-1 text-sm font-bold text-white sm:text-base">
          Business registration establishes legitimate commercial status. It does
          not grant special legal powers.
        </h3>
        <ul className="mt-3 space-y-1.5 text-xs leading-relaxed text-neutral-200 sm:text-sm">
          <li>
            Registration allows IndonesianMade to operate commercially as an
            Indonesian business &mdash; it does not give the company government
            authority, regulatory powers, enforcement rights or the ability to
            compel suppliers to comply.
          </li>
          <li>
            The genuinely valuable proposition is the documented chain of
            relationships with identifiable manufacturers, inspectors, freight
            providers and other relevant professionals &mdash; and someone
            coordinating those relationships in your interests.
          </li>
          <li>
            Specific registration numbers, licences, professional credentials,
            official affiliations and government relationships are only
            published once they have been verified and approved for publication.
          </li>
        </ul>
      </div>
    </section>
  );
}
