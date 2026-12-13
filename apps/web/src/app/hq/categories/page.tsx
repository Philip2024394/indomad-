// src/app/hq/categories/page.tsx
//
// ─────────────────────────────────────────────────────────────────────────
// HQ · Category Registry Viewer
// Owner-sealed expansion directive 2026-12-14.
// ─────────────────────────────────────────────────────────────────────────
//
// Scope
// -----
// Dev-only inspection surface for the hierarchical worldwide category
// registry (`src/lib/im-cart/categories.ts`). Renders the current tree
// so the owner can verify the taxonomy structure before authorising a
// full HQ admin surface.
//
// Honesty boundaries
// ------------------
//   - This page is READ-ONLY. It does not write to any store.
//   - There is no real HQ auth yet (Workstream A, §44 v1.5 Activation
//     still pending), so this page is guarded only by a `development`
//     check. In production it returns a plain 404.
//   - A real HQ admin UI with add / edit / activate / deactivate /
//     reorder controls is BLOCKED on:
//       · §44 v1.5 Activation Certificate countersign
//       · Workstream A real authentication
//       · Business Gateway `/hq/` tree authorisation
//     Until those land, the authoritative admin control is editing the
//     registry file directly.
//
// Route protection
// ----------------
//   - `export const dynamic = 'force-dynamic'` so the env check runs on
//     every request, not at build time.
//   - `notFound()` from `next/navigation` is called in production.
//   - No robots / no sitemap entry — this is an operator surface.

import { notFound } from 'next/navigation';
import type { Metadata } from 'next';
import {
  buildCategoryTree,
  IM_CATEGORY_REGISTRY,
  type ImCategoryTreeNode,
} from '@/lib/im-cart/categories';
import { IM_MOCK_PRODUCTS } from '@/lib/im-cart/mock-catalogue';

export const dynamic = 'force-dynamic';

export const metadata: Metadata = {
  title: 'HQ · Category Registry',
  robots: { index: false, follow: false },
};

function countProductsInSubtree(node: ImCategoryTreeNode): number {
  const slugs = new Set<string>();
  const walk = (n: ImCategoryTreeNode) => {
    slugs.add(n.slug);
    for (const c of n.children) walk(c);
  };
  walk(node);
  return IM_MOCK_PRODUCTS.filter((p) => slugs.has(p.category_slug)).length;
}

function TreeBranch({
  node,
  depth,
}: {
  node: ImCategoryTreeNode;
  depth: number;
}) {
  const isRoot = depth === 0;
  const productCount = countProductsInSubtree(node);
  return (
    <li style={{ marginLeft: depth === 0 ? 0 : 20 }} className="my-1">
      <div
        className={
          isRoot
            ? 'rounded-md border border-brand-gold/40 bg-brand-navy/40 px-3 py-2'
            : 'rounded border border-brand-card-border/60 bg-brand-navy/20 px-2 py-1.5'
        }
      >
        <div className="flex flex-wrap items-baseline gap-2">
          <code
            className={
              isRoot
                ? 'text-sm font-semibold text-brand-gold'
                : 'text-[0.78rem] text-brand-cream/90'
            }
          >
            {node.label}
          </code>
          <span className="text-[0.65rem] text-brand-cream/50">
            <code>{node.slug}</code>
          </span>
          {!node.is_active && (
            <span className="rounded bg-red-900/40 px-1.5 py-0.5 text-[0.6rem] uppercase tracking-wide text-red-200">
              inactive
            </span>
          )}
          {productCount > 0 && (
            <span className="rounded bg-brand-gold/15 px-1.5 py-0.5 text-[0.6rem] text-brand-gold">
              {productCount} product{productCount === 1 ? '' : 's'}
            </span>
          )}
        </div>
        {node.description && (
          <p className="mt-1 text-[0.68rem] leading-snug text-brand-cream/60">
            {node.description}
          </p>
        )}
      </div>
      {node.children.length > 0 && (
        <ul className="mt-1 border-l border-brand-card-border/40 pl-2">
          {node.children.map((child) => (
            <TreeBranch key={child.slug} node={child} depth={depth + 1} />
          ))}
        </ul>
      )}
    </li>
  );
}

export default async function HqCategoriesPage() {
  // Dev-only guard. In production this route returns 404 — no HQ auth
  // has been built yet (Workstream A hard-block).
  if (process.env.NODE_ENV === 'production') {
    notFound();
  }

  const tree = buildCategoryTree();
  const roots = tree.length;
  const totalNodes = IM_CATEGORY_REGISTRY.length;
  const inactive = IM_CATEGORY_REGISTRY.filter((n) => !n.is_active).length;

  // Coverage summary — how many registry slugs have at least one product
  // record pointing at them. Lets the owner see which parts of the tree
  // have zero live data at a glance.
  const slugsWithProducts = new Set(
    IM_MOCK_PRODUCTS.map((p) => p.category_slug),
  );

  return (
    <main className="min-h-dvh bg-brand-navy px-6 py-10 text-brand-cream">
      <div className="mx-auto max-w-5xl">
        <header className="mb-6 border-b border-brand-gold/30 pb-4">
          <p className="text-[0.65rem] uppercase tracking-[0.2em] text-brand-gold/70">
            HQ · Internal · Dev-only
          </p>
          <h1 className="mt-1 text-2xl font-bold text-brand-gold">
            Category Registry
          </h1>
          <p className="mt-2 text-sm text-brand-cream/80">
            Hierarchical worldwide taxonomy. The 17 worldwide main
            categories (owner-sealed 2026-12-14) sit at the top; each root
            lists representative subcategories. The three launch slugs
            (<code>workshop-and-tools</code>, <code>fashion-and-leather</code>,{' '}
            <code>furniture-and-interior</code>) are preserved as leaves under
            their matching main category so existing product records keep
            their relationships.
          </p>
          <ul className="mt-3 grid grid-cols-2 gap-x-6 gap-y-1 text-[0.72rem] text-brand-cream/70 sm:grid-cols-4">
            <li>
              <span className="text-brand-gold">{roots}</span> main categories
            </li>
            <li>
              <span className="text-brand-gold">{totalNodes}</span> total nodes
            </li>
            <li>
              <span className="text-brand-gold">{slugsWithProducts.size}</span>{' '}
              slugs with products
            </li>
            <li>
              <span className="text-brand-gold">{inactive}</span> inactive
            </li>
          </ul>
        </header>

        <section>
          <h2 className="mb-3 text-sm font-semibold uppercase tracking-wide text-brand-cream/70">
            Tree
          </h2>
          <ul className="list-none">
            {tree.map((root) => (
              <TreeBranch key={root.slug} node={root} depth={0} />
            ))}
          </ul>
        </section>

        <section className="mt-10 rounded-md border border-brand-card-border/50 bg-brand-navy/30 p-4">
          <h2 className="text-sm font-semibold uppercase tracking-wide text-brand-cream/70">
            How to extend
          </h2>
          <p className="mt-2 text-[0.75rem] leading-relaxed text-brand-cream/70">
            Append a row to <code>IM_CATEGORY_REGISTRY</code> in{' '}
            <code>apps/web/src/lib/im-cart/categories.ts</code>. Provide a
            lowercase-kebab-case <code>slug</code>, a <code>parent_slug</code>{' '}
            pointing at an existing node (or <code>null</code> for a worldwide
            main), a display <code>label</code>, and a numeric{' '}
            <code>sort_order</code>. The runtime validates uniqueness, parent
            links and cycles at module load — a broken registry crashes the
            app immediately rather than reaching any product page.
          </p>
          <p className="mt-2 text-[0.72rem] leading-relaxed text-brand-cream/60">
            A real HQ admin surface with inline add / edit / activate /
            deactivate controls is BLOCKED on §44 v1.5 Activation, Workstream
            A real auth, and Business Gateway <code>/hq/</code>{' '}
            authorisation. Until those land, this file-based registry is the
            authoritative admin control.
          </p>
        </section>
      </div>
    </main>
  );
}
