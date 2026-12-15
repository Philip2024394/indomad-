// src/app/api/hq-dev/factories/[factoryId]/route.ts
//
// Dev-only PATCH for HQ factory overrides. Mirrors the shape of the
// product overrides API but limited to the Factory Directory fields:
// publication_status, associated_product_ids, admin_note, and
// eligibility (owner-sealed 2026-12-15 Factory-Only Directory Rule).
//
// Not exposed in production: NODE_ENV production + HQ_DEV_API_ENABLED
// off → 404.

import { NextResponse } from 'next/server';
import type {
  ImFactoryPublicationStatus,
} from '@/lib/im-factory/types';
import type { ImFactoryEligibilityOverride } from '@/lib/im-factory/eligibility';
import { patchOverride } from '@/lib/im-factory/hq-factory-overrides';
import {
  getAllFactories,
  getFactoryById,
} from '@/lib/im-factory/all-factories';
import { IM_MOCK_PRODUCTS } from '@/lib/im-cart/mock-catalogue';
import { IM_CYCLE4_RESEARCH_PRODUCTS } from '@/lib/im-cart/mock-catalogue-cycle4-research';
import { isFactoryHqDevEnabled } from '@/lib/im-factory/dev-gate';

export const dynamic = 'force-dynamic';

const PUBLICATION_STATUSES: ReadonlySet<ImFactoryPublicationStatus> = new Set([
  'draft',
  'pending_review',
  'published',
  'unpublished',
]);

function knownProductIds(): Set<string> {
  const set = new Set<string>();
  for (const p of IM_MOCK_PRODUCTS) set.add(p.id);
  for (const p of IM_CYCLE4_RESEARCH_PRODUCTS) set.add(p.id);
  return set;
}

export async function PATCH(
  request: Request,
  context: { params: Promise<{ factoryId: string }> },
) {
  if (!isFactoryHqDevEnabled()) {
    return NextResponse.json({ error: 'not_found' }, { status: 404 });
  }
  const { factoryId } = await context.params;
  if (!getFactoryById(factoryId) && !getAllFactories().some((f) => f.id === factoryId)) {
    return NextResponse.json(
      { error: 'unknown_factory', factoryId },
      { status: 404 },
    );
  }

  let payload: unknown;
  try {
    payload = await request.json();
  } catch {
    return NextResponse.json(
      { error: 'invalid_json' },
      { status: 400 },
    );
  }
  if (!payload || typeof payload !== 'object') {
    return NextResponse.json(
      { error: 'invalid_body' },
      { status: 400 },
    );
  }

  const body = payload as Record<string, unknown>;
  // Local mutable builder — the exported ImFactoryOverride is readonly so
  // we can't accumulate into a Partial<ImFactoryOverride> directly. We
  // hand the finalised object to patchOverride, which treats it as
  // readonly on the other side.
  const patch: {
    publication_status?: ImFactoryPublicationStatus;
    associated_product_ids?: ReadonlyArray<string>;
    admin_note?: string;
    eligibility?: ImFactoryEligibilityOverride;
  } = {};

  if (body.publication_status !== undefined) {
    const v = body.publication_status;
    if (
      typeof v !== 'string' ||
      !PUBLICATION_STATUSES.has(v as ImFactoryPublicationStatus)
    ) {
      return NextResponse.json(
        {
          error: 'invalid_publication_status',
          allowed: Array.from(PUBLICATION_STATUSES),
        },
        { status: 400 },
      );
    }
    patch.publication_status = v as ImFactoryPublicationStatus;
  }

  if (body.associated_product_ids !== undefined) {
    const v = body.associated_product_ids;
    if (!Array.isArray(v) || !v.every((x) => typeof x === 'string')) {
      return NextResponse.json(
        { error: 'associated_product_ids_must_be_string_array' },
        { status: 400 },
      );
    }
    const unique = Array.from(new Set(v as string[]));
    const known = knownProductIds();
    const unknown = unique.filter((id) => !known.has(id));
    if (unknown.length > 0) {
      return NextResponse.json(
        { error: 'unknown_product_ids', ids: unknown },
        { status: 400 },
      );
    }
    patch.associated_product_ids = unique;
  }

  if (body.admin_note !== undefined) {
    if (typeof body.admin_note !== 'string') {
      return NextResponse.json(
        { error: 'admin_note_must_be_string' },
        { status: 400 },
      );
    }
    patch.admin_note = body.admin_note.slice(0, 2000);
  }

  // ─ eligibility override (owner-sealed 2026-12-15) ──────────────
  //
  // Independent of publish/unpublish. When `eligible === false`, a
  // human-readable `reason` is REQUIRED so the audit log carries the
  // justification. The route stamps `updated_at` + `updated_by` so
  // callers cannot forge audit metadata.
  if (body.eligibility !== undefined) {
    const v = body.eligibility;
    if (!v || typeof v !== 'object') {
      return NextResponse.json(
        { error: 'eligibility_must_be_object' },
        { status: 400 },
      );
    }
    const e = v as Record<string, unknown>;
    if (typeof e.eligible !== 'boolean') {
      return NextResponse.json(
        { error: 'eligibility_eligible_must_be_boolean' },
        { status: 400 },
      );
    }
    let reason: string | undefined;
    if (e.reason !== undefined) {
      if (typeof e.reason !== 'string') {
        return NextResponse.json(
          { error: 'eligibility_reason_must_be_string' },
          { status: 400 },
        );
      }
      reason = e.reason.slice(0, 2000);
    }
    if (e.eligible === false && (!reason || reason.trim().length === 0)) {
      return NextResponse.json(
        { error: 'eligibility_reason_required_when_ineligible' },
        { status: 400 },
      );
    }
    const updatedByHdr =
      request.headers.get('x-hq-dev-user') ?? 'hq-dev-local';
    patch.eligibility = {
      eligible: e.eligible,
      reason,
      updated_at: new Date().toISOString(),
      updated_by: updatedByHdr,
    };
  }

  if (Object.keys(patch).length === 0) {
    return NextResponse.json(
      { error: 'no_recognised_fields' },
      { status: 400 },
    );
  }

  const updatedBy =
    request.headers.get('x-hq-dev-user') ?? 'hq-dev-local';
  const applied = patchOverride(factoryId, patch, updatedBy);
  return NextResponse.json({ factoryId, applied });
}
