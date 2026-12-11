import type { Metadata, Viewport } from 'next';
import './globals.css';
import { getLanguageDef, getLocale } from '@/i18n/get-locale';
import { createTranslator } from '@/i18n/translate';
import { LocaleProvider } from '@/i18n/provider';

/**
 * Canonical origin for the production site. Resolves relative URLs in
 * generated `<meta>` tags (OG images, canonical links, etc.) to the
 * public domain rather than localhost.
 *
 * Keep in sync with the owner-registered domain. If a staging domain is
 * later introduced, gate this value with a build-time env variable so
 * only production emits the canonical origin.
 */
const SITE_ORIGIN = 'https://indonesianmade.com';

export async function generateMetadata(): Promise<Metadata> {
  const locale = await getLocale();
  const t = createTranslator(locale);
  const title = t('metadata.siteTitle');
  const description = t('metadata.siteDescription');
  return {
    metadataBase: new URL(SITE_ORIGIN),
    title,
    description,
    applicationName: 'IndonesianMade',
    alternates: {
      canonical: '/',
    },
    openGraph: {
      type: 'website',
      siteName: 'IndonesianMade',
      url: SITE_ORIGIN,
      title,
      description,
      locale: locale === 'id' ? 'id_ID' : 'en_GB',
    },
    twitter: {
      card: 'summary_large_image',
      title,
      description,
    },
    robots: {
      // Local foundation + pre-launch guard. Flip to { index: true,
      // follow: true } as part of the full technical SEO pass, together
      // with sitemap.ts + robots.ts + staging/production env gating so
      // non-production environments cannot accidentally be indexed.
      index: false,
      follow: false,
    },
  };
}

export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
  maximumScale: 5,
  themeColor: '#0B1220',
};

export default async function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const def = await getLanguageDef();
  return (
    <html lang={def.htmlLang} dir={def.direction}>
      <body className="min-h-dvh bg-black text-brand-cream antialiased">
        <LocaleProvider locale={def.code}>{children}</LocaleProvider>
      </body>
    </html>
  );
}
