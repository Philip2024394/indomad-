import { ChevronDown } from 'lucide-react';

/**
 * FAQ section (brief §7).
 *
 * Twelve factual questions using native <details>/<summary> for accessibility,
 * keyboard operability and zero-JS progressive enhancement. Answers are
 * deliberately conservative — no promises about capabilities that haven't
 * been verified for a specific enquiry.
 */
const FAQ = [
  {
    q: 'Can you find manufacturers in Indonesia?',
    a: 'Yes. We research Indonesian manufacturers, workshops and verified traders that can produce against a specification. Whether a specific product can be made at a specific price and quantity depends on the brief.',
  },
  {
    q: 'Can you source products in small quantities?',
    a: 'Often yes. Smaller workshops and manufacturers frequently accept lower minimum order quantities than large factories. We confirm the realistic minimum for each enquiry rather than quoting a one-size number up front.',
  },
  {
    q: 'Can you manufacture products to our own design or specification?',
    a: 'We coordinate custom production against buyer-supplied specifications, drawings, samples or photographs. Suppliers confirm what they can actually produce before any order proceeds.',
  },
  {
    q: 'Can you inspect production and check quality?',
    a: 'Yes. We can coordinate pre-production checks, production-stage inspections and finished-goods inspections. The scope is agreed in advance and we clearly distinguish between supplier self-inspection, IndonesianMade-coordinated checks and independent third-party inspection.',
  },
  {
    q: 'Can you arrange packaging and labelling?',
    a: 'We coordinate retail-ready and wholesale packaging, cartons, protective wrapping, pallet preparation, product labels, barcodes and shipping marks. Custom branded packaging is possible where the supplier supports it.',
  },
  {
    q: 'Can you prepare export documents?',
    a: 'We coordinate commercial invoices, packing lists and the product and shipment documentation your export requires. Certificates of origin and regulatory certifications are arranged where applicable. IndonesianMade does not itself issue certificates and does not guarantee customs clearance in your country.',
  },
  {
    q: 'Can you arrange international freight?',
    a: 'Yes. Air freight for urgent or smaller shipments and sea freight for larger consignments. Freight costs, transit times, duties and delivery depend on the destination and selected logistics provider, and are confirmed by the provider at booking.',
  },
  {
    q: 'Can you combine products from different suppliers?',
    a: 'Cargo consolidation is coordinated where practical, so that products from more than one supplier can move as a single shipment. Whether it is feasible depends on timing, volume and the destination.',
  },
  {
    q: 'Can you help with private label and branding?',
    a: 'We explore custom labels, logos, branded packaging and product presentation with each supplier. What is possible depends on the product, materials and the minimum quantities the supplier is willing to run.',
  },
  {
    q: 'How do quotations and prices work?',
    a: 'Quotations are prepared against your specification and compared supplier by supplier. Prices are estimates until confirmed in writing with the supplier and the freight provider. No order proceeds until you have approved a final quotation.',
  },
  {
    q: 'Do you charge for enquiries?',
    a: 'Submitting an enquiry is free and does not commit you to anything. Our commercial terms for each service are shared transparently as part of the quotation, before you approve any work.',
  },
  {
    q: 'What happens after I submit an enquiry?',
    a: 'We review the brief, ask any clarifying questions, and come back with an honest view of whether the request is a good fit — including which services apply, realistic lead times and any limitations we foresee.',
  },
] as const;

export function ServicesFAQ() {
  return (
    <section
      id="faq"
      aria-labelledby="faq-heading"
      className="relative mx-auto w-full max-w-container px-5 py-12 sm:px-8"
    >
      <p className="text-[0.65rem] font-semibold uppercase tracking-[0.2em] text-brand-gold">
        Frequently asked questions
      </p>
      <h2 id="faq-heading" className="mt-2 text-xl font-bold text-white sm:text-2xl">
        Straight answers about what we actually do.
      </h2>

      <ul className="mt-5 space-y-2">
        {FAQ.map(({ q, a }) => (
          <li key={q}>
            <details className="group rounded-lg border border-brand-card-border bg-brand-card-dark">
              <summary className="flex cursor-pointer list-none items-center justify-between gap-3 px-4 py-3 text-sm font-semibold text-white marker:hidden [&::-webkit-details-marker]:hidden">
                <span>{q}</span>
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
