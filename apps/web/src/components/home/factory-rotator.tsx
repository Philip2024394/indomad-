import Link from 'next/link';
import { FactoryLandscapeCard } from '@/components/factories/factory-landscape-card';
import { IM_MOCK_FACTORIES } from '@/lib/im-factory/mock-catalogue';

/**
 * Landing-page factory rotator. Mirrors ProductRotator exactly in layout
 * so the three feeds read as a coherent set. Reuses the same CSS keyframe
 * (`im-feed-up`) + viewport treatment.
 */
const MAX_FEED_SLOTS = 6;

export function FactoryRotator() {
  const items = IM_MOCK_FACTORIES.slice(0, MAX_FEED_SLOTS);
  if (items.length === 0) return null;
  return (
    <section
      aria-label="Wholesale sellers"
      className="relative z-20 mx-auto mt-6 w-full max-w-container px-3 sm:px-4"
    >
      <h2 className="mb-0.5 text-xs font-semibold uppercase tracking-[0.18em] text-brand-gold">
        Wholesale sellers
      </h2>
      <p className="mb-2 text-[0.7rem] text-brand-cream/70">
        Source by container, pallet or consignment.
      </p>
      <div
        className="im-feed-viewport relative w-full overflow-hidden rounded-2xl bg-brand-card-dark/80 ring-1 ring-brand-card-border/60"
        style={{ height: 520 }}
      >
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 top-0 z-10 h-8 bg-gradient-to-b from-brand-card-dark to-transparent"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 bottom-0 z-10 h-8 bg-gradient-to-t from-brand-card-dark to-transparent"
        />
        <ul className="im-feed-track flex flex-col gap-1 px-4">
          {items.map((f) => (
            <li key={`a-${f.id}`}>
              <FactoryLandscapeCard factory={f} />
            </li>
          ))}
          {items.map((f) => (
            <li key={`b-${f.id}`} aria-hidden="true">
              <FactoryLandscapeCard factory={f} />
            </li>
          ))}
        </ul>
      </div>
      <div className="mt-3 flex justify-end pr-1">
        <Link
          href="/factories"
          className="text-xs font-semibold text-brand-gold hover:text-brand-gold-deep focus:outline-none focus:ring-2 focus:ring-brand-gold focus:ring-offset-2 focus:ring-offset-black"
        >
          Factory directory →
        </Link>
      </div>
    </section>
  );
}
