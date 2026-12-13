// apps/web/src/lib/listing-actions/use-save.ts
//
// Hook: `useSave(listingId)` returns {saved, pending, toggle, error}.
// Optimistic UI: the saved state flips immediately, reverts on error.
//
// Exception-L boundary (2026-12-13): writes go to the real
// listing_save table. If the DB is not yet provisioned, the hook
// falls back to a localStorage demo store so the buyer flow is
// exercisable on localhost. The fallback is clearly namespaced
// (`im_saves_v1`) and keyed per demo-account id; it is never
// presented as a live persistence guarantee.

'use client';

import { useCallback, useEffect, useState } from 'react';
import {
  listSavedListingIds,
  saveListing,
  unsaveListing,
} from '@/lib/db/saves';
import { getCurrentUserId } from '@/lib/db/auth-bridge';
import { DbNotProvisionedError } from '@/lib/db/types';
import {
  localListSaved,
  localSetSaved,
  subscribeSaves,
} from '@/lib/im-actions/local-store';

const BROADCAST_EVENT = 'im:save-changed';

interface SaveBroadcastDetail {
  listingId: string;
  saved: boolean;
}

export function useSave(listingId: string) {
  const [saved, setSaved] = useState<boolean>(false);
  const [pending, setPending] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);
  const [notConnected, setNotConnected] = useState(false);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      const uid = getCurrentUserId();
      if (!uid) return;
      try {
        const ids = await listSavedListingIds();
        if (!cancelled) setSaved(ids.includes(listingId));
      } catch (e) {
        if (e instanceof DbNotProvisionedError) {
          if (!cancelled) {
            setNotConnected(true);
            setSaved(localListSaved(uid).includes(listingId));
          }
        }
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [listingId]);

  // Cross-component sync (DB + local-store events both drive refresh).
  useEffect(() => {
    function onBroadcast(e: Event) {
      const ce = e as CustomEvent<SaveBroadcastDetail>;
      if (ce.detail?.listingId === listingId) setSaved(ce.detail.saved);
    }
    window.addEventListener(BROADCAST_EVENT, onBroadcast);
    const unsub = subscribeSaves(() => {
      const uid = getCurrentUserId();
      if (!uid) return;
      setSaved(localListSaved(uid).includes(listingId));
    });
    return () => {
      window.removeEventListener(BROADCAST_EVENT, onBroadcast);
      unsub();
    };
  }, [listingId]);

  const toggle = useCallback(async () => {
    const uid = getCurrentUserId();
    if (!uid) {
      setError('SIGN_IN_REQUIRED');
      return;
    }
    const next = !saved;
    setPending(true);
    setError(null);
    setSaved(next); // optimistic
    try {
      if (next) await saveListing(listingId);
      else await unsaveListing(listingId);
      window.dispatchEvent(
        new CustomEvent<SaveBroadcastDetail>(BROADCAST_EVENT, {
          detail: { listingId, saved: next },
        }),
      );
    } catch (e) {
      if (e instanceof DbNotProvisionedError) {
        // Demo fallback — write to localStorage and broadcast.
        setNotConnected(true);
        localSetSaved(uid, listingId, next);
        window.dispatchEvent(
          new CustomEvent<SaveBroadcastDetail>(BROADCAST_EVENT, {
            detail: { listingId, saved: next },
          }),
        );
      } else {
        setSaved(!next); // revert
        setError(e instanceof Error ? e.message : 'Save failed');
      }
    } finally {
      setPending(false);
    }
  }, [listingId, saved]);

  return { saved, pending, toggle, error, notConnected };
}
