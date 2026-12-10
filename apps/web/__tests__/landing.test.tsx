import { describe, it, expect } from 'vitest';
import { render, screen } from '@testing-library/react';
import { LandingHero } from '@/components/landing/hero';

describe('LandingHero', () => {
  it('renders the INDONISEA headline', () => {
    render(<LandingHero />);
    expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent(/INDONISEA/i);
  });

  it('includes the 17,000+ islands claim in the badge', () => {
    render(<LandingHero />);
    expect(screen.getByText(/17,000\+/)).toBeInTheDocument();
    expect(screen.getByText(/A world of making/i)).toBeInTheDocument();
  });

  it('does not render the removed start-your-search CTA', () => {
    render(<LandingHero />);
    expect(screen.queryByRole('link', { name: /start your search/i })).toBeNull();
  });
});
