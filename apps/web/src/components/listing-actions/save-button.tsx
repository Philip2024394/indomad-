'use client';

import { useRouter } from 'next/navigation';
import { Bookmark, BookmarkCheck } from 'lucide-react';
import { useSave } from '@/lib/listing-actions/use-save';
import { getCurrentUserId } from '@/lib/db/auth-bridge';

interface SaveButtonProps {
  listingId: string;
  /** Path to return to after sign-in. Required for the auth gate. */
  returnTo: string;
  /** Dense = icon only; verbose = icon + label. */
  variant?: 'dense' | 'verbose';
}

export function SaveButton({ listingId, returnTo, variant = 'dense' }: SaveButtonProps) {
  const router = useRouter();
  const { saved, pending, toggle, error, notConnected } = useSave(listingId);

  function onClick() {
    if (!getCurrentUserId()) {
      const url = `/register/buyer?returnTo=${encodeURIComponent(returnTo)}`;
      router.push(url);
      return;
    }
    void toggle();
  }

  const Icon = saved ? BookmarkCheck : Bookmark;
  const label = saved ? 'Saved' : 'Save';
  const title = notConnected
    ? 'Saves aren\u2019t connected yet \u2014 database not provisioned.'
    : error === 'NOT_CONNECTED'
      ? 'Saves aren\u2019t connected yet.'
      : label;

  return (
    <button
      type="button"
      onClick={onClick}
      disabled={pending}
      aria-pressed={saved}
      aria-label={label}
      title={title}
      className={
        'inline-flex items-center gap-1.5 rounded-md border px-2.5 py-1.5 text-[0.7rem] font-semibold transition disabled:opacity-60 ' +
        (saved
          ? 'border-brand-gold/70 bg-brand-gold/10 text-brand-gold'
          : 'border-brand-card-border bg-brand-card-dark/60 text-brand-cream/80 hover:border-brand-gold/40 hover:text-brand-cream')
      }
    >
      <Icon className="h-3.5 w-3.5" aria-hidden="true" />
      {variant === 'verbose' ? <span>{label}</span> : null}
    </button>
  );
}
