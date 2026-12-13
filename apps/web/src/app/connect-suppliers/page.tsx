import type { Metadata } from 'next';
import Link from 'next/link';
import { LandingHeader } from '@/components/landing/header';
import { FooterNav } from '@/components/landing/footer-nav';
import { JsonLd } from '@/components/seo/json-ld';
import { getLocale } from '@/i18n/get-locale';
import { createTranslator } from '@/i18n/translate';
import { breadcrumbJsonLd, buildPageMetadata } from '@/lib/seo';

export async function generateMetadata(): Promise<Metadata> {
  const locale = await getLocale();
  const t = createTranslator(locale);
  return buildPageMetadata({
    path: '/connect-suppliers',
    title: t('pages.connectSuppliers.title'),
    description: t('pages.connectSuppliers.description'),
    locale,
  });
}

export default async function ConnectSuppliersPage() {
  const locale = await getLocale();
  const t = createTranslator(locale);
  const breadcrumbs = breadcrumbJsonLd([
    { name: t('nav.home.label'), path: '/' },
    { name: t('footerNav.connectSuppliers'), path: '/connect-suppliers' },
  ]);
  return (
    <main className="relative flex min-h-dvh flex-col bg-white pb-24 text-neutral-900">
      <JsonLd data={breadcrumbs} />
      <LandingHeader />
      <section className="mx-auto w-full max-w-container px-4 py-8">
        <h1 className="text-xl font-semibold text-brand-gold">Connect Suppliers</h1>
        <p className="mt-2 text-sm text-neutral-700">
          Supplier contact details are released only after you accept the buyer consent panel. No
          contact information is shown in this preview.
        </p>
        <p className="mt-4 rounded-md border border-neutral-200 bg-neutral-50 p-3 text-xs text-neutral-600">
          Placeholder page. The §6.F consent-gated supplier introduction flow is a Phase 1
          deliverable and is not implemented in this local foundation.
        </p>
        <Link
          href="/"
          className="mt-6 inline-flex rounded-md bg-brand-gold px-4 py-2 text-sm font-semibold text-brand-navy"
        >
          Back to home
        </Link>
      </section>
      <FooterNav />
    </main>
  );
}
