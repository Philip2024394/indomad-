// src/app/hq/factories/[factoryId]/whatsapp/page.tsx
//
// HQ · Factory WhatsApp routing · dev-only.
// Owner authorisation 2026-12-15 — LOCAL DIRECT TRADE / INTERNATIONAL
// MANAGED TRADE.
//
// Three actions the admin can take here: record a number, approve the
// factory (stamps timestamp + enables routing), revoke a previous
// approval. Backed by /api/hq-dev/factories/[factoryId]/whatsapp.

import Link from 'next/link';
import { notFound } from 'next/navigation';
import type { Metadata } from 'next';

import { IM_MOCK_FACTORIES } from '@/lib/im-factory/mock-catalogue';
import { getFactoryRoutingProjection, readFactoryOverrides } from '@/lib/im-factory/hq-overrides';
import { FactoryWhatsAppClient } from './_client';

export const dynamic = 'force-dynamic';

export const metadata: Metadata = {
  title: 'HQ · Factory WhatsApp',
  robots: { index: false, follow: false },
};

function endpointEnabled(): boolean {
  if (process.env.HQ_DEV_API_ENABLED === 'true') return true;
  return process.env.NODE_ENV !== 'production';
}

export default async function HqFactoryWhatsAppPage(props: {
  params: Promise<{ factoryId: string }>;
}) {
  if (!endpointEnabled()) notFound();
  const { factoryId } = await props.params;
  const factory = IM_MOCK_FACTORIES.find((f) => f.id === factoryId);
  if (!factory) notFound();
  const proj = getFactoryRoutingProjection(factoryId);
  const override = readFactoryOverrides()[factoryId] ?? null;

  return (
    <main
      style={{
        padding: '20px 20px 48px',
        maxWidth: 760,
        margin: '0 auto',
        fontFamily:
          "-apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, 'Helvetica Neue', Arial",
        color: '#141821',
      }}
    >
      <nav style={{ marginBottom: 12 }}>
        <Link
          href={`/hq/factories/${encodeURIComponent(factoryId)}`}
          style={{ fontSize: 12, color: '#6a4a0f', textDecoration: 'none' }}
        >
          ← Back to factory
        </Link>
      </nav>
      <header style={{ marginBottom: 14 }}>
        <p
          style={{
            fontSize: 11,
            letterSpacing: '0.2em',
            textTransform: 'uppercase',
            color: '#6a4a0f',
            margin: 0,
          }}
        >
          HQ · Factory WhatsApp
        </p>
        <h1 style={{ fontSize: 22, margin: '4px 0 2px 0' }}>{factory.name}</h1>
        <p style={{ fontSize: 13, color: '#55606f', margin: 0 }}>
          Factory id <code>{factoryId}</code>. The routing resolver reads this
          configuration when a product bound to this factory has no
          product-level WhatsApp override of its own. Approvals here apply to
          every product that inherits them.
        </p>
      </header>

      <section
        style={{
          padding: 12,
          borderRadius: 10,
          border: '1px solid rgba(20,24,33,0.14)',
          background: '#fff',
          marginBottom: 14,
          fontSize: 13,
          lineHeight: 1.5,
        }}
      >
        <strong>Current projection</strong>
        <div>Country ISO: <code>{proj?.seller_country_iso ?? 'null'}</code></div>
        <div>Number: <code>{proj?.whatsapp_number_e164 ?? 'null'}</code></div>
        <div>Approved at: <code>{proj?.whatsapp_approved_at_iso ?? 'null'}</code></div>
        <div>Enabled: <code>{String(proj?.whatsapp_enabled ?? false)}</code></div>
        {override?.approval_note ? (
          <div style={{ marginTop: 6, color: '#55606f' }}>
            HQ note: {override.approval_note}
          </div>
        ) : null}
      </section>

      <FactoryWhatsAppClient
        factoryId={factoryId}
        initialNumber={override?.whatsapp_number_e164 ?? ''}
        isApproved={Boolean(override?.whatsapp_approved_at_iso)}
      />
    </main>
  );
}
