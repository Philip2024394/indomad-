import { ShieldCheck, Users2 } from 'lucide-react';

/**
 * Opening principle block.
 *
 * Sets the buyer-first operating principle and the "more than a supplier's
 * promise" reassurance. Rendered between hero and the specialist-expertise
 * grid so the reader meets the principle before they meet the detail.
 */
export function OpeningPrinciple() {
  return (
    <section
      aria-labelledby="opening-principle-heading"
      className="relative mx-auto w-full max-w-container px-5 py-12 sm:px-8"
    >
      <p className="text-[0.65rem] font-semibold uppercase tracking-[0.2em] text-brand-gold">
        Our approach
      </p>
      <h2 id="opening-principle-heading" className="mt-2 text-xl font-bold text-white sm:text-2xl">
        Built Around One Important Principle.
      </h2>

      <div className="mt-6 grid grid-cols-1 gap-4 lg:grid-cols-5">
        {/* The principle card — visually primary */}
        <div className="lg:col-span-3 relative overflow-hidden rounded-3xl border border-brand-gold/50 bg-gradient-to-br from-brand-gold/15 via-brand-gold/5 to-transparent p-6 sm:p-8 shadow-xl">
          <div className="flex items-start gap-4">
            <span className="inline-flex h-12 w-12 flex-none items-center justify-center rounded-xl bg-brand-gold/20 text-brand-gold ring-1 ring-brand-gold/50">
              <ShieldCheck className="h-6 w-6" aria-hidden="true" />
            </span>
            <div>
              <p className="text-[0.62rem] font-bold uppercase tracking-[0.2em] text-brand-gold">
                Our operating principle
              </p>
              <h3 className="mt-2 text-lg font-bold leading-snug text-white sm:text-xl">
                We represent the buyer&rsquo;s interests. Quality,
                specification and professional standards are never
                compromised.
              </h3>
            </div>
          </div>
        </div>

        {/* The reassurance card */}
        <div className="lg:col-span-2 rounded-3xl border border-brand-card-border bg-brand-card-dark p-6 sm:p-8">
          <div className="flex items-start gap-3">
            <span className="inline-flex h-10 w-10 flex-none items-center justify-center rounded-lg bg-brand-gold/15 text-brand-gold ring-1 ring-brand-gold/40">
              <Users2 className="h-5 w-5" aria-hidden="true" />
            </span>
            <div>
              <p className="text-[0.62rem] font-bold uppercase tracking-[0.2em] text-brand-gold">
                More than a supplier&rsquo;s promise
              </p>
              <p className="mt-2 text-sm leading-relaxed text-neutral-100 sm:text-base">
                When purchasing from another country, you need knowledgeable
                people who understand the products, know what to look for
                and can communicate effectively with manufacturers.
              </p>
              <p className="mt-3 text-sm italic leading-relaxed text-brand-gold">
                That is the professional service we aim to provide.
              </p>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
