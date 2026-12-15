// src/app/hq/drafts/[draftId]/page.tsx
//
// ─────────────────────────────────────────────────────────────────────────
// HQ · Drafts · editor screen (owner spec 2026-12-15 §6.2)
// ─────────────────────────────────────────────────────────────────────────
//
// Two-column layout:
//   LEFT  — scraped reference (read-only, Indonesian, grey)
//   RIGHT — founder attestation form (editable)
//
// Dev-only (notFound() in production). All mutation goes through
// /api/hq-dev/drafts/[draftId] + /publish — this page is a server
// component that renders the initial state and defers interaction to
// the client component below.

import { notFound } from 'next/navigation';
import Link from 'next/link';
import type { Metadata } from 'next';
import { getDraftById, listBlockers } from '@/lib/im-cart/drafts-store';
import { IM_PRODUCT_CATEGORIES } from '@/lib/im-cart/categories';
import { EditorClient } from './_editor-client';

export const dynamic = 'force-dynamic';

export const metadata: Metadata = {
  title: 'HQ · Draft editor',
  robots: { index: false, follow: false },
};

function devOnly(): boolean {
  if (process.env.HQ_DEV_API_ENABLED === 'true') return true;
  return process.env.NODE_ENV !== 'production';
}

export default async function HqDraftEditorPage({
  params,
}: {
  params: Promise<{ draftId: string }>;
}) {
  if (!devOnly()) notFound();
  const { draftId } = await params;
  const draft = getDraftById(draftId);
  if (!draft) notFound();

  const blockers = listBlockers(draft);
  const categories = IM_PRODUCT_CATEGORIES.map((c) => ({
    slug: String(c.slug),
    label: c.label,
  }));

  return (
    <main className="mx-auto max-w-7xl p-6">
      <nav className="mb-4 text-sm text-neutral-500">
        <Link href="/hq" className="hover:underline">
          HQ
        </Link>{' '}
        /{' '}
        <Link href="/hq/drafts" className="hover:underline">
          Drafts
        </Link>{' '}
        / {draft.draft_id}
      </nav>
      <EditorClient initialDraft={draft} initialBlockers={blockers} categories={categories} />
    </main>
  );
}
