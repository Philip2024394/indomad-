import { NextResponse, type NextRequest } from 'next/server';
import { z } from 'zod';

/**
 * Development-only supplier registration stub.
 *
 * - Validates the request body shape.
 * - Logs a redacted summary to the dev console.
 * - Returns 202 Accepted with a generated registration id.
 *
 * It explicitly does NOT:
 * - Persist anything to a database.
 * - Email anyone.
 * - Contact any supplier or buyer.
 * - Read or write any credentials.
 *
 * Returns 503 in production so a production build cannot silently accept
 * supplier registrations before the supplier backend is approved.
 */

const BodySchema = z.object({
  companyName: z.string().min(2).max(200),
  contactName: z.string().min(1).max(120),
  email: z.string().email().max(200),
  phone: z.string().max(40).optional().default(''),
  province: z.string().min(2).max(80),
  city: z.string().max(80).optional().default(''),
  supplierType: z.string().min(1).max(80),
  categories: z.array(z.string().min(1).max(80)).min(1).max(20),
  products: z.string().min(2).max(1000),
  capabilities: z.string().max(1000).optional().default(''),
  moq: z.string().max(120).optional().default(''),
  capacity: z.string().max(120).optional().default(''),
  flags: z.object({
    custom: z.boolean().optional().default(false),
    privateLabel: z.boolean().optional().default(false),
    samples: z.boolean().optional().default(false),
    exportExperience: z.boolean().optional().default(false),
  }),
  documentsNote: z.string().max(500).optional().default(''),
});

export async function POST(req: NextRequest) {
  if (process.env.NODE_ENV === 'production') {
    return NextResponse.json(
      {
        ok: false,
        reason: 'supplier_register_disabled_in_production',
        message: 'Supplier registration is not available in this build.',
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

  const registrationId = `sup_dev_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 8)}`;

  // Dev-only redacted log — no email, no phone, no company-name content.
  // eslint-disable-next-line no-console
  console.info('[supplier-register] dev no-op', {
    registrationId,
    province: parsed.province,
    supplierType: parsed.supplierType,
    categoryCount: parsed.categories.length,
    productsLength: parsed.products.length,
    flags: parsed.flags,
  });

  return NextResponse.json(
    {
      ok: true,
      registrationId,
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
