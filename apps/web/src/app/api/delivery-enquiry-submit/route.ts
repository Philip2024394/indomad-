import { NextResponse, type NextRequest } from 'next/server';
import { z } from 'zod';

/**
 * Development-only delivery-enquiry stub.
 *
 * - Validates the request body shape.
 * - Logs a redacted summary to the dev console.
 * - Returns 202 Accepted with a generated enquiry id.
 *
 * It explicitly does NOT:
 * - Persist anything to a database.
 * - Email anyone.
 * - Contact any provider, courier or shipping line.
 * - Create or reserve any booking.
 * - Read or write any credentials.
 *
 * Returns 503 in production so a production build cannot silently accept
 * delivery enquiries before the delivery backend is approved.
 */

const BodySchema = z.object({
  productDescription: z.string().min(2).max(500),
  supplierLocation: z.string().min(2).max(160),
  destinationCountry: z.string().min(2).max(80),
  destinationPostcode: z.string().max(40).optional().default(''),
  consignmentType: z.string().min(1).max(80),
  quantity: z.string().max(80).optional().default(''),
  weight: z.string().max(80).optional().default(''),
  dimensions: z.string().max(160).optional().default(''),
  palletContainer: z.string().max(120).optional().default(''),
  declaredValue: z.string().max(80).optional().default(''),
  preferredMethod: z.string().max(80).optional().default(''),
  timeframe: z.string().max(120).optional().default(''),
  special: z.string().max(500).optional().default(''),
  businessName: z.string().max(160).optional().default(''),
  contactName: z.string().min(1).max(120),
  email: z.string().email().max(200),
  phone: z.string().max(40).optional().default(''),
  notes: z.string().max(1000).optional().default(''),
});

export async function POST(req: NextRequest) {
  if (process.env.NODE_ENV === 'production') {
    return NextResponse.json(
      {
        ok: false,
        reason: 'delivery_enquiry_disabled_in_production',
        message: 'Delivery enquiries are not available in this build.',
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

  const enquiryId = `del_dev_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 8)}`;

  // Dev-only redacted log — no email, no phone, no commercial-value content.
  // eslint-disable-next-line no-console
  console.info('[delivery-enquiry] dev no-op', {
    enquiryId,
    destinationCountry: parsed.destinationCountry,
    consignmentType: parsed.consignmentType,
    preferredMethod: parsed.preferredMethod,
    productDescriptionLength: parsed.productDescription.length,
    hasSpecial: parsed.special.length > 0,
  });

  return NextResponse.json(
    {
      ok: true,
      enquiryId,
      note: 'dev-only no-op; no data persisted',
    },
    { status: 202 },
  );
}

export async function GET() {
  return NextResponse.json(
    { ok: false, reason: 'method_not_allowed' },
    { status: 405, headers: { allow: 'POST' } },
  );
}
