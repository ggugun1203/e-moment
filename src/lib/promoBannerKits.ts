import { GENERATED_ASSETS } from './assets';

export type BannerAspect = '1:1' | '9:16' | '16:9';
export type BannerAudience = 'affiliate' | 'admin';

export interface PhoneMockupSpec {
  themeName: string;
  bgUrl: string;
  floralBottomUrl?: string;
  isDarkScreen: boolean;
  cardBg: string;
  textColor: string;
  accentColor: string;
  coupleNames: string;
  dateLabel: string;
  frameStyle: 'arch' | 'ogee' | 'double' | 'minimal';
}

export interface PromoBannerKit {
  id: string;
  audience: BannerAudience;
  indexLabel: string;
  name: string;
  angle: string;
  offerBadge: string;
  headline: string;
  headlineAccent: string;
  subheadline: string;
  chips: [string, string];
  statValue: string;
  statLabel: string;
  ctaLabel: string;
  bgBase: string;
  bgGradientTo: string;
  glowColor: string;
  textPrimary: string;
  textMuted: string;
  accent: string;
  accentInk: string;
  surfaceCard: string;
  surfaceBorder: string;
  isLightTheme: boolean;
  mockups: [PhoneMockupSpec, PhoneMockupSpec, PhoneMockupSpec];
  captionTemplate: (ctx: { host: string; referralCode?: string; shareLink: string }) => string;
}

export const BANNER_DIMENSIONS: Record<
  BannerAspect,
  { width: number; height: number; label: string; shortLabel: string }
> = {
  '1:1': { width: 1080, height: 1080, label: '1:1 Feed (1080×1080)', shortLabel: '1:1 Feed' },
  '9:16': { width: 1080, height: 1920, label: '9:16 Story (1080×1920)', shortLabel: '9:16 Story' },
  '16:9': { width: 1200, height: 675, label: '16:9 Banner (1200×675)', shortLabel: '16:9 Wide' },
};

const M = {
  mistySage: {
    themeName: 'Misty Sage Highland',
    bgUrl: GENERATED_ASSETS.mistyHighlandBg,
    floralBottomUrl: GENERATED_ASSETS.highlandFloralBottom,
    isDarkScreen: false,
    cardBg: 'rgba(244, 250, 246, 0.88)',
    textColor: '#24352C',
    accentColor: '#5B7A66',
    coupleNames: 'Rizky & Sinta',
    dateLabel: '18 · 08 · 2026',
    frameStyle: 'ogee' as const,
  },
  amberAutumn: {
    themeName: 'Amber Autumn',
    bgUrl: GENERATED_ASSETS.amberAutumnBg,
    floralBottomUrl: GENERATED_ASSETS.amberAutumnFloralBottom,
    isDarkScreen: false,
    cardBg: 'rgba(255, 249, 240, 0.88)',
    textColor: '#3A261B',
    accentColor: '#A9673B',
    coupleNames: 'Dimas & Nadia',
    dateLabel: '24 · 10 · 2026',
    frameStyle: 'arch' as const,
  },
  emeraldTerrace: {
    themeName: 'Emerald Tea Terrace',
    bgUrl: GENERATED_ASSETS.emeraldTerraceBg,
    floralBottomUrl: GENERATED_ASSETS.emeraldTerraceFloralBottom,
    isDarkScreen: false,
    cardBg: 'rgba(246, 252, 248, 0.88)',
    textColor: '#1E352B',
    accentColor: '#3D725B',
    coupleNames: 'Arif & Hana',
    dateLabel: '07 · 11 · 2026',
    frameStyle: 'ogee' as const,
  },
  glacierFjord: {
    themeName: 'Glacier Mint Fjord',
    bgUrl: GENERATED_ASSETS.glacierFjordBg,
    floralBottomUrl: GENERATED_ASSETS.glacierFjordFloralBottom,
    isDarkScreen: false,
    cardBg: 'rgba(246, 252, 253, 0.88)',
    textColor: '#1C3438',
    accentColor: '#467D84',
    coupleNames: 'Fajar & Aulia',
    dateLabel: '14 · 09 · 2026',
    frameStyle: 'double' as const,
  },
  twilightAlpine: {
    themeName: 'Twilight Plum Alpine',
    bgUrl: GENERATED_ASSETS.twilightAlpineBg,
    floralBottomUrl: GENERATED_ASSETS.twilightAlpineFloralBottom,
    isDarkScreen: false,
    cardBg: 'rgba(252, 247, 250, 0.88)',
    textColor: '#2E1E29',
    accentColor: '#7A4E6B',
    coupleNames: 'Bima & Tara',
    dateLabel: '12 · 12 · 2026',
    frameStyle: 'arch' as const,
  },
  sakuraMist: {
    themeName: 'Sakura Mist',
    bgUrl: GENERATED_ASSETS.sakuraMistBg,
    floralBottomUrl: GENERATED_ASSETS.sakuraFloralBottom,
    isDarkScreen: false,
    cardBg: 'rgba(255, 249, 250, 0.88)',
    textColor: '#412830',
    accentColor: '#B56E7E',
    coupleNames: 'Raka & Maya',
    dateLabel: '02 · 05 · 2026',
    frameStyle: 'arch' as const,
  },
  terracottaOasis: {
    themeName: 'Terracotta Oasis',
    bgUrl: GENERATED_ASSETS.terracottaOasisBg,
    floralBottomUrl: GENERATED_ASSETS.terracottaOasisFloralBottom,
    isDarkScreen: false,
    cardBg: 'rgba(255, 248, 243, 0.88)',
    textColor: '#432B23',
    accentColor: '#B46954',
    coupleNames: 'Yoga & Citra',
    dateLabel: '29 · 08 · 2026',
    frameStyle: 'arch' as const,
  },
  batakCrimson: {
    themeName: 'Batak Merah Ulos',
    bgUrl: GENERATED_ASSETS.refBatakCrimsonBg,
    isDarkScreen: true,
    cardBg: 'rgba(66, 9, 14, 0.82)',
    textColor: '#FDF1D6',
    accentColor: '#E4BA62',
    coupleNames: 'Andi & Grace',
    dateLabel: '20 · 06 · 2026',
    frameStyle: 'double' as const,
  },
  noirAysha: {
    themeName: 'Noir Aysha Gold',
    bgUrl: GENERATED_ASSETS.refNoirAyshaBg,
    isDarkScreen: true,
    cardBg: 'rgba(20, 19, 18, 0.78)',
    textColor: '#FAF5EC',
    accentColor: '#DFBA74',
    coupleNames: 'Naufal & Aysha',
    dateLabel: '16 · 07 · 2026',
    frameStyle: 'minimal' as const,
  },
  sageWatercolor: {
    themeName: 'Sage Watercolor',
    bgUrl: GENERATED_ASSETS.refSageWatercolorBg,
    isDarkScreen: false,
    cardBg: 'rgba(247, 250, 246, 0.86)',
    textColor: '#24352B',
    accentColor: '#5B7A63',
    coupleNames: 'Galih & Ratna',
    dateLabel: '05 · 10 · 2026',
    frameStyle: 'arch' as const,
  },
  ivoryLantern: {
    themeName: 'Walimatul Urs Ivory',
    bgUrl: GENERATED_ASSETS.refIvoryLanternBg,
    isDarkScreen: false,
    cardBg: 'rgba(255, 252, 245, 0.88)',
    textColor: '#3A2E1E',
    accentColor: '#9E7B42',
    coupleNames: 'Farhan & Salma',
    dateLabel: '11 · 09 · 2026',
    frameStyle: 'arch' as const,
  },
  phinisiBlush: {
    themeName: 'Phinisi Blush',
    bgUrl: GENERATED_ASSETS.refPhinisiBlushBg,
    isDarkScreen: false,
    cardBg: 'rgba(255, 248, 250, 0.88)',
    textColor: '#432833',
    accentColor: '#C27488',
    coupleNames: 'Ilham & Dinda',
    dateLabel: '22 · 11 · 2026',
    frameStyle: 'minimal' as const,
  },
};

/** 5 Kit Banner untuk Mitra Afiliasi (Promosi Undangan Digital) */
export const AFFILIATE_PROMO_KITS: PromoBannerKit[] = [
  {
    id: 'aff-editorial-gold',
    audience: 'affiliate',
    indexLabel: 'Kit 01',
    name: 'Editorial Mewah',
    angle: 'Konversi Cepat · Mockup 3 Tema',
    offerBadge: 'GRATIS COBA & EDIT DARI HP',
    headline: 'Undangan Digital Mewah,',
    headlineAccent: 'Siap 5 Menit.',
    subheadline: 'Desain sekelas majalah wedding, link nama tamu otomatis, RSVP real-time, dan musik latar elegan.',
    chips: ['RSVP Real-Time', 'Link Tamu Otomatis'],
    statValue: '30+',
    statLabel: 'Tema Eksklusif',
    ctaLabel: 'Buat Undangan Gratis',
    bgBase: '#191512',
    bgGradientTo: '#0D0B09',
    glowColor: 'rgba(223, 186, 116, 0.30)',
    textPrimary: '#FCF7EE',
    textMuted: '#CFC2B0',
    accent: '#DFBA74',
    accentInk: '#1A1511',
    surfaceCard: 'rgba(255,255,255,0.08)',
    surfaceBorder: 'rgba(223,186,116,0.34)',
    isLightTheme: false,
    mockups: [M.noirAysha, M.mistySage, M.batakCrimson],
    captionTemplate: ({ shareLink, referralCode }) =>
      `✨ Lagi siapin pernikahan? Buat undangan digital elegan & praktis dalam 5 menit lewat e-Moment!\n\n✅ 30+ tema mewah, botani & adat Nusantara\n✅ Kirim link nama tamu otomatis via WhatsApp\n✅ RSVP real-time, peta lokasi & musik latar\n\nCoba gratis sekarang di:\n${shareLink}${referralCode ? `\nKode referral: ${referralCode}` : ''}\n#undangandigital #undanganpernikahan #emoment #weddingindonesia`,
  },
  {
    id: 'aff-misty-botanical',
    audience: 'affiliate',
    indexLabel: 'Kit 02',
    name: 'Misty Botanical Series',
    angle: 'Tren Tema Cat Air Terbaru',
    offerBadge: 'KOLEKSI BARU · MISTY SERIES',
    headline: 'Tema Pegunungan Berkabut',
    headlineAccent: 'Paling Estetik.',
    subheadline: 'Bingkai kubah artistik dengan bunga cat air yang bergerak lembut di layar HP tamu Anda.',
    chips: ['5 Warna Baru', 'Animasi Halus'],
    statValue: '9',
    statLabel: 'Seri Cat Air',
    ctaLabel: 'Preview Tema Sekarang',
    bgBase: '#E9F2EC',
    bgGradientTo: '#D2E2D8',
    glowColor: 'rgba(91, 122, 102, 0.28)',
    textPrimary: '#1B3025',
    textMuted: '#476152',
    accent: '#2E5E48',
    accentInk: '#F6FBF8',
    surfaceCard: 'rgba(255,255,255,0.78)',
    surfaceBorder: 'rgba(46,94,72,0.22)',
    isLightTheme: true,
    mockups: [M.amberAutumn, M.mistySage, M.emeraldTerrace],
    captionTemplate: ({ shareLink, referralCode }) =>
      `🌿 Suka undangan estetik bergaya cat air? Wajib lihat koleksi terbaru Misty Series di e-Moment!\n\nAda Misty Sage Highland, Amber Autumn, Emerald Tea Terrace, Glacier Mint Fjord, hingga Twilight Plum Alpine.\n\nPreview langsung dari HP:\n${shareLink}${referralCode ? `\nKode referral: ${referralCode}` : ''}\n#undanganestetik #temabotani #undangandigital #pernikahanimpian`,
  },
  {
    id: 'aff-complete-features',
    audience: 'affiliate',
    indexLabel: 'Kit 03',
    name: 'All-in-One Fitur Lengkap',
    angle: 'Solusi Praktis Tanpa Ribet',
    offerBadge: 'SATU LINK · SEMUA FITUR',
    headline: 'Kelola Tamu, Peta & RSVP',
    headlineAccent: 'Dalam Satu Tautan.',
    subheadline: 'Hitung mundur otomatis, amplop digital, QR tamu, hingga kirim WhatsApp rapi tanpa biaya cetak.',
    chips: ['Amplop Digital', 'Peta Google Maps'],
    statValue: '∞',
    statLabel: 'Tamu Tanpa Batas',
    ctaLabel: 'Coba Gratis Hari Ini',
    bgBase: '#F7F1E8',
    bgGradientTo: '#E7DAC6',
    glowColor: 'rgba(176, 130, 68, 0.24)',
    textPrimary: '#241D17',
    textMuted: '#635648',
    accent: '#8E622A',
    accentInk: '#FFFBF5',
    surfaceCard: 'rgba(255,255,255,0.82)',
    surfaceBorder: 'rgba(142,98,42,0.24)',
    isLightTheme: true,
    mockups: [M.glacierFjord, M.sageWatercolor, M.sakuraMist],
    captionTemplate: ({ shareLink, referralCode }) =>
      `💌 Gak perlu bingung rekap tamu & kirim peta manual! Satu tautan undangan digital e-Moment sudah lengkap:\n\n• Jadwal & navigasi Google Maps\n• RSVP & buku ucapan real-time\n• Amplop digital & link khusus per tamu\n\nMulai buat undanganmu gratis:\n${shareLink}${referralCode ? `\nKode: ${referralCode}` : ''}\n#tipspernikahan #rsvponline #undangandigital #emoment`,
  },
  {
    id: 'aff-hemat-autumn',
    audience: 'affiliate',
    indexLabel: 'Kit 04',
    name: 'Hemat & Berkelas',
    angle: 'Promo Value · Tanpa Cetak',
    offerBadge: 'HEMAT HINGGA 80% BIAYA CETAK',
    headline: 'Satu Undangan Digital,',
    headlineAccent: 'Ratusan Tamu.',
    subheadline: 'Tampil tetap mewah saat dibuka di WhatsApp, bisa revisi jadwal kapan pun tanpa cetak ulang.',
    chips: ['Revisi Kapan Saja', 'Tampil Rapi di WA'],
    statValue: '1 Klik',
    statLabel: 'Sebar ke WA',
    ctaLabel: 'Mulai Buat Sekarang',
    bgBase: '#2A1D16',
    bgGradientTo: '#160E0A',
    glowColor: 'rgba(217, 152, 88, 0.34)',
    textPrimary: '#FDF4E8',
    textMuted: '#DEC8B2',
    accent: '#E09F5B',
    accentInk: '#241710',
    surfaceCard: 'rgba(255,255,255,0.08)',
    surfaceBorder: 'rgba(224,159,91,0.34)',
    isLightTheme: false,
    mockups: [M.terracottaOasis, M.amberAutumn, M.phinisiBlush],
    captionTemplate: ({ shareLink, referralCode }) =>
      `🤍 Hemat budget pernikahan tanpa mengurangi kesan mewah! Satu undangan digital e-Moment bisa dikirim ke ratusan tamu dengan nama personal.\n\nRevisi jadwal/lokasi juga bisa instan kapan saja.\n\nDaftar gratis sekarang:\n${shareLink}${referralCode ? `\nKode referral: ${referralCode}` : ''}\n#hematbudgetnikah #undanganonline #undangandigital #bridetobe`,
  },
  {
    id: 'aff-heritage-royal',
    audience: 'affiliate',
    indexLabel: 'Kit 05',
    name: 'Adat Nusantara & Islami',
    angle: 'Heritage · Royal & Khidmat',
    offerBadge: 'KOLEKSI ADAT & WALIMATUL URS',
    headline: 'Keanggunan Adat & Islami',
    headlineAccent: 'Siap Dipakai.',
    subheadline: 'Pilihan tema Batak Merah Ulos, Jawa Keraton, Minang, Sunda, hingga Walimatul Urs bernuansa mewah.',
    chips: ['Adat Nusantara', 'Tema Islami Elegan'],
    statValue: '100%',
    statLabel: 'Ringan di Semua HP',
    ctaLabel: 'Lihat Koleksi Adat',
    bgBase: '#420A0F',
    bgGradientTo: '#240407',
    glowColor: 'rgba(228, 186, 98, 0.30)',
    textPrimary: '#FDF4E1',
    textMuted: '#E7CFA0',
    accent: '#E4BA62',
    accentInk: '#2D070A',
    surfaceCard: 'rgba(255,244,214,0.08)',
    surfaceBorder: 'rgba(228,186,98,0.38)',
    isLightTheme: false,
    mockups: [M.ivoryLantern, M.batakCrimson, M.twilightAlpine],
    captionTemplate: ({ shareLink, referralCode }) =>
      `👑 Menikah dengan sentuhan adat atau islami? e-Moment hadir dengan koleksi Batak Ulos, Jawa Keraton, Minang, Sunda, hingga Walimatul Urs yang mewah & ringan dibuka.\n\nCek & coba langsung:\n${shareLink}${referralCode ? `\nKode referral: ${referralCode}` : ''}\n#undanganadat #pernikahanadat #undangandigital #walimatulurs`,
  },
];

/** 5 Kit Banner untuk Admin (Promosi Rekrutmen Program Afiliasi 30%) */
export const ADMIN_AFFILIATE_AD_KITS: PromoBannerKit[] = [
  {
    id: 'adm-comm-30-hero',
    audience: 'admin',
    indexLabel: 'Kit Admin 01',
    name: 'Rekrutmen Utama 30%',
    angle: 'Komisi Tinggi · Hero Ad',
    offerBadge: 'OPEN MITRA AFILIASI RESMI',
    headline: 'Bagi Hasil 30%',
    headlineAccent: 'Setiap Transaksi.',
    subheadline: 'Daftar gratis, bagikan link undangan e-Moment dengan tema viral, komisi otomatis tercatat real-time.',
    chips: ['Daftar 100% Gratis', 'Cair ke Rekening'],
    statValue: '30%',
    statLabel: 'Komisi Bersih',
    ctaLabel: 'Gabung Mitra Sekarang',
    bgBase: '#181512',
    bgGradientTo: '#0B0A09',
    glowColor: 'rgba(223, 186, 116, 0.36)',
    textPrimary: '#FCF7EE',
    textMuted: '#CFC2B0',
    accent: '#DFBA74',
    accentInk: '#1A1511',
    surfaceCard: 'rgba(255,255,255,0.08)',
    surfaceBorder: 'rgba(223,186,116,0.38)',
    isLightTheme: false,
    mockups: [M.mistySage, M.noirAysha, M.amberAutumn],
    captionTemplate: ({ host }) =>
      `🤝 OPEN RECRUITMENT MITRA AFILIASI E-MOMENT — BAGI HASIL 30%!\n\nRekomendasikan undangan digital e-Moment & terima komisi 30% dari setiap pembayaran terverifikasi.\n\n✅ 100% gratis, tanpa modal & tanpa stok\n✅ Link referral unik + dasbor klik & komisi transparan\n✅ Kit banner iklan & video promo siap pakai\n\nGabung gratis sekarang di https://${host}\n#programaffiliate #afiliasi #peluangusaha #passiveincome #emoment`,
  },
  {
    id: 'adm-wo-partner',
    audience: 'admin',
    indexLabel: 'Kit Admin 02',
    name: 'Khusus Partner WO & MUA',
    angle: 'B2B Vendor Pernikahan',
    offerBadge: 'PARTNER VENDOR WEDDING',
    headline: 'Mitra WO, MUA & Foto:',
    headlineAccent: 'Cuan Tambahan 30%.',
    subheadline: 'Setiap klien menikah pasti butuh undangan digital. Cukup kirim link Anda tanpa repot mendesain.',
    chips: ['Tanpa Kerja Ekstra', 'Tracking Otomatis'],
    statValue: 'Rp 0',
    statLabel: 'Biaya Gabung',
    ctaLabel: 'Daftar Partner WO',
    bgBase: '#F6EFE4',
    bgGradientTo: '#E4D6C0',
    glowColor: 'rgba(154, 108, 52, 0.24)',
    textPrimary: '#231C15',
    textMuted: '#635343',
    accent: '#8E622A',
    accentInk: '#FFFBF4',
    surfaceCard: 'rgba(255,255,255,0.84)',
    surfaceBorder: 'rgba(142,98,42,0.24)',
    isLightTheme: true,
    mockups: [M.batakCrimson, M.ivoryLantern, M.sageWatercolor],
    captionTemplate: ({ host }) =>
      `💍 Khusus Wedding Organizer, MUA, Fotografer & Vendor Pernikahan!\n\nJadikan setiap rekomendasi undangan digital sebagai pemasukan tambahan 30% tanpa repot desain ulang—klien Anda langsung pilih tema & kelola RSVP mandiri.\n\nAktifkan akun mitra di https://${host}\n#weddingorganizer #vendorpernikahan #mitrawo #affiliateindonesia`,
  },
  {
    id: 'adm-flexible-income',
    audience: 'admin',
    indexLabel: 'Kit Admin 03',
    name: 'Modal HP & Link Referral',
    angle: 'Penghasilan Sampingan Fleksibel',
    offerBadge: 'MODAL HP · TANPA TARGET',
    headline: 'Kerja dari Mana Saja,',
    headlineAccent: 'Komisi 30% Otomatis.',
    subheadline: 'Cocok untuk freelancer, ibu rumah tangga, & mahasiswa. Banner iklan dan caption sudah disiapkan.',
    chips: ['Kit Promo Lengkap', 'Cair Bank / E-Wallet'],
    statValue: '24/7',
    statLabel: 'Link Aktif Terus',
    ctaLabel: 'Aktifkan Link Anda',
    bgBase: '#132A21',
    bgGradientTo: '#0A1812',
    glowColor: 'rgba(104, 186, 146, 0.30)',
    textPrimary: '#F2F9F5',
    textMuted: '#BBD6C8',
    accent: '#8FD0AE',
    accentInk: '#0D2119',
    surfaceCard: 'rgba(255,255,255,0.08)',
    surfaceBorder: 'rgba(143,208,174,0.34)',
    isLightTheme: false,
    mockups: [M.glacierFjord, M.emeraldTerrace, M.mistySage],
    captionTemplate: ({ host }) =>
      `🌱 Cari sampingan fleksibel cukup dari HP? Gabung Program Afiliasi e-Moment dengan bagi hasil 30%!\n\n• Tanpa modal & tanpa target harian\n• Banner iklan & caption promosi tinggal unduh\n• Komisi langsung tercatat & cair ke bank / e-wallet\n\nDaftar di https://${host}\n#penghasilantambahan #affiliate #kerjafleksibel #emoment`,
  },
  {
    id: 'adm-creator-affiliate',
    audience: 'admin',
    indexLabel: 'Kit Admin 04',
    name: 'Kreator Reels & TikTok',
    angle: 'Content Creator Affiliate',
    offerBadge: 'KHUSUS KREATOR & REVIEWER',
    headline: 'Review Tema Estetik,',
    headlineAccent: 'Panen Komisi 30%.',
    subheadline: 'Tersedia banyak desain viral yang mudah dibuat konten Reels, TikTok, atau katalog WhatsApp.',
    chips: ['Tema Mudah Viral', 'Dasbor Real-Time'],
    statValue: '30%',
    statLabel: 'Per Pembayaran',
    ctaLabel: 'Gabung Kreator Mitra',
    bgBase: '#2F1D29',
    bgGradientTo: '#190E16',
    glowColor: 'rgba(218, 162, 190, 0.34)',
    textPrimary: '#FCF4F8',
    textMuted: '#DFC5D4',
    accent: '#E8B8CF',
    accentInk: '#2A1723',
    surfaceCard: 'rgba(255,255,255,0.08)',
    surfaceBorder: 'rgba(232,184,207,0.34)',
    isLightTheme: false,
    mockups: [M.sakuraMist, M.twilightAlpine, M.phinisiBlush],
    captionTemplate: ({ host }) =>
      `🎬 Punya akun TikTok / Instagram bertema wedding, aesthetic, atau tips nikah?\n\nMonetisasi kontenmu bareng e-Moment Affiliate! Dapatkan bagi hasil 30% dari setiap pengguna yang upgrade lewat link unikmu.\n\nDaftar gratis di https://${host}\n#tiktokaffiliate #contentcreator #affiliatewedding #emoment`,
  },
  {
    id: 'adm-join-free-noir',
    audience: 'admin',
    indexLabel: 'Kit Admin 05',
    name: 'Daftar Gratis 1 Menit',
    angle: 'Urgency & Konversi Langsung',
    offerBadge: 'AKTIVASI INSTAN 1 MENIT',
    headline: 'Pasar Nikah Tak Pernah Sepi,',
    headlineAccent: 'Raih 30% Sekarang.',
    subheadline: 'Ambil peluang bisnis digital jangka panjang tanpa modal awal. Support penuh dari tim e-Moment.',
    chips: ['Tanpa Modal Awal', 'Bagi Hasil Transparan'],
    statValue: '1 Mnt',
    statLabel: 'Aktivasi Akun',
    ctaLabel: 'Daftar Mitra Gratis',
    bgBase: '#121212',
    bgGradientTo: '#070707',
    glowColor: 'rgba(226, 192, 122, 0.38)',
    textPrimary: '#FAF5EC',
    textMuted: '#C7BDB0',
    accent: '#E5BF73',
    accentInk: '#14110D',
    surfaceCard: 'rgba(255,255,255,0.08)',
    surfaceBorder: 'rgba(229,191,115,0.36)',
    isLightTheme: false,
    mockups: [M.terracottaOasis, M.noirAysha, M.glacierFjord],
    captionTemplate: ({ host }) =>
      `🚀 Jangan tunggu nanti — daftar Program Mitra Afiliasi e-Moment hari ini, GRATIS!\n\nDengan komisi 30% per transaksi terverifikasi, pasar pernikahan yang aktif sepanjang tahun siap jadi penghasilan tambahan jangka panjang Anda.\n\nAktivasi akun dalam 1 menit:\nhttps://${host}\n#peluangbisnis #affiliateprogram #bagihasil30persen #emoment`,
  },
];

// Simple in-memory image cache so re-renders & aspect switches are instant
const imgCache = new Map<string, Promise<HTMLImageElement>>();

function loadImage(src: string): Promise<HTMLImageElement> {
  const cached = imgCache.get(src);
  if (cached) return cached;
  const p = new Promise<HTMLImageElement>((resolve, reject) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => resolve(img);
    img.onerror = () => {
      imgCache.delete(src);
      reject(new Error(`Gagal memuat gambar: ${src}`));
    };
    img.src = src;
  });
  imgCache.set(src, p);
  return p;
}

function drawRoundedRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number
) {
  const rr = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + rr, y);
  ctx.lineTo(x + w - rr, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + rr);
  ctx.lineTo(x + w, y + h - rr);
  ctx.quadraticCurveTo(x + w, y + h, x + w - rr, y + h);
  ctx.lineTo(x + rr, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - rr);
  ctx.lineTo(x, y + rr);
  ctx.quadraticCurveTo(x, y, x + rr, y);
  ctx.closePath();
}

function wrapLines(
  ctx: CanvasRenderingContext2D,
  text: string,
  maxWidth: number,
  maxLines: number
): string[] {
  const words = text.trim().split(/\s+/).filter(Boolean);
  const lines: string[] = [];
  let current = '';
  for (let i = 0; i < words.length; i++) {
    const word = words[i];
    const test = current ? `${current} ${word}` : word;
    if (ctx.measureText(test).width <= maxWidth) {
      current = test;
    } else {
      if (lines.length === maxLines - 1) {
        let t = current || word;
        while (t.length > 0 && ctx.measureText(`${t}…`).width > maxWidth) t = t.slice(0, -1).trimEnd();
        lines.push(`${t}…`);
        return lines;
      }
      if (current) lines.push(current);
      current = word;
    }
  }
  if (current) lines.push(current);
  return lines.slice(0, maxLines);
}

/**
 * Draws a photorealistic smartphone mockup displaying an actual styled wedding invitation website.
 */
function drawInvitationPhoneMockup(
  ctx: CanvasRenderingContext2D,
  spec: PhoneMockupSpec,
  bgImg: HTMLImageElement | null,
  floralImg: HTMLImageElement | null,
  centerX: number,
  centerY: number,
  phoneW: number,
  rotationDeg: number,
  isFocal: boolean
) {
  const phoneH = phoneW * 2.02;
  const bezel = Math.max(5, phoneW * 0.036);
  const outerR = phoneW * 0.14;
  const innerR = outerR - bezel * 0.7;
  const screenX = -phoneW / 2 + bezel;
  const screenY = -phoneH / 2 + bezel;
  const screenW = phoneW - bezel * 2;
  const screenH = phoneH - bezel * 2;

  ctx.save();
  ctx.translate(centerX, centerY);
  ctx.rotate((rotationDeg * Math.PI) / 180);

  // Soft studio drop shadow
  ctx.save();
  ctx.shadowColor = isFocal ? 'rgba(0,0,0,0.46)' : 'rgba(0,0,0,0.34)';
  ctx.shadowBlur = isFocal ? phoneW * 0.18 : phoneW * 0.13;
  ctx.shadowOffsetX = 0;
  ctx.shadowOffsetY = phoneW * 0.07;
  drawRoundedRect(ctx, -phoneW / 2, -phoneH / 2, phoneW, phoneH, outerR);
  ctx.fillStyle = '#141312';
  ctx.fill();
  ctx.restore();

  // Metallic outer rim highlight
  drawRoundedRect(ctx, -phoneW / 2, -phoneH / 2, phoneW, phoneH, outerR);
  const rimGrad = ctx.createLinearGradient(-phoneW / 2, -phoneH / 2, phoneW / 2, phoneH / 2);
  rimGrad.addColorStop(0, '#5A5550');
  rimGrad.addColorStop(0.35, '#1D1B1A');
  rimGrad.addColorStop(0.7, '#3D3833');
  rimGrad.addColorStop(1, '#121110');
  ctx.fillStyle = rimGrad;
  ctx.fill();

  // Inner black screen frame
  drawRoundedRect(ctx, screenX, screenY, screenW, screenH, innerR);
  ctx.fillStyle = spec.isDarkScreen ? '#1A1614' : '#F3F6F4';
  ctx.fill();

  // Clip everything inside phone screen
  ctx.save();
  drawRoundedRect(ctx, screenX, screenY, screenW, screenH, innerR);
  ctx.clip();

  // Background template image inside phone
  if (bgImg) {
    const sc = Math.max(screenW / bgImg.naturalWidth, screenH / bgImg.naturalHeight);
    const dw = bgImg.naturalWidth * sc;
    const dh = bgImg.naturalHeight * sc;
    ctx.drawImage(bgImg, -dw / 2, -dh / 2, dw, dh);
  }

  // Subtle wash so text inside phone is super legible
  const wash = ctx.createLinearGradient(0, screenY, 0, screenY + screenH);
  if (spec.isDarkScreen) {
    wash.addColorStop(0, 'rgba(18, 12, 10, 0.42)');
    wash.addColorStop(0.5, 'rgba(18, 12, 10, 0.25)');
    wash.addColorStop(1, 'rgba(18, 12, 10, 0.58)');
  } else {
    wash.addColorStop(0, 'rgba(255, 255, 255, 0.45)');
    wash.addColorStop(0.5, 'rgba(255, 255, 255, 0.20)');
    wash.addColorStop(1, 'rgba(255, 255, 255, 0.48)');
  }
  ctx.fillStyle = wash;
  ctx.fillRect(screenX, screenY, screenW, screenH);

  // Inner Invitation Card Frame (Arch / Ogee / Double / Minimal)
  const cardW = screenW * 0.78;
  const cardH = screenH * 0.68;
  const cardX = -cardW / 2;
  const cardY = -cardH / 2 - screenH * 0.03;

  ctx.save();
  if (spec.frameStyle === 'arch' || spec.frameStyle === 'ogee') {
    const archR = cardW * 0.48;
    ctx.beginPath();
    ctx.moveTo(cardX, cardY + cardH - 12);
    ctx.lineTo(cardX, cardY + archR);
    ctx.arc(0, cardY + archR, cardW / 2, Math.PI, 0, false);
    ctx.lineTo(cardX + cardW, cardY + cardH - 12);
    ctx.quadraticCurveTo(cardX + cardW, cardY + cardH, cardX + cardW - 12, cardY + cardH);
    ctx.lineTo(cardX + 12, cardY + cardH);
    ctx.quadraticCurveTo(cardX, cardY + cardH, cardX, cardY + cardH - 12);
    ctx.closePath();
  } else {
    drawRoundedRect(ctx, cardX, cardY, cardW, cardH, spec.frameStyle === 'double' ? 10 : 14);
  }
  ctx.fillStyle = spec.cardBg;
  ctx.fill();
  ctx.strokeStyle = spec.isDarkScreen ? 'rgba(228,186,98,0.85)' : 'rgba(255,255,255,0.95)';
  ctx.lineWidth = Math.max(1.2, phoneW * 0.008);
  ctx.stroke();

  // Inner hairline accent frame
  if (spec.frameStyle === 'double' || spec.frameStyle === 'ogee') {
    ctx.save();
    ctx.strokeStyle = spec.accentColor;
    ctx.globalAlpha = 0.35;
    ctx.lineWidth = Math.max(0.8, phoneW * 0.005);
    drawRoundedRect(ctx, cardX + 5, cardY + 14, cardW - 10, cardH - 22, 6);
    ctx.stroke();
    ctx.restore();
  }
  ctx.restore();

  // Typography inside the miniature invitation card
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  const kfs = Math.max(6, phoneW * 0.036);
  ctx.fillStyle = spec.accentColor;
  ctx.font = `600 ${kfs}px "Plus Jakarta Sans", sans-serif`;
  ctx.fillText('THE WEDDING OF', 0, cardY + cardH * 0.25);

  const [name1, name2] = spec.coupleNames.split('&').map((s) => s.trim());
  const nfs = Math.max(11, phoneW * 0.115);
  ctx.fillStyle = spec.textColor;
  ctx.font = `600 ${nfs}px "Cormorant Garamond", "Playfair Display", Georgia, serif`;
  ctx.fillText(name1 || 'Rizky', 0, cardY + cardH * 0.41);
  ctx.fillStyle = spec.accentColor;
  ctx.font = `italic 500 ${nfs * 0.72}px "Cormorant Garamond", Georgia, serif`;
  ctx.fillText('&', 0, cardY + cardH * 0.525);
  ctx.fillStyle = spec.textColor;
  ctx.font = `600 ${nfs}px "Cormorant Garamond", "Playfair Display", Georgia, serif`;
  ctx.fillText(name2 || 'Sinta', 0, cardY + cardH * 0.64);

  const dfs = Math.max(6, phoneW * 0.038);
  ctx.fillStyle = spec.textColor;
  ctx.globalAlpha = 0.78;
  ctx.font = `500 ${dfs}px "Plus Jakarta Sans", sans-serif`;
  ctx.fillText(spec.dateLabel, 0, cardY + cardH * 0.77);
  ctx.globalAlpha = 1;

  // Mini "Buka Undangan" button inside card
  const btnW = cardW * 0.64;
  const btnH = Math.max(12, phoneW * 0.088);
  const btnY = cardY + cardH * 0.85;
  drawRoundedRect(ctx, -btnW / 2, btnY, btnW, btnH, btnH / 2);
  ctx.fillStyle = spec.accentColor;
  ctx.fill();
  ctx.fillStyle = spec.isDarkScreen ? '#1F1612' : '#FFFFFF';
  ctx.font = `600 ${Math.max(5.5, phoneW * 0.034)}px "Plus Jakarta Sans", sans-serif`;
  ctx.fillText('Buka Undangan', 0, btnY + btnH / 2);

  // Foreground botanical floral spray at bottom of phone screen
  if (floralImg) {
    const fw = screenW * 1.12;
    const fh = (floralImg.naturalHeight / floralImg.naturalWidth) * fw;
    ctx.drawImage(floralImg, -fw / 2, screenY + screenH - fh * 0.86, fw, fh);
  }

  // Subtle screen glass reflection
  const shine = ctx.createLinearGradient(screenX, screenY, screenX + screenW, screenY + screenH * 0.6);
  shine.addColorStop(0, 'rgba(255,255,255,0.14)');
  shine.addColorStop(0.32, 'rgba(255,255,255,0.03)');
  shine.addColorStop(0.33, 'rgba(255,255,255,0)');
  ctx.fillStyle = shine;
  ctx.fillRect(screenX, screenY, screenW, screenH);

  ctx.restore(); // end screen clip

  // Sleek Dynamic Island notch
  const notchW = phoneW * 0.28;
  const notchH = Math.max(6, phoneW * 0.056);
  drawRoundedRect(ctx, -notchW / 2, screenY + phoneW * 0.025, notchW, notchH, notchH / 2);
  ctx.fillStyle = '#0B0A0A';
  ctx.fill();

  ctx.restore();
}

function drawFloatingChip(
  ctx: CanvasRenderingContext2D,
  text: string,
  x: number,
  y: number,
  fontSize: number,
  kit: PromoBannerKit
) {
  ctx.save();
  ctx.font = `600 ${fontSize}px "Plus Jakarta Sans", sans-serif`;
  const tw = ctx.measureText(text).width;
  const px = fontSize * 0.85;
  const py = fontSize * 0.56;
  const cw = tw + px * 2;
  const ch = fontSize + py * 2;

  ctx.shadowColor = 'rgba(0,0,0,0.20)';
  ctx.shadowBlur = 18;
  ctx.shadowOffsetY = 7;
  drawRoundedRect(ctx, x - cw / 2, y - ch / 2, cw, ch, ch / 2);
  ctx.fillStyle = kit.isLightTheme ? '#FFFFFF' : '#221D19';
  ctx.fill();
  ctx.shadowColor = 'transparent';
  ctx.strokeStyle = kit.surfaceBorder;
  ctx.lineWidth = 1.5;
  ctx.stroke();

  ctx.fillStyle = kit.textPrimary;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(text, x, y + 1);
  ctx.restore();
}

function drawBadgePill(
  ctx: CanvasRenderingContext2D,
  label: string,
  x: number,
  y: number,
  fontSize: number,
  align: 'left' | 'center',
  bg: string,
  fg: string
) {
  ctx.save();
  ctx.font = `700 ${fontSize}px "Plus Jakarta Sans", sans-serif`;
  const tw = ctx.measureText(label).width;
  const px = fontSize * 0.9;
  const h = fontSize * 2.1;
  const w = tw + px * 2;
  const bx = align === 'center' ? x - w / 2 : x;
  drawRoundedRect(ctx, bx, y, w, h, h / 2);
  ctx.fillStyle = bg;
  ctx.fill();
  ctx.fillStyle = fg;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(label, bx + w / 2, y + h / 2 + 0.5);
  ctx.restore();
  return h;
}

export async function renderPromoBannerToCanvas(
  canvas: HTMLCanvasElement,
  kit: PromoBannerKit,
  aspect: BannerAspect,
  options: { host: string; referralCode?: string }
): Promise<void> {
  const { width, height } = BANNER_DIMENSIONS[aspect];
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  if (!ctx) return;

  if (typeof document !== 'undefined' && document.fonts?.ready) {
    await document.fonts.ready;
  }

  // Preload all 3 mockup images + florals in parallel
  const loadedMockups = await Promise.all(
    kit.mockups.map(async (m) => {
      const [bg, floral] = await Promise.all([
        loadImage(m.bgUrl).catch(() => null),
        m.floralBottomUrl ? loadImage(m.floralBottomUrl).catch(() => null) : Promise.resolve(null),
      ]);
      return { spec: m, bg, floral };
    })
  );

  // 1. Rich layered commercial gradient background
  const bgGrad = ctx.createLinearGradient(0, 0, width, height);
  bgGrad.addColorStop(0, kit.bgBase);
  bgGrad.addColorStop(1, kit.bgGradientTo);
  ctx.fillStyle = bgGrad;
  ctx.fillRect(0, 0, width, height);

  // Subtle decorative grid dots / architectural diagonal lines for premium ad texture
  ctx.save();
  ctx.strokeStyle = kit.isLightTheme ? 'rgba(0,0,0,0.035)' : 'rgba(255,255,255,0.035)';
  ctx.lineWidth = 1;
  const step = 96;
  for (let gx = 0; gx < width; gx += step) {
    ctx.beginPath();
    ctx.moveTo(gx, 0);
    ctx.lineTo(gx, height);
    ctx.stroke();
  }
  ctx.restore();

  const isWide = aspect === '16:9';
  const isStory = aspect === '9:16';

  // Ambient studio glow behind the phone cluster
  const glowX = isWide ? width * 0.72 : width * 0.5;
  const glowY = isWide ? height * 0.52 : isStory ? height * 0.54 : height * 0.56;
  const glowR = isWide ? 360 : isStory ? 440 : 380;
  const glow = ctx.createRadialGradient(glowX, glowY, 20, glowX, glowY, glowR);
  glow.addColorStop(0, kit.glowColor);
  glow.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = glow;
  ctx.fillRect(0, 0, width, height);

  // Clean outer framing hairline
  const framePad = isWide ? 24 : 30;
  ctx.strokeStyle = kit.surfaceBorder;
  ctx.lineWidth = 1.5;
  drawRoundedRect(ctx, framePad, framePad, width - framePad * 2, height - framePad * 2, 22);
  ctx.stroke();

  const brandX = isWide ? 60 : 64;
  const brandY = isWide ? 54 : isStory ? 76 : 58;

  // Brand Top Bar
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = kit.textPrimary;
  ctx.font = `700 ${isWide ? 30 : 34}px "Cormorant Garamond", "Playfair Display", Georgia, serif`;
  ctx.fillText('e-Moment', brandX, brandY);

  ctx.textAlign = 'right';
  ctx.fillStyle = kit.accent;
  ctx.font = `700 ${isWide ? 16 : 18}px "Plus Jakarta Sans", sans-serif`;
  ctx.fillText(
    kit.audience === 'admin' ? 'PROGRAM AFILIASI 30%' : options.host.toUpperCase(),
    width - brandX,
    brandY
  );

  // ==================== 16:9 WIDE AD LAYOUT (SPLIT: COPY LEFT / 3 PHONES RIGHT) ====================
  if (isWide) {
    const leftX = 60;
    const copyMaxW = 540;

    // Offer Badge
    const bh = drawBadgePill(
      ctx,
      kit.offerBadge,
      leftX,
      118,
      15,
      'left',
      kit.surfaceCard,
      kit.accent
    );

    // Headline + Accent Line
    const hY = 118 + bh + 22;
    ctx.textAlign = 'left';
    ctx.textBaseline = 'top';
    ctx.font = '700 50px "Cormorant Garamond", "Playfair Display", Georgia, serif';
    ctx.fillStyle = kit.textPrimary;
    const h1Lines = wrapLines(ctx, kit.headline, copyMaxW, 2);
    h1Lines.forEach((l, i) => ctx.fillText(l, leftX, hY + i * 52));
    const accY = hY + h1Lines.length * 52 + 2;
    ctx.fillStyle = kit.accent;
    ctx.font = 'italic 700 52px "Cormorant Garamond", "Playfair Display", Georgia, serif';
    ctx.fillText(kit.headlineAccent, leftX, accY);

    // Subheadline
    const subY = accY + 64;
    ctx.fillStyle = kit.textMuted;
    ctx.font = '400 20px "Plus Jakarta Sans", sans-serif';
    const subLines = wrapLines(ctx, kit.subheadline, copyMaxW - 20, 3);
    subLines.forEach((l, i) => ctx.fillText(l, leftX, subY + i * 28));

    // Stat Highlight Row + CTA
    const footerY = height - 134;
    ctx.fillStyle = kit.accent;
    ctx.font = '800 40px "Plus Jakarta Sans", sans-serif';
    ctx.fillText(kit.statValue, leftX, footerY - 62);
    const statW = ctx.measureText(kit.statValue).width;
    ctx.fillStyle = kit.textMuted;
    ctx.font = '600 17px "Plus Jakarta Sans", sans-serif';
    ctx.fillText(kit.statLabel, leftX + statW + 14, footerY - 46);

    // Primary CTA Button
    const ctaW = 290;
    const ctaH = 62;
    drawRoundedRect(ctx, leftX, footerY, ctaW, ctaH, 14);
    ctx.fillStyle = kit.accent;
    ctx.fill();
    ctx.fillStyle = kit.accentInk;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.font = '700 21px "Plus Jakarta Sans", sans-serif';
    ctx.fillText(`${kit.ctaLabel}  →`, leftX + ctaW / 2, footerY + ctaH / 2);

    // Referral / Domain next to CTA
    ctx.textAlign = 'left';
    ctx.fillStyle = kit.textPrimary;
    ctx.font = '700 18px "Plus Jakarta Sans", sans-serif';
    ctx.fillText(
      kit.audience === 'affiliate' && options.referralCode
        ? `Kode: ${options.referralCode}`
        : 'Komisi 30% Otomatis',
      leftX + ctaW + 22,
      footerY + 20
    );
    ctx.fillStyle = kit.textMuted;
    ctx.font = '400 16px "Plus Jakarta Sans", sans-serif';
    ctx.fillText(options.host, leftX + ctaW + 22, footerY + 44);

    // Right Zone: Dynamic Fanned 3-Phone Mockup Stage
    const phoneW = 205;
    drawInvitationPhoneMockup(
      ctx,
      loadedMockups[0].spec,
      loadedMockups[0].bg,
      loadedMockups[0].floral,
      748,
      368,
      phoneW * 0.88,
      -10,
      false
    );
    drawInvitationPhoneMockup(
      ctx,
      loadedMockups[2].spec,
      loadedMockups[2].bg,
      loadedMockups[2].floral,
      1006,
      368,
      phoneW * 0.88,
      10,
      false
    );
    drawInvitationPhoneMockup(
      ctx,
      loadedMockups[1].spec,
      loadedMockups[1].bg,
      loadedMockups[1].floral,
      878,
      344,
      phoneW * 1.04,
      0,
      true
    );

    // Floating Commercial Callout Chips
    drawFloatingChip(ctx, `✓  ${kit.chips[0]}`, 728, 174, 15, kit);
    drawFloatingChip(ctx, `✦  ${kit.chips[1]}`, 1020, 566, 15, kit);
    return;
  }

  // ==================== 1:1 FEED AD LAYOUT (TOP COPY / CENTER 3 PHONES / BOTTOM CTA BAR) ====================
  if (!isStory) {
    drawBadgePill(
      ctx,
      kit.offerBadge,
      width / 2,
      104,
      16,
      'center',
      kit.surfaceCard,
      kit.accent
    );

    ctx.textAlign = 'center';
    ctx.textBaseline = 'top';
    ctx.fillStyle = kit.textPrimary;
    ctx.font = '700 58px "Cormorant Garamond", "Playfair Display", Georgia, serif';
    ctx.fillText(kit.headline, width / 2, 158);
    ctx.fillStyle = kit.accent;
    ctx.font = 'italic 700 60px "Cormorant Garamond", "Playfair Display", Georgia, serif';
    ctx.fillText(kit.headlineAccent, width / 2, 218);

    ctx.fillStyle = kit.textMuted;
    ctx.font = '400 22px "Plus Jakarta Sans", sans-serif';
    const sLines = wrapLines(ctx, kit.subheadline, 860, 2);
    sLines.forEach((l, i) => ctx.fillText(l, width / 2, 294 + i * 30));

    // Hero Centerpiece: 3 Fanned Realistic Smartphone Invitation Mockups
    const basePhoneW = 240;
    drawInvitationPhoneMockup(
      ctx,
      loadedMockups[0].spec,
      loadedMockups[0].bg,
      loadedMockups[0].floral,
      305,
      628,
      basePhoneW * 0.88,
      -10,
      false
    );
    drawInvitationPhoneMockup(
      ctx,
      loadedMockups[2].spec,
      loadedMockups[2].bg,
      loadedMockups[2].floral,
      775,
      628,
      basePhoneW * 0.88,
      10,
      false
    );
    drawInvitationPhoneMockup(
      ctx,
      loadedMockups[1].spec,
      loadedMockups[1].bg,
      loadedMockups[1].floral,
      540,
      606,
      basePhoneW * 1.05,
      0,
      true
    );

    // Floating Feature Chips + Big Stat Callout
    drawFloatingChip(ctx, `✓  ${kit.chips[0]}`, 206, 488, 17, kit);
    drawFloatingChip(ctx, `✦  ${kit.chips[1]}`, 874, 488, 17, kit);

    // Grounded Conversion Footer Bar
    const barX = 64;
    const barY = height - 166;
    const barW = width - 128;
    const barH = 104;
    drawRoundedRect(ctx, barX, barY, barW, barH, 20);
    ctx.fillStyle = kit.isLightTheme ? 'rgba(255,255,255,0.92)' : 'rgba(20,17,14,0.88)';
    ctx.fill();
    ctx.strokeStyle = kit.surfaceBorder;
    ctx.lineWidth = 1.5;
    ctx.stroke();

    // Left Stat inside bar
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = kit.accent;
    ctx.font = '800 38px "Plus Jakarta Sans", sans-serif';
    ctx.fillText(kit.statValue, barX + 32, barY + barH * 0.42);
    ctx.fillStyle = kit.textMuted;
    ctx.font = '600 15px "Plus Jakarta Sans", sans-serif';
    ctx.fillText(kit.statLabel, barX + 32, barY + barH * 0.76);

    // Center Domain / Referral Code
    ctx.textAlign = 'center';
    ctx.fillStyle = kit.textPrimary;
    ctx.font = '700 19px "Plus Jakarta Sans", sans-serif';
    ctx.fillText(
      kit.audience === 'affiliate' && options.referralCode
        ? `Kode: ${options.referralCode}`
        : 'Bagi Hasil 30%',
      width / 2 - 42,
      barY + barH * 0.40
    );
    ctx.fillStyle = kit.textMuted;
    ctx.font = '400 16px "Plus Jakarta Sans", sans-serif';
    ctx.fillText(options.host, width / 2 - 42, barY + barH * 0.68);

    // Right CTA Button
    const ctaW = 290;
    const ctaH = 66;
    const ctaX = barX + barW - ctaW - 20;
    const ctaY = barY + (barH - ctaH) / 2;
    drawRoundedRect(ctx, ctaX, ctaY, ctaW, ctaH, 14);
    ctx.fillStyle = kit.accent;
    ctx.fill();
    ctx.fillStyle = kit.accentInk;
    ctx.textAlign = 'center';
    ctx.font = '700 20px "Plus Jakarta Sans", sans-serif';
    ctx.fillText(`${kit.ctaLabel}  →`, ctaX + ctaW / 2, ctaY + ctaH / 2);
    return;
  }

  // ==================== 9:16 STORY AD LAYOUT (HIGH-IMPACT VERTICAL REELS/TIKTOK AD) ====================
  drawBadgePill(
    ctx,
    kit.offerBadge,
    width / 2,
    144,
    20,
    'center',
    kit.surfaceCard,
    kit.accent
  );

  ctx.textAlign = 'center';
  ctx.textBaseline = 'top';
  ctx.fillStyle = kit.textPrimary;
  ctx.font = '700 76px "Cormorant Garamond", "Playfair Display", Georgia, serif';
  const sHead = wrapLines(ctx, kit.headline, 920, 2);
  sHead.forEach((l, i) => ctx.fillText(l, width / 2, 224 + i * 78));
  const sAccY = 224 + sHead.length * 78 + 8;
  ctx.fillStyle = kit.accent;
  ctx.font = 'italic 700 80px "Cormorant Garamond", "Playfair Display", Georgia, serif';
  ctx.fillText(kit.headlineAccent, width / 2, sAccY);

  ctx.fillStyle = kit.textMuted;
  ctx.font = '400 28px "Plus Jakarta Sans", sans-serif';
  const stSub = wrapLines(ctx, kit.subheadline, 860, 2);
  stSub.forEach((l, i) => ctx.fillText(l, width / 2, sAccY + 104 + i * 38));

  // Giant Center Fanned Smartphone Trio
  const sPhoneW = 315;
  const stageCenterY = 1045;
  drawInvitationPhoneMockup(
    ctx,
    loadedMockups[0].spec,
    loadedMockups[0].bg,
    loadedMockups[0].floral,
    245,
    stageCenterY + 34,
    sPhoneW * 0.88,
    -11,
    false
  );
  drawInvitationPhoneMockup(
    ctx,
    loadedMockups[2].spec,
    loadedMockups[2].bg,
    loadedMockups[2].floral,
    835,
    stageCenterY + 34,
    sPhoneW * 0.88,
    11,
    false
  );
  drawInvitationPhoneMockup(
    ctx,
    loadedMockups[1].spec,
    loadedMockups[1].bg,
    loadedMockups[1].floral,
    540,
    stageCenterY,
    sPhoneW * 1.08,
    0,
    true
  );

  // Floating Feature Pills
  drawFloatingChip(ctx, `✓  ${kit.chips[0]}`, 245, 704, 22, kit);
  drawFloatingChip(ctx, `✦  ${kit.chips[1]}`, 835, 1388, 22, kit);

  // Big Conversion Strip & CTA at Bottom of Story
  const stCardX = 68;
  const stCardY = height - 340;
  const stCardW = width - 136;
  const stCardH = 248;
  drawRoundedRect(ctx, stCardX, stCardY, stCardW, stCardH, 28);
  ctx.fillStyle = kit.isLightTheme ? 'rgba(255,255,255,0.92)' : 'rgba(20,17,14,0.88)';
  ctx.fill();
  ctx.strokeStyle = kit.surfaceBorder;
  ctx.lineWidth = 2;
  ctx.stroke();

  // Stat + Referral Row inside card
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = kit.accent;
  ctx.font = '800 54px "Plus Jakarta Sans", sans-serif';
  ctx.fillText(kit.statValue, stCardX + 44, stCardY + 62);
  ctx.fillStyle = kit.textMuted;
  ctx.font = '600 22px "Plus Jakarta Sans", sans-serif';
  ctx.fillText(kit.statLabel, stCardX + 44, stCardY + 104);

  ctx.textAlign = 'right';
  ctx.fillStyle = kit.textPrimary;
  ctx.font = '700 26px "Plus Jakarta Sans", sans-serif';
  ctx.fillText(
    kit.audience === 'affiliate' && options.referralCode
      ? `Kode: ${options.referralCode}`
      : 'Komisi 30% Otomatis',
    stCardX + stCardW - 44,
    stCardY + 62
  );
  ctx.fillStyle = kit.textMuted;
  ctx.font = '400 22px "Plus Jakarta Sans", sans-serif';
  ctx.fillText(`https://${options.host}`, stCardX + stCardW - 44, stCardY + 102);

  // Thumb-Friendly Full-Width CTA Button
  const scBtnX = stCardX + 36;
  const scBtnY = stCardY + 140;
  const scBtnW = stCardW - 72;
  const scBtnH = 82;
  drawRoundedRect(ctx, scBtnX, scBtnY, scBtnW, scBtnH, 18);
  ctx.fillStyle = kit.accent;
  ctx.fill();
  ctx.fillStyle = kit.accentInk;
  ctx.textAlign = 'center';
  ctx.font = '700 29px "Plus Jakarta Sans", sans-serif';
  ctx.fillText(`${kit.ctaLabel}  →`, width / 2, scBtnY + scBtnH / 2);
}

export async function downloadPromoBannerPng(
  kit: PromoBannerKit,
  aspect: BannerAspect,
  options: { host: string; referralCode?: string }
): Promise<void> {
  const offscreen = document.createElement('canvas');
  await renderPromoBannerToCanvas(offscreen, kit, aspect, options);
  const dataUrl = offscreen.toDataURL('image/png');
  const link = document.createElement('a');
  const aspectSlug = aspect.replace(':', 'x');
  link.download = `emoment-${kit.id}-${aspectSlug}.png`;
  link.href = dataUrl;
  link.click();
}
