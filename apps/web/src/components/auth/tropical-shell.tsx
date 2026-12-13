import * as React from 'react';
import Image from 'next/image';
import { LandingHeader } from '@/components/landing/header';

/**
 * `<TropicalShell>` — shared auth-page shell.
 *
 * Pattern (owner reference 2026-12-13 D, yellow re-tone of the tropical
 * sign-in mock):
 *   - Full-page tropical backdrop (`/brand/hero-bg.png`) — same asset
 *     the landing page uses, so sign-in / create-account visually
 *     continue the home page.
 *   - Centered card with a cream background and a brass border.
 *   - Brass logo mark at the top of the card.
 *   - Optional serif "hero" heading + subtitle (e.g. "Welcome Back",
 *     "Create Account").
 *   - Children slot carries the form or wizard.
 *   - Simple footer caption at the base of the page.
 *     (The wooden-deck feature-pill row was removed 2026-12-13 G.)
 *
 * Accepts `cardMaxWidth` so narrow forms (sign-in) and wider wizards
 * (buyer/seller register) can share the same shell.
 */

const BRASS = '#F4C842';
const BRASS_DEEP = '#D4A017';
const BRASS_HAIRLINE = 'rgba(244,200,66,0.55)';
const CHARCOAL = '#141821';
const CREAM = '#FDFAF2';
const CREAM_SOFT = 'rgba(20,24,33,0.70)';

export function TropicalShell({
  heroTitle,
  heroSubtitle,
  cardMaxWidth = 440,
  children,
}: {
  heroTitle?: React.ReactNode;
  heroSubtitle?: React.ReactNode;
  cardMaxWidth?: number;
  children: React.ReactNode;
}) {
  return (
    <main
      style={{
        position: 'relative',
        minHeight: '100dvh',
        isolation: 'isolate',
        overflow: 'hidden',
        background: '#050811',
        color: CREAM,
        fontFamily: 'Arial, Helvetica, system-ui, sans-serif',
        display: 'flex',
        flexDirection: 'column',
      }}
    >
      {/* Tropical backdrop — full-page, same asset as the landing hero
          so the sign-in / create-account surface visually continues
          from the home page. */}
      <div
        aria-hidden="true"
        style={{
          position: 'absolute',
          inset: 0,
          zIndex: 0,
          overflow: 'hidden',
        }}
      >
        <Image
          src="/brand/hero-bg.png"
          alt=""
          role="presentation"
          fill
          priority
          sizes="100vw"
          style={{ objectFit: 'cover', objectPosition: 'center top' }}
        />
        {/* Soft overall darken — keeps the card legible over any part
            of the photograph. */}
        <div
          style={{
            position: 'absolute',
            inset: 0,
            background:
              'linear-gradient(180deg, rgba(5,8,17,0.35) 0%, rgba(5,8,17,0.55) 55%, rgba(5,8,17,0.85) 100%)',
          }}
        />
      </div>

      {/* Landing header — gives us the burger drawer on the sign-in /
          create-account pages. The header is `position: absolute` so it
          overlays the content column without reflow. We compensate with
          a top padding ≈ the header height. */}
      <LandingHeader />

      {/* Content column */}
      <div
        style={{
          position: 'relative',
          zIndex: 1,
          flex: 1,
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          justifyContent: 'center',
          padding: '112px 20px 24px',
          gap: 18,
        }}
      >
        {/* Tagline strip — the full brass logo lives in the header row,
            so the card header just carries the tagline for context. */}
        <p
          style={{
            margin: 0,
            fontSize: 11,
            fontWeight: 700,
            letterSpacing: '0.4em',
            color: BRASS,
            textTransform: 'uppercase',
            textShadow: '0 1px 6px rgba(0,0,0,0.5)',
          }}
        >
          Source &middot; Connect &middot; Grow
        </p>

        {/* Optional hero */}
        {heroTitle || heroSubtitle ? (
          <div
            style={{
              textAlign: 'center',
              display: 'flex',
              flexDirection: 'column',
              gap: 4,
              maxWidth: 640,
            }}
          >
            {heroTitle ? (
              <h1
                style={{
                  margin: 0,
                  fontFamily: 'Arial, Helvetica, system-ui, sans-serif',
                  fontSize: 32,
                  lineHeight: 1.15,
                  fontWeight: 700,
                  letterSpacing: 0.2,
                  color: CREAM,
                  textShadow: '0 2px 10px rgba(0,0,0,0.45)',
                }}
              >
                {heroTitle}
              </h1>
            ) : null}
            {heroSubtitle ? (
              <p
                style={{
                  margin: 0,
                  fontSize: 14,
                  color: 'rgba(253,250,242,0.86)',
                  textShadow: '0 1px 6px rgba(0,0,0,0.5)',
                }}
              >
                {heroSubtitle}
              </p>
            ) : null}
          </div>
        ) : null}

        {/* Card */}
        <div
          style={{
            width: '100%',
            maxWidth: cardMaxWidth,
            background: CREAM,
            borderRadius: 18,
            border: `1px solid ${BRASS_HAIRLINE}`,
            boxShadow:
              '0 24px 60px rgba(0,0,0,0.45), 0 2px 0 rgba(255,255,255,0.4) inset',
            padding: '26px 26px 24px',
            color: CHARCOAL,
            position: 'relative',
          }}
        >
          {/* Decorative brass hairline + mini mark at the top of the
              card — stand-in for the mock's four-petal divider. */}
          <div
            aria-hidden="true"
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: 8,
              marginBottom: 18,
            }}
          >
            <span
              style={{
                flex: 1,
                height: 1,
                background: `linear-gradient(90deg, transparent, ${BRASS_HAIRLINE}, transparent)`,
              }}
            />
            <span
              style={{
                width: 10,
                height: 10,
                borderRadius: '50%',
                background: BRASS,
                boxShadow: `0 0 0 3px rgba(244,200,66,0.18)`,
              }}
            />
            <span
              style={{
                flex: 1,
                height: 1,
                background: `linear-gradient(90deg, transparent, ${BRASS_HAIRLINE}, transparent)`,
              }}
            />
          </div>
          {children}
        </div>
      </div>

      {/* Footer caption */}
      <div
        style={{
          position: 'relative',
          zIndex: 1,
          padding: '14px 16px 20px',
          textAlign: 'center',
        }}
      >
        <p
          style={{
            margin: 0,
            fontSize: 12,
            color: 'rgba(253,250,242,0.80)',
            letterSpacing: 0.3,
          }}
        >
          IndonsieaMade <span style={{ color: BRASS }}>&middot;</span> Your
          Partner in Indonesian Products
        </p>
      </div>
    </main>
  );
}

/**
 * Shared palette export so sign-in / create-account form components can
 * stay in visual sync with the shell.
 */
export const TROPICAL_PALETTE = {
  BRASS,
  BRASS_DEEP,
  BRASS_HAIRLINE,
  CHARCOAL,
  CREAM,
  CREAM_SOFT,
} as const;
