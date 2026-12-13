import Image from 'next/image';
import Link from 'next/link';
import { HeaderDrawer } from './header-drawer';
import { LanguagePicker } from '@/components/i18n/language-picker';
import { AccountChip } from '@/components/account/account-chip';

/**
 * Transparent floating header.
 * Left:   INDONISEA logo.
 * Centre: BUY + SELL bold text links (owner direction 2026-12-13).
 *         BUY starts the buyer registration journey; SELL starts the
 *         seller registration journey. The underlying `/register/buyer`
 *         and `/register/seller` routes are pending written exception —
 *         links are wired now so the header displays the agreed shape;
 *         the destinations will be built out under that exception.
 * Right:  (optional) circular flag language picker + burger button that
 *         opens a 60vw side drawer with every primary page link.
 *
 * Cart pill was removed from the header on the landing page direction
 * 2026-12-13 ("landing page does not need cart button in header").
 *
 * The language picker sits LEFT of the burger per Founder brief so the
 * flag is the first interactive affordance the visitor sees after the
 * logo. Flag size reduced from 32 → 22 px in the picker trigger per the
 * same owner direction.
 *
 * `showLanguagePicker` lets individual pages suppress the picker when
 * the page's chrome budget is tight (e.g. the product detail page).
 * It defaults to true so every existing caller keeps the picker.
 */
export function LandingHeader({
  showLanguagePicker = true,
}: {
  showLanguagePicker?: boolean;
} = {}) {
  return (
    <header
      role="banner"
      className="absolute inset-x-0 top-0 z-30 flex h-16 items-center justify-between px-4 pt-[env(safe-area-inset-top)] sm:h-20 sm:px-6"
    >
      <Link
        href="/"
        aria-label="IndonesianMade home"
        className="flex items-center rounded-md focus:outline-none focus:ring-2 focus:ring-brand-gold"
      >
        <Image
          src="/brand/logo-gold.png"
          alt="IndonesianMade"
          width={180}
          height={60}
          priority
          className="h-14 w-auto drop-shadow-md sm:h-16"
        />
      </Link>

      <nav
        aria-label="Primary actions"
        className="flex items-center gap-4 sm:gap-6"
      >
        <Link
          href="/register/buyer"
          className="font-bold text-sm sm:text-base tracking-wide uppercase text-brand-gold drop-shadow-md hover:text-white focus:outline-none focus:ring-2 focus:ring-brand-gold rounded"
          style={{ fontFamily: 'Arial, Helvetica, system-ui, sans-serif' }}
        >
          Buy
        </Link>
        <Link
          href="/register/seller"
          className="font-bold text-sm sm:text-base tracking-wide uppercase text-brand-gold drop-shadow-md hover:text-white focus:outline-none focus:ring-2 focus:ring-brand-gold rounded"
          style={{ fontFamily: 'Arial, Helvetica, system-ui, sans-serif' }}
        >
          Sell
        </Link>
      </nav>

      <div className="flex items-center gap-2">
        <AccountChip />
        {showLanguagePicker ? <LanguagePicker /> : null}
        <HeaderDrawer />
      </div>
    </header>
  );
}
