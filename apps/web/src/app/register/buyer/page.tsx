import type { Metadata } from 'next';
import { LandingHeader } from '@/components/landing/header';
import { LandingBackdrop } from '@/components/landing/landing-backdrop';
import { FooterNav } from '@/components/landing/footer-nav';
import { getLocale } from '@/i18n/get-locale';
import { buildPageMetadata } from '@/lib/seo';
import { BuyerRegistrationWizard } from './_buyer-wizard';

export async function generateMetadata(): Promise<Metadata> {
  const locale = await getLocale();
  return buildPageMetadata({
    path: '/register/buyer',
    title: 'Create a buyer account — IndonesianMade',
    description:
      'Register as a buyer to save Indonesian products, factories and property and to send enquiries. Full business details are collected later at point-of-need, not at account creation.',
    locale,
  });
}

export default async function BuyerRegisterPage() {
  return (
    <main className="relative isolate flex min-h-dvh flex-col bg-black pb-24">
      <LandingBackdrop />
      <LandingHeader />
      <BuyerRegistrationWizard />
      <FooterNav />
    </main>
  );
}
