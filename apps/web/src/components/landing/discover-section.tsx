'use client';

// src/components/landing/discover-section.tsx
//
// Landing-page "Discover" section wrapping the DiscoverCarousel with a
// two-tab control (Products / Factories). Owner direction 2026-12-16:
//
//   - Default tab = Products.
//   - Auto-alternate between Products and Factories every 8 seconds.
//   - Clicking either pill is a MANUAL selection and permanently halts
//     auto-rotation for the remainder of the page session (reload = reset).
//   - Hovering, keyboard-focusing or touching the section pauses the
//     auto-rotation TEMPORARILY while the interaction lasts, but does not
//     kill it the way a manual click does.
//   - `prefers-reduced-motion` disables auto-rotation entirely.
//   - Each tab has its own carousel, its own "Explore all" link and its
//     own cards. The underlying DiscoverCarousel is remounted on tab
//     change (via `key={activeTab}`) so the inner 25 px/sec drift resets
//     cleanly — avoids leaking Products scroll position into Factories.

import { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { ArrowRight } from 'lucide-react';
import {
  DiscoverCarousel,
  type DiscoverCarouselItem,
} from './discover-carousel';

export type DiscoverTab = 'products' | 'factories';

const AUTO_SWITCH_MS = 8000;

export interface DiscoverSectionProps {
  readonly productItems: ReadonlyArray<DiscoverCarouselItem>;
  readonly factoryItems: ReadonlyArray<DiscoverCarouselItem>;
}

export function DiscoverSection({
  productItems,
  factoryItems,
}: DiscoverSectionProps) {
  const [activeTab, setActiveTab] = useState<DiscoverTab>('products');
  // `manuallyChosen` latches true the first time the user clicks a pill.
  // Once latched, auto-rotation stops for the rest of the page session.
  const [manuallyChosen, setManuallyChosen] = useState(false);
  // `interactionPause` is a transient flag (hover / focus / touch). Unlike
  // `manuallyChosen`, this resets when the interaction ends.
  const [interactionPause, setInteractionPause] = useState(false);
  const regionRef = useRef<HTMLDivElement | null>(null);

  // Auto-rotation effect. Runs only when:
  //   - the user hasn't manually picked a tab, AND
  //   - no transient interaction pause is active, AND
  //   - the user hasn't asked for reduced motion.
  useEffect(() => {
    if (manuallyChosen) return;
    if (interactionPause) return;
    if (factoryItems.length === 0) return; // nothing to alternate TO

    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    if (prefersReduced) return;

    const id = window.setInterval(() => {
      setActiveTab((prev) => (prev === 'products' ? 'factories' : 'products'));
    }, AUTO_SWITCH_MS);
    return () => window.clearInterval(id);
  }, [manuallyChosen, interactionPause, factoryItems.length]);

  const pickTab = (next: DiscoverTab) => {
    setActiveTab(next);
    setManuallyChosen(true);
  };

  const activeItems =
    activeTab === 'products' ? productItems : factoryItems;
  const exploreHref =
    activeTab === 'products' ? '/find-products' : '/factories';
  const exploreLabel =
    activeTab === 'products' ? 'EXPLORE ALL PRODUCTS' : 'EXPLORE ALL FACTORIES';

  return (
    <div
      ref={regionRef}
      onPointerEnter={() => setInteractionPause(true)}
      onPointerLeave={() => setInteractionPause(false)}
      onFocusCapture={() => setInteractionPause(true)}
      onBlurCapture={(e) => {
        // Only clear if focus actually leaves the region.
        if (
          regionRef.current &&
          !regionRef.current.contains(e.relatedTarget as Node | null)
        ) {
          setInteractionPause(false);
        }
      }}
      onTouchStart={() => setInteractionPause(true)}
      onTouchEnd={() => setInteractionPause(false)}
    >
      {/* Section header + tab pills + explore link. */}
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div className="min-w-0">
          <h2 className="text-sm font-semibold text-white sm:text-xl">
            <span className="border-l-4 border-brand-gold pl-2 sm:pl-3">
              Discover
            </span>
          </h2>
          <div
            role="tablist"
            aria-label="Discover category"
            className="mt-2 flex items-center gap-1.5 sm:gap-2"
          >
            <TabPill
              active={activeTab === 'products'}
              onClick={() => pickTab('products')}
              controls="discover-panel-products"
              id="discover-tab-products"
            >
              Discover Products
            </TabPill>
            <TabPill
              active={activeTab === 'factories'}
              onClick={() => pickTab('factories')}
              controls="discover-panel-factories"
              id="discover-tab-factories"
            >
              Discover Factories
            </TabPill>
          </div>
        </div>
        <Link
          href={exploreHref}
          className="inline-flex items-center gap-1 text-[10px] font-semibold tracking-wider text-brand-gold hover:text-brand-gold-deep sm:text-sm"
        >
          {exploreLabel} <ArrowRight className="h-3 w-3 sm:h-4 sm:w-4" />
        </Link>
      </div>

      {/* Carousel panel. We keep both panels mounted conceptually by
          flipping `role="tabpanel"` but only render the active items so
          we don't ship two full scroll rows. The `key` resets drift state
          cleanly between tabs. A fade keeps the transition from feeling
          like an abrupt swap (owner direction "subtle transition, not an
          abrupt content replacement"). */}
      <div
        role="tabpanel"
        id={
          activeTab === 'products'
            ? 'discover-panel-products'
            : 'discover-panel-factories'
        }
        aria-labelledby={
          activeTab === 'products'
            ? 'discover-tab-products'
            : 'discover-tab-factories'
        }
        className="animate-[im-discover-fade_240ms_ease-out] motion-reduce:animate-none"
        key={activeTab}
      >
        {activeItems.length === 0 ? (
          <EmptyPanel tab={activeTab} />
        ) : (
          <DiscoverCarousel items={activeItems} />
        )}
      </div>

      <style>{`
        @keyframes im-discover-fade {
          from { opacity: 0.35; transform: translateY(2px); }
          to   { opacity: 1;    transform: translateY(0);   }
        }
      `}</style>
    </div>
  );
}

function TabPill(props: {
  readonly active: boolean;
  readonly onClick: () => void;
  readonly controls: string;
  readonly id: string;
  readonly children: React.ReactNode;
}) {
  const { active, onClick, controls, id, children } = props;
  return (
    <button
      type="button"
      role="tab"
      id={id}
      aria-controls={controls}
      aria-selected={active}
      onClick={onClick}
      className={
        active
          ? 'inline-flex items-center rounded-full bg-brand-gold px-3 py-1.5 text-[10px] font-black uppercase tracking-wide text-brand-navy transition sm:px-4 sm:text-xs'
          : 'inline-flex items-center rounded-full border border-brand-gold/40 bg-transparent px-3 py-1.5 text-[10px] font-semibold uppercase tracking-wide text-white/85 transition hover:border-brand-gold hover:text-white focus:outline-none focus:ring-2 focus:ring-brand-gold sm:px-4 sm:text-xs'
      }
    >
      {children}
    </button>
  );
}

function EmptyPanel({ tab }: { readonly tab: DiscoverTab }) {
  const message =
    tab === 'products'
      ? 'No products published yet. Check back soon.'
      : 'No factories published yet. Check back soon.';
  return (
    <div className="mt-4 rounded-md border border-white/10 bg-white/5 p-4 text-center text-xs text-white/70 sm:mt-6 sm:text-sm">
      {message}
    </div>
  );
}
