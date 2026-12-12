import type { Metadata } from 'next';
import { LandingHeader } from '@/components/landing/header';
import { FooterNav } from '@/components/landing/footer-nav';
import { JsonLd } from '@/components/seo/json-ld';
import { FactoryLandscapeCard } from '@/components/factories/factory-landscape-card';
import { getLocale } from '@/i18n/get-locale';
import { createTranslator } from '@/i18n/translate';
import { breadcrumbJsonLd, buildPageMetadata } from '@/lib/seo';
import { IM_MOCK_FACTORIES } from '@/lib/im-factory/mock-catalogue';

export async function generateMetadata(): Promise<Metadata> {
  const locale = await getLocale();
  return buildPageMetadata({
    path: '/factories',
    title: 'Indonesian factories & manufacturers directory',
    description:
      'Browse demonstration listings for Indonesian factories and manufacturing workshops. Every live record will carry classification evidence and verified capacity claims; MOCK listings shown here are for layout and journey testing only.',
    locale,
  });
}

/**
 * /factories — factory & manufacturing-services directory.
 *
 * Layout mirrors /find-products exactly so the three directories share
 * one visual language. Every card renders with a MOCK badge while the
 * catalogue is seeded from demonstration data per the four-state
 * listing-honesty framework. A verified supplier identity attached to a
 * MOCK listing does NOT make the listing authentic (clarification
 * sealed 2026-12-13).
 */
export default async function FactoriesDirectoryPage() {
  const rawLocale = await getLocale();
  const t = createTranslator(rawLocale);
  const breadcrumbs = breadcrumbJsonLd([
    { name: t('nav.home.label'), path: '/' },
    { name: 'Factories', path: '/factories' },
  ]);

  return (
    <main className="relative flex min-h-dvh flex-col overflow-hidden bg-brand-navy pb-24">
      <JsonLd data={breadcrumbs} />
      <LandingHeader />

      <section className="relative z-10 mx-auto w-full max-w-container px-4 pt-24 sm:pt-28">
        <p className="text-[0.62rem] font-bold uppercase tracking-[0.2em] text-brand-gold/80">
          Directory
        </p>
        <h1 className="mt-1 text-xl font-bold text-brand-gold sm:text-2xl">
          Indonesian factories &amp; manufacturers
        </h1>
        <p className="mt-2 text-sm leading-relaxed text-brand-cream/80">
          Browse factory and manufacturing-workshop profiles. Each profile
          shows declared capabilities, categories and location. Classification
          (manufacturer, factory, contract manufacturer, trading company) is a
          seller declaration and is reviewed separately — a declared
          manufacturer is not automatically a verified manufacturer.
        </p>
        <p className="mt-3 rounded-md border border-amber-200/40 bg-amber-200/10 px-3 py-2 text-[0.7rem] leading-relaxed text-amber-100">
          Every factory profile below is <strong>MOCK</strong> — a
          demonstration record used for layout and journey testing. No
          factual claim shown here has been independently verified. Live
          profiles will appear once the §9.C classification evidence review
          is operational.
        </p>
      </section>

      <section
        aria-label="Factory listings"
        className="relative z-10 mx-auto mt-6 w-full max-w-container px-4"
      >
        <ul className="flex flex-col divide-y divide-brand-card-border/60">
          {IM_MOCK_FACTORIES.map((factory) => (
            <li key={factory.id}>
              <FactoryLandscapeCard factory={factory} />
            </li>
          ))}
        </ul>
        <p className="mt-6 text-[0.68rem] leading-relaxed text-brand-cream/50">
          Showing {IM_MOCK_FACTORIES.length}{' '}
          {IM_MOCK_FACTORIES.length === 1 ? 'profile' : 'profiles'}. Live
          factory records require seller onboarding, classification evidence
          (§9.C) and permission + image-licensing review before publication.
        </p>
      </section>

      <FooterNav />
    </main>
  );
}
