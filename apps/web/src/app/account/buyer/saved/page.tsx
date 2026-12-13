import type { Metadata } from 'next';
import { LandingHeader } from '@/components/landing/header';
import { FooterNav } from '@/components/landing/footer-nav';
import { BuyerSavedClient } from './_buyer-saved-client';

export const metadata: Metadata = {
  title: 'Saved listings · IndonesianMade',
  description:
    'Products, factories and property you have saved. Backed by the IndonesianMade marketplace database.',
  robots: { index: false, follow: false },
};

export default function SavedListingsPage() {
  return (
    <main className="relative flex min-h-dvh flex-col bg-brand-navy pb-24">
      <LandingHeader />
      <BuyerSavedClient />
      <FooterNav />
    </main>
  );
}
