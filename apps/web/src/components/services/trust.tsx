import { ShieldCheck, Handshake, Scale, Sparkles } from 'lucide-react';

/**
 * Trust & transparency block (brief §6) + explicit small-retailers-welcome
 * closing recommendation. Deliberately factual, no fabricated claims, no
 * vanity stats. Each point maps directly to a transparency requirement from
 * the Founder brief.
 */
const POINTS = [
  {
    Icon: ShieldCheck,
    title: 'Clear supplier capability caveats',
    body: 'Not every Indonesian supplier can meet every specification, quantity, destination or lead time. We say so plainly before quoting rather than after a problem appears.',
  },
  {
    Icon: Scale,
    title: 'Quotations and lead times are estimates',
    body: 'Prices, minimum order quantities, lead times, freight costs and duties depend on the product, the supplier and the destination. We present them as estimates that are confirmed in writing before any order proceeds.',
  },
  {
    Icon: Handshake,
    title: 'Third-party inspection, honestly described',
    body: 'We distinguish clearly between supplier self-inspection, IndonesianMade-coordinated checks and genuinely independent third-party inspection. The scope and limits of each are agreed before work starts.',
  },
] as const;

export function ServicesTrust() {
  return (
    <section
      aria-labelledby="trust-heading"
      className="relative mx-auto w-full max-w-container px-5 py-12 sm:px-8"
    >
      <p className="text-[0.65rem] font-semibold uppercase tracking-[0.2em] text-brand-gold">
        Trust &amp; transparency
      </p>
      <h2
        id="trust-heading"
        className="mt-2 text-xl font-bold text-white sm:text-2xl"
      >
        How we talk about what sourcing from Indonesia actually looks like.
      </h2>

      <ul className="mt-5 space-y-3">
        {POINTS.map(({ Icon, title, body }) => (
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

      {/* Explicit small-retailers-welcome panel — Founder closing recommendation. */}
      <div className="mt-6 rounded-2xl border border-brand-gold/30 bg-brand-gold/5 p-5 sm:p-6">
        <div className="flex items-start gap-3">
          <span className="inline-flex h-9 w-9 flex-none items-center justify-center rounded-lg bg-brand-gold/20 text-brand-gold ring-1 ring-brand-gold/40">
            <Sparkles className="h-4 w-4" aria-hidden="true" />
          </span>
          <div>
            <h3 className="text-sm font-bold text-white sm:text-base">
              Small retailers and growing businesses are welcome too.
            </h3>
            <p className="mt-2 text-xs leading-relaxed text-neutral-200 sm:text-sm">
              Our services are useful whether you are placing a modest first order,
              scaling an existing product range or coordinating a complex specification.
              Smaller quantities can often be arranged with workshops and smaller
              manufacturers where larger factories decline. We will tell you honestly
              when something is a good fit and when it is not.
            </p>
          </div>
        </div>
      </div>
    </section>
  );
}
