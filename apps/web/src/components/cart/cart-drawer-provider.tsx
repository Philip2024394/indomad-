'use client';

// src/components/cart/cart-drawer-provider.tsx
//
// Site-wide provider for the cart drawer open/close state.
// Lives at the root layout so HeaderCartPill and FloatingCartPill can
// open the drawer without prop-drilling.
//
// Also installs the cart-timer integration (empty↔non-empty transitions
// → start/clear timer; expiry → auto-clear cart) exactly once per mount.

import * as React from 'react';
import { installCartTimerIntegration } from '@/lib/im-cart/cart-timer';

type CartDrawerContextValue = {
  open: boolean;
  openCart: () => void;
  closeCart: () => void;
  toggleCart: () => void;
};

const CartDrawerContext = React.createContext<CartDrawerContextValue | null>(
  null,
);

export function CartDrawerProvider({ children }: { children: React.ReactNode }) {
  const [open, setOpen] = React.useState(false);

  // Install the cart timer wire-up once on mount. The integration is
  // idempotent inside the module so StrictMode's double-mount is safe.
  React.useEffect(() => {
    const cleanup = installCartTimerIntegration();
    return cleanup;
  }, []);

  // Body scroll lock while drawer open.
  React.useEffect(() => {
    if (typeof document === 'undefined') return;
    const prevOverflow = document.body.style.overflow;
    if (open) {
      document.body.style.overflow = 'hidden';
    }
    return () => {
      document.body.style.overflow = prevOverflow;
    };
  }, [open]);

  // Escape key closes the drawer.
  React.useEffect(() => {
    if (!open || typeof window === 'undefined') return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpen(false);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open]);

  const value = React.useMemo<CartDrawerContextValue>(
    () => ({
      open,
      openCart: () => setOpen(true),
      closeCart: () => setOpen(false),
      toggleCart: () => setOpen((v) => !v),
    }),
    [open],
  );

  return (
    <CartDrawerContext.Provider value={value}>
      {children}
    </CartDrawerContext.Provider>
  );
}

export function useCartDrawer(): CartDrawerContextValue {
  const ctx = React.useContext(CartDrawerContext);
  if (!ctx) {
    // Fallback when the provider isn't mounted — keeps components safe
    // in isolation (storybook / tests) and does not throw during SSR
    // when the context is unavailable.
    return {
      open: false,
      openCart: () => {},
      closeCart: () => {},
      toggleCart: () => {},
    };
  }
  return ctx;
}
