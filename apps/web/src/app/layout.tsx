import type { Metadata, Viewport } from 'next';
import './globals.css';
import { getLanguageDef, getLocale } from '@/i18n/get-locale';
import { createTranslator } from '@/i18n/translate';
import { LocaleProvider } from '@/i18n/provider';
import { AccountProvider } from '@/components/account/account-provider';
import { CartDrawerProvider } from '@/components/cart/cart-drawer-provider';
import { CartDrawer } from '@/components/cart/cart-drawer';
import { getPurchaseEligibleProductIds } from '@/lib/im-cart/public-marquee';
import { JsonLd } from '@/components/seo/json-ld';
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
  // viewport-fit=cover lets the page render into the iPhone safe-area
  // insets (notch / home-indicator), giving a true full-height canvas
  // when the site is installed as a PWA.
  viewportFit: 'cover',
  themeColor: '#FFFFFF',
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
  const narrowedLocale: 'en' | 'id' = def.code === 'id' ? 'id' : 'en';
  // Server-only accessor — publication-gated, purchase-eligible allowlist.
  // Passed to the site-wide CartDrawer so defensive eligibility checks
  // happen alongside the ones the full /cart page already performs.
  const purchaseEligibleIds = getPurchaseEligibleProductIds();
  return (
    <html lang={def.htmlLang} dir={def.direction}>
      <head>
        {/*
         * iOS PWA meta. When the user installs the site via "Add to Home
         * Screen" on Safari, these tags make the launched instance open
         * full-height with no browser chrome.
         *
         * `apple-mobile-web-app-capable` remains the legacy Apple tag
         * (still required on iOS 17 and earlier). The `web-app-capable`
         * tag below is the standardised replacement (iOS 17+ reads
         * both).
         *
         * `black-translucent` draws the status bar on top of the page
         * backdrop, giving an edge-to-edge look consistent with the
         * black page background.
         *
         * Android reads `theme-color` from the Viewport export above.
         */}
        <meta name="apple-mobile-web-app-capable" content="yes" />
        <meta name="mobile-web-app-capable" content="yes" />
        <meta name="apple-mobile-web-app-status-bar-style" content="default" />
        <meta name="apple-mobile-web-app-title" content="IndonesianMade" />
        <link rel="apple-touch-icon" href="/brand/logo-gold.png" />
      </head>
      <body className="min-h-dvh bg-white text-neutral-900 antialiased">
        {/*
         * Site-wide JSON-LD intentionally lives at the top of <body>, not
         * inside <head>. React 19 + Next.js 15 reconcile <head> children
         * strictly, and browser extensions that inject into <head>
         * collide with the exact slot — producing an SSR/CSR hydration
         * mismatch on the `type="application/ld+json"` script even when
         * the payload itself is deterministic. Google and Bing both
         * consume JSON-LD from anywhere in the document, so placing it
         * in the body is safe for search-engine purposes and robust
         * against head-hoisting + extension interference.
         */}
        <JsonLd data={SITE_JSONLD} />
        <LocaleProvider locale={def.code}>
          <AccountProvider>
            <CartDrawerProvider>
              {children}
              <CartDrawer
                locale={narrowedLocale}
                purchaseEligibleIds={purchaseEligibleIds}
              />
            </CartDrawerProvider>
          </AccountProvider>
        </LocaleProvider>
      </body>
    </html>
  );
}
