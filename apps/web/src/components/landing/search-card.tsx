'use client';

import { useState, type FormEvent } from 'react';
import { Search, Loader2 } from 'lucide-react';
import { cn } from '@/lib/utils';

type SubmitState =
  | { kind: 'idle' }
  | { kind: 'submitting' }
  | { kind: 'ok'; previewId: string }
  | { kind: 'error'; message: string };

/**
 * Search / "Preview Request" card that overlaps the hero.
 *
 * Posts to /api/preview-submit which is a dev-only no-op logger and returns
 * 202 Accepted with a generated preview id. Nothing is persisted. No supplier
 * is contacted. No customer data leaves the local machine.
 */
export function SearchCard() {
  const [query, setQuery] = useState('');
  const [state, setState] = useState<SubmitState>({ kind: 'idle' });

  async function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (state.kind === 'submitting') return;
    setState({ kind: 'submitting' });
    try {
      const res = await fetch('/api/preview-submit', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ query }),
      });
      if (!res.ok) {
        throw new Error(`Unexpected status ${res.status}`);
      }
      const data = (await res.json()) as { previewId: string };
      setState({ kind: 'ok', previewId: data.previewId });
    } catch (err) {
      setState({
        kind: 'error',
        message: err instanceof Error ? err.message : 'Submission failed',
      });
    }
  }

  return (
    <section
      aria-label="Free research preview"
      className="relative z-20 mx-auto -mt-12 w-full max-w-container px-4"
    >
      <div className="rounded-2xl bg-brand-navy-card p-5 shadow-xl ring-1 ring-white/10">
        <h2 className="text-base font-semibold text-brand-cream">
          Start with a free research preview
        </h2>
        <p className="mt-1 text-xs text-brand-cream/70">
          Tell us what you want to source. Our HQ team responds within 2 business days.
        </p>

        <form onSubmit={onSubmit} className="mt-4 space-y-3" aria-describedby="preview-help">
          <label htmlFor="query" className="sr-only">
            What do you want to source?
          </label>
          <div className="relative">
            <Search
              className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-brand-cream/50"
              aria-hidden="true"
            />
            <input
              id="query"
              name="query"
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="e.g. rattan baskets, teak furniture, batik textiles"
              required
              minLength={3}
              maxLength={200}
              className="w-full rounded-lg border border-white/10 bg-brand-navy/60 py-3 pl-9 pr-3 text-sm text-brand-cream placeholder:text-brand-cream/40 focus:border-brand-gold focus:outline-none focus:ring-1 focus:ring-brand-gold"
            />
          </div>

          <button
            type="submit"
            disabled={state.kind === 'submitting'}
            className={cn(
              'flex w-full items-center justify-center gap-2 rounded-lg bg-brand-gold px-4 py-3 text-sm font-semibold text-brand-navy transition',
              'hover:bg-brand-gold-deep focus:outline-none focus:ring-2 focus:ring-brand-gold focus:ring-offset-2 focus:ring-offset-brand-navy-card',
              'disabled:cursor-not-allowed disabled:opacity-60',
            )}
          >
            {state.kind === 'submitting' ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                Submitting
              </>
            ) : (
              'Request free preview'
            )}
          </button>

          <p id="preview-help" className="text-[0.65rem] leading-snug text-brand-cream/50">
            No payment required. Development preview — nothing is sent to any supplier. Any data you
            enter remains on this device.
          </p>
        </form>

        {state.kind === 'ok' ? (
          <p
            role="status"
            className="mt-3 rounded-md bg-brand-gold/10 px-3 py-2 text-xs text-brand-gold"
          >
            Preview received (dev stub). Reference: <code>{state.previewId}</code>
          </p>
        ) : null}
        {state.kind === 'error' ? (
          <p role="alert" className="mt-3 rounded-md bg-red-500/10 px-3 py-2 text-xs text-red-300">
            {state.message}
          </p>
        ) : null}
      </div>
    </section>
  );
}
