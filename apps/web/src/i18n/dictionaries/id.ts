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
    factories:            { label: 'Pabrik',               description: 'Pabrik dan bengkel manufaktur di Indonesia.' },
    property:             { label: 'Properti',             description: 'Properti komersial, industri dan hunian di Indonesia.' },
    account:              { label: 'Akun Saya',            description: 'Akun pembeli dan penjual — peran dapat ditukar.' },
    registerBuyer:        { label: 'Daftar — BELI',        description: 'Buat akun pembeli untuk menyimpan dan mengirim pertanyaan.' },
    registerSeller:       { label: 'Daftar — JUAL',        description: 'Daftarkan produk, pabrik, atau properti.' },
    requestQuote:         { label: 'Minta Penawaran',      description: 'Beri tahu kebutuhan Anda. Kami menyiapkan penawaran untuk Anda.' },
    dropshipping:         { label: 'Dropshipping',         description: 'Pengiriman langsung ke pelanggan untuk produk Indonesia yang memenuhi syarat.' },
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
    sections: {
      discover: 'Jelajahi',
      sourceAndServices: 'Sumber & Layanan',
      yourAccount: 'Akun Anda',
      myDashboard: 'Dasbor Saya',
      buyer: 'Pembeli',
      seller: 'Penjual',
      marketplace: 'Pasar',
      services: 'Layanan',
    },
    account: {
      signedInAs: 'Masuk sebagai',
      switchRole: 'Ganti peran',
      signOut: 'Keluar',
      signIn: 'Masuk / Daftar',
    },
    dashboard: {
      findProducts: 'Jelajahi Produk',
      factories: 'Jelajahi Pabrik',
      property: 'Jelajahi Properti',
      saved: 'Listing tersimpan',
      liked: 'Listing disukai',
      enquiries: 'Pertanyaan saya',
      profile: 'Profil',
      settings: 'Pengaturan',
      notifications: 'Notifikasi',
      myListings: 'Listing saya',
      incomingEnquiries: 'Pertanyaan diterima',
      business: 'Profil bisnis',
      verification: 'Verifikasi identitas',
    },
  },

  hero: {
    indonesia: 'INDONESIA',
    gateway: 'Gerbang Sumber Daya Global Anda',
    discover: 'Temukan. Dapatkan. Beli dari Indonesia.',
    lead:
      'Beri tahu kami apa yang Anda cari. Kami menelusuri seluruh Indonesia untuk membantu Anda menemukan produsen, pemasok dan produk yang sesuai dengan kebutuhan Anda.',
    badgeLine1: 'INDONESIA · 17.000+ Pulau',
    badgeLine2: 'Di Ujung Jari Anda',
  },

  // DRAFT translations for Blueprint §44 three-direction framework.
  // Direction 3 (`directory`) status remains PROPOSED. Translation of
  // "Proposed" / "PROPOSED" into Bahasa Indonesia is "Diusulkan" — both
  // casings are rendered where English capitalises for emphasis.
  directions: {
    eyebrow: 'Cara bekerja sama dengan kami',
    heading: 'Tiga cara bersumber dari Indonesia',
    intro:
      'Pilih bentuk kerja sama yang sesuai dengan cara Anda ingin bekerja bersama kami. Dua opsi tersedia sekarang. Opsi ketiga dicantumkan sebagai proposal komersial untuk transparansi dan belum tersedia untuk dibeli.',
    statusSealed: 'Tersedia',
    statusProposed: 'Diusulkan',
    proposedOnlyLabel: 'Diusulkan saja:',
    priceLabelFee: 'Biaya',
    priceLabelFees: 'Biaya',
    priceLabelProposed: 'Harga yang diusulkan',
    free: {
      number: '01',
      tag: 'Gratis',
      name: 'Riset HQ Gratis',
      priceLines: [
        '£0 di muka',
        '15% biaya sukses hanya jika Anda memesan dari pemasok yang kami perkenalkan',
      ],
      bestFor:
        'Paling cocok untuk pembeli yang menguji pasar Indonesia sebelum menginvestasikan anggaran untuk riset berbayar.',
      description:
        'Peneliti di HQ IndonesianMade menyelidiki brief Anda, mengidentifikasi pemasok kandidat di seluruh Indonesia, dan memperkenalkan yang Anda setujui. Biaya sukses 15% hanya berlaku jika Anda memesan dari pemasok yang diperkenalkan IndonesianMade, dalam jangka waktu atribusi dua belas bulan sejak perkenalan tersebut.',
      points: [
        'Diteliti manusia. Tidak ada scraping, tidak ada data pabrik palsu.',
        'Dibatasi kapasitas — brief diterima sesuai ketersediaan HQ.',
        'Kontak pemasok dirilis hanya dengan persetujuan Anda per perkenalan.',
        'Jangka waktu atribusi dua belas bulan per pemasok yang diperkenalkan.',
        'Pemulihan layanan hanya dengan kredit. Tidak ada pengembalian tunai.',
      ],
      ctaLabel: 'Kirim brief',
    },
    paid: {
      number: '02',
      tag: 'Berbayar',
      name: 'Layanan Profesional Berbayar',
      priceLines: [
        '£120  — satu produk terkait',
        '£180  — dua produk terkait',
        '£250  — tiga produk terkait',
        '£400+ — khusus, empat hingga sepuluh produk tidak terkait atau kompleks',
      ],
      bestFor:
        'Paling cocok untuk pembeli dengan brief yang jelas yang menginginkan riset prioritas dan keterlibatan biaya tetap tanpa biaya sukses.',
      description:
        'Sumber daya profesional dengan biaya tetap. Biaya mencakup pengambilan brief, riset pemasok, persiapan daftar pendek, dan perkenalan — tidak mencakup sampel, produksi, pengiriman atau pengawasan kualitas. Itu adalah layanan terpisah. Lingkup, hasil dan jadwal disepakati tertulis sebelum pekerjaan dimulai.',
      points: [
        'Antrian prioritas — tidak dibatasi kapasitas seperti tingkat gratis.',
        'Biaya tetap. Tidak ada biaya sukses tambahan.',
        'Produk terkait berbagi kategori atau rute produksi.',
        'Khusus mencakup brief produk kompleks, campuran atau tidak terkait.',
        'Bentuk hasil disepakati tertulis sebelum pekerjaan dimulai.',
      ],
      ctaLabel: 'Minta penawaran',
    },
    directory: {
      number: '03',
      tag: 'Diusulkan',
      name: 'Temuan Direktori Pabrik',
      priceLines: ['$9.99 — DIUSULKAN, dapat berubah'],
      bestFor:
        'Akan paling cocok untuk pembeli yang hanya menginginkan petunjuk untuk diselidiki sendiri, tanpa perkenalan yang dikelola HQ.',
      description:
        'Tingkat berbiaya rendah yang diusulkan yang akan memberikan daftar pendek pabrik kandidat yang sesuai dengan brief pembeli — output riset mentah, tanpa HQ menangani perkenalan pemasok. Harga, bentuk hasil dan penanganan persetujuan semua masih dalam tinjauan komersial. Tingkat ini tidak dijual.',
      points: [
        'HANYA DIUSULKAN — tidak ada alur pesanan aktif untuk tingkat ini.',
        'Tidak akan menyertakan perkenalan yang dikelola HQ.',
        'Lingkup, hasil dan model persetujuan masih dalam keputusan.',
        'Ditampilkan di sini untuk transparansi tentang peta jalan komersial, bukan sebagai produk yang dijual.',
      ],
      proposedNotice:
        'Opsi ini DIUSULKAN dan belum tersedia. Harga, bentuk hasil dan penanganan persetujuan sedang dalam tinjauan. Tidak ada pesanan yang diterima untuk tingkat ini.',
    },
  },

  threeChoice: {
    eyebrow: 'Cara bekerja sama dengan kami',
    heading: 'Tiga cara bersumber dari Indonesia',
    intro:
      'Dua bentuk kerja sama tersedia hari ini. Opsi ketiga dicantumkan sebagai proposal komersial untuk transparansi dan belum tersedia untuk dibeli.',
    statusProposed: 'Diusulkan',
    ctaSealed: 'Pelajari lebih lanjut',
    ctaProposed: 'Lihat tingkat yang diusulkan',
    free: {
      name: 'Riset HQ Gratis',
      summary:
        '£0 di muka. 15% biaya sukses hanya jika Anda memesan dari pemasok yang diperkenalkan.',
    },
    paid: {
      name: 'Layanan Profesional Berbayar',
      summary: 'Biaya tetap mulai £120. Riset prioritas, tanpa biaya sukses.',
    },
    directory: {
      name: 'Temuan Direktori Pabrik',
      summary:
        'Tingkat berbiaya rendah yang diusulkan. Dalam tinjauan komersial — belum tersedia.',
    },
  },

  requestQuotation: {
    continuingFromLabel: 'Melanjutkan dari',
    continuingFromFree: 'Riset HQ Gratis',
    continuingFromPaid: 'Layanan Profesional Berbayar',
    continuingFromHelper:
      'Kami telah mencatat arah mana yang Anda minati. Anda dapat menyesuaikan pilihan layanan di bawah ini jika brief Anda mencakup lebih dari satu area.',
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
