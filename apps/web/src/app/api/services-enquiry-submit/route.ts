import { NextResponse, type NextRequest } from 'next/server';
import { z } from 'zod';

/**
 * Development-only services enquiry stub.
 *
 * - Validates the request body shape.
 * - Logs a redacted summary to the dev console.
 * - Returns 202 Accepted with a generated enquiry id.
 *
 * It explicitly does NOT:
 * - Persist anything to a database.
 * - Email anyone.
 * - Contact any supplier.
 * - Read or write any credentials.
 *
 * Returns 503 in production so a production build can never silently accept
 * customer enquiries.
 */

const BodySchema = z.object({
  services: z.array(z.string().min(1).max(60)).max(20),
  product: z.string().min(2).max(500),
  quantity: z.string().max(80).optional().default(''),
  destination: z.string().max(80).optional().default(''),
  timeframe: z.string().max(80).optional().default(''),
  businessName: z.string().max(120).optional().default(''),
  contactName: z.string().min(1).max(120),
  email: z.string().email().max(200),
  phone: z.string().max(40).optional().default(''),
  additional: z.string().max(1000).optional().default(''),
  photoCount: z.number().int().min(0).max(10).optional().default(0),
});

export async function POST(req: NextRequest) {
  if (process.env.NODE_ENV === 'production') {
    return NextResponse.json(
      {
        ok: false,
        reason: 'services_enquiry_disabled_in_production',
        message: 'Services enquiry submission is not available in this build.',
      },
      { status: 503 },
    );
  }

  let parsed: z.infer<typeof BodySchema>;
  try {
    const json = (await req.json()) as unknown;
    parsed = BodySchema.parse(json);
  } catch {
    return NextResponse.json({ ok: false, reason: 'invalid_body' }, { status: 400 });
  }

  const enquiryId = `enq_dev_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 8)}`;

  // Dev-only log. Redacted — no email, no phone, no business name content.
  // eslint-disable-next-line no-console
  console.info('[services-enquiry-submit] dev no-op', {
    enquiryId,
    serviceCount: parsed.services.length,
    productLength: parsed.product.length,
    photoCount: parsed.photoCount,
    hasPhone: parsed.phone.length > 0,
  });

  return NextResponse.json(
    { ok: true, enquiryId, note: 'dev-only no-op; no data persisted' },
    { status: 202 },
  );
}

export async function GET() {
  return NextResponse.json(
    { ok: false, reason: 'method_not_allowed' },
    { status: 405, headers: { allow: 'POST' } },
  );
}
