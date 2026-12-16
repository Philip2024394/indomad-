import Image from 'next/image';
import Link from 'next/link';
import { HeaderDrawer } from './header-drawer';
import { LanguagePicker } from '@/components/i18n/language-picker';
import { AccountChip } from '@/components/account/account-chip';

/**
 * Transparent floating header.
 * Left:  INDONISEA logo.
 * Right: On the landing page only, a compact `BUY / SELL` text pair and
 *        the language flag sit left of the burger. On every OTHER route
 *        (owner direction 2026-12-15: "buy and sell only on landing
 *        page header; language flag only on landing page header; clear
 *        from all other pages") the header shows just the logo, the
 *        account chip, and the burger. Opt-in via `isLandingPage`.
 *
 * Cart pill was removed from the header on the landing page direction
 * 2026-12-13 ("landing page does not need cart button in header").
 *
 * The language picker sits LEFT of the burger per Founder brief so the
 * flag is the first interactive affordance the visitor sees after the
 * logo. Flag size reduced from 32 → 22 px in the picker trigger.
 */
export function LandingHeader({
  isLandingPage = false,
}: {
  /** Set to `true` only on `/` — gates the BUY/SELL links and the
   *  language-picker flag. Every other route omits both. */
  isLandingPage?: boolean;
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
          className="h-14 w-auto sm:h-16"
        />
      </Link>

      <div className="flex items-center gap-2 sm:gap-3">
        {isLandingPage ? (
          <nav
            aria-label="Primary actions"
            className="flex items-center gap-1 text-xs sm:text-sm"
            style={{ fontFamily: 'Arial, Helvetica, system-ui, sans-serif' }}
          >
            <Link
              href="/register/buyer"
              className="font-bold tracking-wide uppercase text-brand-gold-deep hover:text-neutral-900 focus:outline-none focus:ring-2 focus:ring-brand-gold rounded"
            >
              Buy
            </Link>
            <span
              aria-hidden="true"
              className="font-bold text-brand-gold-deep/70"
            >
              /
            </span>
            <Link
              href="/register/seller"
              className="font-bold tracking-wide uppercase text-brand-gold-deep hover:text-neutral-900 focus:outline-none focus:ring-2 focus:ring-brand-gold rounded"
            >
              Sell
            </Link>
          </nav>
        ) : null}
        <AccountChip />
        {isLandingPage ? <LanguagePicker /> : null}
        <HeaderDrawer />
      </div>
    </header>
  );
}
