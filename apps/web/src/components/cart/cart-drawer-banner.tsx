'use client';

// src/components/cart/cart-drawer-banner.tsx
//
// Horizontal banner strip rendered under the drawer header. Points at a
// static asset at `/cart-drawer-banner.jpg` — if the owner has not yet
// placed a banner there the <img> onError handler hides the element so
// the drawer degrades to just the items list rather than showing a
// broken-image icon. Honest fallback: no invented photo.

import * as React from 'react';

export function CartDrawerBanner() {
  const [hidden, setHidden] = React.useState(false);
  if (hidden) return null;

  return (
    <div
      data-im-cart-drawer-banner
      className="relative w-full overflow-hidden"
      style={{ aspectRatio: '16 / 5' }}
    >
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src="/cart-drawer-banner.jpg"
        alt=""
        aria-hidden="true"
        onError={() => setHidden(true)}
        className="h-full w-full object-cover"
      />
    </div>
  );
}
