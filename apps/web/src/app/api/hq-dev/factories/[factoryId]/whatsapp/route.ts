// src/app/api/hq-dev/factories/[factoryId]/whatsapp/route.ts
//
// ─────────────────────────────────────────────────────────────────────────
// HQ · Factory WhatsApp routing config (dev-only)
// Owner authorisation 2026-12-15 — LOCAL DIRECT TRADE / INTERNATIONAL
// MANAGED TRADE.
//
// Three operations, selected by the "action" field in the POST body:
//
//   action === 'set_number'    — set whatsapp_number_e164 (unapproved).
//                                Approval timestamp NOT stamped here;
//                                calling this alone is HQ *recording*
//                                a number, not approving it.
//   action === 'approve'       — set BOTH whatsapp_number_e164 AND
//                                whatsapp_approved_at_iso (current
//                                server time) AND whatsapp_enabled=true.
//                                This is the explicit HQ approval
//                                action — audit-logged.
//   action === 'revoke'        — clear approved_at + flip enabled off,
//                                preserving the number for audit.
//
// Dev-only; 503 in production without HQ_DEV_API_ENABLED. HQ reviewer
// identity taken from `x-hq-reviewer` header (default 'hq-dev' in dev).
// ─────────────────────────────────────────────────────────────────────────

import { NextResponse } from 'next/server';

import {
  isKnownFactoryId,
  patchFactoryOverride,
  revokeFactoryWhatsAppApproval,
} from '@/lib/im-factory/hq-overrides';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

function endpointEnabled(): boolean {
  if (process.env.HQ_DEV_API_ENABLED === 'true') return true;
  return process.env.NODE_ENV !== 'production';
}

const E164 = /^\+[0-9]{6,15}$/;

export async function POST(
  req: Request,
  { params }: { params: Promise<{ factoryId: string }> },
) {
  if (!endpointEnabled()) {
    return NextResponse.json(
      { ok: false, error: 'HQ dev API disabled in this environment.' },
      { status: 503 },
    );
  }

  const { factoryId } = await params;
  if (!isKnownFactoryId(factoryId)) {
    return NextResponse.json({ ok: false, error: 'Unknown factory id.' }, { status: 404 });
  }

  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ ok: false, error: 'Invalid JSON body.' }, { status: 400 });
  }
  if (!body || typeof body !== 'object') {
    return NextResponse.json({ ok: false, error: 'Invalid body.' }, { status: 400 });
  }
  const b = body as Record<string, unknown>;

  const reviewer = req.headers.get('x-hq-reviewer') ?? 'hq-dev';
  const note = typeof b.note === 'string' ? b.note.slice(0, 500) : undefined;

  if (b.action === 'set_number') {
    if (typeof b.whatsapp_number_e164 !== 'string' || !E164.test(b.whatsapp_number_e164)) {
      return NextResponse.json(
        { ok: false, error: 'whatsapp_number_e164 must be E.164 (+digits 6..15).' },
        { status: 400 },
      );
    }
    const next = patchFactoryOverride(
      factoryId,
      {
        whatsapp_number_e164: b.whatsapp_number_e164,
        // Setting a number alone does NOT approve it. Approval state is
        // cleared so a previously-approved number cannot be silently
        // swapped for an unreviewed one.
        whatsapp_approved_at_iso: null,
        whatsapp_enabled: false,
        approval_note: note,
      },
      reviewer,
    );
    return NextResponse.json({ ok: true, override: next });
  }

  if (b.action === 'approve') {
    if (typeof b.whatsapp_number_e164 !== 'string' || !E164.test(b.whatsapp_number_e164)) {
      return NextResponse.json(
        { ok: false, error: 'approve requires whatsapp_number_e164 in E.164 form.' },
        { status: 400 },
      );
    }
    const approvedAt = new Date().toISOString();
    const next = patchFactoryOverride(
      factoryId,
      {
        whatsapp_number_e164: b.whatsapp_number_e164,
        whatsapp_approved_at_iso: approvedAt,
        whatsapp_enabled: true,
        approval_note: note,
      },
      reviewer,
    );
    return NextResponse.json({ ok: true, override: next });
  }

  if (b.action === 'revoke') {
    const next = revokeFactoryWhatsAppApproval(factoryId, reviewer, note);
    return NextResponse.json({ ok: true, override: next });
  }

  return NextResponse.json(
    { ok: false, error: 'action must be one of: set_number, approve, revoke.' },
    { status: 400 },
  );
}
