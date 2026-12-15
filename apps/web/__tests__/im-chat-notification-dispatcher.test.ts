// __tests__/im-chat-notification-dispatcher.test.ts
//
// Owner authorisation 2026-12-15 — INTERNATIONAL MANAGED TRADE.
//
// Covers the notification dispatcher interface + its dev
// implementations. The dispatcher does NOT send real email — the
// console implementation logs and returns a `console-pending:` receipt,
// and the null implementation returns a structured failure. These
// tests pin that honest behaviour so a future wiring mistake cannot
// quietly reintroduce a fake "sent" result.

import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import {
  ConsoleNotificationDispatcher,
  NullNotificationDispatcher,
  __setDispatcherForTests,
  getNotificationDispatcher,
  notifyHqOfNewEnquiry,
  type HqEnquiryNotification,
  type NotificationDispatcher,
  type NotificationReceipt,
} from '@/lib/im-chat/notification-dispatcher';
import type {
  ImChatConversationForGuest,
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
const HQ_ROUTING: ImChatRouting = {
  kind: 'INTERNATIONAL_HQ',
  reason: 'buyer_not_indonesian',
};

const SAMPLE_CONVERSATION: ImChatConversationForGuest = {
  id: 'conv_abc',
  guest_contact: CONTACT,
  product: PRODUCT,
  messages: [
    {
      id: 'msg_1',
      author_kind: 'buyer',
      author_name: 'Ada Lovelace',
      body: 'hello HQ',
      created_at_iso: '2026-12-15T10:00:00.000Z',
    },
  ],
  status: 'OPEN',
  created_at_iso: '2026-12-15T10:00:00.000Z',
  updated_at_iso: '2026-12-15T10:00:00.000Z',
  routing: HQ_ROUTING,
};

beforeEach(() => {
  __setDispatcherForTests(null);
});
afterEach(() => {
  __setDispatcherForTests(null);
  vi.restoreAllMocks();
});

describe('ConsoleNotificationDispatcher', () => {
  it('logs the payload and returns a `console-pending:` receipt — never claims real delivery', async () => {
    const d = new ConsoleNotificationDispatcher();
    const logSpy = vi.spyOn(console, 'log').mockImplementation(() => {});
    const payload: HqEnquiryNotification = {
      conversation_id: 'conv_abc',
      guest_contact: CONTACT,
      product: PRODUCT,
      first_message_body: 'hello HQ',
      routing: HQ_ROUTING,
      submitted_at_iso: '2026-12-15T10:00:00.000Z',
    };
    const receipt = await d.dispatchHqEnquiryNotification(payload);
    expect(receipt.ok).toBe(true);
    if (receipt.ok) {
      expect(receipt.provider).toBe('console-dev');
      expect(receipt.reference).toBe('console-pending:conv_abc');
    }
    expect(logSpy).toHaveBeenCalled();
  });
});

describe('NullNotificationDispatcher', () => {
  it('refuses to send and reports `no_dispatcher_configured`', async () => {
    const d = new NullNotificationDispatcher();
    const r = await d.dispatchHqEnquiryNotification({
      conversation_id: 'x',
      guest_contact: CONTACT,
      product: PRODUCT,
      first_message_body: 'x',
      routing: HQ_ROUTING,
      submitted_at_iso: '2026-12-15T10:00:00.000Z',
    });
    expect(r.ok).toBe(false);
    if (!r.ok) expect(r.reason).toBe('no_dispatcher_configured');
  });
});

describe('getNotificationDispatcher resolution', () => {
  it('returns the injected dispatcher when one is set', () => {
    const fake: NotificationDispatcher = {
      provider_name: 'fake',
      async dispatchHqEnquiryNotification(): Promise<NotificationReceipt> {
        return { ok: true, provider: 'fake', reference: 'ref' };
      },
    };
    __setDispatcherForTests(fake);
    expect(getNotificationDispatcher()).toBe(fake);
  });

  it('returns ConsoleNotificationDispatcher in non-production when no override', () => {
    // Vitest default is NODE_ENV === 'test' which is non-production.
    const d = getNotificationDispatcher();
    expect(d.provider_name).toBe('console-dev');
  });
});

describe('notifyHqOfNewEnquiry', () => {
  it('passes the conversation into a dispatcher-shaped payload', async () => {
    const captured: HqEnquiryNotification[] = [];
    const fake: NotificationDispatcher = {
      provider_name: 'capture',
      async dispatchHqEnquiryNotification(p) {
        captured.push(p);
        return { ok: true, provider: 'capture', reference: p.conversation_id };
      },
    };
    __setDispatcherForTests(fake);
    const r = await notifyHqOfNewEnquiry(SAMPLE_CONVERSATION);
    expect(r.ok).toBe(true);
    expect(captured).toHaveLength(1);
    expect(captured[0]!.conversation_id).toBe('conv_abc');
    expect(captured[0]!.first_message_body).toBe('hello HQ');
    expect(captured[0]!.routing).toEqual(HQ_ROUTING);
    expect(captured[0]!.submitted_at_iso).toBe('2026-12-15T10:00:00.000Z');
  });

  it('swallows dispatcher exceptions and returns a structured failure', async () => {
    const throwing: NotificationDispatcher = {
      provider_name: 'boom',
      async dispatchHqEnquiryNotification() {
        throw new Error('smtp down');
      },
    };
    __setDispatcherForTests(throwing);
    vi.spyOn(console, 'error').mockImplementation(() => {});
    const r = await notifyHqOfNewEnquiry(SAMPLE_CONVERSATION);
    expect(r.ok).toBe(false);
    if (!r.ok) expect(r.reason).toBe('smtp down');
  });

  it('never throws even when the dispatcher rejects — fire-and-forget safe', async () => {
    const rejecting: NotificationDispatcher = {
      provider_name: 'rej',
      async dispatchHqEnquiryNotification() {
        return { ok: false, reason: 'provider_unreachable' };
      },
    };
    __setDispatcherForTests(rejecting);
    await expect(notifyHqOfNewEnquiry(SAMPLE_CONVERSATION)).resolves.toEqual({
      ok: false,
      reason: 'provider_unreachable',
    });
  });
});
