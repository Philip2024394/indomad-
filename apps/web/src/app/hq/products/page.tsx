// src/app/hq/products/page.tsx
//
// ─────────────────────────────────────────────────────────────────────────
// HQ · Product Management · list screen
// Owner-sealed directive 2026-12-14 (integrated HQ product-management POC)
// ─────────────────────────────────────────────────────────────────────────
//
// Scope
// -----
// Lists every catalogue product with its admin override state. Rows link
// to the per-product edit screen (/hq/products/[id]). Deactivated and
// unchanged products are shown together — HQ needs to see everything to
// be able to re-activate.
//
// Honesty boundaries
// ------------------
//   - This is the DEV-ONLY admin surface. notFound() in production.
//   - No real HQ auth yet (Workstream A pending). Guarded by env check.
//   - Writes go through the /api/hq-dev/products/* routes; this page is
//     a read-only list.

import Link from 'next/link';
import { notFound } from 'next/navigation';
import type { Metadata } from 'next';
import { getMergedProducts, readOverrides } from '@/lib/im-cart/hq-overrides';
import { categoryLabel } from '@/lib/im-cart/categories';

export const dynamic = 'force-dynamic';

export const metadata: Metadata = {
  title: 'HQ · Products',
  robots: { index: false, follow: false },
};

function devOnly(): boolean {
  if (process.env.HQ_DEV_API_ENABLED === 'true') return true;
  return process.env.NODE_ENV !== 'production';
}

function stockLabelFor(
  status: 'in_stock' | 'made_to_order' | 'sold_out',
  stock: { basis: string; count: number | null },
): string {
  if (status === 'sold_out') return 'Sold out';
  if (status === 'made_to_order') return 'Made to order';
  if (stock.basis === 'awaiting_supplier_confirmation') return 'In stock · unverified';
  return `In stock · ${stock.count ?? '—'}`;
}

export default async function HqProductsPage() {
  if (!devOnly()) notFound();

  const products = getMergedProducts({ includeInactive: true });
  const overrides = readOverrides();

  // Catalogue audit (owner-sealed 2026-12-14): track image coverage so the
  // "every listing has an image" rule is visible at a glance. "Missing"
  // means zero image_urls entries. "Missing but active" is the policy
  // violation — such rows must not exist once the gate is fully live.
  const audit = {
    total: products.length,
    with_images: products.filter((p) => p.image_urls.length > 0).length,
    missing_images: products.filter((p) => p.image_urls.length === 0).length,
    active: products.filter((p) => {
      const o = overrides[p.id];
      return !o || o.is_active !== false;
    }).length,
    missing_but_active: products.filter((p) => {
      const o = overrides[p.id];
      const isActive = !o || o.is_active !== false;
      return isActive && p.image_urls.length === 0;
    }).length,
  };

  return (
    <main className="min-h-dvh bg-brand-navy px-4 py-10 text-brand-cream">
      <div className="mx-auto max-w-6xl">
        <header className="mb-6">
          <h1 className="text-2xl font-bold text-brand-gold">HQ · Products</h1>
          <p className="mt-2 text-sm text-brand-cream/80">
            Dev-only product-management console. Edits land in
            <code className="mx-1 rounded bg-black/40 px-1 py-0.5 text-[0.75rem]">
              apps/web/data/hq-product-overrides.json
            </code>
            and are audit-logged. The sealed catalogue source is never
            mutated.
          </p>
          <p className="mt-1 text-[0.72rem] text-brand-cream/60">
            Showing {products.length} product
            {products.length === 1 ? '' : 's'}. {Object.keys(overrides).length}{' '}
            of them currently carry admin overrides.
          </p>

          <div className="mt-4 grid grid-cols-2 gap-2 sm:grid-cols-5">
            <AuditTile label="Total" value={audit.total} />
            <AuditTile label="With images" value={audit.with_images} tone="ok" />
            <AuditTile
              label="Missing image"
              value={audit.missing_images}
              tone={audit.missing_images > 0 ? 'warn' : 'ok'}
            />
            <AuditTile label="Active" value={audit.active} />
            <AuditTile
              label="Missing · active"
              value={audit.missing_but_active}
              tone={audit.missing_but_active > 0 ? 'danger' : 'ok'}
            />
          </div>
          {audit.missing_but_active > 0 && (
            <p className="mt-2 rounded border border-rose-500/60 bg-rose-900/30 px-3 py-2 text-[0.72rem] text-rose-200">
              Policy violation: {audit.missing_but_active} active product
              {audit.missing_but_active === 1 ? '' : 's'} currently have no
              image. Per owner-sealed rule 2026-12-14, no product may be
              active without at least one image. Edit each to add an image
              or deactivate. (New activation attempts will be blocked.)
            </p>
          )}
        </header>

        <div className="overflow-x-auto rounded-lg border border-brand-card-border/60">
          <table className="w-full min-w-[920px] text-sm">
            <thead className="bg-brand-navy/70 text-left text-[0.72rem] uppercase tracking-wide text-brand-cream/70">
              <tr>
                <th className="px-3 py-2">Product</th>
                <th className="px-3 py-2">Category</th>
                <th className="px-3 py-2">Stock</th>
                <th className="px-3 py-2">Images</th>
                <th className="px-3 py-2">Active</th>
                <th className="px-3 py-2">Override</th>
                <th className="px-3 py-2"></th>
              </tr>
            </thead>
            <tbody>
              {products.map((p) => {
                const o = overrides[p.id];
                const isActive = !o || o.is_active !== false;
                return (
                  <tr
                    key={p.id}
                    className="border-t border-brand-card-border/40 align-top"
                  >
                    <td className="px-3 py-2">
                      <div className="font-medium text-brand-cream">
                        {p.name}
                      </div>
                      <div className="text-[0.7rem] text-brand-cream/50">
                        {p.id}
                      </div>
                    </td>
                    <td className="px-3 py-2 text-brand-cream/90">
                      {categoryLabel(p.category_slug, 'en')}
                      <div className="text-[0.7rem] text-brand-cream/50">
                        {p.category_slug}
                      </div>
                    </td>
                    <td className="px-3 py-2 text-brand-cream/90">
                      {stockLabelFor(p.stock_status, p.stock)}
                    </td>
                    <td className="px-3 py-2 text-brand-cream/90">
                      {p.image_urls.length === 0 ? (
                        <span className="rounded-full bg-rose-900/40 px-2 py-0.5 text-[0.7rem] text-rose-200">
                          Missing
                        </span>
                      ) : (
                        <span>{p.image_urls.length}</span>
                      )}
                    </td>
                    <td className="px-3 py-2">
                      <span
                        className={
                          isActive
                            ? 'rounded-full bg-emerald-900/40 px-2 py-0.5 text-[0.7rem] text-emerald-200'
                            : 'rounded-full bg-rose-900/40 px-2 py-0.5 text-[0.7rem] text-rose-200'
                        }
                      >
                        {isActive ? 'Active' : 'Hidden'}
                      </span>
                    </td>
                    <td className="px-3 py-2 text-[0.72rem] text-brand-cream/70">
                      {o ? (
                        <>
                          <div>{o.updated_by ?? '—'}</div>
                          <div className="text-brand-cream/50">
                            {o.updated_at
                              ? new Date(o.updated_at).toISOString().slice(0, 16)
                              : '—'}
                          </div>
                        </>
                      ) : (
                        <span className="text-brand-cream/40">none</span>
                      )}
                    </td>
                    <td className="px-3 py-2 text-right">
                      <Link
                        href={`/hq/products/${p.id}`}
                        className="rounded border border-brand-gold/60 px-2 py-1 text-[0.72rem] font-medium text-brand-gold hover:bg-brand-gold hover:text-brand-navy"
                      >
                        Edit
                      </Link>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>

        <footer className="mt-6 text-[0.68rem] leading-relaxed text-brand-cream/50">
          Dev-only surface · the real production HQ console is blocked on
          §44 v1.5 Activation + Workstream A auth + Business Gateway /hq/
          authorisation + DB migration. This POC uses a local JSON store so
          the workflow can be built and tested ahead of those dependencies.
        </footer>
      </div>
    </main>
  );
}

function AuditTile({
  label,
  value,
  tone = 'neutral',
}: {
  label: string;
  value: number;
  tone?: 'neutral' | 'ok' | 'warn' | 'danger';
}) {
  const toneCls =
    tone === 'ok'
      ? 'border-emerald-500/50 bg-emerald-900/20 text-emerald-200'
      : tone === 'warn'
        ? 'border-amber-500/50 bg-amber-900/20 text-amber-200'
        : tone === 'danger'
          ? 'border-rose-500/50 bg-rose-900/20 text-rose-200'
          : 'border-brand-card-border/60 bg-brand-navy/60 text-brand-cream';
  return (
    <div className={`rounded border px-3 py-2 ${toneCls}`}>
      <div className="text-[0.62rem] uppercase tracking-wide opacity-80">
        {label}
      </div>
      <div className="mt-0.5 text-lg font-semibold">{value}</div>
    </div>
  );
}
