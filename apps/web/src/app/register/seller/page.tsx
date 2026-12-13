import type { Metadata } from 'next';
import { LandingHeader } from '@/components/landing/header';
import { LandingBackdrop } from '@/components/landing/landing-backdrop';
import { FooterNav } from '@/components/landing/footer-nav';
import { getLocale } from '@/i18n/get-locale';
import { buildPageMetadata } from '@/lib/seo';
import { SellerRegistrationWizard } from './_seller-wizard';

export async function generateMetadata(): Promise<Metadata> {
  const locale = await getLocale();
  return buildPageMetadata({
    path: '/register/seller',
    title: 'Create a seller account — IndonesianMade',
    description:
      'Register as a seller to list Indonesian products, a factory or property. Seller classification and manufacturer vs reseller distinction are captured at sign-up so the directory stays honest.',
    locale,
  });
}

export default async function SellerRegisterPage() {
  return (
    <main className="relative isolate flex min-h-dvh flex-col bg-black pb-24">
      <LandingBackdrop />
      <LandingHeader />
      <SellerRegistrationWizard />
      <FooterNav />
    </main>
  );
}
