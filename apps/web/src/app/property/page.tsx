import type { Metadata } from 'next';
import { LandingHeader } from '@/components/landing/header';
import { FooterNav } from '@/components/landing/footer-nav';
import { JsonLd } from '@/components/seo/json-ld';
import { PropertyLandscapeCard } from '@/components/property/property-landscape-card';
import { getLocale } from '@/i18n/get-locale';
import { createTranslator } from '@/i18n/translate';
import { breadcrumbJsonLd, buildPageMetadata } from '@/lib/seo';
import { IM_MOCK_PROPERTIES } from '@/lib/im-property/mock-catalogue';

export async function generateMetadata(): Promise<Metadata> {
  const locale = await getLocale();
  return buildPageMetadata({
    path: '/property',
    title: 'Indonesian property directory',
    description:
      'Browse demonstration listings for Indonesian property — land, residential, commercial, warehousing and hospitality. Every live listing will carry ownership evidence and permitted-use confirmation; MOCK listings shown here are for layout and journey testing only.',
    locale,
  });
}

export default async function PropertyDirectoryPage() {
  const rawLocale = await getLocale();
  const t = createTranslator(rawLocale);
  const breadcrumbs = breadcrumbJsonLd([
    { name: t('nav.home.label'), path: '/' },
    { name: 'Property', path: '/property' },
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
          Indonesian property
        </h1>
        <p className="mt-2 text-sm leading-relaxed text-brand-cream/80">
          Browse property listings — land, residential, commercial, hotel,
          villa, industrial and warehousing. Every live listing will carry
          evidence of ownership or authority-to-market and a documented
          permitted-use statement. No listing is released without that review.
        </p>
        <p className="mt-3 rounded-md border border-amber-200/40 bg-amber-200/10 px-3 py-2 text-[0.7rem] leading-relaxed text-amber-100">
          Every property listing below is <strong>MOCK</strong> — a
          demonstration record used for layout and journey testing. No
          ownership claim, zoning statement or price shown here has been
          independently verified. Live listings will appear once the
          ownership-evidence + legal review workflow is operational.
        </p>
      </section>

      <section
        aria-label="Property listings"
        className="relative z-10 mx-auto mt-6 w-full max-w-container px-4"
      >
        <ul className="flex flex-col divide-y divide-brand-card-border/60">
          {IM_MOCK_PROPERTIES.map((property) => (
            <li key={property.id}>
              <PropertyLandscapeCard property={property} />
            </li>
          ))}
        </ul>
        <p className="mt-6 text-[0.68rem] leading-relaxed text-brand-cream/50">
          Showing {IM_MOCK_PROPERTIES.length}{' '}
          {IM_MOCK_PROPERTIES.length === 1 ? 'listing' : 'listings'}. Live
          property records require ownership-evidence review, zoning check
          and image-licensing review before publication.
        </p>
      </section>

      <FooterNav />
    </main>
  );
}
