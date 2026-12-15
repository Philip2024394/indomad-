import type { Metadata } from 'next';
import { LandingHeader } from '@/components/landing/header';
import { LandingFooter } from '@/components/landing/landing-footer';
import { JsonLd } from '@/components/seo/json-ld';
import { SellerDraftsSection } from '@/components/products/seller-drafts-section';
import { getLocale } from '@/i18n/get-locale';
import { createTranslator } from '@/i18n/translate';
import { breadcrumbJsonLd, buildPageMetadata } from '@/lib/seo';
import { getPublicProductsWithLifecycle } from '@/lib/im-cart/hq-overrides';
import {
  categoryLabel,
  listRootCategories,
} from '@/lib/im-cart/categories';
import type { ImMockProduct } from '@/lib/im-cart/mock-catalogue';
import { MasonryGrid, MasonryItem } from '@/components/directories/masonry';
import { ProductTile } from '@/components/directories/product-tile';
import { PromoCard } from '@/components/directories/promo-card';
import { DirectoryControls } from '@/components/directories/directory-controls';
import { getActivePromosFor } from '@/components/directories/promo-config';

export const dynamic = 'force-dynamic';

export async function generateMetadata(): Promise<Metadata> {
  const locale = await getLocale();
  const t = createTranslator(locale);
  return buildPageMetadata({
    path: '/find-products',
    title: t('pages.findProducts.title'),
    description: t('pages.findProducts.description'),
    locale,
  });
}

type SortKey = 'featured' | 'name-asc' | 'name-desc' | 'newest';

/** Deterministic sort keys we expose. `featured` keeps the catalogue
 *  ordering (which already groups mock, research-sample, cycle4 etc.
 *  in authored order). Name asc/desc are locale-aware. `newest` simply
 *  reverses the catalogue so newest additions float up. */
const SORT_OPTIONS: ReadonlyArray<{ value: SortKey; label: string }> = [
  { value: 'featured', label: 'Featured' },
  { value: 'name-asc', label: 'Name A–Z' },
  { value: 'name-desc', label: 'Name Z–A' },
  { value: 'newest', label: 'Newest' },
];

function normaliseQuery(q: string | undefined): string {
  return (q ?? '').trim().toLowerCase();
}

function toSingle(
  v: string | string[] | undefined,
): string | undefined {
  if (Array.isArray(v)) return v[0];
  return v;
}

/**
 * /find-products — Pinterest-style Product Directory.
 *
 * Visual language per PINTEREST build directive §1:
 *   • masonry — 2/3/4/5 columns breakpoint-driven, variable card height
 *   • image-dominant tiles
 *   • controlled promo cards woven in at fixed positions (§4), smaller
 *     than listing cards, with explicit badges — never disguised
 *   • server-rendered — no client JS required for filter/sort
 *
 * Preserves the existing detail route (/find-products/[productId]) so
 * every enquiry / cart / price-honesty journey already in place
 * continues to work.
 */
export default async function FindProductsPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const rawLocale = await getLocale();
  const locale: 'en' | 'id' = rawLocale === 'id' ? 'id' : 'en';
  const t = createTranslator(rawLocale);

  const sp = await searchParams;
  const q = toSingle(sp.q) ?? '';
  const category = toSingle(sp.category) ?? '';
  const sortParam = toSingle(sp.sort) ?? 'featured';
  const sort: SortKey = (SORT_OPTIONS.some((o) => o.value === sortParam)
    ? sortParam
    : 'featured') as SortKey;

  const breadcrumbs = breadcrumbJsonLd([
    { name: t('nav.home.label'), path: '/' },
    { name: t('footerNav.findProducts'), path: '/find-products' },
  ]);

  // Pull the publicly visible catalogue (publication gate enforced).
  const allPublic = getPublicProductsWithLifecycle();

  // Build the category dropdown from root worldwide categories so the
  // control reflects the live registry, not a hard-coded list.
  const categoryOptions: Array<{ value: string; label: string }> = [
    { value: '', label: 'All categories' },
    ...listRootCategories().map((node) => ({
      value: node.slug,
      label: categoryLabel(node.slug, locale),
    })),
  ];

  // ── Filter ───────────────────────────────────────────────────────
  const nq = normaliseQuery(q);
  let filtered = allPublic.filter(({ product }) => {
    if (category && product.category_slug !== category) return false;
    if (!nq) return true;
    const haystack = [
      product.name,
      product.short_description,
      product.long_description,
      product.supplier.city,
      product.supplier.region,
      ...product.tags,
    ]
      .join(' ')
      .toLowerCase();
    return haystack.includes(nq);
  });

  // ── Sort ─────────────────────────────────────────────────────────
  const collator = new Intl.Collator(locale === 'id' ? 'id-ID' : 'en-GB', {
    sensitivity: 'base',
  });
  switch (sort) {
    case 'name-asc':
      filtered = [...filtered].sort((a, b) =>
        collator.compare(a.product.name, b.product.name),
      );
      break;
    case 'name-desc':
      filtered = [...filtered].sort((a, b) =>
        collator.compare(b.product.name, a.product.name),
      );
      break;
    case 'newest':
      filtered = [...filtered].reverse();
      break;
    case 'featured':
    default:
      // keep catalogue order
      break;
  }

  // ── Interleave controlled promos ─────────────────────────────────
  // Promo positions are indices into the FINAL rendered sequence. We
  // walk the filtered list and splice promos at their declared slots.
  type Slot =
    | { kind: 'product'; product: ImMockProduct; comingSoon: boolean }
    | { kind: 'promo'; id: string; node: React.ReactNode };

  const promos = getActivePromosFor('products');
  const slots: Slot[] = [];
  let productIdx = 0;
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
    const entry = filtered[productIdx];
    if (!entry) break;
    slots.push({
      kind: 'product',
      product: entry.product,
      comingSoon: entry.lifecycle.status === 'COMING_SOON',
    });
    productIdx++;
  }

  // Any promos whose declared position fell beyond the real list just
  // append — honest: they still show, deterministically.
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
    <main className="relative flex min-h-dvh flex-col bg-brand-navy text-white">
      <JsonLd data={breadcrumbs} />
      <LandingHeader />

      {/* Intro + controls section: left-aligned on tablet + desktop
          (owner direction 2026-12-14). Mobile stays within the narrow
          max-w-container so the text column reads at a phone width;
          from `sm` up we open to the viewport with a modest gutter so
          the heading and search bar hug the left edge. */}
      <section className="w-full px-4 pt-24 sm:pt-28 sm:px-6 lg:px-8">
        <p className="text-[0.62rem] font-bold uppercase tracking-[0.2em] text-brand-gold/80">
          Directory
        </p>
        <h1 className="mt-1 text-xl font-bold text-brand-gold sm:text-2xl">
          Find Products
        </h1>
        <p className="mt-2 max-w-prose text-sm leading-relaxed text-white/75">
          Browse open product listings from Indonesian makers, suppliers and
          manufacturers. Every listing is researched and published by our
          team — no supplier-submitted content appears here without evidence
          review.
        </p>

        <div className="mt-5">
          <DirectoryControls
            action="/find-products"
            q={q}
            category={category}
            sort={sort}
            categoryOptions={categoryOptions}
            sortOptions={SORT_OPTIONS}
            placeholder="Search products, materials, cities…"
          />
        </div>
      </section>

      {/* Masonry section stretches full viewport width on tablet + desktop
          so cards fill the screen (owner direction 2026-12-14). The intro
          + controls section above keeps max-w-container so text + inputs
          stay at a readable column width. Mobile keeps a slim 8-px side
          padding so cards don't touch the edge; from `sm` up we open up
          the grid with a lighter 16/24-px rhythm. */}
      <section
        aria-label="Open product listings"
        className="mt-6 w-full px-2 sm:px-4 lg:px-6"
      >
        {slots.length === 0 ? (
          <div className="rounded-lg border border-white/10 bg-white/5 px-4 py-10 text-center text-sm text-white/70">
            No products match your filters yet. Try broadening the search.
          </div>
        ) : (
          <MasonryGrid>
            {slots.map((slot) =>
              slot.kind === 'product' ? (
                <MasonryItem key={`p-${slot.product.id}`}>
                  <ProductTile
                    product={slot.product}
                    locale={locale}
                    comingSoon={slot.comingSoon}
                  />
                </MasonryItem>
              ) : (
                <MasonryItem key={`promo-${slot.id}`}>{slot.node}</MasonryItem>
              ),
            )}
          </MasonryGrid>
        )}

        <p className="mt-6 text-[0.68rem] leading-relaxed text-white/50">
          Showing {filtered.length}{' '}
          {filtered.length === 1 ? 'listing' : 'listings'}. Promotional
          slots are controlled by IndoniseaMade and carry an explicit badge
          ({`Sponsored` /* reserved */} · IndoniseaMade service · Featured
          collection) — they are never disguised as organic results. Where
          a listing shows &ldquo;Price on request&rdquo; or &ldquo;Suggested
          reference price&rdquo;, the final figure is confirmed by the
          supplier at enquiry.
        </p>
      </section>

      <SellerDraftsSection locale={locale} />

      <LandingFooter />
    </main>
  );
}
