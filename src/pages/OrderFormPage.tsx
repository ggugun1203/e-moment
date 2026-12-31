import React, { useEffect, useMemo, useState } from 'react';
import {
  ArrowLeft,
  Calendar,
  Check,
  CheckCircle2,
  Copy,
  Gift,
  Heart,
  Image as ImageIcon,
  Loader2,
  MapPin,
  Plus,
  Send,
  ShoppingBag,
  Sparkles,
  Trash2,
  Upload,
  User,
} from 'lucide-react';
import {
  OrderSubmissionChannel,
  OrderSubmissionDoc,
  OrderSubmissionGiftAccount,
  OrderSubmissionStoryItem,
  TemplateConfig,
} from '../types';
import { TEMPLATE_CATEGORY_LABELS } from '../data/templateRegistry';
import { submitOrderForm } from '../services/firestoreService';
import { uploadOrderImageToR2 } from '../services/r2Client';
import { compressImageFile } from '../lib/imageCompressor';
import { BrandLogo } from '../components/ui/BrandLogo';

interface OrderFormPageProps {
  templates: TemplateConfig[];
  onBackHome: () => void;
}

const CHANNEL_OPTIONS: Array<{ id: OrderSubmissionChannel; label: string }> = [
  { id: 'shopee', label: 'Shopee' },
  { id: 'tokopedia', label: 'Tokopedia' },
  { id: 'whatsapp', label: 'WhatsApp' },
  { id: 'other', label: 'Lainnya' },
];

const PACKAGE_OPTIONS = ['Varian Reguler', 'Varian Premium', 'Varian Express', 'Belum Yakin'];

function parseInitialParams() {
  if (typeof window === 'undefined') {
    return { template: '', channel: 'shopee' as OrderSubmissionChannel, order: '', pkg: 'Varian Reguler' };
  }
  const sp = new URLSearchParams(window.location.search);
  const rawChannel = (sp.get('channel') || 'shopee').toLowerCase();
  const channel: OrderSubmissionChannel =
    rawChannel === 'tokopedia' || rawChannel === 'whatsapp' || rawChannel === 'other'
      ? rawChannel
      : 'shopee';
  return {
    template: (sp.get('template') || '').trim(),
    channel,
    order: (sp.get('order') || '').trim(),
    pkg: (sp.get('package') || 'Varian Reguler').trim(),
  };
}

function formatReadableDateId(dateTimeLocal: string): string {
  if (!dateTimeLocal) return '';
  const d = new Date(dateTimeLocal);
  if (Number.isNaN(d.getTime())) return '';
  return d.toLocaleDateString('id-ID', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  });
}

function formatReadableTimeId(dateTimeLocal: string): string {
  if (!dateTimeLocal || !dateTimeLocal.includes('T')) return '08.00 WIB - Selesai';
  const timePart = dateTimeLocal.split('T')[1]?.slice(0, 5) || '08:00';
  return `${timePart.replace(':', '.')} WIB - Selesai`;
}

function formatOrderSubmitError(err: unknown): string {
  const raw = err instanceof Error ? err.message : String(err || '');
  let innerMsg = raw;
  try {
    const parsed = JSON.parse(raw) as { error?: string };
    if (parsed && typeof parsed.error === 'string') {
      innerMsg = parsed.error;
    }
  } catch {
    // plain text error
  }

  const lower = innerMsg.toLowerCase();
  if (lower.includes('missing or insufficient permissions') || lower.includes('permission-denied')) {
    return 'Data belum dapat dikirim karena izin akses server sedang diperbarui atau ada kolom wajib yang belum lengkap. Silakan muat ulang halaman lalu coba kirim ulang, atau hubungi admin via WhatsApp.';
  }
  if (lower.includes('offline') || lower.includes('unavailable') || lower.includes('network')) {
    return 'Koneksi internet sedang tidak stabil atau server sibuk. Periksa koneksi Anda lalu coba kirim ulang.';
  }
  if (lower.includes('quota')) {
    return 'Layanan sedang mengalami batas kuota harian. Silakan hubungi admin melalui WhatsApp untuk kirim data langsung.';
  }
  return innerMsg && innerMsg.length <= 220
    ? innerMsg
    : 'Maaf, formulir belum berhasil terkirim. Periksa kembali isian wajib dan koneksi internet Anda, lalu coba lagi.';
}

export const OrderFormPage: React.FC<OrderFormPageProps> = ({ templates, onBackHome }) => {
  const init = useMemo(() => parseInitialParams(), []);
  const publishedTemplates = useMemo(
    () => templates.filter((t) => t.isPublished !== false),
    [templates]
  );

  // Set page title & noindex while on buyer order form
  useEffect(() => {
    const prevTitle = document.title;
    document.title = 'Form Data Undangan Pernikahan — e-Moment';
    let robotsMeta = document.querySelector('meta[name="robots"]') as HTMLMetaElement | null;
    const createdMeta = !robotsMeta;
    const prevRobots = robotsMeta?.content || '';
    if (!robotsMeta) {
      robotsMeta = document.createElement('meta');
      robotsMeta.name = 'robots';
      document.head.appendChild(robotsMeta);
    }
    robotsMeta.content = 'noindex, nofollow';
    return () => {
      document.title = prevTitle;
      if (robotsMeta) {
        if (createdMeta) robotsMeta.remove();
        else robotsMeta.content = prevRobots;
      }
    };
  }, []);

  const [channel, setChannel] = useState<OrderSubmissionChannel>(init.channel);
  const [orderNumber, setOrderNumber] = useState(init.order);
  const [packageName, setPackageName] = useState(
    PACKAGE_OPTIONS.includes(init.pkg) ? init.pkg : 'Varian Reguler'
  );
  const [buyerWhatsapp, setBuyerWhatsapp] = useState('');
  const [buyerEmail, setBuyerEmail] = useState('');
  const [templateId, setTemplateId] = useState(() => {
    if (init.template && publishedTemplates.some((t) => t.id === init.template)) {
      return init.template;
    }
    return publishedTemplates[0]?.id || 'tpl-classic-ivory';
  });
  const [desiredSlug, setDesiredSlug] = useState('');

  // Couple info
  const [groomName, setGroomName] = useState('');
  const [groomFullName, setGroomFullName] = useState('');
  const [groomFather, setGroomFather] = useState('');
  const [groomMother, setGroomMother] = useState('');
  const [groomInstagram, setGroomInstagram] = useState('');

  const [brideName, setBrideName] = useState('');
  const [brideFullName, setBrideFullName] = useState('');
  const [brideFather, setBrideFather] = useState('');
  const [brideMother, setBrideMother] = useState('');
  const [brideInstagram, setBrideInstagram] = useState('');

  // Event schedule & venue
  const [weddingDateIso, setWeddingDateIso] = useState('2027-01-25T08:00');
  const [ceremonyDate, setCeremonyDate] = useState('Senin, 25 Januari 2027');
  const [ceremonyTime, setCeremonyTime] = useState('08.00 - 10.00 WIB');
  const [ceremonyVenue, setCeremonyVenue] = useState('');
  const [ceremonyAddress, setCeremonyAddress] = useState('');
  const [sameVenue, setSameVenue] = useState(true);
  const [noReception, setNoReception] = useState(false);
  const [receptionDate, setReceptionDate] = useState('');
  const [receptionTime, setReceptionTime] = useState('11.00 WIB - Selesai');
  const [receptionVenue, setReceptionVenue] = useState('');
  const [receptionAddress, setReceptionAddress] = useState('');
  const [mapsUrl, setMapsUrl] = useState('');

  // Photos
  const [hidePhotos, setHidePhotos] = useState(false);
  const [coverPhoto, setCoverPhoto] = useState('');
  const [groomPhoto, setGroomPhoto] = useState('');
  const [bridePhoto, setBridePhoto] = useState('');
  const [galleryPhotos, setGalleryPhotos] = useState<string[]>([]);
  const [photoDriveLink, setPhotoDriveLink] = useState('');
  const [uploadingSlot, setUploadingSlot] = useState<string | null>(null);
  const [uploadError, setUploadError] = useState<string | null>(null);

  // Optional extras
  const [openingQuote, setOpeningQuote] = useState('');
  const [musicRequest, setMusicRequest] = useState('');
  const [giftAccounts, setGiftAccounts] = useState<OrderSubmissionGiftAccount[]>([
    { bankName: '', accountNumber: '', accountHolder: '' },
  ]);
  const [loveStory, setLoveStory] = useState<OrderSubmissionStoryItem[]>([]);
  const [notes, setNotes] = useState('');

  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [submittedOrder, setSubmittedOrder] = useState<OrderSubmissionDoc | null>(null);
  const [copiedSummary, setCopiedSummary] = useState(false);

  // Ensure templateId points to a valid published template without overriding user selection
  useEffect(() => {
    if (publishedTemplates.length === 0) return;
    if (!publishedTemplates.some((t) => t.id === templateId)) {
      if (init.template && publishedTemplates.some((t) => t.id === init.template)) {
        setTemplateId(init.template);
      } else {
        setTemplateId(publishedTemplates[0].id);
      }
    }
  }, [init.template, publishedTemplates, templateId]);

  const selectedTemplate = useMemo(
    () => publishedTemplates.find((t) => t.id === templateId) || publishedTemplates[0],
    [publishedTemplates, templateId]
  );

  const handleDateIsoChange = (val: string) => {
    setWeddingDateIso(val);
    const readable = formatReadableDateId(val);
    if (readable) {
      setCeremonyDate(readable);
      if (sameVenue) setReceptionDate(readable);
    }
    const readableTime = formatReadableTimeId(val);
    if (readableTime && !ceremonyTime.trim()) {
      setCeremonyTime(readableTime);
    }
  };

  const handleUploadSinglePhoto = async (
    slot: 'cover' | 'groom' | 'bride',
    file: File | undefined
  ) => {
    if (!file) return;
    if (!file.type.startsWith('image/')) {
      setUploadError('Pilih file gambar berformat JPG, PNG, atau WebP.');
      return;
    }
    setUploadError(null);
    setUploadingSlot(slot);
    try {
      const compressed = await compressImageFile(file, {
        maxWidth: slot === 'cover' ? 1200 : 900,
        maxHeight: slot === 'cover' ? 1500 : 1200,
        initialQuality: 0.84,
        maxTargetBytes: 380 * 1024,
        preferJpeg: true,
      });
      const res = await uploadOrderImageToR2(compressed.dataUrl, {
        filename: `${slot}-${file.name.replace(/\.[^.]+$/, '')}.jpg`,
        orderRef: orderNumber || `${groomName || 'order'}-${brideName || 'baru'}`,
      });
      if (slot === 'cover') setCoverPhoto(res.imageUrl);
      if (slot === 'groom') setGroomPhoto(res.imageUrl);
      if (slot === 'bride') setBridePhoto(res.imageUrl);
    } catch (err) {
      setUploadError(
        err instanceof Error
          ? err.message
          : 'Foto gagal diunggah. Anda dapat melampirkan tautan Google Drive di bawah.'
      );
    } finally {
      setUploadingSlot(null);
    }
  };

  const handleUploadGalleryPhotos = async (files: FileList | null) => {
    if (!files || files.length === 0) return;
    const remaining = 8 - galleryPhotos.length;
    if (remaining <= 0) {
      setUploadError('Maksimal 8 foto galeri.');
      return;
    }
    setUploadError(null);
    setUploadingSlot('gallery');
    try {
      const slice = Array.from(files).slice(0, remaining);
      const uploadedUrls: string[] = [];
      for (const file of slice) {
        if (!file.type.startsWith('image/')) continue;
        const compressed = await compressImageFile(file, {
          maxWidth: 1100,
          maxHeight: 1400,
          initialQuality: 0.82,
          maxTargetBytes: 320 * 1024,
          preferJpeg: true,
        });
        const res = await uploadOrderImageToR2(compressed.dataUrl, {
          filename: `galeri-${file.name.replace(/\.[^.]+$/, '')}.jpg`,
          orderRef: orderNumber || `${groomName || 'order'}-${brideName || 'baru'}`,
        });
        uploadedUrls.push(res.imageUrl);
      }
      if (uploadedUrls.length > 0) {
        setGalleryPhotos((prev) => [...prev, ...uploadedUrls].slice(0, 8));
      }
    } catch (err) {
      setUploadError(
        err instanceof Error
          ? err.message
          : 'Sebagian foto gagal diunggah. Coba ulang atau gunakan link Google Drive.'
      );
    } finally {
      setUploadingSlot(null);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);

    if (orderNumber.trim().length < 2) {
      setErrorMsg('Mohon isi Nomor Pesanan Shopee/Tokopedia atau nama pemesan (minimal 2 karakter).');
      return;
    }
    if (buyerWhatsapp.trim().length < 6) {
      setErrorMsg('Mohon isi Nomor WhatsApp aktif agar kami mudah mengirim link preview.');
      return;
    }
    if (!groomName.trim() || !brideName.trim()) {
      setErrorMsg('Mohon lengkapi nama panggilan mempelai pria dan wanita.');
      return;
    }
    if (!ceremonyDate.trim() || !ceremonyTime.trim()) {
      setErrorMsg('Mohon lengkapi tanggal dan jam acara akad/pemberkatan.');
      return;
    }
    if (ceremonyVenue.trim().length < 2 || ceremonyAddress.trim().length < 4) {
      setErrorMsg('Mohon lengkapi nama gedung/tempat dan alamat acara.');
      return;
    }

    setSubmitting(true);
    try {
      const saved = await submitOrderForm({
        orderNumber: orderNumber.trim(),
        channel,
        packageName,
        buyerWhatsapp: buyerWhatsapp.trim(),
        buyerEmail: buyerEmail.trim(),
        templateId: selectedTemplate?.id || templateId,
        templateName: selectedTemplate?.name || 'Template Pilihan',
        desiredSlug: desiredSlug.trim(),
        groomName: groomName.trim(),
        groomFullName: (groomFullName || groomName).trim(),
        groomFather: groomFather.trim(),
        groomMother: groomMother.trim(),
        groomInstagram: groomInstagram.trim(),
        brideName: brideName.trim(),
        brideFullName: (brideFullName || brideName).trim(),
        brideFather: brideFather.trim(),
        brideMother: brideMother.trim(),
        brideInstagram: brideInstagram.trim(),
        weddingDateIso: weddingDateIso || '2027-01-25T08:00',
        ceremonyDate: ceremonyDate.trim() || 'Segera dikonfirmasi',
        ceremonyTime: ceremonyTime.trim() || '08.00 WIB - Selesai',
        ceremonyVenue: ceremonyVenue.trim(),
        ceremonyAddress: ceremonyAddress.trim(),
        receptionDate: noReception
          ? ''
          : sameVenue
            ? ceremonyDate.trim()
            : receptionDate.trim() || ceremonyDate.trim(),
        receptionTime: noReception ? '' : receptionTime.trim() || ceremonyTime.trim(),
        receptionVenue: noReception
          ? ''
          : sameVenue
            ? ceremonyVenue.trim()
            : receptionVenue.trim() || ceremonyVenue.trim(),
        receptionAddress: noReception
          ? ''
          : sameVenue
            ? ceremonyAddress.trim()
            : receptionAddress.trim() || ceremonyAddress.trim(),
        mapsUrl: mapsUrl.trim(),
        openingQuote: openingQuote.trim(),
        musicRequest: musicRequest.trim(),
        giftAccounts: giftAccounts.filter((g) => g.bankName.trim() && g.accountNumber.trim()),
        loveStory: loveStory.filter((s) => s.title.trim() || s.description.trim()),
        hidePhotos,
        coverPhoto: hidePhotos ? '' : coverPhoto,
        groomPhoto: hidePhotos ? '' : groomPhoto,
        bridePhoto: hidePhotos ? '' : bridePhoto,
        galleryPhotos: hidePhotos ? [] : galleryPhotos,
        photoDriveLink: hidePhotos ? '' : photoDriveLink.trim(),
        notes: notes.trim(),
      });
      setSubmittedOrder(saved);
      window.scrollTo({ top: 0, behavior: 'smooth' });
    } catch (err) {
      setErrorMsg(formatOrderSubmitError(err));
    } finally {
      setSubmitting(false);
    }
  };

  if (submittedOrder) {
    const channelText =
      CHANNEL_OPTIONS.find((c) => c.id === submittedOrder.channel)?.label || submittedOrder.channel;
    const uploadedCount =
      (submittedOrder.coverPhoto ? 1 : 0) +
      (submittedOrder.groomPhoto ? 1 : 0) +
      (submittedOrder.bridePhoto ? 1 : 0) +
      (submittedOrder.galleryPhotos?.length || 0);
    const photoStatusLabel = submittedOrder.hidePhotos
      ? 'Tanpa Foto (Desain Tipografi & Monogram)'
      : uploadedCount > 0
        ? `${uploadedCount} foto terunggah`
        : submittedOrder.photoDriveLink
          ? 'Via Link Google Drive'
          : 'Belum dilampirkan (menyusul / mode tipografi)';

    const summaryText = [
      `Halo Kak, saya sudah mengisi Form Data Undangan e-Moment ✅`,
      `• Kode Form: ${submittedOrder.id}`,
      `• Kanal / No. Pesanan: ${channelText} / ${submittedOrder.orderNumber}`,
      `• Paket: ${submittedOrder.packageName}`,
      `• Tema: ${submittedOrder.templateName}`,
      `• Mempelai: ${submittedOrder.groomName} & ${submittedOrder.brideName}`,
      `• Tanggal: ${submittedOrder.ceremonyDate}`,
      `• Media Foto: ${photoStatusLabel}`,
      `Mohon diproses ya Kak, terima kasih!`,
    ].join('\n');

    const handleCopySummary = async () => {
      try {
        await navigator.clipboard.writeText(summaryText);
        setCopiedSummary(true);
        window.setTimeout(() => setCopiedSummary(false), 2400);
      } catch {
        // ignore clipboard error
      }
    };

    return (
      <div className="min-h-screen bg-[#FAF7F2] text-[#24201C] px-4 py-10">
        <div className="max-w-xl mx-auto bg-[#FFFDF9] border border-[#E6DCCB] rounded-3xl p-7 sm:p-10 shadow-sm space-y-6 text-center">
          <div className="w-16 h-16 rounded-2xl bg-emerald-50 border border-emerald-200 text-emerald-700 flex items-center justify-center mx-auto">
            <CheckCircle2 className="w-9 h-9" />
          </div>
          <div className="space-y-2">
            <p className="text-[11px] font-bold uppercase tracking-[0.2em] text-[#9E7339]">
              Data Pesanan Diterima
            </p>
            <h1 className="font-serif text-2xl sm:text-3xl font-semibold text-[#1E1B18]">
              Terima kasih, {submittedOrder.groomName} &amp; {submittedOrder.brideName}!
            </h1>
            <p className="text-sm text-[#665C52] leading-relaxed">
              Seluruh data undangan dan foto Anda telah tersimpan aman. Tim kami akan segera memproses dan mengirimkan <strong>link preview</strong> melalui chat toko atau WhatsApp.
            </p>
          </div>

          <div className="rounded-2xl bg-[#FAF7F2] border border-[#EAE1D3] p-4 text-left space-y-2 text-xs">
            <div className="flex justify-between gap-3">
              <span className="text-[#756B61]">Kode Form</span>
              <span className="font-mono font-bold text-[#1E1B18]">{submittedOrder.id}</span>
            </div>
            <div className="flex justify-between gap-3">
              <span className="text-[#756B61]">No. Pesanan ({channelText})</span>
              <span className="font-semibold text-[#1E1B18]">{submittedOrder.orderNumber}</span>
            </div>
            <div className="flex justify-between gap-3">
              <span className="text-[#756B61]">Tema Pilihan</span>
              <span className="font-semibold text-[#1E1B18] text-right">{submittedOrder.templateName}</span>
            </div>
            <div className="flex justify-between gap-3">
              <span className="text-[#756B61]">Tanggal Acara</span>
              <span className="font-semibold text-[#1E1B18] text-right">{submittedOrder.ceremonyDate}</span>
            </div>
          </div>

          <div className="space-y-2.5 text-left">
            <p className="text-xs font-semibold text-[#4A4138]">
              Langkah Terakhir — Kirim konfirmasi ke chat toko {channelText}:
            </p>
            <pre className="whitespace-pre-wrap font-sans text-xs bg-white border border-[#DFD3C1] rounded-xl p-3.5 text-[#3B332C] leading-relaxed">
              {summaryText}
            </pre>
            <button
              type="button"
              onClick={handleCopySummary}
              className="w-full py-3 rounded-xl bg-[#1E1B18] hover:bg-[#322C27] text-[#DFBA74] text-sm font-semibold inline-flex items-center justify-center gap-2 transition-colors"
            >
              {copiedSummary ? (
                <>
                  <Check className="w-4 h-4" /> Konfirmasi Tersalin — Tempel ke Chat Toko
                </>
              ) : (
                <>
                  <Copy className="w-4 h-4" /> Salin Konfirmasi untuk Chat Toko
                </>
              )}
            </button>
          </div>

          <button
            type="button"
            onClick={onBackHome}
            className="text-xs font-medium text-[#756B61] hover:text-[#1E1B18] inline-flex items-center gap-1.5 pt-2"
          >
            <ArrowLeft className="w-3.5 h-3.5" /> Kembali ke Beranda e-Moment
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#FAF7F2] text-[#24201C]">
      {/* Sticky Minimal Header */}
      <header className="sticky top-0 z-30 bg-[#FFFDF9]/95 backdrop-blur-xs border-b border-[#EAE1D3]">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-3">
          <button
            type="button"
            onClick={onBackHome}
            className="flex items-center gap-3 text-left"
          >
            <BrandLogo size="sm" variant="dark" subtitle="Form Data Undangan" />
          </button>
          <span className="text-[11px] font-semibold uppercase tracking-wider text-[#8E652B] bg-[#FAF3E6] border border-[#E6D6BC] px-3 py-1 rounded-full">
            Tanpa Perlu Login
          </span>
        </div>
      </header>

      <main className="max-w-4xl mx-auto px-4 sm:px-6 py-8 sm:py-10 space-y-7">
        {/* Intro */}
        <div className="text-center max-w-2xl mx-auto space-y-2.5">
          <p className="text-[11px] font-bold uppercase tracking-[0.22em] text-[#9E7339] inline-flex items-center gap-1.5">
            <ShoppingBag className="w-3.5 h-3.5" />
            <span>Formulir Data Pembeli Shopee &amp; Tokopedia</span>
          </p>
          <h1 className="font-serif text-3xl sm:text-4xl font-semibold text-[#1E1B18]">
            Lengkapi Data Undangan Digital Anda
          </h1>
          <p className="text-sm text-[#665C52] leading-relaxed">
            Isi form berikut setelah checkout. Data dan foto Anda tersimpan aman dan hanya dapat diakses oleh tim admin kami untuk memproses undangan serta mengirim link preview.
          </p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-6">
          {/* SECTION 1: Informasi Pesanan & Tema */}
          <section className="bg-[#FFFDF9] border border-[#E6DCCB] rounded-2xl p-5 sm:p-6 space-y-4">
            <div className="flex items-center gap-2.5 border-b border-[#EFE7DA] pb-3">
              <div className="w-8 h-8 rounded-lg bg-[#1E1B18] text-[#DFBA74] flex items-center justify-center shrink-0">
                <ShoppingBag className="w-4 h-4" />
              </div>
              <div>
                <h2 className="font-serif text-lg font-semibold text-[#1E1B18]">
                  1. Informasi Pesanan &amp; Pilihan Tema
                </h2>
                <p className="text-xs text-[#756B61]">Masukkan nomor pesanan agar admin mudah mencocokkan transaksi Anda.</p>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5 text-xs">
              <label className="space-y-1.5">
                <span className="font-semibold text-[#4A4138]">Kanal Pembelian *</span>
                <select
                  value={channel}
                  onChange={(e) => setChannel(e.target.value as OrderSubmissionChannel)}
                  className="w-full px-3 py-2.5 rounded-xl border border-[#DFD3C1] bg-white"
                >
                  {CHANNEL_OPTIONS.map((opt) => (
                    <option key={opt.id} value={opt.id}>
                      {opt.label}
                    </option>
                  ))}
                </select>
              </label>

              <label className="space-y-1.5 sm:col-span-1 lg:col-span-2">
                <span className="font-semibold text-[#4A4138]">Nomor Pesanan / Username Pembeli *</span>
                <input
                  type="text"
                  required
                  value={orderNumber}
                  onChange={(e) => setOrderNumber(e.target.value)}
                  placeholder="Contoh: 261226ABC12345 atau @namaakun"
                  className="w-full px-3 py-2.5 rounded-xl border border-[#DFD3C1] bg-white"
                />
              </label>

              <label className="space-y-1.5">
                <span className="font-semibold text-[#4A4138]">Paket Dipilih *</span>
                <select
                  value={packageName}
                  onChange={(e) => setPackageName(e.target.value)}
                  className="w-full px-3 py-2.5 rounded-xl border border-[#DFD3C1] bg-white"
                >
                  {PACKAGE_OPTIONS.map((pkg) => (
                    <option key={pkg} value={pkg}>
                      {pkg}
                    </option>
                  ))}
                </select>
              </label>

              <label className="space-y-1.5 sm:col-span-1 lg:col-span-2">
                <span className="font-semibold text-[#4A4138]">Nomor WhatsApp Aktif *</span>
                <input
                  type="tel"
                  required
                  value={buyerWhatsapp}
                  onChange={(e) => setBuyerWhatsapp(e.target.value)}
                  placeholder="Contoh: 081234567890"
                  className="w-full px-3 py-2.5 rounded-xl border border-[#DFD3C1] bg-white"
                />
              </label>

              <label className="space-y-1.5 sm:col-span-1 lg:col-span-2">
                <span className="font-semibold text-[#4A4138]">Email (Opsional)</span>
                <input
                  type="email"
                  value={buyerEmail}
                  onChange={(e) => setBuyerEmail(e.target.value)}
                  placeholder="nama@email.com"
                  className="w-full px-3 py-2.5 rounded-xl border border-[#DFD3C1] bg-white"
                />
              </label>
            </div>

            {/* Template selector with live thumbnail */}
            <div className="pt-2 space-y-3 text-xs">
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5 items-end">
                <label className="space-y-1.5 sm:col-span-2">
                  <span className="font-semibold text-[#4A4138]">Pilih Template Undangan *</span>
                  <select
                    value={templateId}
                    onChange={(e) => setTemplateId(e.target.value)}
                    className="w-full px-3 py-2.5 rounded-xl border border-[#DFD3C1] bg-white font-medium"
                  >
                    {publishedTemplates.map((tpl) => (
                      <option key={tpl.id} value={tpl.id}>
                        {tpl.name} ({TEMPLATE_CATEGORY_LABELS[tpl.category] || tpl.category})
                      </option>
                    ))}
                  </select>
                </label>

                <label className="space-y-1.5">
                  <span className="font-semibold text-[#4A4138]">Link Undangan Diinginkan</span>
                  <input
                    type="text"
                    value={desiredSlug}
                    onChange={(e) => setDesiredSlug(e.target.value)}
                    placeholder="contoh: rizky-sinta"
                    className="w-full px-3 py-2.5 rounded-xl border border-[#DFD3C1] bg-white"
                  />
                </label>
              </div>

              {selectedTemplate && (
                <div className="rounded-xl border border-[#EAE1D3] bg-[#FAF7F2] p-3 flex items-center gap-3.5">
                  <img
                    src={selectedTemplate.thumbnail || selectedTemplate.previewImage}
                    alt={selectedTemplate.name}
                    className="w-16 h-20 rounded-lg object-cover border border-[#DFD3C1] shrink-0"
                  />
                  <div className="min-w-0">
                    <p className="text-[10.5px] font-bold uppercase tracking-wider text-[#9E7339]">
                      Tema Terpilih · {TEMPLATE_CATEGORY_LABELS[selectedTemplate.category] || selectedTemplate.category}
                    </p>
                    <p className="font-serif text-base font-semibold text-[#1E1B18] truncate">
                      {selectedTemplate.name}
                    </p>
                    <p className="text-[11px] text-[#665C52] line-clamp-2 mt-0.5">
                      {selectedTemplate.description}
                    </p>
                  </div>
                </div>
              )}
            </div>
          </section>

          {/* SECTION 2: Data Mempelai */}
          <section className="bg-[#FFFDF9] border border-[#E6DCCB] rounded-2xl p-5 sm:p-6 space-y-5">
            <div className="flex items-center gap-2.5 border-b border-[#EFE7DA] pb-3">
              <div className="w-8 h-8 rounded-lg bg-[#1E1B18] text-[#DFBA74] flex items-center justify-center shrink-0">
                <Heart className="w-4 h-4" />
              </div>
              <div>
                <h2 className="font-serif text-lg font-semibold text-[#1E1B18]">
                  2. Data Mempelai &amp; Orang Tua
                </h2>
                <p className="text-xs text-[#756B61]">Tulis nama lengkap beserta gelar jika ingin dicantumkan. Kolom Nama Ayah &amp; Ibu bersifat opsional dan otomatis disembunyikan bila dikosongkan.</p>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6 text-xs">
              {/* Groom */}
              <div className="space-y-3 rounded-xl bg-[#FAF7F2] border border-[#EAE1D3] p-4">
                <p className="font-serif text-sm font-semibold text-[#1E1B18] flex items-center gap-1.5">
                  <User className="w-3.5 h-3.5 text-[#9E7339]" /> Mempelai Pria
                </p>
                <label className="block space-y-1">
                  <span className="font-medium text-[#4A4138]">Nama Panggilan *</span>
                  <input
                    type="text"
                    required
                    value={groomName}
                    onChange={(e) => setGroomName(e.target.value)}
                    placeholder="Contoh: Rizky"
                    className="w-full px-3 py-2 rounded-xl border border-[#DFD3C1] bg-white"
                  />
                </label>
                <label className="block space-y-1">
                  <span className="font-medium text-[#4A4138]">Nama Lengkap &amp; Gelar *</span>
                  <input
                    type="text"
                    required
                    value={groomFullName}
                    onChange={(e) => setGroomFullName(e.target.value)}
                    placeholder="Contoh: Rizky Pratama, S.Kom"
                    className="w-full px-3 py-2 rounded-xl border border-[#DFD3C1] bg-white"
                  />
                </label>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  <label className="block space-y-1">
                    <span className="font-medium text-[#4A4138]">Nama Ayah</span>
                    <input
                      type="text"
                      value={groomFather}
                      onChange={(e) => setGroomFather(e.target.value)}
                      placeholder="Bpk. ..."
                      className="w-full px-3 py-2 rounded-xl border border-[#DFD3C1] bg-white"
                    />
                  </label>
                  <label className="block space-y-1">
                    <span className="font-medium text-[#4A4138]">Nama Ibu</span>
                    <input
                      type="text"
                      value={groomMother}
                      onChange={(e) => setGroomMother(e.target.value)}
                      placeholder="Ibu ..."
                      className="w-full px-3 py-2 rounded-xl border border-[#DFD3C1] bg-white"
                    />
                  </label>
                </div>
                <label className="block space-y-1">
                  <span className="font-medium text-[#4A4138]">Instagram (Opsional)</span>
                  <input
                    type="text"
                    value={groomInstagram}
                    onChange={(e) => setGroomInstagram(e.target.value)}
                    placeholder="@username"
                    className="w-full px-3 py-2 rounded-xl border border-[#DFD3C1] bg-white"
                  />
                </label>
              </div>

              {/* Bride */}
              <div className="space-y-3 rounded-xl bg-[#FAF7F2] border border-[#EAE1D3] p-4">
                <p className="font-serif text-sm font-semibold text-[#1E1B18] flex items-center gap-1.5">
                  <User className="w-3.5 h-3.5 text-[#9E7339]" /> Mempelai Wanita
                </p>
                <label className="block space-y-1">
                  <span className="font-medium text-[#4A4138]">Nama Panggilan *</span>
                  <input
                    type="text"
                    required
                    value={brideName}
                    onChange={(e) => setBrideName(e.target.value)}
                    placeholder="Contoh: Sinta"
                    className="w-full px-3 py-2 rounded-xl border border-[#DFD3C1] bg-white"
                  />
                </label>
                <label className="block space-y-1">
                  <span className="font-medium text-[#4A4138]">Nama Lengkap &amp; Gelar *</span>
                  <input
                    type="text"
                    required
                    value={brideFullName}
                    onChange={(e) => setBrideFullName(e.target.value)}
                    placeholder="Contoh: Sinta Maharani, S.Psi"
                    className="w-full px-3 py-2 rounded-xl border border-[#DFD3C1] bg-white"
                  />
                </label>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  <label className="block space-y-1">
                    <span className="font-medium text-[#4A4138]">Nama Ayah</span>
                    <input
                      type="text"
                      value={brideFather}
                      onChange={(e) => setBrideFather(e.target.value)}
                      placeholder="Bpk. ..."
                      className="w-full px-3 py-2 rounded-xl border border-[#DFD3C1] bg-white"
                    />
                  </label>
                  <label className="block space-y-1">
                    <span className="font-medium text-[#4A4138]">Nama Ibu</span>
                    <input
                      type="text"
                      value={brideMother}
                      onChange={(e) => setBrideMother(e.target.value)}
                      placeholder="Ibu ..."
                      className="w-full px-3 py-2 rounded-xl border border-[#DFD3C1] bg-white"
                    />
                  </label>
                </div>
                <label className="block space-y-1">
                  <span className="font-medium text-[#4A4138]">Instagram (Opsional)</span>
                  <input
                    type="text"
                    value={brideInstagram}
                    onChange={(e) => setBrideInstagram(e.target.value)}
                    placeholder="@username"
                    className="w-full px-3 py-2 rounded-xl border border-[#DFD3C1] bg-white"
                  />
                </label>
              </div>
            </div>
          </section>

          {/* SECTION 3: Jadwal & Lokasi Acara */}
          <section className="bg-[#FFFDF9] border border-[#E6DCCB] rounded-2xl p-5 sm:p-6 space-y-4">
            <div className="flex items-center gap-2.5 border-b border-[#EFE7DA] pb-3">
              <div className="w-8 h-8 rounded-lg bg-[#1E1B18] text-[#DFBA74] flex items-center justify-center shrink-0">
                <Calendar className="w-4 h-4" />
              </div>
              <div>
                <h2 className="font-serif text-lg font-semibold text-[#1E1B18]">
                  3. Jadwal &amp; Lokasi Acara
                </h2>
                <p className="text-xs text-[#756B61]">Tanggal ini juga dipakai untuk hitung mundur (countdown) otomatis.</p>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5 text-xs">
              <label className="space-y-1.5">
                <span className="font-semibold text-[#4A4138]">Tanggal &amp; Jam Utama *</span>
                <input
                  type="datetime-local"
                  required
                  value={weddingDateIso}
                  onChange={(e) => handleDateIsoChange(e.target.value)}
                  className="w-full px-3 py-2.5 rounded-xl border border-[#DFD3C1] bg-white"
                />
              </label>
              <label className="space-y-1.5">
                <span className="font-semibold text-[#4A4138]">Teks Tanggal Akad *</span>
                <input
                  type="text"
                  required
                  value={ceremonyDate}
                  onChange={(e) => setCeremonyDate(e.target.value)}
                  placeholder="Senin, 25 Januari 2027"
                  className="w-full px-3 py-2.5 rounded-xl border border-[#DFD3C1] bg-white"
                />
              </label>
              <label className="space-y-1.5">
                <span className="font-semibold text-[#4A4138]">Jam Akad / Pemberkatan *</span>
                <input
                  type="text"
                  required
                  value={ceremonyTime}
                  onChange={(e) => setCeremonyTime(e.target.value)}
                  placeholder="08.00 - 10.00 WIB"
                  className="w-full px-3 py-2.5 rounded-xl border border-[#DFD3C1] bg-white"
                />
              </label>

              <label className="space-y-1.5 sm:col-span-3">
                <span className="font-semibold text-[#4A4138]">Nama Tempat / Gedung Akad *</span>
                <input
                  type="text"
                  required
                  value={ceremonyVenue}
                  onChange={(e) => setCeremonyVenue(e.target.value)}
                  placeholder="Contoh: Masjid Agung Al-Azhar / Hotel Grand Mercure"
                  className="w-full px-3 py-2.5 rounded-xl border border-[#DFD3C1] bg-white"
                />
              </label>

              <label className="space-y-1.5 sm:col-span-3">
                <span className="font-semibold text-[#4A4138]">Alamat Lengkap *</span>
                <textarea
                  rows={2}
                  required
                  value={ceremonyAddress}
                  onChange={(e) => setCeremonyAddress(e.target.value)}
                  placeholder="Jalan, nomor, kecamatan, kota..."
                  className="w-full px-3 py-2.5 rounded-xl border border-[#DFD3C1] bg-white"
                />
              </label>
            </div>

            <div className="flex flex-col sm:flex-row sm:items-center gap-3 pt-1">
              <label className="inline-flex items-center gap-2 text-xs font-medium text-[#4A4138] cursor-pointer">
                <input
                  type="checkbox"
                  checked={noReception}
                  onChange={(e) => setNoReception(e.target.checked)}
                  className="rounded border-[#C8B9A3]"
                />
                <span>Hanya 1 acara (tanpa sesi Resepsi terpisah)</span>
              </label>
              {!noReception && (
                <label className="inline-flex items-center gap-2 text-xs font-medium text-[#4A4138] cursor-pointer">
                  <input
                    type="checkbox"
                    checked={sameVenue}
                    onChange={(e) => setSameVenue(e.target.checked)}
                    className="rounded border-[#C8B9A3]"
                  />
                  <span>Lokasi &amp; tanggal Resepsi sama dengan Akad</span>
                </label>
              )}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5 text-xs">
              {!noReception && (
                <label className="space-y-1.5">
                  <span className="font-semibold text-[#4A4138]">Jam Resepsi</span>
                  <input
                    type="text"
                    value={receptionTime}
                    onChange={(e) => setReceptionTime(e.target.value)}
                    placeholder="11.00 WIB - Selesai"
                    className="w-full px-3 py-2.5 rounded-xl border border-[#DFD3C1] bg-white"
                  />
                </label>
              )}
              <label className={`space-y-1.5 ${noReception ? 'sm:col-span-2' : ''}`}>
                <span className="font-semibold text-[#4A4138] inline-flex items-center gap-1">
                  <MapPin className="w-3.5 h-3.5 text-[#9E7339]" /> Link Google Maps (Opsional)
                </span>
                <input
                  type="url"
                  value={mapsUrl}
                  onChange={(e) => setMapsUrl(e.target.value)}
                  placeholder="https://maps.app.goo.gl/..."
                  className="w-full px-3 py-2.5 rounded-xl border border-[#DFD3C1] bg-white"
                />
              </label>

              {!noReception && !sameVenue && (
                <>
                  <label className="space-y-1.5">
                    <span className="font-semibold text-[#4A4138]">Tanggal Resepsi</span>
                    <input
                      type="text"
                      value={receptionDate}
                      onChange={(e) => setReceptionDate(e.target.value)}
                      placeholder="Selasa, 26 Januari 2027"
                      className="w-full px-3 py-2.5 rounded-xl border border-[#DFD3C1] bg-white"
                    />
                  </label>
                  <label className="space-y-1.5">
                    <span className="font-semibold text-[#4A4138]">Nama Tempat Resepsi</span>
                    <input
                      type="text"
                      value={receptionVenue}
                      onChange={(e) => setReceptionVenue(e.target.value)}
                      placeholder="Nama gedung resepsi"
                      className="w-full px-3 py-2.5 rounded-xl border border-[#DFD3C1] bg-white"
                    />
                  </label>
                  <label className="space-y-1.5 sm:col-span-2">
                    <span className="font-semibold text-[#4A4138]">Alamat Lengkap Resepsi</span>
                    <textarea
                      rows={2}
                      value={receptionAddress}
                      onChange={(e) => setReceptionAddress(e.target.value)}
                      placeholder="Alamat lokasi resepsi..."
                      className="w-full px-3 py-2.5 rounded-xl border border-[#DFD3C1] bg-white"
                    />
                  </label>
                </>
              )}
            </div>
          </section>

          {/* SECTION 4: Foto Undangan */}
          <section className="bg-[#FFFDF9] border border-[#E6DCCB] rounded-2xl p-5 sm:p-6 space-y-4">
            <div className="flex items-center gap-2.5 border-b border-[#EFE7DA] pb-3">
              <div className="w-8 h-8 rounded-lg bg-[#1E1B18] text-[#DFBA74] flex items-center justify-center shrink-0">
                <ImageIcon className="w-4 h-4" />
              </div>
              <div>
                <h2 className="font-serif text-lg font-semibold text-[#1E1B18]">
                  4. Foto Undangan (Opsional)
                </h2>
                <p className="text-xs text-[#756B61]">
                  Pilih apakah ingin menyertakan foto atau membuat undangan tampil elegan tanpa foto.
                </p>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
              <button
                type="button"
                onClick={() => setHidePhotos(false)}
                className={`p-3.5 rounded-xl border text-left transition-colors ${
                  !hidePhotos
                    ? 'bg-[#1E1B18] border-[#1E1B18] text-[#FFFDF9]'
                    : 'bg-[#FAF7F2] border-[#DFD3C1] text-[#3B332C] hover:border-[#B8894A]'
                }`}
              >
                <p className={`font-semibold ${!hidePhotos ? 'text-[#DFBA74]' : 'text-[#1E1B18]'}`}>
                  Sertakan Foto Mempelai &amp; Galeri
                </p>
                <p className={`text-[11px] mt-1 ${!hidePhotos ? 'text-white/80' : 'text-[#756B61]'}`}>
                  Unggah langsung, tempel link Google Drive, atau kosongkan dulu jika foto dikirim menyusul via WhatsApp.
                </p>
              </button>

              <button
                type="button"
                onClick={() => setHidePhotos(true)}
                className={`p-3.5 rounded-xl border text-left transition-colors ${
                  hidePhotos
                    ? 'bg-[#1E1B18] border-[#1E1B18] text-[#FFFDF9]'
                    : 'bg-[#FAF7F2] border-[#DFD3C1] text-[#3B332C] hover:border-[#B8894A]'
                }`}
              >
                <p className={`font-semibold ${hidePhotos ? 'text-[#DFBA74]' : 'text-[#1E1B18]'}`}>
                  Undangan Tanpa Foto (Mode Tipografi &amp; Monogram)
                </p>
                <p className={`text-[11px] mt-1 ${hidePhotos ? 'text-white/80' : 'text-[#756B61]'}`}>
                  Semua foto wajah &amp; galeri disembunyikan. Tampilan diganti inisial monogram &amp; tipografi elegan.
                </p>
              </button>
            </div>

            {hidePhotos ? (
              <div className="rounded-xl bg-[#FAF4E8] border border-[#E6D6BC] p-4 text-xs text-[#4A4138] leading-relaxed">
                <strong>Mode Tanpa Foto aktif:</strong> Anda tidak perlu mengunggah foto apa pun. Template pilihan Anda akan otomatis memakai desain tipografi &amp; monogram inisial mempelai tanpa menampilkan foto wajah maupun bagian galeri.
              </div>
            ) : (
              <>
                {uploadError && (
                  <div className="px-3.5 py-2.5 rounded-xl bg-amber-50 border border-amber-200 text-amber-900 text-xs">
                    {uploadError}
                  </div>
                )}

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5 text-xs">
                  {(
                    [
                      { slot: 'cover' as const, label: 'Foto Sampul Utama', value: coverPhoto, clear: () => setCoverPhoto('') },
                      { slot: 'groom' as const, label: 'Foto Mempelai Pria', value: groomPhoto, clear: () => setGroomPhoto('') },
                      { slot: 'bride' as const, label: 'Foto Mempelai Wanita', value: bridePhoto, clear: () => setBridePhoto('') },
                    ]
                  ).map((item) => (
                    <div
                      key={item.slot}
                      className="rounded-xl border border-dashed border-[#D6C8B3] bg-[#FAF7F2] p-3.5 flex flex-col items-center justify-center gap-2.5 text-center"
                    >
                      <p className="font-semibold text-[#4A4138]">{item.label}</p>
                      {item.value ? (
                        <div className="relative">
                          <img
                            src={item.value}
                            alt={item.label}
                            className="w-24 h-28 object-cover rounded-lg border border-[#DFD3C1]"
                          />
                          <button
                            type="button"
                            onClick={item.clear}
                            className="absolute -top-2 -right-2 w-6 h-6 rounded-full bg-red-600 text-white flex items-center justify-center"
                            title="Hapus foto"
                          >
                            <Trash2 className="w-3 h-3" />
                          </button>
                        </div>
                      ) : (
                        <label className="cursor-pointer px-3.5 py-2 rounded-xl bg-white border border-[#DFD3C1] hover:bg-[#F3ECE1] font-semibold text-[#1E1B18] inline-flex items-center gap-1.5">
                          {uploadingSlot === item.slot ? (
                            <>
                              <Loader2 className="w-3.5 h-3.5 animate-spin" /> Mengunggah...
                            </>
                          ) : (
                            <>
                              <Upload className="w-3.5 h-3.5 text-[#9E7339]" /> Pilih Foto
                            </>
                          )}
                          <input
                            type="file"
                            accept="image/*"
                            disabled={uploadingSlot !== null}
                            onChange={(e) => {
                              handleUploadSinglePhoto(item.slot, e.target.files?.[0]);
                              e.target.value = '';
                            }}
                            className="hidden"
                          />
                        </label>
                      )}
                    </div>
                  ))}
                </div>

                {/* Gallery Photos */}
                <div className="space-y-2.5 text-xs pt-1">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="font-semibold text-[#4A4138]">
                      Foto Galeri Prewedding ({galleryPhotos.length}/8)
                    </span>
                    {galleryPhotos.length < 8 && (
                      <label className="cursor-pointer px-3 py-1.5 rounded-lg bg-[#FAF3E6] border border-[#E6D6BC] text-[#8E652B] font-semibold inline-flex items-center gap-1.5">
                        {uploadingSlot === 'gallery' ? (
                          <>
                            <Loader2 className="w-3.5 h-3.5 animate-spin" /> Mengunggah...
                          </>
                        ) : (
                          <>
                            <Plus className="w-3.5 h-3.5" /> Tambah Foto Galeri
                          </>
                        )}
                        <input
                          type="file"
                          accept="image/*"
                          multiple
                          disabled={uploadingSlot !== null}
                          onChange={(e) => {
                            handleUploadGalleryPhotos(e.target.files);
                            e.target.value = '';
                          }}
                          className="hidden"
                        />
                      </label>
                    )}
                  </div>

                  {galleryPhotos.length > 0 && (
                    <div className="grid grid-cols-4 sm:grid-cols-8 gap-2">
                      {galleryPhotos.map((url, idx) => (
                        <div key={`${url}-${idx}`} className="relative aspect-square">
                          <img
                            src={url}
                            alt={`Galeri ${idx + 1}`}
                            className="w-full h-full object-cover rounded-lg border border-[#DFD3C1]"
                          />
                          <button
                            type="button"
                            onClick={() =>
                              setGalleryPhotos((prev) => prev.filter((_, i) => i !== idx))
                            }
                            className="absolute -top-1.5 -right-1.5 w-5 h-5 rounded-full bg-red-600 text-white flex items-center justify-center"
                          >
                            <Trash2 className="w-2.5 h-2.5" />
                          </button>
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                <label className="block space-y-1.5 text-xs pt-1">
                  <span className="font-semibold text-[#4A4138]">
                    Atau Tempel Link Google Drive Foto (Jika Foto Banyak / Resolusi Tinggi)
                  </span>
                  <input
                    type="url"
                    value={photoDriveLink}
                    onChange={(e) => setPhotoDriveLink(e.target.value)}
                    placeholder="https://drive.google.com/drive/folders/..."
                    className="w-full px-3 py-2.5 rounded-xl border border-[#DFD3C1] bg-white"
                  />
                </label>

                <p className="text-[11px] text-[#756B61] bg-[#FAF7F2] border border-[#EAE1D3] rounded-xl px-3.5 py-2.5">
                  Jika belum memiliki foto atau dikosongkan tanpa link Drive, undangan akan otomatis tampil rapi tanpa foto terlebih dahulu (tidak memunculkan foto orang lain) dan dapat ditambahkan kapan saja.
                </p>
              </>
            )}
          </section>

          {/* SECTION 5: Fitur Tambahan Opsional */}
          <section className="bg-[#FFFDF9] border border-[#E6DCCB] rounded-2xl p-5 sm:p-6 space-y-5">
            <div className="flex items-center gap-2.5 border-b border-[#EFE7DA] pb-3">
              <div className="w-8 h-8 rounded-lg bg-[#1E1B18] text-[#DFBA74] flex items-center justify-center shrink-0">
                <Sparkles className="w-4 h-4" />
              </div>
              <div>
                <h2 className="font-serif text-lg font-semibold text-[#1E1B18]">
                  5. Amplop Digital, Lagu &amp; Catatan Tambahan
                </h2>
                <p className="text-xs text-[#756B61]">Kosongkan bagian yang tidak ingin ditampilkan di undangan.</p>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5 text-xs">
              <label className="space-y-1.5">
                <span className="font-semibold text-[#4A4138]">Request Lagu Latar (Opsional)</span>
                <input
                  type="text"
                  value={musicRequest}
                  onChange={(e) => setMusicRequest(e.target.value)}
                  placeholder="Contoh: A Thousand Years - Piano Instrumental"
                  className="w-full px-3 py-2.5 rounded-xl border border-[#DFD3C1] bg-white"
                />
              </label>
              <label className="space-y-1.5">
                <span className="font-semibold text-[#4A4138]">Ayat / Kutipan Pembuka (Opsional)</span>
                <input
                  type="text"
                  value={openingQuote}
                  onChange={(e) => setOpeningQuote(e.target.value)}
                  placeholder="Contoh: QS. Ar-Rum: 21 / Kutipan favorit"
                  className="w-full px-3 py-2.5 rounded-xl border border-[#DFD3C1] bg-white"
                />
              </label>
            </div>

            {/* Digital Gift Accounts */}
            <div className="space-y-2.5 text-xs">
              <div className="flex items-center justify-between gap-2">
                <span className="font-semibold text-[#4A4138] inline-flex items-center gap-1.5">
                  <Gift className="w-3.5 h-3.5 text-[#9E7339]" /> Rekening Amplop Digital ({giftAccounts.length}/3)
                </span>
                {giftAccounts.length < 3 && (
                  <button
                    type="button"
                    onClick={() =>
                      setGiftAccounts((prev) => [
                        ...prev,
                        { bankName: '', accountNumber: '', accountHolder: '' },
                      ])
                    }
                    className="text-[11px] font-semibold text-[#8E652B] hover:text-[#1E1B18] inline-flex items-center gap-1"
                  >
                    <Plus className="w-3 h-3" /> Tambah Rekening
                  </button>
                )}
              </div>
              {giftAccounts.map((acc, idx) => (
                <div key={idx} className="grid grid-cols-1 sm:grid-cols-12 gap-2 items-center">
                  <input
                    type="text"
                    value={acc.bankName}
                    onChange={(e) =>
                      setGiftAccounts((prev) =>
                        prev.map((item, i) => (i === idx ? { ...item, bankName: e.target.value } : item))
                      )
                    }
                    placeholder="Bank / E-Wallet (BCA, Mandiri, DANA)"
                    className="sm:col-span-4 px-3 py-2 rounded-xl border border-[#DFD3C1] bg-white"
                  />
                  <input
                    type="text"
                    value={acc.accountNumber}
                    onChange={(e) =>
                      setGiftAccounts((prev) =>
                        prev.map((item, i) =>
                          i === idx ? { ...item, accountNumber: e.target.value } : item
                        )
                      )
                    }
                    placeholder="Nomor Rekening"
                    className="sm:col-span-4 px-3 py-2 rounded-xl border border-[#DFD3C1] bg-white"
                  />
                  <div className="sm:col-span-4 flex gap-2">
                    <input
                      type="text"
                      value={acc.accountHolder}
                      onChange={(e) =>
                        setGiftAccounts((prev) =>
                          prev.map((item, i) =>
                            i === idx ? { ...item, accountHolder: e.target.value } : item
                          )
                        )
                      }
                      placeholder="Atas Nama"
                      className="flex-1 px-3 py-2 rounded-xl border border-[#DFD3C1] bg-white"
                    />
                    {giftAccounts.length > 1 && (
                      <button
                        type="button"
                        onClick={() => setGiftAccounts((prev) => prev.filter((_, i) => i !== idx))}
                        className="p-2 rounded-xl border border-red-200 bg-red-50 text-red-700"
                        title="Hapus"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </div>
                </div>
              ))}
            </div>

            {/* Love Story (optional) */}
            <div className="space-y-2.5 text-xs">
              <div className="flex items-center justify-between gap-2">
                <span className="font-semibold text-[#4A4138]">
                  Kisah Cinta / Love Story ({loveStory.length}/6 — Opsional)
                </span>
                {loveStory.length < 6 && (
                  <button
                    type="button"
                    onClick={() =>
                      setLoveStory((prev) => [...prev, { year: '', title: '', description: '' }])
                    }
                    className="text-[11px] font-semibold text-[#8E652B] hover:text-[#1E1B18] inline-flex items-center gap-1"
                  >
                    <Plus className="w-3 h-3" /> Tambah Cerita
                  </button>
                )}
              </div>
              {loveStory.map((story, idx) => (
                <div key={idx} className="rounded-xl bg-[#FAF7F2] border border-[#EAE1D3] p-3 space-y-2">
                  <div className="flex gap-2">
                    <input
                      type="text"
                      value={story.year}
                      onChange={(e) =>
                        setLoveStory((prev) =>
                          prev.map((s, i) => (i === idx ? { ...s, year: e.target.value } : s))
                        )
                      }
                      placeholder="Tahun (2022)"
                      className="w-28 px-3 py-1.5 rounded-lg border border-[#DFD3C1] bg-white"
                    />
                    <input
                      type="text"
                      value={story.title}
                      onChange={(e) =>
                        setLoveStory((prev) =>
                          prev.map((s, i) => (i === idx ? { ...s, title: e.target.value } : s))
                        )
                      }
                      placeholder="Judul momen (Pertama Bertemu)"
                      className="flex-1 px-3 py-1.5 rounded-lg border border-[#DFD3C1] bg-white"
                    />
                    <button
                      type="button"
                      onClick={() => setLoveStory((prev) => prev.filter((_, i) => i !== idx))}
                      className="p-1.5 rounded-lg border border-red-200 bg-red-50 text-red-700"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                  <textarea
                    rows={2}
                    value={story.description}
                    onChange={(e) =>
                      setLoveStory((prev) =>
                        prev.map((s, i) => (i === idx ? { ...s, description: e.target.value } : s))
                      )
                    }
                    placeholder="Cerita singkat..."
                    className="w-full px-3 py-1.5 rounded-lg border border-[#DFD3C1] bg-white"
                  />
                </div>
              ))}
            </div>

            <label className="block space-y-1.5 text-xs">
              <span className="font-semibold text-[#4A4138]">Catatan / Permintaan Khusus (Opsional)</span>
              <textarea
                rows={3}
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder="Contoh: Turut mengundang nama keluarga besar, warna dresscode, alamat kirim kado fisik, dll."
                className="w-full px-3 py-2.5 rounded-xl border border-[#DFD3C1] bg-white"
              />
            </label>
          </section>

          {errorMsg && (
            <div className="px-4 py-3 rounded-xl bg-red-50 border border-red-200 text-red-900 text-xs font-medium break-words">
              {errorMsg}
            </div>
          )}

          <button
            type="submit"
            disabled={submitting || uploadingSlot !== null}
            className="w-full py-3.5 rounded-2xl bg-[#1E1B18] hover:bg-[#322C27] disabled:opacity-60 text-[#DFBA74] text-sm font-semibold shadow-sm inline-flex items-center justify-center gap-2 transition-colors"
          >
            {submitting ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" /> Mengirim Data Undangan...
              </>
            ) : (
              <>
                <Send className="w-4 h-4" /> Kirim Data Undangan Sekarang
              </>
            )}
          </button>
        </form>
      </main>
    </div>
  );
};
