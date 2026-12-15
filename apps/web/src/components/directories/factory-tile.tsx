import Link from 'next/link';
import type {
  ImMockFactory,
  ImFactoryClassificationDeclared,
} from '@/lib/im-factory/types';

/**
 * Pinterest-style factory tile for the Factory Directory masonry grid.
 *
 * Mirrors the shape of ProductTile so the two directories feel like one
 * visual language. Below the hero image (or text placeholder when image
 * rights have not been established):
 *
 *   1. Factory name (max 2 lines)
 *   2. Location (city, region)
 *   3. Up to two manufacturing categories as chips
 *   4. Short description (max 2 lines)
 *   5. Status badges — Classification + Mock + Research sample
 *
 * One <Link> wraps the card → `/factories/[factoryId]`.
 */
export function FactoryTile({ factory }: { factory: ImMockFactory }) {
  const heroSrc = factory.image_urls[0];
  const topCats = factory.manufacturing_categories.slice(0, 2);

  const classificationVerified =
    factory.classification.status === 'classification_verified';
  const classificationLabel = CLASSIFICATION_LABEL[factory.classification.declared];
  const isResearchSample = factory.is_research_sample === true;

  return (
    <Link
      href={`/factories/${factory.id}`}
      prefetch={false}
      aria-label={factory.name}
      className="group relative flex flex-col overflow-hidden rounded-xl border border-white/10 bg-brand-navy-card text-white shadow-md transition hover:-translate-y-0.5 hover:border-brand-gold/60"
    >
      <div className="relative w-full overflow-hidden">
        {heroSrc ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={heroSrc}
            alt=""
            loading="lazy"
            decoding="async"
            className="block h-auto w-full"
          />
        ) : (
          <div
            aria-hidden="true"
            className="flex aspect-[4/5] w-full flex-col items-center justify-center gap-1 bg-gradient-to-br from-slate-700/80 to-slate-900 px-3 text-center text-brand-gold/80"
          >
            <span className="text-[10px] font-semibold uppercase tracking-wider">
              Image pending
            </span>
            <span className="text-[9px] leading-snug text-white/60">
              Text-only card
              <br />
              image rights not yet established
            </span>
          </div>
        )}

        <div className="pointer-events-none absolute left-2 top-2 flex flex-col gap-1">
          {factory.is_mock ? (
            <span className="rounded bg-black/55 px-1.5 py-0.5 text-[9px] font-semibold uppercase tracking-wide text-white/90">
              Mock
            </span>
          ) : null}
          {isResearchSample ? (
            <span className="rounded bg-amber-500/90 px-1.5 py-0.5 text-[9px] font-semibold uppercase tracking-wide text-black">
              Research sample
            </span>
          ) : null}
        </div>

        <span
          className={`pointer-events-none absolute right-2 top-2 rounded px-1.5 py-0.5 text-[9px] font-semibold uppercase tracking-wide shadow ${
            classificationVerified
              ? 'bg-emerald-600/90 text-white'
              : 'bg-black/55 text-white/90'
          }`}
        >
          {classificationVerified
            ? `Verified ${classificationLabel.toLowerCase()}`
            : `Declared ${classificationLabel.toLowerCase()}`}
        </span>
      </div>

      <div className="flex flex-1 flex-col gap-1 p-2.5 sm:p-3">
        <div className="line-clamp-2 text-[12px] font-semibold leading-snug text-white sm:text-sm">
          {factory.name}
        </div>
        <div className="text-[10px] uppercase tracking-wide text-brand-gold/80 sm:text-[11px]">
          {factory.supplier.city}, {factory.supplier.region}
        </div>
        {topCats.length > 0 ? (
          <div className="flex flex-wrap gap-1">
            {topCats.map((c) => (
              <span
                key={c}
                className="rounded bg-white/10 px-1.5 py-0.5 text-[9px] text-white/80 sm:text-[10px]"
              >
                {c}
              </span>
            ))}
          </div>
        ) : null}
        <p className="line-clamp-2 text-[10px] leading-snug text-white/70 sm:text-[11px]">
          {factory.short_description}
        </p>
      </div>
    </Link>
  );
}

const CLASSIFICATION_LABEL: Record<ImFactoryClassificationDeclared, string> = {
  manufacturer: 'Manufacturer',
  factory: 'Factory',
  contract_manufacturer: 'Contract manufacturer',
  workshop: 'Workshop',
  artisan: 'Artisan',
  cooperative: 'Cooperative',
  agricultural_producer: 'Agricultural producer',
  exporter: 'Exporter',
  trading_company: 'Trading company',
  intermediary: 'Intermediary',
  state_owned_enterprise: 'State-owned enterprise',
  gi_organisation: 'GI organisation',
};
