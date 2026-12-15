// src/app/hq/enquiries/[conversationId]/_reply-box.tsx
//
// Client reply box for HQ staff. POSTs to /api/hq-dev/enquiries/[id]/reply
// then calls router.refresh() so the detail page re-reads the file store
// and re-renders with the new message in-thread.

'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';

interface HqReplyBoxProps {
  readonly conversationId: string;
}

export function HqReplyBox({ conversationId }: HqReplyBoxProps) {
  const router = useRouter();
  const [text, setText] = useState('');
  const [authorName, setAuthorName] = useState('HQ');
  const [sending, setSending] = useState(false);
  const [err, setErr] = useState<string | null>(null);

  const send = async () => {
    const body = text.trim();
    if (!body) return;
    setSending(true);
    setErr(null);
    try {
      const res = await fetch(
        `/api/hq-dev/enquiries/${encodeURIComponent(conversationId)}/reply`,
        {
          method: 'POST',
          headers: { 'content-type': 'application/json' },
          body: JSON.stringify({ message: body, author_name: authorName }),
        },
      );
      const json = (await res.json()) as { ok: boolean; error?: string };
      if (!res.ok || !json.ok) {
        setErr(json.error ?? 'Reply failed.');
        setSending(false);
        return;
      }
      setText('');
      setSending(false);
      router.refresh();
    } catch {
      setErr('Network error. Try again.');
      setSending(false);
    }
  };

  return (
    <section
      style={{
        padding: 14,
        borderRadius: 10,
        border: '1px solid rgba(20,24,33,0.14)',
        background: '#fff',
      }}
    >
      <div
        style={{
          fontSize: 11,
          fontWeight: 700,
          letterSpacing: '0.18em',
          textTransform: 'uppercase',
          color: '#6a4a0f',
          marginBottom: 8,
        }}
      >
        Reply as HQ
      </div>
      <div style={{ display: 'flex', gap: 8, marginBottom: 8 }}>
        <input
          aria-label="HQ author name"
          value={authorName}
          onChange={(e) => setAuthorName(e.target.value)}
          placeholder="HQ author name (e.g. Sari)"
          style={{
            flex: '0 0 220px',
            padding: '8px 10px',
            borderRadius: 6,
            border: '1px solid rgba(20,24,33,0.2)',
            fontSize: 14,
          }}
        />
      </div>
      <textarea
        value={text}
        onChange={(e) => setText(e.target.value)}
        placeholder="Type your reply to the customer…"
        rows={4}
        style={{
          width: '100%',
          padding: '8px 10px',
          borderRadius: 6,
          border: '1px solid rgba(20,24,33,0.2)',
          fontSize: 14,
          fontFamily: 'inherit',
        }}
      />
      {err ? (
        <p role="alert" style={{ color: '#9e2b2b', fontSize: 12, marginTop: 6 }}>
          {err}
        </p>
      ) : null}
      <div style={{ marginTop: 8, display: 'flex', justifyContent: 'flex-end' }}>
        <button
          type="button"
          onClick={send}
          disabled={sending || text.trim().length === 0}
          style={{
            padding: '9px 16px',
            borderRadius: 8,
            background: '#141821',
            color: '#f4c842',
            border: '1px solid #141821',
            fontWeight: 700,
            fontSize: 13,
            letterSpacing: '0.08em',
            textTransform: 'uppercase',
            cursor: sending || text.trim().length === 0 ? 'not-allowed' : 'pointer',
            opacity: sending || text.trim().length === 0 ? 0.5 : 1,
          }}
        >
          {sending ? 'Sending…' : 'Send reply'}
        </button>
      </div>
    </section>
  );
}
