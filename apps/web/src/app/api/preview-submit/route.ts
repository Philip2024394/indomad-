import { NextResponse, type NextRequest } from 'next/server';
import { z } from 'zod';

/**
 * Development-only preview submission stub.
 *
 * - Validates the request body shape.
 * - Logs a redacted summary to the dev console.
 * - Returns 202 Accepted with a generated preview id.
 *
 * It explicitly does NOT:
 * - Persist anything to a database.
 * - Email anyone.
 * - Contact any supplier.
 * - Read or write any credentials.
 *
 * If NODE_ENV !== 'development', the route returns 503 so a production build
 * can never silently accept customer data.
 */

const BodySchema = z.object({
  query: z.string().min(3).max(200),
});

export async function POST(req: NextRequest) {
  if (process.env.NODE_ENV === 'production') {
    return NextResponse.json(
      {
        ok: false,
        reason: 'preview_submit_disabled_in_production',
        message: 'Preview submission is not available in this build.',
      },
      { status: 503 },
    );
  }

  let parsed: z.infer<typeof BodySchema>;
  try {
    const json = (await req.json()) as unknown;
    parsed = BodySchema.parse(json);
  } catch {
    return NextResponse.json(
      { ok: false, reason: 'invalid_body' },
      { status: 400 },
    );
  }

  const previewId = `prev_dev_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 8)}`;

  // Dev-only log. Length redaction to avoid dumping full queries.
  // eslint-disable-next-line no-console
  console.info('[preview-submit] dev no-op', {
    previewId,
    queryLength: parsed.query.length,
  });

  return NextResponse.json(
    { ok: true, previewId, note: 'dev-only no-op; no data persisted' },
    { status: 202 },
  );
}

export async function GET() {
  return NextResponse.json(
    { ok: false, reason: 'method_not_allowed' },
    { status: 405, headers: { allow: 'POST' } },
  );
}
