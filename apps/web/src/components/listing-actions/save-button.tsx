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
        'transition focus:outline-none focus-visible:text-brand-gold disabled:opacity-60 ' +
        (saved
          ? 'text-brand-gold'
          : 'text-brand-cream/80 hover:text-brand-gold')
      }
    >
      <Icon
        className="h-5 w-5"
        aria-hidden="true"
        fill="currentColor"
        stroke="currentColor"
      />
      {variant === 'verbose' ? <span className="ml-1 text-[0.7rem] font-semibold">{label}</span> : null}
    </button>
  );
}
