'use client';

// src/app/hq/price-capture/_capture-row.tsx
//
// One table row in the HQ manual price-capture flow.
//
// - Shows a product + a clickable source URL (opens in a new tab so
//   the main HQ screen stays open during capture).
// - Accepts a positive integer IDR value.
// - Posts to /api/hq-dev/products/[productId]/capture-price which
//   runs computePriceFromIdr server-side (÷200 → +10% → round → pence).
// - Renders the converted GBP pence alongside the input so the user can
//   sanity-check the math before committing.
// - The server rejects zero / negative / non-integer / absurd (> 1B)
//   values — the client preview mirrors that check so bad input is
//   obvious before the request fires.
//
// Honesty: no heuristic "guess the price from the URL". The user sees
// the figure on the source page and types it. If the source is behind a
// login or returns a stale price, that is the user's responsibility —
// `verification_status: 'source_observed'` is the exact framing.

import { useState } from 'react';

const IM_IDR_PER_GBP = 20_000;
const IM_MARGIN_PERCENT = 10;

function previewConversion(idr: number): {
  gbp_converted_minor: number;
  idr_final: number;
  final_gbp_minor: number;
} {
  const gbp_converted_minor = Math.round(idr / (IM_IDR_PER_GBP / 100));
  const idr_final = Math.round(idr * (1 + IM_MARGIN_PERCENT / 100));
  const final_gbp_minor = Math.round(idr_final / (IM_IDR_PER_GBP / 100));
  return { gbp_converted_minor, idr_final, final_gbp_minor };
}

function formatGbp(minor: number): string {
  return `£${(minor / 100).toFixed(2)}`;
}

export function CaptureRow(props: {
  productId: string;
  name: string;
  sourceUrl: string;
  sourceProductId: string;
}) {
  const { productId, name, sourceUrl, sourceProductId } = props;
  const [raw, setRaw] = useState('');
  const [state, setState] = useState<
    | { kind: 'idle' }
    | { kind: 'saving' }
    | { kind: 'saved'; audit: { final_gbp_minor: number; idr_final: number } }
    | { kind: 'error'; msg: string }
  >({ kind: 'idle' });

  const idr = Number(raw.replace(/[^\d]/g, ''));
  const validInput =
    raw.trim().length > 0 &&
    Number.isFinite(idr) &&
    Number.isInteger(idr) &&
    idr > 0 &&
    idr <= 1_000_000_000;

  const preview = validInput ? previewConversion(idr) : null;

  const canSave = validInput && !!sourceUrl && !!sourceProductId;

  const save = async () => {
    if (!canSave) return;
    setState({ kind: 'saving' });
    try {
      const resp = await fetch(
        `/api/hq-dev/products/${encodeURIComponent(productId)}/capture-price`,
        {
          method: 'POST',
          headers: { 'content-type': 'application/json' },
          body: JSON.stringify({
            original_idr: idr,
            source_url: sourceUrl,
            source_product_id: sourceProductId,
            captured_by: 'hq-manual',
          }),
        },
      );
      const body = (await resp.json()) as
        | { ok: true; audit: { final_gbp_minor: number; idr_final: number } }
        | { ok: false; error: string };
      if (!body.ok) {
        setState({ kind: 'error', msg: body.error });
      } else {
        setState({
          kind: 'saved',
          audit: {
            final_gbp_minor: body.audit.final_gbp_minor,
            idr_final: body.audit.idr_final,
          },
        });
      }
    } catch (e) {
      setState({
        kind: 'error',
        msg: e instanceof Error ? e.message : 'Network error.',
      });
    }
  };

  return (
    <tr style={{ borderBottom: '1px solid #eee', verticalAlign: 'top' }}>
      <td style={{ padding: '0.5rem' }}>
        <div style={{ fontWeight: 500 }}>{name}</div>
        <div style={{ color: '#888', fontSize: 11 }}>{productId}</div>
      </td>
      <td style={{ padding: '0.5rem' }}>
        {sourceUrl ? (
          <a
            href={sourceUrl}
            target="_blank"
            rel="noopener noreferrer"
            style={{ color: '#06c' }}
          >
            open ↗
          </a>
        ) : (
          <span style={{ color: '#c00' }}>no source URL</span>
        )}
      </td>
      <td style={{ padding: '0.5rem' }}>
        <input
          type="text"
          inputMode="numeric"
          placeholder="e.g. 85300"
          value={raw}
          onChange={(e) => {
            setRaw(e.target.value);
            setState({ kind: 'idle' });
          }}
          disabled={state.kind === 'saving' || state.kind === 'saved'}
          style={{
            width: '100%',
            padding: '0.3rem',
            border: '1px solid #ccc',
            borderRadius: 3,
            fontFamily: 'ui-monospace, monospace',
          }}
        />
        {raw.trim().length > 0 && !validInput ? (
          <div style={{ color: '#c00', fontSize: 11, marginTop: 2 }}>
            Must be a positive integer ≤ 1,000,000,000.
          </div>
        ) : null}
      </td>
      <td
        style={{
          padding: '0.5rem',
          fontFamily: 'ui-monospace, monospace',
          fontSize: 12,
        }}
      >
        {preview ? (
          <>
            <div>IDR {preview.idr_final.toLocaleString()} (+10%)</div>
            <div>
              {formatGbp(preview.gbp_converted_minor)} base →{' '}
              <strong>{formatGbp(preview.final_gbp_minor)}</strong> final
            </div>
          </>
        ) : (
          <span style={{ color: '#aaa' }}>—</span>
        )}
      </td>
      <td style={{ padding: '0.5rem' }}>
        {state.kind === 'saved' ? (
          <span style={{ color: '#080' }}>
            ✓ saved · {formatGbp(state.audit.final_gbp_minor)}
          </span>
        ) : (
          <button
            type="button"
            disabled={!canSave || state.kind === 'saving'}
            onClick={save}
            style={{
              padding: '0.3rem 0.8rem',
              background: canSave ? '#06c' : '#ccc',
              color: 'white',
              border: 0,
              borderRadius: 3,
              cursor: canSave ? 'pointer' : 'not-allowed',
            }}
          >
            {state.kind === 'saving' ? 'Saving…' : 'Save'}
          </button>
        )}
        {state.kind === 'error' ? (
          <div style={{ color: '#c00', fontSize: 11, marginTop: 4 }}>
            {state.msg}
          </div>
        ) : null}
      </td>
    </tr>
  );
}
