/**
 * POST /api/set-locale
 *
 * Called by the client-side flag picker when the visitor changes their
 * language. Validates the incoming code against the selectable set and
 * writes `im_lang` as an HTTP-set cookie so the next server render
 * resolves to the new locale.
 *
 * Returns:
 *   - 200 { locale } on success.
 *   - 400 { error: 'invalid-locale' } if the code is unknown or not
 *     selectable (coming-soon languages are explicitly rejected).
 */
import { NextResponse, type NextRequest } from 'next/server';
import {
  COOKIE_NAME,
  COOKIE_MAX_AGE,
  LANGUAGE_BY_CODE,
  isSelectable,
  type LanguageCode,
} from '@/i18n/config';

type Body = { locale?: string };

export async function POST(req: NextRequest) {
  let body: Body = {};
  try {
    body = (await req.json()) as Body;
  } catch {
    return NextResponse.json({ error: 'invalid-body' }, { status: 400 });
  }

  const candidate = (body.locale ?? '').toLowerCase() as LanguageCode;
  const def = LANGUAGE_BY_CODE[candidate];
  if (!def || !isSelectable(def)) {
    return NextResponse.json({ error: 'invalid-locale' }, { status: 400 });
  }

  const res = NextResponse.json({ locale: candidate });
  res.cookies.set({
    name: COOKIE_NAME,
    value: candidate,
    maxAge: COOKIE_MAX_AGE,
    path: '/',
    sameSite: 'lax',
    httpOnly: false,
  });
  return res;
}
