// src/app/api/hq-dev/cycle4-image-replacement/[slug]/[id]/route.ts
//
// GET /api/hq-dev/cycle4-image-replacement/:slug/:id
//
// Streams a single admin-uploaded replacement image from
// apps/web/data/cycle4-image-library/<slug>/replacement-<id>.<ext>.
//
// Only a slug+id that appears as a replacement in hq-image-review.json
// is served. 503 in production.

import { NextResponse } from 'next/server';
import fs from 'node:fs';
import path from 'node:path';
import {
  resolveLibraryRoot,
  readReviewFile,
} from '@/lib/im-cart/hq-image-review';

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

export async function GET(
  _req: Request,
  { params }: { params: Promise<{ slug: string; id: string }> },
) {
  if (!endpointEnabled()) return disabled();
  const { slug, id } = await params;

  if (!/^[a-z0-9][a-z0-9-]*$/.test(slug) || slug.length > 200) {
    return NextResponse.json(
      { ok: false, error: 'Invalid slug.' },
      { status: 400 },
    );
  }
  if (!/^[a-z0-9-]{1,80}$/.test(id)) {
    return NextResponse.json(
      { ok: false, error: 'Invalid replacement id.' },
      { status: 400 },
    );
  }

  const file = readReviewFile();
  const review = file.products[slug];
  if (!review) {
    return NextResponse.json(
      { ok: false, error: 'No review record for this slug.' },
      { status: 404 },
    );
  }
  const repl = review.replacements.find((r) => r.id === id);
  if (!repl) {
    return NextResponse.json(
      { ok: false, error: 'Unknown replacement id.' },
      { status: 404 },
    );
  }

  // stored_path_relative is written by the server itself when the
  // upload lands — we validate it cannot escape the library root.
  const rel = repl.stored_path_relative;
  if (rel.includes('..') || rel.includes('\\') || !rel.startsWith(`${slug}/`)) {
    return NextResponse.json(
      { ok: false, error: 'Replacement path failed safety check.' },
      { status: 500 },
    );
  }

  const abs = path.join(resolveLibraryRoot(), rel);
  let bytes: Buffer;
  try {
    bytes = fs.readFileSync(abs);
  } catch {
    return NextResponse.json(
      { ok: false, error: 'Replacement file missing on disk.' },
      { status: 404 },
    );
  }

  return new Response(new Uint8Array(bytes), {
    status: 200,
    headers: {
      'Content-Type': repl.mime,
      'Content-Length': String(bytes.length),
      'Cache-Control': 'no-store, max-age=0',
      'X-Robots-Tag': 'noindex, nofollow, noarchive',
      'X-Hq-Internal-Only': '1',
    },
  });
}
