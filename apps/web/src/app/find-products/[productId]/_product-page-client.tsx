'use client';

// src/app/find-products/[productId]/_product-page-client.tsx
//
// Client component. Mirrors the x-rated (NEX Native) product-detail
// page design 1:1:
//   - cream (#FAF3E7) 460px-wide canvas
//   - supplier badge pill (top-left) + back button (top-right)
//   - 1:1 hero image, scrollable 56px thumbs (hidden when ≤1 image)
//   - bold title + orange price, right-side quantity stepper
//   - description clamped to 4 lines + orange chevron expander
//   - specification sheet revealed on expand
//   - "Ask Supplier" primary CTA (enquiry-first — no checkout)
//   - "Add to Cart" secondary CTA
//   - "Postage calculated at check out" note
//
// No live checkout, no payment capture — adding to cart saves the item
// locally so the buyer can submit them together as a sourcing enquiry.

import * as React from 'react';
import Link from 'next/link';
import { ArrowLeft, ChevronDown, Image as ImageIcon, MessageSquare } from 'lucide-react';
import type { ImMockProduct } from '@/lib/im-cart/mock-catalogue';
import { formatPrice } from '@/lib/im-cart/format-price';
import { AddToCartButton } from '@/components/cart/add-to-cart-button';

const ORANGE = '#FF7A00';
const INK = '#1A1F2B';
const INK_DIM = '#5F6773';
const CARD_BG = '#FAF3E7';
const PLACEHOLDER_BG = '#F2F3F5';
const DIVIDER = 'rgba(0,0,0,0.08)';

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
  const [activeImage, setActiveImage] = React.useState<string | null>(
    images[0] ?? null,
  );
  const [descExpanded, setDescExpanded] = React.useState(false);
  const specsRef = React.useRef<HTMLDivElement | null>(null);

  const onToggleDesc = () => {
    setDescExpanded((v) => {
      const next = !v;
      if (next) {
        // Scroll the spec sheet into view after the reveal.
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

  const stockLabel =
    product.stock_status === 'in_stock'
      ? 'In stock'
      : product.stock_status === 'made_to_order'
        ? 'Made to order'
        : 'Sold out';

  return (
    <main
      className="min-h-dvh w-full"
      style={{ background: 'var(--brand-navy, #0B1220)' }}
    >
      {/* Cream card canvas — matches the x-rated 460px mobile frame. */}
      <div
        className="mx-auto w-full"
        style={{
          maxWidth: 460,
          background: CARD_BG,
          color: INK,
          padding: '10px 14px 32px',
          display: 'flex',
          flexDirection: 'column',
          gap: 16,
          fontFamily: 'Inter, Arial, system-ui, sans-serif',
        }}
      >
        {/* 1. HEADER: supplier badge · back */}
        <header
          style={{
            position: 'relative',
            zIndex: 2,
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            gap: 8,
          }}
        >
          <div
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: 10,
              maxWidth: '70%',
            }}
          >
            <span
              aria-hidden="true"
              style={{
                width: 36,
                height: 36,
                borderRadius: 999,
                background: '#000',
                border: `2px solid ${ORANGE}`,
                display: 'grid',
                placeItems: 'center',
                color: ORANGE,
                fontWeight: 900,
                fontSize: 13,
                flexShrink: 0,
              }}
            >
              {product.supplier.display_name.slice(0, 2).toUpperCase()}
            </span>
            <span
              style={{
                fontSize: 14,
                fontWeight: 800,
                color: INK,
                whiteSpace: 'nowrap',
                overflow: 'hidden',
                textOverflow: 'ellipsis',
                maxWidth: 170,
              }}
              title={product.supplier.display_name}
            >
              {product.supplier.display_name}
            </span>
          </div>

          <Link
            href="/find-products"
            aria-label="Back to listings"
            style={{
              width: 30,
              height: 30,
              borderRadius: 999,
              background: '#111418',
              color: '#fff',
              display: 'inline-grid',
              placeItems: 'center',
              boxShadow: '0 2px 6px rgba(0,0,0,0.25)',
            }}
          >
            <ArrowLeft size={16} aria-hidden="true" />
          </Link>
        </header>

        {/* 2. HERO IMAGE 1:1 */}
        <section
          aria-label="Product images"
          style={{ display: 'flex', flexDirection: 'column', gap: 4 }}
        >
          <div
            style={{
              width: '100%',
              aspectRatio: '1 / 1',
              borderRadius: 16,
              background: PLACEHOLDER_BG,
              display: 'grid',
              placeItems: 'center',
              overflow: 'hidden',
              position: 'relative',
            }}
          >
            {activeImage ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={activeImage}
                alt={product.name}
                style={{
                  width: '100%',
                  height: '100%',
                  objectFit: 'contain',
                }}
              />
            ) : (
              <div
                style={{
                  display: 'flex',
                  flexDirection: 'column',
                  alignItems: 'center',
                  gap: 8,
                  color: INK_DIM,
                }}
              >
                <ImageIcon size={32} aria-hidden="true" />
                <span style={{ fontSize: 11, fontWeight: 800 }}>
                  Image coming soon
                </span>
              </div>
            )}
          </div>

          {/* 3. THUMB STRIP — rendered only when more than one image. */}
          {images.length > 1 ? (
            <div
              style={{
                display: 'flex',
                gap: 8,
                marginTop: 4,
                overflowX: 'auto',
                justifyContent: 'center',
              }}
            >
              {images.map((src, i) => {
                const isActive = src === activeImage;
                return (
                  <button
                    key={src + i}
                    type="button"
                    onClick={() => setActiveImage(src)}
                    aria-label={`Show image ${i + 1}`}
                    style={{
                      width: 56,
                      height: 56,
                      borderRadius: 12,
                      padding: 0,
                      border: isActive
                        ? `2px solid ${ORANGE}`
                        : `1px solid ${DIVIDER}`,
                      background: '#fff',
                      overflow: 'hidden',
                      flexShrink: 0,
                      cursor: 'pointer',
                      minHeight: 0,
                      minWidth: 0,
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
                        borderRadius: 10,
                      }}
                    />
                  </button>
                );
              })}
            </div>
          ) : null}
        </section>

        {/* 4. TITLE + PRICE */}
        <header
          style={{
            display: 'flex',
            flexDirection: 'column',
            gap: 8,
            marginTop: 4,
          }}
        >
          <h1
            style={{
              fontSize: 22,
              fontWeight: 900,
              lineHeight: 1.2,
              letterSpacing: '-0.015em',
              color: INK,
              margin: 0,
              wordBreak: 'break-word',
            }}
          >
            {product.name}
          </h1>

          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: 10,
              flexWrap: 'nowrap',
              justifyContent: 'space-between',
            }}
          >
            <div
              style={{
                fontSize: 26,
                fontWeight: 900,
                color: ORANGE,
              }}
            >
              {priceLabel}
            </div>
            <span
              style={{
                fontSize: 11,
                fontWeight: 800,
                letterSpacing: '0.04em',
                textTransform: 'uppercase',
                padding: '4px 10px',
                borderRadius: 999,
                background:
                  product.stock_status === 'sold_out'
                    ? '#F2D6D6'
                    : product.stock_status === 'in_stock'
                      ? '#D6F2DD'
                      : '#F2E8D6',
                color:
                  product.stock_status === 'sold_out'
                    ? '#8A1F1F'
                    : product.stock_status === 'in_stock'
                      ? '#1F6B37'
                      : '#8A5E1F',
                whiteSpace: 'nowrap',
              }}
            >
              {stockLabel}
            </span>
          </div>

          {/* SKU line */}
          <div style={{ fontSize: 12, color: INK_DIM, fontWeight: 600 }}>
            Item Ref #{product.sku} ·{' '}
            {product.supplier.city} · {product.supplier.region}
          </div>
        </header>

        {/* 5. DESCRIPTION + READ-MORE EXPANDER */}
        <section
          style={{ display: 'flex', flexDirection: 'column', gap: 10 }}
        >
          <p
            style={{
              fontSize: 14,
              lineHeight: 1.55,
              color: INK_DIM,
              margin: 0,
              display: descExpanded ? 'block' : '-webkit-box',
              WebkitLineClamp: descExpanded ? undefined : 4,
              WebkitBoxOrient: 'vertical',
              overflow: descExpanded ? 'visible' : 'hidden',
            }}
          >
            {descExpanded ? product.long_description : product.short_description}
          </p>

          <div style={{ display: 'flex', justifyContent: 'center' }}>
            <button
              type="button"
              onClick={onToggleDesc}
              aria-expanded={descExpanded}
              aria-label={descExpanded ? 'Collapse details' : 'Expand details'}
              style={{
                width: 32,
                height: 32,
                borderRadius: 999,
                background: ORANGE,
                border: '1px solid rgba(200,75,0,0.9)',
                color: '#fff',
                display: 'grid',
                placeItems: 'center',
                cursor: 'pointer',
                boxShadow: descExpanded
                  ? 'none'
                  : '0 0 0 8px rgba(255,122,0,0.18)',
                transform: descExpanded ? 'rotate(180deg)' : 'none',
                transition: 'transform 0.2s ease, box-shadow 0.2s ease',
              }}
            >
              <ChevronDown size={16} aria-hidden="true" />
            </button>
          </div>
        </section>

        {/* 6. SPECIFICATION SHEET (revealed on expand) */}
        {descExpanded ? (
          <div
            ref={specsRef}
            style={{
              display: 'flex',
              flexDirection: 'column',
              background: '#fff',
              border: `1px solid ${DIVIDER}`,
              borderRadius: 14,
              overflow: 'hidden',
            }}
          >
            <div
              style={{
                padding: '12px 14px',
                background: '#F5EFE0',
                fontSize: 12,
                fontWeight: 900,
                letterSpacing: '0.04em',
                textTransform: 'uppercase',
                color: INK,
                borderBottom: `1px solid ${DIVIDER}`,
              }}
            >
              Specification
            </div>
            <dl style={{ margin: 0 }}>
              <SpecRow label="Item Ref" value={product.sku} />
              <SpecRow label="Availability" value={stockLabel} />
              {product.spec.map((row) => (
                <SpecRow key={row.label} label={row.label} value={row.value} />
              ))}
            </dl>
          </div>
        ) : null}

        {/* 7. POSTAGE NOTE */}
        <div
          style={{
            fontSize: 12,
            fontWeight: 700,
            color: INK_DIM,
            letterSpacing: '0.01em',
          }}
        >
          Postal calculated at check out
        </div>

        {/* 8. PRIMARY CTAs */}
        <section
          style={{
            display: 'flex',
            flexDirection: 'column',
            gap: 10,
            marginTop: 4,
          }}
        >
          {/* Ask Supplier — primary (enquiry-first, no checkout). */}
          <Link
            href={`/contact?product=${encodeURIComponent(product.id)}`}
            style={{
              width: '100%',
              minHeight: 52,
              padding: '14px 18px',
              borderRadius: 999,
              background: ORANGE,
              color: '#fff',
              fontWeight: 900,
              fontSize: 15,
              letterSpacing: '0.02em',
              textTransform: 'uppercase',
              display: 'inline-flex',
              alignItems: 'center',
              justifyContent: 'center',
              gap: 10,
              boxShadow: '0 10px 24px rgba(255,122,0,0.33)',
              textDecoration: 'none',
            }}
          >
            <MessageSquare size={16} aria-hidden="true" />
            Ask Supplier
          </Link>

          {/* Add to Cart — secondary (localStorage enquiry basket). */}
          <AddToCartCream product={product} locale={locale} />
        </section>

        <p
          style={{
            fontSize: 11,
            lineHeight: 1.55,
            color: INK_DIM,
            margin: 0,
          }}
        >
          No checkout. Adding to cart saves the item locally so you can submit
          them together as a sourcing enquiry — no payment is captured.
        </p>
      </div>
    </main>
  );
}

function SpecRow({ label, value }: { label: string; value: string }) {
  return (
    <div
      style={{
        display: 'grid',
        gridTemplateColumns: '40% 1fr',
        padding: '10px 14px',
        borderBottom: `1px solid ${DIVIDER}`,
        fontSize: 13,
      }}
    >
      <dt style={{ color: INK_DIM, fontWeight: 700 }}>{label}</dt>
      <dd style={{ color: INK, fontWeight: 600, margin: 0 }}>{value}</dd>
    </div>
  );
}

/**
 * Wrapper around the shared AddToCartButton that recolours the primary
 * surface to the x-rated cream/navy palette so the button sits correctly
 * on the cream canvas. The underlying store write is identical.
 */
function AddToCartCream({
  product,
  locale,
}: {
  product: ImMockProduct;
  locale: 'en' | 'id';
}) {
  return (
    <div
      style={{
        background: '#fff',
        border: `1px solid ${DIVIDER}`,
        borderRadius: 14,
        padding: 12,
      }}
    >
      <AddToCartButton product={product} locale={locale} />
    </div>
  );
}
