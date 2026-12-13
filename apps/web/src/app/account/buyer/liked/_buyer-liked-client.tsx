'use client';

import * as React from 'react';
import Link from 'next/link';
import { Heart } from 'lucide-react';
import { useAccount } from '@/components/account/account-provider';
import { SavedLikedList } from '@/components/account/saved-liked-list';

export function BuyerLikedClient() {
  const { account } = useAccount();

  if (!account) {
    return (
      <section className="relative z-10 mx-auto w-full max-w-container px-4 pt-24 sm:pt-28">
        <header>
          <p className="text-[0.62rem] font-bold uppercase tracking-[0.2em] text-brand-gold/80">
            Buyer dashboard
          </p>
          <h1 className="mt-1 text-xl font-bold text-brand-cream sm:text-2xl">
            Sign in to see liked listings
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
          <Heart className="h-5 w-5 text-brand-gold" aria-hidden="true" />
          Liked listings
        </h1>
        <p className="mt-2 text-[0.75rem] leading-relaxed text-brand-cream/70">
          Lightweight thumbs-up on listings you want to come back to.
          Independent from saves — some buyers like dozens but only save the
          ones they intend to enquire about.
        </p>
      </header>

      <SavedLikedList kind="liked" accountId={account.id} />
    </section>
  );
}
