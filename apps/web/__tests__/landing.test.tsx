import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen } from '@testing-library/react';
import { LandingHero } from '@/components/landing/hero';

// LandingHero is an async server component that reads the active locale
// from a cookie via next/headers. In the vitest DOM environment there is
// no request scope, so we mock the server-only module to force the
// English fallback used by every unit test.
vi.mock('next/headers', () => ({
  cookies: async () => ({
    get: (_name: string) => undefined,
  }),
}));

async function renderHero() {
  const node = await LandingHero();
  render(node);
}

describe('LandingHero', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('renders the INDONESIA headline', async () => {
    await renderHero();
    expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent(/INDONESIA/i);
  });

  it('includes the 17,000+ islands claim and Fingertips tagline in the badge', async () => {
    await renderHero();
    expect(screen.getByText(/17,000\+/)).toBeInTheDocument();
    expect(screen.getByText(/At Your Fingertips/i)).toBeInTheDocument();
  });

  it('does not render the removed start-your-search CTA', async () => {
    await renderHero();
    expect(screen.queryByRole('link', { name: /start your search/i })).toBeNull();
  });
});
