/**
 * `<ProductFaq>` — inline editorial Q&A accordion for the product
 * detail page.
 *
 * Doctrine (owner-sealed 2026-12-13 scoped exception):
 *   - Editorial content only. Platform-authored.
 *   - NO customer identity, NO dates, NO country on these entries.
 *   - Content is always in the initial SSR HTML so search engines can
 *     index it — native `<details>` + `<summary>` achieves this
 *     without any JS state. Expanding/collapsing is user-agent-handled.
 *   - Google restricted FAQ rich results to authoritative gov/health
 *     domains in Aug 2023 and by 2026 FAQ rich-result snippets no
 *     longer appear in commerce search. FAQ JSON-LD is emitted
 *     separately by the server page for structured-markup discipline,
 *     NOT as a rich-results shortcut. This component only renders
 *     the human-visible content.
 *
 * Rendered as a sibling of the main product-page client island, below
 * the specs chart and above the similar-products carousel.
 *
 * Reuses the `_product-page-client.tsx` palette tokens visually so the
 * section blends into the premium charcoal + brass surface without
 * requiring a shared theme object.
 */

import { HelpCircle, ChevronDown } from 'lucide-react';

export interface ProductFaqEntry {
  readonly question: string;
  readonly answer: string;
}

// Palette tokens mirror _product-page-client.tsx. Kept local so this
// component is self-contained and can be rendered independently.
const BRASS = '#F4C842';
const BRASS_HAIRLINE = 'rgba(244,200,66,0.55)';
const BRASS_RULE = 'rgba(244,200,66,0.32)';
const CHARCOAL_GLASS = 'rgba(20,24,33,0.72)';
const CREAM = '#FAF6EC';
const CREAM_SOFT = 'rgba(250,246,236,0.72)';

export function ProductFaq({ faqs }: { faqs: ReadonlyArray<ProductFaqEntry> }) {
  if (faqs.length === 0) return null;

  return (
    <section
      aria-labelledby="product-faq-heading"
      style={{
        maxWidth: 1200,
        margin: '0 auto',
        padding: '40px 20px 8px',
        color: CREAM,
      }}
    >
      <div
        style={{
          background: CHARCOAL_GLASS,
          border: `1px solid ${BRASS_HAIRLINE}`,
          borderRadius: 16,
          padding: '28px 28px 8px',
          boxShadow: '0 20px 60px rgba(0,0,0,0.28)',
          backdropFilter: 'blur(14px)',
          WebkitBackdropFilter: 'blur(14px)',
        }}
      >
        <header
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: 10,
            paddingBottom: 18,
            borderBottom: `1px solid ${BRASS_RULE}`,
            marginBottom: 8,
          }}
        >
          <span
            aria-hidden="true"
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              justifyContent: 'center',
              width: 28,
              height: 28,
              borderRadius: '50%',
              border: `1px solid ${BRASS_HAIRLINE}`,
              color: BRASS,
            }}
          >
            <HelpCircle size={16} strokeWidth={2} />
          </span>
          <h2
            id="product-faq-heading"
            style={{
              margin: 0,
              fontFamily:
                '"Iowan Old Style", "Palatino Linotype", Palatino, "Georgia", serif',
              fontSize: 20,
              fontWeight: 600,
              letterSpacing: 0.2,
              color: CREAM,
            }}
          >
            Questions &amp; answers
          </h2>
        </header>

        <p
          style={{
            margin: '12px 0 20px',
            fontSize: 13,
            color: CREAM_SOFT,
            lineHeight: 1.5,
          }}
        >
          Editorial answers researched from common buyer questions. Real
          customer submissions, when available, will appear in a separate
          section with the actual buyer&rsquo;s details.
        </p>

        <ul
          style={{
            listStyle: 'none',
            padding: 0,
            margin: 0,
          }}
        >
          {faqs.map((f, i) => (
            <li
              key={i}
              style={{
                borderTop: i === 0 ? 'none' : `1px solid ${BRASS_RULE}`,
              }}
            >
              <details
                style={{
                  padding: '14px 0',
                }}
              >
                <summary
                  style={{
                    cursor: 'pointer',
                    listStyle: 'none',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    gap: 14,
                    fontSize: 15,
                    fontWeight: 500,
                    color: CREAM,
                    lineHeight: 1.4,
                    userSelect: 'none',
                  }}
                >
                  <span style={{ flex: 1 }}>{f.question}</span>
                  <span
                    aria-hidden="true"
                    className="im-faq-chevron"
                    style={{
                      display: 'inline-flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      width: 24,
                      height: 24,
                      flexShrink: 0,
                      borderRadius: '50%',
                      border: `1px solid ${BRASS_HAIRLINE}`,
                      color: BRASS,
                      transition: 'transform 180ms ease',
                    }}
                  >
                    <ChevronDown size={14} strokeWidth={2.2} />
                  </span>
                </summary>
                <div
                  style={{
                    marginTop: 10,
                    paddingRight: 36,
                    fontSize: 14,
                    lineHeight: 1.6,
                    color: CREAM_SOFT,
                  }}
                >
                  {f.answer}
                </div>
              </details>
            </li>
          ))}
        </ul>
      </div>

      {/* Native-marker hide + chevron rotation on open. Inlined because
          the app has no global stylesheet. */}
      <style>{`
        details > summary::-webkit-details-marker { display: none; }
        details[open] .im-faq-chevron { transform: rotate(180deg); }
      `}</style>
    </section>
  );
}
