import type { ReactNode } from 'react';

/**
 * Pinterest-style masonry grid. CSS `columns` is responsive-by-media
 * query and lets each item flow into the shortest column — no JS layout
 * work, zero cumulative layout shift when images lazy-load (each item
 * reserves its own box via aspect-ratio on the inner image).
 *
 * Breakpoints (owner direction, PINTEREST build directive §1):
 *   <640 px     — 2 columns
 *   640–1023 px — 3 columns
 *   1024–1279 px — 4 columns
 *   ≥1280 px    — 5 columns
 */
export function MasonryGrid({ children }: { children: ReactNode }) {
  return (
    <div className="columns-2 gap-2 sm:columns-3 sm:gap-3 lg:columns-4 xl:columns-5">
      {children}
    </div>
  );
}

/** Masonry item wrapper — the `break-inside: avoid` keeps a card from
 *  being split across a column boundary. mb matches the gap. */
export function MasonryItem({ children }: { children: ReactNode }) {
  return <div className="mb-2 break-inside-avoid sm:mb-3">{children}</div>;
}
