import { ImageSlot } from '@/components/shared/image-slot';

/**
 * Our Manufacturing Experience (brief §4).
 *
 * The brief is explicit: show real factory environments, machinery,
 * production processes and investment where there is permission to
 * share them. Until each photograph is owner-approved for publication,
 * every tile is an ImageSlot describing exactly what the admin must
 * upload so the content is specific and evidence-based rather than
 * generic.
 */
type Shot = {
  label: string;
  brief: string;
  assetKey: string;
};

const SHOTS: ReadonlyArray<Shot> = [
  {
    label: 'Active production floor',
    brief:
      'Wide shot of a partner factory floor in active production. Workers at their stations, machinery visible, finished and work-in-progress stock in the frame. Landscape 4:3. Owner permission required before publication.',
    assetKey: 'who-we-are/factory-floor',
  },
  {
    label: 'Machinery and tooling detail',
    brief:
      'Close-up of machinery or specialist tooling used in the production process. Landscape 4:3. Captures capability, not branding — the point is the equipment, not the factory logo.',
    assetKey: 'who-we-are/machinery-detail',
  },
  {
    label: 'Finished product under inspection',
    brief:
      'Overhead or three-quarter shot of a finished product being inspected against the agreed specification. Shows the inspection process, not a staged hero-shot. Landscape 4:3.',
    assetKey: 'who-we-are/inspection-detail',
  },
  {
    label: 'Factory investment / development',
    brief:
      'Evidence of ongoing factory investment or development the founder is involved with. Could be new equipment, a line expansion, training in progress or a workshop fit-out. Landscape 4:3. Caption and nature of investment to be agreed with owner.',
    assetKey: 'who-we-are/investment-evidence',
  },
];

export function WhoWeAreManufacturing() {
  return (
    <section
      aria-labelledby="manufacturing-heading"
      className="relative mx-auto w-full max-w-container px-5 py-14 sm:px-8"
    >
      <p className="text-[0.65rem] font-semibold uppercase tracking-[0.2em] text-brand-gold">
        Our Manufacturing Experience
      </p>
      <h2
        id="manufacturing-heading"
        className="mt-2 text-2xl font-bold leading-tight text-white sm:text-4xl"
      >
        Every order deserves attention.
        <span className="mt-1 block text-brand-gold">
          Evidence is more convincing than claims.
        </span>
      </h2>
      <p className="mt-3 max-w-3xl text-sm leading-relaxed text-neutral-300 sm:text-base">
        We do not believe smaller customers should receive less attention than
        larger buyers. A first sample request today may become a long-term
        manufacturing relationship tomorrow. Our approach is to build those
        relationships on a solid foundation of trust, transparency, experience
        and professional service.
      </p>
      <p className="mt-3 max-w-3xl text-sm leading-relaxed text-neutral-300 sm:text-base">
        The photographs below will be published only when the factories,
        processes and investments they show are owner-approved for public
        presentation. We prefer honest evidence to generic manufacturing stock
        imagery.
      </p>

      <div className="mt-8 grid grid-cols-1 gap-5 sm:grid-cols-2">
        {SHOTS.map((s) => (
          <ImageSlot
            key={s.assetKey}
            label={s.label}
            brief={s.brief}
            assetKey={s.assetKey}
            aspect="aspect-[4/3]"
          />
        ))}
      </div>

      <p className="mt-6 text-[0.72rem] italic leading-relaxed text-neutral-400">
        Nature of factory investment &mdash; whether the founder&rsquo;s own
        investment, partner-factory investment or ongoing involvement in
        factory development &mdash; will be described precisely alongside each
        photograph when published.
      </p>
    </section>
  );
}
