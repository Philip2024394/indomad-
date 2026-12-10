import { LandingHeader } from '@/components/landing/header';
import { LandingHero } from '@/components/landing/hero';
import { SearchCard } from '@/components/landing/search-card';
import { ValueProps } from '@/components/landing/value-props';
import { FooterNav } from '@/components/landing/footer-nav';

export default function HomePage() {
  return (
    <main className="relative flex min-h-dvh flex-col bg-brand-navy pb-16">
      <LandingHeader />
      <LandingHero />
      <SearchCard />
      <ValueProps />
      <FooterNav />
    </main>
  );
}
