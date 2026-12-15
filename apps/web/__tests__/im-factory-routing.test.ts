// __tests__/im-factory-routing.test.ts
//
// Owner authorisation 2026-12-15 — LOCAL DIRECT TRADE / INTERNATIONAL
// MANAGED TRADE · Factory routing data layer.
//
// Covers:
//   - Default projection for a seeded Indonesian factory (country='ID',
//     WhatsApp off until HQ approves).
//   - HQ approval: stamps number + approved_at, enables flag, written
//     under an identified reviewer.
//   - HQ revocation: clears approved_at + flips enabled to false but
//     preserves the number for audit.
//   - Approval attempt WITHOUT an identified reviewer rejects.
//   - Unknown factory id → null projection (routing resolver falls back
//     to HQ).
//
// Tests run against a tmp JSON file so the dev-scaffold store on disk
// is never mutated.

import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

import {
  __setFactoryStorePathsForTests,
  getFactoryRoutingProjection,
  isKnownFactoryId,
  patchFactoryOverride,
  readFactoryOverrides,
  revokeFactoryWhatsAppApproval,
} from '@/lib/im-factory/hq-overrides';

// Seeded Indonesian factory ids — see src/lib/im-factory/mock-catalogue.ts
const SEEDED_FACTORY_ID = 'mock-factory-jepara-furniture';

let tmpOverrides: string;
let tmpAudit: string;

beforeEach(() => {
  const stamp = `${process.pid}-${Date.now()}-${Math.random().toString(36).slice(2)}`;
  tmpOverrides = path.join(os.tmpdir(), `im-factory-overrides-${stamp}.json`);
  tmpAudit = path.join(os.tmpdir(), `im-factory-audit-${stamp}.json`);
  __setFactoryStorePathsForTests({ overrides: tmpOverrides, audit: tmpAudit });
});

afterEach(() => {
  __setFactoryStorePathsForTests({ overrides: null, audit: null });
  for (const p of [tmpOverrides, tmpAudit]) {
    try {
      fs.unlinkSync(p);
    } catch {
      // ignore
    }
  }
});

describe('isKnownFactoryId', () => {
  it('recognises seeded factory ids', () => {
    expect(isKnownFactoryId(SEEDED_FACTORY_ID)).toBe(true);
  });
  it('rejects unknown ids', () => {
    expect(isKnownFactoryId('does-not-exist')).toBe(false);
  });
});

describe('getFactoryRoutingProjection — defaults', () => {
  it('returns Indonesian country + WA off for seeded factory with no override', () => {
    const p = getFactoryRoutingProjection(SEEDED_FACTORY_ID);
    expect(p).not.toBeNull();
    expect(p?.seller_country_iso).toBe('ID');
    expect(p?.whatsapp_number_e164).toBeNull();
    expect(p?.whatsapp_approved_at_iso).toBeNull();
    expect(p?.whatsapp_enabled).toBe(false);
  });

  it('returns null for an unknown factory id', () => {
    expect(getFactoryRoutingProjection('unknown-factory')).toBeNull();
  });
});

describe('patchFactoryOverride — HQ approval flow', () => {
  it('stamps number + approved_at + enabled when HQ reviewer records them', () => {
    const next = patchFactoryOverride(
      SEEDED_FACTORY_ID,
      {
        whatsapp_number_e164: '+628111111111',
        whatsapp_approved_at_iso: '2026-12-15T10:00:00.000Z',
        whatsapp_enabled: true,
        approval_note: 'Approved after phone check',
      },
      'hq-reviewer-sari',
    );
    expect(next.whatsapp_number_e164).toBe('+628111111111');
    expect(next.whatsapp_approved_at_iso).toBe('2026-12-15T10:00:00.000Z');
    expect(next.whatsapp_enabled).toBe(true);
    expect(next.updated_by).toBe('hq-reviewer-sari');
  });

  it('projection reflects the approval', () => {
    patchFactoryOverride(
      SEEDED_FACTORY_ID,
      {
        whatsapp_number_e164: '+628111111111',
        whatsapp_approved_at_iso: '2026-12-15T10:00:00.000Z',
        whatsapp_enabled: true,
      },
      'hq-reviewer-sari',
    );
    const p = getFactoryRoutingProjection(SEEDED_FACTORY_ID);
    expect(p?.whatsapp_number_e164).toBe('+628111111111');
    expect(p?.whatsapp_approved_at_iso).toBe('2026-12-15T10:00:00.000Z');
    expect(p?.whatsapp_enabled).toBe(true);
  });

  it('rejects stamping approved_at without an identified HQ reviewer', () => {
    expect(() =>
      patchFactoryOverride(
        SEEDED_FACTORY_ID,
        { whatsapp_approved_at_iso: '2026-12-15T10:00:00.000Z' },
        '',
      ),
    ).toThrow(/identified HQ reviewer/);
  });

  it('persists to the file (round-trip through readFactoryOverrides)', () => {
    patchFactoryOverride(
      SEEDED_FACTORY_ID,
      { whatsapp_number_e164: '+628111111111' },
      'hq-reviewer-sari',
    );
    const all = readFactoryOverrides();
    expect(all[SEEDED_FACTORY_ID]?.whatsapp_number_e164).toBe('+628111111111');
  });
});

describe('revokeFactoryWhatsAppApproval', () => {
  it('clears approved_at + flips enabled to false but preserves the number', () => {
    patchFactoryOverride(
      SEEDED_FACTORY_ID,
      {
        whatsapp_number_e164: '+628111111111',
        whatsapp_approved_at_iso: '2026-12-15T10:00:00.000Z',
        whatsapp_enabled: true,
      },
      'hq-reviewer-sari',
    );
    const revoked = revokeFactoryWhatsAppApproval(
      SEEDED_FACTORY_ID,
      'hq-reviewer-sari',
      'Number re-assigned',
    );
    expect(revoked.whatsapp_number_e164).toBe('+628111111111');
    expect(revoked.whatsapp_approved_at_iso).toBeNull();
    expect(revoked.whatsapp_enabled).toBe(false);
    expect(revoked.approval_note).toBe('REVOKED: Number re-assigned');
  });

  it('projection after revocation routes to HQ (number present but not approved)', () => {
    patchFactoryOverride(
      SEEDED_FACTORY_ID,
      {
        whatsapp_number_e164: '+628111111111',
        whatsapp_approved_at_iso: '2026-12-15T10:00:00.000Z',
        whatsapp_enabled: true,
      },
      'hq-reviewer-sari',
    );
    revokeFactoryWhatsAppApproval(SEEDED_FACTORY_ID, 'hq-reviewer-sari');
    const p = getFactoryRoutingProjection(SEEDED_FACTORY_ID);
    expect(p?.whatsapp_approved_at_iso).toBeNull();
    expect(p?.whatsapp_enabled).toBe(false);
  });

  it('rejects revocation without an identified HQ reviewer', () => {
    expect(() => revokeFactoryWhatsAppApproval(SEEDED_FACTORY_ID, '')).toThrow(
      /identified HQ reviewer/,
    );
  });
});
