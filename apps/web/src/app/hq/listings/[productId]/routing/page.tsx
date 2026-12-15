// src/app/hq/listings/[productId]/routing/page.tsx
//
// HQ · Product listing routing config · dev-only.
// Owner authorisation 2026-12-15 — LOCAL DIRECT TRADE / INTERNATIONAL
// MANAGED TRADE.
//
// Renders a form bound to the five routing fields on ImProductOverride
// plus associated_factory_id. Submission PATCHes
// /api/hq-dev/listings/[productId]/routing. 404s in production unless
// HQ_DEV_API_ENABLED=true.

import Link from 'next/link';
import { notFound } from 'next/navigation';
import type { Metadata } from 'next';

import { getMergedProductById, readOverrides } from '@/lib/im-cart/hq-overrides';
import { IM_MOCK_FACTORIES } from '@/lib/im-factory/mock-catalogue';
import { RoutingConfigClient } from './_client';

export const dynamic = 'force-dynamic';

export const metadata: Metadata = {
  title: 'HQ · Listing routing',
  robots: { index: false, follow: false },
};

function endpointEnabled(): boolean {
  if (process.env.HQ_DEV_API_ENABLED === 'true') return true;
  return process.env.NODE_ENV !== 'production';
}

export default async function HqListingRoutingPage(props: {
  params: Promise<{ productId: string }>;
}) {
  if (!endpointEnabled()) notFound();
  const { productId } = await props.params;
  const product = getMergedProductById(productId);
  if (!product) notFound();
  const override = readOverrides()[productId] ?? null;
  const factoryOptions = IM_MOCK_FACTORIES.map((f) => ({ id: f.id, name: f.name }));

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
          href={`/hq/products/${encodeURIComponent(productId)}`}
          style={{ fontSize: 12, color: '#6a4a0f', textDecoration: 'none' }}
        >
          ← Back to product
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
          HQ · Listing routing
        </p>
        <h1 style={{ fontSize: 22, margin: '4px 0 2px 0' }}>{product.name}</h1>
        <p style={{ fontSize: 13, color: '#55606f', margin: 0 }}>
          Product id <code>{product.id}</code>. Configure Local Direct Trade
          (WhatsApp) routing. Buyers outside Indonesia continue to go through
          the International Managed Trade HQ inbox regardless of what is set
          here.
        </p>
      </header>

      <RoutingConfigClient
        productId={product.id}
        initial={{
          listing_kind: override?.listing_kind ?? 'admin_listed',
          seller_country_iso:
            override?.seller_country_iso ?? (override?.listing_kind ? null : 'ID'),
          whatsapp_number_e164: override?.whatsapp_number_e164 ?? null,
          whatsapp_approved_at_iso: override?.whatsapp_approved_at_iso ?? null,
          whatsapp_enabled: override?.whatsapp_enabled ?? null,
          associated_factory_id: override?.associated_factory_id ?? null,
        }}
        factoryOptions={factoryOptions}
      />
    </main>
  );
}
