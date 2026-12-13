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
  ShoppingCart,
  Store,
  Package,
  Bookmark,
  Heart,
  MessageSquare,
  Settings,
  Bell,
  BadgeCheck,
  Briefcase,
  LogOut,
  LogIn,
  Truck,
  type LucideIcon,
} from 'lucide-react';
import { cn } from '@/lib/utils';
import { useT } from '@/i18n/use-translation';
import { useAccount } from '@/components/account/account-provider';
import type { ImAccountRole } from '@/lib/im-account/types';

/**
 * Burger-launched side drawer. Role-aware, section-based, no boxed
 * containers per listing.
 *
 * - Opens from the right at 60vw (clamped 280–520 px).
 * - Scrim + Escape close; body scroll locked while open.
 * - Three layouts: logged-out, buyer, seller. Dual-role shows both
 *   dashboard sections and a Switch Role button.
 * - Dividers between sections. Section headings in caps + letter
 *   spacing, not boxes.
 * - No dead links: every item resolves to an implemented route.
 */

type NavItem = {
  href: string;
  label: string;
  Icon: LucideIcon;
};

type NavSection = {
  key: string;
  title: string;
  items: NavItem[];
};

export function HeaderDrawer() {
  const t = useT();
  const { account, setActiveRole, signOut } = useAccount();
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
    firstLinkRef.current?.focus();
    return () => {
      document.body.style.overflow = prev;
      document.removeEventListener('keydown', onKey);
    };
  }, [open]);

  useEffect(() => {
    setOpen(false);
  }, [pathname]);

  // ------------------------------------------------------------------
  // Section composition
  // ------------------------------------------------------------------
  const discover: NavSection = {
    key: 'discover',
    title: t('drawer.sections.discover'),
    items: [
      { href: '/',           label: t('nav.home.label'),       Icon: Home },
      { href: '/find-products', label: t('drawer.dashboard.findProducts'), Icon: Package },
      { href: '/factories',  label: t('nav.factories.label'),  Icon: Factory },
      // Commercial property removed 2026-12-14 — IndoniseaMade no longer
      // offers this service. The `/property` route is also gone.
    ],
  };

  const sourceAndServices: NavSection = {
    key: 'source',
    title: t('drawer.sections.sourceAndServices'),
    items: [
      { href: '/our-expertise',         label: t('nav.ourExpertise.label'),         Icon: Award },
      { href: '/who-we-serve',          label: t('nav.whoWeServe.label'),           Icon: Sprout },
      { href: '/services',              label: t('nav.services.label'),             Icon: Wrench },
      { href: '/suppliers',             label: t('nav.suppliers.label'),            Icon: Users },
      { href: '/secure-trade',          label: t('nav.secureTrade.label'),          Icon: ShieldCheck },
      { href: '/global-delivery',       label: t('nav.worldDelivery.label'),        Icon: Globe2 },
      { href: '/dropshipping',          label: t('nav.dropshipping.label'),         Icon: Truck },
      { href: '/container-supervision', label: t('nav.containerSupervision.label'), Icon: ClipboardCheck },
      { href: '/request-quotation',     label: t('nav.requestQuote.label'),         Icon: FileText },
      { href: '/who-we-are',            label: t('nav.whoWeAre.label'),             Icon: UserCircle2 },
    ],
  };

  // Logged-out account section
  const yourAccountOut: NavSection = {
    key: 'account-out',
    title: t('drawer.sections.yourAccount'),
    items: [
      { href: '/register/buyer',  label: t('nav.registerBuyer.label'),  Icon: ShoppingCart },
      { href: '/register/seller', label: t('nav.registerSeller.label'), Icon: Store },
    ],
  };

  // Buyer dashboard
  const buyerDashboard: NavSection = {
    key: 'buyer-dashboard',
    title: t('drawer.sections.buyer'),
    items: [
      { href: '/account',                  label: t('drawer.dashboard.profile'),       Icon: UserCircle2 },
      { href: '/account/buyer/saved',      label: t('drawer.dashboard.saved'),         Icon: Bookmark },
      { href: '/account/buyer/liked',      label: t('drawer.dashboard.liked'),         Icon: Heart },
      { href: '/account/buyer/enquiries',  label: t('drawer.dashboard.enquiries'),     Icon: MessageSquare },
      { href: '/account/notifications',    label: t('drawer.dashboard.notifications'), Icon: Bell },
      { href: '/account/settings',         label: t('drawer.dashboard.settings'),      Icon: Settings },
    ],
  };

  // Seller dashboard
  const sellerDashboard: NavSection = {
    key: 'seller-dashboard',
    title: t('drawer.sections.seller'),
    items: [
      { href: '/account',                      label: t('drawer.dashboard.profile'),           Icon: UserCircle2 },
      { href: '/account/seller/listings',      label: t('drawer.dashboard.myListings'),        Icon: Package },
      { href: '/account/seller/enquiries',     label: t('drawer.dashboard.incomingEnquiries'), Icon: MessageSquare },
      { href: '/account/seller/business',      label: t('drawer.dashboard.business'),          Icon: Briefcase },
      { href: '/register/seller/verification', label: t('drawer.dashboard.verification'),      Icon: BadgeCheck },
      { href: '/account/settings',             label: t('drawer.dashboard.settings'),          Icon: Settings },
    ],
  };

  const isBuyer = account?.roles.includes('buyer') ?? false;
  const isSeller = account?.roles.includes('seller') ?? false;

  const sections: NavSection[] = [discover, sourceAndServices];
  if (!account) {
    sections.push(yourAccountOut);
  } else {
    if (isBuyer) sections.push(buyerDashboard);
    if (isSeller) sections.push(sellerDashboard);
    if (!isBuyer) {
      sections.push({
        key: 'add-buyer',
        title: t('drawer.sections.buyer'),
        items: [{ href: '/register/buyer', label: t('nav.registerBuyer.label'), Icon: ShoppingCart }],
      });
    }
    if (!isSeller) {
      sections.push({
        key: 'add-seller',
        title: t('drawer.sections.seller'),
        items: [{ href: '/register/seller', label: t('nav.registerSeller.label'), Icon: Store }],
      });
    }
  }

  function isActive(href: string): boolean {
    if (href === '/') return pathname === '/';
    return pathname === href || pathname.startsWith(`${href}/`);
  }

  // First-link focus target — gather it across the first section.
  let firstLinkAssigned = false;

  return (
    <>
      <button
        type="button"
        aria-label={t('common.openMenu')}
        aria-expanded={open}
        aria-controls="header-drawer"
        onClick={() => setOpen(true)}
        className="inline-flex h-8 w-8 items-center justify-center rounded-md text-white transition hover:text-brand-gold focus:outline-none focus-visible:ring-2 focus-visible:ring-brand-gold focus-visible:ring-offset-2 focus-visible:ring-offset-black/20"
      >
        <Menu className="h-5 w-5" aria-hidden="true" />
      </button>

      <div
        aria-hidden="true"
        onClick={() => setOpen(false)}
        className={cn(
          'fixed inset-0 z-40 bg-black/60 backdrop-blur-sm transition-opacity duration-200',
          open ? 'opacity-100' : 'pointer-events-none opacity-0',
        )}
      />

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

        {/* Account summary row */}
        {account ? (
          <div className="border-b border-brand-card-border px-5 py-3">
            <p className="text-[0.6rem] font-semibold uppercase tracking-[0.18em] text-brand-cream/50">
              {t('drawer.account.signedInAs')}
            </p>
            <p className="mt-0.5 truncate text-sm font-bold text-brand-cream">
              {account.active_role === 'buyer'
                ? account.buyer?.full_name || 'Buyer'
                : account.seller?.display_name || 'Seller'}
            </p>
            {isBuyer && isSeller ? (
              <div className="mt-2 inline-flex rounded-full border border-brand-card-border bg-brand-card-dark/60 p-0.5">
                {(['buyer', 'seller'] as ImAccountRole[]).map((r) => {
                  const on = account.active_role === r;
                  return (
                    <button
                      key={r}
                      type="button"
                      onClick={() => setActiveRole(r)}
                      className={cn(
                        'rounded-full px-3 py-1 text-[0.6rem] font-bold uppercase tracking-wide transition',
                        on ? 'bg-brand-gold text-black' : 'text-brand-cream/70 hover:text-brand-cream',
                      )}
                    >
                      {r === 'buyer' ? 'Buyer' : 'Seller'}
                    </button>
                  );
                })}
              </div>
            ) : null}
          </div>
        ) : null}

        <nav
          aria-label="Primary (drawer)"
          className="flex-1 overflow-y-auto px-5 py-4"
        >
          {sections.map((section, sidx) => (
            <section
              key={section.key}
              className={cn(sidx > 0 && 'mt-5 border-t border-brand-card-border pt-4')}
            >
              <h2 className="mb-2 text-[0.6rem] font-bold uppercase tracking-[0.2em] text-brand-cream/50">
                {section.title}
              </h2>
              <ul className="space-y-0.5">
                {section.items.map((it) => {
                  const active = isActive(it.href);
                  const Icon = it.Icon;
                  const assignRef = !firstLinkAssigned;
                  if (assignRef) firstLinkAssigned = true;
                  return (
                    <li key={it.href}>
                      <Link
                        ref={assignRef ? firstLinkRef : undefined}
                        href={it.href}
                        aria-current={active ? 'page' : undefined}
                        onClick={() => setOpen(false)}
                        className={cn(
                          'group flex items-center gap-3 rounded-md px-2 py-2 text-sm transition',
                          active
                            ? 'text-brand-gold'
                            : 'text-brand-cream/85 hover:bg-brand-card-dark/60 hover:text-brand-cream',
                        )}
                      >
                        <Icon
                          className={cn(
                            'h-4 w-4 flex-none',
                            active ? 'text-brand-gold' : 'text-brand-cream/55',
                          )}
                          aria-hidden="true"
                        />
                        <span className="min-w-0 flex-1 truncate font-semibold">
                          {it.label}
                        </span>
                      </Link>
                    </li>
                  );
                })}
              </ul>
            </section>
          ))}
        </nav>

        <div className="border-t border-brand-card-border px-5 py-3">
          {account ? (
            <button
              type="button"
              onClick={() => {
                signOut();
                setOpen(false);
              }}
              className="inline-flex w-full items-center justify-center gap-2 rounded-md border border-brand-card-border px-3 py-2 text-xs font-bold uppercase tracking-wide text-brand-cream/80 transition hover:border-brand-gold/50 hover:text-brand-cream"
            >
              <LogOut className="h-3.5 w-3.5" aria-hidden="true" />
              {t('drawer.account.signOut')}
            </button>
          ) : (
            <Link
              href="/sign-in"
              onClick={() => setOpen(false)}
              className="inline-flex w-full items-center justify-center gap-2 rounded-md border border-brand-gold/60 bg-brand-gold/10 px-3 py-2 text-xs font-bold uppercase tracking-wide text-brand-gold transition hover:bg-brand-gold/20"
            >
              <LogIn className="h-3.5 w-3.5" aria-hidden="true" />
              {t('drawer.account.signIn')}
            </Link>
          )}
          <p className="mt-3 text-[0.6rem] italic leading-relaxed text-neutral-500">
            {t('drawer.footerNote')}
          </p>
        </div>
      </aside>
    </>
  );
}
