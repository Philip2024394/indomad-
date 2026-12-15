'use client';

// src/app/hq/enquiries/[conversationId]/_status-controls.tsx
//
// Owner authorisation 2026-12-15 — LOCAL DIRECT TRADE / INTERNATIONAL
// MANAGED TRADE.
//
// HQ-only control for transitioning a conversation's status. The
// routing decision stored on the conversation row is NEVER touched by
// this UI — only the status flag flips, with an audit-logged history
// entry. The server also enforces the transition algebra; this UI
// surfaces only valid targets for the current status.

import { useState } from 'react';
import { useRouter } from 'next/navigation';

import type { ImChatStatus } from '@/lib/im-chat/types';

const TRANSITIONS: Record<ImChatStatus, ImChatStatus[]> = {
  OPEN: ['CLOSED', 'RESOLVED'],
  HQ_REPLIED: ['CLOSED', 'RESOLVED'],
  WHATSAPP_INITIATED: ['RESOLVED', 'CLOSED'],
  CLOSED: ['OPEN', 'RESOLVED'],
  RESOLVED: [],
};

const LABEL: Record<ImChatStatus, string> = {
  OPEN: 'Mark OPEN (re-open)',
  HQ_REPLIED: 'Mark HQ_REPLIED',
  CLOSED: 'Mark CLOSED',
  RESOLVED: 'Mark RESOLVED',
  WHATSAPP_INITIATED: 'Mark WHATSAPP_INITIATED',
};

export function HqStatusControls({
  conversationId,
  currentStatus,
}: {
  conversationId: string;
  currentStatus: ImChatStatus;
}) {
  const router = useRouter();
  const [note, setNote] = useState('');
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<string | null>(null);

  const targets = TRANSITIONS[currentStatus] ?? [];
  if (targets.length === 0) {
    return (
      <section
        style={{
          padding: 14,
          borderRadius: 10,
          border: '1px solid rgba(20,24,33,0.14)',
          background: '#fff',
          marginTop: 14,
          fontSize: 13,
          color: '#55606f',
        }}
      >
        Status: <strong>{currentStatus}</strong> — terminal.
      </section>
    );
  }

  async function transition(target: ImChatStatus) {
    setBusy(true);
    setMessage(null);
    try {
      const res = await fetch(
        `/api/hq-dev/enquiries/${encodeURIComponent(conversationId)}/status`,
        {
          method: 'PATCH',
          headers: { 'content-type': 'application/json' },
          body: JSON.stringify({ target_status: target, note: note || undefined }),
        },
      );
      const json = (await res.json()) as { ok: boolean; error?: string };
      if (!res.ok || !json.ok) {
        setMessage(json.error ?? `Request failed (${res.status}).`);
        return;
      }
      setMessage(`Status changed to ${target}.`);
      setNote('');
      router.refresh();
    } finally {
      setBusy(false);
    }
  }

  return (
    <section
      style={{
        padding: 14,
        borderRadius: 10,
        border: '1px solid rgba(20,24,33,0.14)',
        background: '#fff',
        marginTop: 14,
      }}
    >
      <div
        style={{
          fontSize: 11,
          fontWeight: 700,
          letterSpacing: '0.18em',
          textTransform: 'uppercase',
          color: '#6a4a0f',
          marginBottom: 6,
        }}
      >
        HQ · Status controls
      </div>
      <div style={{ fontSize: 13, color: '#55606f', marginBottom: 8 }}>
        Current status: <strong>{currentStatus}</strong>. Routing decision is
        frozen — this does NOT change it, only the status flag.
      </div>
      <div style={{ marginBottom: 8 }}>
        <input
          value={note}
          onChange={(e) => setNote(e.target.value)}
          placeholder="Optional reviewer note (≤500 chars)"
          maxLength={500}
          style={{
            width: '100%',
            padding: '8px 10px',
            fontSize: 13,
            border: '1px solid rgba(20,24,33,0.2)',
            borderRadius: 6,
          }}
        />
      </div>
      <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
        {targets.map((t) => (
          <button
            key={t}
            type="button"
            disabled={busy}
            onClick={() => transition(t)}
            style={{
              padding: '8px 14px',
              borderRadius: 6,
              background:
                t === 'RESOLVED' ? '#1b2b4d' : t === 'CLOSED' ? '#3a3a3a' : '#141821',
              color: '#f6ebd4',
              border: 'none',
              fontSize: 13,
              cursor: busy ? 'not-allowed' : 'pointer',
            }}
          >
            {LABEL[t]}
          </button>
        ))}
      </div>
      {message ? (
        <p style={{ fontSize: 13, color: '#3a3a3a', marginTop: 10 }}>{message}</p>
      ) : null}
    </section>
  );
}
