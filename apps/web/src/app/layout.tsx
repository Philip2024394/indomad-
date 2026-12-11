import type { Metadata, Viewport } from 'next';
import './globals.css';
import { getLanguageDef, getLocale } from '@/i18n/get-locale';
import { createTranslator } from '@/i18n/translate';
import { LocaleProvider } from '@/i18n/provider';
import { SITE_ORIGIN, siteIndexingEnabled } from '@/lib/seo';

export async function generateMetadata(): Promise<Metadata> {
  const locale = await getLocale();
  const t = createTranslator(locale);
  const title = t('metadata.siteTitle');
  const description = t('metadata.siteDescription');
  const indexable = siteIndexingEnabled();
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
      // Flipped by the environment variable `SEO_ALLOW_INDEXING=true`
      // via `siteIndexingEnabled()`. Default is noindex, nofollow so
      // pre-launch and staging deployments cannot accidentally be
      // indexed. The owner flips the env variable in production after
      // the Phase 3 technical + content audit sign-off.
      index: indexable,
      follow: indexable,
    },
  };
}

export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
  maximumScale: 5,
  themeColor: '#0B1220',
};

/**
 * Site-wide JSON-LD. Two objects, both referenced by the same `@graph`
 * so a consumer that reads only one of them still sees the other:
 *
 *   - Organization : identity of the IndonesianMade sourcing business.
 *                     Contact details are deliberately omitted (no
 *                     published phone or email yet). Social links are
 *                     omitted until the owner publishes each profile.
 *   - WebSite      : identity of the site itself + optional sitelinks
 *                     SearchAction (disabled until an on-site search
 *                     page exists and is approved).
 *
 * No claim is made here that is not already supported by on-page copy
 * elsewhere in the site. The owner can approve addition of
 * `foundingDate`, `founder`, `address`, `telephone`, `email`, `sameAs`
 * once the corresponding facts are verified + published.
 */
const SITE_JSONLD = {
  '@context': 'https://schema.org',
  '@graph': [
    {
      '@type': 'Organization',
      '@id': `${SITE_ORIGIN}/#organization`,
      name: 'IndonesianMade',
      url: SITE_ORIGIN,
      logo: `${SITE_ORIGIN}/brand/logo-gold.png`,
      description:
        'Buyer-first Indonesian sourcing organisation coordinating supplier research, representation, delivery and container supervision for international buyers.',
    },
    {
      '@type': 'WebSite',
      '@id': `${SITE_ORIGIN}/#website`,
      url: SITE_ORIGIN,
      name: 'IndonesianMade',
      publisher: { '@id': `${SITE_ORIGIN}/#organization` },
      inLanguage: ['en', 'id'],
    },
  ],
};

export default async function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const def = await getLanguageDef();
  return (
    <html lang={def.htmlLang} dir={def.direction}>
      <head>
        <script
          type="application/ld+json"
          // The `@graph` object is serialised once at build time. It
          // contains no secrets or user-controlled content, so JSON
          // serialisation is safe.
          dangerouslySetInnerHTML={{ __html: JSON.stringify(SITE_JSONLD) }}
        />
      </head>
      <body className="min-h-dvh bg-black text-brand-cream antialiased">
        <LocaleProvider locale={def.code}>{children}</LocaleProvider>
      </body>
    </html>
  );
}
