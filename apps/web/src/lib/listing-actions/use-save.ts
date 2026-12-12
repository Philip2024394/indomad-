// apps/web/src/lib/listing-actions/use-save.ts
//
// Hook: `useSave(listingId)` returns {saved, pending, toggle, error}.
// Optimistic UI: the saved state flips immediately, reverts on error.
//
// Exception-L boundary (2026-12-13): writes go to the real
// listing_save table. If the DB is not yet provisioned, `toggle()`
// surfaces a DbNotProvisionedError which the UI translates into a
// "Saves aren't connected yet" toast — never a silent no-op.

'use client';

import { useCallback, useEffect, useState } from 'react';
import {
  listSavedListingIds,
  saveListing,
  unsaveListing,
} from '@/lib/db/saves';
import { getCurrentUserId } from '@/lib/db/auth-bridge';
import { DbNotProvisionedError } from '@/lib/db/types';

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

  // Initial fetch: resolve saved state for this user. When no user,
  // saved stays false.
  useEffect(() => {
    let cancelled = false;
    (async () => {
      if (!getCurrentUserId()) return;
      try {
        const ids = await listSavedListingIds();
        if (!cancelled) setSaved(ids.includes(listingId));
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

  // Cross-component sync: if another SaveButton on the same page toggles
  // the state, this hook mirrors it without a round-trip.
  useEffect(() => {
    function onBroadcast(e: Event) {
      const ce = e as CustomEvent<SaveBroadcastDetail>;
      if (ce.detail?.listingId === listingId) setSaved(ce.detail.saved);
    }
    window.addEventListener(BROADCAST_EVENT, onBroadcast);
    return () => window.removeEventListener(BROADCAST_EVENT, onBroadcast);
  }, [listingId]);

  const toggle = useCallback(async () => {
    if (!getCurrentUserId()) {
      // Caller handles the auth gate — hook just reports.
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
      setSaved(!next); // revert
      if (e instanceof DbNotProvisionedError) {
        setNotConnected(true);
        setError('NOT_CONNECTED');
      } else {
        setError(e instanceof Error ? e.message : 'Save failed');
      }
    } finally {
      setPending(false);
    }
  }, [listingId, saved]);

  return { saved, pending, toggle, error, notConnected };
}
