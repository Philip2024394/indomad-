'use client';

// src/app/checkout/_checkout-client.tsx
//
// ─────────────────────────────────────────────────────────────────────────
// Owner authorisation 2026-12-16 — CHECKOUT-TO-CHAT HANDOFF.
// Owner review 2026-12-16 — recovery hardening + durable handoff.
//
// Two-stage checkout:
//
//   Stage 1 (collect)  Buyer enters NAME, EMAIL, PHONE (+ optional note)
//                      and presses "Proceed with order". The form POSTs
//                      the cart + contact to /api/im-chat/checkout which
//                      opens a new HQ conversation and installs an
//                      HttpOnly session cookie (`im-chk-active`).
//
//   Stage 2 (chat)     The page swaps in-place to a live chat window:
//                        · blue (brand-navy) background matching the
//                          landing-page main center container,
//                        · yellow (brand-gold) curved header + footer
//                          input bar,
//                        · cart snapshot panel pinned at top,
//                        · conversation polls every 6 s for HQ replies,
//                        · buyer messages append via the existing
//                          /api/im-chat/conversations/[id]/messages
//                          route — authenticated by the HttpOnly cookie.
//
// Review fixes applied:
//   1. Recovery:         Mount reads GET /api/im-chat/checkout/active;
//                        a logged-in checkout session reappears after
//                        refresh. NO bearer token stored in JS / React
//                        state / localStorage — the HttpOnly cookie
//                        carries the token, the client never reads it.
//   2. Durable handoff:  An `idempotency_key` is minted once per
//                        mount (`useRef` + crypto.randomUUID) and sent
//                        in the checkout POST. A retried submit with
//                        the same key returns the SAME conversation,
//                        so a lost-response retry never creates a
//                        second thread. The cart clears ONLY after the
//                        API confirms persistence (`onOpened`
//                        callback, success branch only).
//   3. Routing reason:   Handled server-side — the route uses
//                        `cart_enquiry`, not `wa_disabled_on_listing`.
//
// HQ reads these conversations in /hq/enquiries — the checkout record
// sits alongside product-scope enquiries in the same inbox.
//
// No payment is captured anywhere in this flow.
// ─────────────────────────────────────────────────────────────────────────

import * as React from 'react';
import Link from 'next/link';
import { useSyncExternalStore } from 'react';
import { ArrowRight, Send, X, Loader2 } from 'lucide-react';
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
import type {
  ImChatConversationForGuest,
  ImChatMessage,
} from '@/lib/im-chat/types';

const EMPTY: ReadonlyArray<ImCartItem> = [];

function useCart(): ReadonlyArray<ImCartItem> {
  return useSyncExternalStore(
    subscribe,
    getCart,
    () => EMPTY as ImCartItem[],
  );
}

/**
 * Checkout session state. The server-held guest token is NOT part of
 * this record — it lives in the HttpOnly `im-chk-active` cookie and
 * is auto-attached by the browser on every same-origin fetch. The
 * conversation_id is public (it's just an opaque identifier; it is
 * also included in the URL of every poll).
 */
type ChatSession = {
  conversation_id: string;
  cart_snapshot: ReadonlyArray<ImCartItem>;
};

/** Reasonable UUID generator. Prefers crypto.randomUUID; falls back
 *  to a timestamp + random hex for the rare older browser. The key
 *  only needs to be unique within this tab's lifetime. */
function mintIdempotencyKey(): string {
  try {
    const anyCrypto = (globalThis as unknown as {
      crypto?: { randomUUID?: () => string };
    }).crypto;
    if (anyCrypto?.randomUUID) return anyCrypto.randomUUID();
  } catch {
    // fall through
  }
  return `k_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 10)}`;
}

export function CheckoutClient({ locale }: { locale: 'en' | 'id' }) {
  const items = useCart();
  const count = items.reduce((s, it) => s + it.quantity, 0);

  const [session, setSession] = React.useState<ChatSession | null>(null);
  const [recoveryChecked, setRecoveryChecked] = React.useState(false);

  // Recovery: on mount, ask the server whether this browser has an
  // active checkout session (cookie). If yes, restore straight into
  // the chat panel so a refresh doesn't strand the buyer.
  React.useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const res = await fetch('/api/im-chat/checkout/active', {
          method: 'GET',
          cache: 'no-store',
          credentials: 'same-origin',
        });
        if (cancelled) return;
        if (res.status === 200) {
          const data = (await res.json()) as {
            ok?: boolean;
            conversation_id?: string;
            conversation?: ImChatConversationForGuest;
          };
          if (data.ok && data.conversation_id && data.conversation) {
            // Reconstruct a cart snapshot from the conversation's
            // first buyer message — it was the authoritative record.
            // We keep this minimal (no price arithmetic) since the
            // first message body already carries the human-readable
            // totals; the client just displays "cart no longer shown
            // — see first message".
            setSession({
              conversation_id: data.conversation_id,
              cart_snapshot: EMPTY,
            });
          }
        }
      } catch {
        // Recovery is best-effort — silent failure is fine.
      } finally {
        if (!cancelled) setRecoveryChecked(true);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  if (session) {
    return <ChatPanel locale={locale} session={session} onClose={() => setSession(null)} />;
  }

  // While the recovery check is in flight, don't flash the "cart empty"
  // state at a returning user who DOES have an active session.
  if (!recoveryChecked) {
    return (
      <section className="relative z-10 mx-auto mt-10 w-full max-w-container px-4">
        <div className="rounded-2xl border border-brand-card-border bg-brand-card-dark p-6 text-center">
          <p className="text-sm text-brand-cream/80">Loading…</p>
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
    <CheckoutForm
      locale={locale}
      items={items}
      onOpened={(conversationId) => {
        // Only reached when the server confirmed persistence (HTTP 200
        // + ok:true + conversation_id). Capturing the snapshot BEFORE
        // clearing means the chat panel keeps showing the attached
        // cart even though the cart store is now empty for a next
        // session.
        setSession({
          conversation_id: conversationId,
          cart_snapshot: [...items],
        });
        clearCart();
      }}
    />
  );
}

// ─────────────────────────────────────────────────────────────────────────
// Stage 1 — Collect name / email / phone.
// ─────────────────────────────────────────────────────────────────────────

function CheckoutForm({
  locale,
  items,
  onOpened,
}: {
  locale: 'en' | 'id';
  items: ReadonlyArray<ImCartItem>;
  onOpened: (conversationId: string) => void;
}) {
  const feeBreakdown = calcCartFee(items);
  const totalLabels = feeBreakdown.byCurrency.map((g) =>
    formatPrice({ priceMinor: g.totalMinor, currency: g.currency, locale }),
  );
  const count = items.reduce((s, it) => s + it.quantity, 0);

  const defaultCountry =
    COUNTRY_DIAL_CODES.find((c) => (locale === 'id' ? c.iso === 'ID' : c.iso === 'GB')) ??
    COUNTRY_DIAL_CODES[0]!;

  const [name, setName] = React.useState('');
  const [email, setEmail] = React.useState('');
  const [dialIso, setDialIso] = React.useState(defaultCountry.iso);
  const [phoneNumber, setPhoneNumber] = React.useState('');
  const [notes, setNotes] = React.useState('');
  const [consent, setConsent] = React.useState(false);
  const [submitting, setSubmitting] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);

  // Idempotency key minted ONCE per form mount. A retried submit —
  // same tab, same cart, same contact — sends the same key, and the
  // server returns the same conversation instead of minting a second.
  // The key is regenerated only when the component remounts (e.g. the
  // user closed the chat panel and returned to a fresh form).
  const idempotencyKeyRef = React.useRef<string>('');
  if (!idempotencyKeyRef.current) idempotencyKeyRef.current = mintIdempotencyKey();

  const selectedDial =
    COUNTRY_DIAL_CODES.find((c) => c.iso === dialIso) ?? defaultCountry;

  const emailValid = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim());
  const phoneDigits = phoneNumber.replace(/\D/g, '');
  const phoneValid = phoneDigits.length >= 4 && phoneDigits.length <= 14;
  const canSubmit =
    count > 0 &&
    name.trim().length >= 2 &&
    emailValid &&
    phoneValid &&
    consent &&
    !submitting;

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!canSubmit) return;
    setSubmitting(true);
    setError(null);
    try {
      const payload = {
        guest_contact: {
          name: name.trim(),
          email: email.trim().toLowerCase(),
          phone_country_iso: selectedDial.iso,
          phone_country_prefix: selectedDial.prefix,
          phone_national: phoneDigits,
          consent_privacy: true,
        },
        items: items.map((it) => ({
          id: it.id,
          name: it.name,
          supplier_display_name: it.supplier_display_name,
          price_minor: it.price_minor,
          currency: it.currency,
          quantity: it.quantity,
          variants: it.variants,
          image_url: it.image_url,
        })),
        notes: notes.trim() || undefined,
        idempotency_key: idempotencyKeyRef.current,
      };
      const res = await fetch('/api/im-chat/checkout', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify(payload),
        credentials: 'same-origin',
      });
      const data: unknown = await res.json().catch(() => ({}));
      const asRec = (data ?? {}) as {
        ok?: boolean;
        error?: string;
        conversation_id?: string;
      };
      if (!res.ok || !asRec.ok || !asRec.conversation_id) {
        throw new Error(asRec.error ?? `Submission failed (${res.status})`);
      }
      // Only on confirmed persistence: hand off to the chat panel.
      // `onOpened` will clearCart() — the cart survives any error
      // branch above.
      onOpened(asRec.conversation_id);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Submission failed');
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <section className="relative z-10 mx-auto mt-6 w-full max-w-container px-4">
      <form
        onSubmit={handleSubmit}
        className="rounded-2xl border border-brand-card-border bg-[#FAF3E7] p-5 text-[#0B0F1A]"
        noValidate
      >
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

        <FieldLabel>
          Note to supplier <span className="text-[#6B7280]">optional</span>
        </FieldLabel>
        <textarea
          rows={3}
          value={notes}
          onChange={(e) => setNotes(e.target.value)}
          placeholder="Shipping country, timing, packaging, finishes — anything the sales team should know."
          className="mb-4 w-full resize-y rounded-lg border-[1.5px] border-[rgba(255,114,0,0.55)] bg-white px-3 py-3 text-sm text-[#0B0F1A] placeholder:text-[#9CA3AF] focus:border-[#FF7200] focus:outline-none"
        />

        <label className="mb-4 flex cursor-pointer items-start gap-2 text-[11px] leading-relaxed text-[#3C4858]">
          <input
            type="checkbox"
            checked={consent}
            onChange={(e) => setConsent(e.target.checked)}
            className="mt-0.5 h-4 w-4 flex-none"
          />
          <span>
            I agree the IndoniseaMade sales team may contact me by email,
            phone, or on this chat to confirm pricing, availability and
            shipping for the items in my cart.
          </span>
        </label>

        {error ? (
          <p className="mb-3 rounded-md border border-red-500/40 bg-red-500/10 px-3 py-2 text-xs text-red-700">
            {error}
          </p>
        ) : null}

        <button
          type="submit"
          disabled={!canSubmit}
          className="inline-flex h-[52px] w-full items-center justify-center gap-2 rounded-full bg-[#FF7200] px-5 text-sm font-black uppercase tracking-wide text-white shadow-[0_10px_24px_rgba(255,122,0,0.33)] transition hover:brightness-105 focus:outline-none focus:ring-2 focus:ring-brand-navy disabled:cursor-not-allowed disabled:bg-[rgba(255,114,0,0.35)]"
        >
          {submitting ? (
            <>
              <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
              Opening chat…
            </>
          ) : (
            <>
              Proceed with order
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </>
          )}
        </button>

        <p className="mt-3 text-center text-[11px] leading-relaxed text-[#6B7280]">
          No payment is captured. Proceed opens a live chat with the
          IndoniseaMade sales team — your cart is attached so they can
          confirm availability and pricing.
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

// ─────────────────────────────────────────────────────────────────────────
// Stage 2 — In-page chat panel. Blue background, yellow curved header
// + footer input, cart snapshot pinned at the top.
//
// All fetches rely on the browser auto-attaching the HttpOnly session
// cookie installed by POST /api/im-chat/checkout (and by GET
// /api/im-chat/checkout/active on recovery). No bearer token is ever
// held in JavaScript.
// ─────────────────────────────────────────────────────────────────────────

function ChatPanel({
  locale,
  session,
  onClose,
}: {
  locale: 'en' | 'id';
  session: ChatSession;
  onClose: () => void;
}) {
  const [conversation, setConversation] =
    React.useState<ImChatConversationForGuest | null>(null);
  const [draft, setDraft] = React.useState('');
  const [sending, setSending] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);
  const [polling, setPolling] = React.useState(true);

  const scrollRef = React.useRef<HTMLDivElement | null>(null);

  const fetchOnce = React.useCallback(async () => {
    try {
      const res = await fetch(
        `/api/im-chat/conversations/${encodeURIComponent(session.conversation_id)}`,
        {
          method: 'GET',
          credentials: 'same-origin',
          cache: 'no-store',
        },
      );
      if (!res.ok) {
        // 404 or 401 means the server lost the thread or the cookie is
        // invalid. Stop polling but keep the panel so the user can read
        // the error.
        setPolling(false);
        setError(`Could not reach the conversation (${res.status}).`);
        return;
      }
      const data = (await res.json()) as {
        ok: boolean;
        conversation?: ImChatConversationForGuest;
        error?: string;
      };
      if (data.ok && data.conversation) {
        setConversation(data.conversation);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Network error');
    }
  }, [session.conversation_id]);

  // Initial fetch + 6 s poll.
  React.useEffect(() => {
    void fetchOnce();
    if (!polling) return;
    const h = window.setInterval(() => {
      void fetchOnce();
    }, 6000);
    return () => window.clearInterval(h);
  }, [fetchOnce, polling]);

  // Auto-scroll to latest message when the thread grows.
  React.useEffect(() => {
    const el = scrollRef.current;
    if (!el) return;
    el.scrollTop = el.scrollHeight;
  }, [conversation?.messages.length]);

  async function sendMessage(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const body = draft.trim();
    if (!body || sending) return;
    setSending(true);
    setError(null);
    try {
      const res = await fetch(
        `/api/im-chat/conversations/${encodeURIComponent(session.conversation_id)}/messages`,
        {
          method: 'POST',
          headers: { 'content-type': 'application/json' },
          credentials: 'same-origin',
          body: JSON.stringify({ message: body }),
        },
      );
      const data = (await res.json()) as {
        ok: boolean;
        conversation?: ImChatConversationForGuest;
        error?: string;
      };
      if (!res.ok || !data.ok) {
        throw new Error(data.error ?? `Send failed (${res.status})`);
      }
      if (data.conversation) setConversation(data.conversation);
      setDraft('');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Send failed');
    } finally {
      setSending(false);
    }
  }

  // The cart snapshot shown in the header is the snapshot captured at
  // handoff. After a recovery (page refresh → /active), we don't have
  // the original cart JS state — we show only totals derived from the
  // persisted first message (which the server built from the
  // validated items and still includes in the thread).
  const totals = React.useMemo(() => {
    if (session.cart_snapshot.length === 0) return [] as string[];
    const by = new Map<string, number>();
    for (const it of session.cart_snapshot) {
      by.set(it.currency, (by.get(it.currency) ?? 0) + it.price_minor * it.quantity);
    }
    return Array.from(by.entries()).map(([c, m]) =>
      formatPrice({ priceMinor: m, currency: c, locale }),
    );
  }, [session.cart_snapshot, locale]);

  const messages: ReadonlyArray<ImChatMessage> = conversation?.messages ?? [];
  const isRecovered = session.cart_snapshot.length === 0;

  return (
    <section
      className="relative z-10 mx-auto mt-6 w-full max-w-container px-4"
      aria-label="Order chat"
    >
      {/* Outer card — blue (brand-navy) backdrop mirroring the landing
          page's main center container. */}
      <div className="overflow-hidden rounded-3xl border border-brand-gold/40 bg-brand-navy shadow-[0_20px_60px_rgba(0,0,0,0.45)]">
        {/* Header — yellow pill with curved left + right edges. */}
        <header className="relative">
          <div className="flex items-center justify-between gap-3 rounded-b-3xl bg-brand-gold px-5 py-3 text-brand-navy">
            <div className="flex min-w-0 flex-col">
              <h2 className="truncate text-sm font-black uppercase tracking-wider">
                Order chat with IndoniseaMade
              </h2>
              <p className="truncate text-[11px] font-semibold text-brand-navy/70">
                {conversation
                  ? conversation.status === 'HQ_REPLIED'
                    ? 'Sales team has replied'
                    : conversation.status === 'OPEN'
                      ? 'Waiting for the sales team to reply'
                      : conversation.status
                  : 'Opening conversation…'}
              </p>
            </div>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close chat"
              className="inline-flex h-9 w-9 flex-none items-center justify-center rounded-full bg-brand-navy/10 text-brand-navy transition hover:bg-brand-navy/20"
            >
              <X className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>
        </header>

        {/* Cart snapshot pinned below the header. Scrolls with page.
            On a recovered session (page refresh), the JS cart snapshot
            is gone — the first message in the thread itself carries
            the full cart details as plain text. */}
        {isRecovered ? (
          <div className="border-b border-white/10 bg-brand-navy/80 px-5 py-4 text-[11px] text-brand-cream/80">
            Your cart details are in the first message of this thread
            below.
          </div>
        ) : (
          <div className="border-b border-white/10 bg-brand-navy/80 px-5 py-4">
            <div className="mb-2 flex items-center justify-between">
              <h3 className="text-[11px] font-black uppercase tracking-wider text-brand-gold">
                Cart attached to this chat
              </h3>
              <span className="text-[11px] font-semibold text-brand-cream/80">
                {totals.length > 0 ? totals.join(' · ') : ''}
              </span>
            </div>
            <ul className="space-y-1.5">
              {session.cart_snapshot.map((it) => (
                <li
                  key={it.key}
                  className="flex items-start justify-between gap-3 text-[12px] leading-snug text-brand-cream/90"
                >
                  <div className="min-w-0 flex-1">
                    <div className="truncate font-semibold text-brand-cream">
                      {it.quantity}× {it.name}
                    </div>
                    <div className="truncate text-[11px] text-brand-cream/60">
                      {it.supplier_display_name || 'Supplier pending'}
                      {it.variants.length > 0 ? ` · ${it.variants.join(', ')}` : ''}
                    </div>
                  </div>
                  <div className="flex-none font-bold text-brand-cream">
                    {formatPrice({
                      priceMinor: it.price_minor * it.quantity,
                      currency: it.currency,
                      locale,
                    })}
                  </div>
                </li>
              ))}
            </ul>
          </div>
        )}

        {/* Message list. */}
        <div
          ref={scrollRef}
          className="max-h-[48vh] min-h-[280px] overflow-y-auto bg-brand-navy px-5 py-4"
        >
          {messages.length === 0 ? (
            <div className="flex h-full items-center justify-center py-12 text-center text-[12px] text-brand-cream/60">
              Preparing your enquiry…
            </div>
          ) : (
            <ul className="space-y-3">
              {messages.map((m) => (
                <MessageBubble key={m.id} message={m} />
              ))}
            </ul>
          )}
        </div>

        {/* Footer — yellow curved input bar. */}
        <form
          onSubmit={sendMessage}
          className="flex items-center gap-2 rounded-t-3xl bg-brand-gold px-4 py-3"
        >
          <input
            type="text"
            value={draft}
            onChange={(e) => setDraft(e.target.value)}
            placeholder="Type a reply to the sales team…"
            aria-label="Reply"
            maxLength={4000}
            className="h-11 flex-1 rounded-full border border-brand-navy/20 bg-white px-4 text-sm text-brand-navy placeholder:text-brand-navy/50 focus:border-brand-navy focus:outline-none"
          />
          <button
            type="submit"
            disabled={!draft.trim() || sending}
            aria-label="Send"
            className="inline-flex h-11 w-11 flex-none items-center justify-center rounded-full bg-brand-navy text-brand-gold transition hover:bg-brand-navy/90 disabled:opacity-40"
          >
            {sending ? (
              <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
            ) : (
              <Send className="h-4 w-4" aria-hidden="true" />
            )}
          </button>
        </form>
        {error ? (
          <p className="border-t border-red-500/40 bg-red-500/10 px-5 py-2 text-[11px] text-red-200">
            {error}
          </p>
        ) : null}
      </div>
    </section>
  );
}

function MessageBubble({ message }: { message: ImChatMessage }) {
  const isBuyer = message.author_kind === 'buyer';
  const time = new Date(message.created_at_iso).toLocaleTimeString([], {
    hour: '2-digit',
    minute: '2-digit',
  });
  return (
    <li className={isBuyer ? 'flex justify-end' : 'flex justify-start'}>
      <div
        className={
          isBuyer
            ? 'max-w-[82%] rounded-2xl rounded-br-sm bg-brand-gold px-3.5 py-2 text-brand-navy shadow-md'
            : 'max-w-[82%] rounded-2xl rounded-bl-sm bg-brand-navy-card px-3.5 py-2 text-brand-cream shadow-md ring-1 ring-brand-gold/20'
        }
      >
        <div
          className={
            isBuyer
              ? 'mb-0.5 text-[9.5px] font-black uppercase tracking-wider text-brand-navy/70'
              : 'mb-0.5 text-[9.5px] font-black uppercase tracking-wider text-brand-gold/90'
          }
        >
          {isBuyer ? message.author_name || 'You' : 'IndoniseaMade sales'} · {time}
        </div>
        <div className="whitespace-pre-wrap break-words text-[12.5px] leading-snug">
          {message.body}
        </div>
      </div>
    </li>
  );
}
