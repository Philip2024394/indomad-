import { TreePine, Sprout, Trees } from 'lucide-react';

/**
 * Tree analogy &mdash; the brand's central metaphor for buyer growth.
 *
 * Preservation rule #3 (Founder): make the tree analogy central to the
 * page. Three visible stages (seed &rarr; roots &rarr; growth) mirror
 * the buyer journey (first sample &rarr; small orders &rarr; regular
 * container shipments). Deliberately NOT a timeline with promised
 * milestones &mdash; growth is possibility, not guarantee.
 */
type Stage = {
  Icon: typeof Sprout;
  label: string;
  body: string;
};

const STAGES: ReadonlyArray<Stage> = [
  {
    Icon: Sprout,
    label: 'A seed',
    body:
      'Your first enquiry might be for one jewellery sample. A single piece. A trial. A question. That is a beginning worth taking seriously.',
  },
  {
    Icon: TreePine,
    label: 'Roots',
    body:
      'Your next purchase might be ten pieces. A small batch. A short production run. The relationships and specifications begin to take shape.',
  },
  {
    Icon: Trees,
    label: 'Growth',
    body:
      'Over time, you could develop a complete product range, establish your own brand and eventually purchase full containers for international distribution.',
  },
];

export function TreeAnalogy() {
  return (
    <section
      aria-labelledby="tree-analogy-heading"
      className="relative mx-auto w-full max-w-container px-5 py-14 sm:px-8"
    >
      <p className="text-[0.65rem] font-semibold uppercase tracking-[0.2em] text-brand-gold">
        Every great business starts with a seed
      </p>
      <h2
        id="tree-analogy-heading"
        className="mt-2 text-2xl font-bold leading-tight text-white sm:text-3xl"
      >
        Think of a tree.
      </h2>
      <p className="mt-4 max-w-3xl text-sm leading-relaxed text-neutral-200 sm:text-base">
        A seed is planted, the roots begin to develop, and with the
        right foundations, attention and care, that small beginning can
        grow into something substantial. Business is no different.
      </p>

      <div className="mt-8 grid grid-cols-1 gap-4 md:grid-cols-3">
        {STAGES.map(({ Icon, label, body }, i) => (
          <article
            key={label}
            className="relative rounded-2xl border border-brand-card-border bg-brand-card-dark/90 p-5 backdrop-blur-sm"
          >
            <span className="inline-flex h-10 w-10 items-center justify-center rounded-lg bg-brand-gold/15 text-brand-gold ring-1 ring-brand-gold/40">
              <Icon className="h-5 w-5" aria-hidden="true" />
            </span>
            <p className="mt-3 text-[0.65rem] font-bold uppercase tracking-[0.2em] text-brand-gold">
              Stage {i + 1}
            </p>
            <p className="mt-1 text-lg font-bold text-white">{label}</p>
            <p className="mt-2 text-sm leading-relaxed text-neutral-200">{body}</p>
          </article>
        ))}
      </div>

      <div className="mt-8 rounded-2xl border border-brand-gold/30 bg-brand-gold/5 p-5 sm:p-6">
        <p className="text-sm leading-relaxed text-neutral-100 sm:text-base">
          But growth needs the right foundations. Choosing the right
          manufacturer, understanding product specifications,
          establishing acceptable quality standards, negotiating
          sensible pricing and arranging dependable shipping are all
          important steps.
        </p>
        <p className="mt-3 text-sm font-semibold leading-relaxed text-brand-gold sm:text-base">
          Get those foundations right, and you give your business a
          much better opportunity to grow.
        </p>
        <p className="mt-3 text-sm leading-relaxed text-neutral-100 sm:text-base">
          IndonesianMade brings the experience, knowledge and
          professional support to help you establish those foundations.
        </p>
      </div>
    </section>
  );
}
