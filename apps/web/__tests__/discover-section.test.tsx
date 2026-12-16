/**
 * DiscoverSection — behaviour tests for the landing-page tabs.
 *
 * Covers the owner-sealed rules (2026-12-16):
 *   - Products is the default tab.
 *   - Auto-cycle alternates every 8 seconds before any manual selection.
 *   - Clicking a tab is a MANUAL selection and latches the tab for the
 *     rest of the page session (auto-cycle halts).
 *   - Hover / keyboard focus / touch pause auto-cycle TEMPORARILY and
 *     resume it when the interaction ends.
 *   - `prefers-reduced-motion` disables auto-cycle entirely.
 *   - Explore link target + label match the active tab.
 */

import {
  describe,
  it,
  expect,
  vi,
  beforeEach,
  afterEach,
} from 'vitest';
import { act, fireEvent, render, screen } from '@testing-library/react';
import { DiscoverSection } from '@/components/landing/discover-section';
import type { DiscoverCarouselItem } from '@/components/landing/discover-carousel';

const productItems: ReadonlyArray<DiscoverCarouselItem> = [
  {
    label: 'PROD 1',
    href: '/find-products/p1',
    tint: 'from-slate-800/80 to-slate-600/60',
    imageUrl: null,
    priceText: '£1',
  },
  {
    label: 'PROD 2',
    href: '/find-products/p2',
    tint: 'from-slate-800/80 to-slate-600/60',
    imageUrl: null,
    priceText: '£2',
  },
];

const factoryItems: ReadonlyArray<DiscoverCarouselItem> = [
  {
    label: 'Supplier No. 001',
    href: '/factories/f1',
    tint: 'from-slate-700/80 to-slate-900/70',
    imageUrl: null,
    priceText: 'Furniture',
  },
];

/**
 * jsdom does not ship `window.matchMedia`. Each test installs a fresh
 * stub so the reduced-motion branch can be exercised independently.
 */
function stubMatchMedia(prefersReducedMotion: boolean) {
  window.matchMedia = vi.fn().mockImplementation((query: string) => ({
    matches: query.includes('reduce') ? prefersReducedMotion : false,
    media: query,
    onchange: null,
    addListener: vi.fn(),
    removeListener: vi.fn(),
    addEventListener: vi.fn(),
    removeEventListener: vi.fn(),
    dispatchEvent: vi.fn(),
  }));
}

/** Short aliases that read naturally in assertions. */
const getProductsTab = () =>
  screen.getByRole('tab', { name: /Discover Products/i });
const getFactoriesTab = () =>
  screen.getByRole('tab', { name: /Discover Factories/i });

describe('DiscoverSection', () => {
  beforeEach(() => {
    // Opt into fake timers for every test so the 8s setInterval is
    // controllable. Tests that don't need to advance time simply
    // don't call advanceTimersByTime.
    vi.useFakeTimers();
    stubMatchMedia(false);
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it('defaults to the Products tab with the matching Explore link', () => {
    render(
      <DiscoverSection
        productItems={productItems}
        factoryItems={factoryItems}
      />,
    );
    expect(getProductsTab()).toHaveAttribute('aria-selected', 'true');
    expect(getFactoriesTab()).toHaveAttribute('aria-selected', 'false');
    expect(
      screen.getByRole('link', { name: /EXPLORE ALL PRODUCTS/i }),
    ).toHaveAttribute('href', '/find-products');
  });

  it('auto-switches to Factories after 8 seconds when no manual selection has been made', () => {
    render(
      <DiscoverSection
        productItems={productItems}
        factoryItems={factoryItems}
      />,
    );
    expect(getProductsTab()).toHaveAttribute('aria-selected', 'true');
    act(() => {
      vi.advanceTimersByTime(8000);
    });
    expect(getFactoriesTab()).toHaveAttribute('aria-selected', 'true');
    // And back again after another 8s — proving it's a true cycle.
    act(() => {
      vi.advanceTimersByTime(8000);
    });
    expect(getProductsTab()).toHaveAttribute('aria-selected', 'true');
  });

  it('does NOT switch earlier than 8 seconds', () => {
    render(
      <DiscoverSection
        productItems={productItems}
        factoryItems={factoryItems}
      />,
    );
    act(() => {
      vi.advanceTimersByTime(7999);
    });
    expect(getProductsTab()).toHaveAttribute('aria-selected', 'true');
  });

  it('latches a manual selection and halts auto-cycle for the page session', () => {
    render(
      <DiscoverSection
        productItems={productItems}
        factoryItems={factoryItems}
      />,
    );
    fireEvent.click(getFactoriesTab());
    expect(getFactoriesTab()).toHaveAttribute('aria-selected', 'true');
    // 60 seconds of ticks — would be seven auto-flips if latching failed.
    act(() => {
      vi.advanceTimersByTime(60_000);
    });
    expect(getFactoriesTab()).toHaveAttribute('aria-selected', 'true');
    expect(getProductsTab()).toHaveAttribute('aria-selected', 'false');
  });

  it('updates the Explore link target + label when the tab changes', () => {
    render(
      <DiscoverSection
        productItems={productItems}
        factoryItems={factoryItems}
      />,
    );
    fireEvent.click(getFactoriesTab());
    const factoriesLink = screen.getByRole('link', {
      name: /EXPLORE ALL FACTORIES/i,
    });
    expect(factoriesLink).toHaveAttribute('href', '/factories');
    fireEvent.click(getProductsTab());
    const productsLink = screen.getByRole('link', {
      name: /EXPLORE ALL PRODUCTS/i,
    });
    expect(productsLink).toHaveAttribute('href', '/find-products');
  });

  it('respects prefers-reduced-motion — auto-cycle never fires', () => {
    stubMatchMedia(true);
    render(
      <DiscoverSection
        productItems={productItems}
        factoryItems={factoryItems}
      />,
    );
    act(() => {
      vi.advanceTimersByTime(80_000);
    });
    expect(getProductsTab()).toHaveAttribute('aria-selected', 'true');
    expect(getFactoriesTab()).toHaveAttribute('aria-selected', 'false');
  });

  it('pointer enter pauses auto-cycle; pointer leave resumes it', () => {
    const { container } = render(
      <DiscoverSection
        productItems={productItems}
        factoryItems={factoryItems}
      />,
    );
    const region = container.firstChild as HTMLElement;

    // Enter → 8s hover window → still Products (pause held).
    fireEvent.pointerEnter(region);
    act(() => {
      vi.advanceTimersByTime(8000);
    });
    expect(getProductsTab()).toHaveAttribute('aria-selected', 'true');

    // Leave → 8s uninterrupted → first auto-flip to Factories.
    fireEvent.pointerLeave(region);
    act(() => {
      vi.advanceTimersByTime(8000);
    });
    expect(getFactoriesTab()).toHaveAttribute('aria-selected', 'true');
  });

  it('keyboard focus pauses auto-cycle; blur resumes it', () => {
    const { container } = render(
      <DiscoverSection
        productItems={productItems}
        factoryItems={factoryItems}
      />,
    );
    const region = container.firstChild as HTMLElement;

    // Focusing a tab (keyboard navigation) triggers onFocusCapture.
    // The focus event must bubble/capture up to the region, so we fire
    // it on the inner button where a keyboard user would land.
    fireEvent.focus(getProductsTab());
    act(() => {
      vi.advanceTimersByTime(8000);
    });
    expect(getProductsTab()).toHaveAttribute('aria-selected', 'true');

    // Blur with no relatedTarget inside the region → clears the pause.
    fireEvent.blur(getProductsTab(), { relatedTarget: null });
    // Confirm blur unwound the pause: advance the clock one more cycle.
    act(() => {
      // Forcibly re-apply region blur event in case fireEvent.blur above
      // did not bubble to the capture handler; use focusOut explicitly.
      fireEvent.focusOut(region, { relatedTarget: null });
      vi.advanceTimersByTime(8000);
    });
    expect(getFactoriesTab()).toHaveAttribute('aria-selected', 'true');
  });

  it('touch start pauses auto-cycle; touch end resumes it', () => {
    const { container } = render(
      <DiscoverSection
        productItems={productItems}
        factoryItems={factoryItems}
      />,
    );
    const region = container.firstChild as HTMLElement;

    fireEvent.touchStart(region);
    act(() => {
      vi.advanceTimersByTime(8000);
    });
    expect(getProductsTab()).toHaveAttribute('aria-selected', 'true');

    fireEvent.touchEnd(region);
    act(() => {
      vi.advanceTimersByTime(8000);
    });
    expect(getFactoriesTab()).toHaveAttribute('aria-selected', 'true');
  });

  it('renders the empty-state message when a tab has no items', () => {
    render(
      <DiscoverSection productItems={productItems} factoryItems={[]} />,
    );
    // With zero factory items, auto-cycle is skipped and the user can
    // still click to inspect the empty state.
    fireEvent.click(getFactoriesTab());
    expect(
      screen.getByText(/No factories published yet/i),
    ).toBeInTheDocument();
  });
});
