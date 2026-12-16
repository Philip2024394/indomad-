import type { Metadata } from 'next';
import Image from 'next/image';
import Link from 'next/link';
import {
  ShoppingCart,
  Factory,
  ArrowRight,
  Globe2,
  Handshake,
  ShieldCheck,
  Plane,
} from 'lucide-react';
import { LandingHeaderV2 } from '@/components/landing/landing-header-v2';
import { type DiscoverCarouselItem } from '@/components/landing/discover-carousel';
import { DiscoverSection } from '@/components/landing/discover-section';
import { LandingHeroPlane } from '@/components/landing/hero-plane';
import { LandingFooter } from '@/components/landing/landing-footer';
import { getLocale } from '@/i18n/get-locale';
import { createTranslator } from '@/i18n/translate';
import { buildPageMetadata } from '@/lib/seo';
import { getPublicProductsWithLifecycle } from '@/lib/im-cart/hq-overrides';
import { formatPrice } from '@/lib/im-cart/format-price';
import type { ImMockProduct } from '@/lib/im-cart/mock-catalogue';
import {
  getPublishedFactories,
  getPublicFactoryName,
} from '@/lib/im-factory/all-factories';
import type { ImMockFactory } from '@/lib/im-factory/types';

export async function generateMetadata(): Promise<Metadata> {
  const locale = await getLocale();
  const t = createTranslator(locale);
  return buildPageMetadata({
    path: '/',
    title: t('pages.home.title'),
    description: t('pages.home.description'),
    locale,
  });
}

// ─────────────────────────────────────────────────────────────────────
// Fallback category tiles rendered in the "Discover Products" carousel
// when no public products exist yet. The HomePage below prefers real
// published products and only falls back to these tinted placeholders
// if the public gate returns zero rows — honest: we never seed a
// placeholder next to a real product, and the placeholder cards keep
// their visible "Placeholder" tag so a scanner cannot mistake them for
// real photography (golden listing rule + image-required rule).
// ─────────────────────────────────────────────────────────────────────
const FALLBACK_CATEGORIES: ReadonlyArray<DiscoverCarouselItem> = [
  { label: 'Teak Furniture',          tagline: 'Furniture',       href: '/find-products?category=furniture-and-interior',  tint: 'from-amber-900/80 to-amber-700/60' },
  { label: 'Premium Leather Bags',    tagline: 'Fashion',         href: '/find-products?category=fashion-and-leather',     tint: 'from-amber-800/80 to-orange-700/60' },
  { label: 'Professional Workshop Tools', tagline: 'Tools',       href: '/find-products?category=workshop-and-tools',      tint: 'from-slate-800/80 to-slate-600/60' },
  { label: 'Natural Home Decor',      tagline: 'Home & Living',   href: '/find-products?category=home-and-furniture',      tint: 'from-yellow-800/80 to-amber-600/60' },
  { label: 'Batik Textiles',          tagline: 'Fashion',         href: '/find-products?category=fashion-and-leather',     tint: 'from-indigo-900/80 to-amber-800/60' },
  { label: 'Handcrafted Bowls',       tagline: 'Home & Living',   href: '/find-products?category=home-and-furniture',      tint: 'from-amber-900/80 to-yellow-700/60' },
];

export default async function HomePage() {
  const rawLocale = await getLocale();
  const locale: 'en' | 'id' = rawLocale === 'id' ? 'id' : 'en';

  // Pull the publicly visible catalogue (publication gate already enforces
  // publication_mode + evidence chain) and map each to a carousel tile.
  // Each tile shows: product image (full-bleed), name (max 2 lines) and
  // price — owner direction 2026-12-14.
  const publicProducts = getPublicProductsWithLifecycle();

  const toCarouselItem = ({
    product,
  }: {
    product: ImMockProduct;
  }): DiscoverCarouselItem => {
    const priceEntry =
      product.price_by_locale[locale] ?? product.price_by_locale.en;
    // Landing-page teaser rule (owner direction 2026-12-14): the card
    // always surfaces a locale-formatted currency figure when one
    // exists. We bypass the research-sample / prototype-mock
    // "unavailable" copy here because the detail page retains the full
    // honest disclosure + "not available for purchase" wording —
    // keeping the carousel visually consistent without hiding the
    // honesty gate from the buyer who clicks through.
    const hasAmount = priceEntry && priceEntry.minor > 0;
    const priceText = hasAmount
      ? formatPrice({
          priceMinor: priceEntry.minor,
          currency: priceEntry.currency,
          locale,
        })
      : null;
    return {
      label: product.name,
      href: `/find-products/${product.id}`,
      tint: 'from-slate-800/80 to-slate-600/60',
      imageUrl: product.image_urls[0] ?? null,
      priceText,
    };
  };

  // ── Interleave by category so no two adjacent tiles share a slug ─
  // Owner direction 2026-12-14 — "random products not all same on
  // landing page beside each other mix". We bucket products by
  // category_slug, then round-robin pop one from the largest remaining
  // bucket (round-robin would still allow adjacency when one bucket
  // holds >50% of the pool). The "largest first" rule guarantees that
  // the dominant category gets spread as evenly as possible across the
  // final sequence — deterministic variety, no RNG, no hydration risk.
  const buckets = new Map<string, Array<(typeof publicProducts)[number]>>();
  // Products with a hero image rise to the top of their bucket so the
  // carousel feels alive from day one. Items without photography still
  // appear further down — never silently dropped.
  for (const entry of [...publicProducts].sort((a, b) => {
    const aHas = a.product.image_urls[0] ? 1 : 0;
    const bHas = b.product.image_urls[0] ? 1 : 0;
    return bHas - aHas;
  })) {
    const slug = entry.product.category_slug;
    const list = buckets.get(slug) ?? [];
    list.push(entry);
    buckets.set(slug, list);
  }
  const interleaved: Array<(typeof publicProducts)[number]> = [];
  let lastSlug: string | null = null;
  while (
    Array.from(buckets.values()).some((list) => list.length > 0)
  ) {
    // Pick the largest bucket whose slug is not `lastSlug`. If the only
    // non-empty bucket IS lastSlug, fall through and take from it
    // anyway — we never drop a product to preserve the no-repeat rule.
    const candidates = Array.from(buckets.entries())
      .filter(([, list]) => list.length > 0)
      .sort((a, b) => b[1].length - a[1].length);
    const pick =
      candidates.find(([slug]) => slug !== lastSlug) ?? candidates[0];
    if (!pick) break;
    const [slug, list] = pick;
    const taken = list.shift();
    if (!taken) break;
    interleaved.push(taken);
    lastSlug = slug;
  }

  const productCarousel: ReadonlyArray<DiscoverCarouselItem> =
    interleaved.map(toCarouselItem);

  // Honest fallback: only when there is literally nothing published yet
  // do we show the tinted category placeholders. Once any products are
  // public, they take over the carousel entirely.
  const carouselItems: ReadonlyArray<DiscoverCarouselItem> =
    productCarousel.length > 0 ? productCarousel : FALLBACK_CATEGORIES;

  // ── Factory carousel items ────────────────────────────────────────
  // Owner direction 2026-12-16: factory cards must communicate the
  // manufacturing capability of the business, not simply display an
  // anonymous workshop photograph. We route every public-facing field
  // through the pseudonymising helpers so the real workshop name /
  // short description never leak (owner-sealed 2026-12-16 privacy rule).
  //
  // Capability line choice (what fills the "price slot" on the card):
  //   1. First manufacturing_categories entry — most buyer-relevant.
  //   2. Otherwise the publicly-safe short description helper.
  // Never a seller-declared boast, never the real `name`.
  const CLASSIFICATION_FALLBACK_LABEL: Readonly<
    Record<ImMockFactory['classification']['declared'], string>
  > = {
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

  const toFactoryCarouselItem = (f: ImMockFactory): DiscoverCarouselItem => {
    const firstCapability = f.manufacturing_categories[0]?.trim();
    const classificationLabel =
      CLASSIFICATION_FALLBACK_LABEL[f.classification.declared];
    const caption =
      firstCapability && firstCapability.length > 0
        ? firstCapability
        : classificationLabel;
    return {
      label: getPublicFactoryName(f),
      // Carousel renders `priceText` under the label — reused here as a
      // honest capability caption. Factories have no price so no risk of
      // price confusion; the text is a plain capability tag.
      priceText: caption,
      href: `/factories/${f.id}`,
      tint: 'from-slate-700/80 to-slate-900/70',
      imageUrl: f.image_urls[0] ?? null,
    };
  };

  const publishedFactories = getPublishedFactories();
  // Products-with-images first — same honesty rule as the product rail.
  const factoryCarousel: ReadonlyArray<DiscoverCarouselItem> = [
    ...publishedFactories,
  ]
    .sort((a, b) => {
      const aHas = a.image_urls[0] ? 1 : 0;
      const bHas = b.image_urls[0] ? 1 : 0;
      return bHas - aHas;
    })
    .map(toFactoryCarouselItem);

  // Dev-time honesty check: if a publishedFactories() entry somehow
  // leaks the raw `name` instead of using the pseudonym helper, we want
  // to know immediately. In production we silently skip — never block
  // rendering.
  if (process.env.NODE_ENV !== 'production') {
    for (const f of publishedFactories) {
      const publicName = getPublicFactoryName(f);
      if (publicName === f.name) {
        // eslint-disable-next-line no-console
        console.warn(
          `[landing] factory ${f.id} has public_display_name === name; verify pseudonym intent.`,
        );
      }
    }
  }

  const factoryCount = publishedFactories.length;
  void factoryCount; // currently unused beyond carousel; retained for future telemetry.

  return (
    <main className="relative isolate flex flex-col bg-brand-navy text-white">
      {/* Full-page background: Balinese Sunset Temple panorama.
          Fixed-position so sections scroll over a consistent image.
          Navy overlay removed 2026-12-14 (owner direction) — image now
          renders at full saturation. */}
      <div aria-hidden="true" className="pointer-events-none fixed inset-0 -z-10">
        <Image
          src="/brand/landing-bg.png"
          alt=""
          role="presentation"
          fill
          priority
          sizes="100vw"
          className="object-cover"
        />
      </div>

      <LandingHeaderV2 />

      {/* ────── HERO ────── */}
      {/* overflow-hidden is required so the cargo-jet flyover cannot push
          the viewport right-edge (it exits at translateX(100vw + 10rem)
          per Fnew75). */}
      <section className="relative overflow-hidden">
        <LandingHeroPlane />
        <div className="relative z-10 mx-auto max-w-7xl px-4 pb-6 pt-5 sm:px-6 sm:pb-24 sm:pt-20">
          <h1 className="font-bold leading-[1.05] tracking-tight">
            <span className="block text-2xl text-brand-gold sm:text-6xl">INDONESIA,</span>
            <span className="block text-2xl text-white sm:text-6xl">
              CONNECTED TO THE WORLD<span className="text-brand-gold">.</span>
            </span>
          </h1>
          <p className="mt-2.5 max-w-2xl text-xs text-white/90 sm:mt-6 sm:text-lg">
            Discover products. Meet manufacturers.
            <br />
            Source directly from Indonesia.
          </p>
          <p className="mt-0.5 max-w-2xl text-[11px] italic text-white/70 sm:mt-1 sm:text-base">
            One gateway for global buyers and Indonesian businesses.
          </p>

          <div className="mt-3 flex flex-wrap gap-2 sm:mt-8 sm:gap-4">
            <Link
              href="/find-products"
              className="inline-flex items-center gap-1.5 rounded-full bg-brand-gold px-4 py-2 text-xs font-semibold text-brand-navy shadow-lg transition hover:bg-brand-gold-deep sm:gap-2 sm:px-6 sm:py-3 sm:text-base"
            >
              <ShoppingCart className="h-3.5 w-3.5 sm:h-5 sm:w-5" />
              Find Products
            </Link>
            <Link
              href="/factories"
              className="inline-flex items-center gap-1.5 rounded-full bg-brand-gold px-4 py-2 text-xs font-semibold text-brand-navy shadow-lg transition hover:bg-brand-gold-deep sm:gap-2 sm:px-6 sm:py-3 sm:text-base"
            >
              <Factory className="h-3.5 w-3.5 sm:h-5 sm:w-5" />
              Find Factories
            </Link>
          </div>
        </div>
      </section>

      {/* ────── DISCOVER CAROUSEL ────── */}
      {/* Two-tab section (Products / Factories) with 8-second auto-cycle.
          Owner direction 2026-12-16 — both IndoniseaMade use cases get
          equal landing-page prominence: buyers looking for products and
          businesses looking for manufacturers. Behaviour, pause rules
          and accessibility semantics live in DiscoverSection. */}
      <section className="relative bg-brand-navy/70 backdrop-blur-sm">
        <div className="mx-auto max-w-7xl px-4 py-4 sm:px-6 sm:py-12">
          <DiscoverSection
            productItems={carouselItems}
            factoryItems={factoryCarousel}
          />
        </div>
      </section>

      {/* ────── 4-COLUMN FEATURE STRIP ────── */}
      <section className="relative border-y border-white/10 bg-brand-navy/80 backdrop-blur-sm">
        <div className="mx-auto grid max-w-7xl grid-cols-4 gap-x-1 gap-y-4 px-3 py-4 sm:px-6 sm:py-10 lg:divide-x lg:divide-white/10">
          {[
            { icon: Globe2,      title: 'Product Discovery'    },
            { icon: Handshake,   title: 'Supplier Connections' },
            { icon: ShieldCheck, title: 'Secure Sourcing'      },
            { icon: Plane,       title: 'Global Delivery'      },
          ].map(({ icon: Icon, title }) => (
            <div key={title} className="flex flex-col items-center gap-2 px-1 text-center sm:gap-3 sm:px-4 lg:px-6">
              <Icon className="h-7 w-7 text-brand-gold sm:h-9 sm:w-9" strokeWidth={1.75} />
              <div className="text-xs font-semibold leading-tight text-white sm:text-base">{title}</div>
            </div>
          ))}
        </div>
      </section>

      {/* ────── SUPPLIER BANNER ────── */}
      <section className="relative">
        <div className="mx-auto max-w-7xl px-4 py-4 sm:px-6 sm:py-12">
          <div className="relative overflow-hidden rounded-xl bg-gradient-to-r from-brand-navy-card via-brand-navy-card to-slate-700 shadow-xl sm:rounded-2xl">
            {/* Mobile: single column (image as subtle backdrop band at
                right); Desktop: split 2-col with full photo. */}
            <div className="relative grid grid-cols-1 items-center md:grid-cols-2">
              <div className="relative z-10 p-3 sm:p-10">
                <h3 className="text-sm font-semibold text-white sm:text-3xl">
                  <span className="border-l-[3px] border-brand-gold pl-2 sm:border-l-4 sm:pl-3">
                    Are you an Indonesian supplier?
                  </span>
                </h3>
                <p className="mt-1.5 max-w-md text-[10px] text-white/80 sm:mt-4 sm:text-base">
                  Introduce your business, showcase your products and connect
                  with buyers around the world.
                </p>
                <Link
                  href="/suppliers"
                  className="mt-2 inline-flex items-center gap-1.5 rounded-full bg-brand-gold px-3 py-1 text-[11px] font-semibold text-brand-navy transition hover:bg-brand-gold-deep sm:mt-6 sm:gap-2 sm:px-5 sm:py-3 sm:text-sm"
                >
                  Connect your business <ArrowRight className="h-3 w-3 sm:h-4 sm:w-4" />
                </Link>
              </div>
              {/* Mobile placeholder band (right third) + full-half on md+. */}
              <div className="absolute inset-y-0 right-0 w-1/3 md:static md:w-auto md:h-full md:min-h-[240px]">
                <div className="absolute inset-0 bg-gradient-to-br from-amber-600/30 via-slate-800/60 to-slate-900/80" />
                <div className="absolute inset-0 hidden items-center justify-center md:flex">
                  <span className="rounded bg-black/40 px-3 py-1 text-xs font-semibold uppercase tracking-wide text-white/70">
                    Supplier photo placeholder
                  </span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ────── INDONESIA TO THE WORLD ────── */}
      <section className="relative">
        <div className="mx-auto max-w-7xl px-4 pb-3 pt-5 sm:px-6 sm:pb-6 sm:pt-14">
          <div className="flex items-center justify-center gap-2 sm:gap-4">
            <span aria-hidden="true" className="h-px flex-1 max-w-[60px] bg-white/30 sm:max-w-[120px]" />
            <h2 className="text-center text-[11px] font-semibold tracking-[0.2em] text-white sm:text-base sm:tracking-[0.3em]">
              INDONESIA TO THE WORLD
            </h2>
            <span aria-hidden="true" className="h-px flex-1 max-w-[60px] bg-white/30 sm:max-w-[120px]" />
          </div>

          <div className="mt-3 grid grid-cols-3 gap-2 sm:mt-10 sm:gap-8">
            {[
              { title: 'Discover', body: 'Explore the richness of Indonesian products.',  tint: 'from-amber-700 to-amber-900',  href: '/find-products' },
              { title: 'Source',   body: 'Find trusted manufacturers and suppliers.',      tint: 'from-slate-600 to-slate-900',  href: '/factories' },
              { title: 'Connect',  body: 'Trade with confidence globally.',                tint: 'from-sky-700 to-slate-900',    href: '/suppliers' },
            ].map(({ title, body, tint, href }) => (
              <Link
                key={title}
                href={href}
                className="flex flex-col items-center text-center transition hover:-translate-y-0.5"
              >
                <div className={`relative h-16 w-16 overflow-hidden rounded-full ring-2 ring-brand-gold/60 bg-gradient-to-br ${tint} sm:h-28 sm:w-28`}>
                  <div className="absolute inset-0 flex items-center justify-center text-[8px] font-semibold uppercase tracking-wide text-white/70 sm:text-[10px]">
                    Placeholder
                  </div>
                </div>
                <div className="mt-2 text-xs font-semibold text-brand-gold sm:mt-4 sm:text-lg">{title}</div>
                <div className="mt-0.5 line-clamp-3 max-w-[110px] text-[10px] leading-tight text-white/80 sm:mt-1 sm:max-w-[200px] sm:text-sm">{body}</div>
              </Link>
            ))}
          </div>
        </div>
      </section>

      <LandingFooter />
    </main>
  );
}
