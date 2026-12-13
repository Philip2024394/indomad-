'use client';

/**
 * `<SimilarProductsCarousel>` — horizontal scroller of related products
 * placed at the end of each product detail page.
 *
 * Doctrine (owner-sealed 2026-12-13 scoped exception):
 *   - Mechanics: left-to-right horizontal scroll, manual arrows on
 *     desktop, swipe on mobile, NO automatic movement.
 *   - Cards show image + name + price-if-verified + stock-if-verified
 *     + category. No sold count (sales fabrication rejected).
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

export function SimilarProductsCarousel({
  products,
  locale,
}: {
  products: ReadonlyArray<ImMockProduct>;
  locale: Locale;
}) {
  const scrollerRef = React.useRef<HTMLDivElement | null>(null);

  const scrollBy = React.useCallback((direction: 1 | -1) => {
    const el = scrollerRef.current;
    if (!el) return;
    // Scroll by roughly one card width + gap so the next card snaps
    // into view. Matches the card min-width below.
    const CARD_STEP = 220 + 16;
    el.scrollBy({ left: direction * CARD_STEP * 2, behavior: 'smooth' });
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
            justifyContent: 'space-between',
            gap: 14,
            paddingBottom: 14,
            marginBottom: 14,
            borderBottom: `1px solid ${BRASS_RULE}`,
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            <span
              aria-hidden="true"
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                justifyContent: 'center',
                width: 28,
                height: 28,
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
                fontFamily:
                  '"Iowan Old Style", "Palatino Linotype", Palatino, "Georgia", serif',
                fontSize: 20,
                fontWeight: 600,
                letterSpacing: 0.2,
                color: CREAM,
              }}
            >
              Similar products
            </h2>
          </div>
          <div style={{ display: 'flex', gap: 8 }}>
            <button
              type="button"
              onClick={() => scrollBy(-1)}
              aria-label="Scroll similar products left"
              style={arrowBtnStyle}
            >
              <ChevronLeft size={16} strokeWidth={2.2} />
            </button>
            <button
              type="button"
              onClick={() => scrollBy(1)}
              aria-label="Scroll similar products right"
              style={arrowBtnStyle}
            >
              <ChevronRight size={16} strokeWidth={2.2} />
            </button>
          </div>
        </header>

        <div
          ref={scrollerRef}
          className="im-no-scrollbar"
          style={{
            display: 'flex',
            gap: 16,
            overflowX: 'auto',
            scrollBehavior: 'smooth',
            scrollSnapType: 'x mandatory',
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
                  scrollSnapAlign: 'start',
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
                {renderCardStock(p)}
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
      </div>
    </section>
  );
}

const arrowBtnStyle: React.CSSProperties = {
  display: 'inline-flex',
  alignItems: 'center',
  justifyContent: 'center',
  width: 32,
  height: 32,
  borderRadius: '50%',
  background: 'transparent',
  border: `1px solid ${BRASS_HAIRLINE}`,
  color: BRASS,
  cursor: 'pointer',
  transition: 'background 160ms ease',
};
