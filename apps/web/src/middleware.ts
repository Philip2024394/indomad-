/**
 * Edge middleware — first-visit locale detection.
 *
 * Rules (Founder-stated):
 *   - If the visitor already has a valid `im_lang` cookie, do nothing
 *     and let the request through.
 *   - Otherwise, read the hosting provider's IP-country header
 *     (Vercel: `x-vercel-ip-country`; Cloudflare: `cf-ipcountry`) and
 *     map the ISO-2 country to a supported language via
 *     `COUNTRY_LANG`. If the country is unknown or its target language
 *     is not selectable yet, fall back to English.
 *   - Write the resolved code to the `im_lang` cookie so the next
 *     request is cheap and the choice is visible to server components.
 *
 * The middleware never redirects. URL structure is preserved exactly
 * so that existing links continue to resolve regardless of language.
 */
import { NextResponse, type NextRequest } from 'next/server';
import {
  COOKIE_NAME,
  COOKIE_MAX_AGE,
  DEFAULT_LANG,
  LANGUAGE_BY_CODE,
  isSelectable,
  normaliseLocale,
  resolveLanguageFromCountry,
  type LanguageCode,
} from '@/i18n/config';

export const config = {
  // Exclude Next assets + API routes + files with extensions; the
  // cookie only matters on document requests.
  matcher: ['/((?!_next/|api/|.*\\..*).*)'],
};

export function middleware(req: NextRequest) {
  const existing = req.cookies.get(COOKIE_NAME)?.value;

  // If the existing cookie decodes to a selectable language, leave it alone.
  if (existing) {
    const normalised = normaliseLocale(existing);
    const def = LANGUAGE_BY_CODE[normalised];
    if (isSelectable(def) && normalised === existing) {
      return NextResponse.next();
    }
  }

  // Otherwise resolve a fresh value from the IP-country header.
  const country =
    req.headers.get('x-vercel-ip-country') ??
    req.headers.get('cf-ipcountry') ??
    null;

  const resolved: LanguageCode = country
    ? resolveLanguageFromCountry(country)
    : DEFAULT_LANG;

  const res = NextResponse.next();
  res.cookies.set({
    name: COOKIE_NAME,
    value: resolved,
    maxAge: COOKIE_MAX_AGE,
    path: '/',
    sameSite: 'lax',
    httpOnly: false, // client-side picker needs to read this.
  });
  return res;
}
