import Image from 'next/image';
import { LandingHeader } from '@/components/landing/header';
import { LandingHero } from '@/components/landing/hero';
import { SearchCard } from '@/components/landing/search-card';
import { FooterNav } from '@/components/landing/footer-nav';

export default function HomePage() {
  return (
    <main className="relative isolate flex min-h-dvh flex-col pb-24">
      {/* Full-app-height backdrop photograph — stretches from top of the main
          (behind the header) down to the bottom (behind the footer nav).
          `isolate` on <main> creates a stacking context so z-index works as
          intended; bg colour is on the backdrop fallback, not <main>. */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 z-0 overflow-hidden bg-brand-navy"
      >
        <Image
          src="/brand/hero-bg.png"
          alt=""
          role="presentation"
          fill
          priority
          sizes="100vw"
          className="object-cover object-center"
        />
      </div>

      <LandingHeader />
      <LandingHero />
      <SearchCard />
      <FooterNav />
    </main>
  );
}
