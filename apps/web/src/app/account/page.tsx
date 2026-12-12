import type { Metadata } from 'next';
import { LandingHeader } from '@/components/landing/header';
import { FooterNav } from '@/components/landing/footer-nav';
import { getLocale } from '@/i18n/get-locale';
import { buildPageMetadata } from '@/lib/seo';
import { AccountClient } from './_account-client';

export async function generateMetadata(): Promise<Metadata> {
  const locale = await getLocale();
  return buildPageMetadata({
    path: '/account',
    title: 'My account — IndonesianMade',
    description:
      'Buyer and seller dashboard. One identity, switchable roles. View your profile, verification status and listings.',
    locale,
  });
}

export default async function AccountPage() {
  return (
    <main className="relative flex min-h-dvh flex-col bg-brand-navy pb-24">
      <LandingHeader />
      <AccountClient />
      <FooterNav />
    </main>
  );
}
