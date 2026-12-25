import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  Activity,
  AlertCircle,
  ArrowUpDown,
  BarChart3,
  BookOpen,
  CalendarClock,
  CheckCircle2,
  ExternalLink,
  FilePlus2,
  Globe,
  Lightbulb,
  Monitor,
  RefreshCw,
  Search,
  Share2,
  Smartphone,
  Sparkles,
  Target,
  TrendingUp,
} from 'lucide-react';
import {
  Area,
  AreaChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { BlogAnalyticsDailyDoc, BlogCategory, BlogPostDoc } from '../../types';
import { BLOG_CATEGORIES, isBlogPostLive } from '../../data/blogSeed';
import { adminFetchBlogAnalytics, getWibDateKey } from '../../services/firestoreService';

export interface SuggestedArticleIdea {
  id: string;
  title: string;
  category: BlogCategory;
  focusKeyword: string;
  secondaryKeywords: string[];
  reason: string;
  targetIntent: 'Transaksional' | 'Informasional' | 'Inspirasi';
  estimatedMinutes: number;
  outline: string;
}

const EDITORIAL_IDEA_BANK: SuggestedArticleIdea[] = [
  {
    id: 'idea-autoscroll-qr',
    title: 'Fitur Wajib Undangan Digital Modern: QR Check-In, Autoscroll, & Amplop Digital',
    category: 'Undangan Digital',
    focusKeyword: 'fitur undangan digital modern',
    secondaryKeywords: ['qr check-in pernikahan', 'undangan autoscroll', 'amplop digital'],
    reason: 'Mendukung konversi langsung ke fitur unggulan terbaru di e-Moment dengan intent pencarian komersial tinggi.',
    targetIntent: 'Transaksional',
    estimatedMinutes: 5,
    outline: '## Kenapa Fitur Interaktif Menentukan Pengalaman Tamu\n\n## 1. QR Check-In Tamu Tanpa Antre Panjang\n\n## 2. Mode Autoscroll Halus di Ponsel\n\n## 3. Amplop Digital yang Sopan & Mudah Disalin\n\n## Kesimpulan\n',
  },
  {
    id: 'idea-budget-intimate',
    title: 'Rincian Biaya Intimate Wedding 50–100 Tamu yang Realistis & Tetap Elegan',
    category: 'Anggaran',
    focusKeyword: 'biaya intimate wedding',
    secondaryKeywords: ['anggaran nikah 50 tamu', 'intimate wedding hemat', 'rincian nikah sederhana'],
    reason: 'Keyword "biaya intimate wedding" memiliki volume pencarian tinggi dari calon pengantin muda.',
    targetIntent: 'Informasional',
    estimatedMinutes: 6,
    outline: '## Tren Intimate Wedding di Indonesia\n\n## Simulasi Pembagian Pos Biaya\n\n## Tips Memangkas Biaya Cetak Tanpa Kurangi Kesan Mewah\n\n## Penutup\n',
  },
  {
    id: 'idea-korean-minimal-decor',
    title: 'Inspirasi Tema Pernikahan Korean Romance & Minimalis Editorial untuk 2027',
    category: 'Dekorasi & Tema',
    focusKeyword: 'tema pernikahan korean romance',
    secondaryKeywords: ['dekorasi wedding korea minimalis', 'warna pernikahan editorial 2027', 'tema seoul atelier'],
    reason: 'Mengangkat tema populer Korean Romance dan Maison Riviera agar traffic blog terhubung ke katalog tema.',
    targetIntent: 'Inspirasi',
    estimatedMinutes: 5,
    outline: '## Ciri Khas Estetika Korean Romance\n\n## Palet Warna Lembut yang Fotogenik\n\n## Menyelaraskan Dekorasi dengan Undangan Digital\n\n## Kesimpulan\n',
  },
  {
    id: 'idea-checklist-h-minus-30',
    title: 'Checklist Pernikahan H-30 hingga Hari H: Daftar Cek Akhir Tanpa Ada yang Terlewat',
    category: 'Checklist',
    focusKeyword: 'checklist pernikahan h-30',
    secondaryKeywords: ['persiapan nikah sebulan lagi', 'daftar cek akhir pernikahan', 'rundown hari h'],
    reason: 'Melengkapi artikel checklist 6 bulan dengan panduan mendesak menjelang hari acara.',
    targetIntent: 'Informasional',
    estimatedMinutes: 6,
    outline: '## H-30: Finalisasi Vendor & Jumlah Tamu\n\n## H-14: Sebar Undangan & Konfirmasi RSVP\n\n## H-7: Technical Meeting & Gladi Resik\n\n## H-1: Persiapan Mental & Barang Wajib\n',
  },
  {
    id: 'idea-adat-batak-minang',
    title: 'Mengenal Rangkaian Pernikahan Adat Batak & Minang untuk Generasi Modern',
    category: 'Adat Nusantara',
    focusKeyword: 'rangkaian pernikahan adat batak minang',
    secondaryKeywords: ['tradisi ulos pernikahan', 'nikah adat minang modern', 'undangan adat nusantara'],
    reason: 'Memperluas jangkauan organik di luar adat Jawa menuju pasangan Batak, Minang, dan Sunda.',
    targetIntent: 'Informasional',
    estimatedMinutes: 7,
    outline: '## Keagungan Prosesi Adat Nusantara\n\n## Inti Tahapan Adat Batak (Mangulosi & Martumpol)\n\n## Inti Tahapan Adat Minang (Baralek & Malam Bainai)\n\n## Cara Menyesuaikan Undangan Digital Berbasis Adat\n',
  },
  {
    id: 'idea-wording-muslim-nonmuslim',
    title: 'Contoh Teks Undangan Pernikahan Formal, Santai, & Bahasa Inggris yang Berkelas',
    category: 'Etika & Kata-Kata',
    focusKeyword: 'contoh teks undangan pernikahan',
    secondaryKeywords: ['kata-kata undangan bahasa inggris', 'undangan nikah formal sopan', 'caption akad nikah'],
    reason: 'Salah satu topik evergreen yang paling sering dibagikan ulang lewat WhatsApp & Pinterest.',
    targetIntent: 'Informasional',
    estimatedMinutes: 5,
    outline: '## Prinsip Menulis Teks Undangan yang Hangat\n\n## Template Formal untuk Rekan & Atasan\n\n## Template Santai untuk Sahabat Dekat\n\n## Template Bahasa Inggris Editorial\n',
  },
  {
    id: 'idea-prewed-outfit',
    title: 'Panduan Memilih Outfit & Lokasi Prewedding agar Foto Terlihat Abadi (Timeless)',
    category: 'Prewedding',
    focusKeyword: 'outfit foto prewedding',
    secondaryKeywords: ['tips prewedding timeless', 'warna baju prewedding outdoor', 'pose prewedding natural'],
    reason: 'Menjawab kebingungan praktis pasangan setelah menentukan konsep outdoor vs studio.',
    targetIntent: 'Inspirasi',
    estimatedMinutes: 5,
    outline: '## Aturan Palet Warna Netral & Kontras\n\n## Paduan Busana Indoor vs Alam Terbuka\n\n## Memilih Jam Terbaik (Golden Hour)\n\n## Checklist Properti Ringkas\n',
  },
  {
    id: 'idea-walimah-sederhana',
    title: 'Tips Menyelenggarakan Walimatul Ursy Hangat dengan Konsep Hijau Botanical',
    category: 'Akad & Islami',
    focusKeyword: 'konsep walimatul ursy sederhana',
    secondaryKeywords: ['adab walimah islami', 'undangan walimah syari', 'resepsi islami elegan'],
    reason: 'Melengkapi seri Islami & menarik audiens yang mencari undangan bertema mihrab dan lentera.',
    targetIntent: 'Inspirasi',
    estimatedMinutes: 5,
    outline: '## Makna & Adab Walimatul Ursy\n\n## Tata Ruang Akad & Jamuan Terpisah yang Nyaman\n\n## Etika Doa & Ucapan Tamu\n\n## Rekomendasi Tema Undangan Islami\n',
  },
  {
    id: 'idea-brief-fotografer',
    title: '12 Momen Wajib dalam Shot List Fotografer Pernikahan agar Tidak Ada yang Hilang',
    category: 'Fotografi',
    focusKeyword: 'shot list fotografer pernikahan',
    secondaryKeywords: ['momen wajib foto nikah', 'brief dokumentasi wedding', 'tips memilih fotografer'],
    reason: 'Sangat relevan dengan audiens jasa dokumentasi foto pernikahan & prewedding.',
    targetIntent: 'Informasional',
    estimatedMinutes: 6,
    outline: '## Sesi Persiapan (Detail Cincin, Gaun, & Undangan)\n\n## Momen Sakral Akad/Pemberkatan\n\n## Potret Keluarga Inti yang Rapi\n\n## Foto Candid & Detail Resepsi\n',
  },
  {
    id: 'idea-follow-up-rsvp',
    title: 'Cara Follow-Up RSVP Tamu via WhatsApp Tanpa Terdengar Mendesak atau Canggung',
    category: 'Tamu & RSVP',
    focusKeyword: 'cara follow up rsvp whatsapp',
    secondaryKeywords: ['pesan pengingat undangan', 'etika konfirmasi kehadiran', 'kelola kuota tamu'],
    reason: 'Langsung mendorong pembaca memakai fitur Manajemen Tamu & RSVP otomatis e-Moment.',
    targetIntent: 'Transaksional',
    estimatedMinutes: 4,
    outline: '## Kapan Waktu Terbaik Mengirim Pengingat RSVP\n\n## 3 Template Pesan Follow-Up yang Sopan\n\n## Mengelola Tamu yang Belum Memberi Kabar\n\n## Cara Mengunci Daftar Katering Tepat Waktu\n',
  },
  {
    id: 'idea-outdoor-rain-plan',
    title: 'Plan B Wajib untuk Outdoor & Garden Wedding: Antisipasi Hujan, Angin, & Pencahayaan',
    category: 'Venue',
    focusKeyword: 'tips outdoor wedding hujan',
    secondaryKeywords: ['plan b garden wedding', 'persiapan nikah outdoor', 'tenda transparan wedding'],
    reason: 'Menjawab kekhawatiran terbesar pasangan di iklim tropis Indonesia sebelum booking venue.',
    targetIntent: 'Informasional',
    estimatedMinutes: 5,
    outline: '## Risiko Utama Outdoor Wedding di Musim Hujan\n\n## Solusi Tenda Transparan & Ruang Cadangan\n\n## Kebutuhan Listrik & Pencahayaan Malam\n\n## Cara Menginformasikan Perubahan Lokasi ke Tamu\n',
  },
  {
    id: 'idea-bridesmaid-palette',
    title: 'Cara Menentukan Warna Seragam Bridesmaid & Groomsmen yang Cocok untuk Semua Kulit',
    category: 'Busana & MUA',
    focusKeyword: 'warna seragam bridesmaid',
    secondaryKeywords: ['rekomendasi warna bridesmaid 2027', 'paduan sage champagne', 'dress code tamu'],
    reason: 'Pencarian musiman tinggi & langsung terhubung dengan fitur Dress Code pada undangan digital.',
    targetIntent: 'Inspirasi',
    estimatedMinutes: 5,
    outline: '## Prinsip Menyelaraskan Warna dengan Tema Venue\n\n## 5 Palet Paling Aman untuk Warna Kulit Indonesia\n\n## Jenis Bahan yang Nyaman Sepanjang Acara\n\n## Menampilkan Palet Dress Code di Undangan\n',
  },
  {
    id: 'idea-playlist-resepsi',
    title: 'Susunan Playlist Pernikahan per Momen: dari Kedatangan Tamu hingga Closing Dance',
    category: 'Musik',
    focusKeyword: 'playlist pernikahan per momen',
    secondaryKeywords: ['musik masuk pengantin', 'lagu akad syahdu', 'musik latar undangan website'],
    reason: 'Meningkatkan engagement artikel kategori Musik dengan format panduan siap pakai.',
    targetIntent: 'Inspirasi',
    estimatedMinutes: 5,
    outline: '## Musik Penyambutan & Suasana Akad\n\n## Lagu Iringan Masuk Pengantin (Entrance)\n\n## Playlist Makan Malam & Ramah Tamah\n\n## Memilih Audio Ringan untuk Undangan Digital\n',
  },
  {
    id: 'idea-etika-amplop-kado',
    title: 'Cara Menyampaikan Info Kado Fisik & Amplop Digital dengan Sopan di Undangan',
    category: 'Suvenir & Kado',
    focusKeyword: 'etika amplop digital pernikahan',
    secondaryKeywords: ['kalimat amplop digital sopan', 'alamat kirim kado pernikahan', 'rekening pernikahan'],
    reason: 'Menjawab keraguan budaya soal penempatan nomor rekening & alamat kirim hadiah.',
    targetIntent: 'Transaksional',
    estimatedMinutes: 4,
    outline: '## Kenapa Banyak Tamu Justru Mengapresiasi Amplop Digital\n\n## Pilihan Kalimat Sopan Tanpa Terkesan Menuntut\n\n## Menyediakan Opsi Kado Fisik yang Rapi\n\n## Mengucapkan Terima Kasih Setelah Acara\n',
  },
  {
    id: 'idea-perbandingan-cetak-digital',
    title: 'Undangan Cetak vs Undangan Website: Perbandingan Biaya, Kecepatan, & Dampak Lingkungan',
    category: 'Undangan Digital',
    focusKeyword: 'undangan cetak vs undangan digital',
    secondaryKeywords: ['kelebihan undangan website', 'hemat biaya undangan', 'undangan ramah lingkungan'],
    reason: 'Artikel perbandingan bernilai tinggi untuk calon pengantin yang masih ragu beralih ke digital.',
    targetIntent: 'Transaksional',
    estimatedMinutes: 5,
    outline: '## Perbandingan Biaya untuk 300 Tamu\n\n## Kemudahan Revisi Jadwal & Peta Lokasi\n\n## Strategi Hybrid (Cetak untuk Sesepuh, Digital untuk Mayoritas)\n\n## Kesimpulan\n',
  },
  {
    id: 'idea-template-gratis-vs-premium',
    title: 'Cara Memilih Desain Undangan Website yang Sesuai Karakter Pasangan Anda',
    category: 'Dekorasi & Tema',
    focusKeyword: 'memilih desain undangan website',
    secondaryKeywords: ['tema undangan simpel elegan', 'tema undangan minimalis', 'katalog undangan e-moment'],
    reason: 'Mengarahkan pembaca langsung ke katalog 8 kategori tema yang sudah dirapikan.',
    targetIntent: 'Transaksional',
    estimatedMinutes: 5,
    outline: '## Menentukan Gaya: Simpel, Editorial, Alam Berkabut, atau Adat\n\n## Menyesuaikan Foto Prewedding dengan Nuansa Warna\n\n## Kapan Cukup Tema Simpel vs Tema Premium\n\n## Cara Uji Tampilan Sebelum Sebar\n',
  },
];

interface PostSeoAudit {
  post: BlogPostDoc;
  score: number;
  wordCount: number;
  issues: string[];
  checks: {
    metaTitleOk: boolean;
    metaDescOk: boolean;
    keywordOk: boolean;
    tagsOk: boolean;
    altOk: boolean;
    faqOk: boolean;
    lengthOk: boolean;
  };
}

function countWords(md: string): number {
  return (md || '')
    .replace(/[#>*_`[\]()-]/g, ' ')
    .split(/\s+/)
    .filter(Boolean).length;
}

function auditPostSeo(post: BlogPostDoc): PostSeoAudit {
  const metaTitleLen = (post.metaTitle || '').trim().length;
  const metaDescLen = (post.metaDescription || '').trim().length;
  const focus = (post.focusKeyword || '').trim().toLowerCase();
  const titleHay = `${post.title} ${post.metaTitle}`.toLowerCase();
  const wordCount = countWords(post.contentMarkdown || '');

  const metaTitleOk = metaTitleLen >= 30 && metaTitleLen <= 68;
  const metaDescOk = metaDescLen >= 90 && metaDescLen <= 165;
  const keywordOk = Boolean(focus) && titleHay.includes(focus);
  const tagsOk = (post.keywords || []).length >= 3;
  const altOk = (post.coverAlt || '').trim().length >= 8;
  const faqOk = (post.faqs || []).length >= 2;
  const lengthOk = wordCount >= 320;

  const issues: string[] = [];
  if (!metaTitleOk) issues.push('Panjang Meta Title kurang optimal (ideal 30–68 karakter)');
  if (!metaDescOk) issues.push('Panjang Meta Description kurang optimal (ideal 90–165 karakter)');
  if (!keywordOk) issues.push('Focus keyword belum muncul di judul / Meta Title');
  if (!tagsOk) issues.push('Tambahkan minimal 3 keyword pendukung');
  if (!altOk) issues.push('Alt text gambar sampul belum lengkap');
  if (!faqOk) issues.push('Tambahkan minimal 2 FAQ untuk Schema.org rich snippet');
  if (!lengthOk) issues.push(`Isi artikel masih ringkas (${wordCount} kata, ideal 320+)`);

  const passed = [metaTitleOk, metaDescOk, keywordOk, tagsOk, altOk, faqOk, lengthOk].filter(Boolean).length;
  const score = Math.round((passed / 7) * 100);

  return {
    post,
    score,
    wordCount,
    issues,
    checks: { metaTitleOk, metaDescOk, keywordOk, tagsOk, altOk, faqOk, lengthOk },
  };
}

interface BlogAnalyticsPanelProps {
  posts: BlogPostDoc[];
  onEditPost: (post: BlogPostDoc) => void;
  onUseSuggestionDraft: (idea: SuggestedArticleIdea) => void;
  onUseSuggestionAi: (idea: SuggestedArticleIdea) => void;
}

export const BlogAnalyticsPanel: React.FC<BlogAnalyticsPanelProps> = ({
  posts,
  onEditPost,
}) => {
  const analytics = useMemo(() => {
    const audits = posts.map(auditPostSeo);
    const total = posts.length;
    const avgScore = total > 0 ? Math.round(audits.reduce((sum, a) => sum + a.score, 0) / total) : 0;
    const totalWords = audits.reduce((sum, a) => sum + a.wordCount, 0);
    const avgWords = total > 0 ? Math.round(totalWords / total) : 0;
    const avgReading =
      total > 0 ? Math.round((posts.reduce((s, p) => s + (p.readingMinutes || 5), 0) / total) * 10) / 10 : 0;

    const faqCount = audits.filter((a) => a.checks.faqOk).length;
    const keywordCount = audits.filter((a) => a.checks.keywordOk).length;
    const metaDescCount = audits.filter((a) => a.checks.metaDescOk).length;
    const altCount = audits.filter((a) => a.checks.altOk).length;
    const lengthCount = audits.filter((a) => a.checks.lengthOk).length;

    const now = Date.now();
    const livePosts = posts.filter((p) => p.status !== 'draft' && isBlogPostLive(p, now));
    const scheduledPosts = posts.filter((p) => p.status !== 'draft' && !isBlogPostLive(p, now));

    // Calculate runway days ahead from scheduled articles
    const futureDates = scheduledPosts
      .map((p) => new Date(p.publishAt).getTime())
      .filter((t) => Number.isFinite(t) && t > now);
    const lastScheduledTs = futureDates.length > 0 ? Math.max(...futureDates) : 0;
    const runwayDays = lastScheduledTs > now ? Math.ceil((lastScheduledTs - now) / 86400000) : 0;

    // Category distribution
    const categoryCounts = BLOG_CATEGORIES.map((cat) => ({
      category: cat,
      count: posts.filter((p) => p.category === cat).length,
    })).sort((a, b) => b.count - a.count);

    const maxCatCount = Math.max(1, ...categoryCounts.map((c) => c.count));
    const emptyCategories = categoryCounts.filter((c) => c.count === 0).map((c) => c.category);
    const singleCategories = categoryCounts.filter((c) => c.count === 1).map((c) => c.category);

    // Articles needing SEO attention (lowest score first)
    const needsAttention = [...audits]
      .filter((a) => a.score < 100)
      .sort((a, b) => a.score - b.score)
      .slice(0, 6);

    // Actionable insights derived from real data
    const insights: Array<{ tone: 'good' | 'warn' | 'info'; title: string; detail: string }> = [];

    if (emptyCategories.length > 0) {
      insights.push({
        tone: 'warn',
        title: `${emptyCategories.length} kategori belum memiliki artikel`,
        detail: `Kategori kosong: ${emptyCategories.slice(0, 4).join(', ')}. Prioritaskan mengisi celah ini agar struktur topik SEO lebih merata.`,
      });
    } else {
      insights.push({
        tone: 'good',
        title: 'Seluruh 14 kategori blog sudah terisi',
        detail: `Cakupan topik sudah seimbang di semua kategori. Saatnya memperdalam topik prioritas konversi seperti Undangan Digital & Tamu/RSVP.`,
      });
    }

    if (runwayDays <= 5) {
      insights.push({
        tone: 'warn',
        title: `Antrean terbit harian tinggal ${runwayDays} hari`,
        detail: `Segera tambahkan minimal 5–7 artikel baru dari tab Saran Artikel agar konsistensi publikasi harian pukul 08.00 WIB tetap terjaga.`,
      });
    } else {
      insights.push({
        tone: 'good',
        title: `Jadwal terbit aman untuk ${runwayDays} hari ke depan`,
        detail: `${scheduledPosts.length} artikel terjadwal siap terbit otomatis dan ${livePosts.length} artikel sudah aktif terindeks.`,
      });
    }

    if (total > 0 && faqCount < total) {
      insights.push({
        tone: 'info',
        title: `${total - faqCount} artikel belum memiliki FAQ Schema lengkap`,
        detail: `Menambahkan minimal 2 tanya-jawab membantu artikel berpeluang tampil sebagai rich snippet di hasil pencarian Google.`,
      });
    }

    if (total > 0 && keywordCount < total) {
      insights.push({
        tone: 'info',
        title: `${total - keywordCount} artikel perlu penyesuaian Focus Keyword`,
        detail: `Pastikan kata kunci utama tercantum alami di judul artikel dan Meta Title untuk memperkuat relevansi peringkat.`,
      });
    }

    return {
      total,
      avgScore,
      totalWords,
      avgWords,
      avgReading,
      faqPct: total > 0 ? Math.round((faqCount / total) * 100) : 0,
      keywordPct: total > 0 ? Math.round((keywordCount / total) * 100) : 0,
      metaDescPct: total > 0 ? Math.round((metaDescCount / total) * 100) : 0,
      altPct: total > 0 ? Math.round((altCount / total) * 100) : 0,
      lengthPct: total > 0 ? Math.round((lengthCount / total) * 100) : 0,
      runwayDays,
      categoryCounts,
      maxCatCount,
      emptyCategories,
      singleCategories,
      needsAttention,
      insights,
    };
  }, [posts]);

  return (
    <div className="space-y-6">
      {/* Top Insight KPI Strip */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {[
          {
            label: 'Skor Kesiapan SEO',
            value: `${analytics.avgScore}/100`,
            sub: 'Rata-rata seluruh artikel',
            icon: Target,
            tone: analytics.avgScore >= 80 ? 'text-emerald-700' : 'text-[#A67C3D]',
          },
          {
            label: 'Total Kedalaman Konten',
            value: `${analytics.totalWords.toLocaleString('id-ID')} kata`,
            sub: `Rata-rata ${analytics.avgWords} kata / artikel`,
            icon: BookOpen,
            tone: 'text-[#1E1B18]',
          },
          {
            label: 'Rata-rata Waktu Baca',
            value: `${analytics.avgReading} mnt`,
            sub: `${analytics.faqPct}% artikel siap FAQ Schema`,
            icon: BarChart3,
            tone: 'text-[#2D6257]',
          },
          {
            label: 'Ketahanan Jadwal Terbit',
            value: `${analytics.runwayDays} hari`,
            sub: 'Sisa antrean publikasi otomatis',
            icon: CalendarClock,
            tone: analytics.runwayDays <= 5 ? 'text-amber-700' : 'text-emerald-700',
          },
        ].map((kpi) => {
          const Icon = kpi.icon;
          return (
            <div key={kpi.label} className="bg-[#FFFDF9] border border-[#EAE1D3] rounded-2xl p-4 space-y-1">
              <div className="flex items-center justify-between text-[#756B61]">
                <span className="text-[11px]">{kpi.label}</span>
                <Icon className={`w-4 h-4 ${kpi.tone}`} />
              </div>
              <p className={`text-xl font-semibold tabular-nums ${kpi.tone}`}>{kpi.value}</p>
              <p className="text-[11px] text-[#8C8073]">{kpi.sub}</p>
            </div>
          );
        })}
      </div>

      {/* Insight Highlights */}
      <div className="bg-[#FFFDF9] border border-[#EAE1D3] rounded-2xl p-5 space-y-3">
        <div className="flex items-center gap-2">
          <TrendingUp className="w-4 h-4 text-[#A67C3D]" />
          <h2 className="font-serif text-base font-semibold text-[#24201C]">
            Insight Editorial Otomatis
          </h2>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          {analytics.insights.map((ins, i) => (
            <div
              key={i}
              className={`rounded-xl border p-3.5 flex items-start gap-3 ${
                ins.tone === 'good'
                  ? 'bg-emerald-50/60 border-emerald-200/80'
                  : ins.tone === 'warn'
                    ? 'bg-amber-50/70 border-amber-200/80'
                    : 'bg-[#FAF7F2] border-[#E5DAC8]'
              }`}
            >
              {ins.tone === 'good' ? (
                <CheckCircle2 className="w-4 h-4 text-emerald-700 shrink-0 mt-0.5" />
              ) : ins.tone === 'warn' ? (
                <AlertCircle className="w-4 h-4 text-amber-700 shrink-0 mt-0.5" />
              ) : (
                <Lightbulb className="w-4 h-4 text-[#A67C3D] shrink-0 mt-0.5" />
              )}
              <div className="space-y-0.5">
                <p className="text-xs font-semibold text-[#1E1B18]">{ins.title}</p>
                <p className="text-[11px] text-[#5E544B] leading-relaxed">{ins.detail}</p>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Two-Column Breakdown: SEO Checklist Rates + Category Balance */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        <div className="lg:col-span-5 bg-[#FFFDF9] border border-[#EAE1D3] rounded-2xl p-5 space-y-4">
          <h2 className="font-serif text-base font-semibold text-[#24201C]">
            Kepatuhan SEO per Komponen
          </h2>
          <div className="space-y-3 text-xs">
            {[
              { label: 'Focus Keyword di Judul / Meta', pct: analytics.keywordPct },
              { label: 'Meta Description Optimal (90–165)', pct: analytics.metaDescPct },
              { label: 'Kedalaman Artikel (320+ kata)', pct: analytics.lengthPct },
              { label: 'Alt Text Gambar Sampul', pct: analytics.altPct },
              { label: 'FAQ Schema.org (2+ tanya-jawab)', pct: analytics.faqPct },
            ].map((row) => (
              <div key={row.label} className="space-y-1">
                <div className="flex items-center justify-between">
                  <span className="text-[#4E463E]">{row.label}</span>
                  <span className="font-semibold tabular-nums text-[#1E1B18]">{row.pct}%</span>
                </div>
                <div className="h-2 rounded-full bg-[#EFE7DA] overflow-hidden">
                  <div
                    className="h-full rounded-full transition-all duration-500"
                    style={{
                      width: `${row.pct}%`,
                      backgroundColor: row.pct >= 80 ? '#2D6257' : row.pct >= 50 ? '#B8894A' : '#B45309',
                    }}
                  />
                </div>
              </div>
            ))}
          </div>
        </div>

        <div className="lg:col-span-7 bg-[#FFFDF9] border border-[#EAE1D3] rounded-2xl p-5 space-y-4">
          <div className="flex items-center justify-between gap-2">
            <h2 className="font-serif text-base font-semibold text-[#24201C]">
              Distribusi Kategori ({BLOG_CATEGORIES.length} Topik)
            </h2>
            <span className="text-[11px] text-[#8C8073]">
              Target ideal: minimal 2 artikel/kategori
            </span>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-6 gap-y-2.5 text-xs">
            {analytics.categoryCounts.map((item) => (
              <div key={item.category} className="space-y-1">
                <div className="flex items-center justify-between gap-2">
                  <span className="truncate text-[#4E463E]">{item.category}</span>
                  <span
                    className={`font-semibold tabular-nums shrink-0 ${
                      item.count === 0 ? 'text-amber-700' : item.count >= 2 ? 'text-emerald-700' : 'text-[#1E1B18]'
                    }`}
                  >
                    {item.count}
                  </span>
                </div>
                <div className="h-1.5 rounded-full bg-[#EFE7DA] overflow-hidden">
                  <div
                    className="h-full rounded-full"
                    style={{
                      width: `${(item.count / analytics.maxCatCount) * 100}%`,
                      backgroundColor: item.count >= 2 ? '#2D6257' : item.count === 1 ? '#B8894A' : '#D6CEBF',
                    }}
                  />
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Articles Needing SEO Optimization */}
      {analytics.needsAttention.length > 0 && (
        <div className="bg-[#FFFDF9] border border-[#EAE1D3] rounded-2xl overflow-hidden">
          <div className="px-5 py-4 border-b border-[#EFE7DA] flex items-center justify-between">
            <h2 className="font-serif text-base font-semibold text-[#24201C]">
              Prioritas Optimasi SEO Artikel
            </h2>
            <span className="text-[11px] text-[#8C8073]">
              {analytics.needsAttention.length} artikel dapat ditingkatkan
            </span>
          </div>
          <div className="divide-y divide-[#F0E8DC] text-xs">
            {analytics.needsAttention.map((audit) => (
              <div
                key={audit.post.id}
                className="px-5 py-3.5 flex flex-wrap md:flex-nowrap items-center justify-between gap-4 hover:bg-[#FAF7F2]"
              >
                <div className="min-w-0 flex-1 space-y-1">
                  <p className="font-semibold text-[#1E1B18] truncate">{audit.post.title}</p>
                  <p className="text-[11px] text-[#756B61]">
                    {audit.post.category} · {audit.wordCount} kata · Saran: {audit.issues[0]}
                  </p>
                </div>
                <div className="flex items-center gap-3 shrink-0">
                  <span
                    className={`px-2.5 py-1 rounded-full text-[11px] font-semibold tabular-nums ${
                      audit.score >= 80
                        ? 'bg-emerald-100 text-emerald-800'
                        : audit.score >= 60
                          ? 'bg-amber-100 text-amber-800'
                          : 'bg-red-100 text-red-800'
                    }`}
                  >
                    Skor {audit.score}
                  </span>
                  <button
                    type="button"
                    onClick={() => onEditPost(audit.post)}
                    className="px-3 py-1.5 rounded-lg border border-[#D8C7AB] bg-white hover:bg-[#FAF5EB] text-[#24201C] font-medium"
                  >
                    Optimalkan
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};

export const BlogSuggestionsPanel: React.FC<
  Pick<BlogAnalyticsPanelProps, 'posts' | 'onUseSuggestionDraft' | 'onUseSuggestionAi'>
> = ({ posts, onUseSuggestionDraft, onUseSuggestionAi }) => {
  const [filterCat, setFilterCat] = useState<BlogCategory | 'All'>('All');

  const suggestions = useMemo(() => {
    const existingKws = new Set(
      posts.flatMap((p) => [p.focusKeyword || '', ...(p.keywords || [])]).map((k) => k.trim().toLowerCase())
    );
    const existingTitles = posts.map((p) => p.title.toLowerCase());
    const catCountMap = new Map<BlogCategory, number>();
    BLOG_CATEGORIES.forEach((cat) => catCountMap.set(cat, 0));
    posts.forEach((p) => catCountMap.set(p.category, (catCountMap.get(p.category) || 0) + 1));

    const ranked = EDITORIAL_IDEA_BANK.filter((idea) => {
      const kwNorm = idea.focusKeyword.toLowerCase();
      if (existingKws.has(kwNorm)) return false;
      const firstTwoWords = kwNorm.split(/\s+/).slice(0, 3).join(' ');
      if (existingTitles.some((t) => firstTwoWords.length >= 12 && t.includes(firstTwoWords))) return false;
      return true;
    }).map((idea) => {
      const catCount = catCountMap.get(idea.category) || 0;
      const intentBoost = idea.targetIntent === 'Transaksional' ? 25 : idea.targetIntent === 'Informasional' ? 15 : 10;
      const gapScore = catCount === 0 ? 50 : catCount === 1 ? 30 : 10;
      const score = gapScore + intentBoost;
      const priority: 'Tinggi' | 'Sedang' | 'Lanjutan' =
        score >= 55 ? 'Tinggi' : score >= 40 ? 'Sedang' : 'Lanjutan';
      return { ...idea, catCount, score, priority };
    });

    ranked.sort((a, b) => b.score - a.score);
    if (filterCat === 'All') return ranked;
    return ranked.filter((r) => r.category === filterCat);
  }, [posts, filterCat]);

  return (
    <div className="space-y-5">
      <div className="bg-[#FFFDF9] border border-[#EAE1D3] rounded-2xl p-5 flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h2 className="font-serif text-lg font-semibold text-[#24201C] flex items-center gap-2">
            <Lightbulb className="w-5 h-5 text-[#A67C3D]" />
            Rekomendasi Artikel Berikutnya ({suggestions.length} Ide Siap Pakai)
          </h2>
          <p className="text-xs text-[#756B61] mt-1">
            Diurutkan otomatis berdasarkan celah kategori, kata kunci yang belum pernah ditulis, dan potensi konversi ke fitur e-Moment.
          </p>
        </div>
        <select
          value={filterCat}
          onChange={(e) => setFilterCat(e.target.value as BlogCategory | 'All')}
          className="px-3.5 py-2 rounded-xl border border-[#E4D9C7] bg-white text-xs shrink-0"
        >
          <option value="All">Semua Kategori</option>
          {BLOG_CATEGORIES.map((cat) => (
            <option key={cat} value={cat}>
              {cat}
            </option>
          ))}
        </select>
      </div>

      {suggestions.length === 0 ? (
        <div className="bg-[#FFFDF9] border border-[#EAE1D3] rounded-2xl p-10 text-center text-xs text-[#756B61]">
          Seluruh ide untuk kategori ini sudah pernah ditulis atau sedang terjadwal.
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {suggestions.map((idea) => (
            <article
              key={idea.id}
              className="bg-[#FFFDF9] border border-[#EAE1D3] hover:border-[#C69C5D] rounded-2xl p-5 flex flex-col justify-between gap-4 transition-colors"
            >
              <div className="space-y-2.5">
                <div className="flex flex-wrap items-center justify-between gap-2 text-[11px]">
                  <span className="font-semibold text-[#9A7136]">{idea.category}</span>
                  <div className="flex items-center gap-2">
                    <span className="text-[#756B61]">{idea.targetIntent}</span>
                    <span
                      className={`font-semibold ${
                        idea.priority === 'Tinggi'
                          ? 'text-emerald-700'
                          : idea.priority === 'Sedang'
                            ? 'text-[#A67C3D]'
                            : 'text-[#6B6056]'
                      }`}
                    >
                      Prioritas {idea.priority}
                    </span>
                  </div>
                </div>
                <h3 className="font-serif text-base font-semibold text-[#1E1B18] leading-snug">
                  {idea.title}
                </h3>
                <p className="text-xs text-[#5E544B] leading-relaxed">{idea.reason}</p>
                <div className="text-[11px] text-[#756B61] pt-1 border-t border-[#F0E8DC] flex flex-wrap items-center justify-between gap-2">
                  <span>
                    Keyword: <strong className="text-[#24201C]">{idea.focusKeyword}</strong>
                  </span>
                  <span className="tabular-nums">~{idea.estimatedMinutes} mnt baca</span>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-2 pt-1">
                <button
                  type="button"
                  onClick={() => onUseSuggestionAi(idea)}
                  className="py-2 px-3 rounded-xl bg-[#B8894A] hover:bg-[#A1753A] text-white text-xs font-semibold inline-flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
                >
                  <Sparkles className="w-3.5 h-3.5" />
                  <span>Tulis via AI</span>
                </button>
                <button
                  type="button"
                  onClick={() => onUseSuggestionDraft(idea)}
                  className="py-2 px-3 rounded-xl border border-[#D8C7AB] bg-white hover:bg-[#FAF5EB] text-[#1E1B18] text-xs font-semibold inline-flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
                >
                  <FilePlus2 className="w-3.5 h-3.5" />
                  <span>Buat Draf</span>
                </button>
              </div>
            </article>
          ))}
        </div>
      )}
    </div>
  );
};

// ==================== BLOG TRAFFIC REPORT (SEARCH CONSOLE-STYLE) ====================

type RangeDays = 7 | 28 | 90;
type PageSortKey = 'views' | 'engagedViews' | 'engagementRate' | 'organicSearch' | 'social';

interface BlogTrafficReportPanelProps {
  posts: BlogPostDoc[];
}

function formatShortDate(dateKey: string): string {
  const parts = dateKey.split('-');
  if (parts.length !== 3) return dateKey;
  const d = new Date(Number(parts[0]), Number(parts[1]) - 1, Number(parts[2]));
  if (Number.isNaN(d.getTime())) return dateKey;
  return new Intl.DateTimeFormat('id-ID', { day: 'numeric', month: 'short' }).format(d);
}

export const BlogTrafficReportPanel: React.FC<BlogTrafficReportPanelProps> = ({ posts }) => {
  const [rangeDays, setRangeDays] = useState<RangeDays>(28);
  const [rows, setRows] = useState<BlogAnalyticsDailyDoc[]>([]);
  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [tableTab, setTableTab] = useState<'pages' | 'queries'>('pages');
  const [sortKey, setSortKey] = useState<PageSortKey>('views');
  const [sortDesc, setSortDesc] = useState(true);
  const [seriesVisible, setSeriesVisible] = useState({
    views: true,
    engagedViews: true,
    organicSearch: true,
  });

  const loadAnalytics = useCallback(async (days: RangeDays) => {
    setLoading(true);
    setErrorMsg(null);
    try {
      const data = await adminFetchBlogAnalytics(days);
      setRows(data);
    } catch (err) {
      setErrorMsg(
        err instanceof Error ? err.message : 'Gagal memuat laporan pengunjung blog.'
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadAnalytics(rangeDays);
  }, [rangeDays, loadAnalytics]);

  const toggleSeries = (key: keyof typeof seriesVisible) => {
    setSeriesVisible((prev) => {
      const next = { ...prev, [key]: !prev[key] };
      if (!next.views && !next.engagedViews && !next.organicSearch) return prev;
      return next;
    });
  };

  const handleSort = (key: PageSortKey) => {
    if (sortKey === key) {
      setSortDesc((d) => !d);
    } else {
      setSortKey(key);
      setSortDesc(true);
    }
  };

  const postsBySlug = useMemo(() => {
    const map = new Map<string, BlogPostDoc>();
    posts.forEach((p) => map.set(p.slug.toLowerCase(), p));
    return map;
  }, [posts]);

  const livePostCount = useMemo(
    () => posts.filter((p) => isBlogPostLive(p)).length,
    [posts]
  );

  const summary = useMemo(() => {
    let views = 0;
    let engagedViews = 0;
    let organicSearch = 0;
    let social = 0;
    let direct = 0;
    let referral = 0;
    let deviceMobile = 0;
    let deviceDesktop = 0;
    const visitedSlugs = new Set<string>();

    for (const r of rows) {
      views += r.views;
      engagedViews += r.engagedViews;
      organicSearch += r.organicSearch;
      social += r.social;
      direct += r.direct;
      referral += r.referral;
      deviceMobile += r.deviceMobile;
      deviceDesktop += r.deviceDesktop;
      if (r.views > 0) visitedSlugs.add(r.slug);
    }

    const engagementRate = views > 0 ? Math.round((engagedViews / views) * 100) : 0;
    const organicShare = views > 0 ? Math.round((organicSearch / views) * 100) : 0;
    const totalDevices = deviceMobile + deviceDesktop;
    const mobileShare = totalDevices > 0 ? Math.round((deviceMobile / totalDevices) * 100) : 0;
    const desktopShare = totalDevices > 0 ? 100 - mobileShare : 0;

    return {
      views,
      engagedViews,
      engagementRate,
      organicSearch,
      organicShare,
      social,
      direct,
      referral,
      deviceMobile,
      deviceDesktop,
      mobileShare,
      desktopShare,
      visitedCount: visitedSlugs.size,
    };
  }, [rows]);

  const dailySeries = useMemo(() => {
    const bucket = new Map<
      string,
      { views: number; engagedViews: number; organicSearch: number; social: number }
    >();
    for (const r of rows) {
      const prev = bucket.get(r.dateKey) || {
        views: 0,
        engagedViews: 0,
        organicSearch: 0,
        social: 0,
      };
      prev.views += r.views;
      prev.engagedViews += r.engagedViews;
      prev.organicSearch += r.organicSearch;
      prev.social += r.social;
      bucket.set(r.dateKey, prev);
    }

    const points: {
      dateKey: string;
      label: string;
      views: number;
      engagedViews: number;
      organicSearch: number;
    }[] = [];

    const today = new Date();
    for (let i = rangeDays - 1; i >= 0; i--) {
      const d = new Date(today);
      d.setDate(today.getDate() - i);
      const key = getWibDateKey(d);
      const val = bucket.get(key);
      points.push({
        dateKey: key,
        label: formatShortDate(key),
        views: val?.views || 0,
        engagedViews: val?.engagedViews || 0,
        organicSearch: val?.organicSearch || 0,
      });
    }
    return points;
  }, [rows, rangeDays]);

  const pageRows = useMemo(() => {
    const bySlug = new Map<
      string,
      {
        slug: string;
        title: string;
        category: string;
        focusKeyword: string;
        views: number;
        engagedViews: number;
        organicSearch: number;
        social: number;
        direct: number;
        referral: number;
        engagementRate: number;
      }
    >();

    for (const r of rows) {
      const post = postsBySlug.get(r.slug.toLowerCase());
      const prev = bySlug.get(r.slug) || {
        slug: r.slug,
        title: post?.title || r.title || r.slug,
        category: post?.category || r.category || 'Umum',
        focusKeyword: post?.focusKeyword || '',
        views: 0,
        engagedViews: 0,
        organicSearch: 0,
        social: 0,
        direct: 0,
        referral: 0,
        engagementRate: 0,
      };
      prev.views += r.views;
      prev.engagedViews += r.engagedViews;
      prev.organicSearch += r.organicSearch;
      prev.social += r.social;
      prev.direct += r.direct;
      prev.referral += r.referral;
      bySlug.set(r.slug, prev);
    }

    const list = Array.from(bySlug.values()).map((item) => ({
      ...item,
      engagementRate: item.views > 0 ? Math.round((item.engagedViews / item.views) * 100) : 0,
    }));

    list.sort((a, b) => {
      const diff = a[sortKey] - b[sortKey];
      return sortDesc ? -diff : diff;
    });
    return list;
  }, [rows, postsBySlug, sortKey, sortDesc]);

  const queryRows = useMemo(() => {
    const byKw = new Map<
      string,
      {
        keyword: string;
        category: string;
        articleCount: number;
        views: number;
        engagedViews: number;
        organicSearch: number;
        engagementRate: number;
      }
    >();

    for (const page of pageRows) {
      const kw = (page.focusKeyword || '').trim();
      if (!kw) continue;
      const key = kw.toLowerCase();
      const prev = byKw.get(key) || {
        keyword: kw,
        category: page.category,
        articleCount: 0,
        views: 0,
        engagedViews: 0,
        organicSearch: 0,
        engagementRate: 0,
      };
      prev.articleCount += 1;
      prev.views += page.views;
      prev.engagedViews += page.engagedViews;
      prev.organicSearch += page.organicSearch;
      byKw.set(key, prev);
    }

    return Array.from(byKw.values())
      .map((item) => ({
        ...item,
        engagementRate: item.views > 0 ? Math.round((item.engagedViews / item.views) * 100) : 0,
      }))
      .sort((a, b) => b.views - a.views);
  }, [pageRows]);

  const sourceList = useMemo(() => {
    const total = summary.views || 0;
    const makePct = (n: number) => (total > 0 ? Math.round((n / total) * 100) : 0);
    return [
      {
        label: 'Organik (Google/Search)',
        count: summary.organicSearch,
        pct: makePct(summary.organicSearch),
        color: 'bg-[#2563EB]',
        icon: Search,
      },
      {
        label: 'Media Sosial & Chat',
        count: summary.social,
        pct: makePct(summary.social),
        color: 'bg-[#B8894A]',
        icon: Share2,
      },
      {
        label: 'Langsung (Direct)',
        count: summary.direct,
        pct: makePct(summary.direct),
        color: 'bg-[#1E1B18]',
        icon: Globe,
      },
      {
        label: 'Rujukan (Referral)',
        count: summary.referral,
        pct: makePct(summary.referral),
        color: 'bg-emerald-600',
        icon: ExternalLink,
      },
    ];
  }, [summary]);

  return (
    <div className="space-y-5">
      {/* Header & Range Controls */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 bg-[#FFFDF9] border border-[#EAE1D3] rounded-2xl p-4">
        <div className="space-y-0.5">
          <div className="flex items-center gap-2">
            <Activity className="w-4 h-4 text-[#A67C3D]" />
            <h3 className="text-sm font-semibold text-[#1E1B18]">
              Laporan Performa &amp; Pengunjung Blog
            </h3>
          </div>
          <p className="text-[11px] text-[#756B61]">
            Data kunjungan nyata per hari (WIB) dari Firestore tanpa angka simulasi.
          </p>
        </div>

        <div className="flex items-center gap-2 flex-wrap">
          <div className="inline-flex items-center rounded-xl border border-[#E4D9C7] bg-white p-0.5">
            {([7, 28, 90] as RangeDays[]).map((d) => (
              <button
                key={d}
                type="button"
                onClick={() => setRangeDays(d)}
                className={`px-3 py-1.5 rounded-lg text-[11px] font-semibold transition-colors cursor-pointer ${
                  rangeDays === d
                    ? 'bg-[#1E1B18] text-white'
                    : 'text-[#6B6156] hover:text-[#1E1B18]'
                }`}
              >
                {d} Hari
              </button>
            ))}
          </div>
          <button
            type="button"
            onClick={() => loadAnalytics(rangeDays)}
            disabled={loading}
            className="px-3 py-1.5 rounded-xl border border-[#E4D9C7] bg-white hover:bg-[#FAF5EB] text-[#1E1B18] text-[11px] font-semibold inline-flex items-center gap-1.5 disabled:opacity-50 cursor-pointer"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
            <span>Muat Ulang</span>
          </button>
        </div>
      </div>

      {errorMsg && (
        <div className="px-4 py-3 rounded-xl text-xs bg-red-50 border border-red-200 text-red-800 flex items-center gap-2">
          <AlertCircle className="w-4 h-4 shrink-0" />
          <span>{errorMsg}</span>
        </div>
      )}

      {/* Search Console-style KPI Cards (clickable toggles for chart lines) */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5">
        <button
          type="button"
          onClick={() => toggleSeries('views')}
          className={`text-left rounded-2xl p-4 border transition-all cursor-pointer ${
            seriesVisible.views
              ? 'bg-[#FFFDF9] border-[#B8894A] shadow-sm'
              : 'bg-[#F8F3EC] border-[#EAE1D3] opacity-70'
          }`}
        >
          <div className="flex items-center justify-between text-[11px] font-medium text-[#756B61]">
            <span>Total Tayangan</span>
            <span className="w-2.5 h-2.5 rounded-full bg-[#B8894A]" />
          </div>
          <p className="text-2xl font-semibold text-[#1E1B18] tabular-nums mt-1.5">
            {loading ? '—' : summary.views.toLocaleString('id-ID')}
          </p>
          <p className="text-[11px] text-[#756B61] mt-1">
            {rangeDays} hari terakhir · klik untuk grafik
          </p>
        </button>

        <button
          type="button"
          onClick={() => toggleSeries('engagedViews')}
          className={`text-left rounded-2xl p-4 border transition-all cursor-pointer ${
            seriesVisible.engagedViews
              ? 'bg-[#FFFDF9] border-emerald-600 shadow-sm'
              : 'bg-[#F8F3EC] border-[#EAE1D3] opacity-70'
          }`}
        >
          <div className="flex items-center justify-between text-[11px] font-medium text-[#756B61]">
            <span>Pembaca Aktif</span>
            <span className="w-2.5 h-2.5 rounded-full bg-emerald-600" />
          </div>
          <p className="text-2xl font-semibold text-[#1E1B18] tabular-nums mt-1.5">
            {loading ? '—' : summary.engagedViews.toLocaleString('id-ID')}
          </p>
          <p className="text-[11px] text-emerald-700 font-medium mt-1 tabular-nums">
            Engagement {summary.engagementRate}% (≥15 dtk / 50% scroll)
          </p>
        </button>

        <button
          type="button"
          onClick={() => toggleSeries('organicSearch')}
          className={`text-left rounded-2xl p-4 border transition-all cursor-pointer ${
            seriesVisible.organicSearch
              ? 'bg-[#FFFDF9] border-[#2563EB] shadow-sm'
              : 'bg-[#F8F3EC] border-[#EAE1D3] opacity-70'
          }`}
        >
          <div className="flex items-center justify-between text-[11px] font-medium text-[#756B61]">
            <span>Traffic Organik</span>
            <span className="w-2.5 h-2.5 rounded-full bg-[#2563EB]" />
          </div>
          <p className="text-2xl font-semibold text-[#1E1B18] tabular-nums mt-1.5">
            {loading ? '—' : summary.organicSearch.toLocaleString('id-ID')}
          </p>
          <p className="text-[11px] text-[#2563EB] font-medium mt-1 tabular-nums">
            {summary.organicShare}% dari total tayangan
          </p>
        </button>

        <div className="rounded-2xl p-4 border border-[#EAE1D3] bg-[#FFFDF9]">
          <div className="flex items-center justify-between text-[11px] font-medium text-[#756B61]">
            <span>Artikel Dikunjungi</span>
            <BookOpen className="w-3.5 h-3.5 text-[#A67C3D]" />
          </div>
          <p className="text-2xl font-semibold text-[#1E1B18] tabular-nums mt-1.5">
            {loading ? '—' : `${summary.visitedCount} / ${livePostCount}`}
          </p>
          <p className="text-[11px] text-[#756B61] mt-1">
            Artikel terbit yang sudah terbaca
          </p>
        </div>
      </div>

      {/* Daily Trend Chart */}
      <div className="bg-[#FFFDF9] border border-[#EAE1D3] rounded-2xl p-5 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
          <div>
            <h4 className="text-sm font-semibold text-[#1E1B18]">
              Tren Kunjungan Harian ({rangeDays} Hari Terakhir)
            </h4>
            <p className="text-[11px] text-[#756B61]">
              Klik kartu metrik di atas untuk menampilkan atau menyembunyikan garis grafik.
            </p>
          </div>
          <div className="flex items-center gap-3 text-[11px] text-[#6B6156] flex-wrap">
            {seriesVisible.views && (
              <span className="inline-flex items-center gap-1.5">
                <span className="w-2.5 h-0.5 rounded bg-[#B8894A]" /> Tayangan
              </span>
            )}
            {seriesVisible.engagedViews && (
              <span className="inline-flex items-center gap-1.5">
                <span className="w-2.5 h-0.5 rounded bg-emerald-600" /> Pembaca Aktif
              </span>
            )}
            {seriesVisible.organicSearch && (
              <span className="inline-flex items-center gap-1.5">
                <span className="w-2.5 h-0.5 rounded bg-[#2563EB]" /> Organik
              </span>
            )}
          </div>
        </div>

        <div className="h-64 w-full">
          <ResponsiveContainer width="100%" height="100%">
            <AreaChart data={dailySeries} margin={{ top: 8, right: 12, left: -16, bottom: 0 }}>
              <defs>
                <linearGradient id="blogViewsFill" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#B8894A" stopOpacity={0.28} />
                  <stop offset="95%" stopColor="#B8894A" stopOpacity={0} />
                </linearGradient>
                <linearGradient id="blogEngagedFill" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#059669" stopOpacity={0.22} />
                  <stop offset="95%" stopColor="#059669" stopOpacity={0} />
                </linearGradient>
                <linearGradient id="blogOrganicFill" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#2563EB" stopOpacity={0.2} />
                  <stop offset="95%" stopColor="#2563EB" stopOpacity={0} />
                </linearGradient>
              </defs>
              <CartesianGrid strokeDasharray="3 3" stroke="#EFE7DA" vertical={false} />
              <XAxis
                dataKey="label"
                tick={{ fontSize: 11, fill: '#756B61' }}
                axisLine={{ stroke: '#E5DAC8' }}
                tickLine={false}
                minTickGap={rangeDays === 90 ? 28 : 16}
              />
              <YAxis
                allowDecimals={false}
                tick={{ fontSize: 11, fill: '#756B61' }}
                axisLine={false}
                tickLine={false}
              />
              <Tooltip
                contentStyle={{
                  backgroundColor: '#FFFDF9',
                  borderColor: '#E4D9C7',
                  borderRadius: '12px',
                  fontSize: '12px',
                }}
                labelFormatter={(_, payload) =>
                  payload?.[0]?.payload?.dateKey
                    ? `Tanggal: ${payload[0].payload.dateKey}`
                    : ''
                }
              />
              {seriesVisible.views && (
                <Area
                  type="monotone"
                  dataKey="views"
                  name="Tayangan"
                  stroke="#B8894A"
                  strokeWidth={2}
                  fill="url(#blogViewsFill)"
                />
              )}
              {seriesVisible.engagedViews && (
                <Area
                  type="monotone"
                  dataKey="engagedViews"
                  name="Pembaca Aktif"
                  stroke="#059669"
                  strokeWidth={2}
                  fill="url(#blogEngagedFill)"
                />
              )}
              {seriesVisible.organicSearch && (
                <Area
                  type="monotone"
                  dataKey="organicSearch"
                  name="Organik"
                  stroke="#2563EB"
                  strokeWidth={2}
                  fill="url(#blogOrganicFill)"
                />
              )}
            </AreaChart>
          </ResponsiveContainer>
        </div>

        {!loading && rows.length === 0 && (
          <div className="rounded-xl bg-[#FAF5EC] border border-[#EAE1D3] px-4 py-3 text-xs text-[#6B6156]">
            Belum ada kunjungan tercatat pada rentang {rangeDays} hari ini. Statistik mulai dari{' '}
            <strong className="text-[#1E1B18]">0</strong> dan akan terisi otomatis setiap kali
            pengunjung membuka artikel di <span className="font-mono">/blog/...</span>.
          </div>
        )}
      </div>

      {/* Sources & Devices Breakdown */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
        <div className="lg:col-span-7 bg-[#FFFDF9] border border-[#EAE1D3] rounded-2xl p-5 space-y-4">
          <div className="flex items-center justify-between">
            <h4 className="text-sm font-semibold text-[#1E1B18]">Sumber Kunjungan</h4>
            <span className="text-[11px] text-[#756B61] tabular-nums">
              {summary.views.toLocaleString('id-ID')} tayangan
            </span>
          </div>
          <div className="space-y-3">
            {sourceList.map((src) => {
              const Icon = src.icon;
              return (
                <div key={src.label} className="space-y-1.5">
                  <div className="flex items-center justify-between text-xs">
                    <span className="inline-flex items-center gap-2 text-[#24201C] font-medium">
                      <Icon className="w-3.5 h-3.5 text-[#756B61]" />
                      {src.label}
                    </span>
                    <span className="tabular-nums text-[#6B6156]">
                      <strong className="text-[#1E1B18]">{src.count.toLocaleString('id-ID')}</strong>{' '}
                      ({src.pct}%)
                    </span>
                  </div>
                  <div className="h-2 rounded-full bg-[#F1E9DC] overflow-hidden">
                    <div
                      className={`h-full rounded-full ${src.color} transition-all`}
                      style={{ width: `${src.pct}%` }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        <div className="lg:col-span-5 bg-[#FFFDF9] border border-[#EAE1D3] rounded-2xl p-5 space-y-4">
          <h4 className="text-sm font-semibold text-[#1E1B18]">Perangkat Pembaca</h4>
          <div className="grid grid-cols-2 gap-3">
            <div className="rounded-xl bg-[#FAF5EC] border border-[#EAE1D3] p-3.5 space-y-1.5">
              <div className="flex items-center gap-1.5 text-xs text-[#6B6156]">
                <Smartphone className="w-4 h-4 text-[#A67C3D]" />
                <span>Mobile</span>
              </div>
              <p className="text-xl font-semibold text-[#1E1B18] tabular-nums">
                {summary.mobileShare}%
              </p>
              <p className="text-[11px] text-[#756B61] tabular-nums">
                {summary.deviceMobile.toLocaleString('id-ID')} kunjungan
              </p>
            </div>
            <div className="rounded-xl bg-[#FAF5EC] border border-[#EAE1D3] p-3.5 space-y-1.5">
              <div className="flex items-center gap-1.5 text-xs text-[#6B6156]">
                <Monitor className="w-4 h-4 text-[#1E1B18]" />
                <span>Desktop</span>
              </div>
              <p className="text-xl font-semibold text-[#1E1B18] tabular-nums">
                {summary.desktopShare}%
              </p>
              <p className="text-[11px] text-[#756B61] tabular-nums">
                {summary.deviceDesktop.toLocaleString('id-ID')} kunjungan
              </p>
            </div>
          </div>
          <div className="h-2.5 rounded-full bg-[#F1E9DC] overflow-hidden flex">
            <div
              className="h-full bg-[#B8894A] transition-all"
              style={{ width: `${summary.mobileShare}%` }}
            />
            <div
              className="h-full bg-[#1E1B18] transition-all"
              style={{ width: `${summary.desktopShare}%` }}
            />
          </div>
        </div>
      </div>

      {/* Pages & Focus Keyword Tables (Search Console-style Tabs) */}
      <div className="bg-[#FFFDF9] border border-[#EAE1D3] rounded-2xl overflow-hidden">
        <div className="px-5 pt-4 pb-3 border-b border-[#EAE1D3] flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
          <div className="inline-flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => setTableTab('pages')}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
                tableTab === 'pages'
                  ? 'bg-[#1E1B18] text-white'
                  : 'text-[#6B6156] hover:bg-[#FAF5EC]'
              }`}
            >
              Halaman Artikel ({pageRows.length})
            </button>
            <button
              type="button"
              onClick={() => setTableTab('queries')}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
                tableTab === 'queries'
                  ? 'bg-[#1E1B18] text-white'
                  : 'text-[#6B6156] hover:bg-[#FAF5EC]'
              }`}
            >
              Focus Keyword ({queryRows.length})
            </button>
          </div>
          <span className="text-[11px] text-[#756B61]">
            Tanpa data pribadi pengunjung (hanya agregat anonim harian)
          </span>
        </div>

        {tableTab === 'pages' ? (
          pageRows.length === 0 ? (
            <div className="p-8 text-center text-xs text-[#756B61]">
              Belum ada halaman artikel yang tercatat kunjungannya dalam {rangeDays} hari terakhir.
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-xs text-left">
                <thead className="bg-[#FAF5EC] text-[#6B6156] border-b border-[#EAE1D3]">
                  <tr>
                    <th className="px-4 py-3 font-semibold">Artikel</th>
                    {(
                      [
                        { key: 'views', label: 'Tayangan' },
                        { key: 'engagedViews', label: 'Pembaca Aktif' },
                        { key: 'engagementRate', label: 'Engagement' },
                        { key: 'organicSearch', label: 'Organik' },
                        { key: 'social', label: 'Sosial' },
                      ] as { key: PageSortKey; label: string }[]
                    ).map((col) => (
                      <th key={col.key} className="px-3 py-3 font-semibold text-right whitespace-nowrap">
                        <button
                          type="button"
                          onClick={() => handleSort(col.key)}
                          className={`inline-flex items-center gap-1 cursor-pointer ${
                            sortKey === col.key ? 'text-[#1E1B18]' : 'hover:text-[#1E1B18]'
                          }`}
                        >
                          <span>{col.label}</span>
                          <ArrowUpDown className="w-3 h-3" />
                        </button>
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#F0E8DC]">
                  {pageRows.map((p) => (
                    <tr key={p.slug} className="hover:bg-[#FCF9F3]">
                      <td className="px-4 py-3 min-w-[240px]">
                        <div className="font-semibold text-[#1E1B18] line-clamp-1">{p.title}</div>
                        <div className="flex items-center gap-2 text-[11px] text-[#756B61] mt-0.5">
                          <span>{p.category}</span>
                          <span>·</span>
                          <a
                            href={`/blog/${p.slug}`}
                            target="_blank"
                            rel="noreferrer"
                            className="inline-flex items-center gap-1 text-[#A67C3D] hover:underline font-mono"
                          >
                            <span>/blog/{p.slug}</span>
                            <ExternalLink className="w-2.5 h-2.5" />
                          </a>
                        </div>
                      </td>
                      <td className="px-3 py-3 text-right font-semibold text-[#1E1B18] tabular-nums">
                        {p.views.toLocaleString('id-ID')}
                      </td>
                      <td className="px-3 py-3 text-right text-emerald-700 font-medium tabular-nums">
                        {p.engagedViews.toLocaleString('id-ID')}
                      </td>
                      <td className="px-3 py-3 text-right tabular-nums text-[#24201C]">
                        {p.engagementRate}%
                      </td>
                      <td className="px-3 py-3 text-right tabular-nums text-[#2563EB] font-medium">
                        {p.organicSearch.toLocaleString('id-ID')}
                      </td>
                      <td className="px-3 py-3 text-right tabular-nums text-[#A67C3D]">
                        {p.social.toLocaleString('id-ID')}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )
        ) : queryRows.length === 0 ? (
          <div className="p-8 text-center text-xs text-[#756B61]">
            Pemetaan performa keyword akan muncul setelah artikel yang memiliki focus keyword dikunjungi.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-xs text-left">
              <thead className="bg-[#FAF5EC] text-[#6B6156] border-b border-[#EAE1D3]">
                <tr>
                  <th className="px-4 py-3 font-semibold">Target Focus Keyword</th>
                  <th className="px-3 py-3 font-semibold">Kategori</th>
                  <th className="px-3 py-3 font-semibold text-right">Tayangan</th>
                  <th className="px-3 py-3 font-semibold text-right">Organik</th>
                  <th className="px-3 py-3 font-semibold text-right">Pembaca Aktif</th>
                  <th className="px-3 py-3 font-semibold text-right">Engagement</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#F0E8DC]">
                {queryRows.map((q) => (
                  <tr key={q.keyword.toLowerCase()} className="hover:bg-[#FCF9F3]">
                    <td className="px-4 py-3 font-semibold text-[#1E1B18]">{q.keyword}</td>
                    <td className="px-3 py-3 text-[#6B6156]">{q.category}</td>
                    <td className="px-3 py-3 text-right font-semibold text-[#1E1B18] tabular-nums">
                      {q.views.toLocaleString('id-ID')}
                    </td>
                    <td className="px-3 py-3 text-right text-[#2563EB] font-medium tabular-nums">
                      {q.organicSearch.toLocaleString('id-ID')}
                    </td>
                    <td className="px-3 py-3 text-right text-emerald-700 font-medium tabular-nums">
                      {q.engagedViews.toLocaleString('id-ID')}
                    </td>
                    <td className="px-3 py-3 text-right tabular-nums text-[#24201C]">
                      {q.engagementRate}%
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Concise GSC integration tip */}
      <div className="bg-[#FAF5EC] border border-[#E4D9C7] rounded-2xl p-4 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div className="space-y-0.5 text-xs">
          <p className="font-semibold text-[#1E1B18]">
            Ingin melihat Tayangan Google (Impressions), CTR, dan Posisi Rata-Rata?
          </p>
          <p className="text-[#6B6156]">
            Data tersebut berasal langsung dari Google. Daftarkan domain dan kirim{' '}
            <strong className="font-mono text-[#1E1B18]">/sitemap.xml</strong> di Google Search Console resmi.
          </p>
        </div>
        <a
          href="/sitemap.xml"
          target="_blank"
          rel="noreferrer"
          className="px-3.5 py-2 rounded-xl bg-[#1E1B18] hover:bg-[#332D27] text-white text-xs font-semibold inline-flex items-center gap-1.5 shrink-0"
        >
          <Globe className="w-3.5 h-3.5" />
          <span>Lihat Sitemap</span>
          <ExternalLink className="w-3 h-3" />
        </a>
      </div>
    </div>
  );
};

