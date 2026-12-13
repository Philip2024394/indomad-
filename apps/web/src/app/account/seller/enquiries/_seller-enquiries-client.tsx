'use client';

/**
 * Seller-side enquiries dashboard — reads `im_enquiries_v1` filtered
 * to enquiries whose seller_account_id matches the current demo
 * account. Uses the shared EnquiryList.
 */

import * as React from 'react';
import Link from 'next/link';
import { MessageSquare } from 'lucide-react';
import { useAccount } from '@/components/account/account-provider';
import { EnquiryList } from '@/components/account/enquiry-list';

export function SellerEnquiriesClient() {
  const { account } = useAccount();

  if (!account) {
    return (
      <section className="relative z-10 mx-auto w-full max-w-container px-4 pt-24 sm:pt-28">
        <header>
          <p className="text-[0.62rem] font-bold uppercase tracking-[0.2em] text-brand-gold/80">
            Seller dashboard
          </p>
          <h1 className="mt-1 text-xl font-bold text-brand-cream sm:text-2xl">
            Sign in to see enquiries on your listings
          </h1>
        </header>
        <div className="mt-6 flex gap-3">
          <Link
            href="/register/seller"
            className="inline-flex items-center gap-2 rounded-md bg-brand-gold px-4 py-2 text-xs font-bold uppercase tracking-wide text-black hover:bg-brand-gold-deep"
          >
            Register as a seller
          </Link>
        </div>
      </section>
    );
  }

  const hasSeller = account.roles.includes('seller') && account.seller !== null;

  return (
    <section className="relative z-10 mx-auto w-full max-w-container px-4 pt-24 pb-10 sm:pt-28">
      <header>
        <p className="text-[0.62rem] font-bold uppercase tracking-[0.2em] text-brand-gold/80">
          Seller dashboard
        </p>
        <h1 className="mt-1 flex items-center gap-2 text-xl font-bold text-brand-cream sm:text-2xl">
          <MessageSquare className="h-5 w-5 text-brand-gold" aria-hidden="true" />
          Enquiries received
        </h1>
        <p className="mt-2 text-[0.75rem] leading-relaxed text-brand-cream/70">
          Buyer conversations on listings you own. Reply here or close the
          thread if you cannot help. Threads in demo mode auto-bump from
          SUBMITTED → IN_REPLY on your first response.
        </p>
      </header>

      {!hasSeller ? (
        <div className="mt-6 rounded-xl border border-amber-200/40 bg-amber-200/5 p-5 text-[0.75rem] text-amber-50">
          Add a seller profile to this account first — enquiries are routed to
          sellers, not buyer-only accounts.
          <div className="mt-3">
            <Link
              href="/register/seller"
              className="inline-flex items-center gap-2 rounded-md bg-brand-gold px-4 py-2 text-xs font-bold uppercase tracking-wide text-black hover:bg-brand-gold-deep"
            >
              Add seller profile
            </Link>
          </div>
        </div>
      ) : (
        <EnquiryList perspective="seller" accountId={account.id} />
      )}
    </section>
  );
}
