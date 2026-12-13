'use client';

import * as React from 'react';
import Link from 'next/link';
import { Bookmark } from 'lucide-react';
import { useAccount } from '@/components/account/account-provider';
import { SavedLikedList } from '@/components/account/saved-liked-list';

export function BuyerSavedClient() {
  const { account } = useAccount();

  if (!account) {
    return (
      <section className="relative z-10 mx-auto w-full max-w-container px-4 pt-24 sm:pt-28">
        <header>
          <p className="text-[0.62rem] font-bold uppercase tracking-[0.2em] text-brand-gold/80">
            Buyer dashboard
          </p>
          <h1 className="mt-1 text-xl font-bold text-brand-cream sm:text-2xl">
            Sign in to see saved listings
          </h1>
        </header>
        <div className="mt-6">
          <Link
            href="/register/buyer"
            className="inline-flex items-center gap-2 rounded-md bg-brand-gold px-4 py-2 text-xs font-bold uppercase tracking-wide text-black hover:bg-brand-gold-deep"
          >
            Register as a buyer
          </Link>
        </div>
      </section>
    );
  }

  return (
    <section className="relative z-10 mx-auto w-full max-w-container px-4 pt-24 pb-10 sm:pt-28">
      <header>
        <p className="text-[0.62rem] font-bold uppercase tracking-[0.2em] text-brand-gold/80">
          Buyer dashboard
        </p>
        <h1 className="mt-1 flex items-center gap-2 text-xl font-bold text-brand-cream sm:text-2xl">
          <Bookmark className="h-5 w-5 text-brand-gold" aria-hidden="true" />
          Saved listings
        </h1>
        <p className="mt-2 text-[0.75rem] leading-relaxed text-brand-cream/70">
          Listings you have saved from the directory. In demo mode the set is
          stored in this browser; the real pipeline writes to Supabase
          `listing_save` under RLS.
        </p>
      </header>

      <SavedLikedList kind="saved" accountId={account.id} />
    </section>
  );
}
