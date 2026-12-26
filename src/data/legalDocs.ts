export type LegalSlug =
  | 'ketentuan-layanan'
  | 'kebijakan-privasi'
  | 'kebijakan-pengembalian'
  | 'kebijakan-cookie'
  | 'ketentuan-afiliasi'
  | 'tentang-kami';

export interface LegalSection {
  id: string;
  heading: string;
  paragraphs: string[];
  bullets?: string[];
}

export interface LegalDocument {
  slug: LegalSlug;
  navLabel: string;
  kicker: string;
  title: string;
  subtitle: string;
  updatedAt: string;
  sections: LegalSection[];
}

export const LEGAL_DOCUMENTS: LegalDocument[] = [
  {
    slug: 'ketentuan-layanan',
    navLabel: 'Ketentuan Layanan',
    kicker: 'Dokumen Legal · 01',
    title: 'Ketentuan Layanan e-Moment',
    subtitle:
      'Syarat dan ketentuan penggunaan platform pembuatan undangan pernikahan digital, pengelolaan tamu, serta layanan terkait di e-Moment.',
    updatedAt: '23 Desember 2026',
    sections: [
      {
        id: 'penerimaan',
        heading: '1. Penerimaan Ketentuan',
        paragraphs: [
          'Dengan mengakses situs, memasang aplikasi web (PWA), mendaftar akun, atau mempublikasikan undangan digital melalui e-Moment, Anda menyatakan telah membaca, memahami, dan menyetujui untuk terikat pada Ketentuan Layanan ini beserta Kebijakan Privasi yang berlaku.',
          'Jika Anda menggunakan layanan atas nama Wedding Organizer, studio desain, atau badan usaha, Anda menyatakan memiliki wewenang sah untuk mewakili pihak tersebut.',
        ],
      },
      {
        id: 'akun-dan-akses',
        heading: '2. Akun Pengguna & Keamanan Akses',
        paragraphs: [
          'Pendaftaran dan akses ke dasbor e-Moment dilakukan menggunakan autentikasi Google resmi. Anda bertanggung jawab penuh menjaga kerahasiaan perangkat, akun Google, serta seluruh aktivitas yang terjadi pada proyek undangan Anda.',
          'Anda wajib memberikan informasi yang akurat saat melakukan pemesanan paket berbayar, verifikasi pembayaran, maupun pengajuan dukungan.',
        ],
      },
      {
        id: 'paket-dan-lisensi',
        heading: '3. Paket Layanan, Masa Aktif & Hak Penggunaan',
        paragraphs: [
          'e-Moment menyediakan pilihan paket Gratis, Premium, dan Enterprise dengan batasan jumlah proyek undangan, kuota tamu, akses template, dan masa aktif sebagaimana tercantum pada halaman Harga dan menu Langganan & Tagihan.',
        ],
        bullets: [
          'Paket Gratis & Premium ditujukan untuk penggunaan acara pribadi atau klien perorangan sesuai kuota aktif yang dipilih.',
          'Paket Enterprise mencakup hak fitur White-Label (menghilangkan label merek e-Moment pada halaman undangan publik serta pengaturan tautan brand sendiri).',
          'Seluruh desain template, kode sistem, ornamen grafis, dan antarmuka platform tetap merupakan kekayaan intelektual e-Moment dan tidak diperkenankan untuk diperjualbelikan ulang dalam bentuk kode sumber atau template mentah.',
        ],
      },
      {
        id: 'konten-pengguna',
        heading: '4. Konten Pengguna, Foto & Musik Latar',
        paragraphs: [
          'Anda memegang kepemilikan penuh atas teks acara, foto mempelai, kisah cinta, daftar tamu, serta file audio yang Anda unggah atau tautkan ke undangan Anda.',
          'Dengan mempublikasikan undangan, Anda menjamin bahwa seluruh foto, teks, maupun berkas audio MP3 yang diunggah atau ditautkan tidak melanggar hak cipta pihak ketiga, privasi orang lain, norma kesusilaan, atau hukum yang berlaku di Republik Indonesia.',
        ],
        bullets: [
          'Dilarang menggunakan undangan atau formulir RSVP untuk menyebarkan spam, penipuan, tautan berbahaya (phishing/malware), perjudian, maupun konten yang mengandung unsur kebencian/SARA.',
          'e-Moment berhak menonaktifkan sementara atau menghapus tautan undangan publik apabila ditemukan pelanggaran berat terhadap ketentuan ini atau laporan penyalahgunaan yang sah.',
        ],
      },
      {
        id: 'ai-dan-layanan',
        heading: '5. Penggunaan AI Desain Studio & Ketersediaan Layanan',
        paragraphs: [
          'Fitur AI Desain Studio disediakan untuk membantu menyusun palet warna, tipografi, dan kata pengantar undangan secara otomatis. Anda tetap bertanggung jawab meninjau ketepatan nama, gelar, waktu, lokasi, serta kalimat undangan sebelum menyebarkannya ke tamu.',
          'Kami berupaya menjaga layanan tetap aktif 24/7, namun pemeliharaan berkala, pembaruan fitur, atau gangguan infrastruktur pihak ketiga dapat menyebabkan jeda akses sementara.',
        ],
      },
      {
        id: 'batasan-tanggung-jawab',
        heading: '6. Batasan Tanggung Jawab & Hukum yang Berlaku',
        paragraphs: [
          'Sepanjang diperbolehkan oleh hukum yang berlaku, e-Moment tidak bertanggung jawab atas kerugian tidak langsung, kehilangan keuntungan acara, atau kesalahan pengiriman undangan akibat kesalahan input data oleh pengguna atau gangguan jaringan perangkat penerima.',
          'Ketentuan Layanan ini diatur dan ditafsirkan berdasarkan hukum Negara Republik Indonesia.',
        ],
      },
    ],
  },
  {
    slug: 'kebijakan-privasi',
    navLabel: 'Kebijakan Privasi',
    kicker: 'Dokumen Legal · 02',
    title: 'Kebijakan Privasi & Pelindungan Data',
    subtitle:
      'Penjelasan transparan mengenai bagaimana e-Moment mengumpulkan, menyimpan, menggunakan, dan melindungi data pribadi Anda maupun tamu undangan Anda.',
    updatedAt: '26 Desember 2026',
    sections: [
      {
        id: 'data-dikumpulkan',
        heading: '1. Data yang Kami Kumpulkan',
        paragraphs: [
          'Kami hanya mengumpulkan data yang diperlukan untuk mengoperasikan platform undangan pernikahan digital dengan aman dan akurat, sejalan dengan prinsip Undang-Undang Pelindungan Data Pribadi (UU PDP).',
        ],
        bullets: [
          'Data Akun: Nama tampilan, alamat email, foto profil (jika ada), dan ID pengguna dari proses masuk Google.',
          'Data Konten Undangan: Nama mempelai, nama orang tua, jadwal & lokasi acara, rekening/tautan kado digital yang sengaja Anda tampilkan, foto galeri, serta musik latar.',
          'Data Tamu, RSVP & Ucapan: Nama tamu yang Anda catat di Manajemen Tamu serta konfirmasi kehadiran, jumlah tamu, dan pesan doa yang dikirimkan oleh tamu melalui halaman undangan publik.',
          'Data Transaksi & Afiliasi: Riwayat paket langganan, Order ID pembayaran, referensi transfer, serta pencatatan komisi program afiliasi.',
        ],
      },
      {
        id: 'tujuan-penggunaan',
        heading: '2. Tujuan Penggunaan Data',
        paragraphs: [
          'Data akun, undangan, dan daftar tamu Anda tidak pernah kami jual atau sewakan kepada broker data pihak ketiga. Data platform digunakan semata-mata untuk:',
        ],
        bullets: [
          'Menampilkan halaman undangan digital publik (/i/slug) kepada tamu yang Anda bagikan tautannya.',
          'Menyinkronkan daftar tamu, konfirmasi RSVP, ucapan doa, dan notifikasi aktivitas secara real-time di dasbor Anda.',
          'Memverifikasi pembayaran paket langganan dan pencairan komisi afiliasi.',
          'Menjaga keamanan platform, mencegah spam RSVP, dan menangani tiket bantuan pengguna.',
        ],
      },
      {
        id: 'infrastruktur-pihak-ketiga',
        heading: '3. Infrastruktur, Pemroses Data & Periklanan Pihak Ketiga',
        paragraphs: [
          'Untuk memberikan layanan yang cepat dan andal secara global, serta mendukung konten edukasi gratis di bagian Blog, e-Moment bekerja sama dengan mitra pihak ketiga berikut:',
        ],
        bullets: [
          'Google Firebase (Authentication & Cloud Firestore) untuk autentikasi akun dan penyimpanan terstruktur data undangan serta RSVP.',
          'Cloudflare (Workers & R2 Object Storage) untuk penayangan halaman web secara cepat, pratinjau tautan OpenGraph, dan penyimpanan berkas audio MP3 yang diunggah.',
          'Midtrans (jika pembayaran QRIS/Snap diaktifkan) untuk pemrosesan transaksi langganan secara terenkripsi.',
          'Google AdSense (khusus halaman Blog & Panduan /blog): Google sebagai vendor pihak ketiga dapat menggunakan cookie untuk menayangkan iklan berdasarkan kunjungan Anda ke halaman blog ini maupun situs lain di internet. Halaman undangan tamu (/i/slug) dan dasbor studio tetap bebas dari iklan AdSense. Anda dapat menonaktifkan iklan terpersonalisasi kapan saja melalui Google My Ad Center (myadcenter.google.com) atau membaca kebijakan teknologi iklan Google di policies.google.com/technologies/ads.',
        ],
      },
      {
        id: 'visibilitas-publik',
        heading: '4. Visibilitas Undangan Publik & Tautan Tamu',
        paragraphs: [
          'Perlu dipahami bahwa setiap informasi yang Anda aktifkan dan publikasikan di halaman undangan (/i/slug Anda)—termasuk nama mempelai, lokasi acara, foto galeri, dan ucapan publik—dapat diakses oleh siapa pun yang memiliki tautan tersebut.',
          'Anda dapat menonaktifkan bagian tertentu (seperti Hadiah/Amplop Digital atau Galeri), mengubah status undangan kembali ke Draf kapan saja, atau menghapus ucapan tamu melalui menu Manajemen RSVP.',
        ],
      },
      {
        id: 'hak-pengguna',
        heading: '5. Hak Anda atas Data Pribadi',
        paragraphs: [
          'Anda berhak memperbarui profil, mengekspor daftar tamu dan RSVP, menghapus proyek undangan, atau menghapus foto serta audio yang pernah Anda unggah langsung dari dasbor.',
          'Untuk permintaan penghapusan akun permanen beserta seluruh data terkait, silakan kirim permintaan melalui menu Pusat Bantuan atau email dukungan resmi kami menggunakan alamat email akun yang terdaftar.',
        ],
      },
    ],
  },
  {
    slug: 'kebijakan-pengembalian',
    navLabel: 'Pembayaran & Refund',
    kicker: 'Dokumen Legal · 03',
    title: 'Kebijakan Pembayaran & Pengembalian Dana',
    subtitle:
      'Ketentuan transaksi langganan, verifikasi aktivasi paket, serta syarat pengajuan pengembalian dana (refund) di e-Moment.',
    updatedAt: '23 Desember 2026',
    sections: [
      {
        id: 'pembayaran-resmi',
        heading: '1. Metode Pembayaran & Aktivasi Paket',
        paragraphs: [
          'Pembayaran upgrade ke paket Premium maupun Enterprise hanya diproses melalui saluran resmi yang tercantum di menu Langganan & Tagihan pada dasbor (QRIS / Midtrans Snap bila aktif, atau transfer bank resmi yang tertera).',
          'Untuk pembayaran otomatis yang berstatus berhasil (settlement), sistem memperbarui status langganan sesuai durasi paket. Untuk transfer bank manual, aktivasi diproses setelah konfirmasi dan verifikasi bukti transfer oleh tim admin.',
        ],
      },
      {
        id: 'syarat-refund',
        heading: '2. Kondisi yang Memenuhi Syarat Pengembalian Dana',
        paragraphs: [
          'Karena seluruh produk e-Moment adalah layanan digital dan dapat dicoba terlebih dahulu melalui Paket Gratis tanpa kartu kredit, transaksi yang telah berhasil umumnya bersifat final. Namun, pengajuan pengembalian dana penuh (100%) tetap dapat diproses apabila terjadi salah satu kondisi berikut:',
        ],
        bullets: [
          'Terjadi pembayaran ganda (double charge / transfer berulang) untuk transaksi upgrade yang sama.',
          'Dana telah berhasil terdebet namun paket gagal diaktifkan akibat kendala teknis sistem kami dan tidak dapat diselesaikan dalam waktu maksimal 3×24 jam kerja setelah laporan diterima.',
          'Nominal transfer berbeda akibat kesalahan teknis penagihan dari sisi sistem platform.',
        ],
      },
      {
        id: 'pengecualian-refund',
        heading: '3. Kondisi yang Tidak Dapat Diajukan Refund',
        paragraphs: [
          'Pengembalian dana tidak berlaku apabila pengguna sudah mengaktifkan dan memakai fitur berbayar (seperti memakai template Premium/Enterprise, mempublikasikan undangan ke tamu, atau menggunakan kuota AI/impor massal) lalu berubah pikiran atau acara dibatalkan oleh pihak pemesan.',
        ],
      },
      {
        id: 'cara-pengajuan',
        heading: '4. Prosedur Pengajuan & Estimasi Proses',
        paragraphs: [
          'Ajukan permohonan refund maksimal 7 (tujuh) hari kalender sejak tanggal transaksi melalui menu Pusat Bantuan atau WhatsApp dukungan resmi dengan menyertakan email akun, Order ID / kode referensi, tanggal transaksi, serta bukti transfer/pembayaran.',
          'Permohonan yang disetujui akan dikembalikan ke rekening asal dalam waktu 3–7 hari kerja bank.',
        ],
      },
    ],
  },
  {
    slug: 'kebijakan-cookie',
    navLabel: 'Cookie & Cache PWA',
    kicker: 'Dokumen Legal · 04',
    title: 'Kebijakan Cookie & Penyimpanan Lokal',
    subtitle:
      'Informasi mengenai cookie, penyimpanan lokal browser (localStorage), dan cache aplikasi PWA yang digunakan untuk kenyamanan Anda.',
    updatedAt: '26 Desember 2026',
    sections: [
      {
        id: 'apa-yang-disimpan',
        heading: '1. Jenis Penyimpanan Browser & Cookie yang Digunakan',
        paragraphs: [
          'Pada halaman undangan tamu (/i/slug) dan dasbor studio, kami hanya menggunakan penyimpanan teknis esensial agar seluruh fitur bekerja semestinya tanpa tayangan iklan:',
        ],
        bullets: [
          'Sesi Autentikasi (Firebase Auth): Menjaga Anda tetap masuk di dasbor tanpa perlu login berulang pada setiap perpindahan halaman.',
          'Preferensi Notifikasi & Pengaturan UI (localStorage): Menyimpan pilihan izin notifikasi RSVP, ucapan baru, preferensi suara notifikasi, serta draf Kalkulator Wedding di perangkat Anda.',
          'Atribut Referral (?ref=): Mencatat sementara kode mitra afiliasi apabila Anda membuka situs melalui tautan rekomendasi.',
          'Cache Aplikasi Offline (Service Worker PWA): Menyimpan kerangka antarmuka dan aset statis agar aplikasi tetap cepat dibuka dan tetap tampil saat koneksi internet melemah.',
          'Cookie Periklanan Google AdSense (khusus halaman Blog /blog): Untuk menjaga konten artikel panduan pernikahan tetap gratis diakses, halaman blog kami dapat menayangkan iklan melalui Google AdSense. Vendor pihak ketiga termasuk Google menggunakan cookie untuk menayangkan iklan berdasarkan kunjungan sebelumnya ke blog ini atau situs web lain.',
        ],
      },
      {
        id: 'kelola-penyimpanan',
        heading: '2. Cara Mengelola Cookie & Preferensi Iklan',
        paragraphs: [
          'Anda dapat menghapus cookie, data situs, maupun cache Service Worker kapan saja melalui menu Pengaturan Privasi & Data Situs pada browser Anda (Chrome, Safari, Edge, atau Firefox).',
          'Khusus untuk iklan yang dipersonalisasi oleh Google di halaman blog, Anda dapat mengatur atau menonaktifkannya melalui Google My Ad Center (https://myadcenter.google.com/) atau memilih keluar dari cookie iklan vendor pihak ketiga melalui https://www.aboutads.info/choices/.',
          'Menghapus data situs lokal akan membuat Anda perlu masuk kembali menggunakan akun Google dan mengatur ulang preferensi notifikasi di perangkat tersebut.',
        ],
      },
    ],
  },
  {
    slug: 'ketentuan-afiliasi',
    navLabel: 'Ketentuan Afiliasi',
    kicker: 'Dokumen Legal · 05',
    title: 'Ketentuan Program Afiliasi & Kemitraan (30%)',
    subtitle:
      'Aturan bagi hasil komisi 30%, atribusi tautan referral, syarat kelayakan transaksi, dan pencairan saldo mitra e-Moment.',
    updatedAt: '23 Desember 2026',
    sections: [
      {
        id: 'mekanisme-komisi',
        heading: '1. Mekanisme Tautan Referral & Perhitungan Komisi',
        paragraphs: [
          'Setiap akun terdaftar dapat mengaktifkan kode referral unik dan membagikan tautan rekomendasi resmi e-Moment.',
          'Anda berhak memperoleh komisi sebesar 30% dari nilai pembayaran bersih (setelah potongan kupon promo bila ada) atas setiap upgrade paket berbayar dari pengguna baru yang mendaftar atau bertransaksi melalui kode/tautan referral Anda dan pembayarannya telah berstatus Terverifikasi.',
        ],
      },
      {
        id: 'larangan-kecurangan',
        heading: '2. Transaksi yang Tidak Memenuhi Syarat & Larangan Penyalahgunaan',
        paragraphs: [
          'Demi menjaga keadilan program kemitraan, ketentuan berikut berlaku ketat:',
        ],
        bullets: [
          'Pembelian untuk Akun Sendiri (Self-Referral): Transaksi dari akun milik sendiri atau akun ganda yang dibuat oleh orang yang sama tidak dihitung untuk komisi.',
          'Transaksi yang dibatalkan, ditolak, atau mengalami pengembalian dana (refund) otomatis membatalkan komisi terkait.',
          'Dilarang menyebarkan tautan afiliasi dengan klaim menyesatkan, spam massal tanpa izin, atau menawar kata kunci merek e-Moment pada iklan berbayar tanpa persetujuan tertulis.',
        ],
      },
      {
        id: 'pencairan-saldo',
        heading: '3. Minimal Penarikan & Proses Pencairan',
        paragraphs: [
          'Saldo komisi yang telah berstatus valid dapat diajukan penarikannya melalui menu Program Afiliasi di dasbor dengan batas minimal Rp 50.000 per pengajuan ke rekening bank atau e-wallet terdaftar atas nama yang valid.',
          'Tim admin memverifikasi dan memproses transfer pencairan sesuai jadwal operasional, dengan riwayat status yang dapat dipantau langsung dari dasbor Anda.',
        ],
      },
    ],
  },
  {
    slug: 'tentang-kami',
    navLabel: 'Tentang & Kontak',
    kicker: 'Profil Platform · 06',
    title: 'Tentang e-Moment & Hubungi Kami',
    subtitle:
      'Mengenal misi studio undangan digital e-Moment beserta jalur komunikasi resmi untuk bantuan pelanggan, kemitraan, dan pertanyaan legal.',
    updatedAt: '23 Desember 2026',
    sections: [
      {
        id: 'profil-emoment',
        heading: '1. Mengenal e-Moment',
        paragraphs: [
          'e-Moment adalah platform SaaS undangan pernikahan digital yang dirancang khusus untuk pasangan pengantin maupun Wedding Organizer di Indonesia.',
          'Kami menggabungkan koleksi template editorial yang siap pakai, editor visual instan di ponsel maupun desktop, manajemen tamu terintegrasi dengan pesan WhatsApp personal, konfirmasi RSVP & doa langsung, serta studio bantu AI agar proses pembuatan undangan tetap elegan tanpa kerumitan teknis.',
        ],
      },
      {
        id: 'keamanan-kepercayaan',
        heading: '2. Komitmen Layanan & Dukungan Pengguna',
        paragraphs: [
          'Kami merancang alur penerbitan undangan secara transparan: Anda bebas mencoba tata letak, mengisi data mempelai, dan melihat pratinjau langsung secara gratis sebelum memutuskan memperluas kuota tamu atau membuka koleksi tema eksklusif.',
          'Apabila Anda mengalami kendala pada editor, tautan publik, verifikasi pembayaran, atau memiliki pertanyaan mengenai data pribadi maupun hak cipta, tim dukungan kami siap membantu melalui kanal resmi di bawah ini.',
        ],
      },
    ],
  },
];

export const LEGAL_DOC_MAP: Record<LegalSlug, LegalDocument> = LEGAL_DOCUMENTS.reduce(
  (acc, doc) => {
    acc[doc.slug] = doc;
    return acc;
  },
  {} as Record<LegalSlug, LegalDocument>
);

export function isValidLegalSlug(value: string): value is LegalSlug {
  return value in LEGAL_DOC_MAP;
}
