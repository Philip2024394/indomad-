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

  // DRAFT translations — fall back to English until approved by a
  // competent Indonesian reviewer. Any key missing here falls back to
  // English at render time via `createTranslator`.
  pages: {
    home: {
      title: 'IndonesianMade — Temukan. Dapatkan. Beli dari Indonesia.',
      description:
        'Organisasi sumber daya Indonesia yang mengutamakan pembeli. Kami menelusuri seluruh Indonesia untuk membantu pembeli internasional menemukan produsen, pemasok dan produk yang sesuai kebutuhan.',
    },
    whoWeAre: {
      title: 'Tentang Kami · Orang-orang di Balik IndonesianMade',
      description:
        'Orang-orang di balik IndonesianMade. Latar belakang manufaktur Eropa, lebih dari 15 tahun pengalaman praktis dan perwakilan lokal Indonesia. Tanggung jawab untuk setiap pesanan.',
    },
    ourExpertise: {
      title: 'Keahlian Kami & Tim Profesional · IndonesianMade',
      description:
        'Keahlian spesialis sumber daya Indonesia untuk tekstil, kulit, kerajinan kayu dan furnitur, pengemasan OEM, forwarder, evaluasi pemasok dan pemeriksaan kualitas independen.',
    },
    whoWeServe: {
      title: 'Siapa Kami Layani · Pembeli Pertama hingga Importir Kontainer Penuh · IndonesianMade',
      description:
        'IndonesianMade melayani pembeli internasional pertama kali, merek yang berkembang, importir berulang dan pembeli kontainer penuh. Proses jelas, koordinasi transparan, tanpa biaya mendadak.',
    },
    services: {
      title: 'Layanan · Perjalanan Sumber Daya Indonesia, Langkah demi Langkah · IndonesianMade',
      description:
        'Bagaimana IndonesianMade mengoordinasikan perjalanan sumber daya Indonesia — brief, riset, daftar pendek, sampling, produksi, pengawasan kualitas dan pengiriman — langkah demi langkah.',
    },
    findProducts: {
      title: 'Cari Produk di Indonesia · Penemuan Produk Spesialis · IndonesianMade',
      description:
        'Beri tahu IndonesianMade apa yang Anda cari. Kami menelusuri seluruh Indonesia untuk produsen dan pemasok yang dapat memenuhi spesifikasi, jumlah dan jadwal pengiriman Anda.',
    },
    connectSuppliers: {
      title: 'Hubungi Pemasok Indonesia · Perkenalan Pemasok · IndonesianMade',
      description:
        'Bagaimana IndonesianMade memperkenalkan pembeli internasional kepada pemasok Indonesia. Pelepasan kontak pemasok berbasis persetujuan, perwakilan yang jujur dan koordinasi di dalam negeri.',
    },
    suppliers: {
      title: 'Pemasok Indonesia · Direktori & Pendaftaran · IndonesianMade',
      description:
        'Direktori dan pendaftaran pemasok Indonesia. Produsen dan bengkel di seluruh Indonesia yang ingin dipertimbangkan untuk brief pembeli yang dikoordinasikan oleh IndonesianMade.',
    },
    secureTrade: {
      title: 'Perdagangan Aman · Perwakilan, Proses & Transparansi · IndonesianMade',
      description:
        'Bagaimana IndonesianMade melindungi pembeli internasional yang berdagang dengan Indonesia: perwakilan di lokasi, proses transparan, penanganan yang bertanggung jawab untuk setiap pesanan.',
    },
    globalDelivery: {
      title: 'Pengiriman Dunia · Pengiriman Internasional dari Indonesia · IndonesianMade',
      description:
        'Pengiriman internasional dari Indonesia yang dikoordinasikan oleh IndonesianMade. Pilihan pengiriman laut, udara dan kurir ke seluruh pasar pembeli utama.',
    },
    containerSupervision: {
      title: 'Pengawasan Kontainer · Pemeriksaan Standar Eropa · IndonesianMade',
      description:
        'Pengawasan kontainer IndonesianMade: pemeriksaan standar Eropa, pengawasan muatan, laporan terdokumentasi dan tiga status hasil untuk setiap kontainer.',
    },
    requestQuotation: {
      title: 'Minta Penawaran Pribadi · IndonesianMade',
      description:
        'Beri tahu IndonesianMade apa yang Anda cari dari Indonesia. Kami menyiapkan penawaran pribadi mencakup riset, koordinasi, pengiriman dan pengawasan kontainer.',
    },
  },
};
