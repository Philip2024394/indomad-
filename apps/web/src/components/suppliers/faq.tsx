import { ChevronDown } from 'lucide-react';

/**
 * Suppliers FAQ. Native <details>/<summary> for zero-JS accessibility.
 * Factual answers only — no promises about verification, orders or pricing.
 */
const FAQ = [
  {
    q: 'Who can register as a supplier?',
    a: 'Indonesian manufacturers, factories, workshops, wholesalers and trading companies that produce or supply products suitable for international buyers.',
  },
  {
    q: 'Does registering guarantee a listing or orders?',
    a: 'No. Registration starts a review. Submitted information is checked before any profile is published. Orders depend on buyer enquiries, supplier capabilities and agreed terms.',
  },
  {
    q: 'What does "verified" mean on IndonesianMade?',
    a: 'Three statuses exist: registered, information-reviewed and independently verified. A supplier is only shown as independently verified when the corresponding checks have actually been completed for the areas stated.',
  },
  {
    q: 'What business documents are required?',
    a: 'Documents are requested during review and depend on the supplier type. Expect to share company registration (NIB), applicable permits, product certifications where relevant and facility photographs.',
  },
  {
    q: 'Can small workshops register, or only large factories?',
    a: 'Workshops, small manufacturers and specialist producers are welcome. Many international buyers deliberately look for smaller suppliers that can accept lower MOQs or produce custom work.',
  },
  {
    q: 'Who contacts the supplier after registration?',
    a: 'The IndonesianMade team reviews the registration and follows up by email for any missing details. Buyer enquiries are routed through IndonesianMade, not posted publicly.',
  },
  {
    q: 'Does IndonesianMade set my prices?',
    a: 'No. Suppliers set their own pricing, MOQs and lead times. IndonesianMade coordinates the enquiry and quotation process honestly between buyer and supplier.',
  },
  {
    q: 'What does a buyer see on my profile?',
    a: 'A buyer sees your business description, product categories, capabilities, MOQ, lead-time indications, product photographs where supplied and any verification status that has been earned.',
  },
  {
    q: 'How are buyer enquiries handled?',
    a: 'Buyers submit enquiries through IndonesianMade. Suitable suppliers are invited to quote. Nothing is committed until a buyer approves a quotation and specification.',
  },
  {
    q: 'What does it cost to register?',
    a: 'Supplier registration is being built. Commercial terms are shared transparently before anything is agreed. Nothing is charged during registration review.',
  },
] as const;

export function SuppliersFAQ() {
  return (
    <section
      id="faq"
      aria-labelledby="suppliers-faq-heading"
      className="relative mx-auto w-full max-w-container px-5 py-12 sm:px-8"
    >
      <p className="text-[0.65rem] font-semibold uppercase tracking-[0.2em] text-brand-gold">
        Frequently asked questions
      </p>
      <h2 id="suppliers-faq-heading" className="mt-2 text-xl font-bold text-white sm:text-2xl">
        Supplier questions, answered straight.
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
