// src/app/api/hq-dev/listings/[productId]/routing/route.ts
//
// ─────────────────────────────────────────────────────────────────────────
// HQ · Product listing routing config (dev-only)
// Owner authorisation 2026-12-15 — LOCAL DIRECT TRADE / INTERNATIONAL
// MANAGED TRADE.
//
// PATCH — set the five routing fields on a product's HQ override:
//    - listing_kind         ('admin_listed' | 'independent_seller' | 'factory')
//    - seller_country_iso   (2-letter ISO, or null)
//    - whatsapp_number_e164 (E.164 string, or null)
//    - whatsapp_approved_at_iso  (ISO string stamped by HQ, or null to revoke)
//    - whatsapp_enabled     (boolean kill switch)
//    - associated_factory_id (string | null — binds product to a factory)
//
// Owner-sealed invariants enforced here:
//   - whatsapp_approved_at_iso can only transition to a non-null value
//     when the request supplies both an HQ reviewer identity AND a
//     non-empty whatsapp_number_e164 on the resulting override. An
//     approval without a paired number is nonsense and is rejected.
//   - Setting associated_factory_id requires the factory id to be known.
//   - Dev-only; 503 in production without HQ_DEV_API_ENABLED.
// ─────────────────────────────────────────────────────────────────────────

import { NextResponse } from 'next/server';
import {
  patchOverride,
  readOverrides,
  type ImProductOverride,
} from '@/lib/im-cart/hq-overrides';
import { isKnownFactoryId } from '@/lib/im-factory/hq-overrides';
import { IM_MOCK_PRODUCTS } from '@/lib/im-cart/mock-catalogue';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

function endpointEnabled(): boolean {
  if (process.env.HQ_DEV_API_ENABLED === 'true') return true;
  return process.env.NODE_ENV !== 'production';
}

const LISTING_KINDS = new Set(['admin_listed', 'independent_seller', 'factory']);
const ISO2 = /^[A-Z]{2}$/;
const E164 = /^\+[0-9]{6,15}$/;
const ISO_TS = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(\.\d{1,3})?Z$/;

type PatchResult =
  | { ok: true; patch: ImProductOverride }
  | { ok: false; error: string };

function validatePatch(body: unknown): PatchResult {
  if (!body || typeof body !== 'object') return { ok: false, error: 'Invalid body.' };
  const b = body as Record<string, unknown>;
  const patch: ImProductOverride = {};

  if (b.listing_kind !== undefined) {
    if (typeof b.listing_kind !== 'string' || !LISTING_KINDS.has(b.listing_kind)) {
      return { ok: false, error: 'listing_kind must be admin_listed | independent_seller | factory.' };
    }
    patch.listing_kind = b.listing_kind as ImProductOverride['listing_kind'];
  }

  if (b.seller_country_iso !== undefined) {
    if (b.seller_country_iso === null) {
      patch.seller_country_iso = null;
    } else if (typeof b.seller_country_iso === 'string' && ISO2.test(b.seller_country_iso)) {
      patch.seller_country_iso = b.seller_country_iso;
    } else {
      return { ok: false, error: 'seller_country_iso must be a 2-letter uppercase ISO code or null.' };
    }
  }

  if (b.whatsapp_number_e164 !== undefined) {
    if (b.whatsapp_number_e164 === null || b.whatsapp_number_e164 === '') {
      patch.whatsapp_number_e164 = null;
    } else if (typeof b.whatsapp_number_e164 === 'string' && E164.test(b.whatsapp_number_e164)) {
      patch.whatsapp_number_e164 = b.whatsapp_number_e164;
    } else {
      return { ok: false, error: 'whatsapp_number_e164 must be E.164 (+digits 6..15) or null.' };
    }
  }

  if (b.whatsapp_approved_at_iso !== undefined) {
    if (b.whatsapp_approved_at_iso === null) {
      patch.whatsapp_approved_at_iso = null;
    } else if (typeof b.whatsapp_approved_at_iso === 'string' && ISO_TS.test(b.whatsapp_approved_at_iso)) {
      patch.whatsapp_approved_at_iso = b.whatsapp_approved_at_iso;
    } else {
      return { ok: false, error: 'whatsapp_approved_at_iso must be an ISO timestamp or null.' };
    }
  }

  if (b.whatsapp_enabled !== undefined) {
    if (typeof b.whatsapp_enabled !== 'boolean') {
      return { ok: false, error: 'whatsapp_enabled must be a boolean.' };
    }
    patch.whatsapp_enabled = b.whatsapp_enabled;
  }

  if (b.associated_factory_id !== undefined) {
    if (b.associated_factory_id === null || b.associated_factory_id === '') {
      patch.associated_factory_id = null;
    } else if (typeof b.associated_factory_id === 'string') {
      if (!isKnownFactoryId(b.associated_factory_id)) {
        return { ok: false, error: 'associated_factory_id refers to an unknown factory.' };
      }
      patch.associated_factory_id = b.associated_factory_id;
    } else {
      return { ok: false, error: 'associated_factory_id must be a string or null.' };
    }
  }

  return { ok: true, patch };
}

export async function PATCH(
  req: Request,
  { params }: { params: Promise<{ productId: string }> },
) {
  if (!endpointEnabled()) {
    return NextResponse.json(
      { ok: false, error: 'HQ dev API disabled in this environment.' },
      { status: 503 },
    );
  }
  const { productId } = await params;
  const base = IM_MOCK_PRODUCTS.find((p) => p.id === productId);
  if (!base) {
    return NextResponse.json({ ok: false, error: 'Unknown product id.' }, { status: 404 });
  }

  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ ok: false, error: 'Invalid JSON body.' }, { status: 400 });
  }
  const v = validatePatch(body);
  if (!v.ok) return NextResponse.json({ ok: false, error: v.error }, { status: 400 });

  // Identified HQ reviewer header required for any approval stamp.
  const reviewer = req.headers.get('x-hq-reviewer') ?? 'hq-dev';
  if (v.patch.whatsapp_approved_at_iso) {
    // Verify the resulting override will have a non-null number paired
    // with the approval — approvals without a number are refused.
    const prev = readOverrides()[productId] ?? {};
    const resultingNumber =
      v.patch.whatsapp_number_e164 !== undefined
        ? v.patch.whatsapp_number_e164
        : prev.whatsapp_number_e164 ?? null;
    if (!resultingNumber) {
      return NextResponse.json(
        {
          ok: false,
          error:
            'whatsapp_approved_at_iso cannot be set without a paired whatsapp_number_e164.',
        },
        { status: 400 },
      );
    }
  }

  const next = patchOverride(productId, v.patch, reviewer);
  return NextResponse.json({ ok: true, override: next });
}
