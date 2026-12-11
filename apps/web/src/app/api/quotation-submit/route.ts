import { NextResponse, type NextRequest } from 'next/server';
import { z } from 'zod';

/**
 * Development-only quotation enquiry stub.
 *
 * - Validates the request body shape.
 * - Logs a redacted summary to the dev console.
 * - Returns 202 Accepted with a generated enquiry id.
 *
 * It explicitly does NOT:
 * - Persist anything to a database.
 * - Email anyone.
 * - Create a quotation record or customer account.
 * - Read or write any credentials.
 *
 * Returns 503 in production so a production build cannot silently accept
 * quotation enquiries before the backend is approved.
 */

const InspectionSchema = z
  .object({
    inspectionType: z.string().min(1).max(120),
    supplierLocation: z.string().max(200).optional().default(''),
    warehouseLocation: z.string().max(200).optional().default(''),
    expectedInspectionDate: z.string().max(80).optional().default(''),
    inspectionProductType: z.string().max(200).optional().default(''),
    inspectionQuantity: z.string().max(160).optional().default(''),
    inspectionInstructions: z.string().max(1500).optional().default(''),
  })
  .nullable();

const BodySchema = z.object({
  // Commercial direction the visitor arrived from. Only the two SEALED
  // directions are accepted — Direction 3 (Factory Directory Findings)
  // is PROPOSED and has no quotation CTA, so `directory` must never
  // reach this endpoint. Anything else is coerced to null.
  direction: z.enum(['free', 'paid']).nullable().optional().default(null),
  services: z.array(z.string().min(1).max(40)).max(20),
  fullName: z.string().min(1).max(120),
  businessName: z.string().max(160).optional().default(''),
  email: z.string().email().max(200),
  phone: z.string().max(40).optional().default(''),
  country: z.string().min(1).max(80),
  website: z.string().max(200).optional().default(''),
  preferredContact: z.string().min(1).max(40),
  productInterest: z.string().min(1).max(200),
  productDescription: z.string().max(1500).optional().default(''),
  estimatedQuantity: z.string().max(160).optional().default(''),
  orderType: z.string().min(1).max(60),
  productSpecification: z.string().max(1500).optional().default(''),
  packagingRequirements: z.string().max(1000).optional().default(''),
  destinationCountry: z.string().max(80).optional().default(''),
  expectedTimescale: z.string().max(160).optional().default(''),
  additionalRequirements: z.string().max(1500).optional().default(''),
  inspection: InspectionSchema,
});

export async function POST(req: NextRequest) {
  if (process.env.NODE_ENV === 'production') {
    return NextResponse.json(
      {
        ok: false,
        reason: 'quotation_enquiry_disabled_in_production',
        message: 'Quotation enquiries are not available in this build.',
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

  const enquiryId = `quo_dev_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 8)}`;

  // Dev-only redacted log — no PII, no supplier name, no spec content.
  // eslint-disable-next-line no-console
  console.info('[quotation-enquiry] dev no-op', {
    enquiryId,
    direction: parsed.direction,
    serviceCount: parsed.services.length,
    orderType: parsed.orderType,
    preferredContact: parsed.preferredContact,
    hasInspectionBlock: parsed.inspection !== null,
    hasSpecification: parsed.productSpecification.length > 0,
    hasAdditional: parsed.additionalRequirements.length > 0,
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
