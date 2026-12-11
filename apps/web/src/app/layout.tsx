import type { Metadata, Viewport } from 'next';
import './globals.css';
import { getLanguageDef, getLocale } from '@/i18n/get-locale';
import { createTranslator } from '@/i18n/translate';
import { LocaleProvider } from '@/i18n/provider';

export async function generateMetadata(): Promise<Metadata> {
  const locale = await getLocale();
  const t = createTranslator(locale);
  return {
    title: t('metadata.siteTitle'),
    description: t('metadata.siteDescription'),
    applicationName: 'IndonesiaMade',
    robots: {
      index: false, // Local foundation only — not for production indexing.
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
