import { LandscapeListing } from '@/components/products/landscape-listing';
import { getPublicProductsWithLifecycle } from '@/lib/im-cart/hq-overrides';

/**
 * Landing-page product rotator.
 *
 * - Reads from the same gated accessor as /find-products
 *   (`getPublicProducts()` — publication_mode + lifecycle evidence
 *   gate; Phase 2A P1, 2026-12-14).
 * - Renders up to 6 real products. Never duplicates entries to fill
 *   empty positions; never fabricates data.
 * - Fixed-height 520px viewport with overflow-hidden.
 * - CSS-only vertical translate loop (im-feed-up, 60s linear infinite).
 *   Hover / focus pauses. prefers-reduced-motion: reduce disables.
 * - Each card renders via the shared `LandscapeListing` component — the
 *   same component /find-products uses — so the two surfaces can never
 *   drift in design.
 *
 * Honesty requirement (owner, 2026-12-12): this is a *rotating product
 * display* of static catalogue data, not a live-updating feed. No
 * "newly added", "just arrived" or "live" language is drawn anywhere.
 * When a genuinely live catalogue source lands, the catalogue read on
 * line below swaps for the live accessor; the component itself does
 * not change.
 */

const MAX_FEED_SLOTS = 6;

export function ProductRotator({ locale }: { locale: 'en' | 'id' }) {
  const items = getPublicProductsWithLifecycle().slice(0, MAX_FEED_SLOTS);

  if (items.length === 0) return null;

  // Duplicated list is aria-hidden so screen readers only announce each
  // product once. Same two-copy pattern as ProductMarquee.
  return (
    <section
      aria-label="E-commerce retail sellers"
      className="relative z-20 mx-auto mt-4 w-full max-w-container px-3 sm:px-4"
    >
      <h2 className="mb-0.5 text-xs font-semibold uppercase tracking-[0.18em] text-brand-gold">
        E-commerce retail sellers
      </h2>
      <p className="mb-2 text-[0.7rem] text-brand-cream/70">
        Source small quantities for Amazon, eBay and Etsy.
      </p>

      <div
        className="im-feed-viewport relative w-full overflow-hidden rounded-2xl bg-brand-card-dark/80 ring-1 ring-brand-card-border/60"
        style={{ height: 520 }}
      >
        {/* Soft fade on the top + bottom edges so items visually ease in
            and out instead of being chopped at the viewport boundary. */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 top-0 z-10 h-8 bg-gradient-to-b from-brand-card-dark to-transparent"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 bottom-0 z-10 h-8 bg-gradient-to-t from-brand-card-dark to-transparent"
        />

        <ul className="im-feed-track flex flex-col gap-1 px-4">
          {items.map(({ product, lifecycle }) => (
            <li key={`a-${product.id}`}>
              <LandscapeListing
                product={product}
                locale={locale}
                comingSoon={lifecycle.status === 'COMING_SOON'}
              />
            </li>
          ))}
          {items.map(({ product, lifecycle }) => (
            <li key={`b-${product.id}`} aria-hidden="true">
              <LandscapeListing
                product={product}
                locale={locale}
                comingSoon={lifecycle.status === 'COMING_SOON'}
              />
            </li>
          ))}
        </ul>
      </div>

      <div className="mt-3 flex justify-end pr-1">
        <a
          href="/search"
          className="text-xs font-semibold text-brand-gold hover:text-brand-gold-deep focus:outline-none focus:ring-2 focus:ring-brand-gold focus:ring-offset-2 focus:ring-offset-black"
        >
          Refined search →
        </a>
      </div>
    </section>
  );
}
