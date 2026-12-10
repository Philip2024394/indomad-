import { describe, it, expect } from 'vitest';
import { render, screen } from '@testing-library/react';
import { LandingHero } from '@/components/landing/hero';
import { ValueProps } from '@/components/landing/value-props';

describe('LandingHero', () => {
  it('renders the Discover/Source/Buy headline', () => {
    render(<LandingHero />);
    expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent(/Discover/i);
    expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent(/Buy from Indonesia/i);
  });

  it('includes the 17,000+ islands claim', () => {
    render(<LandingHero />);
    expect(screen.getByText('17,000+')).toBeInTheDocument();
  });
});

describe('ValueProps', () => {
  it('lists the three value propositions', () => {
    render(<ValueProps />);
    expect(screen.getByText(/Human-researched sourcing/i)).toBeInTheDocument();
    expect(screen.getByText(/Pay only if you proceed/i)).toBeInTheDocument();
    expect(screen.getByText(/Indonesian makers, direct/i)).toBeInTheDocument();
  });
});
