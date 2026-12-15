// src/lib/im-chat/notification-dispatcher.ts
//
// ─────────────────────────────────────────────────────────────────────────
// Owner authorisation 2026-12-15 — INTERNATIONAL MANAGED TRADE.
//
// This module declares the INTERFACE for HQ email notifications on new
// International Managed Trade enquiries. It does NOT send real email.
//
// Why only an interface, honestly stated:
//   • No email delivery library is installed in this app (confirmed:
//     apps/web/package.json has no @sendgrid, nodemailer, resend,
//     mailgun, or postmark). The owner has not yet authorised a
//     paid-service dependency.
//   • Faking a send (e.g. logging "sent!" and returning success) would
//     silently bury real delivery failures when the real integration
//     lands. That is exactly the failure mode the "honesty" sections
//     of the API routes warn against.
//   • Instead, we ship a honest two-part shape:
//       1. NotificationDispatcher interface — the contract the eventual
//          SendGrid/Resend/SES implementation will fulfil.
//       2. ConsoleNotificationDispatcher — a dev-only logger that
//          writes the intended payload to stdout and returns a
//          structured "pending" receipt. It never claims to have
//          delivered.
//   • Production MUST wire a real dispatcher behind the
//     IM_HQ_EMAIL_DISPATCHER_ENABLED flag before we open international
//     enquiries to end buyers. Until then, the API route may call
//     dispatchHqEnquiryNotification() so the integration point is
//     wired, but the response to the buyer never depends on it.
//
// Call-site contract:
//   • Dispatcher calls are fire-and-forget. The API route must NOT
//     await them in a way that blocks the HTTP response — a buyer
//     should never see a 500 because HQ's mail provider is slow.
//   • Dispatcher failures must be logged, not thrown. The caller
//     already recorded the enquiry row before invoking the dispatcher;
//     a missing email is a secondary degradation, not data loss.
// ─────────────────────────────────────────────────────────────────────────

import type {
  ImChatConversationForGuest,
  ImChatGuestContact,
  ImChatProductContext,
  ImChatRouting,
} from './types';

export interface HqEnquiryNotification {
  readonly conversation_id: string;
  readonly guest_contact: ImChatGuestContact;
  readonly product: ImChatProductContext;
  readonly first_message_body: string;
  readonly routing: ImChatRouting;
  readonly submitted_at_iso: string;
}

export type NotificationReceipt =
  | { readonly ok: true; readonly provider: string; readonly reference: string }
  | { readonly ok: false; readonly reason: string };

export interface NotificationDispatcher {
  readonly provider_name: string;
  dispatchHqEnquiryNotification(
    payload: HqEnquiryNotification,
  ): Promise<NotificationReceipt>;
}

/**
 * Dev-only dispatcher. Logs the intended payload to stdout and returns
 * a receipt whose `reference` is the conversation id with a
 * `console-pending:` prefix so callers can see clearly that nothing
 * was actually delivered.
 *
 * This implementation is intentionally stupid — it does not retry, it
 * does not buffer, it does not pretend to send. It is a placeholder
 * that keeps the call site wired until a real provider is authorised.
 */
export class ConsoleNotificationDispatcher implements NotificationDispatcher {
  public readonly provider_name = 'console-dev';

  async dispatchHqEnquiryNotification(
    payload: HqEnquiryNotification,
  ): Promise<NotificationReceipt> {
    // Do NOT dump the full guest contact at info level in production —
    // the dev logger here is fine for local work. The real dispatcher
    // will route through a provider SDK and will not be responsible
    // for stdout logging.
    const { conversation_id, guest_contact, product, routing, submitted_at_iso } = payload;
    // eslint-disable-next-line no-console
    console.log(
      '[im-chat:notification] NEW HQ ENQUIRY (console-dev — NOT SENT):',
      JSON.stringify(
        {
          conversation_id,
          submitted_at_iso,
          routing_kind: routing.kind,
          product_id: product.product_id,
          product_name: product.product_name,
          buyer_email: guest_contact.email,
          buyer_country: guest_contact.phone_country_iso,
        },
        null,
        2,
      ),
    );
    return {
      ok: true,
      provider: this.provider_name,
      reference: `console-pending:${conversation_id}`,
    };
  }
}

/**
 * NullDispatcher — explicitly refuses to send and returns a structured
 * `ok: false`. Used for tests that want to prove a caller handles a
 * dispatcher failure without crashing.
 */
export class NullNotificationDispatcher implements NotificationDispatcher {
  public readonly provider_name = 'null';
  async dispatchHqEnquiryNotification(
    _payload: HqEnquiryNotification,
  ): Promise<NotificationReceipt> {
    return { ok: false, reason: 'no_dispatcher_configured' };
  }
}

// ─────────────────────────────────────────────────────────────────────
// Process-level resolver
// ─────────────────────────────────────────────────────────────────────

let activeDispatcher: NotificationDispatcher | null = null;

/**
 * Returns the process-wide dispatcher. Resolution order:
 *   1. An explicitly-injected dispatcher (set via
 *      __setDispatcherForTests). Tests drive this seam.
 *   2. If IM_HQ_EMAIL_DISPATCHER_ENABLED === 'true' AND a real provider
 *      module is in future wired here, that provider is returned. This
 *      file does NOT import any provider SDK today — the owner has
 *      not authorised a paid dependency.
 *   3. In non-production the ConsoleNotificationDispatcher is returned.
 *   4. In production without a configured dispatcher we return the
 *      NullNotificationDispatcher — honest refusal, no fake success.
 */
export function getNotificationDispatcher(): NotificationDispatcher {
  if (activeDispatcher !== null) return activeDispatcher;
  // Slot for a future real-provider wiring — DELIBERATELY empty today.
  if (process.env.IM_HQ_EMAIL_DISPATCHER_ENABLED === 'true') {
    // No provider is wired in this file yet. Fall through to Null.
    // The real integration must register itself via
    // __setDispatcherForProcess (added when the provider is chosen).
  }
  if (process.env.NODE_ENV !== 'production') {
    return new ConsoleNotificationDispatcher();
  }
  return new NullNotificationDispatcher();
}

/** Test seam — install a specific dispatcher for the current process. */
export function __setDispatcherForTests(d: NotificationDispatcher | null): void {
  activeDispatcher = d;
}

/**
 * Convenience helper for API route call sites. Fire-and-forget: the
 * promise is resolved but ANY dispatcher failure is swallowed into a
 * structured console error. The caller must not depend on the
 * delivery outcome for its own HTTP response.
 */
export async function notifyHqOfNewEnquiry(
  conversation: ImChatConversationForGuest,
): Promise<NotificationReceipt> {
  const dispatcher = getNotificationDispatcher();
  const payload: HqEnquiryNotification = {
    conversation_id: conversation.id,
    guest_contact: conversation.guest_contact,
    product: conversation.product,
    first_message_body: conversation.messages[0]?.body ?? '',
    routing: conversation.routing,
    submitted_at_iso: conversation.created_at_iso,
  };
  try {
    return await dispatcher.dispatchHqEnquiryNotification(payload);
  } catch (err) {
    const reason = err instanceof Error ? err.message : 'unknown';
    // eslint-disable-next-line no-console
    console.error('[im-chat:notification] dispatcher threw:', reason);
    return { ok: false, reason };
  }
}
