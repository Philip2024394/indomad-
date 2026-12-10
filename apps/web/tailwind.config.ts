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
          // Search card palette — dark gray surface + light gray inputs.
          'card-dark': '#262626',
          'card-input': '#404040',
          'card-border': '#525252',
        },
      },
      fontFamily: {
        // Per Founder: Arial standard body, bold headers.
        sans: ['Arial', 'Helvetica', 'system-ui', 'sans-serif'],
        display: ['Arial', 'Helvetica', 'system-ui', 'sans-serif'],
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
