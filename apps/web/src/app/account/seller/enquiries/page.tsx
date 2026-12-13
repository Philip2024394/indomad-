import type { Metadata } from 'next';
import { LandingHeader } from '@/components/landing/header';
import { FooterNav } from '@/components/landing/footer-nav';
import { SellerEnquiriesClient } from './_seller-enquiries-client';

export const metadata: Metadata = {
  title: 'Enquiries received · IndonesianMade',
  description:
    'Buyer enquiries on listings you own.',
  robots: { index: false, follow: false },
};

export default function SellerEnquiriesPage() {
  return (
    <main className="relative flex min-h-dvh flex-col bg-brand-navy pb-24">
      <LandingHeader />
      <SellerEnquiriesClient />
      <FooterNav />
    </main>
  );
}
