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

  pages: {
    home: {
      title: 'IndonesianMade — Discover. Source. Buy from Indonesia.',
      description:
        'Buyer-first Indonesian sourcing organisation. We search across Indonesia to help international buyers discover manufacturers, suppliers and products that match their requirements.',
    },
    whoWeAre: {
      title: 'Who We Are · The People Behind IndonesianMade',
      description:
        'The people behind IndonesianMade. European manufacturing background, more than 15 years of practical experience and local Indonesian representation. Accountability for every order.',
    },
    ourExpertise: {
      title: 'Our Expertise & Professional Team · IndonesianMade',
      description:
        'Specialist Indonesian sourcing expertise across textiles, leather, joinery and furniture, OEM packaging, freight forwarding, supplier evaluation and independent quality inspection.',
    },
    whoWeServe: {
      title: 'Who We Serve · First-time Buyers to Full-container Importers · IndonesianMade',
      description:
        'IndonesianMade serves first-time international buyers, growing brands, repeat importers and full-container buyers. Clear process, transparent coordination, no surprise fees.',
    },
    services: {
      title: 'Services · The Indonesian Sourcing Journey, Step by Step · IndonesianMade',
      description:
        'How IndonesianMade coordinates the Indonesian sourcing journey — brief, research, shortlist, sampling, production, quality supervision and shipment — step by step.',
    },
    findProducts: {
      title: 'Find Products in Indonesia · Specialist Product Discovery · IndonesianMade',
      description:
        'Tell IndonesianMade what you are sourcing. We search across Indonesia for manufacturers and suppliers that can meet your specification, quantity and delivery requirements.',
    },
    connectSuppliers: {
      title: 'Connect with Indonesian Suppliers · Supplier Introductions · IndonesianMade',
      description:
        'How IndonesianMade introduces international buyers to Indonesian suppliers. Consent-gated supplier contact release, honest representation and in-country coordination.',
    },
    suppliers: {
      title: 'Indonesian Suppliers · Directory & Registration · IndonesianMade',
      description:
        'Indonesian supplier directory and registration. Manufacturers and workshops across Indonesia that want to be considered for buyer briefs coordinated by IndonesianMade.',
    },
    secureTrade: {
      title: 'Secure Trade · Representation, Process & Transparency · IndonesianMade',
      description:
        'How IndonesianMade protects international buyers trading with Indonesia: representation on the ground, transparent process, responsible handling of every order.',
    },
    globalDelivery: {
      title: 'Global Delivery · International Shipping from Indonesia · IndonesianMade',
      description:
        'International delivery from Indonesia coordinated by IndonesianMade. Sea freight, air freight and courier options across every major buyer market.',
    },
    containerSupervision: {
      title: 'Container Supervision · European-standard Loading Inspection · IndonesianMade',
      description:
        'IndonesianMade container supervision: European-standard inspection, loading supervision, documented reports and three-status outcome for every container.',
    },
    requestQuotation: {
      title: 'Request a Personalised Quotation · IndonesianMade',
      description:
        'Tell IndonesianMade what you are sourcing from Indonesia. We prepare a personalised quotation covering research, coordination, delivery and container supervision.',
    },
  },
};

export type Dictionary = typeof en;
