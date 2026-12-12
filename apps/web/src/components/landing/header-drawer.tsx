'use client';

import { useEffect, useId, useRef, useState } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import {
  Menu,
  X,
  Home,
  Wrench,
  Users,
  ShieldCheck,
  Globe2,
  ClipboardCheck,
  Award,
  Sprout,
  FileText,
  UserCircle2,
  Factory,
  Building2,
  ShoppingCart,
  Store,
  type LucideIcon,
} from 'lucide-react';
import { cn } from '@/lib/utils';
import { useT } from '@/i18n/use-translation';

/**
 * Burger-launched side drawer.
 *
 * - Opens from the right at 60% of the viewport width (clamped min/max for
 *   usability on very small and very wide screens).
 * - Scrim closes on click + Escape closes on keydown.
 * - Body scroll locked while open.
 * - Primary nav + current-route highlighting.
 * - Labels + descriptions are translation-keyed so the drawer renders
 *   in the active locale.
 *
 * This is the only client-side component in the header; the surrounding
 * logo + container remain server-rendered.
 */
type Link = {
  href: string;
  /** Dot-path into the dictionary — resolves to `{ label, description }`. */
  navKey: string;
  Icon: LucideIcon;
};

const LINKS: ReadonlyArray<Link> = [
  { href: '/',                      navKey: 'nav.home',                 Icon: Home },
  { href: '/factories',             navKey: 'nav.factories',            Icon: Factory },
  { href: '/property',              navKey: 'nav.property',             Icon: Building2 },
  { href: '/register/buyer',        navKey: 'nav.registerBuyer',        Icon: ShoppingCart },
  { href: '/register/seller',       navKey: 'nav.registerSeller',       Icon: Store },
  { href: '/account',               navKey: 'nav.account',              Icon: UserCircle2 },
  { href: '/who-we-are',            navKey: 'nav.whoWeAre',             Icon: UserCircle2 },
  { href: '/our-expertise',         navKey: 'nav.ourExpertise',         Icon: Award },
  { href: '/who-we-serve',          navKey: 'nav.whoWeServe',           Icon: Sprout },
  { href: '/services',              navKey: 'nav.services',             Icon: Wrench },
  { href: '/suppliers',             navKey: 'nav.suppliers',            Icon: Users },
  { href: '/secure-trade',          navKey: 'nav.secureTrade',          Icon: ShieldCheck },
  { href: '/global-delivery',       navKey: 'nav.worldDelivery',        Icon: Globe2 },
  { href: '/container-supervision', navKey: 'nav.containerSupervision', Icon: ClipboardCheck },
  { href: '/request-quotation',     navKey: 'nav.requestQuote',         Icon: FileText },
];

export function HeaderDrawer() {
  const t = useT();
  const [open, setOpen] = useState(false);
  const pathname = usePathname();
  const titleId = useId();
  const firstLinkRef = useRef<HTMLAnchorElement | null>(null);

  useEffect(() => {
    if (!open) return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpen(false);
    };
    document.addEventListener('keydown', onKey);
    // Focus first link for keyboard users.
    firstLinkRef.current?.focus();
    return () => {
      document.body.style.overflow = prev;
      document.removeEventListener('keydown', onKey);
    };
  }, [open]);

  // Close on route change.
  useEffect(() => {
    setOpen(false);
  }, [pathname]);

  return (
    <>
      <button
        type="button"
        aria-label={t('common.openMenu')}
        aria-expanded={open}
        aria-controls="header-drawer"
        onClick={() => setOpen(true)}
        className="inline-flex h-10 w-10 items-center justify-center rounded-md text-white transition hover:text-brand-gold focus:outline-none focus-visible:ring-2 focus-visible:ring-brand-gold focus-visible:ring-offset-2 focus-visible:ring-offset-black/20"
      >
        <Menu className="h-7 w-7" aria-hidden="true" />
      </button>

      {/* Scrim */}
      <div
        aria-hidden="true"
        onClick={() => setOpen(false)}
        className={cn(
          'fixed inset-0 z-40 bg-black/60 backdrop-blur-sm transition-opacity duration-200',
          open ? 'opacity-100' : 'pointer-events-none opacity-0',
        )}
      />

      {/* Drawer — 60vw with sensible min/max for very small / very wide displays */}
      <aside
        id="header-drawer"
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        className={cn(
          'fixed right-0 top-0 z-50 h-dvh w-[60vw] min-w-[280px] max-w-[520px]',
          'flex flex-col border-l border-brand-card-border bg-brand-navy shadow-[0_0_40px_rgba(0,0,0,0.5)]',
          'transition-transform duration-300 ease-out',
          open ? 'translate-x-0' : 'translate-x-full',
        )}
      >
        <div className="flex items-center justify-between border-b border-brand-card-border px-5 py-4">
          <p id={titleId} className="text-[0.65rem] font-bold uppercase tracking-[0.2em] text-brand-gold">
            {t('common.brand')}
          </p>
          <button
            type="button"
            aria-label={t('common.closeMenu')}
            onClick={() => setOpen(false)}
            className="inline-flex h-9 w-9 items-center justify-center rounded-md border border-white/20 text-white transition hover:bg-white/10 focus:outline-none focus:ring-2 focus:ring-brand-gold"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>

        <nav aria-label="Primary (drawer)" className="flex-1 overflow-y-auto px-3 py-4">
          <ul className="space-y-1.5">
            {LINKS.map((l, idx) => {
              const active = l.href === '/'
                ? pathname === '/'
                : pathname === l.href || pathname.startsWith(`${l.href}/`);
              const Icon = l.Icon;
              return (
                <li key={l.href}>
                  <Link
                    ref={idx === 0 ? firstLinkRef : undefined}
                    href={l.href}
                    aria-current={active ? 'page' : undefined}
                    onClick={() => setOpen(false)}
                    className={cn(
                      'group flex items-start gap-3 rounded-xl border px-3 py-3 transition',
                      active
                        ? 'border-brand-gold/50 bg-brand-gold/10'
                        : 'border-brand-card-border bg-brand-card-dark hover:border-brand-gold/40 hover:bg-brand-card-input',
                    )}
                  >
                    <span
                      className={cn(
                        'inline-flex h-9 w-9 flex-none items-center justify-center rounded-lg ring-1',
                        active
                          ? 'bg-brand-gold/20 text-brand-gold ring-brand-gold/50'
                          : 'bg-brand-gold/10 text-brand-gold ring-brand-gold/30',
                      )}
                    >
                      <Icon className="h-4 w-4" aria-hidden="true" />
                    </span>
                    <span className="min-w-0 flex-1">
                      <span
                        className={cn(
                          'block text-sm font-bold',
                          active ? 'text-brand-gold' : 'text-white',
                        )}
                      >
                        {t(`${l.navKey}.label`)}
                      </span>
                      <span className="mt-0.5 block text-[0.72rem] leading-relaxed text-neutral-400">
                        {t(`${l.navKey}.description`)}
                      </span>
                    </span>
                  </Link>
                </li>
              );
            })}
          </ul>
        </nav>

        <div className="border-t border-brand-card-border px-5 py-4">
          <p className="text-[0.62rem] italic leading-relaxed text-neutral-500">
            {t('drawer.footerNote')}
          </p>
        </div>
      </aside>
    </>
  );
}
