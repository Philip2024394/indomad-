'use client';

import * as React from 'react';
import Link from 'next/link';
import {
  Mail,
  Lock,
  Eye,
  EyeOff,
  LogIn,
  AlertTriangle,
  ShoppingBag,
  Factory,
  ArrowRight,
} from 'lucide-react';
import { TROPICAL_PALETTE } from '@/components/auth/tropical-shell';

/**
 * Sign-in card — owner reference 2026-12-13 D, clarified 2026-12-13 E/F.
 *
 * Single container, two faces, 3D flip:
 *   Front (default)  — email / password sign-in form, matching the
 *                      tropical mock layout the owner supplied.
 *   Back             — "Create Account" chooser (Buyer vs Seller/Manufacturer)
 *                      that routes into the existing /register/buyer and
 *                      /register/seller wizards.
 *
 * A text link at the bottom of each face flips the container. The buyer/
 * seller choice itself is a navigation step so the existing registration
 * wizards do their own work.
 *
 * Honesty boundaries (unchanged):
 *   - Real auth is NOT wired (Workstream A dependency).
 *   - Submit does NOT call any network endpoint. No FAQ endpoint reuse.
 *   - Google / Apple OAuth buttons are disabled.
 *   - Routes carry robots:noindex.
 */

const { BRASS, BRASS_DEEP, BRASS_HAIRLINE, CHARCOAL, CREAM } = TROPICAL_PALETTE;

type Face = 'sign-in' | 'create';
type FormState = 'idle' | 'submitting' | 'blocked';

const FACE: React.CSSProperties = {
  position: 'absolute',
  inset: 0,
  backfaceVisibility: 'hidden',
  WebkitBackfaceVisibility: 'hidden',
  padding: 0,
};

export function SignInForm() {
  const [face, setFace] = React.useState<Face>('sign-in');
  const [height, setHeight] = React.useState<number | 'auto'>('auto');
  const frontRef = React.useRef<HTMLDivElement | null>(null);
  const backRef = React.useRef<HTMLDivElement | null>(null);

  // Keep the parent height tied to whichever face is active so the 3D
  // flip doesn't collapse when its children are absolutely positioned.
  const measure = React.useCallback(() => {
    const target = face === 'sign-in' ? frontRef.current : backRef.current;
    if (target) setHeight(target.offsetHeight);
  }, [face]);

  React.useEffect(() => {
    measure();
    const onResize = () => measure();
    window.addEventListener('resize', onResize);
    return () => window.removeEventListener('resize', onResize);
  }, [measure]);

  return (
    <div
      style={{
        perspective: 1600,
        fontFamily: 'Arial, Helvetica, system-ui, sans-serif',
      }}
    >
      <div
        style={{
          position: 'relative',
          width: '100%',
          height: height === 'auto' ? 'auto' : height,
          minHeight: 420,
          transformStyle: 'preserve-3d',
          transition: 'transform 520ms cubic-bezier(.4,.2,.2,1)',
          transform: face === 'sign-in' ? 'rotateY(0deg)' : 'rotateY(180deg)',
        }}
      >
        {/* Front — sign-in form */}
        <div
          ref={frontRef}
          style={{
            ...FACE,
            position: face === 'sign-in' ? 'relative' : 'absolute',
            pointerEvents: face === 'sign-in' ? 'auto' : 'none',
          }}
        >
          <SignInFace
            onFlipToCreate={() => {
              setFace('create');
              // next frame — give the back face a chance to lay out
              requestAnimationFrame(() => {
                if (backRef.current) setHeight(backRef.current.offsetHeight);
              });
            }}
            onHeightChange={measure}
          />
        </div>

        {/* Back — create-account chooser */}
        <div
          ref={backRef}
          style={{
            ...FACE,
            transform: 'rotateY(180deg)',
            position: face === 'create' ? 'relative' : 'absolute',
            pointerEvents: face === 'create' ? 'auto' : 'none',
          }}
        >
          <CreateFace
            onFlipToSignIn={() => {
              setFace('sign-in');
              requestAnimationFrame(() => {
                if (frontRef.current) setHeight(frontRef.current.offsetHeight);
              });
            }}
          />
        </div>
      </div>
    </div>
  );
}

/* ─────────── sign-in face ─────────── */

const FIELD_LABEL: React.CSSProperties = {
  display: 'block',
  fontSize: 12,
  fontWeight: 700,
  color: CHARCOAL,
  letterSpacing: 0.4,
  textTransform: 'uppercase',
  marginBottom: 6,
};
const FIELD_WRAP: React.CSSProperties = {
  position: 'relative',
  display: 'flex',
  alignItems: 'center',
};
const FIELD_INPUT: React.CSSProperties = {
  width: '100%',
  padding: '12px 14px 12px 42px',
  borderRadius: 10,
  border: `1px solid ${BRASS_HAIRLINE}`,
  background: '#FFFDF6',
  color: CHARCOAL,
  fontSize: 14,
  fontFamily: 'Arial, Helvetica, system-ui, sans-serif',
  outline: 'none',
};
const FIELD_ICON: React.CSSProperties = {
  position: 'absolute',
  left: 14,
  color: BRASS_DEEP,
  pointerEvents: 'none',
};

function SignInFace({
  onFlipToCreate,
  onHeightChange,
}: {
  onFlipToCreate: () => void;
  onHeightChange: () => void;
}) {
  const [email, setEmail] = React.useState('');
  const [password, setPassword] = React.useState('');
  const [remember, setRemember] = React.useState(true);
  const [showPwd, setShowPwd] = React.useState(false);
  const [state, setState] = React.useState<FormState>('idle');

  // When the honesty banner appears we grow — remeasure so the flip
  // container tracks our new height.
  React.useEffect(() => {
    onHeightChange();
  }, [state, onHeightChange]);

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    // No network call. No endpoint reuse. Real auth is Workstream A.
    setState('submitting');
    window.setTimeout(() => setState('blocked'), 400);
  }

  return (
    <form
      onSubmit={handleSubmit}
      style={{ display: 'flex', flexDirection: 'column', gap: 16 }}
    >
      {/* Email */}
      <div>
        <label htmlFor="im-signin-email" style={FIELD_LABEL}>
          Email Address
        </label>
        <div style={FIELD_WRAP}>
          <Mail size={16} strokeWidth={2.2} style={FIELD_ICON} />
          <input
            id="im-signin-email"
            type="email"
            autoComplete="email"
            required
            placeholder="you@example.com"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            style={FIELD_INPUT}
          />
        </div>
      </div>

      {/* Password */}
      <div>
        <label htmlFor="im-signin-password" style={FIELD_LABEL}>
          Password
        </label>
        <div style={FIELD_WRAP}>
          <Lock size={16} strokeWidth={2.2} style={FIELD_ICON} />
          <input
            id="im-signin-password"
            type={showPwd ? 'text' : 'password'}
            autoComplete="current-password"
            required
            placeholder="Your password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            style={{ ...FIELD_INPUT, paddingRight: 44 }}
          />
          <button
            type="button"
            aria-label={showPwd ? 'Hide password' : 'Show password'}
            onClick={() => setShowPwd((v) => !v)}
            style={{
              position: 'absolute',
              right: 10,
              display: 'inline-flex',
              alignItems: 'center',
              justifyContent: 'center',
              width: 28,
              height: 28,
              border: 'none',
              background: 'transparent',
              color: BRASS_DEEP,
              cursor: 'pointer',
              borderRadius: 6,
            }}
          >
            {showPwd ? <EyeOff size={16} /> : <Eye size={16} />}
          </button>
        </div>
      </div>

      {/* Remember + forgot */}
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          fontSize: 12.5,
        }}
      >
        <label
          style={{
            display: 'inline-flex',
            alignItems: 'center',
            gap: 8,
            color: CHARCOAL,
            cursor: 'pointer',
          }}
        >
          <input
            type="checkbox"
            checked={remember}
            onChange={(e) => setRemember(e.target.checked)}
            style={{ width: 14, height: 14, accentColor: BRASS_DEEP }}
          />
          Remember me
        </label>
        <Link
          href="/account"
          style={{ color: BRASS_DEEP, textDecoration: 'none', fontWeight: 700 }}
        >
          Forgot password?
        </Link>
      </div>

      {/* Submit */}
      <button
        type="submit"
        disabled={state === 'submitting'}
        style={{
          display: 'inline-flex',
          alignItems: 'center',
          justifyContent: 'center',
          gap: 8,
          padding: '13px 18px',
          borderRadius: 10,
          border: `1px solid ${BRASS_DEEP}`,
          background: `linear-gradient(180deg, ${BRASS} 0%, ${BRASS_DEEP} 100%)`,
          color: CHARCOAL,
          fontSize: 14,
          fontWeight: 800,
          letterSpacing: 0.5,
          textTransform: 'uppercase',
          cursor: state === 'submitting' ? 'wait' : 'pointer',
          boxShadow:
            '0 10px 24px rgba(212,160,23,0.35), 0 1px 0 rgba(255,255,255,0.5) inset',
          opacity: state === 'submitting' ? 0.7 : 1,
        }}
      >
        <LogIn size={16} strokeWidth={2.4} />
        Sign In
      </button>

      {state === 'blocked' ? (
        <div
          role="status"
          style={{
            display: 'flex',
            alignItems: 'flex-start',
            gap: 10,
            padding: '12px 14px',
            borderRadius: 10,
            border: `1px solid ${BRASS_HAIRLINE}`,
            background: 'rgba(244,200,66,0.12)',
            color: CHARCOAL,
            fontSize: 12.5,
            lineHeight: 1.45,
          }}
        >
          <AlertTriangle
            size={16}
            strokeWidth={2.2}
            color={BRASS_DEEP}
            style={{ flexShrink: 0, marginTop: 1 }}
          />
          <span>
            Real sign-in is not wired yet on this prototype. Your details
            have not been sent anywhere. The IndoniseaMade team will enable
            authentication as part of the launch preparation.
          </span>
        </div>
      ) : null}

      {/* Divider */}
      <div style={{ display: 'flex', alignItems: 'center', gap: 10, margin: '4px 0' }}>
        <span style={{ flex: 1, height: 1, background: BRASS_HAIRLINE }} />
        <span
          style={{
            fontSize: 11,
            fontWeight: 700,
            letterSpacing: 0.4,
            color: 'rgba(20,24,33,0.55)',
            textTransform: 'uppercase',
          }}
        >
          or continue with
        </span>
        <span style={{ flex: 1, height: 1, background: BRASS_HAIRLINE }} />
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 }}>
        <OAuthButton provider="google" />
        <OAuthButton provider="apple" />
      </div>
      <p style={{ margin: 0, fontSize: 11, color: 'rgba(20,24,33,0.6)', textAlign: 'center' }}>
        Social sign-in is coming soon.
      </p>

      {/* Flip link — turns the container to create-account chooser */}
      <p style={{ margin: '6px 0 0', textAlign: 'center', fontSize: 13, color: CHARCOAL }}>
        Don&rsquo;t have an account?{' '}
        <button
          type="button"
          onClick={onFlipToCreate}
          style={{
            background: 'transparent',
            border: 'none',
            padding: 0,
            color: BRASS_DEEP,
            fontWeight: 800,
            fontSize: 13,
            cursor: 'pointer',
            textDecoration: 'underline',
            textUnderlineOffset: 3,
            fontFamily: 'inherit',
          }}
        >
          Create Account
        </button>
      </p>
    </form>
  );
}

/* ─────────── create-account face ─────────── */

function CreateFace({ onFlipToSignIn }: { onFlipToSignIn: () => void }) {
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
      <div style={{ textAlign: 'center' }}>
        <h2
          style={{
            margin: 0,
            fontSize: 20,
            fontWeight: 800,
            color: CHARCOAL,
            letterSpacing: 0.2,
          }}
        >
          Create Account
        </h2>
        <p
          style={{
            margin: '4px 0 0',
            fontSize: 12.5,
            color: 'rgba(20,24,33,0.72)',
            lineHeight: 1.5,
          }}
        >
          Tell us how you want to use IndoniseaMade.
        </p>
      </div>

      <RoleCard
        href="/register/buyer"
        Icon={ShoppingBag}
        title="Register as Buyer"
        body="Source Indonesian products, factories and commercial premises. Save listings and send enquiries."
        cta="Create buyer account"
      />
      <RoleCard
        href="/register/seller"
        Icon={Factory}
        title="Register as Seller / Manufacturer"
        body="List products, run factory or OEM services, or offer business premises. Includes guided KTP verification."
        cta="Create seller account"
      />

      <p style={{ margin: '4px 0 0', textAlign: 'center', fontSize: 13, color: CHARCOAL }}>
        Already have an account?{' '}
        <button
          type="button"
          onClick={onFlipToSignIn}
          style={{
            background: 'transparent',
            border: 'none',
            padding: 0,
            color: BRASS_DEEP,
            fontWeight: 800,
            fontSize: 13,
            cursor: 'pointer',
            textDecoration: 'underline',
            textUnderlineOffset: 3,
            fontFamily: 'inherit',
          }}
        >
          Sign in
        </button>
      </p>
    </div>
  );
}

function RoleCard({
  href,
  Icon,
  title,
  body,
  cta,
}: {
  href: string;
  Icon: React.ComponentType<{ size?: number; strokeWidth?: number; color?: string }>;
  title: string;
  body: string;
  cta: string;
}) {
  return (
    <Link
      href={href}
      style={{
        display: 'flex',
        alignItems: 'flex-start',
        gap: 14,
        padding: '14px 16px',
        borderRadius: 12,
        border: `1px solid ${BRASS_HAIRLINE}`,
        background: '#FFFDF6',
        color: CHARCOAL,
        textDecoration: 'none',
        boxShadow: '0 1px 0 rgba(255,255,255,0.4) inset',
      }}
    >
      <span
        aria-hidden="true"
        style={{
          display: 'inline-flex',
          alignItems: 'center',
          justifyContent: 'center',
          width: 40,
          height: 40,
          borderRadius: '50%',
          background: BRASS,
          color: CHARCOAL,
          flexShrink: 0,
          boxShadow: `0 0 0 3px rgba(244,200,66,0.18)`,
        }}
      >
        <Icon size={20} strokeWidth={2.2} />
      </span>
      <span style={{ display: 'flex', flexDirection: 'column', gap: 3, flex: 1 }}>
        <span style={{ fontSize: 14.5, fontWeight: 800, letterSpacing: 0.2 }}>
          {title}
        </span>
        <span style={{ fontSize: 12, lineHeight: 1.5, color: 'rgba(20,24,33,0.75)' }}>
          {body}
        </span>
        <span
          style={{
            display: 'inline-flex',
            alignItems: 'center',
            gap: 6,
            marginTop: 2,
            color: BRASS_DEEP,
            fontSize: 11.5,
            fontWeight: 700,
            letterSpacing: 0.3,
            textTransform: 'uppercase',
          }}
        >
          {cta}
          <ArrowRight size={13} strokeWidth={2.4} />
        </span>
      </span>
    </Link>
  );
}

function OAuthButton({ provider }: { provider: 'google' | 'apple' }) {
  const label = provider === 'google' ? 'Google' : 'Apple';
  return (
    <button
      type="button"
      disabled
      aria-disabled="true"
      style={{
        display: 'inline-flex',
        alignItems: 'center',
        justifyContent: 'center',
        gap: 8,
        padding: '10px 12px',
        borderRadius: 10,
        border: `1px solid ${BRASS_HAIRLINE}`,
        background: CREAM,
        color: CHARCOAL,
        fontSize: 13,
        fontWeight: 700,
        letterSpacing: 0.2,
        cursor: 'not-allowed',
        opacity: 0.65,
      }}
    >
      {provider === 'google' ? <GoogleGlyph /> : <AppleGlyph />}
      Continue with {label}
    </button>
  );
}

/**
 * Google "G" brand glyph — static SVG (official 4-colour mark).
 * Used only to identify the social-sign-in option; the button itself
 * remains disabled until real OAuth is wired.
 */
function GoogleGlyph() {
  return (
    <svg
      aria-hidden="true"
      width="16"
      height="16"
      viewBox="0 0 48 48"
      xmlns="http://www.w3.org/2000/svg"
    >
      <path
        fill="#FFC107"
        d="M43.611 20.083H42V20H24v8h11.303c-1.649 4.657-6.08 8-11.303 8-6.627 0-12-5.373-12-12s5.373-12 12-12c3.059 0 5.842 1.154 7.961 3.039l5.657-5.657C34.046 6.053 29.268 4 24 4 12.955 4 4 12.955 4 24s8.955 20 20 20 20-8.955 20-20c0-1.341-.138-2.65-.389-3.917z"
      />
      <path
        fill="#FF3D00"
        d="M6.306 14.691l6.571 4.819C14.655 15.108 18.961 12 24 12c3.059 0 5.842 1.154 7.961 3.039l5.657-5.657C34.046 6.053 29.268 4 24 4 16.318 4 9.656 8.337 6.306 14.691z"
      />
      <path
        fill="#4CAF50"
        d="M24 44c5.166 0 9.86-1.977 13.409-5.192l-6.19-5.238C29.211 35.091 26.715 36 24 36c-5.202 0-9.619-3.317-11.283-7.946l-6.522 5.025C9.505 39.556 16.227 44 24 44z"
      />
      <path
        fill="#1976D2"
        d="M43.611 20.083H42V20H24v8h11.303c-.792 2.237-2.231 4.166-4.087 5.571.001-.001.002-.001.003-.002l6.19 5.238C36.971 39.205 44 34 44 24c0-1.341-.138-2.65-.389-3.917z"
      />
    </svg>
  );
}

/**
 * Apple logo glyph — static SVG. Rendered in CHARCOAL so it matches the
 * brass/cream card styling. Disabled until real OAuth is wired.
 */
function AppleGlyph() {
  return (
    <svg
      aria-hidden="true"
      width="14"
      height="16"
      viewBox="0 0 384 512"
      xmlns="http://www.w3.org/2000/svg"
      fill={CHARCOAL}
    >
      <path d="M318.7 268.7c-.2-36.7 16.4-64.4 50-84.8-18.8-26.9-47.2-41.7-84.7-44.6-35.5-2.8-74.3 20.7-88.5 20.7-15 0-49.4-19.7-76.4-19.7C63.3 141.2 4 184.8 4 273.5q0 39.3 14.4 81.2c12.8 36.7 59 126.7 107.2 125.2 25.2-.6 43-17.9 75.8-17.9 31.8 0 48.3 17.9 76.4 17.9 48.6-.7 90.4-82.5 102.6-119.3-65.2-30.7-61.7-90-61.7-91.9zM256.6 102c21.5-25.5 19.6-48.7 19-57C235.1 47.3 212.7 61.2 200 78.3c-13.9 18.3-22.1 41-20.4 65.5 23.8 1.4 46.1-10.1 77-41.8z" />
    </svg>
  );
}
