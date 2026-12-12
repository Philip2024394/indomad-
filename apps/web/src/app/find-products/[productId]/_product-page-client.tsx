'use client';

// src/app/find-products/[productId]/_product-page-client.tsx
//
// Premium product-detail layout for IndonesianMade.
//
// Design direction (owner-approved 2026-12-12 "premium pass"):
//   - one unified surface (warm charcoal glass + 1px brass hairline)
//   - champagne + brass gold instead of the earlier bright lemon yellow
//   - system-serif display for product name + price ("PRICE" eyebrow)
//   - cream body text; warm charcoal ink (not pure black)
//   - round ink thumbnail arrows with brass hairline + brass chevron
//   - ghost quantity stepper with brass hairline + cream glyph
//   - "Ask Supplier" ink-fill-on-brass-hairline-with-brass-text (classic
//     luxury cue); "Add to cart" outlined, fills brass on hover
//   - long low-opacity shadows + brass hairline dividers instead of
//     chunky borders
//
// No webfont added — uses the system serif stack to keep the network
// cost at zero. Swap to a Google-hosted serif later if desired.
//
// Enquiry-first: no payment is captured anywhere on this page.

import * as React from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { ChevronDown } from 'lucide-react';
import type { ImMockProduct } from '@/lib/im-cart/mock-catalogue';
import { formatPrice } from '@/lib/im-cart/format-price';
import { addToCart } from '@/lib/im-cart/cart-store';
import { FloatingCartPill } from '@/components/cart/floating-cart-pill';

/* ──────────────────────────────── palette ─────────────────────────────── */

// Champagne — the primary filled-button/accent gold. Warmer and darker
// than the earlier lemon #F4C842; reads expensive rather than cheerful.
const CHAMPAGNE = '#E6C27A';
// Yellow rim — hairlines, secondary accent, eyebrow micro-text. Owner
// requested yellow theme for all rim/border tones (2026-12-12 refine).
const BRASS = '#F4C842';
// Translucent yellow for 1-px card borders (rims).
const BRASS_HAIRLINE = 'rgba(244,200,66,0.55)';
// Lower-opacity yellow for in-card row dividers.
const BRASS_RULE = 'rgba(244,200,66,0.32)';
// Warm charcoal — not pure black. Slightly bluer than coffee, less
// clinical than #000, and matches the navy brand tokens.
const CHARCOAL = '#141821';
// Charcoal glass — the single unified surface used by every card on
// this page. Backdrop-filter adds the premium frosted effect over the
// background image.
const CHARCOAL_GLASS = 'rgba(20,24,33,0.72)';
// Cream + muted cream for body text on the dark surface.
const CREAM = '#FAF6EC';
const CREAM_SOFT = 'rgba(250,246,236,0.72)';
// Soft, long shadow — reads as atmosphere, not as a hard drop.
const LONG_SHADOW = '0 24px 48px -16px rgba(0,0,0,0.55)';

// Font stack — Arial globally, per owner rule 2026-12-12 ("arial font is
// rule for all app"). Single stack for every surface on this page; no
// serif, no Inter-first override.
const SANS = 'Arial, Helvetica, system-ui, sans-serif';
// Neutral gray glyph colour for the quantity +/- buttons (display-only,
// owner request 2026-12-12).
const GRAY_GLYPH = '#8A8E97';

/* ──────────────────────────────── component ───────────────────────────── */

export function ProductPageClient({
  product,
  locale,
}: {
  product: ImMockProduct;
  locale: 'en' | 'id';
}) {
  const priceEntry =
    product.price_by_locale[locale] ?? product.price_by_locale.en;
  const priceLabel = formatPrice({
    priceMinor: priceEntry.minor,
    currency: priceEntry.currency,
    locale,
  });

  const images = product.image_urls;
  const [activeIndex, setActiveIndex] = React.useState(0);
  const activeImage = images[activeIndex] ?? null;
  const [quantity, setQuantity] = React.useState(1);
  const [descExpanded, setDescExpanded] = React.useState(false);
  const [cartState, setCartState] = React.useState<'idle' | 'added'>('idle');
  const [lightboxOpen, setLightboxOpen] = React.useState(false);
  const specsRef = React.useRef<HTMLDivElement | null>(null);
  const thumbsScrollerRef = React.useRef<HTMLDivElement | null>(null);
  const thumbRefs = React.useRef<Array<HTMLButtonElement | null>>([]);

  // Carousel navigation — wraps at both ends. The first image is image
  // index 0 of the same carousel (not separate from the thumb strip).
  const goPrev = React.useCallback(() => {
    if (images.length < 2) return;
    setActiveIndex((i) => (i - 1 + images.length) % images.length);
  }, [images.length]);
  const goNext = React.useCallback(() => {
    if (images.length < 2) return;
    setActiveIndex((i) => (i + 1) % images.length);
  }, [images.length]);

  // Keep the active thumbnail scrolled into view whenever the carousel
  // advances (so arrow-navigating off-screen does not strand the user).
  React.useEffect(() => {
    const el = thumbRefs.current[activeIndex];
    if (el && typeof el.scrollIntoView === 'function') {
      el.scrollIntoView({
        behavior: 'smooth',
        block: 'nearest',
        inline: 'center',
      });
    }
  }, [activeIndex]);

  // Lightbox: Escape to close + lock body scroll while open.
  React.useEffect(() => {
    if (!lightboxOpen) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setLightboxOpen(false);
    };
    window.addEventListener('keydown', handleKey);
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      window.removeEventListener('keydown', handleKey);
      document.body.style.overflow = prevOverflow;
    };
  }, [lightboxOpen]);

  const stockLabel =
    product.stock_status === 'in_stock'
      ? 'In stock'
      : product.stock_status === 'made_to_order'
        ? 'Made to order'
        : 'Sold out';

  // Lead-time pulled from the spec sheet when present so the stock line
  // reads "● Made to order · 6–8 weeks" rather than a naked label.
  const leadTimeEntry = product.spec.find((s) =>
    /lead[-\s]?time/i.test(s.label),
  );
  const stockDotColor =
    product.stock_status === 'sold_out' ? '#A26B6B' : CHAMPAGNE;

  const toggleDesc = () => {
    setDescExpanded((v) => {
      const next = !v;
      if (next) {
        window.setTimeout(() => {
          specsRef.current?.scrollIntoView({
            behavior: 'smooth',
            block: 'nearest',
          });
        }, 60);
      }
      return next;
    });
  };

  const incrementQty = () => setQuantity((q) => Math.min(99, q + 1));
  const decrementQty = () => setQuantity((q) => Math.max(1, q - 1));

  const handleAddToCart = () => {
    addToCart({
      kind: 'product',
      id: product.id,
      supplier_id: product.supplier.id,
      supplier_slug: product.supplier.slug,
      supplier_display_name: product.supplier.display_name,
      name: product.name,
      price_minor: priceEntry.minor,
      currency: priceEntry.currency,
      image_url: images[0] ?? null,
      quantity,
      variants: [],
      description: product.short_description,
    });
    setCartState('added');
    window.setTimeout(() => setCartState('idle'), 1600);
  };

  const specEntries = [
    { label: 'Item Ref', value: product.sku },
    { label: 'Availability', value: stockLabel },
    ...product.spec.map((s) => ({ label: s.label, value: s.value })),
  ];

  // Shared surface for every card on the page.
  const cardSurface: React.CSSProperties = {
    background: CHARCOAL_GLASS,
    backdropFilter: 'blur(14px)',
    WebkitBackdropFilter: 'blur(14px)',
    border: `1px solid ${BRASS_HAIRLINE}`,
    borderRadius: 14,
    boxShadow: LONG_SHADOW,
  };

  return (
    <main className="relative min-h-dvh w-full">
      {/* Full-page atmospheric background. The deeper scrim keeps the
          product cards as the focal point rather than the scene. */}
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-0 z-0 overflow-hidden"
      >
        <Image
          src="/brand/product-page-bg.png"
          alt=""
          fill
          priority
          sizes="100vw"
          className="object-cover object-center"
        />
        <div className="absolute inset-0 bg-gradient-to-b from-black/30 via-black/55 to-black/80" />
      </div>

      <div
        className="relative z-10 mx-auto w-full pt-20 sm:pt-24"
        data-im-product-page
        style={{
          maxWidth: 460,
          color: CREAM,
          paddingLeft: 14,
          paddingRight: 14,
          paddingBottom: 32,
          display: 'flex',
          flexDirection: 'column',
          gap: 18,
          fontFamily: SANS,
        }}
      >
        {/* 0. TOP ROW — Back-to-directory (arrow + text) on the left,
             Seller #N on the right. OUTSIDE and ABOVE the hero image,
             owner request 2026-12-12. */}
        <nav
          aria-label="Product page navigation"
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: 12,
          }}
        >
          <Link
            href="/find-products"
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: 6,
              color: BRASS,
              fontFamily: SANS,
              fontSize: 12,
              fontWeight: 700,
              letterSpacing: '0.08em',
              textTransform: 'uppercase',
              textDecoration: 'none',
            }}
          >
            <span aria-hidden="true" style={{ fontSize: 14, lineHeight: 1 }}>
              ←
            </span>
            Back to directory
          </Link>
          <span
            aria-label={`Directory seller number ${product.seller_number}`}
            style={{
              color: BRASS,
              fontFamily: SANS,
              fontSize: 12,
              fontWeight: 700,
              letterSpacing: '0.08em',
              textTransform: 'uppercase',
            }}
          >
            Seller #{product.seller_number}
          </span>
        </nav>

        {/* 1. HERO IMAGE 1:1 — unified charcoal canvas with brass hairline,
             no light-grey placeholder tone. */}
        <section
          aria-label="Product images"
          style={{ display: 'flex', flexDirection: 'column', gap: 10 }}
        >
          <div
            style={{
              ...cardSurface,
              width: '100%',
              aspectRatio: '1 / 1',
              overflow: 'hidden',
              display: 'grid',
              placeItems: 'center',
              position: 'relative',
            }}
          >
            {activeImage ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={activeImage}
                alt={product.name}
                onClick={() => setLightboxOpen(true)}
                style={{
                  width: '100%',
                  height: '100%',
                  objectFit: 'contain',
                  display: 'block',
                  cursor: 'zoom-in',
                }}
              />
            ) : (
              <span
                style={{
                  fontSize: 11,
                  fontWeight: 700,
                  letterSpacing: '0.12em',
                  textTransform: 'uppercase',
                  color: CREAM_SOFT,
                }}
              >
                Image coming soon
              </span>
            )}
          </div>

          {/* 2. THUMB STRIP — round brass arrows (always visible with
               more than one image) that advance the main carousel image
               (not just scroll the strip). The first image is index 0 of
               the same carousel. */}
          {images.length > 1 ? (
            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: 8,
                justifyContent: 'center',
              }}
            >
              <RoundInkButton label="Previous image" onClick={goPrev}>
                ‹
              </RoundInkButton>
              <div
                ref={thumbsScrollerRef}
                style={{
                  display: 'flex',
                  gap: 8,
                  width: 196,
                  maxWidth: '100%',
                  overflowX: 'auto',
                  scrollBehavior: 'smooth',
                }}
              >
                {images.map((src, i) => {
                  const isActive = i === activeIndex;
                  return (
                    <button
                      key={src + i}
                      ref={(el) => {
                        thumbRefs.current[i] = el;
                      }}
                      type="button"
                      onClick={() => setActiveIndex(i)}
                      aria-label={`Show image ${i + 1}`}
                      aria-current={isActive ? 'true' : undefined}
                      style={{
                        width: 56,
                        height: 56,
                        minWidth: 56,
                        minHeight: 56,
                        flexShrink: 0,
                        borderRadius: 10,
                        border: isActive
                          ? `1.5px solid ${CHAMPAGNE}`
                          : `1px solid ${BRASS_HAIRLINE}`,
                        background: CHARCOAL,
                        padding: 0,
                        overflow: 'hidden',
                        cursor: 'pointer',
                      }}
                    >
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img
                        src={src}
                        alt=""
                        style={{
                          width: '100%',
                          height: '100%',
                          objectFit: 'cover',
                        }}
                      />
                    </button>
                  );
                })}
              </div>
              <RoundInkButton label="Next image" onClick={goNext}>
                ›
              </RoundInkButton>
            </div>
          ) : null}
        </section>

        {/* 3. TITLE + PRICE + QTY STEPPER — serif display, PRICE eyebrow,
             ghost stepper. All on the shared charcoal glass surface. */}
        <header
          style={{
            ...cardSurface,
            display: 'flex',
            flexDirection: 'column',
            gap: 14,
            padding: 18,
          }}
        >
          <h1
            style={{
              margin: 0,
              fontFamily: SANS,
              fontSize: 26,
              fontWeight: 600,
              lineHeight: 1.15,
              letterSpacing: '-0.005em',
              color: CREAM,
              wordBreak: 'break-word',
            }}
          >
            {product.name}
          </h1>

          <div
            style={{
              display: 'flex',
              alignItems: 'flex-end',
              gap: 12,
            }}
          >
            <div style={{ display: 'flex', flexDirection: 'column', flex: 1 }}>
              <span
                style={{
                  fontFamily: SANS,
                  fontSize: 10,
                  fontWeight: 700,
                  letterSpacing: '0.18em',
                  textTransform: 'uppercase',
                  color: BRASS,
                  marginBottom: 2,
                }}
              >
                Price
              </span>
              <span
                style={{
                  fontFamily: SANS,
                  fontSize: 32,
                  fontWeight: 700,
                  lineHeight: 1,
                  color: BRASS,
                  letterSpacing: '-0.01em',
                }}
              >
                {priceLabel}
              </span>
              {product.price_note ? (
                <span
                  style={{
                    marginTop: 6,
                    fontFamily: SANS,
                    fontSize: 11,
                    fontStyle: 'italic',
                    lineHeight: 1.4,
                    color: CREAM_SOFT,
                    maxWidth: 420,
                  }}
                >
                  {product.price_note}
                </span>
              ) : null}
            </div>

            {/* Ghost quantity stepper. */}
            <div
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: 2,
                padding: 2,
                borderRadius: 999,
                border: `1px solid ${BRASS_HAIRLINE}`,
                background: 'rgba(0,0,0,0.25)',
              }}
            >
              <GhostQtyButton
                label="Decrease quantity"
                onClick={decrementQty}
              >
                −
              </GhostQtyButton>
              <span
                aria-live="polite"
                style={{
                  minWidth: 28,
                  textAlign: 'center',
                  fontFamily: SANS,
                  fontSize: 16,
                  fontWeight: 600,
                  color: CREAM,
                }}
              >
                {quantity}
              </span>
              <GhostQtyButton
                label="Increase quantity"
                onClick={incrementQty}
              >
                +
              </GhostQtyButton>
            </div>
          </div>

          {/* Supplier provenance + hairline divider above status. Plain
              English when the supplier identity is not yet confirmed —
              owner buyer-facing-copy doctrine 2026-12-12. */}
          <div
            style={{
              fontSize: 11.5,
              color: CREAM_SOFT,
              fontWeight: 500,
              letterSpacing: '0.02em',
              borderTop: `1px solid ${BRASS_RULE}`,
              paddingTop: 10,
            }}
          >
            Ref&nbsp;{product.sku} ·{' '}
            {product.supplier.slug === 'pending-supplier-confirmation'
              ? 'Supplier unconfirmed'
              : `${product.supplier.city}, ${product.supplier.region}`}
          </div>

          {/* Availability — brass dot + muted cream text, no pill. */}
          <div
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: 8,
              fontSize: 11,
              fontWeight: 700,
              letterSpacing: '0.1em',
              textTransform: 'uppercase',
              color: CREAM_SOFT,
            }}
          >
            <span
              aria-hidden="true"
              style={{
                width: 7,
                height: 7,
                borderRadius: 999,
                background: stockDotColor,
                boxShadow: `0 0 0 3px ${stockDotColor}22`,
                flexShrink: 0,
              }}
            />
            <span>
              {stockLabel}
              {leadTimeEntry ? ` · ${leadTimeEntry.value}` : ''}
            </span>
          </div>
        </header>

        {/* 4. DESCRIPTION + CHEVRON EXPANDER */}
        <section
          style={{
            ...cardSurface,
            display: 'flex',
            gap: 12,
            alignItems: 'flex-start',
            padding: 16,
          }}
        >
          <p
            style={{
              margin: 0,
              flex: 1,
              fontFamily: SANS,
              fontSize: 15,
              lineHeight: 1.6,
              color: CREAM,
              display: descExpanded ? 'block' : '-webkit-box',
              WebkitLineClamp: descExpanded ? undefined : 4,
              WebkitBoxOrient: 'vertical',
              overflow: 'hidden',
            }}
          >
            {descExpanded ? product.long_description : product.short_description}
          </p>
          <button
            type="button"
            onClick={toggleDesc}
            aria-expanded={descExpanded}
            aria-label={descExpanded ? 'Collapse details' : 'Expand details'}
            style={{
              flexShrink: 0,
              width: 36,
              height: 36,
              minWidth: 36,
              minHeight: 36,
              borderRadius: 999,
              background: 'transparent',
              border: `1px solid ${BRASS}`,
              color: BRASS,
              display: 'grid',
              placeItems: 'center',
              cursor: 'pointer',
              transform: descExpanded ? 'rotate(180deg)' : 'none',
              transition: 'transform 180ms ease, background 180ms ease',
            }}
            onMouseEnter={(e) => {
              e.currentTarget.style.background = 'rgba(176,141,87,0.14)';
            }}
            onMouseLeave={(e) => {
              e.currentTarget.style.background = 'transparent';
            }}
          >
            <ChevronDown size={16} aria-hidden="true" />
          </button>
        </section>

        {/* 5. SPECIFICATION SHEET — 2-col grid, brass micro-label, serif
             cream value, brass hairline dividers between rows. */}
        {descExpanded ? (
          <div
            ref={specsRef}
            style={{
              ...cardSurface,
              display: 'grid',
              gridTemplateColumns: '1fr 1fr',
              columnGap: 18,
              rowGap: 0,
              padding: 18,
            }}
          >
            {specEntries.map((entry, i) => {
              // Bottom hairline on every row except the final full row,
              // so the grid reads as paired columns rather than isolated
              // tiles. We approximate "last row" by index position; the
              // 2-col grid means indices N-1 and N-2 are the final pair
              // when the count is even, and index N-1 alone when odd.
              const isLastRow =
                i >= specEntries.length - (specEntries.length % 2 || 2);
              return (
                <div
                  key={`${entry.label}-${i}`}
                  style={{
                    display: 'flex',
                    flexDirection: 'column',
                    gap: 3,
                    paddingTop: i < 2 ? 0 : 12,
                    paddingBottom: isLastRow ? 0 : 12,
                    borderBottom: isLastRow
                      ? 'none'
                      : `1px solid ${BRASS_RULE}`,
                  }}
                >
                  <span
                    style={{
                      fontFamily: SANS,
                      fontSize: 9.5,
                      fontWeight: 700,
                      color: BRASS,
                      textTransform: 'uppercase',
                      letterSpacing: '0.16em',
                    }}
                  >
                    {entry.label}
                  </span>
                  <span
                    style={{
                      fontFamily: SANS,
                      fontSize: 14,
                      fontWeight: 500,
                      color: CREAM,
                      lineHeight: 1.35,
                    }}
                  >
                    {entry.value}
                  </span>
                </div>
              );
            })}
          </div>
        ) : null}

        {/* 6. DELIVERY NOTE — eyebrow micro-type, brass, generous tracking. */}
        <div
          style={{
            fontFamily: SANS,
            fontSize: 10.5,
            fontWeight: 700,
            color: BRASS,
            letterSpacing: '0.22em',
            textTransform: 'uppercase',
            textAlign: 'center',
          }}
        >
          Delivery calculated at check out
        </div>

        {/* 7. CTAs — primary Ask Supplier (ink-fill, brass hairline, brass
             text — the classic gold-on-dark luxury cue); secondary Add to
             cart (outlined, cream, hovers to brass fill). */}
        <section
          style={{
            display: 'flex',
            flexDirection: 'column',
            gap: 10,
            marginTop: 4,
          }}
        >
          <Link
            href={`/contact?product=${encodeURIComponent(product.id)}`}
            style={{
              width: '100%',
              minHeight: 54,
              padding: '14px 18px',
              borderRadius: 999,
              background: CHARCOAL,
              color: CHAMPAGNE,
              border: `1px solid ${BRASS}`,
              fontFamily: SANS,
              fontWeight: 700,
              fontSize: 12.5,
              letterSpacing: '0.24em',
              textTransform: 'uppercase',
              display: 'inline-flex',
              alignItems: 'center',
              justifyContent: 'center',
              gap: 10,
              boxShadow: LONG_SHADOW,
              textDecoration: 'none',
            }}
          >
            Ask Supplier
          </Link>

          <button
            type="button"
            onClick={handleAddToCart}
            disabled={product.stock_status === 'sold_out'}
            style={{
              width: '100%',
              minHeight: 50,
              padding: '12px 18px',
              borderRadius: 999,
              background:
                cartState === 'added'
                  ? 'rgba(31,107,55,0.95)'
                  : product.stock_status === 'sold_out'
                    ? 'transparent'
                    : BRASS,
              color:
                cartState === 'added'
                  ? CREAM
                  : product.stock_status === 'sold_out'
                    ? CREAM_SOFT
                    : CHARCOAL,
              border:
                cartState === 'added'
                  ? '1px solid rgba(31,107,55,0.95)'
                  : product.stock_status === 'sold_out'
                    ? `1px solid ${BRASS_HAIRLINE}`
                    : `1px solid ${BRASS}`,
              fontFamily: 'Arial, Helvetica, sans-serif',
              fontWeight: 700,
              fontSize: 11.5,
              letterSpacing: '0.24em',
              textTransform: 'uppercase',
              cursor:
                product.stock_status === 'sold_out' ? 'not-allowed' : 'pointer',
              transition: 'background 180ms ease, color 180ms ease',
            }}
            onMouseEnter={(e) => {
              if (
                product.stock_status === 'sold_out' ||
                cartState === 'added'
              )
                return;
              e.currentTarget.style.background = CHARCOAL;
              e.currentTarget.style.color = BRASS;
            }}
            onMouseLeave={(e) => {
              if (
                product.stock_status === 'sold_out' ||
                cartState === 'added'
              )
                return;
              e.currentTarget.style.background = BRASS;
              e.currentTarget.style.color = CHARCOAL;
            }}
          >
            {cartState === 'added' ? '✓ Added to cart' : 'Add to cart'}
          </button>
        </section>

        {/* 8. Enquiry-only disclosure. */}
        <p
          style={{
            fontFamily: SANS,
            fontSize: 11,
            lineHeight: 1.6,
            color: CREAM_SOFT,
            margin: 0,
            textAlign: 'center',
            fontStyle: 'italic',
          }}
        >
          Enquiry-only — adding to cart saves the item locally so you can
          submit every selection together. No payment is captured and no
          order is placed until the supplier confirms.
        </p>
      </div>

      <FloatingCartPill locale={locale} />

      {/* LIGHTBOX — fullscreen enlarged view of the active image, with
          the product name + price underneath. Opens on main-image click.
          Close via: × button, click outside the image, Escape. */}
      {lightboxOpen && activeImage ? (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={`${product.name} — enlarged image`}
          onClick={() => setLightboxOpen(false)}
          style={{
            position: 'fixed',
            inset: 0,
            zIndex: 100,
            background: 'rgba(0,0,0,0.9)',
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            justifyContent: 'center',
            gap: 18,
            padding: 20,
            cursor: 'zoom-out',
          }}
        >
          <button
            type="button"
            aria-label="Close enlarged view"
            onClick={(e) => {
              e.stopPropagation();
              setLightboxOpen(false);
            }}
            style={{
              position: 'absolute',
              top: 16,
              right: 16,
              width: 40,
              height: 40,
              borderRadius: 999,
              background: CHARCOAL,
              border: `1px solid ${BRASS}`,
              color: BRASS,
              fontSize: 22,
              lineHeight: 1,
              cursor: 'pointer',
              display: 'grid',
              placeItems: 'center',
            }}
          >
            ×
          </button>

          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={activeImage}
            alt={product.name}
            onClick={(e) => e.stopPropagation()}
            style={{
              maxWidth: '92vw',
              maxHeight: '72vh',
              objectFit: 'contain',
              display: 'block',
              cursor: 'default',
              borderRadius: 10,
              boxShadow: LONG_SHADOW,
            }}
          />

          <div
            onClick={(e) => e.stopPropagation()}
            style={{
              textAlign: 'center',
              maxWidth: 560,
              cursor: 'default',
            }}
          >
            <h2
              style={{
                margin: 0,
                fontFamily: SANS,
                fontSize: 20,
                fontWeight: 700,
                color: CREAM,
                lineHeight: 1.25,
              }}
            >
              {product.name}
            </h2>
            <p
              style={{
                margin: '8px 0 0',
                fontFamily: SANS,
                fontSize: 22,
                fontWeight: 700,
                color: BRASS,
                letterSpacing: '-0.01em',
              }}
            >
              {priceLabel}
            </p>
          </div>
        </div>
      ) : null}
    </main>
  );
}

/* ──────────────────────────────── primitives ──────────────────────────── */

/** Round ink pill button used for the thumbnail scroll arrows.
 *  Charcoal fill, 1 px brass hairline, brass chevron glyph — the muted
 *  counterpart to the champagne primary fill. 44 × 44 to clear the WCAG
 *  2.2 AA minimum touch target set in globals.css. */
function RoundInkButton({
  label,
  onClick,
  children,
}: {
  label: string;
  onClick: () => void;
  children: React.ReactNode;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-label={label}
      style={{
        width: 44,
        height: 44,
        minWidth: 44,
        minHeight: 44,
        borderRadius: 999,
        background: CHARCOAL,
        border: `1px solid ${BRASS_HAIRLINE}`,
        color: BRASS,
        cursor: 'pointer',
        fontSize: 20,
        fontWeight: 500,
        lineHeight: 1,
        padding: 0,
        flexShrink: 0,
        display: 'grid',
        placeItems: 'center',
        boxShadow: LONG_SHADOW,
      }}
    >
      {children}
    </button>
  );
}

/** Ghost round button used inside the quantity stepper. Transparent
 *  fill (lets the stepper pill's own background show through), cream
 *  glyph, no border — the stepper's own brass hairline serves as the
 *  outline. */
function GhostQtyButton({
  label,
  onClick,
  children,
}: {
  label: string;
  onClick: () => void;
  children: React.ReactNode;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-label={label}
      style={{
        width: 32,
        height: 32,
        minWidth: 32,
        minHeight: 32,
        borderRadius: 999,
        background: 'transparent',
        border: 'none',
        color: GRAY_GLYPH,
        cursor: 'pointer',
        fontSize: 16,
        fontWeight: 500,
        lineHeight: 1,
        padding: 0,
        display: 'grid',
        placeItems: 'center',
      }}
    >
      {children}
    </button>
  );
}
