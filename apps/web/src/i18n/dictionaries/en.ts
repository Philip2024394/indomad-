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
    factories:            { label: 'Factories',            description: 'Indonesian factories and manufacturing workshops.' },
    property:             { label: 'Property',             description: 'Indonesian commercial, industrial and residential property.' },
    account:              { label: 'My Account',           description: 'Buyer and seller account — switchable roles.' },
    registerBuyer:        { label: 'Register — BUY',       description: 'Create a buyer account to save and enquire.' },
    registerSeller:       { label: 'Register — SELL',      description: 'List products, a factory, or property.' },
    requestQuote:         { label: 'Request a Quote',      description: 'Tell us what you need. We prepare a quotation for you.' },
    dropshipping:         { label: 'Dropshipping',         description: 'Direct-to-customer delivery for eligible Indonesian products.' },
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
    sections: {
      discover: 'Discover',
      sourceAndServices: 'Source & Services',
      yourAccount: 'Your Account',
      myDashboard: 'My Dashboard',
      buyer: 'Buyer',
      seller: 'Seller',
      marketplace: 'Marketplace',
      services: 'Services',
    },
    account: {
      signedInAs: 'Signed in as',
      switchRole: 'Switch role',
      signOut: 'Sign out',
      signIn: 'Sign in / Register',
    },
    dashboard: {
      findProducts: 'Browse Products',
      factories: 'Browse Factories',
      property: 'Browse Property',
      saved: 'Saved listings',
      liked: 'Liked listings',
      enquiries: 'My enquiries',
      profile: 'Profile',
      settings: 'Settings',
      notifications: 'Notifications',
      myListings: 'My listings',
      incomingEnquiries: 'Enquiries received',
      business: 'Business profile',
      verification: 'Identity verification',
    },
  },

  hero: {
    indonesia: 'INDONESIA',
    gateway: 'Your Global Sourcing Gateway',
    discover: 'Discover. Source. Buy from Indonesia.',
    lead:
      'Tell us what you are looking for. We search across Indonesia to help you discover manufacturers, suppliers and products that match your requirements.',
    badgeLine1: 'INDONESIA · 17,000+ Islands',
    badgeLine2: 'At Your Fingertips',
  },

  /**
   * Three commercial directions — Blueprint §44.
   *
   * Direction 3 (`directory`) is PROPOSED and MUST NOT be presented as
   * purchasable. The proposedNotice copy here is reinforcing — the
   * component also enforces: no buy button, no checkout, no fulfilment
   * workflow. Changing the commercial status is a blueprint decision,
   * not an i18n change.
   */
  directions: {
    eyebrow: 'How you can work with us',
    heading: 'Three ways to source from Indonesia',
    intro:
      'Choose the engagement that matches how you want to work with us. Two options are available now. A third is listed as a commercial proposal for transparency and is not yet on sale.',
    statusSealed: 'Available',
    statusProposed: 'Proposed',
    proposedOnlyLabel: 'Proposed only:',
    priceLabelFee: 'Fee',
    priceLabelFees: 'Fees',
    priceLabelProposed: 'Proposed price',
    free: {
      number: '01',
      tag: 'Free',
      name: 'Free HQ-Administered Research',
      priceLines: [
        '£0 up front',
        '15% success fee only if you order from an introduced supplier',
      ],
      bestFor:
        'Best for buyers testing the Indonesian market before committing budget to paid research.',
      description:
        'A researcher at IndonesianMade HQ investigates your brief, identifies candidate suppliers across Indonesia, and introduces the ones you approve. The 15% success fee applies only if you place an order with a supplier IndonesianMade introduced, within a twelve-month attribution window from that introduction.',
      points: [
        'Human-researched. No scraping, no fabricated factory records.',
        'Capacity-gated — briefs are accepted as HQ bandwidth allows.',
        'Supplier contact released only with your explicit consent per introduction.',
        'Twelve-month attribution window per supplier introduced.',
        'Service recovery handled with credits only. No cash refunds.',
      ],
      ctaLabel: 'Submit a brief',
    },
    paid: {
      number: '02',
      tag: 'Paid',
      name: 'Paid Professional Services',
      priceLines: [
        '£120  — one related product',
        '£180  — two related products',
        '£250  — three related products',
        '£400+ — bespoke, four to ten unrelated or complex products',
      ],
      bestFor:
        'Best for buyers with a defined brief who want prioritised research and a fixed, no-success-fee engagement.',
      description:
        'Fixed-fee professional sourcing. The fee covers brief intake, supplier research, shortlist preparation, and the introductions — it does not cover samples, production, shipping or quality supervision. Those are separate services. Scope, deliverable and timeline are agreed in writing before any work starts.',
      points: [
        'Priority queue — not capacity-gated like the free tier.',
        'Fixed fee. No additional success fee.',
        'Related products share a category or production route.',
        'Bespoke covers complex, mixed or unrelated product briefs.',
        'Deliverable shape agreed in writing before work starts.',
      ],
      ctaLabel: 'Request a quotation',
    },
    directory: {
      number: '03',
      tag: 'Proposed',
      name: 'Factory Directory Findings',
      priceLines: ['$9.99 — PROPOSED, subject to change'],
      bestFor:
        'Would be best for buyers who just want a lead to investigate themselves, with no HQ-managed introduction.',
      description:
        'A proposed low-cost tier that would deliver a short list of candidate factories matching a buyer brief — raw research output, without HQ handling the supplier introduction. Pricing, deliverable shape and consent handling are all still under commercial review. This tier is not on sale.',
      points: [
        'PROPOSED only — no live order flow for this tier.',
        'Would not include HQ-managed introduction.',
        'Scope, deliverable and consent model still being decided.',
        'Shown here for transparency about the commercial roadmap, not as a product on sale.',
      ],
      proposedNotice:
        'This option is PROPOSED and not yet available. Pricing, deliverable shape and consent handling are under review. No orders are accepted for this tier.',
    },
  },

  threeChoice: {
    eyebrow: 'How you can work with us',
    heading: 'Three ways to source from Indonesia',
    intro:
      'Two engagements are available today. A third is listed as a commercial proposal for transparency and is not yet on sale.',
    statusProposed: 'Proposed',
    ctaSealed: 'Learn more',
    ctaProposed: 'See proposed tier',
    free: {
      name: 'Free HQ Research',
      summary:
        '£0 up front. 15% success fee only if you order from an introduced supplier.',
    },
    paid: {
      name: 'Paid Professional Services',
      summary: 'Fixed fee from £120. Prioritised research, no success fee.',
    },
    directory: {
      name: 'Factory Directory Findings',
      summary:
        'A proposed low-cost tier. Under commercial review — not yet available.',
    },
  },

  requestQuotation: {
    continuingFromLabel: 'Continuing from',
    continuingFromFree: 'Free HQ Research',
    continuingFromPaid: 'Paid Professional Services',
    continuingFromHelper:
      'We have noted which direction you are enquiring from. You can adjust the service selection below if your brief covers more than one area.',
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
