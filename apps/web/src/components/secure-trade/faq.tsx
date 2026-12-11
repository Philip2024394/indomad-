import { ChevronDown, FileWarning } from 'lucide-react';

/**
 * Secure Trade FAQ (brief §12).
 *
 * Fourteen questions. Where a capability, registration, policy or legal
 * arrangement is not yet established, the answer FLAGS it (pendingFounder:
 * true) rather than inventing a reassuring claim. The brief is explicit on
 * this point and it matters most here.
 */
type Entry = { q: string; a: string; pendingFounder?: boolean };

const FAQ: ReadonlyArray<Entry> = [
  {
    q: 'Why should I use a sourcing representative in Indonesia?',
    a: 'Because sourcing involves more than finding a factory. You need to verify who you are dealing with, communicate clearly, agree specifications, coordinate samples and inspections, manage packaging, prepare export documents and arrange freight. A local representative brings those activities together and helps you identify problems earlier.',
  },
  {
    q: 'What does IndonesianMade actually do on my behalf?',
    a: 'We coordinate the sourcing journey agreed with you \u2014 from supplier discovery and capability checks through negotiation, samples, production coordination, inspection arrangements, packaging, export documentation and freight. The exact scope is defined in your engagement.',
  },
  {
    q: 'Are you a registered Indonesian business?',
    a: 'Specific registration numbers, licences and official affiliations are published only after they have been verified and approved for publication. Until then, we do not state registration details on this page.',
    pendingFounder: true,
  },
  {
    q: 'Do you visit suppliers and factories?',
    a: 'Supplier visits are possible where they are part of the agreed engagement and scope. The brief, cost and timing of any visit is confirmed with you in writing before it is arranged.',
  },
  {
    q: 'Can you verify that a supplier is a genuine manufacturer?',
    a: 'We can perform business and capability checks against the evidence available for a given supplier. The level of verification performed is stated explicitly for each supplier. We do not describe a supplier as verified beyond the checks that have actually been completed.',
  },
  {
    q: 'Can you negotiate prices on my behalf?',
    a: 'Yes. We help communicate requirements, discuss quotations, clarify minimum order quantities and coordinate commercial discussions. Final pricing is always a matter between you and the supplier \u2014 we do not set supplier prices.',
  },
  {
    q: 'Can you arrange independent product inspections?',
    a: 'Where independent inspection is needed we can arrange it or refer you to an appropriately qualified independent provider. We are transparent about the difference between IndonesianMade-coordinated checks and genuinely independent third-party inspection.',
  },
  {
    q: 'Can you coordinate samples and production?',
    a: 'Yes. Sample coordination and agreed inspection arrangements are a core part of the service. Milestones are agreed in advance and we follow up during production.',
  },
  {
    q: 'Who pays the manufacturer?',
    a: 'The buyer pays the manufacturer and the service providers directly under the commercial terms agreed with each party. IndonesianMade does not hold buyer funds and does not collect supplier payments on your behalf.',
  },
  {
    q: 'Do you guarantee product quality?',
    a: 'No. Manufacturers remain responsible for their products and agreed production obligations. Inspectors are responsible for the inspections they undertake. We coordinate the process and the agreed checks, but we do not guarantee quality.',
  },
  {
    q: 'Can you guarantee shipment dates?',
    a: 'No. Shipment dates depend on the supplier, the freight provider and the applicable regulations. We coordinate and track shipment progress; we do not guarantee delivery times.',
  },
  {
    q: 'What happens if a supplier fails to deliver?',
    a: 'We work to identify the issue early, communicate with the supplier and support you with next steps \u2014 which may include escalation, alternative suppliers, or renegotiated terms. Remedies available against the supplier depend on the contract you have with them.',
  },
  {
    q: 'What documents and updates will I receive?',
    a: 'A record of the work carried out on your behalf: enquiry acknowledgement, shortlist and capability notes, quotations, agreed specifications, sample records, milestone updates, inspection findings, packaging and export documentation summaries and freight booking information. The records reflect what was actually done \u2014 not a template.',
  },
  {
    q: 'How are your fees calculated?',
    a: 'Fees are set per engagement and agreed in writing before work begins. The exact fee structure \u2014 fixed, success-based, retainer or combined \u2014 depends on the scope. Published commercial terms will appear here once they have been approved for publication.',
    pendingFounder: true,
  },
];

export function SecureTradeFAQ() {
  return (
    <section
      id="faq"
      aria-labelledby="secure-trade-faq-heading"
      className="relative mx-auto w-full max-w-container px-5 py-12 sm:px-8"
    >
      <p className="text-[0.65rem] font-semibold uppercase tracking-[0.2em] text-brand-gold">
        Frequently asked questions
      </p>
      <h2 id="secure-trade-faq-heading" className="mt-2 text-xl font-bold text-white sm:text-2xl">
        Straight answers on representation, responsibility and reach.
      </h2>

      <ul className="mt-5 space-y-2">
        {FAQ.map(({ q, a, pendingFounder }) => (
          <li key={q}>
            <details className="group rounded-lg border border-brand-card-border bg-brand-card-dark">
              <summary className="flex cursor-pointer list-none items-center justify-between gap-3 px-4 py-3 text-sm font-semibold text-white marker:hidden [&::-webkit-details-marker]:hidden">
                <span className="flex items-center gap-2">
                  <span>{q}</span>
                  {pendingFounder ? (
                    <span
                      title="Answer pending Founder sign-off"
                      className="inline-flex items-center gap-1 rounded-full border border-brand-gold/40 bg-brand-gold/10 px-2 py-0.5 text-[0.55rem] font-semibold uppercase tracking-wide text-brand-gold"
                    >
                      <FileWarning className="h-3 w-3" aria-hidden="true" />
                      Pending publication
                    </span>
                  ) : null}
                </span>
                <ChevronDown
                  aria-hidden="true"
                  className="h-4 w-4 flex-none text-brand-gold transition-transform group-open:rotate-180"
                />
              </summary>
              <div className="border-t border-brand-card-border px-4 py-3 text-xs leading-relaxed text-neutral-300 sm:text-sm">
                {a}
              </div>
            </details>
          </li>
        ))}
      </ul>
    </section>
  );
}
