'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { Search, Users, ShieldCheck, Globe } from 'lucide-react';
import { cn } from '@/lib/utils';

/**
 * Sticky bottom navigation bar. Four tap targets, each links to its own page.
 * Rendered as typographic + icon labels to avoid relying on the single
 * "Glossy Gold Navigation Icon Bar" PNG which is kept in docs/brand/ as the
 * design reference. Each item is independently accessible and routable.
 */
const ITEMS = [
  { href: '/find-products', label: 'Find Products', Icon: Search },
  { href: '/connect-suppliers', label: 'Connect', Icon: Users },
  { href: '/secure-trade', label: 'Secure Trade', Icon: ShieldCheck },
  { href: '/global-delivery', label: 'Delivery', Icon: Globe },
] as const;

export function FooterNav() {
  const pathname = usePathname();
  return (
    <nav
      aria-label="Primary"
      className="fixed inset-x-0 bottom-0 z-30 border-t border-white/10 bg-brand-navy/95 backdrop-blur-sm"
    >
      <ul className="mx-auto flex max-w-container items-stretch justify-between">
        {ITEMS.map(({ href, label, Icon }) => {
          const active = pathname === href;
          return (
            <li key={href} className="flex-1">
              <Link
                href={href}
                aria-current={active ? 'page' : undefined}
                className={cn(
                  'flex h-16 flex-col items-center justify-center gap-1 text-[0.65rem] font-medium',
                  'focus:outline-none focus:ring-2 focus:ring-brand-gold focus:ring-inset',
                  active ? 'text-brand-gold' : 'text-brand-cream/70 hover:text-brand-cream',
                )}
              >
                <Icon className="h-5 w-5" aria-hidden="true" />
                <span>{label}</span>
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
