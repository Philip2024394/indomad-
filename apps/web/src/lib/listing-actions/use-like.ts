// apps/web/src/lib/listing-actions/use-like.ts
//
// Hook: `useLike(listingId)` returns {liked, pending, toggle, error}.
// Same shape as useSave, backed by the independent listing_like table.

'use client';

import { useCallback, useEffect, useState } from 'react';
import {
  listLikedListingIds,
  likeListing,
  unlikeListing,
} from '@/lib/db/likes';
import { getCurrentUserId } from '@/lib/db/auth-bridge';
import { DbNotProvisionedError } from '@/lib/db/types';

const BROADCAST_EVENT = 'im:like-changed';

interface LikeBroadcastDetail {
  listingId: string;
  liked: boolean;
}

export function useLike(listingId: string) {
  const [liked, setLiked] = useState<boolean>(false);
  const [pending, setPending] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);
  const [notConnected, setNotConnected] = useState(false);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      if (!getCurrentUserId()) return;
      try {
        const ids = await listLikedListingIds();
        if (!cancelled) setLiked(ids.includes(listingId));
      } catch (e) {
        if (e instanceof DbNotProvisionedError) {
          if (!cancelled) setNotConnected(true);
        }
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [listingId]);

  useEffect(() => {
    function onBroadcast(e: Event) {
      const ce = e as CustomEvent<LikeBroadcastDetail>;
      if (ce.detail?.listingId === listingId) setLiked(ce.detail.liked);
    }
    window.addEventListener(BROADCAST_EVENT, onBroadcast);
    return () => window.removeEventListener(BROADCAST_EVENT, onBroadcast);
  }, [listingId]);

  const toggle = useCallback(async () => {
    if (!getCurrentUserId()) {
      setError('SIGN_IN_REQUIRED');
      return;
    }
    const next = !liked;
    setPending(true);
    setError(null);
    setLiked(next);
    try {
      if (next) await likeListing(listingId);
      else await unlikeListing(listingId);
      window.dispatchEvent(
        new CustomEvent<LikeBroadcastDetail>(BROADCAST_EVENT, {
          detail: { listingId, liked: next },
        }),
      );
    } catch (e) {
      setLiked(!next);
      if (e instanceof DbNotProvisionedError) {
        setNotConnected(true);
        setError('NOT_CONNECTED');
      } else {
        setError(e instanceof Error ? e.message : 'Like failed');
      }
    } finally {
      setPending(false);
    }
  }, [listingId, liked]);

  return { liked, pending, toggle, error, notConnected };
}
