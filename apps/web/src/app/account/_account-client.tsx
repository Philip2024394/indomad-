'use client';

import Link from 'next/link';
import { ShieldCheck, ShoppingCart, Store, AlertTriangle, LogOut } from 'lucide-react';
import { useAccount } from '@/components/account/account-provider';
import {
  KTP_STATUS_LABELS,
  SELLER_CATEGORY_LABELS,
  type ImAccountRole,
} from '@/lib/im-account/types';

export function AccountClient() {
  const { account, setActiveRole, signOut } = useAccount();

  if (!account) {
    return (
      <section className="relative z-10 mx-auto w-full max-w-container px-4 pt-24 sm:pt-28">
        <header>
          <p className="text-[0.62rem] font-bold uppercase tracking-[0.2em] text-brand-gold/80">
            My account
          </p>
          <h1 className="mt-1 text-xl font-bold text-brand-cream sm:text-2xl">
            You&apos;re not signed in on this browser
          </h1>
          <p className="mt-2 text-[0.75rem] leading-relaxed text-brand-cream/70">
            IndonesiaMade is one account with two switchable roles — buy and
            sell. Pick where you want to start.
          </p>
        </header>
        <div className="mt-6 grid gap-3 sm:grid-cols-2">
          <Link
            href="/register/buyer"
            className="rounded-xl border border-brand-card-border bg-brand-card-dark/60 p-5 transition hover:border-brand-gold/50"
          >
            <ShoppingCart className="h-6 w-6 text-brand-gold" aria-hidden="true" />
            <p className="mt-2 text-sm font-bold text-brand-cream">Register as a buyer</p>
            <p className="mt-1 text-[0.72rem] leading-relaxed text-brand-cream/60">
              Save products, factories and property. Send enquiries.
            </p>
          </Link>
          <Link
            href="/register/seller"
            className="rounded-xl border border-brand-card-border bg-brand-card-dark/60 p-5 transition hover:border-brand-gold/50"
          >
            <Store className="h-6 w-6 text-brand-gold" aria-hidden="true" />
            <p className="mt-2 text-sm font-bold text-brand-cream">Register as a seller</p>
            <p className="mt-1 text-[0.72rem] leading-relaxed text-brand-cream/60">
              List products, a factory or property. Identity verification required.
            </p>
          </Link>
        </div>
      </section>
    );
  }

  const roles = account.roles;
  const active = account.active_role;
  const hasBuyer = roles.includes('buyer');
  const hasSeller = roles.includes('seller');

  return (
    <section className="relative z-10 mx-auto w-full max-w-container px-4 pt-24 sm:pt-28">
      <header className="flex items-start justify-between gap-3">
        <div>
          <p className="text-[0.62rem] font-bold uppercase tracking-[0.2em] text-brand-gold/80">
            My account
          </p>
          <h1 className="mt-1 text-xl font-bold text-brand-cream sm:text-2xl">
            {active === 'buyer'
              ? account.buyer?.full_name || 'Buyer'
              : account.seller?.display_name || 'Seller'}
          </h1>
          <p className="mt-1 text-[0.72rem] text-brand-cream/60">
            Account id: <code className="text-brand-cream/80">{account.id}</code>
          </p>
        </div>
        <button
          type="button"
          onClick={signOut}
          className="inline-flex items-center gap-1 rounded-md border border-brand-card-border px-3 py-1.5 text-[0.65rem] font-bold uppercase tracking-wide text-brand-cream/70 hover:text-brand-cream"
        >
          <LogOut className="h-3 w-3" aria-hidden="true" /> Sign out
        </button>
      </header>

      {/* Role switcher — only visible when both roles exist */}
      {roles.length > 1 ? (
        <div className="mt-5 inline-flex rounded-full border border-brand-card-border bg-brand-card-dark/60 p-1">
          {(['buyer', 'seller'] as ImAccountRole[]).map((r) => {
            const on = active === r;
            const enabled = roles.includes(r);
            return (
              <button
                key={r}
                type="button"
                disabled={!enabled}
                onClick={() => setActiveRole(r)}
                className={
                  'rounded-full px-4 py-1.5 text-[0.7rem] font-bold uppercase tracking-wide transition ' +
                  (on
                    ? 'bg-brand-gold text-black'
                    : enabled
                      ? 'text-brand-cream/70 hover:text-brand-cream'
                      : 'cursor-not-allowed text-brand-cream/30')
                }
              >
                {r === 'buyer' ? 'Buyer' : 'Seller'}
              </button>
            );
          })}
        </div>
      ) : null}

      {/* Add the other role invite */}
      <div className="mt-5 grid gap-3 sm:grid-cols-2">
        {!hasBuyer ? (
          <Link
            href="/register/buyer"
            className="rounded-xl border border-dashed border-brand-gold/40 bg-brand-card-dark/40 p-4 text-sm text-brand-gold hover:bg-brand-card-dark/80"
          >
            + Add a buyer profile to this account
          </Link>
        ) : null}
        {!hasSeller ? (
          <Link
            href="/register/seller"
            className="rounded-xl border border-dashed border-brand-gold/40 bg-brand-card-dark/40 p-4 text-sm text-brand-gold hover:bg-brand-card-dark/80"
          >
            + Add a seller profile to this account
          </Link>
        ) : null}
      </div>

      {active === 'buyer' && account.buyer ? (
        <BuyerDashboard buyer={account.buyer} />
      ) : null}

      {active === 'seller' && account.seller ? (
        <SellerDashboard seller={account.seller} />
      ) : null}
    </section>
  );
}

function BuyerDashboard({
  buyer,
}: {
  buyer: NonNullable<ReturnType<typeof useAccount>['account']>['buyer'] & {};
}) {
  if (!buyer) return null;
  return (
    <div className="mt-6 space-y-4">
      <div className="rounded-xl border border-brand-card-border bg-brand-card-dark/60 p-5">
        <p className="text-[0.62rem] font-bold uppercase tracking-[0.2em] text-brand-gold/80">
          Buyer profile
        </p>
        <dl className="mt-2 grid grid-cols-[auto_1fr] gap-x-4 gap-y-1 text-[0.78rem]">
          <dt className="font-bold text-brand-cream/60">Name</dt>
          <dd className="text-brand-cream">{buyer.full_name}</dd>
          <dt className="font-bold text-brand-cream/60">Email</dt>
          <dd className="text-brand-cream">{buyer.email}</dd>
          <dt className="font-bold text-brand-cream/60">Country</dt>
          <dd className="text-brand-cream">{buyer.country}</dd>
          <dt className="font-bold text-brand-cream/60">Phone</dt>
          <dd className="text-brand-cream">{buyer.phone_e164}</dd>
          <dt className="font-bold text-brand-cream/60">Marketing</dt>
          <dd className="text-brand-cream">{buyer.marketing_opt_in ? 'Opted in' : 'Not opted in'}</dd>
        </dl>
      </div>

      <div className="rounded-xl border border-brand-card-border bg-brand-card-dark/60 p-5">
        <p className="text-[0.62rem] font-bold uppercase tracking-[0.2em] text-brand-gold/80">
          Browse the directories
        </p>
        <ul className="mt-3 grid gap-2 sm:grid-cols-3">
          <li>
            <Link
              href="/find-products"
              className="block rounded-md border border-brand-card-border bg-brand-card-input px-3 py-2 text-sm text-brand-cream hover:border-brand-gold/40"
            >
              Products →
            </Link>
          </li>
          <li>
            <Link
              href="/factories"
              className="block rounded-md border border-brand-card-border bg-brand-card-input px-3 py-2 text-sm text-brand-cream hover:border-brand-gold/40"
            >
              Factories →
            </Link>
          </li>
          <li>
            <Link
              href="/property"
              className="block rounded-md border border-brand-card-border bg-brand-card-input px-3 py-2 text-sm text-brand-cream hover:border-brand-gold/40"
            >
              Property →
            </Link>
          </li>
        </ul>
      </div>
    </div>
  );
}

function SellerDashboard({
  seller,
}: {
  seller: NonNullable<NonNullable<ReturnType<typeof useAccount>['account']>['seller']>;
}) {
  const ktp = seller.ktp_status;
  const ktpTone =
    ktp === 'verified'
      ? 'ok'
      : ktp === 'rejected'
        ? 'bad'
        : ktp === 'not_submitted'
          ? 'warn'
          : 'info';

  return (
    <div className="mt-6 space-y-4">
      <div className="rounded-xl border border-brand-card-border bg-brand-card-dark/60 p-5">
        <p className="text-[0.62rem] font-bold uppercase tracking-[0.2em] text-brand-gold/80">
          Seller profile
        </p>
        <dl className="mt-2 grid grid-cols-[auto_1fr] gap-x-4 gap-y-1 text-[0.78rem]">
          <dt className="font-bold text-brand-cream/60">Display name</dt>
          <dd className="text-brand-cream">{seller.display_name}</dd>
          <dt className="font-bold text-brand-cream/60">Category</dt>
          <dd className="text-brand-cream">{SELLER_CATEGORY_LABELS[seller.seller_category]}</dd>
          <dt className="font-bold text-brand-cream/60">Business</dt>
          <dd className="text-brand-cream">
            {seller.business_legal_name ?? (
              <span className="italic text-brand-cream/50">Not declared</span>
            )}
          </dd>
          <dt className="font-bold text-brand-cream/60">Location</dt>
          <dd className="text-brand-cream">
            {[seller.city, seller.region, seller.country].filter(Boolean).join(', ')}
          </dd>
        </dl>
      </div>

      <div
        className={
          'rounded-xl border p-5 ' +
          (ktpTone === 'ok'
            ? 'border-emerald-400/40 bg-emerald-400/5'
            : ktpTone === 'bad'
              ? 'border-red-400/40 bg-red-500/5'
              : ktpTone === 'warn'
                ? 'border-amber-200/40 bg-amber-200/5'
                : 'border-brand-card-border bg-brand-card-dark/60')
        }
      >
        <p className="inline-flex items-center gap-2 text-[0.62rem] font-bold uppercase tracking-[0.2em] text-brand-gold/80">
          <ShieldCheck className="h-3.5 w-3.5" aria-hidden="true" /> Identity verification (KTP)
        </p>
        <p className="mt-1 text-sm font-bold text-brand-cream">{KTP_STATUS_LABELS[ktp]}</p>
        {ktp !== 'verified' ? (
          <Link
            href="/register/seller/verification"
            className="mt-3 inline-block rounded-md bg-brand-gold px-4 py-2 text-xs font-bold uppercase tracking-wide text-black hover:bg-brand-gold-deep"
          >
            {ktp === 'not_submitted' ? 'Start verification' : 'Open verification'}
          </Link>
        ) : null}
      </div>

      {ktp !== 'verified' ? (
        <div className="rounded-xl border border-amber-200/40 bg-amber-200/5 p-5">
          <p className="inline-flex items-center gap-2 text-[0.72rem] font-bold uppercase tracking-wide text-amber-100">
            <AlertTriangle className="h-3.5 w-3.5" aria-hidden="true" /> Listings locked
          </p>
          <p className="mt-1 text-[0.75rem] leading-relaxed text-amber-50/80">
            Publishing a product, factory or property listing requires a
            verified seller identity. You can prepare drafts now; they go
            live once verification is approved.
          </p>
        </div>
      ) : (
        <div className="rounded-xl border border-brand-card-border bg-brand-card-dark/60 p-5">
          <p className="text-[0.62rem] font-bold uppercase tracking-[0.2em] text-brand-gold/80">
            List something
          </p>
          <ul className="mt-3 grid gap-2 sm:grid-cols-3">
            <li>
              <span className="block cursor-not-allowed rounded-md border border-brand-card-border bg-brand-card-input px-3 py-2 text-sm text-brand-cream/50">
                New product (coming soon)
              </span>
            </li>
            <li>
              <span className="block cursor-not-allowed rounded-md border border-brand-card-border bg-brand-card-input px-3 py-2 text-sm text-brand-cream/50">
                New factory (coming soon)
              </span>
            </li>
            <li>
              <span className="block cursor-not-allowed rounded-md border border-brand-card-border bg-brand-card-input px-3 py-2 text-sm text-brand-cream/50">
                New property (coming soon)
              </span>
            </li>
          </ul>
        </div>
      )}
    </div>
  );
}
