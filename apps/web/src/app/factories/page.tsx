import type { Metadata } from 'next';
import Image from 'next/image';
import { Search } from 'lucide-react';
import { LandingHeader } from '@/components/landing/header';
import { LandingFooter } from '@/components/landing/landing-footer';
import { JsonLd } from '@/components/seo/json-ld';
import { getLocale } from '@/i18n/get-locale';
import { createTranslator } from '@/i18n/translate';
import { breadcrumbJsonLd, buildPageMetadata } from '@/lib/seo';
import {
  getPublishedFactories,
  getPublicFactoryName,
  getPublicFactoryShortDescription,
} from '@/lib/im-factory/all-factories';
import type { ImMockFactory } from '@/lib/im-factory/types';
import { FactoryTile } from '@/components/directories/factory-tile';
import { PromoCard } from '@/components/directories/promo-card';
import { getActivePromosFor } from '@/components/directories/promo-config';
import { FactoryFilterPopover } from '@/components/directories/factory-filter-popover';
import { getPublicProductById } from '@/lib/im-cart/hq-overrides';

export async function generateMetadata(): Promise<Metadata> {
  const locale = await getLocale();
  return buildPageMetadata({
    path: '/factories',
    title: 'Indonesian factories & manufacturers directory',
    description:
      'Browse Indonesian factories and manufacturing workshops in a Pinterest-style visual directory.',
    locale,
  });
}

type SortKey = 'featured' | 'price-asc' | 'price-desc';

const SORT_OPTIONS: ReadonlyArray<{ value: SortKey; label: string }> = [
  { value: 'featured', label: 'Featured' },
  { value: 'price-asc', label: 'Price: low to high' },
  { value: 'price-desc', label: 'Price: high to low' },
];

function toSingle(v: string | string[] | undefined): string | undefined {
  if (Array.isArray(v)) return v[0];
  return v;
}

/** Parse a search-param that may be single, missing, or repeated into a
 *  lower-cased, trimmed, deduped list. Empty strings dropped. */
function toMultiLower(v: string | string[] | undefined): string[] {
  const raw = Array.isArray(v) ? v : v ? [v] : [];
  const seen = new Set<string>();
  const out: string[] = [];
  for (const entry of raw) {
    const key = entry.trim().toLowerCase();
    if (!key || seen.has(key)) continue;
    seen.add(key);
    out.push(key);
  }
  return out;
}

function normaliseQuery(q: string | undefined): string {
  return (q ?? '').trim().toLowerCase();
}

/** Deduped, label-preserving option list from a flat value stream. */
function collectOptions(
  values: ReadonlyArray<string>,
): Array<{ value: string; label: string }> {
  const seen = new Map<string, string>();
  for (const v of values) {
    const label = v.trim();
    const key = label.toLowerCase();
    if (!key) continue;
    if (!seen.has(key)) seen.set(key, label);
  }
  return Array.from(seen.entries())
    .sort((a, b) => a[1].localeCompare(b[1]))
    .map(([value, label]) => ({ value, label }));
}

/**
 * Minimum associated-product price (GBP minor) for a factory, or null if
 * the factory has no public, priced associations. Used by the price
 * sorts so that factories without a priced catalogue fall to the end
 * rather than being pinned at £0.
 */
function factoryMinPriceMinor(factory: ImMockFactory): number | null {
  const ids = factory.associated_product_ids ?? [];
  let min: number | null = null;
  for (const id of ids) {
    const p = getPublicProductById(id);
    if (!p) continue;
    const minor =
      p.price_by_locale?.en?.minor ?? p.price_by_locale?.id?.minor;
    if (typeof minor !== 'number' || minor <= 0) continue;
    if (min === null || minor < min) min = minor;
  }
  return min;
}

/**
 * /factories — Pinterest-style Factory Directory.
 *
 * Mirrors /find-products so the two feel like one visual language.
 * Factory tiles carry classification + mock status badges honestly.
 */
export default async function FactoriesDirectoryPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const rawLocale = await getLocale();
  const t = createTranslator(rawLocale);
  const breadcrumbs = breadcrumbJsonLd([
    { name: t('nav.home.label'), path: '/' },
    { name: 'Factories', path: '/factories' },
  ]);

  const sp = await searchParams;
  const q = toSingle(sp.q) ?? '';
  const categories = toMultiLower(sp.category);
  const productTypes = toMultiLower(sp.product_type);
  const sortParam = toSingle(sp.sort) ?? 'featured';
  const sort: SortKey = (SORT_OPTIONS.some((o) => o.value === sortParam)
    ? sortParam
    : 'featured') as SortKey;

  const factories = getPublishedFactories();

  // Options for the filter popover — derived from the live records so
  // the taxonomy is never invented.
  const factoryCategoryOptions = collectOptions(
    factories.flatMap((f) => f.manufacturing_categories),
  );
  const productTypeOptions = collectOptions(
    factories.flatMap((f) => f.products_manufactured),
  );

  // ── Filter ───────────────────────────────────────────────────────
  const nq = normaliseQuery(q);
  let filtered = factories.filter((f) => {
    if (categories.length > 0) {
      const match = f.manufacturing_categories.some((c) =>
        categories.includes(c.trim().toLowerCase()),
      );
      if (!match) return false;
    }
    if (productTypes.length > 0) {
      const match = f.products_manufactured.some((p) =>
        productTypes.includes(p.trim().toLowerCase()),
      );
      if (!match) return false;
    }
    if (!nq) return true;
    const haystack = [
      f.name,
      f.short_description,
      f.long_description,
      f.supplier.city,
      f.supplier.region,
      ...f.manufacturing_categories,
      ...f.products_manufactured,
      ...f.tags,
    ]
      .join(' ')
      .toLowerCase();
    return haystack.includes(nq);
  });

  // ── Sort ─────────────────────────────────────────────────────────
  switch (sort) {
    case 'price-asc':
    case 'price-desc': {
      // Sort by the factory's minimum associated-product price so
      // "price low → high" has a real meaning on a factory-level
      // directory. Factories with no priced associations (null) sink
      // to the end regardless of direction — they are "unpriced",
      // not "£0".
      const dir = sort === 'price-asc' ? 1 : -1;
      const priceCache = new Map<string, number | null>();
      const priceOf = (f: ImMockFactory): number | null => {
        const cached = priceCache.get(f.id);
        if (cached !== undefined) return cached;
        const p = factoryMinPriceMinor(f);
        priceCache.set(f.id, p);
        return p;
      };
      filtered = [...filtered].sort((a, b) => {
        const pa = priceOf(a);
        const pb = priceOf(b);
        if (pa === null && pb === null) return 0;
        if (pa === null) return 1;
        if (pb === null) return -1;
        return (pa - pb) * dir;
      });
      break;
    }
    case 'featured':
    default:
      break;
  }

  // ── Interleave controlled promos ─────────────────────────────────
  type Slot =
    | { kind: 'factory'; factory: ImMockFactory }
    | { kind: 'promo'; id: string; node: React.ReactNode };

  const promos = getActivePromosFor('factories');
  const slots: Slot[] = [];
  let itemIdx = 0;
  let promoCursor = 0;
  const totalTarget = filtered.length + promos.length;

  for (let position = 0; position < totalTarget; position++) {
    const nextPromo = promos[promoCursor];
    if (nextPromo && nextPromo.position === position) {
      slots.push({
        kind: 'promo',
        id: nextPromo.promo.id,
        node: <PromoCard promo={nextPromo.promo} />,
      });
      promoCursor++;
      continue;
    }
    const factory = filtered[itemIdx];
    if (!factory) break;
    slots.push({ kind: 'factory', factory });
    itemIdx++;
  }

  while (promoCursor < promos.length) {
    const p = promos[promoCursor];
    if (!p) break;
    slots.push({
      kind: 'promo',
      id: p.promo.id,
      node: <PromoCard promo={p.promo} />,
    });
    promoCursor++;
  }

  return (
    <main className="relative isolate flex min-h-dvh flex-col bg-brand-navy text-white">
      <JsonLd data={breadcrumbs} />

      {/* Owner-provided hero backdrop 2026-12-15 — "Sunset Artisan
       *  Workshop in Bali": sunset sky, Balinese artisan carving
       *  teak, workshop sewing line, Pura Ulun Danu Beratan, and
       *  rattan baskets. The image's own lower half is dark navy, so
       *  it blends seamlessly into the page's `bg-brand-navy` body
       *  without needing a gradient mask. `object-top` anchors the
       *  sunset at the top; `object-cover` crops horizontally.
       *
       *  Owner direction 2026-12-15 (revision): "keep image view near
       *  hero area" — constrained to a hero band (not a full-viewport
       *  backdrop). Mobile `h-[52vh]`, desktop `h-[58vh]`. */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 top-0 z-0 h-[52vh] overflow-hidden sm:h-[58vh]"
      >
        <Image
          src="/brand/factories-bg.png"
          alt=""
          role="presentation"
          fill
          priority
          sizes="100vw"
          className="object-cover object-top"
        />
      </div>
      {/* Readability + body-blend gradient: leaves the top of the
       *  image clear (sunset sky visible), eases into solid
       *  `brand-navy` at the bottom of the hero band so the backdrop
       *  flows seamlessly into the dark navy body. Height tracks the
       *  image band so the gradient always ends at the hero edge. */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 top-0 z-0 h-[52vh] bg-gradient-to-b from-transparent via-brand-navy/50 via-60% to-brand-navy sm:h-[58vh]"
      />

      <LandingHeader />

      {/* Owner direction 2026-12-15: "1 search bar field only under
          header". MOCK/research-sample disclosure strip, eyebrow, intro
          copy and category/sort dropdowns all removed. The `<h1>` is
          preserved via `sr-only` for a11y + SEO (the page still needs a
          main heading for assistive tech and the SERP). Hidden inputs
          carry forward any bookmarked category/sort so the server-side
          filter continues to work even without visible controls. */}
      <section className="relative z-10 w-full px-4 pt-24 sm:pt-28 sm:px-6 lg:px-8">
        <p className="text-[0.62rem] font-bold uppercase tracking-[0.2em] text-brand-gold/80">
          Directory
        </p>
        <h1 className="mt-1 text-xl font-bold text-brand-gold sm:text-2xl">
          Indonesian factories &amp; manufacturers
        </h1>
        <p className="mb-3 mt-2 max-w-prose text-sm leading-relaxed text-white/75">
          Browse factories and manufacturing
        </p>
        {/* Search + filter row. The search `<form>` and the filter
            popover are deliberately separate forms so each submits its
            own set of params cleanly — the popover carries the current
            `q` through as a hidden field so applying filters never
            drops the search term. */}
        <div className="flex w-full max-w-xl items-center gap-2">
          <form
            role="search"
            action="/factories"
            method="get"
            className="relative min-w-0 flex-1"
          >
            <Search
              aria-hidden="true"
              className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-white/60"
            />
            <input
              name="q"
              type="search"
              inputMode="search"
              autoComplete="off"
              defaultValue={q}
              placeholder="Search factories, capabilities, cities…"
              aria-label="Search factories"
              className="h-10 w-full rounded-lg border border-white/15 bg-brand-navy/70 py-2 pl-9 pr-3 text-sm text-white placeholder:text-white/40 focus:border-brand-gold focus:outline-none focus:ring-1 focus:ring-brand-gold"
            />
            {/* Preserve active filters when submitting a new search. */}
            {categories.map((c) => (
              <input key={c} type="hidden" name="category" value={c} />
            ))}
            {productTypes.map((p) => (
              <input key={p} type="hidden" name="product_type" value={p} />
            ))}
            {sort && sort !== 'featured' ? (
              <input type="hidden" name="sort" value={sort} />
            ) : null}
          </form>
          <FactoryFilterPopover
            action="/factories"
            q={q}
            currentCategories={categories}
            currentProductTypes={productTypes}
            currentSort={sort}
            factoryCategoryOptions={factoryCategoryOptions}
            productTypeOptions={productTypeOptions}
            sortOptions={SORT_OPTIONS}
          />
        </div>
      </section>

      {/* Full-viewport-width masonry on tablet + desktop (owner direction
          2026-12-14). Intro + controls section above keeps max-w-container
          for readable text width. */}
      <section
        aria-label="Factory listings"
        className="relative z-10 mt-6 w-full px-2 sm:px-4 lg:px-6"
      >
        {slots.length === 0 ? (
          <div className="rounded-lg border border-white/10 bg-white/5 px-4 py-10 text-center text-sm text-white/70">
            No factories match your filters yet. Try broadening the search.
          </div>
        ) : (
          /* Owner direction 2026-12-16: factory library cards go
             full-width on tablet/desktop (sm+). On mobile stay as a
             compact 2-column masonry; at sm+ switch to a stacked
             single-column list so each factory gets a billboard-style
             landscape card. */
          <div className="columns-2 gap-2 sm:columns-1 sm:gap-4 sm:space-y-4">
            {slots.map((slot) =>
              slot.kind === 'factory' ? (
                <div
                  key={`f-${slot.factory.id}`}
                  className="mb-2 break-inside-avoid sm:mb-0"
                >
                  {/* Owner-sealed 2026-12-16 — narrow prop surface so
                   *  the RSC flight stream never serialises real factory
                   *  identity. Full record stays server-side. */}
                  <FactoryTile
                    id={slot.factory.id}
                    publicName={getPublicFactoryName(slot.factory)}
                    publicShort={getPublicFactoryShortDescription(slot.factory)}
                    heroSrc={slot.factory.image_urls[0] ?? null}
                    topCats={slot.factory.manufacturing_categories.slice(0, 2)}
                    isMock={slot.factory.is_mock}
                    classificationVerified={
                      slot.factory.classification.status ===
                      'classification_verified'
                    }
                    classificationDeclared={
                      slot.factory.classification.declared
                    }
                  />
                </div>
              ) : (
                <div
                  key={`promo-${slot.id}`}
                  className="mb-2 break-inside-avoid sm:mb-0"
                >
                  {slot.node}
                </div>
              ),
            )}
          </div>
        )}

        <p className="mt-6 text-[0.68rem] leading-relaxed text-white/50">
          Showing {filtered.length}{' '}
          {filtered.length === 1 ? 'profile' : 'profiles'}. Live factory
          records require seller onboarding, classification evidence (§9.C)
          and permission + image-licensing review before publication.
          Promotional slots carry an explicit badge and are never disguised
          as organic profiles.
        </p>
      </section>

      <LandingFooter />
    </main>
  );
}
