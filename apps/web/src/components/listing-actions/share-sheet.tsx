'use client';

import { useEffect, useState } from 'react';
import {
  Facebook,
  Instagram,
  Linkedin,
  Mail,
  Link2,
  MessageCircle,
  Send,
  Twitter,
  Share2,
} from 'lucide-react';
import { recordShareEvent } from '@/lib/db/share-event';
import type { ShareChannel } from '@/lib/db/types';

interface ShareSheetProps {
  open: boolean;
  onClose: () => void;
  listingId: string;
  canonicalUrl: string;
  title: string;
  description: string;
  locale?: string;
}

/**
 * Channel definitions. Each entry owns its own open strategy:
 *   - web intent URL (opens share dialog on the destination site), or
 *   - mailto / sms protocol, or
 *   - copy to clipboard, or
 *   - native share (navigator.share) when the device supports it.
 *
 * Instagram + TikTok do not provide public web share URLs. We do not
 * fake them — the row is present and clearly labelled "Copy link"
 * so the user understands the integration limit.
 */
type ChannelSpec = {
  id: ShareChannel;
  label: string;
  Icon: React.ComponentType<{ className?: string; 'aria-hidden'?: boolean | 'true' | 'false' }>;
  build?: (args: { url: string; title: string; description: string }) => string;
  copyOnly?: boolean;
  colour: string;
};

const CHANNELS: ReadonlyArray<ChannelSpec> = [
  {
    id: 'FACEBOOK',
    label: 'Facebook',
    Icon: Facebook,
    build: ({ url }) =>
      `https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(url)}`,
    colour: 'text-sky-400',
  },
  {
    id: 'X',
    label: 'X',
    Icon: Twitter,
    build: ({ url, title }) =>
      `https://twitter.com/intent/tweet?url=${encodeURIComponent(url)}&text=${encodeURIComponent(title)}`,
    colour: 'text-brand-cream',
  },
  {
    id: 'WHATSAPP',
    label: 'WhatsApp',
    Icon: MessageCircle,
    build: ({ url, title }) =>
      `https://wa.me/?text=${encodeURIComponent(`${title} \u2014 ${url}`)}`,
    colour: 'text-emerald-400',
  },
  {
    id: 'LINKEDIN',
    label: 'LinkedIn',
    Icon: Linkedin,
    build: ({ url }) =>
      `https://www.linkedin.com/sharing/share-offsite/?url=${encodeURIComponent(url)}`,
    colour: 'text-sky-300',
  },
  {
    id: 'TELEGRAM',
    label: 'Telegram',
    Icon: Send,
    build: ({ url, title }) =>
      `https://t.me/share/url?url=${encodeURIComponent(url)}&text=${encodeURIComponent(title)}`,
    colour: 'text-sky-400',
  },
  {
    id: 'PINTEREST',
    label: 'Pinterest',
    Icon: Share2,
    build: ({ url, description }) =>
      `https://pinterest.com/pin/create/button/?url=${encodeURIComponent(url)}&description=${encodeURIComponent(description)}`,
    colour: 'text-rose-300',
  },
  {
    id: 'REDDIT',
    label: 'Reddit',
    Icon: Share2,
    build: ({ url, title }) =>
      `https://www.reddit.com/submit?url=${encodeURIComponent(url)}&title=${encodeURIComponent(title)}`,
    colour: 'text-orange-400',
  },
  {
    id: 'EMAIL',
    label: 'Email',
    Icon: Mail,
    build: ({ url, title, description }) =>
      `mailto:?subject=${encodeURIComponent(title)}&body=${encodeURIComponent(`${description}\n\n${url}`)}`,
    colour: 'text-brand-cream',
  },
  {
    id: 'INSTAGRAM',
    label: 'Instagram (copy link)',
    Icon: Instagram,
    copyOnly: true,
    colour: 'text-pink-400',
  },
  {
    id: 'TIKTOK',
    label: 'TikTok (copy link)',
    Icon: Share2,
    copyOnly: true,
    colour: 'text-brand-cream',
  },
  {
    id: 'COPY_LINK',
    label: 'Copy link',
    Icon: Link2,
    copyOnly: true,
    colour: 'text-brand-gold',
  },
];

export function ShareSheet({
  open,
  onClose,
  listingId,
  canonicalUrl,
  title,
  description,
  locale,
}: ShareSheetProps) {
  const [copied, setCopied] = useState<string | null>(null);
  const [nativeAvailable, setNativeAvailable] = useState(false);

  useEffect(() => {
    if (typeof navigator !== 'undefined' && typeof navigator.share === 'function') {
      setNativeAvailable(true);
    }
  }, []);

  useEffect(() => {
    if (!open) return;
    function onKey(e: KeyboardEvent) {
      if (e.key === 'Escape') onClose();
    }
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  if (!open) return null;

  async function onChannelClick(spec: ChannelSpec) {
    void recordShareEvent(listingId, spec.id, locale);

    if (spec.copyOnly) {
      try {
        await navigator.clipboard.writeText(canonicalUrl);
        setCopied(spec.id);
        setTimeout(() => setCopied(null), 2000);
      } catch {
        /* clipboard blocked — surface nothing, user can still read url */
      }
      return;
    }
    const href = spec.build!({ url: canonicalUrl, title, description });
    if (href.startsWith('mailto:')) {
      window.location.href = href;
    } else {
      window.open(href, '_blank', 'noopener,noreferrer,width=680,height=620');
    }
  }

  async function onNativeShare() {
    void recordShareEvent(listingId, 'NATIVE_SHARE', locale);
    try {
      await navigator.share({ title, text: description, url: canonicalUrl });
      onClose();
    } catch {
      /* user cancelled — leave the sheet open */
    }
  }

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Share listing"
      className="fixed inset-0 z-[100] flex items-end justify-center bg-black/60 p-4 sm:items-center"
      onClick={onClose}
    >
      <div
        className="w-full max-w-md rounded-2xl border border-brand-card-border bg-brand-card-dark p-5 shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-4">
          <div>
            <h2 className="text-sm font-bold text-brand-cream">Share this listing</h2>
            <p className="mt-0.5 text-[0.7rem] text-brand-cream/60">
              Pick a channel. The link always points to indonesianmade.com.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close share sheet"
            className="rounded-md px-2 py-1 text-xs text-brand-cream/70 hover:text-brand-cream"
          >
            ✕
          </button>
        </div>

        {nativeAvailable ? (
          <button
            type="button"
            onClick={onNativeShare}
            className="mt-4 w-full rounded-lg bg-brand-gold px-4 py-2 text-xs font-bold uppercase tracking-wide text-black hover:bg-brand-gold-deep"
          >
            Share via this device
          </button>
        ) : null}

        <ul className="mt-4 grid grid-cols-3 gap-2 sm:grid-cols-4">
          {CHANNELS.map((c) => {
            const isCopied = copied === c.id;
            return (
              <li key={c.id}>
                <button
                  type="button"
                  onClick={() => onChannelClick(c)}
                  className="flex w-full flex-col items-center gap-1 rounded-lg border border-brand-card-border bg-brand-card-input p-2.5 text-[0.65rem] text-brand-cream/80 transition hover:border-brand-gold/40 hover:text-brand-cream"
                  aria-label={c.label}
                >
                  <c.Icon className={`h-5 w-5 ${c.colour}`} aria-hidden="true" />
                  <span className="text-center leading-tight">
                    {isCopied ? 'Link copied' : c.label}
                  </span>
                </button>
              </li>
            );
          })}
        </ul>

        <p className="mt-4 break-all rounded-md border border-brand-card-border bg-black/40 px-3 py-2 text-[0.65rem] text-brand-cream/60">
          {canonicalUrl}
        </p>
      </div>
    </div>
  );
}
