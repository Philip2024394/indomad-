import Link from 'next/link';
import { PropertyLandscapeCard } from '@/components/property/property-landscape-card';
import { IM_MOCK_PROPERTIES } from '@/lib/im-property/mock-catalogue';

const MAX_FEED_SLOTS = 6;

export function PropertyRotator() {
  const items = IM_MOCK_PROPERTIES.slice(0, MAX_FEED_SLOTS);
  if (items.length === 0) return null;
  return (
    <section
      aria-label="Commercial property"
      className="relative z-20 mx-auto mt-6 w-full max-w-container px-3 sm:px-4"
    >
      <h2 className="mb-0.5 text-xs font-semibold uppercase tracking-[0.18em] text-brand-gold">
        Commercial property
      </h2>
      <p className="mb-2 text-[0.7rem] text-brand-cream/70">
        Lease factory and office space.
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
          {items.map((p) => (
            <li key={`a-${p.id}`}>
              <PropertyLandscapeCard property={p} />
            </li>
          ))}
          {items.map((p) => (
            <li key={`b-${p.id}`} aria-hidden="true">
              <PropertyLandscapeCard property={p} />
            </li>
          ))}
        </ul>
      </div>
      <div className="mt-3 flex justify-end pr-1">
        <Link
          href="/property"
          className="text-xs font-semibold text-brand-gold hover:text-brand-gold-deep focus:outline-none focus:ring-2 focus:ring-brand-gold focus:ring-offset-2 focus:ring-offset-black"
        >
          Property directory →
        </Link>
      </div>
    </section>
  );
}
