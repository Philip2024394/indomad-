import type { Metadata } from 'next';
import Image from 'next/image';
import { LandingHeader } from '@/components/landing/header';
import { LandingHero } from '@/components/landing/hero';
import { LandingHeroPlane } from '@/components/landing/hero-plane';
import { ProductRotator } from '@/components/home/product-rotator';
import { FactoryRotator } from '@/components/home/factory-rotator';
import { PropertyRotator } from '@/components/home/property-rotator';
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
    <main className="relative isolate flex min-h-dvh flex-col bg-black pb-24">
      {/* Top-of-page backdrop photograph — anchors to the very top of the
          page behind the header + hero, then fades into pure black as the
          page continues. Below the fade, the <main>'s black background
          carries through to the footer nav. */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 top-0 z-0 h-[90vh] overflow-hidden bg-black"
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
        {/* Full-image-height shade overlay — darkens the entire 90vh
            backdrop photograph so the gold + white marketing stack reads
            clearly over any part of the image, not just the hero text
            region. Gradient-br keeps the top-left strongest (where the
            headline sits) and lets the lower-right of the image stay
            more visible. */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 bg-gradient-to-br from-black/70 via-black/40 to-black/10"
        />
        {/* Fnew75 — landing-hero cargo-aircraft flyover. Clipped to this
            90vh overflow-hidden wrapper so it cannot introduce horizontal
            page scroll. Sits behind hero text (z-10) and header (z-30);
            z-index: 1 in its own CSS keeps it above the shade overlay. */}
        <LandingHeroPlane />
      </div>
      {/* Bottom-fade gradient — blends the photograph into the black page
          background so there's no hard seam between the hero image and the
          sections below. */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 top-0 z-0 h-[90vh] bg-gradient-to-b from-transparent via-transparent via-70% to-black"
      />

      <LandingHeader />
      <LandingHero />
      <ProductRotator locale={locale} />
      <FactoryRotator />
      <PropertyRotator />
      <ThreeChoicePanel />
      <FooterNav />
    </main>
  );
}
