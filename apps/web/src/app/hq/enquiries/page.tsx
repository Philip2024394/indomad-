// src/app/hq/enquiries/page.tsx
//
// ─────────────────────────────────────────────────────────────────────────
// HQ · Enquiries · list screen
// Owner authorisation 2026-12-15 — GUEST-FIRST CUSTOMER JOURNEY.
// Lists every guest conversation opened via the product-page "Ask Seller
// a Question" chat. Dev-only (notFound() in production without the
// HQ_DEV_API_ENABLED flag). Each row shows:
//   - buyer name + email
//   - product name + image
//   - most-recent message preview
//   - status badge
//   - timestamp
// ─────────────────────────────────────────────────────────────────────────

import Link from 'next/link';
import Image from 'next/image';
import { notFound } from 'next/navigation';
import type { Metadata } from 'next';

import { listConversationsForHQ } from '@/lib/im-chat/server-store';

export const dynamic = 'force-dynamic';

export const metadata: Metadata = {
  title: 'HQ · Enquiries',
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

function statusBadge(
  status: 'OPEN' | 'HQ_REPLIED' | 'CLOSED' | 'WHATSAPP_INITIATED' | 'RESOLVED',
) {
  const palette: Record<typeof status, { bg: string; fg: string; label: string }> = {
    OPEN: { bg: '#fff4cf', fg: '#5a3c00', label: 'OPEN · awaiting HQ reply' },
    HQ_REPLIED: { bg: '#d5ead1', fg: '#1f4d1b', label: 'HQ REPLIED' },
    CLOSED: { bg: '#e6e6e6', fg: '#3a3a3a', label: 'CLOSED' },
    WHATSAPP_INITIATED: {
      bg: '#e4f4dd',
      fg: '#1f4d1b',
      label: 'WHATSAPP INITIATED · off-platform',
    },
    RESOLVED: { bg: '#d8e8ff', fg: '#1b2b4d', label: 'RESOLVED · marked by HQ' },
  };
  const { bg, fg, label } = palette[status];
  return (
    <span
      style={{
        display: 'inline-block',
        padding: '2px 8px',
        borderRadius: 999,
        fontSize: 10.5,
        fontWeight: 700,
        letterSpacing: '0.08em',
        textTransform: 'uppercase',
        background: bg,
        color: fg,
      }}
    >
      {label}
    </span>
  );
}

export default function HqEnquiriesPage() {
  if (!endpointEnabled()) {
    notFound();
  }
  const conversations = listConversationsForHQ();

  return (
    <main
      style={{
        padding: '24px 20px 48px',
        maxWidth: 1040,
        margin: '0 auto',
        fontFamily:
          "-apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, 'Helvetica Neue', Arial",
        color: '#141821',
      }}
    >
      <header style={{ marginBottom: 20 }}>
        <p
          style={{
            fontSize: 11,
            letterSpacing: '0.2em',
            textTransform: 'uppercase',
            color: '#6a4a0f',
            margin: 0,
          }}
        >
          HQ · Enquiries
        </p>
        <h1 style={{ fontSize: 26, margin: '4px 0 2px 0' }}>Guest enquiries inbox</h1>
        <p style={{ fontSize: 13, color: '#55606f', margin: 0 }}>
          Every product-page "Ask Seller a Question" conversation lands here.{' '}
          <strong>{conversations.length}</strong>{' '}
          {conversations.length === 1 ? 'conversation' : 'conversations'} total.
        </p>
      </header>

      {conversations.length === 0 ? (
        <div
          style={{
            padding: 24,
            border: '1px dashed rgba(20,24,33,0.2)',
            borderRadius: 10,
            color: '#55606f',
            fontSize: 14,
          }}
        >
          No enquiries yet. Open any product page and use the "Ask Seller a Question" button
          to generate one.
        </div>
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
          {conversations.map((c) => {
            const last = c.messages[c.messages.length - 1];
            const preview = last ? last.body.slice(0, 140) : '';
            return (
              <Link
                key={c.id}
                href={`/hq/enquiries/${encodeURIComponent(c.id)}`}
                style={{
                  display: 'flex',
                  alignItems: 'stretch',
                  gap: 12,
                  padding: 12,
                  borderRadius: 10,
                  border: '1px solid rgba(20,24,33,0.12)',
                  background: '#fff',
                  textDecoration: 'none',
                  color: '#141821',
                }}
              >
                {c.product.product_image_url ? (
                  <Image
                    src={c.product.product_image_url}
                    alt={c.product.product_name}
                    width={72}
                    height={72}
                    style={{
                      width: 72,
                      height: 72,
                      objectFit: 'contain',
                      borderRadius: 6,
                      flexShrink: 0,
                    }}
                  />
                ) : (
                  <div
                    style={{
                      width: 72,
                      height: 72,
                      borderRadius: 6,
                      background: '#d9c9a4',
                      flexShrink: 0,
                    }}
                  />
                )}
                <div style={{ flex: '1 1 auto', minWidth: 0 }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', gap: 8 }}>
                    <div style={{ fontWeight: 600, fontSize: 14 }}>
                      {c.guest_contact.name}{' '}
                      <span style={{ color: '#55606f', fontWeight: 400 }}>
                        · {c.guest_contact.email}
                      </span>
                    </div>
                    {statusBadge(c.status)}
                  </div>
                  <div style={{ fontSize: 13, color: '#3a3a3a', marginTop: 4 }}>
                    <strong>Product:</strong> {c.product.product_name}{' '}
                    <span style={{ color: '#55606f' }}>(ID {c.product.product_id})</span>
                  </div>
                  {c.product.factory_id ? (
                    <div
                      style={{
                        fontSize: 12.5,
                        color: '#3a3a3a',
                        marginTop: 2,
                      }}
                    >
                      <strong>
                        {c.product.factory_id === c.product.product_id
                          ? 'Factory enquiry:'
                          : 'From factory gallery:'}
                      </strong>{' '}
                      <span style={{ color: '#55606f' }}>
                        {c.product.factory_id}
                      </span>
                    </div>
                  ) : null}
                  <div
                    style={{
                      fontSize: 12.5,
                      color: '#55606f',
                      marginTop: 4,
                      overflow: 'hidden',
                      display: '-webkit-box',
                      WebkitLineClamp: 2,
                      WebkitBoxOrient: 'vertical',
                    }}
                  >
                    {last ? (
                      <>
                        <em>
                          {last.author_kind === 'buyer' ? 'Buyer' : 'HQ'} ·{' '}
                          {formatDate(last.created_at_iso)}:
                        </em>{' '}
                        {preview}
                      </>
                    ) : null}
                  </div>
                </div>
              </Link>
            );
          })}
        </div>
      )}
    </main>
  );
}
