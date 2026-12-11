import { Network, PhoneOff, Handshake } from 'lucide-react';

/**
 * Professional network block (brief: "A Professional Network Working for
 * You" + "not simply receiving a list of factory telephone numbers").
 */
const PILLARS = [
  'Specialist personnel.',
  'Technical experience.',
  'Manufacturing contacts.',
  'Packaging expertise.',
  'Freight-forwarding capabilities.',
] as const;

export function ProfessionalNetwork() {
  return (
    <section
      aria-labelledby="professional-network-heading"
      className="relative mx-auto w-full max-w-container px-5 py-12 sm:px-8"
    >
      <p className="text-[0.65rem] font-semibold uppercase tracking-[0.2em] text-brand-gold">
        A professional network working for you
      </p>
      <h2 id="professional-network-heading" className="mt-2 text-xl font-bold text-white sm:text-2xl">
        Not a List of Factory Telephone Numbers.
      </h2>
      <p className="mt-3 max-w-3xl text-sm leading-relaxed text-neutral-300">
        The strength of a sourcing organisation is measured by the knowledge
        and experience of the people behind it. IndonesianMade brings
        together the capabilities below as one coordinated service.
      </p>

      <div className="mt-6 grid grid-cols-1 gap-4 lg:grid-cols-3">
        {/* Not-just-a-list card */}
        <div className="lg:col-span-1 rounded-2xl border border-brand-card-border bg-brand-card-dark p-5">
          <div className="flex items-start gap-3">
            <span className="inline-flex h-10 w-10 flex-none items-center justify-center rounded-lg bg-brand-gold/15 text-brand-gold ring-1 ring-brand-gold/40">
              <PhoneOff className="h-5 w-5" aria-hidden="true" />
            </span>
            <div>
              <p className="text-[0.62rem] font-bold uppercase tracking-[0.2em] text-brand-gold">
                What you are not receiving
              </p>
              <p className="mt-2 text-sm leading-relaxed text-neutral-100 sm:text-base">
                A list of factory telephone numbers and a hopeful
                introduction.
              </p>
            </div>
          </div>
        </div>

        {/* Pillars card */}
        <div className="lg:col-span-2 rounded-2xl border border-brand-gold/30 bg-brand-gold/5 p-5">
          <div className="flex items-start gap-3">
            <span className="inline-flex h-10 w-10 flex-none items-center justify-center rounded-lg bg-brand-gold/20 text-brand-gold ring-1 ring-brand-gold/40">
              <Network className="h-5 w-5" aria-hidden="true" />
            </span>
            <div className="min-w-0 flex-1">
              <p className="text-[0.62rem] font-bold uppercase tracking-[0.2em] text-brand-gold">
                What you are gaining access to
              </p>
              <h3 className="mt-2 text-sm font-bold leading-snug text-white sm:text-base">
                A professional sourcing and coordination service.
              </h3>
              <ul className="mt-3 flex flex-wrap gap-2">
                {PILLARS.map((p) => (
                  <li
                    key={p}
                    className="inline-flex items-center rounded-full border border-brand-card-border bg-brand-card-input px-3 py-1 text-xs font-semibold text-white"
                  >
                    {p}
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </div>
      </div>

      <div className="mt-6 rounded-2xl border border-brand-card-border bg-brand-card-dark p-5 sm:p-6">
        <div className="flex items-start gap-3">
          <span className="inline-flex h-10 w-10 flex-none items-center justify-center rounded-lg bg-brand-gold/15 text-brand-gold ring-1 ring-brand-gold/40">
            <Handshake className="h-5 w-5" aria-hidden="true" />
          </span>
          <p className="text-sm leading-relaxed text-neutral-100 sm:text-base">
            From the first product enquiry through to manufacturing, quality
            control, packaging and international shipping, our objective is
            to make sourcing from Indonesia more{' '}
            <span className="font-bold text-brand-gold">straightforward</span>
            ,{' '}
            <span className="font-bold text-brand-gold">transparent</span>{' '}
            and <span className="font-bold text-brand-gold">dependable</span>.
          </p>
        </div>
      </div>
    </section>
  );
}
