import Image from 'next/image';
import Link from 'next/link';
import { HeaderDrawer } from './header-drawer';
import { LanguagePicker } from '@/components/i18n/language-picker';
import { HeaderCartPill } from '@/components/cart/header-cart-pill';

/**
 * Transparent floating header.
 * Left:  INDONISEA logo.
 * Right: (optional) circular flag language picker + cart pill + burger
 *        button that opens a 60vw side drawer with every primary page
 *        link.
 *
 * The language picker sits LEFT of the burger per Founder brief so the
 * flag is the first interactive affordance the visitor sees after the
 * logo.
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

      <div className="flex items-center gap-2">
        {showLanguagePicker ? <LanguagePicker /> : null}
        <HeaderCartPill />
        <HeaderDrawer />
      </div>
    </header>
  );
}
