import type { Metadata } from 'next';
import Image from 'next/image';
import { LandingHeader } from '@/components/landing/header';
import { FooterNav } from '@/components/landing/footer-nav';
import { WhoWeServeHero } from '@/components/who-we-serve/hero';
import { TreeAnalogy } from '@/components/who-we-serve/tree-analogy';
import { CustomerTypes } from '@/components/who-we-serve/customer-types';
import { OrderSizes } from '@/components/who-we-serve/order-sizes';
import { DirectCommunication } from '@/components/who-we-serve/direct-communication';
import { GrowTogether } from '@/components/who-we-serve/grow-together';
import { WhoWeServeClosing } from '@/components/who-we-serve/closing-cta';
import { JsonLd } from '@/components/seo/json-ld';
import { getLocale } from '@/i18n/get-locale';
import { createTranslator } from '@/i18n/translate';
import { breadcrumbJsonLd, buildPageMetadata } from '@/lib/seo';

/**
 * "Who Is IndonesianMade For?" page.
 *
 * Preservation rules (Founder, stated verbatim):
 *   1. Never make small buyers feel unimportant. A &pound;30 sample
 *      enquiry deserves professional communication just as much as a
 *      &pound;30,000 container order.
 *   2. Make direct expertise a selling point. Customers should
 *      understand they can speak with people who understand the
 *      product, its finish and manufacturing requirements, rather than
 *      simply dealing with a sales intermediary.
 *   3. Make the tree analogy central to the page.
 *
 * Favourite closing line (Founder): "You bring the ambition. We help
 * you establish the foundations."
 */
export async function generateMetadata(): Promise<Metadata> {
  const locale = await getLocale();
  const t = createTranslator(locale);
  return buildPageMetadata({
    path: '/who-we-serve',
    title: t('pages.whoWeServe.title'),
    description: t('pages.whoWeServe.description'),
    locale,
  });
}

export default async function WhoWeServePage() {
  const locale = await getLocale();
  const t = createTranslator(locale);
  const breadcrumbs = breadcrumbJsonLd([
    { name: t('nav.home.label'), path: '/' },
    { name: t('nav.whoWeServe.label'), path: '/who-we-serve' },
  ]);
  return (
    <main className="relative isolate flex min-h-dvh flex-col bg-white pb-24 text-neutral-900">
      <JsonLd data={breadcrumbs} />
      {/* Top-of-page backdrop — "Sunset Port Logistics and Travel Goods".
          Uniform `h-[90vh]` height across every page-level hero so the
          fade-to-white lands at the same place on every page. */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 top-0 z-0 h-[90vh] overflow-hidden bg-white"
      >
        <Image
          src="/brand/who-we-serve-bg.png"
          alt=""
          role="presentation"
          fill
          priority
          sizes="100vw"
          className="object-cover object-top"
        />
      </div>
      {/* Bottom-fade gradient — same `h-[90vh]` box so the photograph
          blends into the white page background at the uniform page-hero
          boundary. */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 top-0 z-0 h-[90vh] bg-gradient-to-b from-transparent via-transparent via-70% to-white"
      />

      <LandingHeader />
      <WhoWeServeHero />
      <TreeAnalogy />
      <CustomerTypes />
      <OrderSizes />
      <DirectCommunication />
      <GrowTogether />
      <WhoWeServeClosing />
      <FooterNav />
    </main>
  );
}
