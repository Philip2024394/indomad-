import Link from 'next/link';
import {
  ChevronDown,
  LayoutGrid,
  HardHat,
} from 'lucide-react';
import { HeaderDrawer } from './header-drawer';
import { LanguagePicker } from '@/components/i18n/language-picker';

/**
 * Landing-page header (reference: "Indonesia Connected to the World" mock,
 * 2026-12-14). Dark navy strip, wordmark + BUY · SELL tagline on the left,
 * primary nav + language + sign-in button on the right.
 *
 * Routes:
 *   Home          → /
 *   Categories    → /find-products
 *   For Suppliers → /suppliers
 *   Sign in       → /sign-in
 *
 * Kept as a SEPARATE component from `LandingHeader` so inner-page chrome
 * (which uses the floating gold header) is untouched.
 */
export function LandingHeaderV2() {
  return (
    <header
      role="banner"
      className="relative z-30 bg-brand-navy/95 text-white backdrop-blur"
    >
      <div className="mx-auto flex h-11 max-w-7xl items-center justify-between gap-2 px-3 sm:h-16 sm:px-6">
        {/* Left: wordmark + tagline */}
        <Link
          href="/"
          aria-label="Indonesianmade.com home"
          className="flex flex-col leading-none focus:outline-none focus:ring-2 focus:ring-brand-gold rounded"
        >
          <span className="text-[13px] font-semibold tracking-tight sm:text-xl">
            <span className="text-white">Indonesianmade</span>
            <span className="text-brand-gold">.com</span>
          </span>
          <span className="mt-0.5 text-[8px] font-semibold tracking-[0.2em] text-brand-gold/90 sm:text-[10px] sm:tracking-[0.25em]">
            BUY · SELL
          </span>
        </Link>

        {/* Right: nav cluster. Language picker is the LEFTMOST item of the
            nav group so the flag sits to the left of the Categories / For
            Suppliers links (owner direction 2026-12-14). The picker drives
            the server locale via POST /api/set-locale; every price, label
            and currency symbol across product pages + checkout re-renders
            against that locale. */}
        <nav aria-label="Primary" className="flex items-center gap-1.5 text-[11px] sm:gap-5 sm:text-sm">
          <LanguagePicker />
          <Link
            href="/find-products"
            className="hidden items-center gap-1 text-white/90 hover:text-brand-gold xs:inline-flex"
          >
            <LayoutGrid className="h-3.5 w-3.5 text-white/70 sm:h-4 sm:w-4" strokeWidth={2} />
            <span>Categories</span>
            <ChevronDown className="h-3 w-3 sm:h-3.5 sm:w-3.5" />
          </Link>
          <Link
            href="/suppliers"
            className="hidden items-center gap-1 text-white/90 hover:text-brand-gold md:inline-flex"
          >
            <HardHat className="h-4 w-4 text-white/70" strokeWidth={2} />
            <span>For Suppliers</span>
          </Link>
          <HeaderDrawer />
        </nav>
      </div>
    </header>
  );
}
