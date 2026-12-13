import type { Metadata } from 'next';
import Image from 'next/image';
import { LandingHeader } from '@/components/landing/header';
import { FooterNav } from '@/components/landing/footer-nav';
import { WhoWeAreHero } from '@/components/who-we-are/hero';
import { WhoWeAreFounder } from '@/components/who-we-are/founder';
import { WhoWeAreTeam } from '@/components/who-we-are/team';
import { WhoWeAreHowWeWork } from '@/components/who-we-are/how-we-work';
import { WhoWeAreManufacturing } from '@/components/who-we-are/manufacturing-experience';
import { WhoWeAreClosing } from '@/components/who-we-are/closing-cta';
import { JsonLd } from '@/components/seo/json-ld';
import { getLocale } from '@/i18n/get-locale';
import { createTranslator } from '@/i18n/translate';
import { breadcrumbJsonLd, buildPageMetadata } from '@/lib/seo';

/**
 * Who We Are page.
 *
 * Owner brief 2026-12-11: international buyers are placing trust in
 * people as much as orders. The page answers four buyer questions —
 * who is responsible, who represents interests in Indonesia, does the
 * team understand manufacturing, who to contact if something goes
 * wrong — through four sections: Founder, Team, How We Work,
 * Manufacturing Experience.
 *
 * Positioning constraints honoured:
 *  - No fabricated stock portraits of "staff" — ImageSlot placeholders
 *    document the exact photograph the admin must supply.
 *  - 15+ years of manufacturing experience + European background + local
 *    Indonesian representation named as the differentiator; no
 *    superlative ("best in Indonesia") claim is made.
 *  - Factory investment described as "continued involvement" and left
 *    to the owner to specify precisely at publication.
 *  - Process section describes how milestones and delays are handled,
 *    not a promise of perfect delivery.
 */
export async function generateMetadata(): Promise<Metadata> {
  const locale = await getLocale();
  const t = createTranslator(locale);
  return buildPageMetadata({
    path: '/who-we-are',
    title: t('pages.whoWeAre.title'),
    description: t('pages.whoWeAre.description'),
    locale,
  });
}

export default async function WhoWeArePage() {
  const locale = await getLocale();
  const t = createTranslator(locale);
  const breadcrumbs = breadcrumbJsonLd([
    { name: t('nav.home.label'), path: '/' },
    { name: t('nav.whoWeAre.label'), path: '/who-we-are' },
  ]);
  return (
    <main className="relative isolate flex min-h-dvh flex-col bg-white pb-24 text-neutral-900">
      <JsonLd data={breadcrumbs} />
      {/* Uniform page-level hero backdrop (h-[90vh] + fade-to-white). */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 top-0 z-0 h-[90vh] overflow-hidden bg-white"
      >
        <Image
          src="/brand/hero-bg.png"
          alt=""
          role="presentation"
          fill
          priority
          sizes="100vw"
          className="object-cover object-top"
        />
      </div>
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 top-0 z-0 h-[90vh] bg-gradient-to-b from-transparent via-transparent via-70% to-white"
      />

      <LandingHeader />
      <WhoWeAreHero />
      <WhoWeAreFounder />
      <WhoWeAreTeam />
      <WhoWeAreHowWeWork />
      <WhoWeAreManufacturing />
      <WhoWeAreClosing />
      <FooterNav />
    </main>
  );
}
