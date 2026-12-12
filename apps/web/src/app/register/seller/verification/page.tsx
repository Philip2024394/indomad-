import type { Metadata } from 'next';
import { LandingHeader } from '@/components/landing/header';
import { FooterNav } from '@/components/landing/footer-nav';
import { getLocale } from '@/i18n/get-locale';
import { buildPageMetadata } from '@/lib/seo';
import { SellerVerificationClient } from './_verification-client';

export async function generateMetadata(): Promise<Metadata> {
  const locale = await getLocale();
  return buildPageMetadata({
    path: '/register/seller/verification',
    title: 'Seller identity verification — IndonesianMade',
    description:
      'Upload your KTP or identity document so IndonesiaMade admin can verify your seller account. Documents are private, reviewed manually, and never shown publicly.',
    locale,
  });
}

export default async function SellerVerificationPage() {
  return (
    <main className="relative flex min-h-dvh flex-col bg-brand-navy pb-24">
      <LandingHeader />
      <SellerVerificationClient />
      <FooterNav />
    </main>
  );
}
