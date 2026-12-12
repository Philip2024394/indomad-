/**
 * Local-only account store — localStorage demo scaffold.
 *
 * ⚠️ NOT a real auth store. State is held in the visitor's browser only,
 * under a single key. Two tabs in the same browser share it; nothing is
 * persisted on any server. Clearing site data wipes it.
 *
 * All production replacements (Supabase auth user + row-level security
 * + encrypted KTP bucket) swap the implementation of these functions
 * without changing their signatures.
 */

'use client';

import type {
  ImAccount,
  ImAccountRole,
  ImBuyerProfile,
  ImSellerProfile,
} from './types';

const STORAGE_KEY = 'im_account_demo_v1';

function newId(): string {
  // Non-cryptographic — demo scaffold only.
  return `acct_${Date.now().toString(36)}${Math.random().toString(36).slice(2, 8)}`;
}

function nowIso(): string {
  return new Date().toISOString();
}

function safeParse(raw: string | null): ImAccount | null {
  if (!raw) return null;
  try {
    const parsed = JSON.parse(raw) as ImAccount;
    if (!parsed || typeof parsed.id !== 'string') return null;
    return parsed;
  } catch {
    return null;
  }
}

export function readAccount(): ImAccount | null {
  if (typeof window === 'undefined') return null;
  try {
    return safeParse(window.localStorage.getItem(STORAGE_KEY));
  } catch {
    return null;
  }
}

export function writeAccount(a: ImAccount | null): void {
  if (typeof window === 'undefined') return;
  try {
    if (a === null) window.localStorage.removeItem(STORAGE_KEY);
    else window.localStorage.setItem(STORAGE_KEY, JSON.stringify(a));
  } catch {
    /* quota / disabled — demo store, non-fatal */
  }
}

export function createBuyerAccount(buyer: Omit<ImBuyerProfile, 'created_at_iso'>): ImAccount {
  const existing = readAccount();
  const account: ImAccount = existing ?? {
    id: newId(),
    roles: [],
    active_role: 'buyer',
    buyer: null,
    seller: null,
  };
  const next: ImAccount = {
    ...account,
    roles: Array.from(new Set([...account.roles, 'buyer' as ImAccountRole])),
    active_role: 'buyer',
    buyer: { ...buyer, created_at_iso: nowIso() },
  };
  writeAccount(next);
  return next;
}

export function createSellerAccount(seller: Omit<ImSellerProfile, 'created_at_iso'>): ImAccount {
  const existing = readAccount();
  const account: ImAccount = existing ?? {
    id: newId(),
    roles: [],
    active_role: 'seller',
    buyer: null,
    seller: null,
  };
  const next: ImAccount = {
    ...account,
    roles: Array.from(new Set([...account.roles, 'seller' as ImAccountRole])),
    active_role: 'seller',
    seller: { ...seller, created_at_iso: nowIso() },
  };
  writeAccount(next);
  return next;
}

export function switchRole(role: ImAccountRole): ImAccount | null {
  const a = readAccount();
  if (!a) return null;
  if (!a.roles.includes(role)) return a;
  const next: ImAccount = { ...a, active_role: role };
  writeAccount(next);
  return next;
}

export function clearAccount(): void {
  writeAccount(null);
}

/** Dev helper for simulating admin-side KTP decisions in the demo UI. */
export function setKtpStatus(status: ImSellerProfile['ktp_status']): ImAccount | null {
  const a = readAccount();
  if (!a || !a.seller) return a;
  const next: ImAccount = {
    ...a,
    seller: {
      ...a.seller,
      ktp_status: status,
      ktp_submitted_at_iso:
        status === 'submitted_awaiting_review' ? nowIso() : a.seller.ktp_submitted_at_iso,
    },
  };
  writeAccount(next);
  return next;
}
