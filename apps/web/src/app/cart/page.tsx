// src/app/cart/page.tsx
//
// Server shell for the enquiry cart. The cart itself lives in
// localStorage so the heavy lifting is on the client — this file is a
// thin wrapper that reads the active locale, sets noindex metadata,
// renders the shared LandingHeader + brand-navy canvas, and mounts the
// client cart UI.

import type { Metadata } from 'next';
import { LandingHeader } from '@/components/landing/header';
import { getLocale } from '@/i18n/get-locale';
import { CartPageClient } from './_cart-client';

export const dynamic = 'force-dynamic';

export const metadata: Metadata = {
  title: 'Your sourcing cart · IndonesianMade',
  description:
    'Review every item you have added to your IndonesianMade sourcing enquiry before submitting it to our supplier research team.',
  robots: { index: false, follow: false },
};

export default async function CartPage() {
  const locale = await getLocale();
  const narrowed: 'en' | 'id' = locale === 'id' ? 'id' : 'en';
  return (
    <main className="relative flex min-h-dvh flex-col bg-brand-navy pb-24">
      <LandingHeader />
      <div className="relative z-10 mx-auto w-full max-w-container px-4 pt-24 sm:pt-28">
        <h1 className="text-2xl font-black text-brand-cream">Your sourcing cart</h1>
        <p className="mt-2 text-sm text-brand-cream/70">
          Review your selections, then continue to checkout to submit them as a
          single sourcing enquiry. No payment is captured and no order is
          placed until the supplier confirms availability.
        </p>
      </div>
      <CartPageClient locale={narrowed} />
    </main>
  );
}
