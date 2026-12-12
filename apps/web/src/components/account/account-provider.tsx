'use client';

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react';
import { readAccount, writeAccount } from '@/lib/im-account/store';
import type { ImAccount, ImAccountRole } from '@/lib/im-account/types';

type AccountContextShape = {
  account: ImAccount | null;
  refresh: () => void;
  setActiveRole: (role: ImAccountRole) => void;
  signOut: () => void;
};

const AccountContext = createContext<AccountContextShape | null>(null);

export function AccountProvider({ children }: { children: ReactNode }) {
  const [account, setAccount] = useState<ImAccount | null>(null);

  const refresh = useCallback(() => {
    setAccount(readAccount());
  }, []);

  useEffect(() => {
    refresh();
    // Sync across tabs — a demo convenience; production uses Supabase realtime.
    const onStorage = (e: StorageEvent) => {
      if (e.key === 'im_account_demo_v1') refresh();
    };
    window.addEventListener('storage', onStorage);
    return () => window.removeEventListener('storage', onStorage);
  }, [refresh]);

  const setActiveRole = useCallback(
    (role: ImAccountRole) => {
      setAccount((a) => {
        if (!a || !a.roles.includes(role)) return a;
        const next: ImAccount = { ...a, active_role: role };
        writeAccount(next);
        return next;
      });
    },
    [],
  );

  const signOut = useCallback(() => {
    writeAccount(null);
    setAccount(null);
  }, []);

  const value = useMemo<AccountContextShape>(
    () => ({ account, refresh, setActiveRole, signOut }),
    [account, refresh, setActiveRole, signOut],
  );

  return <AccountContext.Provider value={value}>{children}</AccountContext.Provider>;
}

export function useAccount(): AccountContextShape {
  const ctx = useContext(AccountContext);
  if (!ctx) {
    throw new Error('useAccount must be used inside <AccountProvider>');
  }
  return ctx;
}
