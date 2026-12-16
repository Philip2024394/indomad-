// src/app/hq/enquiries/[conversationId]/page.tsx
//
// ─────────────────────────────────────────────────────────────────────────
// HQ · Enquiries · detail screen
// Owner authorisation 2026-12-15 — GUEST-FIRST CUSTOMER JOURNEY.
// Shows a single guest conversation with: buyer contact details, product
// snapshot (image + name + id + link to live product page), full
// message history, and a reply box. Dev-only.
//
// This file is the server shell; the reply form is a small client
// component so the staff member can type-and-send without a full round
// trip. The server page re-reads the conversation on every mount so it
// starts with the authoritative state.
// ─────────────────────────────────────────────────────────────────────────

import Link from 'next/link';
import Image from 'next/image';
import { notFound } from 'next/navigation';
import type { Metadata } from 'next';

import { getConversationForHQ } from '@/lib/im-chat/server-store';
import { formatPrice } from '@/lib/im-cart/format-price';
import { HqReplyBox } from './_reply-box';
import { HqStatusControls } from './_status-controls';

export const dynamic = 'force-dynamic';

export const metadata: Metadata = {
  title: 'HQ · Enquiry',
  robots: { index: false, follow: false },
};

function endpointEnabled(): boolean {
  if (process.env.HQ_DEV_API_ENABLED === 'true') return true;
  return process.env.NODE_ENV !== 'production';
}

function formatDate(iso: string): string {
  try {
    const d = new Date(iso);
    return d.toISOString().replace('T', ' ').slice(0, 16) + 'Z';
  } catch {
    return iso;
  }
}

export default async function HqEnquiryDetailPage(props: {
  params: Promise<{ conversationId: string }>;
}) {
  if (!endpointEnabled()) notFound();
  const { conversationId } = await props.params;
  const conversation = getConversationForHQ(conversationId);
  if (!conversation) notFound();

  return (
    <main
      style={{
        padding: '20px 20px 48px',
        maxWidth: 920,
        margin: '0 auto',
        fontFamily:
          "-apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, 'Helvetica Neue', Arial",
        color: '#141821',
      }}
    >
      <nav style={{ marginBottom: 12 }}>
        <Link
          href="/hq/enquiries"
          style={{ fontSize: 12, color: '#6a4a0f', textDecoration: 'none' }}
        >
          ← Back to inbox
        </Link>
      </nav>

      <header
        style={{
          display: 'flex',
          gap: 14,
          padding: 14,
          borderRadius: 10,
          border: '1px solid rgba(20,24,33,0.14)',
          background: '#fff',
          marginBottom: 14,
        }}
      >
        {conversation.product.product_image_url ? (
          <Image
            src={conversation.product.product_image_url}
            alt={conversation.product.product_name}
            width={96}
            height={96}
            style={{
              width: 96,
              height: 96,
              objectFit: 'contain',
              borderRadius: 8,
              flexShrink: 0,
            }}
          />
        ) : (
          <div
            style={{
              width: 96,
              height: 96,
              borderRadius: 8,
              background: '#d9c9a4',
              flexShrink: 0,
            }}
          />
        )}
        <div style={{ flex: '1 1 auto', minWidth: 0 }}>
          <div
            style={{
              fontSize: 11,
              fontWeight: 700,
              letterSpacing: '0.18em',
              textTransform: 'uppercase',
              color: '#6a4a0f',
            }}
          >
            Product
          </div>
          <div style={{ fontSize: 16, fontWeight: 600 }}>
            {conversation.product.product_name}
          </div>
          <div style={{ fontSize: 12, color: '#55606f' }}>
            ID {conversation.product.product_id} · {conversation.product.supplier_display_name}
          </div>
          <div style={{ marginTop: 4 }}>
            <Link
              href={conversation.product.product_page_path}
              target="_blank"
              rel="noreferrer"
              style={{ fontSize: 12, color: '#141821' }}
            >
              Open product page ↗
            </Link>
          </div>
          {conversation.product.factory_id ? (
            <div style={{ fontSize: 12.5, color: '#3a3a3a', marginTop: 4 }}>
              <strong>
                {conversation.product.factory_id === conversation.product.product_id
                  ? 'Factory enquiry:'
                  : 'From factory gallery:'}
              </strong>{' '}
              <Link
                href={`/factories/${encodeURIComponent(conversation.product.factory_id)}`}
                target="_blank"
                rel="noreferrer"
                style={{ color: '#141821' }}
              >
                {conversation.product.factory_id}
              </Link>
            </div>
          ) : null}
          {conversation.product.variants.length > 0 ? (
            <div style={{ fontSize: 12, color: '#55606f', marginTop: 4 }}>
              Variants of interest: {conversation.product.variants.join(', ')}
            </div>
          ) : null}
        </div>
      </header>

      <section
        style={{
          padding: 14,
          borderRadius: 10,
          border: '1px solid rgba(20,24,33,0.14)',
          background: '#fff',
          marginBottom: 14,
        }}
      >
        <div
          style={{
            fontSize: 11,
            fontWeight: 700,
            letterSpacing: '0.18em',
            textTransform: 'uppercase',
            color: '#6a4a0f',
            marginBottom: 6,
          }}
        >
          Customer
        </div>
        <div style={{ fontSize: 14 }}>
          <strong>{conversation.guest_contact.name}</strong>
        </div>
        <div style={{ fontSize: 13, color: '#3a3a3a' }}>
          Email:{' '}
          <a href={`mailto:${conversation.guest_contact.email}`}>
            {conversation.guest_contact.email}
          </a>
        </div>
        <div style={{ fontSize: 13, color: '#3a3a3a' }}>
          Phone:{' '}
          <a href={`tel:${conversation.guest_contact.phone_e164}`}>
            {conversation.guest_contact.phone_e164}
          </a>{' '}
          <span style={{ color: '#55606f' }}>
            ({conversation.guest_contact.phone_country_iso})
          </span>
        </div>
        <div style={{ fontSize: 12, color: '#55606f', marginTop: 4 }}>
          Opened {formatDate(conversation.created_at_iso)} · last activity{' '}
          {formatDate(conversation.updated_at_iso)} · conversation ID{' '}
          <code>{conversation.id}</code>
        </div>
      </section>

      {/* Durable cart snapshot — populated by POST /api/im-chat/checkout
          (cart-scope enquiries). Rendered as a structured table so HQ
          can read every line without parsing the first message body. */}
      {conversation.cart_snapshot && conversation.cart_snapshot.length > 0 ? (
        <section
          style={{
            padding: 14,
            borderRadius: 10,
            border: '1px solid rgba(20,24,33,0.14)',
            background: '#fff',
            marginBottom: 14,
          }}
        >
          <div
            style={{
              fontSize: 11,
              fontWeight: 700,
              letterSpacing: '0.18em',
              textTransform: 'uppercase',
              color: '#6a4a0f',
              marginBottom: 8,
            }}
          >
            Cart attached to this enquiry · {conversation.cart_snapshot.length}{' '}
            {conversation.cart_snapshot.length === 1 ? 'line' : 'lines'}
          </div>
          <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 13 }}>
            <thead>
              <tr style={{ textAlign: 'left', color: '#55606f' }}>
                <th style={{ padding: '4px 6px', fontWeight: 600 }}>Item</th>
                <th style={{ padding: '4px 6px', fontWeight: 600 }}>Supplier</th>
                <th style={{ padding: '4px 6px', fontWeight: 600, textAlign: 'right' }}>Qty</th>
                <th style={{ padding: '4px 6px', fontWeight: 600, textAlign: 'right' }}>
                  Unit
                </th>
                <th style={{ padding: '4px 6px', fontWeight: 600, textAlign: 'right' }}>
                  Line
                </th>
              </tr>
            </thead>
            <tbody>
              {conversation.cart_snapshot.map((line, idx) => (
                <tr
                  key={`${line.id}-${idx}`}
                  style={{ borderTop: '1px solid rgba(20,24,33,0.08)' }}
                >
                  <td style={{ padding: '6px', verticalAlign: 'top' }}>
                    <div style={{ fontWeight: 600 }}>{line.name}</div>
                    <div style={{ fontSize: 11, color: '#55606f' }}>
                      ID <code>{line.id}</code>
                      {line.variants.length > 0 ? ` · ${line.variants.join(', ')}` : ''}
                    </div>
                  </td>
                  <td style={{ padding: '6px', verticalAlign: 'top', color: '#3a3a3a' }}>
                    {line.supplier_display_name ?? '—'}
                  </td>
                  <td
                    style={{
                      padding: '6px',
                      verticalAlign: 'top',
                      textAlign: 'right',
                      fontVariantNumeric: 'tabular-nums',
                    }}
                  >
                    {line.quantity}
                  </td>
                  <td
                    style={{
                      padding: '6px',
                      verticalAlign: 'top',
                      textAlign: 'right',
                      fontVariantNumeric: 'tabular-nums',
                    }}
                  >
                    {formatPrice({
                      priceMinor: line.price_minor,
                      currency: line.currency,
                      locale: 'en',
                    })}
                  </td>
                  <td
                    style={{
                      padding: '6px',
                      verticalAlign: 'top',
                      textAlign: 'right',
                      fontVariantNumeric: 'tabular-nums',
                      fontWeight: 600,
                    }}
                  >
                    {formatPrice({
                      priceMinor: line.price_minor * line.quantity,
                      currency: line.currency,
                      locale: 'en',
                    })}
                  </td>
                </tr>
              ))}
            </tbody>
            <tfoot>
              {Array.from(
                conversation.cart_snapshot
                  .reduce((m, line) => {
                    m.set(
                      line.currency,
                      (m.get(line.currency) ?? 0) + line.price_minor * line.quantity,
                    );
                    return m;
                  }, new Map<string, number>())
                  .entries(),
              ).map(([currency, totalMinor]) => (
                <tr key={currency} style={{ borderTop: '1px solid rgba(20,24,33,0.14)' }}>
                  <td colSpan={4} style={{ padding: '6px', textAlign: 'right', color: '#55606f' }}>
                    Subtotal ({currency})
                  </td>
                  <td
                    style={{
                      padding: '6px',
                      textAlign: 'right',
                      fontVariantNumeric: 'tabular-nums',
                      fontWeight: 700,
                    }}
                  >
                    {formatPrice({ priceMinor: totalMinor, currency, locale: 'en' })}
                  </td>
                </tr>
              ))}
            </tfoot>
          </table>
          {conversation.cart_notes ? (
            <div
              style={{
                marginTop: 10,
                padding: '8px 10px',
                background: '#faf1dd',
                borderRadius: 6,
                fontSize: 13,
                color: '#3a3a3a',
                whiteSpace: 'pre-wrap',
              }}
            >
              <strong style={{ display: 'block', fontSize: 11, color: '#6a4a0f' }}>
                Buyer note
              </strong>
              {conversation.cart_notes}
            </div>
          ) : null}
          <p style={{ fontSize: 11, color: '#55606f', marginTop: 8 }}>
            Prices quoted here are the cart figures the buyer saw at submit
            time — final pricing is confirmed by HQ before anything proceeds.
          </p>
        </section>
      ) : null}

      {/* Routing summary — frozen at submit time. Shown for both routing
          kinds so HQ staff can see how the enquiry reached us. */}
      <section
        style={{
          padding: 14,
          borderRadius: 10,
          border: '1px solid rgba(20,24,33,0.14)',
          background:
            conversation.routing.kind === 'LOCAL_WA' ? '#e9f3e4' : '#fff',
          marginBottom: 14,
        }}
      >
        <div
          style={{
            fontSize: 11,
            fontWeight: 700,
            letterSpacing: '0.18em',
            textTransform: 'uppercase',
            color: '#6a4a0f',
            marginBottom: 6,
          }}
        >
          Routing
        </div>
        {conversation.routing.kind === 'LOCAL_WA' ? (
          <>
            <div style={{ fontSize: 14 }}>
              <strong>Local Direct Trade · WhatsApp</strong> (
              {conversation.routing.listing_kind.replace('_', ' ')})
            </div>
            <div style={{ fontSize: 13, color: '#3a3a3a', marginTop: 2 }}>
              Destination: <code>{conversation.routing.whatsapp_destination_e164}</code>
            </div>
            <div style={{ fontSize: 13, color: '#3a3a3a', marginTop: 2 }}>
              Buyer consent to share email + phone:{' '}
              <strong>
                {conversation.routing.share_contact_with_seller ? 'YES' : 'NO'}
              </strong>
            </div>
            <p style={{ fontSize: 12, color: '#55606f', marginTop: 8 }}>
              The buyer was handed a <code>wa.me/...</code> deep link. Opening
              that link does <strong>not</strong> prove the message was sent —
              this status will not auto-advance. Mark it resolved manually only
              when you have confirmation outside the platform.
            </p>
          </>
        ) : (
          <>
            <div style={{ fontSize: 14 }}>
              <strong>International Managed Trade · HQ inbox</strong>
            </div>
            <div style={{ fontSize: 13, color: '#55606f', marginTop: 2 }}>
              Reason: {conversation.routing.reason.replace(/_/g, ' ')}
            </div>
          </>
        )}
      </section>

      <section
        style={{
          padding: 14,
          borderRadius: 10,
          border: '1px solid rgba(20,24,33,0.14)',
          background: '#faf1dd',
          marginBottom: 14,
          display: 'flex',
          flexDirection: 'column',
          gap: 10,
        }}
      >
        {conversation.messages.map((m) => (
          <article
            key={m.id}
            style={{
              alignSelf: m.author_kind === 'buyer' ? 'flex-start' : 'flex-end',
              maxWidth: '84%',
              padding: '8px 12px',
              borderRadius: 10,
              background: m.author_kind === 'buyer' ? '#fff' : '#141821',
              color: m.author_kind === 'buyer' ? '#141821' : '#f6ebd4',
              whiteSpace: 'pre-wrap',
              wordBreak: 'break-word',
              fontSize: 14,
              boxShadow: '0 2px 6px rgba(0,0,0,0.08)',
            }}
          >
            <div
              style={{
                fontSize: 10.5,
                fontWeight: 700,
                letterSpacing: '0.1em',
                textTransform: 'uppercase',
                opacity: 0.6,
                marginBottom: 2,
              }}
            >
              {m.author_kind === 'buyer' ? 'Buyer' : 'HQ'} · {m.author_name} ·{' '}
              {formatDate(m.created_at_iso)}
            </div>
            {m.body}
          </article>
        ))}
      </section>

      {conversation.routing.kind === 'LOCAL_WA' ? (
        <section
          style={{
            padding: 14,
            borderRadius: 10,
            border: '1px dashed rgba(20,24,33,0.2)',
            background: '#fff',
            color: '#55606f',
            fontSize: 13,
          }}
        >
          In-app reply is disabled for Local Direct Trade enquiries — the buyer is on WhatsApp.
          Continue the conversation via the WhatsApp number recorded above.
        </section>
      ) : (
        <HqReplyBox conversationId={conversation.id} />
      )}

      <HqStatusControls
        conversationId={conversation.id}
        currentStatus={conversation.status}
      />

      {conversation.status_history && conversation.status_history.length > 0 ? (
        <section
          style={{
            padding: 14,
            borderRadius: 10,
            border: '1px solid rgba(20,24,33,0.14)',
            background: '#fff',
            marginTop: 14,
          }}
        >
          <div
            style={{
              fontSize: 11,
              fontWeight: 700,
              letterSpacing: '0.18em',
              textTransform: 'uppercase',
              color: '#6a4a0f',
              marginBottom: 6,
            }}
          >
            Status history
          </div>
          <ul style={{ fontSize: 13, color: '#3a3a3a', margin: 0, paddingLeft: 20 }}>
            {conversation.status_history.map((h) => (
              <li key={h.changed_at_iso + h.to}>
                {formatDate(h.changed_at_iso)} — <strong>{h.from}</strong> →{' '}
                <strong>{h.to}</strong> by <code>{h.changed_by}</code>
                {h.note ? ` · ${h.note}` : ''}
              </li>
            ))}
          </ul>
        </section>
      ) : null}
    </main>
  );
}
