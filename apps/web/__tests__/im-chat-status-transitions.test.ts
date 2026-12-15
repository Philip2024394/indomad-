// __tests__/im-chat-status-transitions.test.ts
//
// Owner authorisation 2026-12-15 — LOCAL DIRECT TRADE / INTERNATIONAL
// MANAGED TRADE. HQ manual status transitions for conversations.
//
// Covers:
//   - WHATSAPP_INITIATED → RESOLVED (the primary motivating transition).
//   - WHATSAPP_INITIATED → OPEN rejected (off-platform conversations
//     cannot regress to "awaiting HQ reply").
//   - OPEN → CLOSED, CLOSED → OPEN (re-open), CLOSED → RESOLVED.
//   - RESOLVED is terminal.
//   - The frozen routing field on the conversation row is NEVER touched
//     by a status change — it is the audit-safe copy by design.
//   - status_history is appended with from/to/changed_at_iso/changed_by
//     (+ optional note).
//   - setConversationStatus requires an identified changed_by.
//   - not_found when the id is unknown.

import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

import {
  __resetChatStoreForTests,
  __setChatStorePathForTests,
  createConversation,
  setConversationStatus,
} from '@/lib/im-chat/server-store';
import type {
  ImChatGuestContact,
  ImChatProductContext,
  ImChatRouting,
} from '@/lib/im-chat/types';

const CONTACT: ImChatGuestContact = {
  name: 'Ada Lovelace',
  email: 'ada@example.com',
  phone_country_iso: 'GB',
  phone_country_prefix: '+44',
  phone_national: '7700900000',
  phone_e164: '+447700900000',
  consent_privacy: true,
  consent_at_iso: '2026-12-15T10:00:00.000Z',
};
const PRODUCT: ImChatProductContext = {
  product_id: 'prod-a',
  product_name: 'Teak sideboard',
  product_image_url: null,
  product_page_path: '/find-products/prod-a',
  supplier_display_name: 'Pengrajin A',
  variants: [],
};
const WA_ROUTING: ImChatRouting = {
  kind: 'LOCAL_WA',
  whatsapp_destination_e164: '+6281392000050',
  listing_kind: 'admin_listed',
  enquiry_reference: 'PENDING',
  share_contact_with_seller: false,
};
const HQ_ROUTING: ImChatRouting = { kind: 'INTERNATIONAL_HQ', reason: 'buyer_not_indonesian' };

let tmpPath: string;
beforeEach(() => {
  tmpPath = path.join(
    os.tmpdir(),
    `im-chat-status-${process.pid}-${Date.now()}-${Math.random().toString(36).slice(2)}.json`,
  );
  __setChatStorePathForTests(tmpPath);
  __resetChatStoreForTests();
});
afterEach(() => {
  __setChatStorePathForTests(null);
  try {
    fs.unlinkSync(tmpPath);
  } catch {
    // ignore
  }
});

describe('WHATSAPP_INITIATED resolution', () => {
  it('transitions WHATSAPP_INITIATED → RESOLVED with an HQ reviewer', () => {
    const out = createConversation({
      guest_contact: CONTACT,
      product: PRODUCT,
      first_message_body: 'hi',
      routing: WA_ROUTING,
    });
    const r = setConversationStatus({
      conversation_id: out.id,
      target_status: 'RESOLVED',
      changed_by: 'hq-reviewer-sari',
      note: 'Buyer confirmed delivery by email',
    });
    expect(r.ok).toBe(true);
    if (r.ok) {
      expect(r.conversation.status).toBe('RESOLVED');
      expect(r.conversation.status_history).toHaveLength(1);
      const first = r.conversation.status_history![0]!;
      expect(first.from).toBe('WHATSAPP_INITIATED');
      expect(first.to).toBe('RESOLVED');
      expect(first.changed_by).toBe('hq-reviewer-sari');
      expect(first.note).toBe('Buyer confirmed delivery by email');
    }
  });

  it('frozen routing is NOT mutated by a status change', () => {
    const out = createConversation({
      guest_contact: CONTACT,
      product: PRODUCT,
      first_message_body: 'hi',
      routing: WA_ROUTING,
    });
    const r = setConversationStatus({
      conversation_id: out.id,
      target_status: 'RESOLVED',
      changed_by: 'hq-reviewer-sari',
    });
    expect(r.ok).toBe(true);
    if (r.ok) expect(r.conversation.routing).toEqual(WA_ROUTING);
  });

  it('refuses WHATSAPP_INITIATED → OPEN (off-platform conversations cannot regress)', () => {
    const out = createConversation({
      guest_contact: CONTACT,
      product: PRODUCT,
      first_message_body: 'hi',
      routing: WA_ROUTING,
    });
    const r = setConversationStatus({
      conversation_id: out.id,
      target_status: 'OPEN',
      changed_by: 'hq-reviewer-sari',
    });
    expect(r.ok).toBe(false);
    if (!r.ok) expect(r.reason).toBe('invalid_transition');
  });

  it('allows WHATSAPP_INITIATED → CLOSED', () => {
    const out = createConversation({
      guest_contact: CONTACT,
      product: PRODUCT,
      first_message_body: 'hi',
      routing: WA_ROUTING,
    });
    const r = setConversationStatus({
      conversation_id: out.id,
      target_status: 'CLOSED',
      changed_by: 'hq-reviewer-sari',
    });
    expect(r.ok).toBe(true);
  });
});

describe('OPEN / CLOSED / RESOLVED algebra', () => {
  it('OPEN → CLOSED and CLOSED → OPEN (re-open) are both allowed', () => {
    const out = createConversation({
      guest_contact: CONTACT,
      product: PRODUCT,
      first_message_body: 'hi',
      routing: HQ_ROUTING,
    });
    const close = setConversationStatus({
      conversation_id: out.id,
      target_status: 'CLOSED',
      changed_by: 'hq-reviewer-sari',
    });
    expect(close.ok).toBe(true);
    const reopen = setConversationStatus({
      conversation_id: out.id,
      target_status: 'OPEN',
      changed_by: 'hq-reviewer-sari',
    });
    expect(reopen.ok).toBe(true);
    if (reopen.ok) expect(reopen.conversation.status_history).toHaveLength(2);
  });

  it('RESOLVED is terminal — further transitions refused', () => {
    const out = createConversation({
      guest_contact: CONTACT,
      product: PRODUCT,
      first_message_body: 'hi',
      routing: HQ_ROUTING,
    });
    setConversationStatus({
      conversation_id: out.id,
      target_status: 'RESOLVED',
      changed_by: 'hq-reviewer-sari',
    });
    const after = setConversationStatus({
      conversation_id: out.id,
      target_status: 'OPEN',
      changed_by: 'hq-reviewer-sari',
    });
    expect(after.ok).toBe(false);
    if (!after.ok) expect(after.reason).toBe('invalid_transition');
  });

  it('transitioning to the same status is refused (no silent no-op)', () => {
    const out = createConversation({
      guest_contact: CONTACT,
      product: PRODUCT,
      first_message_body: 'hi',
      routing: HQ_ROUTING,
    });
    const r = setConversationStatus({
      conversation_id: out.id,
      target_status: 'OPEN',
      changed_by: 'hq-reviewer-sari',
    });
    expect(r.ok).toBe(false);
    if (!r.ok) expect(r.reason).toBe('invalid_transition');
  });
});

describe('guard rails', () => {
  it('requires an identified changed_by', () => {
    const out = createConversation({
      guest_contact: CONTACT,
      product: PRODUCT,
      first_message_body: 'hi',
      routing: HQ_ROUTING,
    });
    expect(() =>
      setConversationStatus({
        conversation_id: out.id,
        target_status: 'CLOSED',
        changed_by: '',
      }),
    ).toThrow(/identified changed_by/);
  });

  it('returns not_found for an unknown id', () => {
    const r = setConversationStatus({
      conversation_id: 'conv_nope',
      target_status: 'CLOSED',
      changed_by: 'hq-reviewer-sari',
    });
    expect(r.ok).toBe(false);
    if (!r.ok) expect(r.reason).toBe('not_found');
  });
});
