import type { MetadataRoute } from 'next';
import { SITE_ORIGIN } from '@/lib/seo';

/**
 * sitemap.xml — every public, indexable route of IndonesianMade.
 *
 * Kept as a hand-maintained list rather than a glob of the `app`
 * directory so a new file can never be indexed by accident. Adding a
 * new public page requires an explicit edit here.
 *
 * `lastModified` is set to the build time. The site is small enough
 * that per-page lastModified granularity is not useful in this phase;
 * once the knowledge-centre (`/resources`) ships with datestamped
 * articles, per-article lastModified becomes meaningful and will be
 * added then.
 *
 * `changeFrequency` and `priority` are hints, not directives. Search
 * engines mostly ignore the values; we set modest, realistic hints
 * rather than claiming every page is `always` + `priority: 1.0`.
 *
 * API routes (/api/*) are deliberately excluded.
 */
export default function sitemap(): MetadataRoute.Sitemap {
  const now = new Date();

  const routes: Array<{
    path: string;
    changeFrequency: MetadataRoute.Sitemap[number]['changeFrequency'];
    priority: number;
  }> = [
    { path: '/',                      changeFrequency: 'monthly', priority: 1.0 },
    { path: '/who-we-are',            changeFrequency: 'monthly', priority: 0.8 },
    { path: '/our-expertise',         changeFrequency: 'monthly', priority: 0.8 },
    { path: '/who-we-serve',          changeFrequency: 'monthly', priority: 0.7 },
    { path: '/services',              changeFrequency: 'monthly', priority: 0.8 },
    { path: '/find-products',         changeFrequency: 'monthly', priority: 0.7 },
    { path: '/connect-suppliers',     changeFrequency: 'monthly', priority: 0.7 },
    { path: '/suppliers',             changeFrequency: 'monthly', priority: 0.7 },
    { path: '/secure-trade',          changeFrequency: 'monthly', priority: 0.8 },
    { path: '/global-delivery',       changeFrequency: 'monthly', priority: 0.7 },
    { path: '/container-supervision', changeFrequency: 'monthly', priority: 0.8 },
    { path: '/request-quotation',     changeFrequency: 'monthly', priority: 0.9 },
  ];

  return routes.map(({ path, changeFrequency, priority }) => ({
    url: `${SITE_ORIGIN}${path}`,
    lastModified: now,
    changeFrequency,
    priority,
  }));
}
