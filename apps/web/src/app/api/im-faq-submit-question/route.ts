// src/app/api/im-faq-submit-question/route.ts
//
// "Ask a question" submission endpoint for the product-page Q&A section.
// Mirrors the dev-only pattern established by the other submit routes
// in this directory.
//
// Governance — owner-sealed 2026-12-13 §3:
//   The full Ask-a-Product-Question flow is hard-blocked on real auth,
//   DB + RLS persistence, HQ admin review UI, audit logging and rate
//   limiting. None of these exist today. This endpoint is a capture
//   point so submissions are not silently lost once the UI is live —
//   it does NOT yet publish the question to the FAQ container, and
//   does NOT yet route the question to a human reviewer. Wiring that
//   up (DB write → HQ admin inbox → admin reply → FAQ append) ships
//   with HQ admin (Phase G of §44 v1.5, currently with zero routes).
//
// In development (or when FAQ_QUESTION_SUBMIT_ENABLED === 'true'), the
// payload is logged server-side and 202 Accepted is returned. In
// production the endpoint responds 503. Clients must display an
// honest "received, pending admin review" state — never claim the
// question has been published.

import { NextResponse } from 'next/server';

export const runtime = 'nodejs';

function endpointEnabled(): boolean {
  if (process.env.FAQ_QUESTION_SUBMIT_ENABLED === 'true') return true;
  return process.env.NODE_ENV !== 'production';
}

interface FaqQuestionPayload {
  product_id?: unknown;
  name?: unknown;
  email?: unknown;
  country?: unknown;
  question?: unknown;
}

function isNonEmptyString(v: unknown, max = 500): v is string {
  return typeof v === 'string' && v.trim().length > 0 && v.length <= max;
}

export async function POST(req: Request) {
  if (!endpointEnabled()) {
    return NextResponse.json(
      {
        ok: false,
        error:
          'Question submission is not enabled in this environment. The HQ admin review flow is still being wired up.',
      },
      { status: 503 },
    );
  }
  let payload: FaqQuestionPayload;
  try {
    payload = (await req.json()) as FaqQuestionPayload;
  } catch {
    return NextResponse.json(
      { ok: false, error: 'Invalid JSON body.' },
      { status: 400 },
    );
  }
  // Minimal shape validation — accept and log. No DB write yet.
  if (
    !isNonEmptyString(payload.product_id, 128) ||
    !isNonEmptyString(payload.name, 120) ||
    !isNonEmptyString(payload.email, 200) ||
    !isNonEmptyString(payload.country, 80) ||
    !isNonEmptyString(payload.question, 1000)
  ) {
    return NextResponse.json(
      {
        ok: false,
        error:
          'Please provide your name, email, country, and a question (max 1000 characters).',
      },
      { status: 400 },
    );
  }
  // Light email sanity check — not a full RFC parse, just a filter
  // against obvious junk. Real validation happens at the HQ admin
  // review stage once that infra ships.
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(payload.email as string)) {
    return NextResponse.json(
      { ok: false, error: 'Please provide a valid email address.' },
      { status: 400 },
    );
  }
  // Capture point. Deliberately console.log + no persistence —
  // migrates to a DB insert + HQ admin notification once Workstream A
  // and HQ admin ship.
  // eslint-disable-next-line no-console
  console.info('[im-faq-submit-question] received', {
    at: new Date().toISOString(),
    product_id: payload.product_id,
    name: payload.name,
    email: payload.email,
    country: payload.country,
    question: payload.question,
  });
  return NextResponse.json(
    {
      ok: true,
      status: 'pending_admin_review',
      message:
        'Received. Your question will appear here after the IndoniseaMade admin team reviews it.',
    },
    { status: 202 },
  );
}
