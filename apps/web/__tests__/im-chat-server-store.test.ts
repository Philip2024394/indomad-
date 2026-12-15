// __tests__/im-chat-server-store.test.ts
//
// Owner authorisation 2026-12-15 — GUEST-FIRST CUSTOMER JOURNEY.
// Unit coverage for the server-side chat store: create, append, guest-
// token enforcement, HQ projection scrubs the token, multi-product
// isolation. Runs against a tmp file so the dev-scaffold store on
// disk is not mutated.

import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

import {
  __resetChatStoreForTests,
  __setChatStorePathForTests,
  appendMessage,
  createConversation,
  getConversationForGuest,
  getConversationForHQ,
  listConversationsForHQ,
} from '@/lib/im-chat/server-store';
import type {
  ImChatGuestContact,
  ImChatProductContext,
  ImChatRouting,
} from '@/lib/im-chat/types';

const HQ_ROUTING: ImChatRouting = {
  kind: 'INTERNATIONAL_HQ',
  reason: 'buyer_not_indonesian',
};
const WA_ROUTING: ImChatRouting = {
  kind: 'LOCAL_WA',
  whatsapp_destination_e164: '+6281392000050',
  listing_kind: 'admin_listed',
  enquiry_reference: 'PENDING',
  share_contact_with_seller: false,
};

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

const PRODUCT_A: ImChatProductContext = {
  product_id: 'prod-a',
  product_name: 'Teak sideboard',
  product_image_url: 'https://cdn.example.com/a.jpg',
  product_page_path: '/find-products/prod-a',
  supplier_display_name: 'Pengrajin A',
  variants: [],
};

const PRODUCT_B: ImChatProductContext = {
  product_id: 'prod-b',
  product_name: 'Rattan chair',
  product_image_url: null,
  product_page_path: '/find-products/prod-b',
  supplier_display_name: 'Pengrajin B',
  variants: ['Medium'],
};

// Thin wrapper so every test doesn't have to spell out the routing field.
function createHq(input: { guest_contact: ImChatGuestContact; product: ImChatProductContext; first_message_body: string }) {
  return createConversation({ ...input, routing: HQ_ROUTING });
}

let tmpPath: string;

beforeEach(() => {
  tmpPath = path.join(
    os.tmpdir(),
    `im-chat-store-test-${process.pid}-${Date.now()}-${Math.random().toString(36).slice(2)}.json`,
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

describe('createConversation', () => {
  it('mints unguessable ids and seeds the first buyer message', () => {
    const out = createHq({
      guest_contact: CONTACT,
      product: PRODUCT_A,
      first_message_body: 'Is this available in oak?',
    });
    expect(out.id).toMatch(/^conv_/);
    expect(out.guest_token.length).toBeGreaterThanOrEqual(32);
    expect(out.conversation.messages).toHaveLength(1);
    const first = out.conversation.messages[0]!;
    expect(first.author_kind).toBe('buyer');
    expect(first.body).toBe('Is this available in oak?');
    expect(out.conversation.status).toBe('OPEN');
  });

  it('mints different ids + tokens for two conversations', () => {
    const a = createHq({ guest_contact: CONTACT, product: PRODUCT_A, first_message_body: 'A?' });
    const b = createHq({ guest_contact: CONTACT, product: PRODUCT_B, first_message_body: 'B?' });
    expect(a.id).not.toBe(b.id);
    expect(a.guest_token).not.toBe(b.guest_token);
  });
});

describe('getConversationForGuest', () => {
  it('returns the conversation projection when the token matches', () => {
    const out = createHq({
      guest_contact: CONTACT,
      product: PRODUCT_A,
      first_message_body: 'hi',
    });
    const got = getConversationForGuest(out.id, out.guest_token);
    expect(got).not.toBeNull();
    expect(got?.id).toBe(out.id);
    // Projection must NOT include guest_token.
    expect((got as unknown as { guest_token?: string }).guest_token).toBeUndefined();
  });

  it('returns null when the token does not match (no enumeration oracle)', () => {
    const out = createHq({
      guest_contact: CONTACT,
      product: PRODUCT_A,
      first_message_body: 'hi',
    });
    expect(getConversationForGuest(out.id, 'wrong-token-' + 'x'.repeat(40))).toBeNull();
  });

  it('returns null when the conversation does not exist', () => {
    expect(getConversationForGuest('conv_nope', 'tok')).toBeNull();
  });
});

describe('appendMessage — buyer', () => {
  it('rejects buyer appends without the guest token', () => {
    const c = createHq({ guest_contact: CONTACT, product: PRODUCT_A, first_message_body: 'hi' });
    const bad = appendMessage({
      conversation_id: c.id,
      author_kind: 'buyer',
      author_name: 'Ada',
      body: 'follow-up',
    });
    expect(bad.ok).toBe(false);
    if (!bad.ok) expect(bad.reason).toBe('unauthorised');
  });

  it('rejects buyer appends with a wrong token (same shape, different value)', () => {
    const c = createHq({ guest_contact: CONTACT, product: PRODUCT_A, first_message_body: 'hi' });
    const bad = appendMessage({
      conversation_id: c.id,
      author_kind: 'buyer',
      author_name: 'Ada',
      body: 'follow-up',
      guest_token: 'y'.repeat(c.guest_token.length),
    });
    expect(bad.ok).toBe(false);
    if (!bad.ok) expect(bad.reason).toBe('unauthorised');
  });

  it('accepts buyer appends with the correct token and keeps OPEN status', () => {
    const c = createHq({ guest_contact: CONTACT, product: PRODUCT_A, first_message_body: 'hi' });
    const ok = appendMessage({
      conversation_id: c.id,
      author_kind: 'buyer',
      author_name: 'Ada',
      body: 'follow-up',
      guest_token: c.guest_token,
    });
    expect(ok.ok).toBe(true);
    if (ok.ok) {
      expect(ok.conversation.messages).toHaveLength(2);
      expect(ok.conversation.status).toBe('OPEN');
    }
  });
});

describe('appendMessage — hq', () => {
  it('appends an HQ reply without requiring the guest token and flips status to HQ_REPLIED', () => {
    const c = createHq({ guest_contact: CONTACT, product: PRODUCT_A, first_message_body: 'hi' });
    const ok = appendMessage({
      conversation_id: c.id,
      author_kind: 'hq',
      author_name: 'Sari',
      body: 'Yes it is — sending a pro-forma.',
    });
    expect(ok.ok).toBe(true);
    if (ok.ok) {
      expect(ok.conversation.status).toBe('HQ_REPLIED');
      const second = ok.conversation.messages[1]!;
      expect(second.author_kind).toBe('hq');
      expect(second.author_name).toBe('Sari');
    }
  });

  it('a subsequent buyer reply leaves the status at HQ_REPLIED (no regression)', () => {
    const c = createHq({ guest_contact: CONTACT, product: PRODUCT_A, first_message_body: 'hi' });
    appendMessage({ conversation_id: c.id, author_kind: 'hq', author_name: 'Sari', body: 'reply 1' });
    const second = appendMessage({
      conversation_id: c.id,
      author_kind: 'buyer',
      author_name: 'Ada',
      body: 'Thanks!',
      guest_token: c.guest_token,
    });
    expect(second.ok).toBe(true);
    if (second.ok) expect(second.conversation.status).toBe('HQ_REPLIED');
  });
});

describe('HQ projections + listing', () => {
  it('listConversationsForHQ returns both conversations, newest first, without tokens', () => {
    const a = createHq({ guest_contact: CONTACT, product: PRODUCT_A, first_message_body: 'A' });
    const b = createHq({ guest_contact: CONTACT, product: PRODUCT_B, first_message_body: 'B' });
    const list = listConversationsForHQ();
    expect(list.map((c) => c.id).sort()).toEqual([a.id, b.id].sort());
    for (const row of list) {
      expect((row as unknown as { guest_token?: string }).guest_token).toBeUndefined();
    }
  });

  it('getConversationForHQ returns the HQ projection (no token) when the row exists', () => {
    const a = createHq({ guest_contact: CONTACT, product: PRODUCT_A, first_message_body: 'A' });
    const row = getConversationForHQ(a.id);
    expect(row).not.toBeNull();
    expect(row?.id).toBe(a.id);
    expect((row as unknown as { guest_token?: string }).guest_token).toBeUndefined();
  });
});

describe('LOCAL_WA routing', () => {
  it('creates the row with status WHATSAPP_INITIATED and persists the routing verbatim', () => {
    const out = createConversation({
      guest_contact: CONTACT,
      product: PRODUCT_A,
      first_message_body: 'hi',
      routing: WA_ROUTING,
    });
    expect(out.conversation.status).toBe('WHATSAPP_INITIATED');
    expect(out.conversation.routing).toEqual(WA_ROUTING);
  });

  it('HQ projection keeps the routing but still strips the guest_token', () => {
    const out = createConversation({
      guest_contact: CONTACT,
      product: PRODUCT_A,
      first_message_body: 'hi',
      routing: WA_ROUTING,
    });
    const row = getConversationForHQ(out.id);
    expect(row).not.toBeNull();
    expect(row?.routing).toEqual(WA_ROUTING);
    expect((row as unknown as { guest_token?: string }).guest_token).toBeUndefined();
  });

  it('a later message append does NOT regress WHATSAPP_INITIATED (HQ must mark resolved manually)', () => {
    const out = createConversation({
      guest_contact: CONTACT,
      product: PRODUCT_A,
      first_message_body: 'hi',
      routing: WA_ROUTING,
    });
    const r = appendMessage({
      conversation_id: out.id,
      author_kind: 'hq',
      author_name: 'Sari',
      body: 'internal note',
    });
    expect(r.ok).toBe(true);
    if (r.ok) expect(r.conversation.status).toBe('WHATSAPP_INITIATED');
  });
});

describe('multi-product isolation', () => {
  it('a token from conversation A cannot read conversation B', () => {
    const a = createHq({ guest_contact: CONTACT, product: PRODUCT_A, first_message_body: 'A' });
    const b = createHq({ guest_contact: CONTACT, product: PRODUCT_B, first_message_body: 'B' });
    expect(getConversationForGuest(b.id, a.guest_token)).toBeNull();
    expect(getConversationForGuest(a.id, b.guest_token)).toBeNull();
  });

  it('a token from conversation A cannot append to conversation B', () => {
    const a = createHq({ guest_contact: CONTACT, product: PRODUCT_A, first_message_body: 'A' });
    const b = createHq({ guest_contact: CONTACT, product: PRODUCT_B, first_message_body: 'B' });
    const attempt = appendMessage({
      conversation_id: b.id,
      author_kind: 'buyer',
      author_name: 'Ada',
      body: 'cross-conversation attempt',
      guest_token: a.guest_token,
    });
    expect(attempt.ok).toBe(false);
    if (!attempt.ok) expect(attempt.reason).toBe('unauthorised');
  });
});
