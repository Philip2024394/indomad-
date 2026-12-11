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
export const metadata: Metadata = {
  title: 'Who We Are \u00B7 IndonesianMade',
  description:
    'The people behind IndonesianMade. European manufacturing background, more than 15 years of practical experience, continued involvement in factory investment and local Indonesian representation.',
};

export default function WhoWeArePage() {
  return (
    <main className="relative isolate flex min-h-dvh flex-col bg-black pb-24">
      {/* Uniform page-level hero backdrop (h-[90vh] + fade-to-black). */}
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
      </div>
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 top-0 z-0 h-[90vh] bg-gradient-to-b from-transparent via-transparent via-70% to-black"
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
