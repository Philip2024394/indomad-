'use client';

/**
 * Shared enquiry list — rendered on both the buyer and seller
 * dashboards with different filter functions. Reads `im_enquiries_v1`
 * from localStorage via the enquiries store.
 *
 * Each row shows: the other side's display name, item count, most
 * recent message time, status pill, and an expandable thread view
 * with a reply input. Reply writes a new ImEnquiryMessage; the status
 * auto-bumps from SUBMITTED → IN_REPLY on the first seller reply.
 */

import * as React from 'react';
import Link from 'next/link';
import { MessageSquare, Send, CheckCircle2, X } from 'lucide-react';
import {
  listForBuyer,
  listForSeller,
  listForDemoHq,
  appendMessage,
  setStatus,
  subscribe,
} from '@/lib/im-enquiries/store';
import type { ImEnquiry, ImEnquiryStatus } from '@/lib/im-enquiries/types';
import { formatPrice } from '@/lib/im-cart/format-price';

type Perspective = 'buyer' | 'seller' | 'demo-hq';

interface EnquiryListProps {
  /** Perspective controls (a) which filter runs and (b) which author
   *  kind replies default to. */
  perspective: Perspective;
  /** Account id used for filtering. Required for buyer + seller
   *  perspectives; ignored for demo-hq which lists all mock-targeted
   *  enquiries. */
  accountId: string | null;
}

export function EnquiryList({ perspective, accountId }: EnquiryListProps) {
  const [enquiries, setEnquiries] = React.useState<ImEnquiry[]>([]);

  const refresh = React.useCallback(() => {
    if (perspective === 'demo-hq') {
      setEnquiries(listForDemoHq());
      return;
    }
    if (!accountId) {
      setEnquiries([]);
      return;
    }
    setEnquiries(
      perspective === 'buyer' ? listForBuyer(accountId) : listForSeller(accountId),
    );
  }, [perspective, accountId]);

  React.useEffect(() => {
    refresh();
    return subscribe(refresh);
  }, [refresh]);

  if (enquiries.length === 0) {
    return (
      <div className="mt-6 rounded-xl border border-brand-card-border bg-brand-card-dark/60 p-6 text-center">
        <p className="text-sm text-brand-cream/70">
          No enquiries yet.
        </p>
        <Link
          href="/find-products"
          className="mt-4 inline-flex items-center gap-2 rounded-md bg-brand-gold px-4 py-2 text-xs font-bold uppercase tracking-wide text-black hover:bg-brand-gold-deep"
        >
          Browse products
        </Link>
      </div>
    );
  }

  return (
    <ul className="mt-6 space-y-3">
      {enquiries.map((e) => (
        <EnquiryRow
          key={e.id}
          enquiry={e}
          perspective={perspective}
          currentAccountId={accountId}
        />
      ))}
    </ul>
  );
}

function statusPill(status: ImEnquiryStatus): React.ReactElement {
  const tone =
    status === 'SUBMITTED'
      ? 'border-amber-300/50 bg-amber-300/10 text-amber-100'
      : status === 'IN_REPLY'
        ? 'border-emerald-400/50 bg-emerald-400/10 text-emerald-200'
        : 'border-brand-card-border bg-brand-card-dark text-brand-cream/60';
  return (
    <span className={`inline-block rounded-sm border px-1.5 py-[2px] text-[0.55rem] font-bold uppercase tracking-[0.1em] ${tone}`}>
      {status.replace('_', ' ')}
    </span>
  );
}

function EnquiryRow({
  enquiry,
  perspective,
  currentAccountId,
}: {
  enquiry: ImEnquiry;
  perspective: Perspective;
  currentAccountId: string | null;
}) {
  const [open, setOpen] = React.useState(false);
  const [reply, setReply] = React.useState('');
  const [busy, setBusy] = React.useState(false);

  const otherSideName =
    perspective === 'buyer' ? enquiry.seller_display_name : enquiry.buyer_name;
  const itemCount = enquiry.items.reduce((s, it) => s + it.quantity, 0);
  const lastMessage = enquiry.messages[enquiry.messages.length - 1];

  function onReply() {
    const body = reply.trim();
    if (!body) return;
    setBusy(true);
    const authorKind = perspective === 'buyer' ? 'buyer' : 'seller';
    const authorName =
      authorKind === 'buyer' ? enquiry.buyer_name : enquiry.seller_display_name;
    appendMessage(enquiry.id, {
      authorKind,
      authorAccountId: currentAccountId,
      authorName,
      body,
    });
    setReply('');
    setBusy(false);
  }

  function onClose() {
    if (!window.confirm('Close this enquiry?')) return;
    setStatus(enquiry.id, 'CLOSED');
  }

  return (
    <li className="rounded-xl border border-brand-card-border bg-brand-card-dark/60 p-3">
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        className="flex w-full items-start justify-between gap-3 text-left"
      >
        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-2">
            <MessageSquare className="h-4 w-4 flex-none text-brand-gold" aria-hidden="true" />
            <p className="truncate text-sm font-bold text-brand-cream">
              {otherSideName}
            </p>
            {statusPill(enquiry.status)}
          </div>
          <p className="mt-1 text-[0.68rem] uppercase tracking-wide text-brand-cream/50">
            {itemCount} {itemCount === 1 ? 'item' : 'items'} · updated{' '}
            {new Date(enquiry.updated_at_iso).toLocaleString()}
          </p>
          {lastMessage ? (
            <p className="mt-1 line-clamp-2 text-[0.72rem] text-brand-cream/70">
              <span className="font-bold">
                {lastMessage.author_kind === 'buyer' ? 'Buyer:' : 'Seller:'}
              </span>{' '}
              {lastMessage.body}
            </p>
          ) : null}
        </div>
        <span className="mt-1 text-[0.65rem] font-bold uppercase tracking-wide text-brand-cream/60">
          {open ? 'Collapse' : 'Open'}
        </span>
      </button>

      {open ? (
        <div className="mt-3 space-y-3 border-t border-brand-card-border/60 pt-3">
          {/* Items snapshot */}
          <ul className="space-y-2">
            {enquiry.items.map((it, idx) => (
              <li
                key={idx}
                className="flex items-center gap-2 rounded-md bg-brand-card-input/60 px-2 py-1 text-[0.72rem] text-brand-cream"
              >
                {it.image_url ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={it.image_url} alt="" className="h-8 w-8 flex-none rounded bg-white object-contain" />
                ) : (
                  <span className="inline-block h-8 w-8 flex-none rounded bg-white" />
                )}
                <span className="min-w-0 flex-1 truncate">
                  {it.name}
                  {it.variants.length > 0 ? ` · ${it.variants.join(' / ')}` : ''}
                </span>
                <span className="whitespace-nowrap font-bold">
                  × {it.quantity} ·{' '}
                  {formatPrice({
                    priceMinor: it.price_minor * it.quantity,
                    currency: it.currency,
                    locale: 'en',
                  })}
                </span>
              </li>
            ))}
          </ul>

          {/* Buyer contact — seller side sees this; buyer side sees
              where their reply arrives. */}
          <dl className="grid grid-cols-[auto_1fr] gap-x-3 gap-y-0.5 text-[0.7rem]">
            <dt className="font-bold text-brand-cream/60">Buyer</dt>
            <dd className="text-brand-cream">{enquiry.buyer_name}</dd>
            <dt className="font-bold text-brand-cream/60">Email</dt>
            <dd className="text-brand-cream">{enquiry.buyer_email}</dd>
            <dt className="font-bold text-brand-cream/60">Phone</dt>
            <dd className="text-brand-cream">{enquiry.buyer_phone_e164}</dd>
            {enquiry.delivery_address ? (
              <>
                <dt className="font-bold text-brand-cream/60">Address</dt>
                <dd className="text-brand-cream">
                  {[
                    enquiry.delivery_address.street,
                    enquiry.delivery_address.city,
                    enquiry.delivery_address.region,
                    enquiry.delivery_address.postal,
                    enquiry.delivery_address.country,
                  ]
                    .filter(Boolean)
                    .join(', ')}
                </dd>
              </>
            ) : null}
          </dl>

          {/* Thread */}
          <ol className="space-y-2">
            {enquiry.messages.map((m) => {
              const isCurrent =
                (perspective === 'buyer' && m.author_kind === 'buyer') ||
                (perspective === 'seller' && m.author_kind === 'seller');
              return (
                <li
                  key={m.id}
                  className={
                    'rounded-md px-2 py-1.5 text-[0.72rem] leading-snug ' +
                    (isCurrent
                      ? 'bg-brand-gold/10 text-brand-cream'
                      : 'bg-brand-card-input/60 text-brand-cream/80')
                  }
                >
                  <p className="text-[0.62rem] font-bold uppercase tracking-wide text-brand-cream/60">
                    {m.author_name} · {new Date(m.created_at_iso).toLocaleString()}
                  </p>
                  <p className="mt-0.5 whitespace-pre-wrap">{m.body}</p>
                </li>
              );
            })}
          </ol>

          {/* Reply + close */}
          {enquiry.status !== 'CLOSED' ? (
            <div className="flex items-start gap-2">
              <textarea
                value={reply}
                onChange={(e) => setReply(e.target.value)}
                rows={2}
                placeholder={
                  perspective === 'buyer'
                    ? 'Reply to the seller…'
                    : 'Reply to the buyer…'
                }
                className="min-w-0 flex-1 rounded-md border border-brand-card-border bg-brand-card-input px-2 py-1.5 text-[0.75rem] text-brand-cream focus:border-brand-gold focus:outline-none"
              />
              <div className="flex flex-col gap-1">
                <button
                  type="button"
                  onClick={onReply}
                  disabled={busy || reply.trim().length === 0}
                  className="inline-flex items-center gap-1 rounded-md bg-brand-gold px-2.5 py-1 text-[0.65rem] font-bold uppercase tracking-wide text-black hover:bg-brand-gold-deep disabled:opacity-60"
                >
                  <Send className="h-3 w-3" aria-hidden="true" />
                  Send
                </button>
                <button
                  type="button"
                  onClick={onClose}
                  className="inline-flex items-center gap-1 rounded-md border border-brand-card-border bg-brand-card-dark/80 px-2.5 py-1 text-[0.65rem] font-bold uppercase tracking-wide text-brand-cream/80 hover:border-brand-gold/40"
                >
                  <X className="h-3 w-3" aria-hidden="true" />
                  Close
                </button>
              </div>
            </div>
          ) : (
            <p className="inline-flex items-center gap-1 rounded-md border border-brand-card-border bg-brand-card-dark px-2.5 py-1 text-[0.65rem] font-bold uppercase tracking-wide text-brand-cream/60">
              <CheckCircle2 className="h-3 w-3" aria-hidden="true" />
              Thread closed
            </p>
          )}
        </div>
      ) : null}
    </li>
  );
}
