// src/app/cart/page.tsx
//
// Server shell for the enquiry cart. The cart itself lives in
// localStorage so the heavy lifting is on the client — this file is a
// thin wrapper that reads the active locale, sets noindex metadata,
// renders the shared LandingHeader + brand-navy canvas, and mounts the
// client cart UI.

import type { Metadata } from 'next';
import { ShoppingCart } from 'lucide-react';
import { LandingHeader } from '@/components/landing/header';
import { getLocale } from '@/i18n/get-locale';
import {
  getPublicMarqueeItems,
  getPurchaseEligibleProductIds,
} from '@/lib/im-cart/public-marquee';
import { CartPageClient } from './_cart-client';

export const dynamic = 'force-dynamic';

export const metadata: Metadata = {
  title: 'Your Selected Products · IndonesianMade',
  description:
    'Review the products you are interested in sourcing from Indonesia and submit them together in one enquiry.',
  robots: { index: false, follow: false },
};

export default async function CartPage() {
  const locale = await getLocale();
  const narrowed: 'en' | 'id' = locale === 'id' ? 'id' : 'en';
  // Server-only accessors — both derived from the publication-gated
  // `getPublicProducts()`. The client bundle no longer embeds the full
  // mock catalogue. Owner directive 2026-12-14 Phase 2C.2.
  const directoryItems = getPublicMarqueeItems();
  const purchaseEligibleIds = getPurchaseEligibleProductIds();
  return (
    <main className="relative flex min-h-dvh flex-col bg-white pb-24">
      <LandingHeader />
      <div className="relative z-10 mx-auto w-full max-w-container px-4 pt-24 sm:pt-28">
        <div className="flex items-start gap-3">
          <span
            aria-hidden="true"
            className="inline-flex h-12 w-12 flex-none items-center justify-center rounded-full bg-brand-gold/15 ring-1 ring-brand-gold/40"
          >
            <ShoppingCart className="h-6 w-6 text-brand-gold" />
          </span>
          <h1 className="text-2xl font-black leading-tight text-brand-cream">
            Your Selected Products
          </h1>
        </div>
        <p className="mt-4 text-sm leading-relaxed text-brand-cream/80">
          Review the products you are interested in sourcing from Indonesia.
          When you&apos;re ready, submit your selections together in one
          enquiry and our team will help coordinate the next steps with the
          relevant suppliers.
        </p>
        <p className="mt-3 text-sm leading-relaxed text-brand-cream/70">
          No payment is taken and no purchase is confirmed at this stage.
          Product availability, pricing and order details will be confirmed
          before you proceed.
        </p>
      </div>
      <CartPageClient
        locale={narrowed}
        directoryItems={directoryItems}
        purchaseEligibleIds={purchaseEligibleIds}
      />
    </main>
  );
}
