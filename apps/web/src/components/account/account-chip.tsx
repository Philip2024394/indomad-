'use client';

/**
 * Header account affordance.
 *
 * - Signed out → a small "Sign in" link (uses buyer register as the
 *   demo-mode entry, since there is no real session yet).
 * - Signed in  → chevron-menu with the active role chip, a link to
 *   /account, and Sign out.
 *
 * Reads the demo account via useAccount(). Renders nothing until
 * mounted on the client to avoid SSR/CSR hydration mismatch (the
 * provider seeds account=null on server and then re-reads from
 * localStorage on mount).
 */

import * as React from 'react';
import Link from 'next/link';
import { UserRound, LogIn, LogOut, ChevronDown } from 'lucide-react';
import { useAccount } from '@/components/account/account-provider';

export function AccountChip() {
  const [mounted, setMounted] = React.useState(false);
  const [open, setOpen] = React.useState(false);
  const { account, signOut } = useAccount();

  React.useEffect(() => {
    setMounted(true);
  }, []);

  React.useEffect(() => {
    if (!open) return;
    const onClick = (e: MouseEvent) => {
      const el = e.target as Node;
      if (!document.getElementById('im-account-chip-root')?.contains(el)) {
        setOpen(false);
      }
    };
    document.addEventListener('click', onClick);
    return () => document.removeEventListener('click', onClick);
  }, [open]);

  if (!mounted) return null;

  if (!account) {
    return (
      <Link
        href="/register/buyer"
        className="inline-flex items-center gap-1 rounded-md border border-brand-gold/40 bg-brand-navy/40 px-2.5 py-1 text-[0.65rem] font-bold uppercase tracking-wide text-brand-gold hover:bg-brand-navy/70"
      >
        <LogIn className="h-3 w-3" aria-hidden="true" />
        Sign in
      </Link>
    );
  }

  const label =
    account.active_role === 'seller'
      ? account.seller?.display_name ?? 'Seller'
      : account.buyer?.full_name ?? 'Buyer';

  return (
    <div id="im-account-chip-root" className="relative">
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        className="inline-flex items-center gap-1 rounded-md border border-brand-gold/40 bg-brand-navy/40 px-2.5 py-1 text-[0.65rem] font-bold uppercase tracking-wide text-brand-gold hover:bg-brand-navy/70"
        aria-expanded={open}
        aria-haspopup="menu"
      >
        <UserRound className="h-3 w-3" aria-hidden="true" />
        <span className="max-w-[9ch] truncate">{label}</span>
        <ChevronDown className="h-3 w-3" aria-hidden="true" />
      </button>
      {open ? (
        <div
          role="menu"
          className="absolute right-0 top-full mt-1 w-44 rounded-md border border-brand-card-border bg-brand-card-dark/95 shadow-lg backdrop-blur-sm"
        >
          <Link
            role="menuitem"
            href="/account"
            onClick={() => setOpen(false)}
            className="block px-3 py-2 text-[0.72rem] text-brand-cream hover:bg-brand-navy/60"
          >
            Account dashboard
          </Link>
          <button
            role="menuitem"
            type="button"
            onClick={() => {
              signOut();
              setOpen(false);
            }}
            className="flex w-full items-center gap-2 border-t border-brand-card-border/60 px-3 py-2 text-left text-[0.72rem] text-brand-cream hover:bg-brand-navy/60"
          >
            <LogOut className="h-3 w-3" aria-hidden="true" />
            Sign out
          </button>
        </div>
      ) : null}
    </div>
  );
}
