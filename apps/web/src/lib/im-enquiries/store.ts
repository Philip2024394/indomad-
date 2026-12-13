/**
 * Local-only enquiry store — localStorage demo scaffold.
 *
 * Writes `im_enquiries_v1`. Readable by both buyer (filter by
 * buyer_account_id) and seller (filter by seller_account_id).
 */

'use client';

import type {
  ImEnquiry,
  ImEnquiryMessage,
  CreateEnquiryInput,
  ImEnquiryStatus,
} from './types';

const STORAGE_KEY = 'im_enquiries_v1';
const EVENT = 'im:enquiries-changed';

function nowIso(): string {
  return new Date().toISOString();
}

function newId(prefix: string): string {
  return `${prefix}-${Date.now().toString(36)}${Math.random().toString(36).slice(2, 7)}`;
}

function readAll(): ImEnquiry[] {
  if (typeof window === 'undefined') return [];
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw) as unknown;
    if (!Array.isArray(parsed)) return [];
    return (parsed as ImEnquiry[]).filter(
      (e) => e && typeof e.id === 'string',
    );
  } catch {
    return [];
  }
}

function writeAll(list: ImEnquiry[]): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(list));
    window.dispatchEvent(new CustomEvent(EVENT));
  } catch {
    /* quota / disabled — demo only */
  }
}

export function createEnquiry(input: CreateEnquiryInput): ImEnquiry {
  const firstMessageBody =
    [
      'Hi — I would like to enquire about the attached items.',
      input.notes ? `\n\nBuyer note:\n${input.notes}` : '',
    ].join('');
  const firstMessage: ImEnquiryMessage = {
    id: newId('msg'),
    author_kind: 'buyer',
    author_account_id: input.buyer_account_id,
    author_name: input.buyer_name,
    body: firstMessageBody,
    created_at_iso: nowIso(),
  };
  const enquiry: ImEnquiry = {
    id: newId('enq'),
    buyer_account_id: input.buyer_account_id,
    buyer_name: input.buyer_name,
    buyer_email: input.buyer_email,
    buyer_phone_e164: input.buyer_phone_e164,
    seller_account_id: input.seller_account_id,
    seller_display_name: input.seller_display_name,
    items: input.items,
    notes: input.notes,
    delivery_address: input.delivery_address,
    messages: [firstMessage],
    status: 'SUBMITTED',
    created_at_iso: nowIso(),
    updated_at_iso: nowIso(),
  };
  writeAll([enquiry, ...readAll()]);
  return enquiry;
}

export function listForBuyer(buyerAccountId: string): ImEnquiry[] {
  return readAll()
    .filter((e) => e.buyer_account_id === buyerAccountId)
    .sort((a, b) => b.updated_at_iso.localeCompare(a.updated_at_iso));
}

export function listForSeller(sellerAccountId: string): ImEnquiry[] {
  return readAll()
    .filter((e) => e.seller_account_id === sellerAccountId)
    .sort((a, b) => b.updated_at_iso.localeCompare(a.updated_at_iso));
}

/** Enquiries visible to the "demo HQ" — every enquiry for mock
 *  catalogue items (seller_account_id === null) plus any orphaned
 *  entry. Also used as a safety net so the owner can see enquiries
 *  routed at admin-seeded mocks (real system: HQ inbox). */
export function listForDemoHq(): ImEnquiry[] {
  return readAll()
    .filter((e) => e.seller_account_id === null)
    .sort((a, b) => b.updated_at_iso.localeCompare(a.updated_at_iso));
}

export function getEnquiry(id: string): ImEnquiry | null {
  return readAll().find((e) => e.id === id) ?? null;
}

export function appendMessage(
  id: string,
  args: { authorKind: 'buyer' | 'seller'; authorAccountId: string | null; authorName: string; body: string },
): ImEnquiry | null {
  const all = readAll();
  const idx = all.findIndex((e) => e.id === id);
  if (idx < 0) return null;
  const prev = all[idx]!;
  const message: ImEnquiryMessage = {
    id: newId('msg'),
    author_kind: args.authorKind,
    author_account_id: args.authorAccountId,
    author_name: args.authorName,
    body: args.body,
    created_at_iso: nowIso(),
  };
  const nextStatus: ImEnquiryStatus =
    args.authorKind === 'seller' && prev.status === 'SUBMITTED'
      ? 'IN_REPLY'
      : prev.status;
  const next: ImEnquiry = {
    ...prev,
    messages: [...prev.messages, message],
    status: nextStatus,
    updated_at_iso: nowIso(),
  };
  const updated = [...all];
  updated[idx] = next;
  writeAll(updated);
  return next;
}

export function setStatus(id: string, status: ImEnquiryStatus): ImEnquiry | null {
  const all = readAll();
  const idx = all.findIndex((e) => e.id === id);
  if (idx < 0) return null;
  const prev = all[idx]!;
  const next: ImEnquiry = { ...prev, status, updated_at_iso: nowIso() };
  const updated = [...all];
  updated[idx] = next;
  writeAll(updated);
  return next;
}

export function subscribe(listener: () => void): () => void {
  if (typeof window === 'undefined') return () => {};
  const onChange = () => listener();
  const onStorage = (e: StorageEvent) => {
    if (e.key === STORAGE_KEY) listener();
  };
  window.addEventListener(EVENT, onChange);
  window.addEventListener('storage', onStorage);
  return () => {
    window.removeEventListener(EVENT, onChange);
    window.removeEventListener('storage', onStorage);
  };
}
