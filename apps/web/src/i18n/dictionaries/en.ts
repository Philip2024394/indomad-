/**
 * English — source-of-truth dictionary.
 *
 * The declared `Dictionary` type below widens every leaf to `string` so
 * other languages can supply their own translations without TypeScript
 * narrowing the English literal. The *shape* is still enforced.
 *
 * Every other dictionary is validated against the shape of THIS object
 * (see `./index.ts`). Keys missing in another language fall back here.
 *
 * Scope note (Phase 1): chrome + hero + picker UI only. Deep body
 * paragraphs on service pages remain in English with a dev-mode
 * missing-key warning when a translation is requested. Expanding the
 * scope to full page bodies is a separate, reviewable change.
 */
export const en = {
  common: {
    brand: 'IndonesianMade',
    skipToMain: 'Skip to main content',
    openMenu: 'Open menu',
    closeMenu: 'Close menu',
    languageMenu: 'Language',
    chooseLanguage: 'Choose your language',
    statusAvailable: 'Available',
    statusDraft: 'Translation in progress',
    statusComingSoon: 'Coming soon',
    pendingVerification: 'Pending verification',
  },

  nav: {
    home:                 { label: 'Home',                 description: 'IndonesianMade landing page.' },
    whoWeAre:             { label: 'Who We Are',           description: 'The people behind IndonesianMade.' },
    ourExpertise:         { label: 'Our Expertise',        description: 'Specialist expertise and professional team.' },
    whoWeServe:           { label: 'Who We Serve',         description: 'First-time buyers to full-container importers.' },
    services:             { label: 'Services',             description: 'The sourcing journey, step by step.' },
    suppliers:            { label: 'Suppliers',            description: 'Supplier directory and registration.' },
    secureTrade:          { label: 'Secure Trade',         description: 'Representation, process and transparency.' },
    worldDelivery:        { label: 'World Delivery',       description: 'International delivery from Indonesia.' },
    containerSupervision: { label: 'Container Supervision',description: 'European-standard inspection and loading supervision.' },
    requestQuote:         { label: 'Request a Quote',      description: 'Tell us what you need. We prepare a quotation for you.' },
  },

  footerNav: {
    findProducts:     'Find Products',
    connectSuppliers: 'Connect Suppliers',
    secureTrade:      'Secure Trade',
    worldDelivery:    'World Delivery',
  },

  drawer: {
    footerNote:
      'IndonesianMade coordinates international sourcing, trade representation, delivery and container supervision. Published services reflect what can currently be provided — nothing more.',
  },

  hero: {
    indonesia: 'INDONESIA',
    gateway: 'Your Global Sourcing Gateway',
    discover: 'Discover. Source. Buy from Indonesia.',
    lead:
      'Tell us what you are looking for. We search across Indonesia to help you discover manufacturers, suppliers and products that match your requirements.',
    badgeLine1: 'INDONESIA · 17,000+',
    badgeLine2: 'Islands',
    badgeLine3: 'A world of making',
  },

  metadata: {
    siteTitle: 'IndonesianMade — Discover. Source. Buy from Indonesia.',
    siteDescription:
      'Buyer-first Indonesian sourcing platform. Discover verified Indonesian makers, suppliers and manufacturers.',
  },
};

export type Dictionary = typeof en;
