'use client';

// src/app/hq/factories/[factoryId]/whatsapp/_client.tsx
//
// Client form for factory WhatsApp routing. Owner authorisation
// 2026-12-15 — LOCAL DIRECT TRADE / INTERNATIONAL MANAGED TRADE.

import { useState } from 'react';
import { useRouter } from 'next/navigation';

export function FactoryWhatsAppClient({
  factoryId,
  initialNumber,
  isApproved,
}: {
  factoryId: string;
  initialNumber: string;
  isApproved: boolean;
}) {
  const router = useRouter();
  const [number, setNumber] = useState(initialNumber);
  const [note, setNote] = useState('');
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState<string | null>(null);

  async function send(body: Record<string, unknown>) {
    setSaving(true);
    setMessage(null);
    try {
      const res = await fetch(
        `/api/hq-dev/factories/${encodeURIComponent(factoryId)}/whatsapp`,
        {
          method: 'POST',
          headers: { 'content-type': 'application/json' },
          body: JSON.stringify(body),
        },
      );
      const json = (await res.json()) as { ok: boolean; error?: string };
      if (!res.ok || !json.ok) {
        setMessage(json.error ?? `Request failed (${res.status}).`);
        return;
      }
      setMessage('Saved.');
      router.refresh();
    } finally {
      setSaving(false);
    }
  }

  const input: React.CSSProperties = {
    width: '100%',
    padding: '8px 10px',
    fontSize: 14,
    border: '1px solid rgba(20,24,33,0.2)',
    borderRadius: 6,
    background: '#fff',
  };
  const labelStyle: React.CSSProperties = {
    display: 'block',
    fontSize: 12,
    fontWeight: 600,
    color: '#3a3a3a',
    marginBottom: 4,
  };

  return (
    <div
      style={{
        padding: 16,
        borderRadius: 10,
        border: '1px solid rgba(20,24,33,0.14)',
        background: '#fff',
      }}
    >
      <div style={{ marginBottom: 12 }}>
        <label style={labelStyle}>WhatsApp number (E.164)</label>
        <input
          value={number}
          onChange={(e) => setNumber(e.target.value)}
          placeholder="+628123456789"
          style={input}
        />
      </div>
      <div style={{ marginBottom: 12 }}>
        <label style={labelStyle}>HQ reviewer note (optional)</label>
        <input
          value={note}
          onChange={(e) => setNote(e.target.value)}
          placeholder="e.g. Verified by phone 2026-12-15 with factory owner"
          style={input}
        />
      </div>
      <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
        <button
          type="button"
          disabled={saving || !number}
          onClick={() =>
            send({
              action: 'set_number',
              whatsapp_number_e164: number,
              note: note || undefined,
            })
          }
          style={{
            padding: '8px 14px',
            borderRadius: 6,
            background: '#141821',
            color: '#f6ebd4',
            border: 'none',
            fontSize: 13,
            cursor: saving ? 'not-allowed' : 'pointer',
          }}
        >
          Record number (NOT approved)
        </button>
        <button
          type="button"
          disabled={saving || !number}
          onClick={() =>
            send({
              action: 'approve',
              whatsapp_number_e164: number,
              note: note || undefined,
            })
          }
          style={{
            padding: '8px 14px',
            borderRadius: 6,
            background: '#1f4d1b',
            color: '#f6ebd4',
            border: 'none',
            fontSize: 13,
            cursor: saving ? 'not-allowed' : 'pointer',
          }}
        >
          Approve + enable
        </button>
        <button
          type="button"
          disabled={saving || !isApproved}
          onClick={() =>
            send({
              action: 'revoke',
              note: note || undefined,
            })
          }
          style={{
            padding: '8px 14px',
            borderRadius: 6,
            background: '#8a1b1b',
            color: '#f6ebd4',
            border: 'none',
            fontSize: 13,
            cursor: isApproved && !saving ? 'pointer' : 'not-allowed',
            opacity: isApproved ? 1 : 0.6,
          }}
        >
          Revoke approval
        </button>
      </div>
      {message ? (
        <p style={{ fontSize: 13, color: '#3a3a3a', marginTop: 10 }}>{message}</p>
      ) : null}
    </div>
  );
}
