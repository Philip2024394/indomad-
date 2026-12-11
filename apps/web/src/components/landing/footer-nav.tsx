'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { Search, Users, ShieldCheck, Globe, type LucideIcon } from 'lucide-react';
import { cn } from '@/lib/utils';
import { useT } from '@/i18n/use-translation';

/**
 * Sticky bottom navigation bar — matches the reference layout exactly:
 * flat gold bar, navy line-icons sitting directly on the gold (no dark
 * circular container), and bold navy labels beneath each icon. Four tap
 * targets, each its own route. Labels resolve through the active
 * locale dictionary.
 */
const ITEMS: ReadonlyArray<{ href: string; labelKey: string; Icon: LucideIcon }> = [
  { href: '/find-products',     labelKey: 'footerNav.findProducts',     Icon: Search },
  { href: '/connect-suppliers', labelKey: 'footerNav.connectSuppliers', Icon: Users },
  { href: '/secure-trade',      labelKey: 'footerNav.secureTrade',      Icon: ShieldCheck },
  { href: '/global-delivery',   labelKey: 'footerNav.worldDelivery',    Icon: Globe },
];

export function FooterNav() {
  const t = useT();
  const pathname = usePathname();
  return (
    <nav
      aria-label="Primary"
      className="fixed inset-x-0 bottom-0 z-30 bg-brand-gold shadow-[0_-4px_14px_rgba(0,0,0,0.25)]"
    >
      <ul className="mx-auto flex max-w-container items-stretch justify-between px-2 py-2">
        {ITEMS.map(({ href, labelKey, Icon }) => {
          const active = pathname === href;
          return (
            <li key={href} className="flex-1">
              <Link
                href={href}
                aria-current={active ? 'page' : undefined}
                className={cn(
                  'flex h-16 flex-col items-center justify-center gap-1 rounded-md',
                  'focus:outline-none focus:ring-2 focus:ring-brand-navy focus:ring-inset',
                )}
              >
                <Icon
                  className={cn(
                    'h-6 w-6 text-brand-navy transition',
                    active ? 'stroke-[2.5]' : 'stroke-[1.75]',
                  )}
                  aria-hidden="true"
                />
                <span
                  className={cn(
                    'text-[0.62rem] font-bold leading-none text-brand-navy sm:text-[0.7rem]',
                    active ? 'underline underline-offset-2' : '',
                  )}
                >
                  {t(labelKey)}
                </span>
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
