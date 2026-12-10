import type { Config } from 'tailwindcss';

const config: Config = {
  content: ['./src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: {
        // §H design tokens — placeholders until brand signoff.
        brand: {
          gold: '#F4C842',
          'gold-deep': '#D4A017',
          navy: '#0B1220',
          'navy-card': '#1A2234',
          cream: '#FAF6EC',
        },
      },
      fontFamily: {
        sans: ['var(--font-geist-sans)', 'system-ui', 'sans-serif'],
        display: ['var(--font-display)', 'serif'],
      },
      maxWidth: {
        container: '28rem', // Mobile-first; override at md+.
      },
      aspectRatio: {
        hero: '3 / 4',
      },
    },
  },
  plugins: [],
};

export default config;
