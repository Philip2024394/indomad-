import type { Metadata } from 'next';
import Link from 'next/link';
import { ShoppingBag, Factory, ArrowRight } from 'lucide-react';
import { TropicalShell, TROPICAL_PALETTE } from '@/components/auth/tropical-shell';

/**
 * `/create-account` — chooser page between buyer and seller registration.
 * Routes into the existing wizards at `/register/buyer` and
 * `/register/seller`. Design uses the shared `TropicalShell` so it
 * continues visually from the sign-in page (owner reference 2026-12-13 D).
 */

export const metadata: Metadata = {
  title: 'Create account · IndoniseaMade',
  description:
    'Create a buyer or seller account on IndoniseaMade to source Indonesian products, factories, and business premises.',
  robots: { index: false, follow: false },
};

const { BRASS, BRASS_DEEP, BRASS_HAIRLINE, CHARCOAL } = TROPICAL_PALETTE;

export default function CreateAccountPage() {
  return (
    <TropicalShell
      heroTitle="Create Account"
      heroSubtitle="Join IndoniseaMade — tell us how you want to use the marketplace"
      cardMaxWidth={520}
    >
      <div
        style={{
          display: 'flex',
          flexDirection: 'column',
          gap: 14,
          fontFamily: 'Arial, Helvetica, system-ui, sans-serif',
        }}
      >
        <ChoiceCard
          href="/register/buyer"
          Icon={ShoppingBag}
          title="I am a Buyer"
          body="Source Indonesian products, factories, and commercial premises. Save listings and send enquiries to verified suppliers."
          cta="Create buyer account"
        />
        <ChoiceCard
          href="/register/seller"
          Icon={Factory}
          title="I am a Seller or Manufacturer"
          body="List Indonesian products, run factory or OEM services, or offer business premises. Includes guided KTP verification."
          cta="Create seller account"
        />

        <div
          style={{
            marginTop: 6,
            paddingTop: 14,
            borderTop: `1px solid ${BRASS_HAIRLINE}`,
            textAlign: 'center',
            fontSize: 13,
            color: CHARCOAL,
          }}
        >
          Already have an account?{' '}
          <Link
            href="/sign-in"
            style={{
              color: BRASS_DEEP,
              fontWeight: 800,
              textDecoration: 'none',
            }}
          >
            Sign in
          </Link>
        </div>
      </div>
    </TropicalShell>
  );
}

function ChoiceCard({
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
        padding: '16px 18px',
        borderRadius: 12,
        border: `1px solid ${BRASS_HAIRLINE}`,
        background: '#FFFDF6',
        color: CHARCOAL,
        textDecoration: 'none',
        transition: 'transform 120ms ease, box-shadow 120ms ease, border-color 120ms ease',
        boxShadow: '0 1px 0 rgba(255,255,255,0.4) inset',
      }}
    >
      <span
        aria-hidden="true"
        style={{
          display: 'inline-flex',
          alignItems: 'center',
          justifyContent: 'center',
          width: 44,
          height: 44,
          borderRadius: '50%',
          background: BRASS,
          color: CHARCOAL,
          flexShrink: 0,
          boxShadow: `0 0 0 3px rgba(244,200,66,0.18)`,
        }}
      >
        <Icon size={22} strokeWidth={2.2} />
      </span>
      <span style={{ display: 'flex', flexDirection: 'column', gap: 4, flex: 1 }}>
        <span
          style={{
            fontSize: 15,
            fontWeight: 800,
            letterSpacing: 0.2,
          }}
        >
          {title}
        </span>
        <span style={{ fontSize: 12.5, lineHeight: 1.5, color: 'rgba(20,24,33,0.75)' }}>
          {body}
        </span>
        <span
          style={{
            display: 'inline-flex',
            alignItems: 'center',
            gap: 6,
            marginTop: 6,
            color: BRASS_DEEP,
            fontSize: 12,
            fontWeight: 700,
            letterSpacing: 0.3,
            textTransform: 'uppercase',
          }}
        >
          {cta}
          <ArrowRight size={14} strokeWidth={2.4} />
        </span>
      </span>
    </Link>
  );
}

