import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { LandingHeader } from '@/components/landing/header';
import { FooterNav } from '@/components/landing/footer-nav';
import { JsonLd } from '@/components/seo/json-ld';
import { getLocale } from '@/i18n/get-locale';
import { createTranslator } from '@/i18n/translate';
import { breadcrumbJsonLd, buildPageMetadata } from '@/lib/seo';
import { IM_MOCK_FACTORIES } from '@/lib/im-factory/mock-catalogue';
import { FactoryDetailClient } from './_factory-page-client';

type Params = { factoryId: string };

export async function generateStaticParams(): Promise<Params[]> {
  return IM_MOCK_FACTORIES.map((f) => ({ factoryId: f.id }));
}

export async function generateMetadata({
  params,
}: {
  params: Promise<Params>;
}): Promise<Metadata> {
  const { factoryId } = await params;
  const factory = IM_MOCK_FACTORIES.find((f) => f.id === factoryId);
  const locale = await getLocale();
  if (!factory) {
    return buildPageMetadata({
      path: `/factories/${factoryId}`,
      title: 'Factory profile not found',
      description: 'The requested factory profile could not be found.',
      locale,
    });
  }
  return buildPageMetadata({
    path: `/factories/${factory.id}`,
    title: `${factory.name} — demonstration factory profile`,
    description: factory.short_description,
    locale,
  });
}

export default async function FactoryDetailPage({
  params,
}: {
  params: Promise<Params>;
}) {
  const { factoryId } = await params;
  const factory = IM_MOCK_FACTORIES.find((f) => f.id === factoryId);
  if (!factory) notFound();
  const rawLocale = await getLocale();
  const t = createTranslator(rawLocale);
  const breadcrumbs = breadcrumbJsonLd([
    { name: t('nav.home.label'), path: '/' },
    { name: 'Factories', path: '/factories' },
    { name: factory.name, path: `/factories/${factory.id}` },
  ]);

  return (
    <main className="relative flex min-h-dvh flex-col overflow-hidden bg-brand-navy pb-24">
      <JsonLd data={breadcrumbs} />
      <LandingHeader />
      <FactoryDetailClient factory={factory} />
      <FooterNav />
    </main>
  );
}
