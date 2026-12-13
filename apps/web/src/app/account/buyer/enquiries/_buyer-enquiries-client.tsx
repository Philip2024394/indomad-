'use client';

/**
 * Buyer-side enquiries dashboard — reads `im_enquiries_v1` filtered
 * by the current demo account id via the shared EnquiryList.
 */

import * as React from 'react';
import Link from 'next/link';
import { MessageSquare } from 'lucide-react';
import { useAccount } from '@/components/account/account-provider';
import { EnquiryList } from '@/components/account/enquiry-list';

export function BuyerEnquiriesClient() {
  const { account } = useAccount();

  if (!account) {
    return (
      <section className="relative z-10 mx-auto w-full max-w-container px-4 pt-24 sm:pt-28">
        <header>
          <p className="text-[0.62rem] font-bold uppercase tracking-[0.2em] text-brand-gold/80">
            Buyer dashboard
          </p>
          <h1 className="mt-1 text-xl font-bold text-brand-cream sm:text-2xl">
            Sign in to see your enquiries
          </h1>
          <p className="mt-2 text-sm text-brand-cream/70">
            Enquiries are tied to your buyer account so sellers can reply.
          </p>
        </header>
        <div className="mt-6 flex flex-wrap gap-3">
          <Link
            href="/register/buyer"
            className="inline-flex items-center gap-2 rounded-md bg-brand-gold px-4 py-2 text-xs font-bold uppercase tracking-wide text-black hover:bg-brand-gold-deep"
          >
            Register as a buyer
          </Link>
          <Link
            href="/find-products"
            className="inline-flex items-center gap-2 rounded-md border border-brand-card-border bg-brand-card-dark/80 px-4 py-2 text-xs font-bold uppercase tracking-wide text-brand-cream/80 hover:border-brand-gold/40"
          >
            Browse products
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
          <MessageSquare className="h-5 w-5 text-brand-gold" aria-hidden="true" />
          My enquiries
        </h1>
        <p className="mt-2 text-[0.75rem] leading-relaxed text-brand-cream/70">
          Conversations you have opened with sellers from a listing. Demo-mode
          threads live in this browser only — the real pipeline wires each
          thread to a Supabase `buyer_listing_enquiry` row with email + HQ
          routing.
        </p>
      </header>

      <EnquiryList perspective="buyer" accountId={account.id} />
    </section>
  );
}
