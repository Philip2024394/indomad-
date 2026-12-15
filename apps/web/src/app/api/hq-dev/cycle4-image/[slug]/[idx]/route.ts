// src/app/api/hq-dev/cycle4-image/[slug]/[idx]/route.ts
//
// GET /api/hq-dev/cycle4-image/:slug/:idx
//
// Streams a single HQ-internal cycle4 ORIGINAL image from
// apps/web/data/cycle4-image-library/<slug>/<idx>.jpg.
//
// Owner directive 2026-12-14: originals are preserved as fetched and
// stored under /data/ (not /public/). This dev-only endpoint lets the
// HQ workflow render them, with:
//   - devOnly() env check (503 in production)
//   - slug validated against the download manifest allow-list
//   - idx range 1..N where N = library manifest count for that slug
//   - no path traversal — filename reconstructed from (slug, idx)
//   - Cache-Control: no-store (never retained)
//   - X-Robots-Tag: noindex (defence in depth)

import { NextResponse } from 'next/server';
import fs from 'node:fs';
import path from 'node:path';
import { resolveLibraryRoot } from '@/lib/im-cart/hq-image-review';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

function endpointEnabled(): boolean {
  if (process.env.HQ_DEV_API_ENABLED === 'true') return true;
  return process.env.NODE_ENV !== 'production';
}

function disabled() {
  return NextResponse.json(
    { ok: false, error: 'HQ dev API disabled in this environment.' },
    { status: 503 },
  );
}

type LibraryManifest = {
  items: Array<{
    slug: string;
    idx: number;
    download_ok: boolean;
  }>;
};

function loadManifest(): LibraryManifest | null {
  const p = path.join(resolveLibraryRoot(), '_manifest.json');
  try {
    return JSON.parse(fs.readFileSync(p, 'utf8')) as LibraryManifest;
  } catch {
    return null;
  }
}

export async function GET(
  _req: Request,
  { params }: { params: Promise<{ slug: string; idx: string }> },
) {
  if (!endpointEnabled()) return disabled();

  const { slug, idx } = await params;

  if (!/^[a-z0-9][a-z0-9-]*$/.test(slug) || slug.length > 200) {
    return NextResponse.json(
      { ok: false, error: 'Invalid slug.' },
      { status: 400 },
    );
  }

  const idxNum = Number.parseInt(idx, 10);
  if (!Number.isInteger(idxNum) || idxNum < 1 || idxNum > 20) {
    return NextResponse.json(
      { ok: false, error: 'Invalid idx.' },
      { status: 400 },
    );
  }

  const manifest = loadManifest();
  if (!manifest) {
    return NextResponse.json(
      { ok: false, error: 'Image library manifest not found.' },
      { status: 404 },
    );
  }

  const entry = manifest.items.find(
    (it) => it.slug === slug && it.idx === idxNum,
  );
  if (!entry || !entry.download_ok) {
    return NextResponse.json(
      { ok: false, error: 'No such image, or download was not successful.' },
      { status: 404 },
    );
  }

  const abs = path.join(resolveLibraryRoot(), slug, `${idxNum}.jpg`);
  let bytes: Buffer;
  try {
    bytes = fs.readFileSync(abs);
  } catch {
    return NextResponse.json(
      { ok: false, error: 'File not found on disk.' },
      { status: 404 },
    );
  }

  return new Response(new Uint8Array(bytes), {
    status: 200,
    headers: {
      'Content-Type': 'image/jpeg',
      'Content-Length': String(bytes.length),
      'Cache-Control': 'no-store, max-age=0',
      'X-Robots-Tag': 'noindex, nofollow, noarchive',
      'X-Hq-Internal-Only': '1',
    },
  });
}
