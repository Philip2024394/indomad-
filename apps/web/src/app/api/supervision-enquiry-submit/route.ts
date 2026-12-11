import { NextResponse, type NextRequest } from 'next/server';
import { z } from 'zod';

/**
 * Development-only container-supervision enquiry stub.
 *
 * - Validates the request body shape.
 * - Logs a redacted summary to the dev console.
 * - Returns 202 Accepted with a generated enquiry id.
 *
 * It explicitly does NOT:
 * - Persist anything to a database.
 * - Email anyone.
 * - Reserve an inspector or book travel.
 * - Confirm availability or a date.
 * - Read or write any credentials.
 *
 * Returns 503 in production so a production build cannot silently accept
 * supervision enquiries before the supervision backend is approved.
 */

const BodySchema = z.object({
  productDescription: z.string().min(2).max(500),
  supplierLocation: z.string().min(2).max(160),
  loadingLocation: z.string().min(2).max(200),
  island: z.string().min(2).max(80),
  scope: z.string().min(1).max(120),
  containerType: z.string().max(80).optional().default(''),
  quantity: z.string().max(120).optional().default(''),
  loadingDate: z.string().max(80).optional().default(''),
  specification: z.string().max(1000).optional().default(''),
  acceptanceCriteria: z.string().max(1000).optional().default(''),
  businessName: z.string().max(160).optional().default(''),
  contactName: z.string().min(1).max(120),
  email: z.string().email().max(200),
  phone: z.string().max(40).optional().default(''),
});

export async function POST(req: NextRequest) {
  if (process.env.NODE_ENV === 'production') {
    return NextResponse.json(
      {
        ok: false,
        reason: 'supervision_enquiry_disabled_in_production',
        message: 'Supervision enquiries are not available in this build.',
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

  const enquiryId = `sup_dev_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 8)}`;

  // Dev-only redacted log — no PII, no supplier name, no specification content.
  // eslint-disable-next-line no-console
  console.info('[supervision-enquiry] dev no-op', {
    enquiryId,
    island: parsed.island,
    scope: parsed.scope,
    containerType: parsed.containerType,
    hasSpecification: parsed.specification.length > 0,
    hasAcceptanceCriteria: parsed.acceptanceCriteria.length > 0,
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
