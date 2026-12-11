import { CircleCheckBig } from 'lucide-react';

/**
 * &ldquo;What happens after you submit?&rdquo; &mdash; 5-step process
 * reassurance. Placed between the form and the closing &ldquo;Our
 * approach&rdquo; so the visitor can see the path from enquiry to
 * decision before they scroll.
 */
const STEPS = [
  'We receive and review your enquiry.',
  'We assess the services and work required.',
  'We contact you if further information is needed.',
  'We prepare a quotation based on your requirements.',
  'You review the quotation and decide whether you would like to proceed.',
] as const;

export function ProcessSteps() {
  return (
    <section
      aria-labelledby="quotation-process-heading"
      className="relative mx-auto w-full max-w-container px-5 py-12 sm:px-8"
    >
      <p className="text-[0.65rem] font-semibold uppercase tracking-[0.2em] text-brand-gold">
        Next steps
      </p>
      <h2
        id="quotation-process-heading"
        className="mt-2 text-xl font-bold text-white sm:text-2xl"
      >
        What happens after you submit?
      </h2>

      <ol className="mt-6 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-5">
        {STEPS.map((text, idx) => (
          <li
            key={text}
            className="flex flex-col gap-3 rounded-xl border border-brand-card-border bg-brand-card-dark p-4"
          >
            <div className="flex items-center gap-2">
              <span className="inline-flex h-7 w-7 items-center justify-center rounded-full bg-brand-gold/15 text-xs font-bold text-brand-gold ring-1 ring-brand-gold/40">
                {idx + 1}
              </span>
              <CircleCheckBig
                className="h-4 w-4 text-brand-gold/80"
                aria-hidden="true"
              />
            </div>
            <p className="text-sm leading-relaxed text-neutral-200">{text}</p>
          </li>
        ))}
      </ol>

      <p className="mt-6 max-w-3xl rounded-md border border-brand-card-border bg-brand-card-dark px-4 py-3 text-sm italic text-neutral-300">
        There is no obligation to accept a quotation, and we will not begin
        chargeable work without your agreement.
      </p>
    </section>
  );
}
