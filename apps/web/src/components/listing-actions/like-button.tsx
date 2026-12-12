'use client';

import { useRouter } from 'next/navigation';
import { Heart } from 'lucide-react';
import { useLike } from '@/lib/listing-actions/use-like';
import { getCurrentUserId } from '@/lib/db/auth-bridge';

interface LikeButtonProps {
  listingId: string;
  returnTo: string;
  variant?: 'dense' | 'verbose';
}

export function LikeButton({ listingId, returnTo, variant = 'dense' }: LikeButtonProps) {
  const router = useRouter();
  const { liked, pending, toggle, error, notConnected } = useLike(listingId);

  function onClick() {
    if (!getCurrentUserId()) {
      const url = `/register/buyer?returnTo=${encodeURIComponent(returnTo)}`;
      router.push(url);
      return;
    }
    void toggle();
  }

  const label = liked ? 'Liked' : 'Like';
  const title = notConnected
    ? 'Likes aren\u2019t connected yet \u2014 database not provisioned.'
    : error === 'NOT_CONNECTED'
      ? 'Likes aren\u2019t connected yet.'
      : label;

  return (
    <button
      type="button"
      onClick={onClick}
      disabled={pending}
      aria-pressed={liked}
      aria-label={label}
      title={title}
      className={
        'inline-flex items-center gap-1.5 rounded-md border px-2.5 py-1.5 text-[0.7rem] font-semibold transition disabled:opacity-60 ' +
        (liked
          ? 'border-rose-400/60 bg-rose-500/10 text-rose-300'
          : 'border-brand-card-border bg-brand-card-dark/60 text-brand-cream/80 hover:border-rose-300/50 hover:text-brand-cream')
      }
    >
      <Heart
        className="h-3.5 w-3.5"
        aria-hidden="true"
        fill={liked ? 'currentColor' : 'none'}
      />
      {variant === 'verbose' ? <span>{label}</span> : null}
    </button>
  );
}
