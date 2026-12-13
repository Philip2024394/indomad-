'use client';

/**
 * `<ProductFaq>` — Q&A accordion + "Ask a question" flip-form.
 *
 * Doctrine (owner-sealed 2026-12-13, amended 2026-12-13 C):
 *   - Editorial content only on the public list. Platform-authored.
 *   - NO customer identity, NO dates, NO country on these entries.
 *   - Content is always in the initial SSR HTML so search engines can
 *     index it (parent page shuffles server-side before render; no
 *     hydration mismatch, no flicker).
 *   - FAQPage JSON-LD emitted separately by the server page.
 *   - Google restricted FAQ rich results to authoritative gov/health
 *     domains in Aug 2023 and by 2026 FAQ rich-result snippets no
 *     longer appear in commerce search. Structured markup discipline
 *     only — NOT a rich-results shortcut.
 *
 * Amendment 2026-12-13 C — this component now does FIVE additional
 * things:
 *   (1) Caps the visible list at 6 rows — a slim brass scrollbar reveals
 *       the remainder when there are more. Via `max-height` + custom
 *       `::-webkit-scrollbar` styling.
 *   (2) When `faqs.length >= 10`, the container vertically auto-scrolls
 *       the list upward at a slow rate. Pauses on hover, on touch, and
 *       when the user opens any <details> row.
 *   (3) Adds an "Ask a question" button to the container footer.
 *   (4) Clicking that button flips the container (CSS 3D rotateY) to
 *       reveal a submission form (name · email · country · question).
 *   (5) Submit POSTs to `/api/im-faq-submit-question`. The response is
 *       honest about state: the question is captured server-side and
 *       pending HQ admin review — it is NOT inserted into the public
 *       FAQ list client-side (doing so would fabricate verified
 *       content). The public list only updates when an HQ admin
 *       approves a reply (future work — Workstream A + HQ admin).
 */

import * as React from 'react';
import {
  HelpCircle,
  ChevronDown,
  MessageSquarePlus,
  ArrowLeft,
  Loader2,
  CheckCircle2,
  AlertTriangle,
} from 'lucide-react';

export interface ProductFaqEntry {
  readonly question: string;
  readonly answer: string;
}

// Palette tokens mirror _product-page-client.tsx. Kept local so this
// component is self-contained and can be rendered independently.
const BRASS = '#F4C842';
const BRASS_DEEP = '#D9A823';
const BRASS_HAIRLINE = 'rgba(244,200,66,0.55)';
const BRASS_RULE = 'rgba(244,200,66,0.32)';
const CHARCOAL = '#141821';
const CHARCOAL_GLASS = 'rgba(20,24,33,0.72)';
const CREAM = '#FAF6EC';
const CREAM_SOFT = 'rgba(250,246,236,0.72)';
const ALERT_RED = '#E85C56';
const SANS = 'Arial, Helvetica, system-ui, sans-serif';

/** Threshold above which the list vertically auto-scrolls. */
const AUTO_SCROLL_THRESHOLD = 10;

/** Max-height of the list viewport — tuned so roughly 6 closed rows are
 *  visible before the yellow scrollbar appears. Rows are ~56px each
 *  closed (14px padding + ~28px text). */
const LIST_VIEWPORT_MAX_HEIGHT = 360;

type SubmitState =
  | { kind: 'idle' }
  | { kind: 'pending' }
  | { kind: 'ok'; message: string }
  | { kind: 'error'; message: string };

export function ProductFaq({
  faqs,
  productId,
}: {
  faqs: ReadonlyArray<ProductFaqEntry>;
  productId?: string;
}) {
  const [view, setView] = React.useState<'list' | 'form'>('list');

  if (faqs.length === 0) return null;

  return (
    <section
      aria-labelledby="product-faq-heading"
      style={{
        maxWidth: 1200,
        margin: '0 auto',
        padding: '40px 20px 8px',
        color: CREAM,
        perspective: 1600,
      }}
    >
      <div
        style={{
          position: 'relative',
          transformStyle: 'preserve-3d',
          transition: 'transform 520ms cubic-bezier(0.22, 0.61, 0.36, 1)',
          transform: view === 'form' ? 'rotateY(180deg)' : 'rotateY(0deg)',
        }}
      >
        {/* FRONT — editorial Q&A list */}
        <div
          aria-hidden={view === 'form'}
          style={{
            position: view === 'form' ? 'absolute' : 'relative',
            inset: view === 'form' ? 0 : undefined,
            width: '100%',
            backfaceVisibility: 'hidden',
            WebkitBackfaceVisibility: 'hidden',
          }}
        >
          <FaqListCard
            faqs={faqs}
            onAskClick={() => setView('form')}
            paused={view === 'form'}
          />
        </div>

        {/* BACK — submission form */}
        <div
          aria-hidden={view === 'list'}
          style={{
            position: view === 'list' ? 'absolute' : 'relative',
            inset: view === 'list' ? 0 : undefined,
            width: '100%',
            backfaceVisibility: 'hidden',
            WebkitBackfaceVisibility: 'hidden',
            transform: 'rotateY(180deg)',
            top: view === 'list' ? 0 : undefined,
          }}
        >
          <AskQuestionForm
            productId={productId}
            onBack={() => setView('list')}
          />
        </div>
      </div>

      {/* Local styles — slim brass scrollbar + shimmer button + accordion
          chevron behaviour. Scoped by class prefix `im-faq-`. */}
      <style>{`
        .im-faq-scroller {
          scrollbar-width: thin;
          scrollbar-color: ${BRASS_DEEP} rgba(255,255,255,0.05);
        }
        .im-faq-scroller::-webkit-scrollbar {
          width: 6px;
        }
        .im-faq-scroller::-webkit-scrollbar-track {
          background: rgba(255,255,255,0.05);
          border-radius: 999px;
        }
        .im-faq-scroller::-webkit-scrollbar-thumb {
          background-color: ${BRASS};
          border-radius: 999px;
        }
        .im-faq-scroller::-webkit-scrollbar-thumb:hover {
          background-color: ${BRASS_DEEP};
        }
        details > summary::-webkit-details-marker { display: none; }
        details[open] .im-faq-chevron { transform: rotate(180deg); }

        .im-ask-button {
          position: relative;
          overflow: hidden;
          isolation: isolate;
        }
        .im-ask-button::after {
          content: '';
          position: absolute;
          top: 0;
          left: -120%;
          width: 60%;
          height: 100%;
          background: linear-gradient(
            90deg,
            transparent 0%,
            rgba(255,255,255,0.0) 20%,
            rgba(255,255,255,0.55) 50%,
            rgba(255,255,255,0.0) 80%,
            transparent 100%
          );
          animation: im-ask-sweep 2.8s linear infinite;
          z-index: 0;
          pointer-events: none;
        }
        .im-ask-button > * { position: relative; z-index: 1; }
        @keyframes im-ask-sweep {
          0%   { left: -120%; }
          100% { left: 220%; }
        }
        @media (prefers-reduced-motion: reduce) {
          .im-ask-button::after { animation: none; display: none; }
        }
      `}</style>
    </section>
  );
}

// ---------------------------------------------------------------------
// FRONT — FAQ list card
// ---------------------------------------------------------------------

function FaqListCard({
  faqs,
  onAskClick,
  paused,
}: {
  faqs: ReadonlyArray<ProductFaqEntry>;
  onAskClick: () => void;
  paused: boolean;
}) {
  const scrollerRef = React.useRef<HTMLDivElement | null>(null);
  const pausedRef = React.useRef(false);

  // Combined pause reasons: hover/touch/user-opened-a-row/parent-flipped.
  // Any one of them sets pausedRef = true; resume only when none remain.
  const hoverPausedRef = React.useRef(false);
  const detailsPausedRef = React.useRef(false);

  const recomputePause = React.useCallback(() => {
    pausedRef.current =
      hoverPausedRef.current || detailsPausedRef.current || paused;
  }, [paused]);

  React.useEffect(() => {
    recomputePause();
  }, [recomputePause]);

  React.useEffect(() => {
    const el = scrollerRef.current;
    if (!el) return;

    const onEnter = () => {
      hoverPausedRef.current = true;
      recomputePause();
    };
    const onLeave = () => {
      hoverPausedRef.current = false;
      recomputePause();
    };
    const onTouchStart = () => {
      hoverPausedRef.current = true;
      recomputePause();
    };
    const onTouchEnd = () => {
      window.setTimeout(() => {
        hoverPausedRef.current = false;
        recomputePause();
      }, 1200);
    };
    // Any <details> opening inside the scroller permanently pauses the
    // auto-scroll (until a user closes it). `toggle` does NOT bubble,
    // so use capture.
    const onToggle = (e: Event) => {
      const t = e.target;
      if (!(t instanceof HTMLDetailsElement)) return;
      // If ANY open details remains, stay paused. Otherwise resume.
      const anyOpen = el.querySelector('details[open]') !== null;
      detailsPausedRef.current = anyOpen;
      recomputePause();
    };

    el.addEventListener('mouseenter', onEnter);
    el.addEventListener('mouseleave', onLeave);
    el.addEventListener('touchstart', onTouchStart, { passive: true });
    el.addEventListener('touchend', onTouchEnd, { passive: true });
    el.addEventListener('toggle', onToggle, true);

    let raf = 0;
    // Only auto-scroll when there are enough items for it to make sense.
    const shouldAutoScroll = faqs.length >= AUTO_SCROLL_THRESHOLD;
    // ~0.25 px/frame ≈ 15 px/sec. Slow enough to read a question.
    const SPEED = 0.25;
    const tick = () => {
      if (
        shouldAutoScroll &&
        !pausedRef.current &&
        el.scrollHeight > el.clientHeight
      ) {
        if (el.scrollTop + el.clientHeight >= el.scrollHeight - 1) {
          el.scrollTop = 0;
        } else {
          el.scrollTop += SPEED;
        }
      }
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);

    return () => {
      cancelAnimationFrame(raf);
      el.removeEventListener('mouseenter', onEnter);
      el.removeEventListener('mouseleave', onLeave);
      el.removeEventListener('touchstart', onTouchStart);
      el.removeEventListener('touchend', onTouchEnd);
      el.removeEventListener('toggle', onToggle, true);
    };
  }, [faqs.length, recomputePause]);

  return (
    <div
      style={{
        background: CHARCOAL_GLASS,
        border: `1px solid ${BRASS_HAIRLINE}`,
        borderRadius: 16,
        padding: '28px 28px 20px',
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
            flexShrink: 0,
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
            fontFamily: SANS,
            fontSize: 20,
            fontWeight: 700,
            letterSpacing: 0.2,
            color: CREAM,
            whiteSpace: 'nowrap',
            overflow: 'hidden',
            textOverflow: 'ellipsis',
          }}
        >
          Questions &amp; answers
        </h2>
      </header>

      <p
        style={{
          margin: '12px 0 16px',
          fontSize: 13,
          color: CREAM_SOFT,
          lineHeight: 1.5,
          fontFamily: SANS,
        }}
      >
        Frequently asked questions about this product. If you don&rsquo;t
        see yours, ask it below &mdash; we&rsquo;ll share the answer you
        need.
      </p>

      <div
        ref={scrollerRef}
        className="im-faq-scroller"
        style={{
          maxHeight: LIST_VIEWPORT_MAX_HEIGHT,
          overflowY: 'auto',
          paddingRight: 8,
        }}
      >
        <ul style={{ listStyle: 'none', padding: 0, margin: 0 }}>
          {faqs.map((f, i) => (
            <li
              key={`${i}-${f.question}`}
              style={{
                borderTop: i === 0 ? 'none' : `1px solid ${BRASS_RULE}`,
              }}
            >
              <details style={{ padding: '14px 0' }}>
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
                    fontFamily: SANS,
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
                    fontFamily: SANS,
                  }}
                >
                  {f.answer}
                </div>
              </details>
            </li>
          ))}
        </ul>
      </div>

      {/* Footer — Ask a question CTA */}
      <div
        style={{
          marginTop: 16,
          paddingTop: 16,
          borderTop: `1px solid ${BRASS_RULE}`,
          display: 'flex',
          justifyContent: 'center',
        }}
      >
        <button
          type="button"
          onClick={onAskClick}
          className="im-ask-button"
          style={{
            display: 'inline-flex',
            alignItems: 'center',
            gap: 8,
            padding: '10px 20px',
            borderRadius: 999,
            border: `1px solid ${BRASS_DEEP}`,
            background: BRASS,
            color: CHARCOAL,
            fontFamily: SANS,
            fontSize: 13,
            fontWeight: 700,
            letterSpacing: 0.3,
            textTransform: 'uppercase',
            cursor: 'pointer',
            boxShadow: '0 4px 14px rgba(0,0,0,0.3)',
          }}
          aria-label="Ask a question about this product"
        >
          <MessageSquarePlus size={16} strokeWidth={2.2} />
          Ask a question
        </button>
      </div>
    </div>
  );
}

// ---------------------------------------------------------------------
// BACK — submission form
// ---------------------------------------------------------------------

function AskQuestionForm({
  productId,
  onBack,
}: {
  productId?: string;
  onBack: () => void;
}) {
  const [name, setName] = React.useState('');
  const [email, setEmail] = React.useState('');
  const [country, setCountry] = React.useState('');
  const [question, setQuestion] = React.useState('');
  const [state, setState] = React.useState<SubmitState>({ kind: 'idle' });

  const canSubmit =
    name.trim().length > 0 &&
    email.trim().length > 0 &&
    country.trim().length > 0 &&
    question.trim().length > 0 &&
    state.kind !== 'pending';

  const onSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!canSubmit) return;
    setState({ kind: 'pending' });
    try {
      const res = await fetch('/api/im-faq-submit-question', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({
          product_id: productId ?? 'unknown',
          name: name.trim(),
          email: email.trim(),
          country: country.trim(),
          question: question.trim(),
        }),
      });
      const data = (await res.json().catch(() => null)) as
        | { ok?: boolean; message?: string; error?: string }
        | null;
      if (res.ok && data?.ok) {
        setState({
          kind: 'ok',
          message:
            data.message ??
            'Received. Your question will appear here after the IndoniseaMade admin team reviews it.',
        });
        // Clear the fields after success so the form can be reused.
        setName('');
        setEmail('');
        setCountry('');
        setQuestion('');
      } else {
        setState({
          kind: 'error',
          message:
            data?.error ??
            `Submission failed (${res.status}). Please try again.`,
        });
      }
    } catch {
      setState({
        kind: 'error',
        message: 'Network error. Please try again.',
      });
    }
  };

  return (
    <div
      style={{
        background: CHARCOAL_GLASS,
        border: `1px solid ${BRASS_HAIRLINE}`,
        borderRadius: 16,
        padding: '28px 28px 24px',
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
          marginBottom: 16,
        }}
      >
        <button
          type="button"
          onClick={onBack}
          aria-label="Back to questions and answers"
          style={{
            display: 'inline-flex',
            alignItems: 'center',
            justifyContent: 'center',
            width: 32,
            height: 32,
            flexShrink: 0,
            borderRadius: '50%',
            background: BRASS,
            border: `1px solid ${BRASS_DEEP}`,
            color: CHARCOAL,
            cursor: 'pointer',
            boxShadow: '0 2px 6px rgba(0,0,0,0.25)',
          }}
        >
          <ArrowLeft size={16} strokeWidth={2.4} />
        </button>
        <h2
          style={{
            margin: 0,
            fontFamily: SANS,
            fontSize: 20,
            fontWeight: 700,
            letterSpacing: 0.2,
            color: CREAM,
            whiteSpace: 'nowrap',
            overflow: 'hidden',
            textOverflow: 'ellipsis',
          }}
        >
          Ask a question
        </h2>
      </header>

      <p
        style={{
          margin: '0 0 18px',
          fontSize: 13,
          color: CREAM_SOFT,
          lineHeight: 1.5,
          fontFamily: SANS,
        }}
      >
        Your question is sent to the IndoniseaMade admin team for
        review. Once approved, the question and answer will appear in
        the list above.
      </p>

      <form
        onSubmit={onSubmit}
        style={{ display: 'flex', flexDirection: 'column', gap: 12 }}
      >
        <FieldRow
          label="Your name"
          input={
            <input
              type="text"
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              maxLength={120}
              style={inputStyle}
              autoComplete="name"
            />
          }
        />
        <FieldRow
          label="Email"
          input={
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              maxLength={200}
              style={inputStyle}
              autoComplete="email"
            />
          }
        />
        <FieldRow
          label="Country"
          input={
            <input
              type="text"
              required
              value={country}
              onChange={(e) => setCountry(e.target.value)}
              maxLength={80}
              style={inputStyle}
              autoComplete="country-name"
            />
          }
        />
        <FieldRow
          label="Your question"
          input={
            <textarea
              required
              value={question}
              onChange={(e) => setQuestion(e.target.value)}
              maxLength={1000}
              rows={4}
              style={{ ...inputStyle, resize: 'vertical', minHeight: 100 }}
            />
          }
        />

        {state.kind === 'ok' ? (
          <div
            role="status"
            style={{
              display: 'flex',
              alignItems: 'flex-start',
              gap: 10,
              padding: '12px 14px',
              borderRadius: 10,
              border: `1px solid ${BRASS_HAIRLINE}`,
              background: 'rgba(47,191,113,0.10)',
              color: CREAM,
              fontFamily: SANS,
              fontSize: 13,
              lineHeight: 1.5,
            }}
          >
            <CheckCircle2 size={16} color={BRASS} strokeWidth={2.2} />
            <span>{state.message}</span>
          </div>
        ) : null}

        {state.kind === 'error' ? (
          <div
            role="alert"
            style={{
              display: 'flex',
              alignItems: 'flex-start',
              gap: 10,
              padding: '12px 14px',
              borderRadius: 10,
              border: `1px solid ${ALERT_RED}`,
              background: 'rgba(232,92,86,0.10)',
              color: CREAM,
              fontFamily: SANS,
              fontSize: 13,
              lineHeight: 1.5,
            }}
          >
            <AlertTriangle size={16} color={ALERT_RED} strokeWidth={2.2} />
            <span>{state.message}</span>
          </div>
        ) : null}

        <div
          style={{
            display: 'flex',
            justifyContent: 'flex-end',
            gap: 10,
            marginTop: 4,
          }}
        >
          <button
            type="submit"
            disabled={!canSubmit}
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: 8,
              padding: '10px 22px',
              borderRadius: 999,
              border: `1px solid ${BRASS_DEEP}`,
              background: canSubmit ? BRASS : 'rgba(244,200,66,0.35)',
              color: CHARCOAL,
              fontFamily: SANS,
              fontSize: 13,
              fontWeight: 700,
              letterSpacing: 0.3,
              textTransform: 'uppercase',
              cursor: canSubmit ? 'pointer' : 'not-allowed',
              boxShadow: canSubmit ? '0 4px 14px rgba(0,0,0,0.3)' : 'none',
            }}
          >
            {state.kind === 'pending' ? (
              <>
                <Loader2
                  size={14}
                  strokeWidth={2.4}
                  style={{ animation: 'im-faq-spin 900ms linear infinite' }}
                />
                Sending
              </>
            ) : (
              'Submit'
            )}
          </button>
        </div>
      </form>

      <style>{`
        @keyframes im-faq-spin {
          from { transform: rotate(0deg); }
          to { transform: rotate(360deg); }
        }
      `}</style>
    </div>
  );
}

// ---------------------------------------------------------------------
// Form field helpers
// ---------------------------------------------------------------------

function FieldRow({
  label,
  input,
}: {
  label: string;
  input: React.ReactNode;
}) {
  return (
    <label
      style={{
        display: 'flex',
        flexDirection: 'column',
        gap: 6,
        fontFamily: SANS,
      }}
    >
      <span
        style={{
          fontSize: 11,
          fontWeight: 700,
          letterSpacing: 0.3,
          textTransform: 'uppercase',
          color: CREAM_SOFT,
        }}
      >
        {label}
      </span>
      {input}
    </label>
  );
}

const inputStyle: React.CSSProperties = {
  width: '100%',
  padding: '10px 12px',
  borderRadius: 10,
  background: 'rgba(0,0,0,0.25)',
  border: `1px solid ${BRASS_HAIRLINE}`,
  color: CREAM,
  fontFamily: SANS,
  fontSize: 14,
  lineHeight: 1.4,
  outline: 'none',
};
