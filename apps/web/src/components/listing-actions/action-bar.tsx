'use client';

import { useState } from 'react';
import { Share2 } from 'lucide-react';
import { SaveButton } from './save-button';
import { LikeButton } from './like-button';
import { ShareSheet } from './share-sheet';

interface ActionBarProps {
  listingId: string;
  canonicalUrl: string;
  title: string;
  description: string;
  /** The in-app path that should be returned to after the auth gate. */
  returnTo: string;
  locale?: string;
  variant?: 'dense' | 'verbose';
}

/**
 * Three-icon bar that appears beneath a listing image on cards and
 * detail pages. Share opens a bottom-sheet-on-mobile / centred-modal
 * on desktop. Save and Like each have optimistic UI with an auth gate.
 */
export function ActionBar({
  listingId,
  canonicalUrl,
  title,
  description,
  returnTo,
  locale,
  variant = 'dense',
}: ActionBarProps) {
  const [shareOpen, setShareOpen] = useState(false);

  return (
    <div className="flex items-center justify-start gap-4">
      <button
        type="button"
        onClick={() => setShareOpen(true)}
        aria-label="Share"
        title="Share"
        className="text-brand-cream/80 transition hover:text-brand-gold focus:outline-none focus-visible:text-brand-gold"
      >
        <Share2
          className="h-5 w-5"
          aria-hidden="true"
          fill="currentColor"
          stroke="currentColor"
        />
        {variant === 'verbose' ? <span className="ml-1 text-[0.7rem] font-semibold">Share</span> : null}
      </button>
      <SaveButton listingId={listingId} returnTo={returnTo} variant={variant} />
      <LikeButton listingId={listingId} returnTo={returnTo} variant={variant} />

      <ShareSheet
        open={shareOpen}
        onClose={() => setShareOpen(false)}
        listingId={listingId}
        canonicalUrl={canonicalUrl}
        title={title}
        description={description}
        locale={locale}
      />
    </div>
  );
}
