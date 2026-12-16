import Link from 'next/link';
import type { ImFactoryClassificationDeclared } from '@/lib/im-factory/types';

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
 *
 * Owner direction 2026-12-15: visible "Declared …" and "Research sample"
 * badges are no longer rendered on the public card. The underlying
 * `classification.status` and `is_research_sample` flags remain in the
 * data layer for HQ admin visibility. A "Verified …" chip is still
 * surfaced on the one record state where it is a positive public signal.
 *
 * One <Link> wraps the card → `/factories/[factoryId]`.
 */
/**
 * Deterministic 3-tier aspect ratio for the hero area.
 *
 * Owner direction 2026-12-15: factory cards should render at 2–3
 * different heights to produce the Pinterest column-fill effect.
 * Hashing the stable `factory.id` → one of three ratios keeps the
 * choice deterministic (no reshuffle on refresh, SSR-safe) while
 * guaranteeing visible variation even when images share a ratio.
 *
 *   tier 0 → aspect-[5/4]  (short / landscape-ish)
 *   tier 1 → aspect-[4/5]  (medium-tall, the canonical card shape)
 *   tier 2 → aspect-[3/4]  (tallest)
 */
const HEIGHT_TIERS = ['aspect-[5/4]', 'aspect-[4/5]', 'aspect-[3/4]'] as const;

function pickHeightTier(id: string): (typeof HEIGHT_TIERS)[number] {
  let hash = 0;
  for (let i = 0; i < id.length; i++) {
    hash = (hash * 31 + id.charCodeAt(i)) >>> 0;
  }
  return HEIGHT_TIERS[hash % HEIGHT_TIERS.length]!;
}

/**
 * Owner-sealed 2026-12-16 — narrow prop surface. This tile is a Server
 * Component but Next.js' RSC flight stream still serialises component
 * props for debugging in dev. Accepting the full `ImMockFactory`
 * previously leaked `factory.name`, `factory.supplier.display_name`,
 * `factory.supplier.city`, `factory.supplier.region` and the research
 * blocks into the browser-visible payload. The parent server component
 * now pre-computes every value and hands over only the pseudonymised
 * public projection via these narrow props — nothing identifying
 * crosses the Server→Client boundary.
 */
export type FactoryTilePublicProps = {
  readonly id: string;
  readonly publicName: string;
  readonly publicShort: string;
  readonly heroSrc: string | null;
  readonly topCats: ReadonlyArray<string>;
  readonly isMock: boolean;
  readonly classificationVerified: boolean;
  readonly classificationDeclared: ImFactoryClassificationDeclared;
};

export function FactoryTile({
  id,
  publicName,
  publicShort,
  heroSrc,
  topCats,
  isMock,
  classificationVerified,
  classificationDeclared,
}: FactoryTilePublicProps) {
  const classificationLabel = CLASSIFICATION_LABEL[classificationDeclared];
  const heightClass = pickHeightTier(id);

  return (
    <Link
      href={`/factories/${id}`}
      prefetch={false}
      aria-label={publicName}
      className="group relative flex flex-col overflow-hidden rounded-xl border border-white/10 bg-brand-navy-card text-white shadow-md transition hover:-translate-y-0.5 hover:border-brand-gold/60 sm:flex-row"
    >
      <div
        className={`relative w-full overflow-hidden bg-white ${heightClass} sm:aspect-[16/9] sm:w-2/5 sm:flex-none`}
      >
        {heroSrc ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={heroSrc}
            alt=""
            loading="lazy"
            decoding="async"
            className="absolute inset-0 block h-full w-full object-contain"
          />
        ) : (
          <div
            aria-hidden="true"
            className="absolute inset-0 flex w-full flex-col items-center justify-center gap-1 bg-gradient-to-br from-slate-700/80 to-slate-900 px-3 text-center text-brand-gold/80"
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
          {isMock ? (
            <span className="rounded bg-black/55 px-1.5 py-0.5 text-[9px] font-semibold uppercase tracking-wide text-white/90">
              Mock
            </span>
          ) : null}
        </div>

        {classificationVerified ? (
          <span className="pointer-events-none absolute right-2 top-2 rounded bg-emerald-600/90 px-1.5 py-0.5 text-[9px] font-semibold uppercase tracking-wide text-white shadow">
            {`Verified ${classificationLabel.toLowerCase()}`}
          </span>
        ) : null}
      </div>

      <div className="flex flex-1 flex-col gap-1 p-2.5 sm:gap-2 sm:p-5 lg:p-6">
        <div className="line-clamp-2 text-[12px] font-semibold leading-snug text-white sm:text-lg lg:text-xl">
          {publicName}
        </div>
        {classificationVerified ? (
          <span className="inline-flex w-fit items-center gap-1 rounded border border-emerald-400/50 bg-emerald-500/15 px-1.5 py-0.5 text-[9px] font-semibold uppercase tracking-wide text-emerald-200 sm:px-2 sm:py-1 sm:text-[11px]">
            <span aria-hidden="true">✓</span>
            Verified supplier
          </span>
        ) : null}
        {topCats.length > 0 ? (
          <div className="flex flex-wrap gap-1 sm:gap-1.5">
            {topCats.map((c) => (
              <span
                key={c}
                className="rounded border border-brand-gold/40 bg-brand-gold/15 px-1.5 py-0.5 text-[9px] font-semibold text-brand-gold sm:px-2 sm:py-1 sm:text-[11px]"
              >
                {c}
              </span>
            ))}
          </div>
        ) : null}
        <p className="line-clamp-2 text-[10px] leading-snug text-white/70 sm:line-clamp-3 sm:text-[13px] lg:text-sm">
          {publicShort}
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
