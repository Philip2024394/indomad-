// src/app/hq/stock-tracker/page.tsx
//
// ─────────────────────────────────────────────────────────────────────────
// HQ · Stock tracker (owner spec 2026-12-15 §9)
// ─────────────────────────────────────────────────────────────────────────
//
// Lists every PUBLISHED product with its `stock_check_last_at` age and
// `stock_check_last_status`. Stale (>24h) rows amber; out_of_stock rows
// red. Read-only — the actual re-scrape is a separate operator script
// that writes stock-check-run-*.json which populates these override
// fields via a (future) importer. This page just surfaces what's there.

import { notFound } from 'next/navigation';
import Link from 'next/link';
import type { Metadata } from 'next';
import {
  getMergedProducts,
  readOverrides,
} from '@/lib/im-cart/hq-overrides';
import { derivePublicationMode } from '@/lib/im-cart/im-lifecycle';

export const dynamic = 'force-dynamic';

export const metadata: Metadata = {
  title: 'HQ · Stock tracker',
  robots: { index: false, follow: false },
};

function devOnly(): boolean {
  if (process.env.HQ_DEV_API_ENABLED === 'true') return true;
  return process.env.NODE_ENV !== 'production';
}

const STALE_MS = 24 * 60 * 60 * 1000;

function ageHours(iso: string | undefined): number | null {
  if (!iso) return null;
  const t = Date.parse(iso);
  if (Number.isNaN(t)) return null;
  return Math.max(0, (Date.now() - t) / (60 * 60 * 1000));
}

function rowTone(
  status: 'in_stock' | 'out_of_stock' | 'unknown' | undefined,
  lastAt: string | undefined,
): 'ok' | 'amber' | 'red' {
  if (status === 'out_of_stock') return 'red';
  if (!lastAt) return 'amber';
  const t = Date.parse(lastAt);
  if (Number.isNaN(t)) return 'amber';
  if (Date.now() - t > STALE_MS) return 'amber';
  return 'ok';
}

export default async function HqStockTrackerPage() {
  if (!devOnly()) notFound();

  const merged = getMergedProducts({ includeInactive: true });
  const overrides = readOverrides();

  const rows = merged
    .map((p) => {
      const o = overrides[p.id];
      const mode = derivePublicationMode(o);
      return {
        product: p,
        override: o,
        mode,
      };
    })
    .filter((r) => r.mode === 'published');

  return (
    <main className="mx-auto max-w-5xl p-6">
      <nav className="mb-4 text-sm text-neutral-500">
        <Link href="/hq" className="hover:underline">
          HQ
        </Link>{' '}
        / Stock tracker
      </nav>
      <header className="mb-6">
        <h1 className="text-2xl font-semibold">Stock tracker</h1>
        <p className="mt-1 text-sm text-neutral-600">
          Every published product and the age of its last stock check.
          Stale ({'>'}24h) rows amber. Out-of-stock rows red; their
          Add-to-Cart is force-disabled by the public visibility gate.
        </p>
      </header>

      {rows.length === 0 ? (
        <p className="rounded-lg border border-neutral-200 bg-neutral-50 p-6 text-sm text-neutral-600">
          No published products yet.
        </p>
      ) : (
        <ul className="divide-y divide-neutral-200 rounded-lg border border-neutral-200 bg-white">
          {rows.map(({ product, override }) => {
            const lastAt = override?.stock_check_last_at;
            const status = override?.stock_check_last_status;
            const tone = rowTone(status, lastAt);
            const age = ageHours(lastAt);
            return (
              <li
                key={product.id}
                className={`flex items-center justify-between gap-3 p-3 text-sm ${
                  tone === 'red'
                    ? 'bg-rose-50'
                    : tone === 'amber'
                      ? 'bg-amber-50'
                      : ''
                }`}
              >
                <div className="min-w-0">
                  <div className="truncate font-medium text-neutral-900">
                    {product.name}
                  </div>
                  <div className="font-mono text-[11px] text-neutral-500">
                    {product.id}
                  </div>
                </div>
                <div className="flex flex-none items-center gap-4 text-xs">
                  <span
                    className={
                      status === 'out_of_stock'
                        ? 'text-rose-800'
                        : status === 'in_stock'
                          ? 'text-emerald-800'
                          : 'text-neutral-600'
                    }
                  >
                    {status ?? 'no check yet'}
                  </span>
                  <span className="text-neutral-500">
                    {age === null
                      ? 'never checked'
                      : `${age.toFixed(1)}h ago`}
                  </span>
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </main>
  );
}
