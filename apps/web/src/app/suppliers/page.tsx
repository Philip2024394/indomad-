import type { Metadata } from 'next';
import Image from 'next/image';
import { LandingHeader } from '@/components/landing/header';
import { FooterNav } from '@/components/landing/footer-nav';
import { SuppliersHero } from '@/components/suppliers/hero';
import { SupplierCategories } from '@/components/suppliers/categories';
import { SupplierSearch } from '@/components/suppliers/search';
import { SupplierDemoCards } from '@/components/suppliers/demo-cards';
import { SuppliersHowWeWork } from '@/components/suppliers/how-we-work';
import { BecomeSupplier } from '@/components/suppliers/become-supplier';
import { SupplierStandards } from '@/components/suppliers/standards';
import { SuppliersFAQ } from '@/components/suppliers/faq';
import { SuppliersFinalCta } from '@/components/suppliers/final-cta';

/**
 * Suppliers page (Founder brief).
 *
 * Two-sided: buyers (primary) first via search + categories + demo profile
 * layout, then supplier registration as the secondary conversion journey.
 * No fabricated supplier records are displayed and no verification badge is
 * shown unless backed by completed checks (currently none — so none appear).
 */
export const metadata: Metadata = {
  title: 'Suppliers · IndonesianMade',
  description:
    'Discover Indonesian manufacturers, workshops and product suppliers, or register your Indonesian business to present products to international buyers.',
};

export default function SuppliersPage() {
  return (
    <main className="relative isolate flex min-h-dvh flex-col bg-black pb-24">
      {/* Uniform page-level hero backdrop (h-[90vh] + fade-to-black). */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 top-0 z-0 h-[90vh] overflow-hidden bg-black"
      >
        <Image
          src="/brand/suppliers-bg.png"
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
      <SuppliersHero />
      <SupplierCategories />
      <SupplierSearch />
      <SupplierDemoCards />
      <SuppliersHowWeWork />
      <BecomeSupplier />
      <SupplierStandards />
      <SuppliersFAQ />
      <SuppliersFinalCta />
      <FooterNav />
    </main>
  );
}
