// src/app/api/hq-dev/products/[productId]/images/route.ts
//
// POST /api/hq-dev/products/:productId/images
//   body: { source_url: string, edited_image_data_url: string }
//
// Saves an edited image as a new versioned file next to the original
// and returns its public path. Original file is NEVER overwritten.
//
// File layout for edited copies:
//   apps/web/public/product-images/<slug>/<N>.jpg          <- original
//   apps/web/public/product-images/<slug>/<N>-edited-<ts>.jpg
//
// Dev-only; 503 in production.

import { NextResponse } from 'next/server';
import fs from 'node:fs';
import path from 'node:path';
import { IM_MOCK_PRODUCTS } from '@/lib/im-cart/mock-catalogue';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

function endpointEnabled(): boolean {
  if (process.env.HQ_DEV_API_ENABLED === 'true') return true;
  return process.env.NODE_ENV !== 'production';
}

function disabledResponse() {
  return NextResponse.json(
    { ok: false, error: 'HQ dev API disabled in this environment.' },
    { status: 503 },
  );
}

/** Decode a data: URL into (mime, bytes). Supports image/jpeg + image/png. */
function decodeDataUrl(s: string): { mime: 'image/jpeg' | 'image/png'; bytes: Buffer } | null {
  // data:image/jpeg;base64,xxxx
  const match = /^data:(image\/(?:jpeg|png));base64,(.+)$/.exec(s);
  if (!match) return null;
  const mime = match[1] as 'image/jpeg' | 'image/png';
  try {
    const bytes = Buffer.from(match[2]!, 'base64');
    if (bytes.length < 500 || bytes.length > 8 * 1024 * 1024) return null;
    return { mime, bytes };
  } catch {
    return null;
  }
}

function resolvePublicRoot(): string {
  const a = path.join(process.cwd(), 'apps', 'web', 'public');
  if (fs.existsSync(a)) return a;
  const b = path.join(process.cwd(), 'public');
  return b;
}

/** Only accept source URLs that live inside /product-images/ — we won't
 *  write files outside the expected tree. */
function sourceUrlToAbsolutePath(sourceUrl: string): string | null {
  const PREFIX = '/product-images/';
  if (!sourceUrl.startsWith(PREFIX)) return null;
  // Normalise: refuse .. segments
  const rel = sourceUrl.slice(PREFIX.length);
  if (rel.includes('..') || rel.includes('\\')) return null;
  if (!/^[a-z0-9][a-z0-9-/]*\.(?:jpg|jpeg|png)$/i.test(rel)) return null;
  const abs = path.join(resolvePublicRoot(), 'product-images', rel);
  return abs;
}

export async function POST(
  req: Request,
  { params }: { params: Promise<{ productId: string }> },
) {
  if (!endpointEnabled()) return disabledResponse();
  const { productId } = await params;
  const product = IM_MOCK_PRODUCTS.find((p) => p.id === productId);
  if (!product) {
    return NextResponse.json(
      { ok: false, error: 'Unknown product id.' },
      { status: 404 },
    );
  }
  let body: { source_url?: unknown; edited_image_data_url?: unknown };
  try {
    body = await req.json();
  } catch {
    return NextResponse.json(
      { ok: false, error: 'Invalid JSON body.' },
      { status: 400 },
    );
  }
  if (typeof body.source_url !== 'string') {
    return NextResponse.json(
      { ok: false, error: 'source_url missing or invalid.' },
      { status: 400 },
    );
  }
  if (typeof body.edited_image_data_url !== 'string') {
    return NextResponse.json(
      { ok: false, error: 'edited_image_data_url missing or invalid.' },
      { status: 400 },
    );
  }

  const srcAbs = sourceUrlToAbsolutePath(body.source_url);
  if (!srcAbs) {
    return NextResponse.json(
      { ok: false, error: 'source_url must reference /product-images/…' },
      { status: 400 },
    );
  }
  if (!fs.existsSync(srcAbs)) {
    return NextResponse.json(
      { ok: false, error: 'Source image not found on disk.' },
      { status: 404 },
    );
  }

  const decoded = decodeDataUrl(body.edited_image_data_url);
  if (!decoded) {
    return NextResponse.json(
      { ok: false, error: 'edited_image_data_url must be a data: URL (jpeg|png) 500B–8MB.' },
      { status: 400 },
    );
  }

  // Build output filename: <parent>/<stem>-edited-<ts>.<ext>
  const dir = path.dirname(srcAbs);
  const ext = decoded.mime === 'image/png' ? 'png' : 'jpg';
  const stem = path.parse(srcAbs).name;
  const ts = new Date().toISOString().replace(/[^0-9]/g, '').slice(0, 14);
  const outName = `${stem}-edited-${ts}.${ext}`;
  const outAbs = path.join(dir, outName);
  const tmp = `${outAbs}.tmp.${process.pid}`;
  fs.writeFileSync(tmp, decoded.bytes);
  fs.renameSync(tmp, outAbs);

  // Compute the public URL (/product-images/<slug>/<outName>).
  const relFromPublic = path
    .relative(resolvePublicRoot(), outAbs)
    .split(path.sep)
    .join('/');
  const publicUrl = `/${relFromPublic}`;

  return NextResponse.json({
    ok: true,
    saved_url: publicUrl,
    original_url: body.source_url,
    bytes: decoded.bytes.length,
    mime: decoded.mime,
  });
}
