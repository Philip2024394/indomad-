'use client';

import Link from 'next/link';
import { useEffect, useRef, useState } from 'react';

export type DiscoverCarouselItem = {
  label: string;
  /** Legacy — no longer rendered. Kept so existing fallback entries
   *  type-check without churn. */
  tagline?: string;
  href: string;
  tint: string;
  /** Optional hero image. When supplied the card renders the real
   *  product/factory photograph; when absent the gradient placeholder
   *  (with a visible "Placeholder" tag) is shown instead. We never
   *  substitute a stock image for a missing supplier photo. */
  imageUrl?: string | null;
  /** Pre-formatted price string from the server — e.g. "£12.99",
   *  "Rp 189.000", "Price on request". The client component does not
   *  reformat; it simply renders this text so the honest-price doctrine
   *  is enforced once, server-side. */
  priceText?: string | null;
};

/**
 * Auto-scrolling "Discover what's made in Indonesia" row.
 *
 * Behaviour (owner direction 2026-12-14):
 *   - Cards drift slowly LEFTWARD on their own (≈25 px/sec).
 *   - User can grab-scroll / swipe / wheel / click arrows to override.
 *   - Any user interaction pauses the drift for ~2.5 s then resumes.
 *   - Clicking a card navigates to its `href` — the Link isn't eaten
 *     by the pointer handlers because we only pause, never preventDefault.
 *
 * Seamless loop: items are rendered three times. When scrollLeft exceeds
 * the width of one copy we jump back by that width — invisible to the user
 * because the content under scrollLeft looks identical.
 */
export function DiscoverCarousel({ items }: { items: ReadonlyArray<DiscoverCarouselItem> }) {
  const scrollerRef = useRef<HTMLDivElement | null>(null);
  const [pausedUntil, setPausedUntil] = useState(0);

  // Drift loop.
  useEffect(() => {
    const el = scrollerRef.current;
    if (!el) return;

    // Honour the user's OS-level reduced-motion preference.
    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    if (prefersReduced) return;

    const PX_PER_SEC = 25;
    let rafId = 0;
    let last = performance.now();

    const tick = (now: number) => {
      const dt = (now - last) / 1000;
      last = now;
      if (Date.now() >= pausedUntil) {
        // One "set" width = total scrollWidth / 3 (we render items three times).
        const setWidth = el.scrollWidth / 3;
        el.scrollLeft = el.scrollLeft + PX_PER_SEC * dt;
        if (el.scrollLeft >= setWidth * 2) {
          // Jump back one set to keep the seamless illusion.
          el.scrollLeft = el.scrollLeft - setWidth;
        }
      }
      rafId = requestAnimationFrame(tick);
    };
    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, [pausedUntil]);

  // Start in the "middle copy" so the user can also drift backward
  // without immediately hitting scrollLeft=0.
  useEffect(() => {
    const el = scrollerRef.current;
    if (!el) return;
    const setWidth = el.scrollWidth / 3;
    el.scrollLeft = setWidth;
  }, []);

  const pause = (ms = 2500) => setPausedUntil(Date.now() + ms);

  // Render three copies for the loop illusion.
  const triple: DiscoverCarouselItem[] = [...items, ...items, ...items];

  return (
    <div className="relative mt-4 sm:mt-6">
      <div
        ref={scrollerRef}
        onPointerEnter={() => pause(60_000)}  // hover pauses while cursor is over
        onPointerLeave={() => pause(0)}        // leaving resumes immediately
        onPointerDown={() => pause(5000)}      // tap/drag pauses briefly
        onWheel={() => pause(3000)}            // wheel-scroll pauses briefly
        onTouchStart={() => pause(5000)}
        className="flex gap-2.5 overflow-x-auto pb-2 scroll-smooth sm:gap-4 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
      >
        {triple.map((cat, i) => (
          <Link
            key={`${cat.label}-${i}`}
            href={cat.href}
            className="group relative flex min-w-[100px] max-w-[100px] shrink-0 flex-col overflow-hidden rounded-md bg-white text-brand-navy shadow-md transition hover:-translate-y-0.5 sm:min-w-[150px] sm:max-w-[150px] sm:rounded-lg"
          >
            {/* Image fills the full card width with object-cover so real
                supplier photography never letterboxes — owner direction
                2026-12-14 "images must fit full height and width size".
                Aspect is taller (portrait) so the photograph dominates
                the card. */}
            <div className={`relative aspect-[4/5] w-full bg-gradient-to-br ${cat.tint}`}>
              {cat.imageUrl ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={cat.imageUrl}
                  alt=""
                  loading="lazy"
                  decoding="async"
                  className="absolute inset-0 h-full w-full object-contain"
                />
              ) : (
                <div className="absolute inset-0 flex items-center justify-center">
                  <span className="text-[8px] font-semibold uppercase tracking-wide text-white/70 sm:text-[10px]">
                    Placeholder
                  </span>
                </div>
              )}
            </div>
            {/* Below the image: product name (max 2 lines) + price. No
                tagline, no bullet — owner direction 2026-12-14. The name
                is UPPERCASE Arial so all cards line up with the same
                typographic rhythm, and the two-line slot is a fixed
                height so short names and long names produce identically
                tall cards (owner direction 2026-12-14: "header product
                name same height and font … arial … all capitals"). */}
            <div className="p-1.5 sm:p-2">
              <div
                className="line-clamp-2 h-[26px] overflow-hidden text-[10px] font-semibold uppercase leading-tight tracking-tight sm:h-[32px] sm:text-[12px]"
                style={{ fontFamily: 'Arial, Helvetica, sans-serif' }}
              >
                {cat.label}
              </div>
              {cat.priceText ? (
                <div
                  className="mt-0.5 text-[10px] font-bold text-brand-navy sm:text-[12px]"
                  style={{ fontFamily: 'Arial, Helvetica, sans-serif' }}
                >
                  {cat.priceText}
                </div>
              ) : null}
            </div>
          </Link>
        ))}
      </div>

      {/* Pagination dots (presentational — match reference). */}
      <div className="mt-3 flex justify-center gap-1.5">
        {[0, 1, 2, 3, 4].map((i) => (
          <span
            key={i}
            className={`h-1.5 w-1.5 rounded-full ${i === 0 ? 'bg-brand-gold' : 'bg-white/30'}`}
          />
        ))}
      </div>
    </div>
  );
}
