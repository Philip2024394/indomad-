import type { Metadata } from 'next';
import { LandingHeader } from '@/components/landing/header';
import { FooterNav } from '@/components/landing/footer-nav';
import { CreateListingClient } from './_create-listing-client';

export const metadata: Metadata = {
  title: 'New listing · IndonesianMade',
  description:
    'Create a product listing in the local demo seller flow. Not visible to real buyers.',
  robots: { index: false, follow: false },
};

export default function NewSellerListingPage() {
  return (
    <main className="relative flex min-h-dvh flex-col bg-brand-navy pb-24">
      <LandingHeader />
      <CreateListingClient />
      <FooterNav />
    </main>
  );
}
