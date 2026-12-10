import type { Metadata, Viewport } from 'next';
import './globals.css';

export const metadata: Metadata = {
  title: 'IndoniseaMade — Discover. Source. Buy from Indonesia.',
  description:
    'Buyer-first Indonesian sourcing platform. Discover verified Indonesian makers, suppliers and manufacturers.',
  applicationName: 'IndoniseaMade',
  robots: {
    index: false, // Local foundation only — not for production indexing.
    follow: false,
  },
};

export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
  maximumScale: 5,
  themeColor: '#0B1220',
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body className="min-h-dvh bg-brand-navy text-brand-cream antialiased">{children}</body>
    </html>
  );
}
