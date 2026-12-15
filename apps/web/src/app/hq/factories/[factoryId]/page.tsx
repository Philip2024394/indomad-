// src/app/hq/factories/[factoryId]/page.tsx
//
// HQ · Factory edit screen (shell)
// Owner-sealed directive 2026-12-15 (Factory Directory POC).
//
// Server shell: resolves the merged factory + raw override + the full
// product catalogue (mock + cycle4) for the association picker, then
// hands off to the client form. Dev-only: notFound() in production.
//
// Honesty boundaries
// ------------------
//   - No real HQ auth yet. Guarded by env check + /api PATCH guard.
//   - Writes go through PATCH /api/hq-dev/factories/[factoryId].
//   - The underlying product record is NEVER duplicated — this screen
//     only edits the `associated_product_ids` link set on the factory.

import { notFound } from 'next/navigation';
import type { Metadata } from 'next';
import Link from 'next/link';
import {
  getMergedFactoryById,
  readOverrides,
} from '@/lib/im-factory/hq-factory-overrides';
import { IM_MOCK_PRODUCTS } from '@/lib/im-cart/mock-catalogue';
import { IM_CYCLE4_RESEARCH_PRODUCTS } from '@/lib/im-cart/mock-catalogue-cycle4-research';
import {
  readOverrides as readProductOverrides,
  applyOverride as applyProductOverride,
} from '@/lib/im-cart/hq-overrides';
import { evaluatePublicVisibility } from '@/lib/im-cart/im-public-visibility';
import type { ImMockProduct } from '@/lib/im-cart/mock-catalogue';
import { isFactoryHqDevEnabled } from '@/lib/im-factory/dev-gate';
import { HqFactoryEditClient } from './_edit-client';

export const dynamic = 'force-dynamic';

export const metadata: Metadata = {
  title: 'HQ · Edit Factory',
  robots: { index: false, follow: false },
};

export default async function HqFactoryEditPage({
  params,
}: {
  params: Promise<{ factoryId: string }>;
}) {
  if (!isFactoryHqDevEnabled()) notFound();
  const { factoryId } = await params;
  const factory = getMergedFactoryById(factoryId);
  if (!factory) notFound();

  const override = readOverrides()[factoryId] ?? null;

  // Product-level overrides drive the lifecycle gate for each
  // associated product. §2 directive: show publication status per
  // associated product and flag ineligible entries so HQ can see what
  // the factory profile actually renders to buyers.
  const productOverrides = readProductOverrides();

  function evalLifecycle(base: ImMockProduct) {
    const o = productOverrides[base.id];
    const merged = applyProductOverride(base, o);
    return evaluatePublicVisibility(base, o, merged);
  }

  // Build a thin catalogue summary for the association picker, now
  // extended with per-product lifecycle so the client can display
  // publication status + eligibility next to each associated product
  // and flag "will not render publicly" cases.
  const catalogue = [
    ...IM_MOCK_PRODUCTS.map((p) => {
      const l = evalLifecycle(p);
      return {
        id: p.id,
        name: p.name,
        category_slug: p.category_slug,
        source: 'mock' as const,
        publication_mode: l.publication_mode,
        public_visible: l.public_visible,
        purchasable: l.purchasable,
        next_action: l.next_action,
      };
    }),
    ...IM_CYCLE4_RESEARCH_PRODUCTS.map((p) => {
      const l = evalLifecycle(p);
      return {
        id: p.id,
        name: p.name,
        category_slug: p.category_slug,
        source: 'cycle4' as const,
        publication_mode: l.publication_mode,
        public_visible: l.public_visible,
        purchasable: l.purchasable,
        next_action: l.next_action,
      };
    }),
  ];

  // Dedupe by id — if the same id lives in both catalogues, mock wins
  // (matches getAllFactories() precedence rule).
  const byId = new Map<string, (typeof catalogue)[number]>();
  for (const row of catalogue.reverse()) byId.set(row.id, row);
  for (const row of catalogue) byId.set(row.id, row);
  const catalogueDeduped = Array.from(byId.values()).sort((a, b) =>
    a.name.localeCompare(b.name),
  );

  return (
    <main className="min-h-dvh bg-brand-navy px-4 py-10 text-brand-cream">
      <div className="mx-auto max-w-5xl">
        <header className="mb-4">
          <div className="flex items-center justify-between gap-3">
            <Link
              href="/hq/factories"
              className="text-[0.75rem] text-brand-gold hover:underline"
            >
              ← HQ · Factories
            </Link>
            <div className="flex items-center gap-2">
              <Link
                href="/hq/products"
                className="rounded border border-brand-gold/40 bg-brand-gold/5 px-2 py-[2px] text-[0.72rem] font-semibold text-brand-gold hover:bg-brand-gold/15"
                title="Products are managed in the main catalogue. Create a product there, then associate it with this factory below."
              >
                Open HQ · Products ↗
              </Link>
              <Link
                href={`/factories/${encodeURIComponent(factoryId)}`}
                className="rounded border border-brand-gold/50 bg-brand-gold/10 px-2 py-[2px] text-[0.72rem] font-semibold text-brand-gold hover:bg-brand-gold/20"
              >
                Preview public profile →
              </Link>
            </div>
          </div>
          <h1 className="mt-2 text-2xl font-bold text-brand-gold">
            {factory.name}
          </h1>
          <div className="text-[0.72rem] text-brand-cream/50">{factory.id}</div>
          <p className="mt-2 max-w-prose text-[0.72rem] leading-relaxed text-brand-cream/70">
            Edit publication state, admin note, and the list of products
            associated with this factory. Adding a product here only links
            an <em>existing</em> catalogue record to this factory — the
            product record itself is never duplicated. Removing a product
            from this factory does <strong>not</strong> delete the
            underlying product.
          </p>
        </header>

        <HqFactoryEditClient
          factory={factory}
          override={override}
          catalogue={catalogueDeduped}
        />
      </div>
    </main>
  );
}
