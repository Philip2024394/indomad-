/**
 * SEO helpers shared by every route of the IndonesianMade site.
 *
 * Centralises three concerns so individual pages never reinvent them:
 *
 *  1. The canonical production origin (`SITE_ORIGIN`). Resolves every
 *     relative URL inside generated `<meta>` and JSON-LD tags.
 *
 *  2. The site-wide indexing gate (`siteIndexingEnabled()`). Gated on
 *     the environment variable `SEO_ALLOW_INDEXING`. Returns `true` only
 *     when the variable is literally `"true"`. The default is `false` so
 *     every non-production + pre-launch deployment stays `noindex,
 *     nofollow`. The owner flips this to `true` once the Phase 3 content
 *     + technical audit is signed off.
 *
 *  3. Page metadata construction (`buildPageMetadata`). Returns a Next.js
 *     `Metadata` object with canonical, per-page OpenGraph + Twitter Card
 *     and locale-aware alternates. OpenGraph is redeclared in full per
 *     page because Next.js replaces (not merges) the parent `openGraph`
 *     object when a page defines its own.
 *
 * None of these helpers hit a network, read secrets, or touch cookies.
 */
import type { Metadata } from 'next';
import type { LanguageCode } from '@/i18n/config';

/**
 * Canonical origin for the production site. Keep in sync with the
 * owner-registered domain. If a staging domain is later introduced,
 * gate this value with a build-time env variable so only production
 * emits the canonical origin.
 */
export const SITE_ORIGIN = 'https://indonesianmade.com';

/**
 * Is site-wide search-engine indexing allowed?
 *
 * Returns `true` only if `SEO_ALLOW_INDEXING` is the literal string
 * `"true"`. Every other value — including undefined, empty string, "1",
 * "yes" — returns `false`. Explicit-only to avoid accidental flips.
 *
 * Phase 3 completion flow: owner sets `SEO_ALLOW_INDEXING=true` in the
 * production environment, redeploys, confirms `<meta name="robots">`
 * reads `index, follow` on `/`, then submits the sitemap in Search
 * Console.
 */
export function siteIndexingEnabled(): boolean {
  return process.env.SEO_ALLOW_INDEXING === 'true';
}

/**
 * Convert a locale code into the OpenGraph locale format that Facebook
 * and other OG consumers expect.
 */
function openGraphLocale(locale: LanguageCode): string {
  return locale === 'id' ? 'id_ID' : 'en_GB';
}

export type PageMetadataInput = {
  /** Path from the site root, with leading slash. Use `/` for the home page. */
  path: string;
  /** Page title. Rendered verbatim in `<title>` and OpenGraph. */
  title: string;
  /** Page description. Rendered verbatim in `<meta name="description">` and OpenGraph. */
  description: string;
  /** The locale of the response, used for the `og:locale` tag. */
  locale: LanguageCode;
};

/**
 * Build a full per-page `Metadata` object including canonical,
 * OpenGraph and Twitter Card fields.
 *
 * The robots field is intentionally omitted here so the root layout's
 * site-wide robots policy (driven by `siteIndexingEnabled()`) remains
 * the single source of truth. Per-page robots overrides should be
 * added only if we later want a specific page to be noindex while the
 * rest of the site is indexed.
 */
export function buildPageMetadata({
  path,
  title,
  description,
  locale,
}: PageMetadataInput): Metadata {
  return {
    title,
    description,
    alternates: {
      canonical: path,
    },
    openGraph: {
      type: 'website',
      siteName: 'IndonesianMade',
      url: path,
      title,
      description,
      locale: openGraphLocale(locale),
    },
    twitter: {
      card: 'summary_large_image',
      title,
      description,
    },
  };
}

/** A single step in a breadcrumb trail, from root to current page. */
export type BreadcrumbItem = {
  /** Visible label for the step. */
  name: string;
  /** Path from the site root. Resolved against `SITE_ORIGIN`. */
  path: string;
};

/**
 * Build a Schema.org `BreadcrumbList` JSON-LD object.
 *
 * Consumers inject the returned object into a `<script
 * type="application/ld+json">` tag. The helper never emits HTML on its
 * own.
 */
export function breadcrumbJsonLd(items: ReadonlyArray<BreadcrumbItem>) {
  return {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: items.map((item, index) => ({
      '@type': 'ListItem',
      position: index + 1,
      name: item.name,
      item: `${SITE_ORIGIN}${item.path}`,
    })),
  };
}
