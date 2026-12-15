import Link from 'next/link';
import {
  Facebook,
  Youtube,
  Linkedin,
  Instagram,
  Twitter,
} from 'lucide-react';

/**
 * Landing-page footer block — mountain-silhouette fade + flat gold bar
 * with wordmark, top-level nav links and social icons.
 *
 * Extracted from `/app/page.tsx` so the directory pages (/find-products,
 * /factories) can render the same footer. Pure server component — no
 * client JS, keeps the directory pages fully SSR'd.
 */
export function LandingFooter() {
  return (
    <footer className="relative mt-8">
      {/* Mountain-silhouette fade: a subtle dark band rising into the
          section above. Pure CSS — no additional image asset needed. */}
      <div
        aria-hidden="true"
        className="h-6 bg-[linear-gradient(to_top,theme(colors.brand.navy)_0%,theme(colors.brand.navy)_40%,transparent_100%)] sm:h-14"
        style={{
          maskImage:
            'radial-gradient(ellipse 60% 100% at 50% 100%, black 60%, transparent 100%)',
        }}
      />
      <div className="bg-brand-gold text-brand-navy">
        <div className="mx-auto flex max-w-7xl flex-col items-center gap-2 px-4 py-3 sm:flex-row sm:justify-between sm:gap-4 sm:px-6 sm:py-6">
          <div className="flex flex-col items-center sm:items-start">
            <div className="text-sm font-semibold leading-none sm:text-lg">
              Indonesianmade<span className="text-brand-navy">.com</span>
            </div>
            <div className="mt-1 text-[8px] font-semibold tracking-[0.25em] sm:text-[10px] sm:tracking-[0.3em]">
              DISCOVER · SOURCE · CONNECT
            </div>
          </div>
          <nav
            aria-label="Footer"
            className="flex flex-wrap items-center justify-center gap-3 text-[10px] font-medium sm:gap-5 sm:text-sm"
          >
            <Link href="/who-we-are" className="hover:underline">
              About Us
            </Link>
            <Link href="/find-products" className="hover:underline">
              Categories
            </Link>
            <Link href="/suppliers" className="hover:underline">
              For Suppliers
            </Link>
            <Link href="/services" className="hover:underline">
              Help
            </Link>
            <Link href="/who-we-serve" className="hover:underline">
              Contact
            </Link>
          </nav>
          <div className="flex items-center gap-1.5 sm:gap-2">
            {[
              { Icon: Facebook, label: 'Facebook' },
              { Icon: Youtube, label: 'YouTube' },
              { Icon: Linkedin, label: 'LinkedIn' },
              { Icon: Instagram, label: 'Instagram' },
              { Icon: Twitter, label: 'X' },
            ].map(({ Icon, label }) => (
              <span
                key={label}
                aria-label={label}
                className="inline-flex h-6 w-6 items-center justify-center rounded-full bg-brand-navy text-brand-gold sm:h-7 sm:w-7"
              >
                <Icon className="h-3 w-3 sm:h-3.5 sm:w-3.5" />
              </span>
            ))}
          </div>
        </div>
      </div>
    </footer>
  );
}
