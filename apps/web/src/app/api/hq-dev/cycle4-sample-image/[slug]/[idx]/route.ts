// src/app/api/hq-dev/cycle4-sample-image/[slug]/[idx]/route.ts
//
// GET /api/hq-dev/cycle4-sample-image/:slug/:idx
//
// Streams a single HQ-internal cycle4 sample image from
// apps/web/data/cycle4-image-samples/<slug>/<idx>.jpg.
//
// Why this exists
// ---------------
// Per owner directive 2026-12-14 (a) image rights are UNVERIFIED and these
// files are HQ-INTERNAL-ONLY. They therefore live under apps/web/data/
// which is NOT served by Next.js — avoiding any accidental customer-facing
// surface. The HQ viewer needs to render them in the dev console, so this
// dev-only, auth-less (while Workstream A is pending) endpoint reads the
// bytes from disk and returns them, guarded by:
//
//   - devOnly() env check (503 in production)
//   - slug allow-list (only slugs present in the manifest)
//   - idx range 1..3 only
//   - no path traversal — filename is reconstructed from the validated
//     (slug, idx) pair, not from any request-supplied string
//   - Cache-Control: no-store (never let browsers or CDNs retain copies)
//   - X-Robots-Tag: noindex (defence in depth; the viewer page is also
//     noindex, and the route is 503 in production)

import { NextResponse } from 'next/server';
import fs from 'node:fs';
import path from 'node:path';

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

type Manifest = {
  items: Array<{
    slug: string;
    idx: number;
    local_path_relative: string;
    download_ok: boolean;
  }>;
};

function resolveDataRoot(): string {
  const a = path.join(process.cwd(), 'apps', 'web', 'data');
  if (fs.existsSync(a)) return a;
  return path.join(process.cwd(), 'data');
}

function loadManifest(): Manifest | null {
  const p = path.join(
    resolveDataRoot(),
    'cycle4-image-samples',
    '_manifest.json',
  );
  try {
    const raw = fs.readFileSync(p, 'utf-8');
    return JSON.parse(raw) as Manifest;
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

  // idx must be 1..3 (per selection rule).
  const idxNum = Number.parseInt(idx, 10);
  if (!Number.isInteger(idxNum) || idxNum < 1 || idxNum > 3) {
    return NextResponse.json(
      { ok: false, error: 'idx must be 1, 2 or 3.' },
      { status: 400 },
    );
  }

  // Slug must appear in the manifest — this is the allow-list.
  const manifest = loadManifest();
  if (!manifest) {
    return NextResponse.json(
      { ok: false, error: 'Sample manifest not found.' },
      { status: 404 },
    );
  }
  const entry = manifest.items.find(
    (it) => it.slug === slug && it.idx === idxNum,
  );
  if (!entry) {
    return NextResponse.json(
      { ok: false, error: 'No such sample.' },
      { status: 404 },
    );
  }
  if (!entry.download_ok) {
    return NextResponse.json(
      { ok: false, error: 'Download was not successful for this sample.' },
      { status: 404 },
    );
  }

  // Reconstruct the path from validated (slug, idx), NOT from an attacker
  // string. Belt-and-braces: reject any slug with path separators or dots.
  if (!/^[a-z0-9][a-z0-9-]*$/.test(slug) || slug.length > 200) {
    return NextResponse.json(
      { ok: false, error: 'Invalid slug.' },
      { status: 400 },
    );
  }

  const abs = path.join(
    resolveDataRoot(),
    'cycle4-image-samples',
    slug,
    `${idxNum}.jpg`,
  );
  let bytes: Buffer;
  try {
    bytes = fs.readFileSync(abs);
  } catch {
    return NextResponse.json(
      { ok: false, error: 'File not found on disk.' },
      { status: 404 },
    );
  }

  // Response — pass bytes through a typed Uint8Array for Next's Response.
  const body = new Uint8Array(bytes);
  return new Response(body, {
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
