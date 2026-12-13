import type { Metadata } from 'next';
import Image from 'next/image';
import { LandingHeader } from '@/components/landing/header';
import { LandingHero } from '@/components/landing/hero';
import { LandingHeroPlane } from '@/components/landing/hero-plane';
import { ProductRotator } from '@/components/home/product-rotator';
import { FactoryRotator } from '@/components/home/factory-rotator';
import { ThreeChoicePanel } from '@/components/landing/three-choice-panel';
import { FooterNav } from '@/components/landing/footer-nav';
import { getLocale } from '@/i18n/get-locale';
import { createTranslator } from '@/i18n/translate';
import { buildPageMetadata } from '@/lib/seo';

export async function generateMetadata(): Promise<Metadata> {
  const locale = await getLocale();
  const t = createTranslator(locale);
  return buildPageMetadata({
    path: '/',
    title: t('pages.home.title'),
    description: t('pages.home.description'),
    locale,
  });
}

export default async function HomePage() {
  const rawLocale = await getLocale();
  const locale: 'en' | 'id' = rawLocale === 'id' ? 'id' : 'en';
  return (
    <main className="relative isolate flex min-h-dvh flex-col bg-white pb-24">
      {/* Top-of-page backdrop photograph — anchors to the very top of the
          page behind the header + hero, then fades into white as the page
          continues. 2026-12-13 M white flip. */}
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
        {/* Soft top wash — keeps the gold + white marketing stack legible
            at the top of the image, then fades out so the photo reads
            naturally lower down. */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 bg-gradient-to-b from-black/25 via-transparent to-transparent"
        />
        {/* Fnew75 — landing-hero cargo-aircraft flyover. */}
        <LandingHeroPlane />
      </div>
      {/* Bottom-fade gradient — blends the photograph into the white page
          background so there's no hard seam between the hero image and the
          sections below. */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 top-0 z-0 h-[90vh] bg-gradient-to-b from-transparent via-transparent via-70% to-white"
      />

      <LandingHeader />
      <LandingHero />
      <ProductRotator locale={locale} />
      <FactoryRotator />
      {/* PropertyRotator removed 2026-12-14 — IndoniseaMade no longer
          offers commercial property listings. */}
      <ThreeChoicePanel />
      <FooterNav />
    </main>
  );
}
