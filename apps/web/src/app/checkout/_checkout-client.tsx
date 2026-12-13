'use client';

// src/app/checkout/_checkout-client.tsx
//
// Checkout form. Required fields:
//   - full name
//   - email
//   - contact number (country-code select + national number input)
//   - delivery address (street, city, region, postal code, country, notes)
//
// On submit we POST to /api/cart-enquiry-submit with the cart snapshot
// + buyer details. The endpoint is dev-only (503 in production) because
// a production submission flow needs a reviewed Supabase table +
// per-request rate limiting that have not yet been approved.

import * as React from 'react';
import Link from 'next/link';
import { useSyncExternalStore } from 'react';
import { ArrowRight, CheckCircle2 } from 'lucide-react';
import { getCart, subscribe, clearCart } from '@/lib/im-cart/cart-store';
import { formatPrice } from '@/lib/im-cart/format-price';
import { COUNTRY_DIAL_CODES } from '@/lib/im-cart/country-codes';
import type { ImCartItem } from '@/lib/im-cart/cart-types';
import {
  calcCartFee,
  IM_SOURCING_FEE_LABEL,
  IM_PRICING_DISCLOSURE_EN,
  IM_PRICING_DISCLOSURE_ID,
} from '@/lib/im-cart/calc-fee';
import { buildEnquiryMessage } from '@/lib/im-cart/build-enquiry-message';
import { createEnquiry } from '@/lib/im-enquiries/store';
import { getListing } from '@/lib/im-seller-listings/store';
import { useAccount } from '@/components/account/account-provider';

const EMPTY: ReadonlyArray<ImCartItem> = [];

function useCart(): ReadonlyArray<ImCartItem> {
  return useSyncExternalStore(
    subscribe,
    getCart,
    () => EMPTY as ImCartItem[],
  );
}

export function CheckoutClient({ locale }: { locale: 'en' | 'id' }) {
  const items = useCart();
  const count = items.reduce((s, it) => s + it.quantity, 0);
  const { account } = useAccount();

  // Per-currency breakdown of product subtotal · 15% IndoniseaMade fee
  // · estimated enquiry total. Currencies are never combined — see §5
  // of the authorising instruction.
  const feeBreakdown = calcCartFee(items);
  const totalLabels = feeBreakdown.byCurrency.map((g) =>
    formatPrice({ priceMinor: g.totalMinor, currency: g.currency, locale }),
  );

  // Form state.
  const defaultCountry =
    COUNTRY_DIAL_CODES.find((c) => (locale === 'id' ? c.iso === 'ID' : c.iso === 'GB')) ??
    COUNTRY_DIAL_CODES[0]!;
  const [name, setName] = React.useState('');
  const [email, setEmail] = React.useState('');
  const [dialIso, setDialIso] = React.useState(defaultCountry.iso);
  const [phoneNumber, setPhoneNumber] = React.useState('');
  const [street, setStreet] = React.useState('');
  const [city, setCity] = React.useState('');
  const [region, setRegion] = React.useState('');
  const [postal, setPostal] = React.useState('');
  const [addressCountry, setAddressCountry] = React.useState(
    defaultCountry.name,
  );
  const [notes, setNotes] = React.useState('');
  const [status, setStatus] = React.useState<
    'idle' | 'submitting' | 'sent' | 'error'
  >('idle');
  const [errorMessage, setErrorMessage] = React.useState<string | null>(null);

  const selectedDial =
    COUNTRY_DIAL_CODES.find((c) => c.iso === dialIso) ?? defaultCountry;

  const emailValid = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim());
  const phoneNationalValid = phoneNumber.replace(/\D/g, '').length >= 5;
  const canSubmit =
    count > 0 &&
    name.trim().length >= 2 &&
    emailValid &&
    phoneNationalValid &&
    street.trim().length >= 3 &&
    city.trim().length >= 2 &&
    addressCountry.trim().length >= 2 &&
    status !== 'submitting';

  // WhatsApp recipient — digits only, no leading '+'. Configured per
  // deployment via NEXT_PUBLIC_WHATSAPP_NUMBER (must be a NEXT_PUBLIC_*
  // name because this handler runs in the browser). The fallback is a
  // documented placeholder so the flow is runnable in local dev; the
  // real IndonesianMade sales number MUST be set in production env.
  const whatsappNumber = (
    process.env.NEXT_PUBLIC_WHATSAPP_NUMBER ?? '6281234567890'
  ).replace(/\D/g, '');

  const buildWhatsappMessage = (): string => {
    const e164 = `${selectedDial.prefix}${phoneNumber.replace(/\D/g, '')}`;
    return buildEnquiryMessage({
      items,
      locale,
      buyer: {
        name,
        email,
        phoneE164: e164,
        street,
        city,
        region,
        postal,
        country: addressCountry,
      },
      notes,
    });
  };

  const handleSubmit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (!canSubmit) return;
    setErrorMessage(null);
    try {
      // 1. Persist one enquiry per distinct supplier in the cart. For
      //    items that reference a demo seller-draft listing, we look up
      //    the draft so the enquiry routes to the seller's dashboard.
      //    For items sourced from the mock catalogue, seller_account_id
      //    stays null and the enquiry falls under the "demo HQ" view.
      const e164 = `${selectedDial.prefix}${phoneNumber.replace(/\D/g, '')}`;
      const bySupplier = new Map<string, typeof items[number][]>();
      for (const it of items) {
        const arr = bySupplier.get(it.supplier_id) ?? [];
        arr.push(it);
        bySupplier.set(it.supplier_id, arr);
      }
      for (const [, group] of bySupplier) {
        const first = group[0]!;
        // Find the owning seller via any listing in the group.
        let sellerAccountId: string | null = null;
        for (const g of group) {
          const draft = getListing(g.id);
          if (draft) {
            sellerAccountId = draft.seller_account_id;
            break;
          }
        }
        createEnquiry({
          buyer_account_id: account?.id ?? null,
          buyer_name: name.trim(),
          buyer_email: email.trim(),
          buyer_phone_e164: e164,
          seller_account_id: sellerAccountId,
          seller_display_name: first.supplier_display_name,
          items: group.map((g) => ({
            listing_id: g.id,
            name: g.name,
            price_minor: g.price_minor,
            currency: g.currency,
            quantity: g.quantity,
            variants: g.variants,
            image_url: g.image_url,
          })),
          notes: notes.trim() || null,
          delivery_address: {
            street: street.trim(),
            city: city.trim(),
            region: region.trim(),
            postal: postal.trim(),
            country: addressCountry.trim(),
          },
        });
      }

      // 2. Still open WhatsApp so the existing buyer journey works. The
      //    enquiry record above is the independent demo-mode trace that
      //    buyer + seller dashboards read from. Real system: both paths
      //    collapse to one — Supabase insert + email dispatch.
      const text = buildWhatsappMessage();
      const url = `https://wa.me/${whatsappNumber}?text=${encodeURIComponent(text)}`;
      // Open WhatsApp in a new tab so the buyer keeps the confirmation
      // page open on return. If pop-ups are blocked we fall back to
      // same-tab navigation so the enquiry still reaches the number.
      const opened = window.open(url, '_blank', 'noopener,noreferrer');
      if (!opened) {
        window.location.href = url;
      }
      setStatus('sent');
      clearCart();
    } catch (err) {
      setStatus('error');
      setErrorMessage(err instanceof Error ? err.message : 'Submission failed');
    }
  };

  if (status === 'sent') {
    return (
      <section className="relative z-10 mx-auto mt-10 w-full max-w-container px-4">
        <div className="flex flex-col items-center gap-4 rounded-2xl border border-emerald-500/40 bg-emerald-500/10 p-8 text-center">
          <CheckCircle2 className="h-10 w-10 text-emerald-400" aria-hidden="true" />
          <h2 className="text-lg font-black text-brand-cream">
            WhatsApp opened
          </h2>
          <p className="text-sm text-brand-cream/80">
            Your order enquiry has been pre-filled in WhatsApp — press send
            to deliver it to the IndonesianMade sales team. We will reply to
            confirm availability, lead-time and pricing. No payment has been
            taken.
          </p>
          <Link
            href="/find-products"
            className="inline-flex h-11 items-center justify-center gap-2 rounded-full bg-brand-gold px-5 text-sm font-black uppercase tracking-wide text-brand-navy transition hover:bg-brand-gold-deep"
          >
            Browse more products
            <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </Link>
        </div>
      </section>
    );
  }

  if (count === 0) {
    return (
      <section className="relative z-10 mx-auto mt-10 w-full max-w-container px-4">
        <div className="rounded-2xl border border-brand-card-border bg-brand-card-dark p-6 text-center">
          <p className="text-sm text-brand-cream/80">
            Your cart is empty. Add at least one item before checking out.
          </p>
          <Link
            href="/find-products"
            className="mt-4 inline-flex h-11 items-center justify-center gap-2 rounded-full bg-brand-gold px-5 text-sm font-black uppercase tracking-wide text-brand-navy transition hover:bg-brand-gold-deep"
          >
            Browse products
          </Link>
        </div>
      </section>
    );
  }

  return (
    <section className="relative z-10 mx-auto mt-6 w-full max-w-container px-4">
      <form
        onSubmit={handleSubmit}
        className="rounded-2xl border border-brand-card-border bg-[#FAF3E7] p-5 text-[#0B0F1A]"
        noValidate
      >
        {/* Order summary — per-currency product subtotal · 15%
            IndoniseaMade order handling + dispatch service fee ·
            estimated enquiry total. The buyer sees the fee + the 10%
            included margin + separate-freight disclosure here BEFORE
            pressing "Send enquiry via WhatsApp" (§4 of the authorising
            instruction + owner-sealed pricing model 2026-12-14). */}
        <div className="mb-5 border-b border-[rgba(255,114,0,0.22)] pb-3">
          <div className="flex items-center justify-between">
            <div className="text-[10px] font-black uppercase tracking-wider text-[#6B7280]">
              Estimated enquiry total
            </div>
            <div className="text-xs font-bold text-[#3C4858]">
              {count} {count === 1 ? 'item' : 'items'}
            </div>
          </div>
          <div className="mt-0.5 text-base font-black text-[#FF7200]">
            {totalLabels.length > 0 ? totalLabels.join(' · ') : '—'}
          </div>
          {feeBreakdown.byCurrency.length > 0 ? (
            <dl className="mt-3 space-y-2">
              {feeBreakdown.byCurrency.map((g) => (
                <div
                  key={g.currency}
                  className="rounded-md bg-white/60 px-3 py-2 text-[11px] text-[#3C4858]"
                >
                  {feeBreakdown.byCurrency.length > 1 ? (
                    <div className="mb-1 font-black uppercase tracking-wider text-[#6B7280]">
                      {g.currency}
                    </div>
                  ) : null}
                  <div className="flex items-center justify-between">
                    <dt>Product subtotal</dt>
                    <dd className="font-bold text-[#0B0F1A]">
                      {formatPrice({
                        priceMinor: g.productSubtotalMinor,
                        currency: g.currency,
                        locale,
                      })}
                    </dd>
                  </div>
                  <div className="mt-0.5 flex items-center justify-between">
                    <dt>{IM_SOURCING_FEE_LABEL}</dt>
                    <dd className="font-bold text-[#0B0F1A]">
                      {formatPrice({
                        priceMinor: g.feeMinor,
                        currency: g.currency,
                        locale,
                      })}
                    </dd>
                  </div>
                  <div className="mt-1 flex items-center justify-between border-t border-[rgba(255,114,0,0.22)] pt-1">
                    <dt className="font-black uppercase tracking-wider text-[#6B7280]">
                      Estimated total
                    </dt>
                    <dd className="font-black text-[#FF7200]">
                      {formatPrice({
                        priceMinor: g.totalMinor,
                        currency: g.currency,
                        locale,
                      })}
                    </dd>
                  </div>
                </div>
              ))}
            </dl>
          ) : null}
          <p className="mt-3 text-[11px] leading-relaxed text-[#6B7280]">
            {locale === 'id' ? IM_PRICING_DISCLOSURE_ID : IM_PRICING_DISCLOSURE_EN}
            {' '}
            Final supplier pricing, shipping and additional charges are
            confirmed by the sales team before anything proceeds. No
            payment is captured at this stage.
          </p>
        </div>

        <FieldLabel>Full name</FieldLabel>
        <input
          type="text"
          required
          autoComplete="name"
          value={name}
          onChange={(e) => setName(e.target.value)}
          placeholder="Your name"
          className="mb-4 w-full rounded-lg border-[1.5px] border-[rgba(255,114,0,0.55)] bg-white px-3 py-3 text-sm text-[#0B0F1A] placeholder:text-[#9CA3AF] focus:border-[#FF7200] focus:outline-none"
        />

        <FieldLabel>Email</FieldLabel>
        <input
          type="email"
          required
          autoComplete="email"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          placeholder="you@example.com"
          className="mb-4 w-full rounded-lg border-[1.5px] border-[rgba(255,114,0,0.55)] bg-white px-3 py-3 text-sm text-[#0B0F1A] placeholder:text-[#9CA3AF] focus:border-[#FF7200] focus:outline-none"
        />

        <FieldLabel>Contact number</FieldLabel>
        <div className="mb-4 flex gap-2">
          <select
            value={dialIso}
            onChange={(e) => setDialIso(e.target.value)}
            aria-label="Country dial code"
            className="min-h-[46px] rounded-lg border-[1.5px] border-[rgba(255,114,0,0.55)] bg-white px-2 py-2 text-sm font-bold text-[#0B0F1A] focus:border-[#FF7200] focus:outline-none"
            style={{ minWidth: 120 }}
          >
            {COUNTRY_DIAL_CODES.map((c) => (
              <option key={c.iso} value={c.iso}>
                {c.prefix} {c.iso}
              </option>
            ))}
          </select>
          <input
            type="tel"
            required
            autoComplete="tel-national"
            inputMode="tel"
            value={phoneNumber}
            onChange={(e) => setPhoneNumber(e.target.value)}
            placeholder="National number"
            className="flex-1 rounded-lg border-[1.5px] border-[rgba(255,114,0,0.55)] bg-white px-3 py-3 text-sm text-[#0B0F1A] placeholder:text-[#9CA3AF] focus:border-[#FF7200] focus:outline-none"
          />
        </div>
        <p className="mb-5 -mt-2 text-[11px] text-[#6B7280]">
          Will dial as <strong>{selectedDial.prefix} {phoneNumber || '…'}</strong>
        </p>

        <FieldLabel>Delivery street address</FieldLabel>
        <input
          type="text"
          required
          autoComplete="street-address"
          value={street}
          onChange={(e) => setStreet(e.target.value)}
          placeholder="House / building, street"
          className="mb-4 w-full rounded-lg border-[1.5px] border-[rgba(255,114,0,0.55)] bg-white px-3 py-3 text-sm text-[#0B0F1A] placeholder:text-[#9CA3AF] focus:border-[#FF7200] focus:outline-none"
        />

        <div className="mb-4 grid grid-cols-2 gap-3">
          <div>
            <FieldLabel>City</FieldLabel>
            <input
              type="text"
              required
              autoComplete="address-level2"
              value={city}
              onChange={(e) => setCity(e.target.value)}
              placeholder="City"
              className="w-full rounded-lg border-[1.5px] border-[rgba(255,114,0,0.55)] bg-white px-3 py-3 text-sm text-[#0B0F1A] placeholder:text-[#9CA3AF] focus:border-[#FF7200] focus:outline-none"
            />
          </div>
          <div>
            <FieldLabel>Postal / ZIP</FieldLabel>
            <input
              type="text"
              autoComplete="postal-code"
              value={postal}
              onChange={(e) => setPostal(e.target.value)}
              placeholder="Postal code"
              className="w-full rounded-lg border-[1.5px] border-[rgba(255,114,0,0.55)] bg-white px-3 py-3 text-sm text-[#0B0F1A] placeholder:text-[#9CA3AF] focus:border-[#FF7200] focus:outline-none"
            />
          </div>
        </div>

        <div className="mb-4 grid grid-cols-2 gap-3">
          <div>
            <FieldLabel>Region / State</FieldLabel>
            <input
              type="text"
              autoComplete="address-level1"
              value={region}
              onChange={(e) => setRegion(e.target.value)}
              placeholder="Region"
              className="w-full rounded-lg border-[1.5px] border-[rgba(255,114,0,0.55)] bg-white px-3 py-3 text-sm text-[#0B0F1A] placeholder:text-[#9CA3AF] focus:border-[#FF7200] focus:outline-none"
            />
          </div>
          <div>
            <FieldLabel>Country</FieldLabel>
            <input
              type="text"
              required
              autoComplete="country-name"
              value={addressCountry}
              onChange={(e) => setAddressCountry(e.target.value)}
              placeholder="Country"
              className="w-full rounded-lg border-[1.5px] border-[rgba(255,114,0,0.55)] bg-white px-3 py-3 text-sm text-[#0B0F1A] placeholder:text-[#9CA3AF] focus:border-[#FF7200] focus:outline-none"
            />
          </div>
        </div>

        <FieldLabel>
          Delivery notes <span className="text-[#6B7280]">optional</span>
        </FieldLabel>
        <textarea
          rows={3}
          value={notes}
          onChange={(e) => setNotes(e.target.value)}
          placeholder="Anything the supplier should know about shipping, timing or packaging."
          className="mb-5 w-full resize-y rounded-lg border-[1.5px] border-[rgba(255,114,0,0.55)] bg-white px-3 py-3 text-sm text-[#0B0F1A] placeholder:text-[#9CA3AF] focus:border-[#FF7200] focus:outline-none"
        />

        {errorMessage ? (
          <p className="mb-3 rounded-md border border-red-500/40 bg-red-500/10 px-3 py-2 text-xs text-red-700">
            {errorMessage}
          </p>
        ) : null}

        <button
          type="submit"
          disabled={!canSubmit}
          className="inline-flex h-[52px] w-full items-center justify-center gap-2 rounded-full bg-[#FF7200] px-5 text-sm font-black uppercase tracking-wide text-white shadow-[0_10px_24px_rgba(255,122,0,0.33)] transition hover:brightness-105 focus:outline-none focus:ring-2 focus:ring-brand-navy disabled:cursor-not-allowed disabled:bg-[rgba(255,114,0,0.35)]"
        >
          Send enquiry via WhatsApp
          <ArrowRight className="h-4 w-4" aria-hidden="true" />
        </button>

        <p className="mt-3 text-center text-[11px] leading-relaxed text-[#6B7280]">
          No payment is captured. Submitting opens WhatsApp with your order
          details pre-filled so the sales team can confirm availability and
          pricing before anything proceeds.
        </p>
      </form>
    </section>
  );
}

function FieldLabel({ children }: { children: React.ReactNode }) {
  return (
    <label className="mb-1.5 block text-[10.5px] font-black uppercase tracking-wider text-[#3C4858]">
      {children}
    </label>
  );
}
