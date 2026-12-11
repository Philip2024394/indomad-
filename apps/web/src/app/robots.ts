import type { MetadataRoute } from 'next';
import { SITE_ORIGIN, siteIndexingEnabled } from '@/lib/seo';

/**
 * robots.txt — site-wide crawler policy for IndonesianMade.
 *
 * ──────────────────────────────────────────────────────────────────────
 * Owner decisions (sealed 2026-12-11):
 *
 *   1. GPTBot                      → Disallow (model-training crawler).
 *      OAI-SearchBot               → Allow    (ChatGPT Search index).
 *      Preserve the distinction between search discovery and
 *      training-data collection.
 *
 *   2. CCBot (Common Crawl)        → Disallow.
 *      anthropic-ai (Claude crawler) → Disallow.
 *      ClaudeBot                   → Disallow (alt name used by Claude).
 *      Google-Extended             → Disallow (training-only, does not
 *                                    affect Googlebot search indexing).
 *      Applebot-Extended           → Disallow (training-only, does not
 *                                    affect Applebot search indexing).
 *
 *   3. Production indexing stays OFF until Phase 3 (technical SEO +
 *      content audit) is signed off. The whole policy below is gated on
 *      `siteIndexingEnabled()`. Pre-flip every user-agent gets
 *      `Disallow: /`, including search bots.
 *
 * ──────────────────────────────────────────────────────────────────────
 * Intended effect, once indexing is enabled:
 *
 *   •  Googlebot / Bingbot / DuckDuckBot / general crawlers can index
 *      every public page.
 *   •  OAI-SearchBot can read pages so ChatGPT Search can surface
 *      IndonesianMade in responses.
 *   •  Model-training crawlers (GPTBot, CCBot, anthropic-ai, ClaudeBot,
 *      Google-Extended, Applebot-Extended) are refused, so site content
 *      is not harvested for model training without permission.
 *
 * Note: robots.txt is honour-based. It is sufficient for well-behaved
 * crawlers (Google, Bing, OpenAI, Anthropic, Apple, Common Crawl all
 * respect it) but does not stop ill-behaved scrapers. A stricter block
 * at the edge (middleware, CDN rules) is a later concern.
 */
export default function robots(): MetadataRoute.Robots {
  if (!siteIndexingEnabled()) {
    // Pre-launch / pre-Phase-3 state. Nothing is indexable.
    // Still expose the sitemap so Search Console verification + dry
    // runs can see it when the owner is ready, without yet permitting
    // crawling of actual URLs.
    return {
      rules: [{ userAgent: '*', disallow: '/' }],
      sitemap: `${SITE_ORIGIN}/sitemap.xml`,
      host: SITE_ORIGIN,
    };
  }

  return {
    rules: [
      // Default policy for any user-agent not otherwise listed.
      {
        userAgent: '*',
        allow: '/',
        disallow: ['/api/'],
      },
      // Named search crawlers — explicitly allowed.
      { userAgent: 'Googlebot', allow: '/', disallow: ['/api/'] },
      { userAgent: 'Bingbot', allow: '/', disallow: ['/api/'] },
      { userAgent: 'DuckDuckBot', allow: '/', disallow: ['/api/'] },
      // OpenAI Search — the ChatGPT Search index crawler. Distinct
      // from GPTBot. Owner decision: ALLOW.
      { userAgent: 'OAI-SearchBot', allow: '/', disallow: ['/api/'] },
      // User-triggered fetches by ChatGPT when a user asks it to read
      // a URL. Allowed so the site is accessible to end users.
      { userAgent: 'ChatGPT-User', allow: '/', disallow: ['/api/'] },

      // Model-training crawlers — explicitly refused. Owner decision:
      // DISALLOW for every entry in this block.
      { userAgent: 'GPTBot', disallow: '/' },
      { userAgent: 'CCBot', disallow: '/' },
      { userAgent: 'anthropic-ai', disallow: '/' },
      { userAgent: 'ClaudeBot', disallow: '/' },
      { userAgent: 'Google-Extended', disallow: '/' },
      { userAgent: 'Applebot-Extended', disallow: '/' },
      { userAgent: 'PerplexityBot', disallow: '/' },
      { userAgent: 'FacebookBot', disallow: '/' },
      { userAgent: 'Bytespider', disallow: '/' },
      { userAgent: 'Amazonbot', disallow: '/' },
      { userAgent: 'cohere-ai', disallow: '/' },
    ],
    sitemap: `${SITE_ORIGIN}/sitemap.xml`,
    host: SITE_ORIGIN,
  };
}
