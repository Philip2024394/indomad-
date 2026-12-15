// src/app/api/hq-dev/products/[productId]/image-replace/route.ts
//
// POST /api/hq-dev/products/:productId/image-replace
//
// Body:
//   {
//     replacement_image_data_url: string,   // data:image/jpeg|png;base64,...
//     replaces_idx?: number | null,         // original idx this replaces,
//                                           // or null for a pure addition.
//     notes?: string | null,
//   }
//
// Stores bytes under
//   apps/web/data/cycle4-image-library/<slug>/replacement-<id>.<ext>
// and appends a replacement entry to hq-image-review.json.
//
// The original file on disk is NEVER overwritten.
// Dev-only; 503 in production.

import { NextResponse } from 'next/server';
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { IM_MOCK_PRODUCTS } from '@/lib/im-cart/mock-catalogue';
import {
  getProductReview,
  patchProductReview,
  resolveLibraryRoot,
  type ImImageReplacement,
} from '@/lib/im-cart/hq-image-review';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

const MAX_BYTES = 8 * 1024 * 1024;
const MIN_BYTES = 500;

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

function decodeDataUrl(
  s: string,
): { mime: 'image/jpeg' | 'image/png'; bytes: Buffer; ext: 'jpg' | 'png' } | null {
  const match = /^data:(image\/(?:jpeg|png));base64,(.+)$/.exec(s);
  if (!match) return null;
  const mime = match[1] as 'image/jpeg' | 'image/png';
  const ext = mime === 'image/jpeg' ? 'jpg' : 'png';
  try {
    const bytes = Buffer.from(match[2]!, 'base64');
    if (bytes.length < MIN_BYTES || bytes.length > MAX_BYTES) return null;
    return { mime, bytes, ext };
  } catch {
    return null;
  }
}

type LibraryManifest = {
  items: Array<{ slug: string; idx: number; download_ok: boolean }>;
};

function loadManifestIdxsFor(slug: string): Set<number> {
  try {
    const p = path.join(resolveLibraryRoot(), '_manifest.json');
    const file = JSON.parse(fs.readFileSync(p, 'utf8')) as LibraryManifest;
    return new Set(
      file.items.filter((it) => it.slug === slug).map((it) => it.idx),
    );
  } catch {
    return new Set();
  }
}

export async function POST(
  req: Request,
  { params }: { params: Promise<{ productId: string }> },
) {
  if (!endpointEnabled()) return disabled();
  const { productId } = await params;
  const product = IM_MOCK_PRODUCTS.find((p) => p.id === productId);
  if (!product) {
    return NextResponse.json(
      { ok: false, error: 'Unknown product id.' },
      { status: 404 },
    );
  }

  let body: Record<string, unknown>;
  try {
    body = (await req.json()) as Record<string, unknown>;
  } catch {
    return NextResponse.json(
      { ok: false, error: 'Invalid JSON body.' },
      { status: 400 },
    );
  }

  const dataUrl = body.replacement_image_data_url;
  if (typeof dataUrl !== 'string') {
    return NextResponse.json(
      { ok: false, error: 'replacement_image_data_url is required.' },
      { status: 400 },
    );
  }
  const decoded = decodeDataUrl(dataUrl);
  if (!decoded) {
    return NextResponse.json(
      {
        ok: false,
        error: `Replacement must be a data URL (image/jpeg or image/png), ${MIN_BYTES}..${MAX_BYTES} bytes.`,
      },
      { status: 400 },
    );
  }

  let replacesIdx: number | null = null;
  if (body.replaces_idx !== undefined && body.replaces_idx !== null) {
    if (
      typeof body.replaces_idx !== 'number' ||
      !Number.isInteger(body.replaces_idx) ||
      body.replaces_idx < 1
    ) {
      return NextResponse.json(
        { ok: false, error: 'replaces_idx must be a positive integer or null.' },
        { status: 400 },
      );
    }
    const originalIdxs = loadManifestIdxsFor(productId);
    if (!originalIdxs.has(body.replaces_idx)) {
      return NextResponse.json(
        {
          ok: false,
          error: `replaces_idx ${body.replaces_idx} is not an original image for this product.`,
        },
        { status: 400 },
      );
    }
    replacesIdx = body.replaces_idx;
  }

  let notes: string | null = null;
  if (body.notes !== undefined && body.notes !== null) {
    if (typeof body.notes !== 'string' || body.notes.length > 2000) {
      return NextResponse.json(
        { ok: false, error: 'notes must be a string ≤ 2000 chars or null.' },
        { status: 400 },
      );
    }
    notes = body.notes;
  }

  // Generate replacement id.
  const id = crypto.randomBytes(6).toString('hex');
  const filename = `replacement-${id}.${decoded.ext}`;
  const relPath = `${productId}/${filename}`;
  const absPath = path.join(resolveLibraryRoot(), relPath);
  fs.mkdirSync(path.dirname(absPath), { recursive: true });
  fs.writeFileSync(absPath, new Uint8Array(decoded.bytes));

  const updatedBy = (req.headers.get('x-hq-dev-user') || 'hq-dev').slice(0, 64);

  const existing = getProductReview(productId);
  const entry: ImImageReplacement = {
    id,
    stored_path_relative: relPath,
    replaces_idx: replacesIdx,
    mime: decoded.mime,
    bytes: decoded.bytes.length,
    uploaded_at: new Date().toISOString(),
    uploaded_by: updatedBy,
    notes,
  };

  const review = patchProductReview(
    productId,
    { replacements: [...existing.replacements, entry] },
    updatedBy,
    `image-replace id=${id} replaces_idx=${replacesIdx}`,
  );

  return NextResponse.json({ ok: true, replacement: entry, review });
}
