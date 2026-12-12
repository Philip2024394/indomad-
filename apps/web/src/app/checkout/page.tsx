// src/app/checkout/page.tsx
//
// Server shell for the enquiry checkout. Collects buyer name, email,
// contact number with country-code prefix, and shipping address. NO
// payment capture — submission routes through /api/cart-enquiry-submit
// which stores the enquiry for a human researcher to action.

import type { Metadata } from 'next';
import { LandingHeader } from '@/components/landing/header';
import { getLocale } from '@/i18n/get-locale';
import { CheckoutClient } from './_checkout-client';

export const dynamic = 'force-dynamic';

export const metadata: Metadata = {
  title: 'Checkout · IndonesianMade',
  description:
    'Submit the items in your sourcing cart to the IndonesianMade research team. No payment is captured.',
  robots: { index: false, follow: false },
};

export default async function CheckoutPage() {
  const locale = await getLocale();
  const narrowed: 'en' | 'id' = locale === 'id' ? 'id' : 'en';
  return (
    <main className="relative flex min-h-dvh flex-col bg-brand-navy pb-24">
      <LandingHeader />
      <div className="relative z-10 mx-auto w-full max-w-container px-4 pt-24 sm:pt-28">
        <h1 className="text-2xl font-black text-brand-cream">Checkout</h1>
        <p className="mt-2 text-sm text-brand-cream/70">
          We submit this as a sourcing enquiry — no payment is taken. The
          supplier confirms availability, lead-time and price arrangements
          before anything proceeds.
        </p>
      </div>
      <CheckoutClient locale={narrowed} />
    </main>
  );
}
