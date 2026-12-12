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
        'transition focus:outline-none focus-visible:text-rose-400 disabled:opacity-60 ' +
        (liked
          ? 'text-rose-400'
          : 'text-brand-cream/80 hover:text-rose-400')
      }
    >
      <Heart
        className="h-5 w-5"
        aria-hidden="true"
        fill="currentColor"
        stroke="currentColor"
      />
      {variant === 'verbose' ? <span className="ml-1 text-[0.7rem] font-semibold">{label}</span> : null}
    </button>
  );
}
