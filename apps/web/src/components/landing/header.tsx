import Image from 'next/image';
import Link from 'next/link';

const NAV = [
  { href: '#how-it-works', label: 'How it works' },
  { href: '/services', label: 'Services' },
  { href: '/suppliers', label: 'Suppliers' },
] as const;

/**
 * Transparent floating header.
 * Left: INDONISEA logo (no beta pill).
 * Right: three nav links separated by vertical dividers.
 */
export function LandingHeader() {
  return (
    <header
      role="banner"
      className="absolute inset-x-0 top-0 z-30 flex h-14 items-center justify-between px-4 sm:h-16 sm:px-6"
    >
      <div className="flex items-center">
        <Link
          href="/"
          aria-label="IndoniseaMade home"
          className="flex items-center rounded-md focus:outline-none focus:ring-2 focus:ring-brand-gold"
        >
          <Image
            src="/brand/logo-gold.png"
            alt="IndoniseaMade"
            width={160}
            height={40}
            priority
            className="h-8 w-auto drop-shadow-md sm:h-9"
          />
        </Link>
      </div>

      <nav aria-label="Primary">
        <ul className="flex items-center gap-2 text-[0.65rem] font-medium text-white drop-shadow-md sm:gap-3 sm:text-xs">
          {NAV.map((item, idx) => (
            <li key={item.href} className="flex items-center gap-2 sm:gap-3">
              <a href={item.href} className="hover:text-brand-gold">
                {item.label}
              </a>
              {idx < NAV.length - 1 ? (
                <span aria-hidden="true" className="h-3 w-px bg-white/60" />
              ) : null}
            </li>
          ))}
        </ul>
      </nav>
    </header>
  );
}
