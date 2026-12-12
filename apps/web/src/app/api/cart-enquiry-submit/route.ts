// src/app/api/cart-enquiry-submit/route.ts
//
// Dev-only enquiry submission endpoint. In development (or any build
// where ENQUIRY_SUBMIT_ENABLED is explicitly set to "true"), this logs
// the incoming payload server-side and returns 200. In production the
// endpoint responds 503 because a production enquiry flow needs:
//   - a reviewed Supabase table + RLS policy
//   - rate limiting (per-IP + per-email)
//   - CAPTCHA
//   - server-side email dispatch with audit trail
// none of which have been approved yet.

import { NextResponse } from 'next/server';

export const runtime = 'nodejs';

function endpointEnabled(): boolean {
  if (process.env.ENQUIRY_SUBMIT_ENABLED === 'true') return true;
  return process.env.NODE_ENV !== 'production';
}

export async function POST(req: Request) {
  if (!endpointEnabled()) {
    return NextResponse.json(
      {
        ok: false,
        error:
          'Enquiry submission is not enabled in this environment. Contact the research team directly.',
      },
      { status: 503 },
    );
  }
  try {
    const payload = await req.json();
    // Minimal shape validation — we log + ack, no persistence yet.
    const buyer = payload?.buyer;
    const items = payload?.items;
    if (
      !buyer ||
      typeof buyer.name !== 'string' ||
      typeof buyer.email !== 'string' ||
      !Array.isArray(items) ||
      items.length === 0
    ) {
      return NextResponse.json(
        { ok: false, error: 'Invalid payload — buyer + items required.' },
        { status: 400 },
      );
    }
    // Development echo only.
    // eslint-disable-next-line no-console
    console.info(
      '[cart-enquiry-submit] dev echo',
      JSON.stringify(
        {
          at: new Date().toISOString(),
          buyer: { ...buyer, phone: buyer.phone?.e164 },
          itemCount: items.length,
          locale: payload.locale,
        },
        null,
        2,
      ),
    );
    return NextResponse.json({ ok: true, received: items.length });
  } catch (err) {
    return NextResponse.json(
      {
        ok: false,
        error: err instanceof Error ? err.message : 'Submission failed.',
      },
      { status: 400 },
    );
  }
}
