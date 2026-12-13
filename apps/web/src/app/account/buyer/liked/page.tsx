import type { Metadata } from 'next';
import { LandingHeader } from '@/components/landing/header';
import { FooterNav } from '@/components/landing/footer-nav';
import { BuyerLikedClient } from './_buyer-liked-client';

export const metadata: Metadata = {
  title: 'Liked listings · IndonesianMade',
  description:
    'Products, factories and property you have liked. Likes are visible to the seller and to HQ.',
  robots: { index: false, follow: false },
};

export default function LikedListingsPage() {
  return (
    <main className="relative flex min-h-dvh flex-col bg-brand-navy pb-24">
      <LandingHeader />
      <BuyerLikedClient />
      <FooterNav />
    </main>
  );
}
