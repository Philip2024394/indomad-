'use client';

// src/app/hq/listings/[productId]/routing/_client.tsx
//
// Client form for product-listing routing config. Owner authorisation
// 2026-12-15 — LOCAL DIRECT TRADE / INTERNATIONAL MANAGED TRADE.

import { useState } from 'react';
import { useRouter } from 'next/navigation';

type ListingKind = 'admin_listed' | 'independent_seller' | 'factory';

type Initial = {
  listing_kind: ListingKind;
  seller_country_iso: string | null;
  whatsapp_number_e164: string | null;
  whatsapp_approved_at_iso: string | null;
  whatsapp_enabled: boolean | null;
  associated_factory_id: string | null;
};

type FactoryOption = { id: string; name: string };

export function RoutingConfigClient({
  productId,
  initial,
  factoryOptions,
}: {
  productId: string;
  initial: Initial;
  factoryOptions: FactoryOption[];
}) {
  const router = useRouter();
  const [listingKind, setListingKind] = useState<ListingKind>(initial.listing_kind);
  const [country, setCountry] = useState<string>(initial.seller_country_iso ?? '');
  const [waNumber, setWaNumber] = useState<string>(initial.whatsapp_number_e164 ?? '');
  const [approvedAt, setApprovedAt] = useState<string>(initial.whatsapp_approved_at_iso ?? '');
  const [waEnabled, setWaEnabled] = useState<boolean>(initial.whatsapp_enabled ?? false);
  const [factoryId, setFactoryId] = useState<string>(initial.associated_factory_id ?? '');
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState<string | null>(null);

  async function send(body: Record<string, unknown>) {
    setSaving(true);
    setMessage(null);
    try {
      const res = await fetch(`/api/hq-dev/listings/${encodeURIComponent(productId)}/routing`, {
        method: 'PATCH',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify(body),
      });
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

  async function onSave(e: React.FormEvent) {
    e.preventDefault();
    await send({
      listing_kind: listingKind,
      seller_country_iso: country ? country.toUpperCase() : null,
      whatsapp_number_e164: waNumber || null,
      whatsapp_enabled: waEnabled,
      associated_factory_id: factoryId || null,
    });
  }

  async function onApproveNow() {
    if (!waNumber) {
      setMessage('Set a WhatsApp number before approving.');
      return;
    }
    const nowIso = new Date().toISOString();
    setApprovedAt(nowIso);
    setWaEnabled(true);
    await send({
      listing_kind: listingKind,
      seller_country_iso: country ? country.toUpperCase() : null,
      whatsapp_number_e164: waNumber,
      whatsapp_approved_at_iso: nowIso,
      whatsapp_enabled: true,
      associated_factory_id: factoryId || null,
    });
  }

  async function onRevoke() {
    setApprovedAt('');
    setWaEnabled(false);
    await send({
      whatsapp_approved_at_iso: null,
      whatsapp_enabled: false,
    });
  }

  const inputStyle: React.CSSProperties = {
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
  const rowStyle: React.CSSProperties = { marginBottom: 12 };

  return (
    <form
      onSubmit={onSave}
      style={{
        padding: 16,
        borderRadius: 10,
        border: '1px solid rgba(20,24,33,0.14)',
        background: '#fff',
      }}
    >
      <div style={rowStyle}>
        <label style={labelStyle}>Listing kind</label>
        <select
          value={listingKind}
          onChange={(e) => setListingKind(e.target.value as ListingKind)}
          style={inputStyle}
        >
          <option value="admin_listed">admin_listed — IndoniseaMade-run</option>
          <option value="independent_seller">independent_seller</option>
          <option value="factory">factory</option>
        </select>
      </div>

      <div style={rowStyle}>
        <label style={labelStyle}>Seller country ISO (2 letters, blank = unverified)</label>
        <input
          value={country}
          onChange={(e) => setCountry(e.target.value)}
          placeholder="ID"
          maxLength={2}
          style={inputStyle}
        />
      </div>

      {listingKind === 'factory' ? (
        <div style={rowStyle}>
          <label style={labelStyle}>Bound factory (inherits WhatsApp config)</label>
          <select value={factoryId} onChange={(e) => setFactoryId(e.target.value)} style={inputStyle}>
            <option value="">— none —</option>
            {factoryOptions.map((f) => (
              <option key={f.id} value={f.id}>
                {f.name} ({f.id})
              </option>
            ))}
          </select>
          <p style={{ fontSize: 11.5, color: '#55606f', marginTop: 4 }}>
            When bound, product inherits the factory&apos;s HQ-approved WhatsApp
            config. Product-level number below still wins if set.
          </p>
        </div>
      ) : null}

      <div style={rowStyle}>
        <label style={labelStyle}>WhatsApp number (E.164, blank = none)</label>
        <input
          value={waNumber}
          onChange={(e) => setWaNumber(e.target.value)}
          placeholder="+628123456789"
          style={inputStyle}
        />
      </div>

      <div style={rowStyle}>
        <label style={labelStyle}>Approval timestamp (read-only; use Approve now)</label>
        <input value={approvedAt} readOnly style={{ ...inputStyle, background: '#faf1dd' }} />
      </div>

      <div style={rowStyle}>
        <label style={{ fontSize: 13, display: 'flex', gap: 8, alignItems: 'center' }}>
          <input
            type="checkbox"
            checked={waEnabled}
            onChange={(e) => setWaEnabled(e.target.checked)}
          />
          WhatsApp routing enabled for this listing
        </label>
      </div>

      <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
        <button
          type="submit"
          disabled={saving}
          style={{
            padding: '8px 14px',
            borderRadius: 6,
            background: '#141821',
            color: '#f6ebd4',
            border: 'none',
            fontSize: 13,
            cursor: 'pointer',
          }}
        >
          Save changes
        </button>
        <button
          type="button"
          disabled={saving}
          onClick={onApproveNow}
          style={{
            padding: '8px 14px',
            borderRadius: 6,
            background: '#1f4d1b',
            color: '#f6ebd4',
            border: 'none',
            fontSize: 13,
            cursor: 'pointer',
          }}
        >
          Approve now (stamps timestamp + enables)
        </button>
        <button
          type="button"
          disabled={saving || !approvedAt}
          onClick={onRevoke}
          style={{
            padding: '8px 14px',
            borderRadius: 6,
            background: '#8a1b1b',
            color: '#f6ebd4',
            border: 'none',
            fontSize: 13,
            cursor: approvedAt ? 'pointer' : 'not-allowed',
            opacity: approvedAt ? 1 : 0.6,
          }}
        >
          Revoke approval
        </button>
      </div>
      {message ? (
        <p style={{ fontSize: 13, color: '#3a3a3a', marginTop: 10 }}>{message}</p>
      ) : null}
    </form>
  );
}
