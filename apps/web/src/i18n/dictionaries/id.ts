/**
 * Bahasa Indonesia — DRAFT dictionary.
 *
 * Status in `../config.ts` is deliberately `draft`, NOT `available`,
 * because this translation has not yet been reviewed by a competent
 * Indonesian-language reviewer. The picker renders a "Translation in
 * progress" chip when this locale is selected so the visitor knows the
 * surface is still being perfected.
 *
 * Any key missing here falls back to the English equivalent at render
 * time (see `../translate.ts`). That means it is safe to grow this
 * dictionary gradually.
 */
import type { Dictionary } from './en';

export const id: Dictionary = {
  common: {
    brand: 'IndonesianMade',
    skipToMain: 'Lewati ke konten utama',
    openMenu: 'Buka menu',
    closeMenu: 'Tutup menu',
    languageMenu: 'Bahasa',
    chooseLanguage: 'Pilih bahasa Anda',
    statusAvailable: 'Tersedia',
    statusDraft: 'Terjemahan sedang berlangsung',
    statusComingSoon: 'Segera hadir',
    pendingVerification: 'Menunggu verifikasi',
  },

  nav: {
    home:                 { label: 'Beranda',              description: 'Halaman utama IndonesianMade.' },
    whoWeAre:             { label: 'Tentang Kami',         description: 'Orang-orang di balik IndonesianMade.' },
    ourExpertise:         { label: 'Keahlian Kami',        description: 'Keahlian spesialis dan tim profesional.' },
    whoWeServe:           { label: 'Siapa Kami Layani',    description: 'Pembeli pertama hingga importir kontainer penuh.' },
    services:             { label: 'Layanan',              description: 'Perjalanan sumber daya, langkah demi langkah.' },
    suppliers:            { label: 'Pemasok',              description: 'Direktori pemasok dan pendaftaran.' },
    secureTrade:          { label: 'Perdagangan Aman',     description: 'Perwakilan, proses dan transparansi.' },
    worldDelivery:        { label: 'Pengiriman Dunia',     description: 'Pengiriman internasional dari Indonesia.' },
    containerSupervision: { label: 'Pengawasan Kontainer', description: 'Pemeriksaan dan pengawasan muatan standar Eropa.' },
    requestQuote:         { label: 'Minta Penawaran',      description: 'Beri tahu kebutuhan Anda. Kami menyiapkan penawaran untuk Anda.' },
  },

  footerNav: {
    findProducts:     'Cari Produk',
    connectSuppliers: 'Hubungi Pemasok',
    secureTrade:      'Perdagangan Aman',
    worldDelivery:    'Pengiriman Dunia',
  },

  drawer: {
    footerNote:
      'IndonesianMade mengoordinasikan sumber daya internasional, perwakilan perdagangan, pengiriman dan pengawasan kontainer. Layanan yang dipublikasikan mencerminkan apa yang dapat kami sediakan saat ini — tidak lebih.',
  },

  hero: {
    indonesia: 'INDONESIA',
    gateway: 'Gerbang Sumber Daya Global Anda',
    discover: 'Temukan. Dapatkan. Beli dari Indonesia.',
    lead:
      'Beri tahu kami apa yang Anda cari. Kami menelusuri seluruh Indonesia untuk membantu Anda menemukan produsen, pemasok dan produk yang sesuai dengan kebutuhan Anda.',
    badgeLine1: 'INDONESIA · 17.000+',
    badgeLine2: 'Pulau',
    badgeLine3: 'Dunia pembuatan',
  },

  metadata: {
    siteTitle: 'IndonesianMade — Temukan. Dapatkan. Beli dari Indonesia.',
    siteDescription:
      'Platform sumber daya Indonesia yang mengutamakan pembeli. Temukan produsen, pemasok dan pabrikan Indonesia yang terverifikasi.',
  },
};
