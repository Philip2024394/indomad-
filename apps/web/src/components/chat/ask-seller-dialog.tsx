// src/components/chat/ask-seller-dialog.tsx
//
// ─────────────────────────────────────────────────────────────────────────
// Owner authorisation 2026-12-15 — GUEST-FIRST CUSTOMER JOURNEY.
// "Ask Seller a Question" modal. Three-stage inner state:
//   (1) collect contact (only shown first time this browser submits)
//   (2) conversation view — product context header + messages + input
//   (3) sending / error indicators
//
// Guest contact is captured ONCE per session and reused across every
// product the guest opens. If a conversation already exists for this
// product in this browser, the dialog re-opens it instead of creating
// a new thread.
// ─────────────────────────────────────────────────────────────────────────

'use client';

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import Image from 'next/image';

import { COUNTRY_DIAL_CODES } from '@/lib/im-cart/country-codes';
import type {
  ImChatConversationForGuest,
  ImChatGuestContact,
  ImChatMessage,
  ImChatRouting,
} from '@/lib/im-chat/types';
import {
  readGuestContact,
  writeGuestContact,
  rememberConversation,
  findConversationRefForProduct,
  getConversationRef,
} from '@/lib/im-chat/guest-session';

interface AskSellerDialogProps {
  readonly open: boolean;
  readonly onClose: () => void;
  readonly product: {
    readonly id: string;
    readonly name: string;
    readonly image_url: string | null;
    readonly page_path: string;
    readonly supplier_display_name: string;
    /**
     * Factory Directory context slug — set when the dialog was opened
     * from a `/factories/[factoryId]` page (either the primary
     * "Ask about this factory" CTA or a product card in the factory's
     * gallery). HQ sees this on the conversation so an enquiry raised
     * inside a factory profile is linked back to that factory.
     * Factory-scope enquiries have `factory_id === product.id` because
     * the "product" context is synthetic for those; product-in-gallery
     * enquiries have `factory_id !== product.id`.
     */
    readonly factory_id?: string | null;
  };
  /** Optional ISO country used to pick a sensible default dial code. */
  readonly defaultCountryIso?: string;
}

type Stage = 'contact' | 'conversation' | 'submitting' | 'error' | 'whatsapp_handoff';

const CONSENT_LABEL =
  'I agree that IndoniseaMade may use my contact details to respond to this enquiry and manage any resulting order. We do not sell your details.';

function initialDialByCountry(iso: string | undefined) {
  if (iso) {
    const hit = COUNTRY_DIAL_CODES.find((c) => c.iso === iso.toUpperCase());
    if (hit) return hit;
  }
  return COUNTRY_DIAL_CODES.find((c) => c.iso === 'GB') ?? COUNTRY_DIAL_CODES[0];
}

export function AskSellerDialog({
  open,
  onClose,
  product,
  defaultCountryIso,
}: AskSellerDialogProps) {
  // Stage + persisted contact.
  const [stage, setStage] = useState<Stage>('contact');
  const [savedContact, setSavedContact] = useState<ImChatGuestContact | null>(null);
  const [errorText, setErrorText] = useState<string | null>(null);

  // Contact form fields.
  const defaultDial = useMemo(() => initialDialByCountry(defaultCountryIso), [defaultCountryIso]);
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [countryIso, setCountryIso] = useState<string>(defaultDial?.iso ?? 'GB');
  const [phoneNational, setPhoneNational] = useState('');
  const [consent, setConsent] = useState(false);
  const [shareContactWithSeller, setShareContactWithSeller] = useState(false);
  const [message, setMessage] = useState('');
  // Captured from the POST response when routing resolves to LOCAL_WA.
  const [handoffRouting, setHandoffRouting] = useState<ImChatRouting | null>(null);
  const [handoffWaMeUrl, setHandoffWaMeUrl] = useState<string | null>(null);

  // Conversation state.
  const [conversationId, setConversationId] = useState<string | null>(null);
  const [guestToken, setGuestToken] = useState<string | null>(null);
  const [messages, setMessages] = useState<ReadonlyArray<ImChatMessage>>([]);
  const [replyText, setReplyText] = useState('');
  const pollTimer = useRef<ReturnType<typeof setInterval> | null>(null);

  // ─── Boot: pick up any saved contact + existing conversation for this product ─
  useEffect(() => {
    if (!open) return;
    const contact = readGuestContact();
    if (contact) {
      setSavedContact(contact);
      setName(contact.name);
      setEmail(contact.email);
      setCountryIso(contact.phone_country_iso);
      setPhoneNational(contact.phone_national);
      setConsent(true);
    }
    const ref = findConversationRefForProduct(product.id);
    if (ref) {
      setConversationId(ref.id);
      setGuestToken(ref.guest_token);
      setStage('conversation');
    } else {
      setStage('contact');
    }
    setErrorText(null);
    setMessage('');
    setReplyText('');
  }, [open, product.id]);

  // ─── Poll for HQ replies while the dialog is open on an existing thread ──
  const pollThread = useCallback(async () => {
    if (!conversationId || !guestToken) return;
    try {
      const res = await fetch(
        `/api/im-chat/conversations/${encodeURIComponent(conversationId)}`,
        {
          method: 'GET',
          headers: { 'x-im-guest-token': guestToken },
        },
      );
      if (!res.ok) return;
      const json = (await res.json()) as {
        ok: true;
        conversation: ImChatConversationForGuest;
      };
      setMessages(json.conversation.messages);
    } catch {
      // network hiccup — leave messages as-is; next poll will retry.
    }
  }, [conversationId, guestToken]);

  useEffect(() => {
    if (!open) return;
    if (stage !== 'conversation') return;
    if (!conversationId || !guestToken) return;
    // Immediate fetch then interval.
    pollThread();
    pollTimer.current = setInterval(pollThread, 6000);
    return () => {
      if (pollTimer.current) {
        clearInterval(pollTimer.current);
        pollTimer.current = null;
      }
    };
  }, [open, stage, conversationId, guestToken, pollThread]);

  const dial = useMemo(
    () => COUNTRY_DIAL_CODES.find((c) => c.iso === countryIso) ?? defaultDial,
    [countryIso, defaultDial],
  );

  const contactValid =
    name.trim().length >= 2 &&
    /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim()) &&
    phoneNational.replace(/\D/g, '').length >= 4 &&
    consent;

  // ─── Submit first question ──────────────────────────────────────────────
  const submitFirstQuestion = useCallback(async () => {
    if (!contactValid || message.trim().length === 0) return;
    setStage('submitting');
    setErrorText(null);
    try {
      const dialPrefix = dial?.prefix ?? '+44';
      const payload = {
        guest_contact: {
          name: name.trim(),
          email: email.trim(),
          phone_country_iso: countryIso,
          phone_country_prefix: dialPrefix,
          phone_national: phoneNational.replace(/\D/g, ''),
          consent_privacy: true as const,
        },
        product: {
          product_id: product.id,
          product_name: product.name,
          product_image_url: product.image_url,
          product_page_path: product.page_path,
          supplier_display_name: product.supplier_display_name,
          variants: [] as string[],
          // Factory Directory completion directive 2026-12-15 — carry
          // the factory context whenever the dialog was opened from a
          // factory profile. Omitted (null) for product-page enquiries
          // that do not come via a factory gallery.
          factory_id: product.factory_id ?? null,
        },
        message: message.trim(),
        // Only meaningful when routing will resolve to LOCAL_WA. The
        // backend ignores this flag for INTERNATIONAL_HQ responses.
        share_contact_with_seller: dialPrefix === '+62' ? shareContactWithSeller : false,
      };
      const res = await fetch('/api/im-chat/questions', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify(payload),
      });
      const json = (await res.json()) as
        | {
            ok: true;
            conversation_id: string;
            guest_token: string;
            conversation: ImChatConversationForGuest;
            routing: ImChatRouting;
            wa_me_url: string | null;
          }
        | { ok: false; error: string };
      if (!res.ok || !json.ok) {
        const errText = 'error' in json ? json.error : 'Submission failed.';
        setErrorText(errText);
        setStage('contact');
        return;
      }
      // Persist contact client-side so the next product opened reuses
      // this identity (owner invariant: "don't make the customer fill in
      // their details every time").
      const contact: ImChatGuestContact = json.conversation.guest_contact;
      writeGuestContact(contact);
      setSavedContact(contact);
      setConversationId(json.conversation_id);
      setGuestToken(json.guest_token);
      setMessages(json.conversation.messages);
      setMessage('');

      if (json.routing.kind === 'LOCAL_WA' && json.wa_me_url) {
        // Local Direct Trade — the HQ record exists (persistence
        // succeeded). Hand WhatsApp the pre-filled message. Opening
        // the deep link does NOT prove the message was sent; the HQ
        // record stays at WHATSAPP_INITIATED until HQ marks it
        // resolved manually.
        setHandoffRouting(json.routing);
        setHandoffWaMeUrl(json.wa_me_url);
        setStage('whatsapp_handoff');
        try {
          window.open(json.wa_me_url, '_blank', 'noopener,noreferrer');
        } catch {
          // Pop-up blocked — the handoff screen still shows a manual
          // "Open WhatsApp" link below.
        }
      } else {
        // International Managed Trade — remember the conversation ref
        // so re-opening the dialog on this product reopens the thread.
        rememberConversation({
          id: json.conversation_id,
          guest_token: json.guest_token,
          product_id: product.id,
          product_name: product.name,
          opened_at_iso: json.conversation.created_at_iso,
        });
        setStage('conversation');
      }
    } catch {
      setErrorText('Network error. Please try again.');
      setStage('contact');
    }
  }, [
    contactValid,
    name,
    email,
    countryIso,
    phoneNational,
    dial,
    product,
    message,
    shareContactWithSeller,
  ]);

  // ─── Append reply on an existing conversation ───────────────────────────
  const sendReply = useCallback(async () => {
    if (!conversationId || !guestToken) return;
    const text = replyText.trim();
    if (text.length === 0) return;
    setReplyText('');
    try {
      const res = await fetch(
        `/api/im-chat/conversations/${encodeURIComponent(conversationId)}/messages`,
        {
          method: 'POST',
          headers: {
            'content-type': 'application/json',
            'x-im-guest-token': guestToken,
          },
          body: JSON.stringify({ message: text }),
        },
      );
      const json = (await res.json()) as
        | { ok: true; conversation: ImChatConversationForGuest }
        | { ok: false; error: string };
      if (json.ok) {
        setMessages(json.conversation.messages);
      } else {
        setErrorText(json.error);
      }
    } catch {
      setErrorText('Network error. Please try again.');
    }
  }, [conversationId, guestToken, replyText]);

  if (!open) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="ask-seller-dialog-title"
      style={{
        position: 'fixed',
        inset: 0,
        background: 'rgba(16,18,24,0.72)',
        zIndex: 60,
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        padding: 16,
      }}
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div
        style={{
          width: 'min(560px, 100%)',
          maxHeight: '92vh',
          display: 'flex',
          flexDirection: 'column',
          background: '#f6ebd4',
          color: '#141821',
          borderRadius: 14,
          boxShadow: '0 30px 60px rgba(0,0,0,0.5)',
          overflow: 'hidden',
        }}
      >
        {/* Header: product context */}
        <header
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: 12,
            padding: '12px 16px',
            borderBottom: '1px solid rgba(20,24,33,0.14)',
            background: '#efdfbe',
          }}
        >
          {product.image_url ? (
            <div
              style={{
                width: 48,
                height: 48,
                borderRadius: 8,
                overflow: 'hidden',
                background: '#FFFFFF',
                position: 'relative',
                flexShrink: 0,
              }}
            >
              <Image
                src={product.image_url}
                alt={product.name}
                width={48}
                height={48}
                style={{ objectFit: 'contain', width: '100%', height: '100%' }}
              />
            </div>
          ) : (
            <div
              style={{
                width: 48,
                height: 48,
                borderRadius: 8,
                background: '#FFFFFF',
                flexShrink: 0,
              }}
            />
          )}
          <div style={{ flex: '1 1 auto', minWidth: 0 }}>
            <div
              id="ask-seller-dialog-title"
              style={{
                fontSize: 11,
                fontWeight: 700,
                letterSpacing: '0.18em',
                textTransform: 'uppercase',
                color: '#6a4a0f',
              }}
            >
              Ask seller a question
            </div>
            <div
              style={{
                fontSize: 14,
                fontWeight: 600,
                whiteSpace: 'nowrap',
                overflow: 'hidden',
                textOverflow: 'ellipsis',
              }}
              title={product.name}
            >
              {product.name}
            </div>
            <div style={{ fontSize: 12, color: '#55606f' }}>
              {product.supplier_display_name}
              <span style={{ opacity: 0.55 }}> · ID {product.id}</span>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close enquiry"
            style={{
              background: 'transparent',
              border: 'none',
              fontSize: 22,
              lineHeight: 1,
              cursor: 'pointer',
              color: '#141821',
            }}
          >
            ×
          </button>
        </header>

        {/* Body */}
        {stage === 'whatsapp_handoff' ? (
          <WhatsAppHandoff
            routing={handoffRouting}
            waMeUrl={handoffWaMeUrl}
            onClose={onClose}
          />
        ) : stage === 'contact' || stage === 'submitting' || stage === 'error' ? (
          <div style={{ padding: 16, overflowY: 'auto' }}>
            {!savedContact ? (
              <p style={{ fontSize: 13, color: '#4a3a1a', marginBottom: 12 }}>
                Share your contact details once, then ask as many questions as
                you like. No password or account required.
              </p>
            ) : null}
            <ContactForm
              name={name}
              onName={setName}
              email={email}
              onEmail={setEmail}
              countryIso={countryIso}
              onCountryIso={setCountryIso}
              dialPrefix={dial?.prefix ?? '+44'}
              phoneNational={phoneNational}
              onPhoneNational={setPhoneNational}
              consent={consent}
              onConsent={setConsent}
              disabled={stage === 'submitting'}
              showShareContactCheckbox={(dial?.prefix ?? '') === '+62'}
              shareContactWithSeller={shareContactWithSeller}
              onShareContactWithSeller={setShareContactWithSeller}
            />
            <div style={{ marginTop: 12 }}>
              <label
                htmlFor="ask-seller-first-message"
                style={{
                  display: 'block',
                  fontSize: 12,
                  fontWeight: 600,
                  marginBottom: 4,
                  color: '#2a2016',
                }}
              >
                Your question
              </label>
              <textarea
                id="ask-seller-first-message"
                value={message}
                onChange={(e) => setMessage(e.target.value)}
                placeholder="Hi — I'd like to ask about…"
                rows={5}
                disabled={stage === 'submitting'}
                style={inputStyle}
              />
            </div>
            {errorText ? (
              <p
                role="alert"
                style={{
                  marginTop: 10,
                  fontSize: 12,
                  color: '#9e2b2b',
                  background: 'rgba(158,43,43,0.08)',
                  padding: '8px 10px',
                  borderRadius: 6,
                }}
              >
                {errorText}
              </p>
            ) : null}
            <div style={{ marginTop: 14, display: 'flex', gap: 8, justifyContent: 'flex-end' }}>
              <button type="button" onClick={onClose} style={buttonStyleGhost}>
                Cancel
              </button>
              <button
                type="button"
                onClick={submitFirstQuestion}
                disabled={!contactValid || message.trim().length === 0 || stage === 'submitting'}
                style={{
                  ...buttonStylePrimary,
                  opacity:
                    !contactValid || message.trim().length === 0 || stage === 'submitting'
                      ? 0.5
                      : 1,
                }}
              >
                {stage === 'submitting' ? 'Sending…' : 'Send question'}
              </button>
            </div>
          </div>
        ) : (
          <>
            <div
              style={{
                flex: '1 1 auto',
                overflowY: 'auto',
                padding: 16,
                background: '#faf1dd',
                display: 'flex',
                flexDirection: 'column',
                gap: 10,
              }}
              data-im-chat-messages
            >
              {messages.length === 0 ? (
                <p style={{ color: '#55606f', fontSize: 13 }}>Loading messages…</p>
              ) : (
                messages.map((m) => <MessageBubble key={m.id} message={m} />)
              )}
            </div>
            <footer
              style={{
                padding: 12,
                borderTop: '1px solid rgba(20,24,33,0.14)',
                background: '#efdfbe',
                display: 'flex',
                gap: 8,
              }}
            >
              <textarea
                value={replyText}
                onChange={(e) => setReplyText(e.target.value)}
                placeholder="Type your reply…"
                rows={2}
                style={{ ...inputStyle, flex: '1 1 auto', margin: 0 }}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' && !e.shiftKey) {
                    e.preventDefault();
                    sendReply();
                  }
                }}
              />
              <button
                type="button"
                onClick={sendReply}
                disabled={replyText.trim().length === 0}
                style={{ ...buttonStylePrimary, opacity: replyText.trim().length === 0 ? 0.5 : 1 }}
              >
                Send
              </button>
            </footer>
            {errorText ? (
              <p
                role="alert"
                style={{
                  margin: 0,
                  padding: '6px 12px',
                  background: 'rgba(158,43,43,0.08)',
                  color: '#9e2b2b',
                  fontSize: 12,
                }}
              >
                {errorText}
              </p>
            ) : null}
          </>
        )}
      </div>
    </div>
  );
}

// ───────────────────────────────────────────────────────────────────────
// Local helpers.
// ───────────────────────────────────────────────────────────────────────

function WhatsAppHandoff(props: {
  readonly routing: ImChatRouting | null;
  readonly waMeUrl: string | null;
  readonly onClose: () => void;
}) {
  const destination =
    props.routing && props.routing.kind === 'LOCAL_WA'
      ? props.routing.whatsapp_destination_e164
      : null;
  return (
    <div style={{ padding: 20 }}>
      <div
        style={{
          fontSize: 11,
          fontWeight: 700,
          letterSpacing: '0.18em',
          textTransform: 'uppercase',
          color: '#1f4d1b',
          marginBottom: 8,
        }}
      >
        Enquiry recorded · WhatsApp opened
      </div>
      <p style={{ fontSize: 14, color: '#2a2016', marginTop: 0 }}>
        Your enquiry has been saved to the IndoniseaMade record. We&apos;ve opened WhatsApp with
        a pre-filled message addressed to the seller
        {destination ? (
          <>
            {' '}
            at <code>{destination}</code>
          </>
        ) : null}
        .
      </p>
      <p
        style={{
          fontSize: 13,
          color: '#55606f',
          background: 'rgba(31,77,27,0.08)',
          padding: '10px 12px',
          borderRadius: 6,
        }}
      >
        <strong>Please press Send inside WhatsApp</strong> to deliver the message. Opening the
        link does not send it for you.
      </p>
      {props.waMeUrl ? (
        <p style={{ fontSize: 13 }}>
          If WhatsApp didn&apos;t open automatically,{' '}
          <a
            href={props.waMeUrl}
            target="_blank"
            rel="noopener noreferrer"
            style={{ color: '#141821', fontWeight: 600 }}
          >
            click here to open it manually
          </a>
          .
        </p>
      ) : null}
      <div style={{ marginTop: 18, display: 'flex', justifyContent: 'flex-end' }}>
        <button type="button" onClick={props.onClose} style={buttonStylePrimary}>
          Done
        </button>
      </div>
    </div>
  );
}

function MessageBubble({ message }: { readonly message: ImChatMessage }) {
  const isBuyer = message.author_kind === 'buyer';
  return (
    <div
      style={{
        alignSelf: isBuyer ? 'flex-end' : 'flex-start',
        maxWidth: '84%',
        padding: '8px 12px',
        borderRadius: 10,
        background: isBuyer ? '#141821' : '#ffffff',
        color: isBuyer ? '#f6ebd4' : '#141821',
        boxShadow: '0 2px 6px rgba(0,0,0,0.08)',
        fontSize: 14,
        whiteSpace: 'pre-wrap',
        wordBreak: 'break-word',
      }}
    >
      <div
        style={{
          fontSize: 10.5,
          fontWeight: 700,
          letterSpacing: '0.1em',
          textTransform: 'uppercase',
          opacity: 0.6,
          marginBottom: 2,
        }}
      >
        {isBuyer ? message.author_name : `IndoniseaMade HQ · ${message.author_name}`}
      </div>
      {message.body}
    </div>
  );
}

function ContactForm(props: {
  readonly name: string;
  readonly onName: (v: string) => void;
  readonly email: string;
  readonly onEmail: (v: string) => void;
  readonly countryIso: string;
  readonly onCountryIso: (v: string) => void;
  readonly dialPrefix: string;
  readonly phoneNational: string;
  readonly onPhoneNational: (v: string) => void;
  readonly consent: boolean;
  readonly onConsent: (v: boolean) => void;
  readonly disabled?: boolean;
  /**
   * When true, render the secondary "share my email + phone with the
   * seller via WhatsApp" opt-in. Shown only when the selected dial
   * prefix is +62 (i.e. a potential Local Direct Trade route).
   */
  readonly showShareContactCheckbox?: boolean;
  readonly shareContactWithSeller?: boolean;
  readonly onShareContactWithSeller?: (v: boolean) => void;
}) {
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
      <Field label="Full name" htmlFor="ask-seller-name">
        <input
          id="ask-seller-name"
          type="text"
          value={props.name}
          onChange={(e) => props.onName(e.target.value)}
          maxLength={120}
          autoComplete="name"
          disabled={props.disabled}
          style={inputStyle}
        />
      </Field>
      <Field label="Email address" htmlFor="ask-seller-email">
        <input
          id="ask-seller-email"
          type="email"
          value={props.email}
          onChange={(e) => props.onEmail(e.target.value)}
          maxLength={200}
          autoComplete="email"
          disabled={props.disabled}
          style={inputStyle}
        />
      </Field>
      <Field label="Contact number" htmlFor="ask-seller-phone">
        <div style={{ display: 'flex', gap: 6 }}>
          <select
            aria-label="Country dial prefix"
            value={props.countryIso}
            onChange={(e) => props.onCountryIso(e.target.value)}
            disabled={props.disabled}
            style={{ ...inputStyle, flex: '0 0 auto', margin: 0, width: 160 }}
          >
            {COUNTRY_DIAL_CODES.map((c) => (
              <option key={c.iso} value={c.iso}>
                {c.name} ({c.prefix})
              </option>
            ))}
          </select>
          <input
            id="ask-seller-phone"
            type="tel"
            value={props.phoneNational}
            onChange={(e) => props.onPhoneNational(e.target.value.replace(/\D/g, ''))}
            inputMode="numeric"
            autoComplete="tel-national"
            disabled={props.disabled}
            placeholder="e.g. 7700 900000"
            style={{ ...inputStyle, flex: '1 1 auto', margin: 0 }}
          />
        </div>
        <p
          style={{
            fontSize: 11,
            color: '#55606f',
            margin: '4px 0 0 0',
          }}
        >
          Dial prefix {props.dialPrefix} will be added.
        </p>
      </Field>
      <label
        style={{
          display: 'flex',
          alignItems: 'flex-start',
          gap: 8,
          fontSize: 12,
          color: '#2a2016',
          marginTop: 4,
        }}
      >
        <input
          type="checkbox"
          checked={props.consent}
          onChange={(e) => props.onConsent(e.target.checked)}
          disabled={props.disabled}
          style={{ marginTop: 2 }}
        />
        <span>{CONSENT_LABEL}</span>
      </label>
      {props.showShareContactCheckbox ? (
        <label
          style={{
            display: 'flex',
            alignItems: 'flex-start',
            gap: 8,
            fontSize: 12,
            color: '#2a2016',
            marginTop: 2,
            padding: '8px 10px',
            background: 'rgba(31,77,27,0.08)',
            borderRadius: 6,
          }}
        >
          <input
            type="checkbox"
            checked={props.shareContactWithSeller ?? false}
            onChange={(e) => props.onShareContactWithSeller?.(e.target.checked)}
            disabled={props.disabled}
            style={{ marginTop: 2 }}
          />
          <span>
            <strong>Optional:</strong> also include my email and phone number in the WhatsApp
            message so the seller can reach me outside WhatsApp. If unticked, the seller only sees
            your name and question.
          </span>
        </label>
      ) : null}
    </div>
  );
}

function Field({
  label,
  htmlFor,
  children,
}: {
  readonly label: string;
  readonly htmlFor: string;
  readonly children: React.ReactNode;
}) {
  return (
    <div>
      <label
        htmlFor={htmlFor}
        style={{
          display: 'block',
          fontSize: 12,
          fontWeight: 600,
          marginBottom: 4,
          color: '#2a2016',
        }}
      >
        {label}
      </label>
      {children}
    </div>
  );
}

const inputStyle: React.CSSProperties = {
  width: '100%',
  padding: '8px 10px',
  borderRadius: 6,
  border: '1px solid rgba(20,24,33,0.2)',
  background: '#fff',
  fontSize: 14,
  color: '#141821',
  fontFamily: 'inherit',
};

const buttonStylePrimary: React.CSSProperties = {
  padding: '9px 16px',
  borderRadius: 8,
  background: '#141821',
  color: '#f4c842',
  border: '1px solid #141821',
  fontWeight: 700,
  fontSize: 13,
  letterSpacing: '0.08em',
  textTransform: 'uppercase',
  cursor: 'pointer',
};

const buttonStyleGhost: React.CSSProperties = {
  padding: '9px 14px',
  borderRadius: 8,
  background: 'transparent',
  color: '#141821',
  border: '1px solid rgba(20,24,33,0.3)',
  fontWeight: 600,
  fontSize: 13,
  cursor: 'pointer',
};

/** Re-open an existing conversation by id (used by the "My enquiries"
 *  affordance if one is added later). Looks up the saved token
 *  client-side. */
export function hasSavedConversationForProduct(product_id: string): boolean {
  return findConversationRefForProduct(product_id) !== null;
}

/** Programmatic check used by tests only. */
export function __getSavedConversationRef(id: string) {
  return getConversationRef(id);
}
