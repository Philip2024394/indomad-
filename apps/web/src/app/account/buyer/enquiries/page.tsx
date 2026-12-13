import type { Metadata } from 'next';
import { LandingHeader } from '@/components/landing/header';
import { FooterNav } from '@/components/landing/footer-nav';
import { BuyerEnquiriesClient } from './_buyer-enquiries-client';

export const metadata: Metadata = {
  title: 'My enquiries · IndonesianMade',
  description:
    'Enquiries you have sent to sellers and to IndonesianMade HQ.',
  robots: { index: false, follow: false },
};

export default function BuyerEnquiriesPage() {
  return (
    <main className="relative flex min-h-dvh flex-col bg-brand-navy pb-24">
      <LandingHeader />
      <BuyerEnquiriesClient />
      <FooterNav />
    </main>
  );
}
