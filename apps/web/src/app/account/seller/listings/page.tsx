import type { Metadata } from 'next';
import { LandingHeader } from '@/components/landing/header';
import { FooterNav } from '@/components/landing/footer-nav';
import { SellerListingsClient } from './_seller-listings-client';

export const metadata: Metadata = {
  title: 'My listings · IndonesianMade',
  description:
    'Product listings you have created on IndonesianMade.',
  robots: { index: false, follow: false },
};

export default function SellerListingsPage() {
  return (
    <main className="relative flex min-h-dvh flex-col bg-brand-navy pb-24">
      <LandingHeader />
      <SellerListingsClient />
      <FooterNav />
    </main>
  );
}
