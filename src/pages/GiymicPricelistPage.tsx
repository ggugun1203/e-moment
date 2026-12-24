import React, { useEffect, useMemo, useState } from 'react';
import {
  ArrowLeft,
  Calendar,
  Camera,
  Check,
  Copy,
  Disc3,
  Film,
  Instagram,
  MapPin,
  MessageCircle,
  Plus,
  Sparkles,
  User,
  Video,
  X,
} from 'lucide-react';
import {
  PricelistAddonItem,
  PricelistCategory,
  PricelistPackageItem,
  VendorPricelistDoc,
} from '../types';
import { DEFAULT_GIYMIC_PRICELIST, GIYMIC_VENDOR_ID } from '../data/giymicPricelistData';
import { fetchVendorPricelist } from '../services/firestoreService';

interface GiymicPricelistPageProps {
  onBackHome: () => void;
  isAdminUser?: boolean;
  onOpenAdminEditor?: () => void;
}

function formatRupiah(amount: number): string {
  return `Rp ${Math.max(0, Math.round(amount || 0)).toLocaleString('id-ID')}`;
}

function normalizeWaPhone(raw: string): string {
  const digits = (raw || '').replace(/\D/g, '');
  if (!digits) return '6281234567890';
  if (digits.startsWith('0')) return `62${digits.slice(1)}`;
  if (digits.startsWith('8')) return `62${digits}`;
  return digits;
}

function getAddonIcon(addon: PricelistAddonItem) {
  const key = `${addon.id} ${addon.name}`.toLowerCase();
  if (key.includes('wcc') || key.includes('reels') || key.includes('content')) {
    return Video;
  }
  if (key.includes('cinem') || key.includes('film')) {
    return Film;
  }
  if (key.includes('flash') || key.includes('disk') || key.includes('usb')) {
    return Disc3;
  }
  return Plus;
}

function parseInitialTab(): PricelistCategory {
  if (typeof window === 'undefined') return 'pernikahan';
  const params = new URLSearchParams(window.location.search);
  const q = (params.get('tab') || params.get('kategori') || '').toLowerCase();
  if (q === 'lamaran' || q === 'engagement') return 'lamaran';
  return 'pernikahan';
}

export const GiymicPricelistPage: React.FC<GiymicPricelistPageProps> = ({
  onBackHome,
  isAdminUser = false,
  onOpenAdminEditor,
}) => {
  const [pricelist, setPricelist] = useState<VendorPricelistDoc>(DEFAULT_GIYMIC_PRICELIST);
  const [loading, setLoading] = useState(true);
  const [activeCategory, setActiveCategory] = useState<PricelistCategory>(parseInitialTab);
  const [selectedAddonIds, setSelectedAddonIds] = useState<string[]>([]);
  const [bookingPkg, setBookingPkg] = useState<PricelistPackageItem | null>(null);
  const [clientName, setClientName] = useState('');
  const [eventDate, setEventDate] = useState('');
  const [eventLocation, setEventLocation] = useState('');
  const [copiedNotice, setCopiedNotice] = useState(false);

  useEffect(() => {
    let active = true;
    fetchVendorPricelist(GIYMIC_VENDOR_ID)
      .then((docData) => {
        if (active) setPricelist(docData);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    document.title = `${pricelist.brandName} — ${pricelist.headline}`;
  }, [pricelist.brandName, pricelist.headline]);

  const activePackagesByCategory = useMemo(() => {
    const allActive = (pricelist.packages || [])
      .filter((p) => p.isActive !== false)
      .sort((a, b) => (a.sortOrder || 0) - (b.sortOrder || 0));
    return {
      pernikahan: allActive.filter((p) => p.category === 'pernikahan'),
      lamaran: allActive.filter((p) => p.category === 'lamaran'),
    };
  }, [pricelist.packages]);

  const visiblePackages = activePackagesByCategory[activeCategory];

  const activeAddons = useMemo(
    () =>
      (pricelist.addons || [])
        .filter((a) => a.isActive !== false)
        .sort((a, b) => (a.sortOrder || 0) - (b.sortOrder || 0)),
    [pricelist.addons]
  );

  const selectedAddons = useMemo(
    () => activeAddons.filter((a) => selectedAddonIds.includes(a.id)),
    [activeAddons, selectedAddonIds]
  );

  const addonsSubtotal = useMemo(
    () => selectedAddons.reduce((sum, a) => sum + (Number(a.priceIdr) || 0), 0),
    [selectedAddons]
  );

  const toggleAddon = (addonId: string) => {
    setSelectedAddonIds((prev) =>
      prev.includes(addonId) ? prev.filter((id) => id !== addonId) : [...prev, addonId]
    );
  };

  const handleSelectCategory = (cat: PricelistCategory) => {
    setActiveCategory(cat);
    if (typeof window !== 'undefined') {
      const nextUrl = `${window.location.pathname}?tab=${cat}`;
      window.history.replaceState({}, '', nextUrl);
    }
  };

  const bookingTotal = (bookingPkg?.priceIdr || 0) + addonsSubtotal;

  const whatsappMessage = useMemo(() => {
    if (!bookingPkg) return '';
    const pkgTitle = `${bookingPkg.categoryPrefix} • ${bookingPkg.name}`;
    const addonLines =
      selectedAddons.length > 0
        ? selectedAddons.map((a) => `• ${a.name} (${formatRupiah(a.priceIdr)})`).join('\n')
        : '• Tidak ada tambahan plugin';

    return [
      `Halo *${pricelist.brandName}*, saya ingin booking paket dokumentasi:`,
      '',
      `*Paket Dipilih:* ${pkgTitle}`,
      `*Harga Paket:* ${formatRupiah(bookingPkg.priceIdr)}`,
      '',
      `*Tambahan Plugin:*`,
      addonLines,
      '',
      `*Total Estimasi:* ${formatRupiah(bookingTotal)}`,
      clientName.trim() ? `*Nama Pemesan:* ${clientName.trim()}` : '',
      eventDate.trim() ? `*Tanggal Acara:* ${eventDate.trim()}` : '',
      eventLocation.trim() ? `*Lokasi Acara:* ${eventLocation.trim()}` : '',
      '',
      'Mohon informasi ketersediaan jadwal & prosedur DP. Terima kasih!',
    ]
      .filter((line, idx, arr) => {
        if (line !== '') return true;
        return arr[idx - 1] !== '';
      })
      .join('\n');
  }, [bookingPkg, bookingTotal, clientName, eventDate, eventLocation, pricelist.brandName, selectedAddons]);

  const whatsappUrl = useMemo(() => {
    const phone = normalizeWaPhone(pricelist.whatsappNumber);
    return `https://wa.me/${phone}?text=${encodeURIComponent(whatsappMessage)}`;
  }, [pricelist.whatsappNumber, whatsappMessage]);

  const directConsultUrl = useMemo(() => {
    const phone = normalizeWaPhone(pricelist.whatsappNumber);
    return `https://wa.me/${phone}?text=${encodeURIComponent(
      `Halo ${pricelist.brandName}, saya ingin konsultasi paket foto lamaran & pernikahan.`
    )}`;
  }, [pricelist.brandName, pricelist.whatsappNumber]);

  const handleCopyBookingText = async () => {
    if (!whatsappMessage) return;
    try {
      await navigator.clipboard.writeText(whatsappMessage);
      setCopiedNotice(true);
      window.setTimeout(() => setCopiedNotice(false), 2400);
    } catch {
      // Ignore clipboard failure silently
    }
  };

  return (
    <div className="min-h-screen bg-[#FAF7F2] text-[#24201C] selection:bg-[#B8894A]/20">
      {/* Sticky Top Header */}
      <header className="sticky top-0 z-30 bg-[#FAF7F2]/92 backdrop-blur-md border-b border-[#EAE1D3]">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-10 h-10 rounded-xl bg-[#1E1B18] text-[#DFBA74] flex items-center justify-center shrink-0 border border-[#3E352B]">
              <Camera className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <p className="font-serif text-base sm:text-lg font-semibold text-[#1E1B18] leading-tight truncate">
                {pricelist.brandName}
              </p>
              {pricelist.locationLabel && (
                <p className="text-[11px] text-[#756B61] truncate flex items-center gap-1">
                  <MapPin className="w-3 h-3 shrink-0 text-[#B8894A]" />
                  <span>{pricelist.locationLabel}</span>
                </p>
              )}
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            {isAdminUser && onOpenAdminEditor && (
              <button
                type="button"
                onClick={onOpenAdminEditor}
                className="px-3 py-2 rounded-xl bg-[#1E1B18] hover:bg-[#312B25] text-[#DFBA74] text-xs font-semibold transition-colors"
              >
                Edit Pricelist
              </button>
            )}
            <a
              href={directConsultUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="hidden sm:inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#B8894A] hover:bg-[#A4773B] text-white text-xs font-semibold transition-colors"
            >
              <MessageCircle className="w-3.5 h-3.5" />
              <span>Tanya Admin</span>
            </a>
            <button
              type="button"
              onClick={onBackHome}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-[#DFD3C1] bg-[#FFFDF9] hover:bg-[#F3ECE1] text-xs font-medium text-[#4A4138] transition-colors"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              <span className="hidden xs:inline">e-Moment</span>
            </button>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="max-w-6xl mx-auto px-4 sm:px-6 py-10 sm:py-14">
        {/* Editorial Hero */}
        <section className="text-center max-w-2xl mx-auto mb-10 sm:mb-12">
          {pricelist.tagline && (
            <p className="text-[11px] sm:text-xs font-semibold uppercase tracking-[0.22em] text-[#9E7339] mb-3">
              {pricelist.tagline}
            </p>
          )}
          <h1 className="font-serif text-3xl sm:text-4xl lg:text-5xl font-semibold text-[#1E1B18] tracking-tight leading-[1.15]">
            {pricelist.headline}
          </h1>
          <p className="mt-4 text-sm sm:text-base text-[#665C52] leading-relaxed">
            {pricelist.subtitle}
          </p>

          {/* Segmented Category Tabs Matching Screenshot */}
          <div className="mt-8 inline-flex p-1.5 rounded-full bg-[#EFE9DE] border border-[#E3D9C9] shadow-inner">
            <button
              type="button"
              onClick={() => handleSelectCategory('pernikahan')}
              className={`min-h-[44px] px-4 sm:px-6 py-2 rounded-full text-xs sm:text-sm font-semibold flex items-center gap-2 transition-all ${
                activeCategory === 'pernikahan'
                  ? 'bg-[#FFFFFF] text-[#1E1B18] shadow-sm'
                  : 'text-[#6A6056] hover:text-[#1E1B18]'
              }`}
            >
              <span>Paket Pernikahan</span>
              <span
                className={`w-6 h-6 rounded-full text-[11px] font-bold inline-flex items-center justify-center tabular-nums ${
                  activeCategory === 'pernikahan'
                    ? 'bg-[#F4EBD9] text-[#8E652B]'
                    : 'bg-[#E3DACB] text-[#665C52]'
                }`}
              >
                {activePackagesByCategory.pernikahan.length}
              </span>
            </button>

            <button
              type="button"
              onClick={() => handleSelectCategory('lamaran')}
              className={`min-h-[44px] px-4 sm:px-6 py-2 rounded-full text-xs sm:text-sm font-semibold flex items-center gap-2 transition-all ${
                activeCategory === 'lamaran'
                  ? 'bg-[#FFFFFF] text-[#1E1B18] shadow-sm'
                  : 'text-[#6A6056] hover:text-[#1E1B18]'
              }`}
            >
              <span>Paket Lamaran</span>
              <span
                className={`w-6 h-6 rounded-full text-[11px] font-bold inline-flex items-center justify-center tabular-nums ${
                  activeCategory === 'lamaran'
                    ? 'bg-[#F4EBD9] text-[#8E652B]'
                    : 'bg-[#E3DACB] text-[#665C52]'
                }`}
              >
                {activePackagesByCategory.lamaran.length}
              </span>
            </button>
          </div>
        </section>

        {/* Loading Skeleton */}
        {loading ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-5">
            {[1, 2, 3, 4].map((idx) => (
              <div
                key={idx}
                className="h-[440px] rounded-[24px] bg-[#FFFDF9] border border-[#EAE1D3] animate-pulse"
              />
            ))}
          </div>
        ) : (
          <>
            {/* Packages Grid */}
            {visiblePackages.length === 0 ? (
              <div className="rounded-2xl bg-[#FFFDF9] border border-[#EAE1D3] p-10 text-center text-sm text-[#756B61]">
                Belum ada paket aktif untuk kategori ini. Silakan atur melalui Panel Super Admin.
              </div>
            ) : (
              <section
                aria-label={`Daftar ${activeCategory === 'pernikahan' ? 'Paket Pernikahan' : 'Paket Lamaran'}`}
                className={`grid gap-5 sm:gap-6 items-stretch ${
                  visiblePackages.length <= 2
                    ? 'grid-cols-1 md:grid-cols-2 max-w-4xl mx-auto'
                    : visiblePackages.length === 3
                      ? 'grid-cols-1 md:grid-cols-3'
                      : 'grid-cols-1 md:grid-cols-2 xl:grid-cols-4'
                }`}
              >
                {visiblePackages.map((pkg) => {
                  const hasDiscount =
                    typeof pkg.originalPriceIdr === 'number' &&
                    pkg.originalPriceIdr > pkg.priceIdr;
                  const totalWithAddons = pkg.priceIdr + addonsSubtotal;

                  return (
                    <article
                      key={pkg.id}
                      className={`rounded-[24px] bg-[#FFFFFF] flex flex-col justify-between p-6 sm:p-7 transition-all duration-200 ${
                        pkg.highlighted
                          ? 'border-[1.5px] border-[#C99B58] shadow-[0_14px_38px_-14px_rgba(184,137,74,0.28)]'
                          : 'border border-[#E7DEC9] shadow-[0_6px_24px_-12px_rgba(30,27,24,0.08)] hover:border-[#D4C3A7]'
                      }`}
                    >
                      <div>
                        {/* Optional Kicker Badge */}
                        {pkg.badgeLabel && pkg.badgeLabel.trim() ? (
                          <p className="text-[11px] font-bold uppercase tracking-[0.16em] text-[#9E7339] mb-2">
                            {pkg.badgeLabel}
                          </p>
                        ) : (
                          <div className="h-[17px] mb-2 hidden xl:block" aria-hidden="true" />
                        )}

                        {/* Serif Title */}
                        <h2 className="font-serif text-[26px] sm:text-[28px] font-semibold text-[#1E1B18] leading-snug tracking-tight">
                          {pkg.categoryPrefix} • {pkg.name}
                        </h2>

                        {/* Description */}
                        <p className="mt-2.5 text-[13.5px] text-[#665C52] leading-relaxed min-h-[44px]">
                          {pkg.subtitle}
                        </p>

                        {/* Pricing Block */}
                        <div className="mt-5">
                          {hasDiscount ? (
                            <p className="text-xs sm:text-[13px] text-[#8D8276] line-through tabular-nums">
                              {formatRupiah(pkg.originalPriceIdr || 0)}
                            </p>
                          ) : (
                            <div className="h-[18px]" aria-hidden="true" />
                          )}

                          <div className="mt-0.5 flex items-baseline gap-1.5 flex-wrap">
                            <span className="text-[28px] sm:text-[31px] font-bold text-[#1E1B18] tracking-tight tabular-nums leading-none">
                              {formatRupiah(pkg.priceIdr)}
                            </span>
                            <span className="text-xs sm:text-[13px] text-[#756B61] font-medium">
                              {pkg.unitLabel || '/ paket'}
                            </span>
                          </div>

                          {addonsSubtotal > 0 && (
                            <p className="mt-2 text-[11.5px] font-medium text-[#8C6329] bg-[#FAF4E8] border border-[#EADBC2] rounded-lg px-2.5 py-1.5 tabular-nums">
                              + {selectedAddons.length} Plugin ({formatRupiah(addonsSubtotal)}) ={' '}
                              <strong className="text-[#1E1B18]">
                                {formatRupiah(totalWithAddons)}
                              </strong>
                            </p>
                          )}
                        </div>

                        {/* Ideal For Note */}
                        {pkg.idealForNote && (
                          <p className="mt-4 text-[12.5px] text-[#756B61] leading-relaxed">
                            {pkg.idealForNote}
                          </p>
                        )}

                        <hr className="my-5 border-[#EFE7DA]" />

                        {/* Features List */}
                        <ul className="space-y-2.5 mb-7">
                          {(pkg.features || []).map((feat, fIdx) => (
                            <li
                              key={`${pkg.id}-feat-${fIdx}`}
                              className="flex items-start gap-2.5 text-[13px] text-[#433B33] leading-snug"
                            >
                              <Check
                                className="w-4 h-4 shrink-0 text-[#1F7A4C] mt-0.5"
                                strokeWidth={2.5}
                              />
                              <span>{feat}</span>
                            </li>
                          ))}
                        </ul>
                      </div>

                      {/* CTA Button */}
                      <button
                        type="button"
                        onClick={() => setBookingPkg(pkg)}
                        className="w-full min-h-[48px] py-3 px-5 rounded-full bg-[#B6894A] hover:bg-[#9E7339] active:scale-[0.99] text-[#1E1B18] hover:text-white font-semibold text-sm transition-all shadow-xs"
                      >
                        Book sekarang
                      </button>
                    </article>
                  );
                })}
              </section>
            )}

            {/* Tambahan / Plugin Add-ons Section */}
            {activeAddons.length > 0 && (
              <section className="mt-12 sm:mt-14">
                <div className="rounded-[26px] bg-[#FFFDF9] border border-[#E5DAC8] p-6 sm:p-8 shadow-xs">
                  <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-6">
                    <div>
                      <p className="text-[11px] font-bold uppercase tracking-[0.18em] text-[#9E7339] flex items-center gap-1.5">
                        <Sparkles className="w-3.5 h-3.5" />
                        <span>Tambahan Opsional (Add-On Plugin)</span>
                      </p>
                      <h2 className="mt-1 font-serif text-2xl sm:text-3xl font-semibold text-[#1E1B18]">
                        Lengkapi Paket Foto dengan Video &amp; Arsip Fisik
                      </h2>
                      <p className="mt-1.5 text-xs sm:text-sm text-[#665C52]">
                        Centang tambahan di bawah ini untuk langsung menghitung estimasi biaya saat klik{' '}
                        <strong className="text-[#1E1B18]">Book sekarang</strong>.
                      </p>
                    </div>

                    {selectedAddons.length > 0 && (
                      <div className="shrink-0 px-4 py-2.5 rounded-xl bg-[#FAF4E8] border border-[#E4D1B1] text-xs">
                        <span className="text-[#6E5C43]">Plugin dipilih ({selectedAddons.length}): </span>
                        <strong className="text-[#1E1B18] tabular-nums">
                          +{formatRupiah(addonsSubtotal)}
                        </strong>
                      </div>
                    )}
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                    {activeAddons.map((addon) => {
                      const checked = selectedAddonIds.includes(addon.id);
                      const AddonIcon = getAddonIcon(addon);
                      return (
                        <button
                          key={addon.id}
                          type="button"
                          onClick={() => toggleAddon(addon.id)}
                          aria-pressed={checked}
                          className={`text-left rounded-2xl p-5 border transition-all flex flex-col justify-between gap-4 ${
                            checked
                              ? 'bg-[#FDF8EE] border-[#B8894A] ring-2 ring-[#B8894A]/20'
                              : 'bg-[#FFFFFF] border-[#EAE1D3] hover:border-[#CDBBA0]'
                          }`}
                        >
                          <div>
                            <div className="flex items-start justify-between gap-3">
                              <div className="flex items-center gap-2.5">
                                <div
                                  className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 ${
                                    checked
                                      ? 'bg-[#B8894A] text-white'
                                      : 'bg-[#F3ECE1] text-[#8E652B]'
                                  }`}
                                >
                                  <AddonIcon className="w-4 h-4" />
                                </div>
                                <div>
                                  {addon.tag && (
                                    <p className="text-[10px] font-semibold uppercase tracking-wider text-[#9E7339]">
                                      {addon.tag}
                                    </p>
                                  )}
                                  <h3 className="font-serif text-base font-semibold text-[#1E1B18] leading-snug">
                                    {addon.name}
                                  </h3>
                                </div>
                              </div>

                              <span
                                className={`w-5 h-5 rounded-md border flex items-center justify-center shrink-0 mt-0.5 ${
                                  checked
                                    ? 'bg-[#B8894A] border-[#B8894A] text-white'
                                    : 'border-[#CFC3B0] bg-white'
                                }`}
                              >
                                {checked && <Check className="w-3.5 h-3.5" strokeWidth={3} />}
                              </span>
                            </div>

                            <p className="mt-3 text-xs text-[#665C52] leading-relaxed">
                              {addon.description}
                            </p>
                          </div>

                          <div className="pt-3 border-t border-[#EFE7DA] flex items-baseline justify-between gap-2">
                            <div>
                              <span className="text-lg font-bold text-[#1E1B18] tabular-nums">
                                +{formatRupiah(addon.priceIdr)}
                              </span>{' '}
                              <span className="text-[11px] text-[#756B61]">
                                {addon.unitLabel}
                              </span>
                            </div>
                            <span
                              className={`text-[11px] font-semibold ${
                                checked ? 'text-[#8E652B]' : 'text-[#756B61]'
                              }`}
                            >
                              {checked ? 'Ditambahkan' : 'Pilih tambahan'}
                            </span>
                          </div>
                        </button>
                      );
                    })}
                  </div>
                </div>
              </section>
            )}
          </>
        )}

        {/* Footer */}
        <footer className="mt-14 pt-8 border-t border-[#E6DCCB] flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-[#756B61]">
          <p className="text-center sm:text-left max-w-xl leading-relaxed">
            {pricelist.footerNote}
          </p>
          <div className="flex items-center gap-3 shrink-0">
            {pricelist.instagramHandle && (
              <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#FFFDF9] border border-[#E6DCCB] text-[#433B33]">
                <Instagram className="w-3.5 h-3.5 text-[#B8894A]" />
                <span>{pricelist.instagramHandle}</span>
              </span>
            )}
            <a
              href={directConsultUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg bg-[#1E1B18] text-[#DFBA74] font-semibold"
            >
              <MessageCircle className="w-3.5 h-3.5" />
              <span>WhatsApp {pricelist.brandName}</span>
            </a>
          </div>
        </footer>
      </main>

      {/* Booking & Estimator Modal */}
      {bookingPkg && (
        <div
          className="fixed inset-0 z-50 bg-black/55 backdrop-blur-xs flex items-end sm:items-center justify-center p-0 sm:p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="booking-modal-title"
        >
          <div className="w-full sm:max-w-lg rounded-t-3xl sm:rounded-3xl bg-[#FFFDF9] border border-[#E5DAC8] shadow-2xl overflow-hidden max-h-[92vh] flex flex-col">
            <div className="px-6 py-4 border-b border-[#EFE7DA] flex items-center justify-between gap-3 bg-[#FAF7F2]">
              <div>
                <p className="text-[11px] font-bold uppercase tracking-wider text-[#9E7339]">
                  Konfirmasi Booking {pricelist.brandName}
                </p>
                <h3
                  id="booking-modal-title"
                  className="font-serif text-xl font-semibold text-[#1E1B18]"
                >
                  {bookingPkg.categoryPrefix} • {bookingPkg.name}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setBookingPkg(null)}
                className="w-9 h-9 rounded-full border border-[#E2D6C3] bg-white hover:bg-[#F3ECE1] flex items-center justify-center text-[#595047]"
                aria-label="Tutup dialog booking"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-6 overflow-y-auto space-y-5">
              {/* Selected Package Summary */}
              <div className="rounded-2xl bg-[#FAF7F2] border border-[#EAE1D3] p-4 flex items-center justify-between gap-3">
                <div>
                  <p className="text-xs text-[#756B61]">Harga Paket Utama</p>
                  <p className="font-serif text-base font-semibold text-[#1E1B18]">
                    {bookingPkg.categoryPrefix} • {bookingPkg.name}
                  </p>
                </div>
                <p className="text-base font-bold text-[#1E1B18] tabular-nums">
                  {formatRupiah(bookingPkg.priceIdr)}
                </p>
              </div>

              {/* Quick Addon Checkboxes */}
              {activeAddons.length > 0 && (
                <div className="space-y-2">
                  <p className="text-xs font-semibold text-[#433B33]">
                    Tambahan Plugin (Opsional)
                  </p>
                  <div className="space-y-2">
                    {activeAddons.map((addon) => {
                      const checked = selectedAddonIds.includes(addon.id);
                      return (
                        <button
                          key={addon.id}
                          type="button"
                          onClick={() => toggleAddon(addon.id)}
                          className={`w-full text-left px-3.5 py-2.5 rounded-xl border flex items-center justify-between gap-3 transition-colors ${
                            checked
                              ? 'bg-[#FDF8EE] border-[#B8894A]'
                              : 'bg-white border-[#EAE1D3] hover:border-[#D3C4AE]'
                          }`}
                        >
                          <div className="flex items-center gap-2.5 min-w-0">
                            <span
                              className={`w-4 h-4 rounded border flex items-center justify-center shrink-0 ${
                                checked
                                  ? 'bg-[#B8894A] border-[#B8894A] text-white'
                                  : 'border-[#CFC3B0] bg-white'
                              }`}
                            >
                              {checked && <Check className="w-3 h-3" strokeWidth={3} />}
                            </span>
                            <span className="text-xs font-medium text-[#24201C] truncate">
                              {addon.name}
                            </span>
                          </div>
                          <span className="text-xs font-bold text-[#1E1B18] shrink-0 tabular-nums">
                            +{formatRupiah(addon.priceIdr)}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}

              {/* Optional Client Details */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <label className="block space-y-1">
                  <span className="text-[11px] font-medium text-[#595047] flex items-center gap-1">
                    <User className="w-3 h-3 text-[#B8894A]" /> Nama Pemesan (Opsional)
                  </span>
                  <input
                    type="text"
                    value={clientName}
                    onChange={(e) => setClientName(e.target.value)}
                    placeholder="Contoh: Rania & Dimas"
                    className="w-full px-3 py-2 rounded-xl border border-[#DFD3C1] bg-white text-xs text-[#1E1B18] focus:outline-none focus:border-[#B8894A]"
                  />
                </label>

                <label className="block space-y-1">
                  <span className="text-[11px] font-medium text-[#595047] flex items-center gap-1">
                    <Calendar className="w-3 h-3 text-[#B8894A]" /> Tanggal Acara (Opsional)
                  </span>
                  <input
                    type="text"
                    value={eventDate}
                    onChange={(e) => setEventDate(e.target.value)}
                    placeholder="Contoh: 18 Mei 2027"
                    className="w-full px-3 py-2 rounded-xl border border-[#DFD3C1] bg-white text-xs text-[#1E1B18] focus:outline-none focus:border-[#B8894A]"
                  />
                </label>

                <label className="block space-y-1 sm:col-span-2">
                  <span className="text-[11px] font-medium text-[#595047] flex items-center gap-1">
                    <MapPin className="w-3 h-3 text-[#B8894A]" /> Lokasi / Kota Acara (Opsional)
                  </span>
                  <input
                    type="text"
                    value={eventLocation}
                    onChange={(e) => setEventLocation(e.target.value)}
                    placeholder="Contoh: Gedung Graha Pratama, Bekasi"
                    className="w-full px-3 py-2 rounded-xl border border-[#DFD3C1] bg-white text-xs text-[#1E1B18] focus:outline-none focus:border-[#B8894A]"
                  />
                </label>
              </div>

              {/* Live Total Bar */}
              <div className="rounded-2xl bg-[#1E1B18] text-[#FAF7F2] px-4 py-3.5 flex items-center justify-between gap-3">
                <div>
                  <p className="text-[11px] text-[#C8BEB2]">Total Estimasi Paket + Plugin</p>
                  <p className="text-xs text-[#DFBA74]">
                    {selectedAddons.length > 0
                      ? `${selectedAddons.length} tambahan plugin dipilih`
                      : 'Tanpa tambahan plugin'}
                  </p>
                </div>
                <p className="text-xl font-bold text-[#DFBA74] tabular-nums">
                  {formatRupiah(bookingTotal)}
                </p>
              </div>
            </div>

            {/* Footer Actions */}
            <div className="px-6 py-4 border-t border-[#EFE7DA] bg-[#FAF7F2] flex flex-col sm:flex-row gap-2.5">
              <button
                type="button"
                onClick={handleCopyBookingText}
                className="sm:w-auto min-h-[44px] px-4 py-2.5 rounded-full border border-[#DFD3C1] bg-white hover:bg-[#F3ECE1] text-xs font-semibold text-[#433B33] flex items-center justify-center gap-1.5"
              >
                <Copy className="w-3.5 h-3.5" />
                <span>{copiedNotice ? 'Tersalin!' : 'Salin Detail'}</span>
              </button>
              <a
                href={whatsappUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="flex-1 min-h-[44px] py-2.5 px-5 rounded-full bg-[#B8894A] hover:bg-[#9E7339] text-white text-sm font-semibold flex items-center justify-center gap-2 transition-colors"
              >
                <MessageCircle className="w-4 h-4" />
                <span>Lanjut Booking via WhatsApp</span>
              </a>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
