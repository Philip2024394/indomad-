import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { POST, GET } from '@/app/api/preview-submit/route';
import { NextRequest } from 'next/server';

function makeReq(body: unknown): NextRequest {
  return new NextRequest(new URL('http://localhost/api/preview-submit'), {
    method: 'POST',
    body: JSON.stringify(body),
    headers: { 'content-type': 'application/json' },
  });
}

describe('POST /api/preview-submit', () => {
  beforeEach(() => {
    vi.spyOn(console, 'info').mockImplementation(() => undefined);
    vi.stubEnv('NODE_ENV', 'development');
  });
  afterEach(() => {
    vi.restoreAllMocks();
    vi.unstubAllEnvs();
  });

  it('returns 202 with a dev preview id on a valid body', async () => {
    const res = await POST(makeReq({ query: 'rattan baskets' }));
    expect(res.status).toBe(202);
    const data = (await res.json()) as { ok: boolean; previewId: string };
    expect(data.ok).toBe(true);
    expect(data.previewId).toMatch(/^prev_dev_/);
  });

  it('rejects a body that fails zod validation with 400', async () => {
    const res = await POST(makeReq({ query: 'xx' }));
    expect(res.status).toBe(400);
  });

  it('refuses in production with 503', async () => {
    vi.stubEnv('NODE_ENV', 'production');
    const res = await POST(makeReq({ query: 'rattan baskets' }));
    expect(res.status).toBe(503);
  });

  it('GET returns 405', async () => {
    const res = await GET();
    expect(res.status).toBe(405);
  });
});
