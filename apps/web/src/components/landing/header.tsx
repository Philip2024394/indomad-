import Image from 'next/image';
import Link from 'next/link';
import { Menu } from 'lucide-react';

/**
 * Sticky top header. Mobile-first.
 * Left: hamburger (menu — Phase 1 placeholder, no drawer wired).
 * Centre: INDONISEA Gold Maritime Logo.
 * Right: deliberately empty on mobile; reserved for sign-in/account slot later.
 */
export function LandingHeader() {
  return (
    <header
      role="banner"
      className="sticky top-0 z-30 flex h-14 items-center justify-between bg-brand-navy/90 px-4 backdrop-blur-sm"
    >
      <button
        type="button"
        aria-label="Open menu"
        className="rounded-md p-2 text-brand-gold hover:bg-white/5 focus:outline-none focus:ring-2 focus:ring-brand-gold"
      >
        <Menu className="h-6 w-6" aria-hidden="true" />
      </button>

      <Link
        href="/"
        aria-label="IndoniseaMade home"
        className="flex items-center focus:outline-none focus:ring-2 focus:ring-brand-gold rounded-md"
      >
        <Image
          src="/brand/logo-gold.png"
          alt="IndoniseaMade"
          width={160}
          height={40}
          priority
          className="h-8 w-auto"
        />
      </Link>

      {/* Right slot reserved — balances flex layout. */}
      <span aria-hidden="true" className="h-10 w-10" />
    </header>
  );
}
