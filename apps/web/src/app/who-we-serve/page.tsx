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
export const metadata: Metadata = {
  title: 'Who Is IndonesianMade For? \u00B7 From Your First Sample to Your Next 40-Foot Container',
  description:
    'IndonesianMade welcomes individual buyers, entrepreneurs, marketplace sellers, independent retailers, established importers and OEM manufacturers. Every order size receives the same professional attention.',
};

export default function WhoWeServePage() {
  return (
    <main className="relative isolate flex min-h-dvh flex-col bg-black pb-24">
      {/* Top-of-page backdrop — "Sunset Port Logistics and Travel Goods".
          Uniform `h-[90vh]` height across every page-level hero so the
          fade-to-black lands at the same place on every page. */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 top-0 z-0 h-[90vh] overflow-hidden bg-black"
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
          blends into the black page background at the uniform page-hero
          boundary. */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 top-0 z-0 h-[90vh] bg-gradient-to-b from-transparent via-transparent via-70% to-black"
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
