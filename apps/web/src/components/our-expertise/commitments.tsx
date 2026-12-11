import { CheckCircle2 } from 'lucide-react';

/**
 * Commitments to international buyers (brief: "Our Commitment to
 * International Buyers").
 *
 * Eight working principles. Rendered as numbered rows with a leading
 * "specifications / investment / reputation matters" callout.
 */
const PRINCIPLES = [
  'Professional knowledge before recommendations.',
  'Honest supplier and product information.',
  'Clear specifications and agreed requirements.',
  'Independent and evidence-based quality inspections.',
  'European buyer expectations for finish and presentation.',
  'Transparent service fees and third-party costs.',
  'Professional communication throughout the process.',
  'No acceptance of quality compromises without the buyer\u2019s agreement.',
] as const;

export function Commitments() {
  return (
    <section
      aria-labelledby="commitments-heading"
      className="relative mx-auto w-full max-w-container px-5 py-12 sm:px-8"
    >
      <p className="text-[0.65rem] font-semibold uppercase tracking-[0.2em] text-brand-gold">
        Our commitment to international buyers
      </p>
      <h2 id="commitments-heading" className="mt-2 text-xl font-bold text-white sm:text-2xl">
        Your Specifications Matter. Your Investment Matters. Your Reputation Matters.
      </h2>
      <p className="mt-3 max-w-3xl text-sm leading-relaxed text-neutral-300">
        Our customers are often purchasing products thousands of miles away.
        They cannot always visit factories, inspect production or supervise
        container loading themselves. That is why we take our
        responsibilities seriously.
      </p>

      <ol className="mt-6 grid grid-cols-1 gap-3 sm:grid-cols-2">
        {PRINCIPLES.map((p, idx) => (
          <li
            key={p}
            className="flex items-start gap-3 rounded-xl border border-brand-card-border bg-brand-card-dark p-4"
          >
            <span className="inline-flex h-8 w-8 flex-none items-center justify-center rounded-full border border-brand-gold/40 bg-brand-gold/10 text-[0.65rem] font-bold text-brand-gold">
              {String(idx + 1).padStart(2, '0')}
            </span>
            <div className="min-w-0 flex-1">
              <p className="flex items-start gap-2 text-sm leading-relaxed text-white">
                <CheckCircle2 className="mt-0.5 h-4 w-4 flex-none text-brand-gold" aria-hidden="true" />
                <span>{p}</span>
              </p>
            </div>
          </li>
        ))}
      </ol>

      <div className="mt-6 rounded-2xl border border-brand-gold/40 bg-brand-gold/5 p-5 sm:p-6">
        <p className="text-sm leading-relaxed text-neutral-100 sm:text-base">
          We respect Indonesian manufacturers and their expertise. We also
          understand the expectations of international markets.
        </p>
        <p className="mt-3 text-sm italic leading-relaxed text-brand-gold sm:text-base">
          Our role is to bring both sides together through clear
          communication, professional standards and properly managed
          sourcing.
        </p>
      </div>
    </section>
  );
}
