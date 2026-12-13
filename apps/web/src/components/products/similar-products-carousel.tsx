'use client';

/**
 * `<SimilarProductsCarousel>` — horizontal scroller of related products
 * placed at the end of each product detail page.
 *
 * Doctrine (owner-sealed 2026-12-13, amended 2026-12-13 B):
 *   - Mechanics: left-to-right horizontal scroll. SLOW auto-scroll with
 *     pause on hover + brief pause on manual arrow click + pause on
 *     touch interaction. Manual arrows on desktop, swipe on mobile.
 *     (2026-12-13 B amendment: auto-scroll re-enabled at slow speed;
 *     prior "NO automatic movement" clause superseded by owner direction.)
 *   - Cards show image + name + price-if-verified + stock-if-verified +
 *     category + "stock sold" slot. The stock-sold slot shows
 *     `New Listing` shimmer badge when no verified sales exist (today:
 *     every mock), and will render `X sold` once verified sales tracking
 *     ships. This preserves the sales-fabrication rejection: we never
 *     invent a number; we show a verified platform fact ("this listing
 *     is new") until a verified figure replaces it.
 *   - "Price when verified" placeholder renders when `price_basis` is
 *     anything other than `supplier_confirmed`. All current mock
 *     products are `prototype_mock` or `indicative_reference` so the
 *     placeholder shows on every card — this is correct per the
 *     sealed governance table.
 *   - Click target is a real `<a>` (`next/link`) so Google can follow
 *     the internal link graph.
 */

import * as React from 'react';
import Link from 'next/link';
import { ChevronLeft, ChevronRight, Package2 } from 'lucide-react';
import type { ImMockProduct } from '@/lib/im-cart/mock-catalogue';
import { categoryLabel } from '@/lib/im-cart/mock-catalogue';
import { formatPrice } from '@/lib/im-cart/format-price';

// Palette tokens mirror _product-page-client.tsx.
const BRASS = '#F4C842';
const BRASS_DEEP = '#D9A823';
const BRASS_HAIRLINE = 'rgba(244,200,66,0.55)';
const BRASS_RULE = 'rgba(244,200,66,0.32)';
const CHARCOAL = '#141821';
const CHARCOAL_GLASS = 'rgba(20,24,33,0.72)';
const CREAM = '#FAF6EC';
const CREAM_SOFT = 'rgba(250,246,236,0.72)';
const STOCK_GREEN = '#2FBF71';
const ALERT_RED = '#E85C56';

type Locale = 'en' | 'id';

/** Render the card price per the sealed governance table. Verified
 *  provenance → formatted price; anything else → "Price when verified"
 *  placeholder. */
function renderCardPrice(p: ImMockProduct, locale: Locale): React.ReactNode {
  const verified = p.price_basis === 'supplier_confirmed';
  if (verified) {
    const slot = p.price_by_locale[locale] ?? p.price_by_locale.en;
    return (
      <span style={{ color: CREAM, fontWeight: 600 }}>
        {formatPrice({
          priceMinor: slot.minor,
          currency: slot.currency,
          locale,
        })}
      </span>
    );
  }
  return (
    <span style={{ color: CREAM_SOFT, fontStyle: 'italic', fontWeight: 500 }}>
      Price when verified
    </span>
  );
}

/** Render the card stock pill. Omitted when basis is
 *  `awaiting_supplier_confirmation` (unverified figure must not be
 *  fabricated). Rendered otherwise using the product's `stock_status`. */
function renderCardStock(p: ImMockProduct): React.ReactNode {
  if (p.stock.basis === 'awaiting_supplier_confirmation') return null;
  const label =
    p.stock_status === 'in_stock'
      ? 'In stock'
      : p.stock_status === 'sold_out'
        ? 'Sold out'
        : 'Made to order';
  const colour =
    p.stock_status === 'in_stock'
      ? STOCK_GREEN
      : p.stock_status === 'sold_out'
        ? ALERT_RED
        : BRASS;
  return (
    <span
      style={{
        display: 'inline-flex',
        alignItems: 'center',
        gap: 6,
        fontSize: 11,
        fontWeight: 600,
        letterSpacing: 0.3,
        color: colour,
        textTransform: 'uppercase',
      }}
    >
      <span
        aria-hidden="true"
        style={{
          width: 7,
          height: 7,
          borderRadius: '50%',
          background: colour,
          display: 'inline-block',
        }}
      />
      {label}
    </span>
  );
}

/** Render the "sold count" slot per amended doctrine. Today every mock
 *  product renders the `New Listing` shimmer badge (no verified sales
 *  figure available). When verified sales tracking ships and
 *  `verified_sold_count > 0`, replace the badge with `N sold`. Never
 *  fabricate numbers — "New Listing" is a verified platform fact. */
function renderCardSoldSlot(_p: ImMockProduct): React.ReactNode {
  // TODO: once `verified_sold_count` exists on `ImMockProduct` and is
  // supplier-confirmed > 0, render it here as `{n} sold`. Until then,
  // every card is a new listing → shimmer badge.
  return (
    <span className="im-new-listing-badge" aria-label="New listing">
      <span className="im-new-listing-badge__text">New Listing</span>
    </span>
  );
}

export function SimilarProductsCarousel({
  products,
  locale,
}: {
  products: ReadonlyArray<ImMockProduct>;
  locale: Locale;
}) {
  const scrollerRef = React.useRef<HTMLDivElement | null>(null);
  // `pausedRef` combines: hover, touch, recent-manual-arrow. Kept in a
  // ref (not state) so toggling it doesn't tear down the rAF loop.
  const pausedRef = React.useRef(false);
  const manualPauseTimeoutRef = React.useRef<number | null>(null);

  const scrollBy = React.useCallback((direction: 1 | -1) => {
    const el = scrollerRef.current;
    if (!el) return;
    // Scroll by roughly one card width + gap so the next card snaps
    // into view. Matches the card min-width below.
    const CARD_STEP = 220 + 16;
    el.scrollBy({ left: direction * CARD_STEP * 2, behavior: 'smooth' });
    // Pause auto-scroll briefly so the user's manual nav isn't fought.
    pausedRef.current = true;
    if (manualPauseTimeoutRef.current !== null) {
      window.clearTimeout(manualPauseTimeoutRef.current);
    }
    manualPauseTimeoutRef.current = window.setTimeout(() => {
      pausedRef.current = false;
      manualPauseTimeoutRef.current = null;
    }, 2500);
  }, []);

  React.useEffect(() => {
    const el = scrollerRef.current;
    if (!el) return;

    const onEnter = () => {
      pausedRef.current = true;
    };
    const onLeave = () => {
      // Only resume if there's no pending manual-click pause.
      if (manualPauseTimeoutRef.current === null) pausedRef.current = false;
    };
    const onTouchStart = () => {
      pausedRef.current = true;
    };
    const onTouchEnd = () => {
      // Resume after a short grace so flick-scrolls finish naturally.
      window.setTimeout(() => {
        if (manualPauseTimeoutRef.current === null) pausedRef.current = false;
      }, 1200);
    };
    el.addEventListener('mouseenter', onEnter);
    el.addEventListener('mouseleave', onLeave);
    el.addEventListener('touchstart', onTouchStart, { passive: true });
    el.addEventListener('touchend', onTouchEnd, { passive: true });

    let raf = 0;
    // ~0.35 px / frame ≈ 21 px/sec @ 60fps. Slow enough to read each
    // card's name + price + badge without feeling like a slot machine.
    const SPEED = 0.35;
    const tick = () => {
      if (!pausedRef.current && el.scrollWidth > el.clientWidth) {
        if (el.scrollLeft + el.clientWidth >= el.scrollWidth - 1) {
          el.scrollLeft = 0;
        } else {
          el.scrollLeft += SPEED;
        }
      }
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);

    return () => {
      cancelAnimationFrame(raf);
      el.removeEventListener('mouseenter', onEnter);
      el.removeEventListener('mouseleave', onLeave);
      el.removeEventListener('touchstart', onTouchStart);
      el.removeEventListener('touchend', onTouchEnd);
      if (manualPauseTimeoutRef.current !== null) {
        window.clearTimeout(manualPauseTimeoutRef.current);
      }
    };
  }, []);

  if (products.length === 0) return null;

  return (
    <section
      aria-labelledby="similar-products-heading"
      style={{
        maxWidth: 1200,
        margin: '0 auto',
        padding: '24px 20px 60px',
        color: CREAM,
      }}
    >
      <div
        style={{
          background: CHARCOAL_GLASS,
          border: `1px solid ${BRASS_HAIRLINE}`,
          borderRadius: 16,
          padding: '24px 20px 20px',
          boxShadow: '0 20px 60px rgba(0,0,0,0.28)',
          backdropFilter: 'blur(14px)',
          WebkitBackdropFilter: 'blur(14px)',
        }}
      >
        <header
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: 10,
            paddingBottom: 14,
            marginBottom: 14,
            borderBottom: `1px solid ${BRASS_RULE}`,
            minWidth: 0,
          }}
        >
          <span
            aria-hidden="true"
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              justifyContent: 'center',
              width: 28,
              height: 28,
              flexShrink: 0,
              borderRadius: '50%',
              border: `1px solid ${BRASS_HAIRLINE}`,
              color: BRASS,
            }}
          >
            <Package2 size={16} strokeWidth={2} />
          </span>
          <h2
            id="similar-products-heading"
            style={{
              margin: 0,
              fontFamily: 'Arial, Helvetica, system-ui, sans-serif',
              fontSize: 20,
              fontWeight: 700,
              letterSpacing: 0.2,
              color: CREAM,
              whiteSpace: 'nowrap',
              overflow: 'hidden',
              textOverflow: 'ellipsis',
            }}
          >
            Similar products
          </h2>
        </header>

        <div
          ref={scrollerRef}
          className="im-no-scrollbar"
          style={{
            display: 'flex',
            gap: 16,
            overflowX: 'auto',
            // scroll-snap intentionally removed: fights the per-frame
            // auto-scroll loop. Manual arrows use scrollBy({smooth}).
            paddingBottom: 4,
          }}
        >
          {products.map((p) => {
            const hero = p.image_urls[0] ?? '';
            const slot = p.price_by_locale[locale] ?? p.price_by_locale.en;
            return (
              <Link
                key={p.id}
                href={`/find-products/${p.id}`}
                style={{
                  flex: '0 0 auto',
                  width: 220,
                  minWidth: 220,
                  textDecoration: 'none',
                  color: CREAM,
                  display: 'flex',
                  flexDirection: 'column',
                }}
              >
                <div
                  style={{
                    position: 'relative',
                    width: '100%',
                    aspectRatio: '1 / 1',
                    background: CHARCOAL,
                    border: `1px solid ${BRASS_HAIRLINE}`,
                    borderRadius: 12,
                    overflow: 'hidden',
                    marginBottom: 10,
                  }}
                >
                  {/* Hero image. Catalogue hero may be a remote path or
                      an inline SVG data URI — `next/image` can't handle
                      data URIs directly, so we use a plain <img> which
                      works for both cases. */}
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={hero}
                    alt={p.name}
                    loading="lazy"
                    style={{
                      width: '100%',
                      height: '100%',
                      objectFit: 'cover',
                      display: 'block',
                    }}
                  />
                  {/* Category pill, bottom-left. Tiny reminder of
                      bucket membership — helps buyers understand why
                      this card is here. */}
                  <span
                    style={{
                      position: 'absolute',
                      left: 8,
                      bottom: 8,
                      fontSize: 10,
                      fontWeight: 600,
                      letterSpacing: 0.4,
                      textTransform: 'uppercase',
                      padding: '4px 8px',
                      borderRadius: 999,
                      background: 'rgba(20,24,33,0.72)',
                      border: `1px solid ${BRASS_HAIRLINE}`,
                      color: BRASS,
                    }}
                  >
                    {categoryLabel(p.category_slug)}
                  </span>
                </div>
                <div
                  style={{
                    fontSize: 14,
                    fontWeight: 500,
                    lineHeight: 1.35,
                    color: CREAM,
                    display: '-webkit-box',
                    WebkitLineClamp: 2,
                    WebkitBoxOrient: 'vertical',
                    overflow: 'hidden',
                    marginBottom: 6,
                    minHeight: 38,
                  }}
                >
                  {p.name}
                </div>
                <div style={{ fontSize: 13, marginBottom: 6 }}>
                  {renderCardPrice(p, locale)}
                </div>
                <div
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    gap: 8,
                    flexWrap: 'wrap',
                    rowGap: 6,
                  }}
                >
                  {renderCardStock(p)}
                  {renderCardSoldSlot(p)}
                </div>
                {/* Keep slot in DOM for SSR structured-data parsers.
                    Hidden visually; carries the raw currency slot for
                    a future verified listing that renders a price. */}
                <span
                  aria-hidden="true"
                  style={{ display: 'none' }}
                  data-price-minor={slot.minor}
                  data-price-currency={slot.currency}
                />
              </Link>
            );
          })}
        </div>

        {/* Footer — centered nav arrows (owner direction 2026-12-13 D).
            Separated from the heading so the title gets its own row. */}
        <div
          style={{
            display: 'flex',
            justifyContent: 'center',
            alignItems: 'center',
            gap: 12,
            marginTop: 16,
            paddingTop: 14,
            borderTop: `1px solid ${BRASS_RULE}`,
          }}
        >
          <button
            type="button"
            onClick={() => scrollBy(-1)}
            aria-label="Scroll similar products left"
            style={arrowBtnStyle}
          >
            <ChevronLeft size={16} strokeWidth={2.4} />
          </button>
          <button
            type="button"
            onClick={() => scrollBy(1)}
            aria-label="Scroll similar products right"
            style={arrowBtnStyle}
          >
            <ChevronRight size={16} strokeWidth={2.4} />
          </button>
        </div>
      </div>

      {/* Local styles for the "New Listing" shimmer badge. Scoped by the
          `im-new-listing-badge` class name. Pattern mirrors the inline
          `<style>` block in `product-faq.tsx`. */}
      <style>{`
        .im-new-listing-badge {
          position: relative;
          display: inline-flex;
          align-items: center;
          padding: 4px 10px;
          border-radius: 999px;
          border: 1px solid ${BRASS_HAIRLINE};
          background: rgba(244,200,66,0.08);
          color: ${BRASS};
          font-size: 10px;
          font-weight: 700;
          letter-spacing: 0.4px;
          text-transform: uppercase;
          overflow: hidden;
          white-space: nowrap;
          line-height: 1;
        }
        .im-new-listing-badge__text {
          position: relative;
          z-index: 1;
        }
        .im-new-listing-badge::before {
          content: '';
          position: absolute;
          top: 0;
          left: -80%;
          width: 60%;
          height: 100%;
          background: linear-gradient(
            90deg,
            transparent 0%,
            rgba(255,255,255,0.0) 20%,
            rgba(255,255,255,0.55) 50%,
            rgba(255,255,255,0.0) 80%,
            transparent 100%
          );
          animation: im-new-sweep 2.4s linear infinite;
          z-index: 0;
        }
        @keyframes im-new-sweep {
          0%   { left: -80%; }
          100% { left: 180%; }
        }
        @media (prefers-reduced-motion: reduce) {
          .im-new-listing-badge::before { animation: none; display: none; }
        }
      `}</style>
    </section>
  );
}

// Yellow nav buttons (owner direction 2026-12-13 B). BRASS fill with
// CHARCOAL glyph so the `>` reads clearly on a bright button.
const arrowBtnStyle: React.CSSProperties = {
  display: 'inline-flex',
  alignItems: 'center',
  justifyContent: 'center',
  width: 32,
  height: 32,
  borderRadius: '50%',
  background: BRASS,
  border: `1px solid ${BRASS_DEEP}`,
  color: CHARCOAL,
  cursor: 'pointer',
  transition: 'background 160ms ease, transform 160ms ease',
  boxShadow: '0 2px 6px rgba(0,0,0,0.25)',
};
