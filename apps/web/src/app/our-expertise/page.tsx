import type { Metadata } from 'next';
import Image from 'next/image';
import { LandingHeader } from '@/components/landing/header';
import { FooterNav } from '@/components/landing/footer-nav';
import { OurExpertiseHero } from '@/components/our-expertise/hero';
import { OpeningPrinciple } from '@/components/our-expertise/opening-principle';
import { SpecialistExpertise } from '@/components/our-expertise/specialist-expertise';
import { AdditionalSectors } from '@/components/our-expertise/additional-sectors';
import { ProfessionalNetwork } from '@/components/our-expertise/professional-network';
import { Commitments } from '@/components/our-expertise/commitments';
import { TeamDirectory } from '@/components/our-expertise/team-directory';
import { OurExpertiseClosing } from '@/components/our-expertise/closing-cta';
import { JsonLd } from '@/components/seo/json-ld';
import { getLocale } from '@/i18n/get-locale';
import { createTranslator } from '@/i18n/translate';
import { breadcrumbJsonLd, buildPageMetadata } from '@/lib/seo';

/**
 * Our Expertise & Professional Team page.
 *
 * Positions IndonesianMade as a specialist sourcing organisation with
 * named professional capabilities, not a generic agent forwarding supplier
 * quotes. Honours the brief&rsquo;s positioning constraints:
 *  - No "best in Indonesia" superlative.
 *  - 25-year joinery experience is prominent but tied to the discipline.
 *  - Named team directory is placeholder-only until each profile is
 *    verified.
 *  - All real photographs are admin-upload slots rather than fabricated
 *    stock imagery.
 */
export async function generateMetadata(): Promise<Metadata> {
  const locale = await getLocale();
  const t = createTranslator(locale);
  return buildPageMetadata({
    path: '/our-expertise',
    title: t('pages.ourExpertise.title'),
    description: t('pages.ourExpertise.description'),
    locale,
  });
}

export default async function OurExpertisePage() {
  const locale = await getLocale();
  const t = createTranslator(locale);
  const breadcrumbs = breadcrumbJsonLd([
    { name: t('nav.home.label'), path: '/' },
    { name: t('nav.ourExpertise.label'), path: '/our-expertise' },
  ]);
  return (
    <main className="relative isolate flex min-h-dvh flex-col bg-white pb-24 text-neutral-900">
      <JsonLd data={breadcrumbs} />
      {/* Top-of-page backdrop — "Indonesian Industry Expertise at Sunset".
          Uniform `h-[90vh]` height across every page-level hero so the
          fade-to-white lands at the same place on every page. */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 top-0 z-0 h-[90vh] overflow-hidden bg-white"
      >
        <Image
          src="/brand/our-expertise-bg.png"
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
      <OurExpertiseHero />
      <OpeningPrinciple />
      <SpecialistExpertise />
      <AdditionalSectors />
      <ProfessionalNetwork />
      <Commitments />
      <TeamDirectory />
      <OurExpertiseClosing />
      <FooterNav />
    </main>
  );
}
