// src/app/hq/price-capture/page.tsx
//
// ─────────────────────────────────────────────────────────────────────
// HQ · Manual price capture (owner directive 2026-12-14, EXECUTION —
// FIX PRODUCT DESCRIPTIONS AND PRICE RECOVERY).
//
// Why this page exists
// --------------------
// The sealed directive required automated Shopee price scraping for the
// 84 unpriced cycle-4 records. Three Playwright POCs (basic / stealth+
// direct-api / persistent-context) all returned `error: 90309999` on
// the /api/v4/pdp/get_pc and /api/v4/item/get endpoints — Shopee's
// anti-crawler blocks the egress for the product-detail API regardless
// of warmed session, stealth init, or persistent user-data-dir. The
// cycle-4 research provenance JSON holds `price_evidence: "UNAVAILABLE"`
// for every one of the 95 records and 2404 variants (the anon
// /products/details call from the cycle-4 crawl returned null on all).
//
// Per the directive: "Respect access restrictions; do not bypass
// CAPTCHAs or access controls. Where this is not possible, log the
// product as 'Pending manual price capture' in the HQ app and present
// it on a manual review list."
//
// This page IS that manual review list. The owner visits the source URL
// in their own browser (regular user session, no automation), reads the
// IDR price, types it into the row, clicks Save. The row POSTs to
// /api/hq-dev/products/[id]/capture-price which runs the owner-sealed
// math (÷200 for GBP pence, +10% margin, preserves original IDR
// byte-for-byte) via price-audit.ts, writes the full audit chain to
// the override, and returns the merged product.
//
// Honesty boundaries (sealed 2026-12-14)
// --------------------------------------
//   - Dev-only. notFound() in production.
//   - verification_status is ALWAYS 'source_observed' — never
//     'confirmed'. "Original Shopee price is not automatically the
//     confirmed wholesale price."
//   - price_basis is ALWAYS 'indicative_reference' from this flow.
//     Supplier-confirmed is a separate downstream transition.
//   - Zero / negative IDR values are rejected by the server endpoint
//     (never persisted as a price).
// ─────────────────────────────────────────────────────────────────────

import { notFound } from 'next/navigation';
import type { Metadata } from 'next';
import fs from 'node:fs';
import path from 'node:path';
import { getMergedProducts } from '@/lib/im-cart/hq-overrides';
import { CaptureRow } from './_capture-row';

export const dynamic = 'force-dynamic';

export const metadata: Metadata = {
  title: 'HQ · Price capture',
  robots: { index: false, follow: false },
};

function devOnly(): boolean {
  if (process.env.HQ_DEV_API_ENABLED === 'true') return true;
  return process.env.NODE_ENV !== 'production';
}

type Provenance = Record<
  string,
  { source_url?: string; source_product_id?: string; source_shop_id?: string }
>;

function readProvenance(): Provenance {
  const candidates = [
    path.join(process.cwd(), 'apps', 'web', 'data', 'cycle4-research-provenance.json'),
    path.join(process.cwd(), 'data', 'cycle4-research-provenance.json'),
  ];
  for (const p of candidates) {
    if (fs.existsSync(p)) {
      try {
        return JSON.parse(fs.readFileSync(p, 'utf8')) as Provenance;
      } catch {
        return {};
      }
    }
  }
  return {};
}

export default async function HqPriceCapturePage() {
  if (!devOnly()) notFound();

  const products = getMergedProducts({ includeInactive: true });
  const provenance = readProvenance();

  // "Unpriced" = EN minor is zero OR missing. The margin+conversion check
  // in audit-prices.ts uses the same definition.
  const unpriced = products.filter((p) => {
    const en = p.price_by_locale?.en;
    return !en || en.minor <= 0;
  });

  const priced = products.length - unpriced.length;

  return (
    <main style={{ padding: '2rem', fontFamily: 'ui-sans-serif, system-ui' }}>
      <h1 style={{ margin: 0 }}>HQ · Price capture</h1>
      <p style={{ color: '#555', maxWidth: 820 }}>
        Automated Shopee scraping is blocked by anti-bot (error 90309999
        across three Playwright strategies). This page is the manual
        fallback: open the <strong>Source</strong> link in your own
        browser, read the IDR figure on the product page, type it here,
        click <strong>Save</strong>. The server applies ÷200 for GBP
        pence, +10% margin, and records the full audit chain
        (original_idr, source URL, capture time, converted pence, margin
        pence, final pence) onto the override. Nothing is marked
        supplier-confirmed — every entry is stored as
        <em> source_observed · indicative_reference</em>.
      </p>
      <p style={{ color: '#555' }}>
        <strong>{priced}</strong> of <strong>{products.length}</strong>{' '}
        records have a price;{' '}
        <strong>{unpriced.length}</strong> awaiting manual capture.
      </p>

      <table
        style={{
          width: '100%',
          marginTop: '1.5rem',
          borderCollapse: 'collapse',
          fontSize: 13,
        }}
      >
        <thead>
          <tr style={{ textAlign: 'left', borderBottom: '2px solid #ddd' }}>
            <th style={{ padding: '0.5rem', width: '28%' }}>Product</th>
            <th style={{ padding: '0.5rem', width: '14%' }}>Source</th>
            <th style={{ padding: '0.5rem', width: '18%' }}>Original IDR</th>
            <th style={{ padding: '0.5rem', width: '20%' }}>Converted</th>
            <th style={{ padding: '0.5rem', width: '20%' }}>Action</th>
          </tr>
        </thead>
        <tbody>
          {unpriced.map((p) => {
            const prov = provenance[p.id] ?? {};
            return (
              <CaptureRow
                key={p.id}
                productId={p.id}
                name={p.name}
                sourceUrl={prov.source_url ?? ''}
                sourceProductId={prov.source_product_id ?? ''}
              />
            );
          })}
          {unpriced.length === 0 ? (
            <tr>
              <td colSpan={5} style={{ padding: '1rem', color: '#888' }}>
                All products priced. Nothing pending.
              </td>
            </tr>
          ) : null}
        </tbody>
      </table>
    </main>
  );
}
