import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowUpRight,
  Calendar,
  Check,
  ChevronLeft,
  ChevronRight,
  Copy,
  Gift,
  Heart,
  Instagram,
  Link2,
  MailOpen,
  MapPin,
  Pause,
  Play,
  QrCode,
  Send,
  Share2,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import { HeroLayoutVariant, InvitationDoc, SectionType, WishDoc } from '../../types';
import {
  CarouselThemePack,
  getCarouselThemePack,
  isCarouselPhotoVariant,
} from '../../lib/carouselThemes';
import { GENERATED_ASSETS } from '../../lib/assets';
import { claimRevealBatchDelay, findScrollParent } from '../../lib/useElementRevealObserver';
import { formatParentLine, resolveCouplePortraits } from '../../lib/couplePortraits';
import { ScrollRevealItem } from './ScrollRevealItem';
import { useInvitationShare } from './useInvitationShare';

export { isCarouselPhotoVariant };

// ==================== HELPERS ====================

function parseInstagramLink(raw?: string): { handle: string; url: string } | null {
  if (!raw) return null;
  const cleaned = raw
    .trim()
    .replace(/^https?:\/\/(www\.)?instagram\.com\//i, '')
    .replace(/^@+/, '')
    .replace(/[/?#].*$/, '')
    .trim();
  if (!cleaned || !/^[a-zA-Z0-9._]+$/.test(cleaned)) return null;
  return { handle: `@${cleaned}`, url: `https://instagram.com/${cleaned}` };
}

function formatDisplayDate(dateStr?: string): string {
  if (!dateStr?.trim()) return '';
  const parsed = new Date(dateStr);
  if (Number.isNaN(parsed.getTime())) return dateStr;
  return new Intl.DateTimeFormat('id-ID', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  }).format(parsed);
}

function buildSlideList(pack: CarouselThemePack, invitation?: InvitationDoc): string[] {
  if (invitation?.content.hidePhotos) return [];
  const custom = [
    invitation?.content.coverPhoto,
    ...(invitation?.content.galleryPhotos || []),
  ].filter((u): u is string => Boolean(u && u.trim()));

  const merged = [...custom, ...pack.slides];
  const unique: string[] = [];
  for (const url of merged) {
    if (!unique.includes(url)) unique.push(url);
  }
  return unique.slice(0, 6);
}

const RevealSection: React.FC<{
  id?: string;
  animClass: string;
  className?: string;
  children: React.ReactNode;
}> = ({ id, animClass, className = '', children }) => {
  const ref = useRef<HTMLElement | null>(null);
  const [visible, setVisible] = useState(false);
  const [delayMs, setDelayMs] = useState(0);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;

    const doc = el.ownerDocument || document;
    const win = doc.defaultView || window;
    const reduceMotion = win.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    if (reduceMotion || typeof IntersectionObserver === 'undefined') {
      setVisible(true);
      return;
    }

    const scrollRoot = findScrollParent(el);
    const scopeKey: object = scrollRoot || doc.body;
    let triggered = false;

    const triggerNow = () => {
      if (triggered) return;
      triggered = true;
      const d = claimRevealBatchDelay(scopeKey, 200, 4);
      if (d > 0) setDelayMs(d);
      setVisible(true);
    };

    const checkPosition = () => {
      const rect = el.getBoundingClientRect();
      if (rect.height === 0 && rect.width === 0) return false;
      if (scrollRoot) {
        const rootRect = scrollRoot.getBoundingClientRect();
        const triggerLine = rootRect.top + rootRect.height * 0.78;
        const nearBottom =
          scrollRoot.scrollTop + scrollRoot.clientHeight >= scrollRoot.scrollHeight - 48;
        if (rect.top <= triggerLine || nearBottom) {
          triggerNow();
          return true;
        }
      } else {
        const triggerLine = win.innerHeight * 0.78;
        const nearBottom =
          win.scrollY + win.innerHeight >= doc.documentElement.scrollHeight - 48;
        if (rect.top <= triggerLine || nearBottom) {
          triggerNow();
          return true;
        }
      }
      return false;
    };

    const obs = new (win.IntersectionObserver || IntersectionObserver)(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) {
            triggerNow();
            obs.disconnect();
            break;
          }
        }
      },
      { root: scrollRoot, threshold: 0.08, rootMargin: '0px 0px -15% 0px' }
    );
    obs.observe(el);

    const scrollTarget: HTMLElement | Window = scrollRoot || win;
    const onScroll = () => {
      if (checkPosition()) {
        obs.disconnect();
        scrollTarget.removeEventListener('scroll', onScroll);
      }
    };
    scrollTarget.addEventListener('scroll', onScroll, { passive: true });
    const t1 = win.setTimeout(checkPosition, 100);
    const t2 = win.setTimeout(checkPosition, 400);

    return () => {
      win.clearTimeout(t1);
      win.clearTimeout(t2);
      obs.disconnect();
      scrollTarget.removeEventListener('scroll', onScroll);
    };
  }, []);

  return (
    <section
      id={id}
      ref={ref}
      className={`c-anim ${animClass} ${visible ? 'c-anim-in' : ''} ${className}`}
      style={delayMs > 0 ? { transitionDelay: `${delayMs}ms` } : undefined}
    >
      {children}
    </section>
  );
};

// Reusable RSVP + Wishes Form Body styled via props so each template keeps its own surface identity
const RsvpAndWishesBlock: React.FC<{
  pack: CarouselThemePack;
  wishes: WishDoc[];
  glass?: boolean;
  sharp?: boolean;
  rsvpName: string;
  setRsvpName: (v: string) => void;
  rsvpStatus: 'attending' | 'not_attending' | 'pending';
  setRsvpStatus: (v: 'attending' | 'not_attending' | 'pending') => void;
  rsvpCount: number;
  setRsvpCount: (v: number) => void;
  rsvpMsg: string;
  setRsvpMsg: (v: string) => void;
  rsvpBusy: boolean;
  rsvpDone: boolean;
  onRsvp: (e: React.FormEvent) => void;
  wishName: string;
  setWishName: (v: string) => void;
  wishRelation: string;
  setWishRelation: (v: string) => void;
  wishText: string;
  setWishText: (v: string) => void;
  wishBusy: boolean;
  onWish: (e: React.FormEvent) => void;
}> = ({
  pack,
  wishes,
  glass = false,
  sharp = false,
  rsvpName,
  setRsvpName,
  rsvpStatus,
  setRsvpStatus,
  rsvpCount,
  setRsvpCount,
  rsvpMsg,
  setRsvpMsg,
  rsvpBusy,
  rsvpDone,
  onRsvp,
  wishName,
  setWishName,
  wishRelation,
  setWishRelation,
  wishText,
  setWishText,
  wishBusy,
  onWish,
}) => {
  const cardStyle: React.CSSProperties = {
    backgroundColor: glass
      ? pack.isDark
        ? 'rgba(12, 16, 18, 0.58)'
        : 'rgba(255, 253, 249, 0.80)'
      : pack.surface,
    border: `1px solid ${pack.border}`,
    borderRadius: sharp ? '2px' : pack.radiusCard,
    backdropFilter: glass ? 'blur(14px)' : undefined,
    WebkitBackdropFilter: glass ? 'blur(14px)' : undefined,
  };

  const inputStyle: React.CSSProperties = {
    backgroundColor: glass
      ? pack.isDark
        ? 'rgba(255,255,255,0.08)'
        : 'rgba(255,255,255,0.72)'
      : pack.surfaceAlt,
    color: pack.text,
    border: `1px solid ${pack.border}`,
    borderRadius: sharp ? '2px' : '12px',
  };

  return (
    <div className="space-y-4">
      <form onSubmit={onRsvp} className="p-5 space-y-3 text-xs c-anim-child c-anim-tilt c-anim-stagger-1" style={cardStyle}>
        <input
          type="text"
          required
          value={rsvpName}
          onChange={(e) => setRsvpName(e.target.value)}
          placeholder="Nama lengkap Anda"
          className="w-full px-3.5 py-2.5 outline-none c-anim-child c-anim-up c-anim-stagger-2"
          style={inputStyle}
        />
        <div className="grid grid-cols-2 gap-2 c-anim-child c-anim-up c-anim-stagger-3">
          {(
            [
              { id: 'attending', label: 'Hadir' },
              { id: 'not_attending', label: 'Berhalangan' },
            ] as const
          ).map((opt) => (
            <button
              key={opt.id}
              type="button"
              onClick={() => setRsvpStatus(opt.id)}
              className="py-2 font-semibold transition-colors"
              style={{
                borderRadius: sharp ? '2px' : '10px',
                backgroundColor: rsvpStatus === opt.id ? pack.accent : 'transparent',
                color: rsvpStatus === opt.id ? pack.accentText : pack.text,
                border: `1px solid ${rsvpStatus === opt.id ? pack.accent : pack.border}`,
              }}
            >
              {opt.label}
            </button>
          ))}
        </div>
        {rsvpStatus === 'attending' && (
          <input
            type="number"
            min={1}
            max={10}
            value={rsvpCount}
            onChange={(e) => setRsvpCount(Number(e.target.value) || 1)}
            className="w-full px-3.5 py-2.5 outline-none tabular-nums"
            style={inputStyle}
          />
        )}
        <textarea
          rows={2}
          value={rsvpMsg}
          onChange={(e) => setRsvpMsg(e.target.value)}
          placeholder="Catatan kehadiran (opsional)"
          className="w-full px-3.5 py-2.5 outline-none c-anim-child c-anim-up c-anim-stagger-4"
          style={inputStyle}
        />
        <button
          type="submit"
          disabled={rsvpBusy}
          className="w-full py-2.5 font-semibold inline-flex items-center justify-center gap-2 transition-transform active:scale-[0.98] c-anim-child c-anim-zoom c-anim-stagger-5"
          style={{
            borderRadius: sharp ? '2px' : '999px',
            backgroundColor: pack.accent,
            color: pack.accentText,
          }}
        >
          <Send className="w-3.5 h-3.5" />
          <span>{rsvpBusy ? 'Mengirim...' : rsvpDone ? 'Konfirmasi Terkirim' : 'Kirim Konfirmasi'}</span>
        </button>
      </form>

      <form onSubmit={onWish} className="p-5 space-y-3 text-xs c-anim-child c-anim-card-deal c-anim-stagger-2" style={cardStyle}>
        <h3 className="text-base font-semibold c-anim-child c-anim-left c-anim-stagger-3" style={{ fontFamily: pack.displayFont, color: pack.text }}>
          Ucapan &amp; Doa Restu
        </h3>
        <div className="grid grid-cols-2 gap-2 c-anim-child c-anim-up c-anim-stagger-3">
          <input
            type="text"
            required
            value={wishName}
            onChange={(e) => setWishName(e.target.value)}
            placeholder="Nama Anda"
            className="px-3 py-2 outline-none"
            style={inputStyle}
          />
          <input
            type="text"
            value={wishRelation}
            onChange={(e) => setWishRelation(e.target.value)}
            placeholder="Relasi"
            className="px-3 py-2 outline-none"
            style={inputStyle}
          />
        </div>
        <textarea
          rows={2}
          required
          value={wishText}
          onChange={(e) => setWishText(e.target.value)}
          placeholder="Tuliskan doa terbaik untuk kedua mempelai..."
          className="w-full px-3.5 py-2.5 outline-none c-anim-child c-anim-up c-anim-stagger-4"
          style={inputStyle}
        />
        <button
          type="submit"
          disabled={wishBusy}
          className="px-5 py-2 font-semibold c-anim-child c-anim-zoom c-anim-stagger-5"
          style={{
            borderRadius: sharp ? '2px' : '999px',
            backgroundColor: pack.text,
            color: pack.bg,
          }}
        >
          {wishBusy ? 'Mengirim...' : 'Kirim Ucapan'}
        </button>
      </form>

      {wishes.length > 0 && (
        <div className="space-y-2">
          {wishes.slice(0, 6).map((w, idx) => (
            <div
              key={w.id}
              className={`p-3.5 text-xs c-anim-child ${
                idx % 2 === 0 ? 'c-anim-left' : 'c-anim-right'
              } c-anim-stagger-${Math.min(idx + 1, 6)}`}
              style={cardStyle}
            >
              <p className="font-semibold" style={{ color: pack.text }}>
                {w.authorName}
                {w.relation && <span style={{ color: pack.muted }}> · {w.relation}</span>}
              </p>
              <p className="mt-1 leading-relaxed" style={{ color: pack.muted }}>{w.message}</p>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};

const QrSharePassBlock: React.FC<{
  pack: CarouselThemePack;
  glass?: boolean;
  sharp?: boolean;
  guestName?: string;
  showQr: boolean;
  showShare: boolean;
  qrDataUrl: string;
  waShareUrl: string;
  copiedLink: boolean;
  onCopyLink: () => void;
}> = ({
  pack,
  glass = false,
  sharp = false,
  guestName,
  showQr,
  showShare,
  qrDataUrl,
  waShareUrl,
  copiedLink,
  onCopyLink,
}) => {
  if (!showQr && !showShare) return null;

  const cardStyle: React.CSSProperties = {
    backgroundColor: glass
      ? pack.isDark
        ? 'rgba(12, 16, 18, 0.58)'
        : 'rgba(255, 253, 249, 0.80)'
      : pack.surface,
    border: `1px solid ${pack.border}`,
    borderRadius: sharp ? '2px' : pack.radiusCard,
    backdropFilter: glass ? 'blur(14px)' : undefined,
    WebkitBackdropFilter: glass ? 'blur(14px)' : undefined,
  };

  return (
    <div className="p-5 text-center space-y-4 c-anim-child c-anim-tilt c-anim-stagger-1" style={cardStyle}>
      <div className="space-y-1">
        <p className="text-[10px] font-mono uppercase tracking-[0.2em]" style={{ color: pack.accent }}>
          Akses Tamu &amp; Bagikan
        </p>
        <h3 className="text-xl font-medium" style={{ fontFamily: pack.displayFont, color: pack.text }}>
          Tiket Check-In Digital
        </h3>
      </div>

      {showQr && qrDataUrl && (
        <div className="flex flex-col items-center space-y-2">
          <div
            className="p-2.5 bg-white border"
            style={{ borderColor: pack.border, borderRadius: sharp ? '2px' : '10px' }}
          >
            <img src={qrDataUrl} alt="QR Check-In Tamu" className="w-28 h-28 object-contain" />
          </div>
          <p className="text-[11px] inline-flex items-center gap-1.5" style={{ color: pack.muted }}>
            <QrCode className="w-3.5 h-3.5" style={{ color: pack.accent }} />
            <span>{guestName || 'Tamu Undangan'}</span>
          </p>
        </div>
      )}

      {showShare && (
        <div className="flex flex-wrap items-center justify-center gap-2 pt-1">
          <a
            href={waShareUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="min-h-[38px] px-4 py-2 text-xs font-semibold inline-flex items-center gap-1.5"
            style={{
              borderRadius: sharp ? '2px' : '999px',
              backgroundColor: pack.accent,
              color: pack.accentText,
            }}
          >
            <Share2 className="w-3.5 h-3.5" />
            <span>Bagikan WhatsApp</span>
          </a>
          <button
            type="button"
            onClick={onCopyLink}
            className="min-h-[38px] px-4 py-2 border text-xs font-medium inline-flex items-center gap-1.5 cursor-pointer"
            style={{
              borderRadius: sharp ? '2px' : '999px',
              borderColor: pack.border,
              color: pack.text,
            }}
          >
            {copiedLink ? <Check className="w-3.5 h-3.5" /> : <Link2 className="w-3.5 h-3.5" />}
            <span>{copiedLink ? 'Tautan Disalin' : 'Salin Tautan'}</span>
          </button>
        </div>
      )}
    </div>
  );
};

// ==================== MINIATURE PHONE THUMBNAIL ====================

export const CarouselPhotoThumbnail: React.FC<{
  variant: HeroLayoutVariant;
  groomName?: string;
  brideName?: string;
  coverPhoto?: string;
}> = ({ variant, groomName = 'Rizky', brideName = 'Sinta', coverPhoto }) => {
  const pack = getCarouselThemePack(variant);
  const slides = [
    coverPhoto || pack.heroPhoto,
    pack.slides[1] || GENERATED_ASSETS.weddingCoupleHero,
    pack.slides[2] || GENERATED_ASSETS.weddingCeremonyVenue,
  ];

  // Cinema Noir: Full-bleed dark animated poster thumbnail
  if (pack.mode === 'cinema-filmstrip') {
    return (
      <div className="relative w-full h-full overflow-hidden select-none" style={{ backgroundColor: '#0B0A09' }}>
        <img
          src={slides[0]}
          alt=""
          className="absolute inset-0 w-full h-full object-cover object-top carousel-backdrop-drift"
        />
        <div
          className="absolute inset-0"
          style={{ background: 'linear-gradient(180deg, rgba(11,10,9,0.5) 0%, rgba(11,10,9,0.12) 45%, rgba(11,10,9,0.92) 100%)' }}
        />
        <div className="absolute top-3 left-3 right-3 flex justify-between text-[7px] font-mono text-[#D4AF6A] tracking-widest">
          <span>{pack.kicker.toUpperCase()}</span>
          <span>01 / 05</span>
        </div>
        <div className="absolute bottom-3 inset-x-3 text-left text-[#F7F2E8]">
          <p className="text-xl leading-none font-medium" style={{ fontFamily: pack.displayFont }}>
            {groomName} &amp; {brideName}
          </p>
          <div className="flex gap-1 mt-2">
            {slides.map((s, i) => (
              <div
                key={i}
                className="flex-1 h-7 rounded-[2px] overflow-hidden border"
                style={{ borderColor: i === 0 ? '#D4AF6A' : 'rgba(255,255,255,0.2)', opacity: i === 0 ? 1 : 0.6 }}
              >
                <img src={s} alt="" className="w-full h-full object-cover object-top" />
              </div>
            ))}
          </div>
          <div className="mt-2 py-1 text-center rounded-full text-[8px] font-semibold bg-[#D4AF6A] text-[#14110E]">
            Buka Undangan
          </div>
        </div>
      </div>
    );
  }

  // Editorial Vogue: Authentic magazine cover thumbnail
  if (pack.mode === 'editorial-peek') {
    return (
      <div className="relative w-full h-full overflow-hidden select-none bg-[#FAFAFA] text-[#141416]">
        <img
          src={slides[0]}
          alt=""
          className="absolute inset-0 w-full h-full object-cover object-top carousel-slow-breathe"
        />
        <div
          className="absolute inset-0"
          style={{ background: 'linear-gradient(180deg, rgba(250,250,250,0.88) 0%, rgba(250,250,250,0.08) 38%, rgba(20,20,22,0.86) 100%)' }}
        />
        <div className="relative z-10 p-3 flex flex-col justify-between h-full">
          <div>
            <div className="flex justify-between text-[6.5px] font-mono border-b border-[#141416]/40 pb-1 text-[#141416]">
              <span>THE WEDDING ISSUE</span>
              <span>NO. 01</span>
            </div>
            <p
              className="text-2xl font-bold leading-none tracking-tight text-center mt-1 text-[#141416]"
              style={{ fontFamily: pack.displayFont }}
            >
              VOGUE
            </p>
          </div>
          <div className="text-white space-y-1.5">
            <p className="text-[7px] font-medium text-[#FF9B93]">Feature Cover Story</p>
            <p className="text-lg font-medium leading-tight" style={{ fontFamily: pack.displayFont }}>
              {groomName} &amp; {brideName}
            </p>
            <div className="h-[2px] w-full bg-white/30">
              <div className="h-full w-2/3 bg-[#C23B32]" />
            </div>
            <p className="text-[7px] text-white/80">Scroll to read issue →</p>
          </div>
        </div>
      </div>
    );
  }

  // Polaroid Travelogue: Warm drifting photo + fanned deck
  if (pack.mode === 'polaroid-deck') {
    return (
      <div className="relative w-full h-full flex flex-col justify-between p-3 overflow-hidden select-none bg-[#F7F3EC] text-[#2C241E]">
        <img src={slides[0]} alt="" className="absolute inset-0 w-full h-full object-cover blur-[6px] opacity-30 scale-110" />
        <div className="relative z-10 text-center pt-1.5">
          <p className="text-[7px] font-medium text-[#A65E46]">{pack.kicker}</p>
          <p className="text-base font-semibold mt-0.5 truncate" style={{ fontFamily: pack.displayFont }}>
            {groomName} &amp; {brideName}
          </p>
        </div>
        <div className="relative z-10 flex-1 flex items-center justify-center my-1.5">
          <div className="absolute w-[60%] aspect-[3/4] bg-[#FFFDF8] p-1 pb-3.5 shadow -rotate-12 -translate-x-5 opacity-80">
            <img src={slides[1]} alt="" className="w-full h-full object-cover object-top" />
          </div>
          <div className="absolute w-[60%] aspect-[3/4] bg-[#FFFDF8] p-1 pb-3.5 shadow rotate-12 translate-x-5 opacity-80">
            <img src={slides[2]} alt="" className="w-full h-full object-cover object-top" />
          </div>
          <div className="relative w-[68%] aspect-[3/4] bg-[#FFFDF8] p-1.5 pb-5 shadow-lg -rotate-2 z-10">
            <img src={slides[0]} alt="" className="w-full h-full object-cover object-top" />
            <p className="text-[6px] text-center mt-1 text-[#6E6155]" style={{ fontFamily: pack.displayFont }}>
              Golden Hour Memories
            </p>
          </div>
        </div>
        <div className="relative z-10 text-center pb-1">
          <span className="inline-block px-3 py-1 rounded-full text-[7.5px] font-semibold bg-[#A65E46] text-white">
            Buka Album
          </span>
        </div>
      </div>
    );
  }

  // 3D Coverflow: Pinned twilight backdrop + floating angled 3D deck
  if (pack.mode === 'coverflow-3d') {
    return (
      <div className="relative w-full h-full flex flex-col justify-between p-3 overflow-hidden select-none bg-[#0D1B20] text-[#EBF5F7]">
        <img src={slides[0]} alt="" className="absolute inset-0 w-full h-full object-cover opacity-35 blur-[3px] carousel-backdrop-drift" />
        <div className="absolute inset-0 bg-gradient-to-b from-[#0D1B20]/70 via-[#0D1B20]/40 to-[#0D1B20]/95" />
        <div className="relative z-10 text-center pt-1.5">
          <p className="text-[7px] font-medium text-[#8FD0C7]">{pack.kicker}</p>
          <p className="text-base mt-0.5 truncate" style={{ fontFamily: pack.displayFont }}>
            {groomName} &amp; {brideName}
          </p>
        </div>
        <div className="relative z-10 flex-1 flex items-center justify-center my-2" style={{ perspective: '420px' }}>
          <div className="absolute w-[52%] h-[78%] rounded-lg overflow-hidden opacity-55 border border-white/20" style={{ transform: 'translateX(-48%) rotateY(30deg) scale(0.84)' }}>
            <img src={slides[1]} alt="" className="w-full h-full object-cover object-top" />
          </div>
          <div className="absolute w-[52%] h-[78%] rounded-lg overflow-hidden opacity-55 border border-white/20" style={{ transform: 'translateX(48%) rotateY(-30deg) scale(0.84)' }}>
            <img src={slides[2]} alt="" className="w-full h-full object-cover object-top" />
          </div>
          <div className="relative w-[62%] h-[88%] rounded-lg overflow-hidden shadow-2xl border border-[#8FD0C7] z-10">
            <img src={slides[0]} alt="" className="w-full h-full object-cover object-top" />
          </div>
        </div>
        <div className="relative z-10 text-center pb-1">
          <span className="inline-block px-3 py-1 rounded-full text-[7.5px] font-semibold bg-[#8FD0C7] text-[#0D1B20]">
            Masuk Galeri
          </span>
        </div>
      </div>
    );
  }

  // Atelier Arch Roll: Fixed serene photo visible through arched glass window
  return (
    <div className="relative w-full h-full overflow-hidden select-none bg-[#2B352D]">
      <img src={slides[0]} alt="" className="absolute inset-0 w-full h-full object-cover object-top carousel-backdrop-drift" />
      <div className="absolute inset-0 bg-gradient-to-b from-[#2B352D]/35 via-transparent to-[#2B352D]/80" />
      <div className="relative z-10 h-full p-3 flex flex-col justify-between items-center text-white text-center">
        <p className="text-[7px] italic pt-1" style={{ fontFamily: pack.displayFont }}>{pack.kicker}</p>
        <div className="w-[74%] h-[62%] border border-white/75 rounded-t-full rounded-b-xl backdrop-blur-[1px] flex flex-col items-center justify-end p-2.5 bg-white/10">
          <p className="text-lg leading-tight font-medium" style={{ fontFamily: pack.displayFont }}>
            {groomName} &amp; {brideName}
          </p>
        </div>
        <span className="inline-block px-3 py-1 rounded-full text-[7.5px] font-semibold bg-[#F6F5F1] text-[#2B352D] mb-1">
          Buka Undangan
        </span>
      </div>
    </div>
  );
};

// ==================== OPENING SPLASH SCREEN ====================

export const CarouselPhotoSplash: React.FC<{
  variant: HeroLayoutVariant;
  viewportClass: string;
  groomName: string;
  brideName: string;
  coverPhoto?: string;
  galleryPhotos?: string[];
  ceremonyDate?: string;
  coverTagline?: string;
  guestName?: string;
  accentColor?: string;
  backgroundColor?: string;
  displayFont?: string;
  bodyFont?: string;
  extraBackdropImage?: string;
  ornamentMotif?: string;
  hidePhotos?: boolean;
  showMusicButton?: boolean;
  isPlaying?: boolean;
  onToggleMusic?: () => void;
  onOpenInvitation: () => void;
}> = ({
  variant,
  viewportClass,
  groomName,
  brideName,
  coverPhoto,
  galleryPhotos = [],
  ceremonyDate,
  coverTagline,
  guestName,
  accentColor,
  backgroundColor,
  displayFont,
  bodyFont,
  extraBackdropImage,
  ornamentMotif,
  hidePhotos = false,
  showMusicButton,
  isPlaying,
  onToggleMusic,
  onOpenInvitation,
}) => {
  const basePack = getCarouselThemePack(variant);
  const resolvedAccent = accentColor || basePack.accent;
  const resolvedBg = backgroundColor || basePack.bg;
  const resolvedDisplayFont = displayFont || basePack.displayFont;
  const resolvedBodyFont = bodyFont || basePack.bodyFont;

  const slides = useMemo(() => {
    if (hidePhotos) return [];
    const list = [extraBackdropImage, coverPhoto, ...galleryPhotos, ...basePack.slides].filter(
      (u): u is string => Boolean(u && u.trim())
    );
    return Array.from(new Set(list)).slice(0, 5);
  }, [hidePhotos, extraBackdropImage, coverPhoto, galleryPhotos, basePack.slides]);

  const [bgIdx, setBgIdx] = useState(0);
  useEffect(() => {
    if (slides.length <= 1) return;
    const id = window.setInterval(() => setBgIdx((p) => (p + 1) % slides.length), 3600);
    return () => window.clearInterval(id);
  }, [slides.length]);

  const isEditorial = basePack.mode === 'editorial-peek';
  const showFiligreeFrame = ornamentMotif === 'gold-filigree';
  const hasPhotoSlides = slides.length > 0;
  const splashDateLabel = formatDisplayDate(ceremonyDate);
  const initials = `${(groomName || 'G')[0].toUpperCase()} & ${(brideName || 'B')[0].toUpperCase()}`;

  return (
    <div
      className={`relative w-full ${viewportClass} overflow-hidden flex flex-col justify-between px-6 py-8`}
      style={{
        backgroundColor: !hasPhotoSlides && isEditorial ? '#FAFAFA' : resolvedBg,
        color: !hasPhotoSlides && isEditorial ? '#141416' : '#FFFFFF',
        fontFamily: resolvedBodyFont,
      }}
    >
      {/* Full-bleed animated cycling background */}
      {hasPhotoSlides && (
        <>
          {slides.map((src, i) => (
            <img
              key={`splash-${i}`}
              src={src}
              alt={`${groomName} & ${brideName}`}
              referrerPolicy="no-referrer"
              className={`absolute inset-0 w-full h-full object-cover object-top transition-opacity duration-1000 ${
                i === bgIdx ? 'opacity-100 carousel-ken-burns' : 'opacity-0'
              }`}
            />
          ))}
          <div
            className="absolute inset-0 pointer-events-none"
            style={{
              background: isEditorial
                ? 'linear-gradient(180deg, rgba(250,250,250,0.92) 0%, rgba(250,250,250,0.10) 36%, rgba(20,20,22,0.88) 100%)'
                : basePack.scrimGradient,
            }}
          />
        </>
      )}

      {showFiligreeFrame && (
        <div
          aria-hidden="true"
          className="absolute inset-3 pointer-events-none z-10 rounded-2xl border"
          style={{ borderColor: `${resolvedAccent}55` }}
        />
      )}

      {showMusicButton && onToggleMusic && (
        <button
          type="button"
          onClick={onToggleMusic}
          aria-label="Putar atau jeda musik"
          className="absolute top-4 right-4 z-30 w-9 h-9 rounded-full flex items-center justify-center bg-black/45 border border-white/25 text-white backdrop-blur-md"
        >
          {isPlaying ? <Volume2 className="w-4 h-4" /> : <VolumeX className="w-4 h-4" />}
        </button>
      )}

      {/* Top zone: Editorial masthead OR slide progress bars */}
      {isEditorial ? (
        <div className="relative z-10 text-[#141416] em-splash-down em-sd-1">
          <div className="flex items-center justify-between text-[10px] font-mono border-b border-[#141416]/40 pb-1.5">
            <span>THE WEDDING ISSUE</span>
            {hasPhotoSlides && (
              <span>{String(bgIdx + 1).padStart(2, '0')} / {String(slides.length).padStart(2, '0')}</span>
            )}
          </div>
          <p
            className="text-5xl sm:text-6xl font-bold tracking-tight text-center leading-none mt-2 em-splash-zoom em-sd-2"
            style={{ fontFamily: resolvedDisplayFont }}
          >
            EMOMENT
          </p>
        </div>
      ) : hasPhotoSlides ? (
        <div className="relative z-10 flex gap-1.5 pt-1 em-splash-down em-sd-1">
          {slides.map((_, i) => (
            <div key={i} className="h-[2px] flex-1 bg-white/30 overflow-hidden rounded-full">
              <div
                className="h-full transition-all duration-500"
                style={{ width: i <= bgIdx ? '100%' : '0%', backgroundColor: resolvedAccent }}
              />
            </div>
          ))}
        </div>
      ) : (
        <div className="relative z-10 flex items-center justify-center pt-2 em-splash-down em-sd-1">
          <span className="text-[10px] font-mono tracking-[0.24em] uppercase" style={{ color: resolvedAccent }}>
            THE WEDDING OF
          </span>
        </div>
      )}

      {!hasPhotoSlides && (
        <div className="relative z-10 my-auto flex items-center justify-center py-6">
          <div
            className="w-36 h-36 rounded-full border flex items-center justify-center shadow-lg"
            style={{
              borderColor: `${resolvedAccent}88`,
              backgroundColor: isEditorial ? '#FFFFFF' : `${resolvedAccent}14`,
              color: resolvedAccent,
              fontFamily: resolvedDisplayFont,
            }}
          >
            <span className="text-3xl italic font-medium">{initials}</span>
          </div>
        </div>
      )}

      {/* Bottom zone */}
      <div className={`relative z-10 max-w-sm w-full mx-auto space-y-4 ${isEditorial ? 'text-left' : 'text-center'}`}>
        <p
          className={`text-xs font-medium tracking-wide ${isEditorial ? 'em-splash-left' : 'em-splash-down'} em-sd-2`}
          style={{ color: isEditorial ? (hasPhotoSlides ? '#FF9B93' : '#C23B32') : resolvedAccent }}
        >
          {coverTagline || basePack.kicker}
        </p>
        <h1
          className={`text-4xl sm:text-5xl font-medium leading-tight em-splash-up em-sd-3 ${
            !hasPhotoSlides && isEditorial ? 'text-[#141416]' : 'text-white'
          }`}
          style={{ fontFamily: resolvedDisplayFont }}
        >
          {groomName} &amp; {brideName}
        </h1>
        {splashDateLabel && (
          <p
            className={`text-xs em-splash-up em-sd-4 ${
              !hasPhotoSlides && isEditorial ? 'text-[#606068]' : 'text-white/85'
            }`}
          >
            {splashDateLabel}
          </p>
        )}

        <div
          className={`pt-2 border-t em-splash-zoom em-sd-5 ${
            !hasPhotoSlides && isEditorial ? 'border-[#141416]/20' : 'border-white/25'
          }`}
        >
          <p className={`text-[11px] ${!hasPhotoSlides && isEditorial ? 'text-[#606068]' : 'text-white/75'}`}>
            Kepada Yth. Bapak/Ibu/Saudara/i
          </p>
          <p
            className={`text-sm font-semibold mt-0.5 truncate ${
              !hasPhotoSlides && isEditorial ? 'text-[#141416]' : 'text-white'
            }`}
          >
            {guestName || 'Tamu Undangan'}
          </p>
        </div>

        <button
          type="button"
          onClick={onOpenInvitation}
          className={`w-full py-3 px-6 text-xs font-semibold inline-flex items-center justify-center gap-2 shadow-xl transition-transform hover:scale-[1.02] active:scale-[0.98] em-splash-tilt em-sd-6 ${
            isEditorial ? 'rounded-sm' : 'rounded-full'
          }`}
          style={{ backgroundColor: resolvedAccent, color: basePack.accentText }}
        >
          <MailOpen className="w-4 h-4" />
          <span>Buka Undangan</span>
        </button>
      </div>
    </div>
  );
};

// ==================== FULL ARCHITECTURAL EXPERIENCE ====================

export const CarouselPhotoExperience: React.FC<{
  variant: HeroLayoutVariant;
  invitation: InvitationDoc;
  wishes: WishDoc[];
  guestName?: string;
  mode?: 'public' | 'preview' | 'editor';
  showMusicButton?: boolean;
  isPlaying?: boolean;
  onToggleMusic?: () => void;
  onSubmitRsvp?: (payload: {
    guestName: string;
    phone: string;
    status: 'attending' | 'not_attending' | 'pending';
    attendeesCount: number;
    session: string;
    message: string;
  }) => Promise<void>;
  onSubmitWish?: (payload: {
    authorName: string;
    relation: string;
    message: string;
    attendanceBadge: 'attending' | 'not_attending' | 'pending';
  }) => Promise<void>;
}> = ({
  variant,
  invitation,
  wishes,
  guestName,
  mode = 'preview',
  showMusicButton = false,
  isPlaying = false,
  onToggleMusic,
  onSubmitRsvp,
  onSubmitWish,
}) => {
  const basePack = getCarouselThemePack(variant);
  const ov = invitation.styleOverrides || {};
  const pack = useMemo(() => {
    const accent = ov.primaryColor || basePack.accent;
    return {
      ...basePack,
      bg: ov.backgroundColor || basePack.bg,
      surface: ov.surfaceColor || basePack.surface,
      text: ov.textColor || basePack.text,
      accent,
      border: ov.primaryColor ? `${accent}44` : basePack.border,
      dockActiveBg: accent,
      displayFont: ov.displayFont || basePack.displayFont,
      bodyFont: ov.bodyFont || basePack.bodyFont,
      heroPhoto: ov.backgroundImage || basePack.heroPhoto,
      slides: ov.backgroundImage ? [ov.backgroundImage, ...basePack.slides] : basePack.slides,
    };
  }, [
    basePack,
    ov.backgroundColor,
    ov.surfaceColor,
    ov.textColor,
    ov.primaryColor,
    ov.displayFont,
    ov.bodyFont,
    ov.backgroundImage,
  ]);
  const c = invitation.content;
  const slides = useMemo(() => buildSlideList(pack, invitation), [pack, invitation]);
  const [activeIdx, setActiveIdx] = useState(0);
  const [paused, setPaused] = useState(false);
  const [lightboxIdx, setLightboxIdx] = useState<number | null>(null);
  const [copiedAccount, setCopiedAccount] = useState<string | null>(null);
  const pointerStartX = useRef<number | null>(null);

  // Live countdown
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    const id = window.setInterval(() => setNow(Date.now()), 1000);
    return () => window.clearInterval(id);
  }, []);

  const targetMs = useMemo(() => {
    const raw = c.weddingDateIso || c.ceremonyDate;
    const parsed = raw ? new Date(raw).getTime() : NaN;
    return Number.isNaN(parsed) ? Date.now() + 45 * 86400 * 1000 : parsed;
  }, [c.weddingDateIso, c.ceremonyDate]);

  const diff = Math.max(0, targetMs - now);
  const countdown = {
    days: Math.floor(diff / 86400000),
    hours: Math.floor((diff % 86400000) / 3600000),
    minutes: Math.floor((diff % 3600000) / 60000),
    seconds: Math.floor((diff % 60000) / 1000),
  };

  // Auto-advance carousel & background photo reel
  useEffect(() => {
    if (paused || slides.length <= 1) return;
    const id = window.setInterval(() => {
      setActiveIdx((prev) => (prev + 1) % slides.length);
    }, 4600);
    return () => window.clearInterval(id);
  }, [paused, slides.length]);

  useEffect(() => {
    if (lightboxIdx === null) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setLightboxIdx(null);
      if (e.key === 'ArrowRight') setLightboxIdx((p) => (p === null ? null : (p + 1) % slides.length));
      if (e.key === 'ArrowLeft') setLightboxIdx((p) => (p === null ? null : (p - 1 + slides.length) % slides.length));
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [lightboxIdx, slides.length]);

  // RSVP & Wish handlers
  const [rsvpName, setRsvpName] = useState(guestName || '');
  const [rsvpStatus, setRsvpStatus] = useState<'attending' | 'not_attending' | 'pending'>('attending');
  const [rsvpCount, setRsvpCount] = useState(2);
  const [rsvpMsg, setRsvpMsg] = useState('');
  const [rsvpBusy, setRsvpBusy] = useState(false);
  const [rsvpDone, setRsvpDone] = useState(false);

  const [wishName, setWishName] = useState(guestName || '');
  const [wishRelation, setWishRelation] = useState('');
  const [wishText, setWishText] = useState('');
  const [wishBusy, setWishBusy] = useState(false);

  const handleRsvp = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!rsvpName.trim()) return;
    setRsvpBusy(true);
    try {
      await onSubmitRsvp?.({
        guestName: rsvpName.trim(),
        phone: '',
        status: rsvpStatus,
        attendeesCount: rsvpStatus === 'attending' ? rsvpCount : 0,
        session: 'Utama',
        message: rsvpMsg.trim(),
      });
      setRsvpDone(true);
    } finally {
      setRsvpBusy(false);
    }
  };

  const handleWish = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!wishName.trim() || !wishText.trim()) return;
    setWishBusy(true);
    try {
      await onSubmitWish?.({
        authorName: wishName.trim(),
        relation: wishRelation.trim(),
        message: wishText.trim(),
        attendanceBadge: rsvpStatus,
      });
      setWishText('');
    } finally {
      setWishBusy(false);
    }
  };

  const handleCopyAccount = async (key: string, value: string) => {
    try {
      await navigator.clipboard.writeText(value);
      setCopiedAccount(key);
      setTimeout(() => setCopiedAccount((p) => (p === key ? null : p)), 2000);
    } catch {
      // Clipboard unavailable
    }
  };

  const onSwipeStart = (e: React.PointerEvent) => {
    pointerStartX.current = e.clientX;
  };
  const onSwipeEnd = (e: React.PointerEvent) => {
    if (pointerStartX.current === null) return;
    const dx = e.clientX - pointerStartX.current;
    pointerStartX.current = null;
    if (Math.abs(dx) > 40) {
      setActiveIdx((prev) =>
        dx < 0 ? (prev + 1) % slides.length : (prev - 1 + slides.length) % slides.length
      );
    }
  };

  const enabledSections = useMemo(
    () => [...(invitation.sections || [])].filter((s) => s.enabled).sort((a, b) => a.order - b.order),
    [invitation.sections]
  );
  const hasSection = (id: SectionType) =>
    enabledSections.length === 0 || enabledSections.some((s) => s.id === id);

  const { waShareUrl, qrDataUrl, copiedLink, copyInviteLink } = useInvitationShare(
    invitation.slug,
    `${c.groomName} & ${c.brideName}`,
    guestName
  );

  const hidePhotos = Boolean(c.hidePhotos);
  const groomParents = formatParentLine('Putra', c.groomFather, c.groomMother);
  const brideParents = formatParentLine('Putri', c.brideFather, c.brideMother);
  const groomBio = c.groomBio?.trim() || '';
  const brideBio = c.brideBio?.trim() || '';
  const groomIg = parseInstagramLink(c.groomInstagram);
  const brideIg = parseInstagramLink(c.brideInstagram);
  const storyItems = (c.loveStory || []).filter(
    (s) => s && (s.title?.trim() || s.description?.trim())
  );
  const ceremonyTitle = c.ceremonyTitle?.trim() || 'Akad Nikah';
  const receptionTitle = c.receptionTitle?.trim() || 'Resepsi Pernikahan';
  const hasCeremony = hasSection('ceremony');
  const hasReception =
    hasSection('reception') &&
    Boolean(c.receptionVenue?.trim() || c.receptionTime?.trim() || c.receptionDate?.trim());
  const giftList = c.giftAccounts || [];
  const giftNote = c.giftNote?.trim() || '';
  const showGift = hasSection('gift') && (giftList.length > 0 || Boolean(giftNote));
  const mapsUrl = c.mapsUrl?.startsWith('https://')
    ? c.mapsUrl
    : c.mapsQuery || c.ceremonyVenue || c.receptionVenue
      ? `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(
          c.mapsQuery || c.ceremonyVenue || c.receptionVenue
        )}`
      : '';
  const dateLabel = formatDisplayDate(c.ceremonyDate);
  const { groomPhoto, bridePhoto } = resolveCouplePortraits(c, {
    heroVariant: variant,
    isDark: pack.isDark,
  });
  const quoteText = c.openingQuote?.trim() || '';
  const quoteSource = c.openingQuoteSource?.trim() || '';
  const headlineText = c.invitationHeadline?.trim() || '';
  const closingMessage = c.closingMessage?.trim() || '';
  const closingSignature = c.closingSignature?.trim() || '';
  const showQrShare = hasSection('qrcode') || hasSection('whatsapp_share');
  const qrShareProps = {
    pack,
    guestName,
    showQr: hasSection('qrcode'),
    showShare: hasSection('whatsapp_share'),
    qrDataUrl,
    waShareUrl,
    copiedLink,
    onCopyLink: copyInviteLink,
  };

  const rsvpProps = {
    pack,
    wishes,
    rsvpName,
    setRsvpName,
    rsvpStatus,
    setRsvpStatus,
    rsvpCount,
    setRsvpCount,
    rsvpMsg,
    setRsvpMsg,
    rsvpBusy,
    rsvpDone,
    onRsvp: handleRsvp,
    wishName,
    setWishName,
    wishRelation,
    setWishRelation,
    wishText,
    setWishText,
    wishBusy,
    onWish: handleWish,
  };

  const navLinks = [
    { id: 'sec-top', label: 'Cover', visible: true },
    { id: 'sec-couple', label: 'Mempelai', visible: hasSection('profiles') },
    { id: 'sec-events', label: 'Acara', visible: hasCeremony || hasReception },
    { id: 'sec-gallery', label: 'Galeri', visible: hasSection('gallery') && slides.length > 0 },
    { id: 'sec-rsvp', label: 'RSVP', visible: hasSection('rsvp') || hasSection('guestbook') },
  ].filter((n) => n.visible);

  // Shared floating music button + lightbox + bottom dock
  const chrome = (
    <>
      {showMusicButton && onToggleMusic && (
        <button
          type="button"
          onClick={onToggleMusic}
          aria-label="Putar atau jeda musik"
          className={`${mode === 'public' ? 'fixed' : 'sticky float-right mr-3 -mb-12'} top-4 right-4 z-40 w-9 h-9 rounded-full flex items-center justify-center backdrop-blur-md shadow-md`}
          style={{
            backgroundColor: pack.dockBg,
            color: pack.dockText,
            border: `1px solid ${pack.border}`,
          }}
        >
          {isPlaying ? <Volume2 className="w-4 h-4" /> : <VolumeX className="w-4 h-4" />}
        </button>
      )}

      <nav
        aria-label="Navigasi bagian undangan"
        className={`${mode === 'public' ? 'fixed' : 'sticky'} bottom-3 inset-x-3 z-30 mx-auto max-w-sm px-2 py-1.5 flex items-center justify-around shadow-xl backdrop-blur-md ${
          pack.mode === 'editorial-peek' ? 'rounded-sm' : 'rounded-full'
        }`}
        style={{ backgroundColor: pack.dockBg, color: pack.dockText, border: `1px solid ${pack.border}` }}
      >
        {navLinks.map((n) => (
          <a key={n.id} href={`#${n.id}`} className="text-[11px] font-medium px-2 py-1 whitespace-nowrap">
            {n.label}
          </a>
        ))}
      </nav>

      {lightboxIdx !== null && slides[lightboxIdx] && (
        <div
          className="fixed inset-0 z-50 bg-black/94 flex items-center justify-center p-4"
          onClick={() => setLightboxIdx(null)}
        >
          <button
            type="button"
            onClick={() => setLightboxIdx(null)}
            aria-label="Tutup galeri"
            className="absolute top-4 right-4 w-10 h-10 rounded-full bg-white/15 text-white flex items-center justify-center"
          >
            <X className="w-5 h-5" />
          </button>
          {slides.length > 1 && (
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                setLightboxIdx((lightboxIdx - 1 + slides.length) % slides.length);
              }}
              aria-label="Sebelumnya"
              className="absolute left-3 w-10 h-10 rounded-full bg-white/15 text-white flex items-center justify-center"
            >
              <ChevronLeft className="w-5 h-5" />
            </button>
          )}
          <img
            src={slides[lightboxIdx]}
            alt={`Foto ${lightboxIdx + 1}`}
            referrerPolicy="no-referrer"
            className="max-h-[85vh] max-w-[90vw] object-contain shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          />
          {slides.length > 1 && (
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                setLightboxIdx((lightboxIdx + 1) % slides.length);
              }}
              aria-label="Berikutnya"
              className="absolute right-3 w-10 h-10 rounded-full bg-white/15 text-white flex items-center justify-center"
            >
              <ChevronRight className="w-5 h-5" />
            </button>
          )}
          <p className="absolute bottom-5 text-xs font-mono text-white/80 tabular-nums">
            {String(lightboxIdx + 1).padStart(2, '0')} / {String(slides.length).padStart(2, '0')}
          </p>
        </div>
      )}
    </>
  );

  // =========================================================================
  // 1. CINEMA NOIR REEL — Sticky FIXED animated photo backdrop + film credits
  // =========================================================================
  if (pack.mode === 'cinema-filmstrip') {
    const noirEvents = [
      hasCeremony
        ? {
            reel: 'REEL 01',
            title: ceremonyTitle,
            date: formatDisplayDate(c.ceremonyDate),
            time: c.ceremonyTime?.trim() || '',
            venue: c.ceremonyVenue?.trim() || '',
            addr: c.ceremonyAddress?.trim() || '',
          }
        : null,
      hasReception
        ? {
            reel: 'REEL 02',
            title: receptionTitle,
            date: formatDisplayDate(c.receptionDate || c.ceremonyDate),
            time: c.receptionTime?.trim() || '',
            venue: c.receptionVenue?.trim() || '',
            addr: c.receptionAddress?.trim() || '',
          }
        : null,
    ].filter((x): x is NonNullable<typeof x> => Boolean(x));

    return (
      <div className="relative w-full min-h-full" style={{ backgroundColor: '#0B0A09', color: pack.text, fontFamily: pack.bodyFont }}>
        {/* LOCKED STICKY FULL-BLEED ANIMATED PHOTO REEL */}
        <div className="sticky top-0 h-[100dvh] w-full overflow-hidden z-0 pointer-events-none">
          {!hidePhotos && slides.length > 0 ? (
            slides.map((src, i) => (
              <img
                key={`noir-bg-${i}`}
                src={src}
                alt=""
                referrerPolicy="no-referrer"
                className={`absolute inset-0 w-full h-full object-cover object-top transition-opacity duration-1000 ${
                  i === activeIdx ? 'opacity-100 carousel-ken-burns' : 'opacity-0'
                }`}
              />
            ))
          ) : (
            <div
              className="absolute inset-0"
              style={{
                background: 'radial-gradient(circle at 50% 35%, rgba(212,175,106,0.12) 0%, rgba(11,10,9,1) 70%)',
              }}
            />
          )}
          <div
            className="absolute inset-0"
            style={{
              background:
                'linear-gradient(180deg, rgba(8,7,6,0.42) 0%, rgba(8,7,6,0.52) 45%, rgba(8,7,6,0.88) 100%)',
            }}
          />
        </div>

        {/* SCROLLING FOREGROUND ELEMENTS (photo stays pinned!) */}
        <div className="relative z-10 -mt-[100dvh] pb-24">
          {/* Full-screen Cover */}
          <div
            id="sec-top"
            className="min-h-[100dvh] flex flex-col justify-between px-6 py-8 touch-pan-y"
            onPointerDown={slides.length > 1 ? onSwipeStart : undefined}
            onPointerUp={slides.length > 1 ? onSwipeEnd : undefined}
          >
            <div className="flex items-center justify-between text-[11px] font-mono text-[#D4AF6A] tracking-widest em-splash-down em-sd-1">
              <span>{(c.coverTagline || pack.kicker).toUpperCase()}</span>
              {slides.length > 1 && (
                <button
                  type="button"
                  onClick={() => setPaused((p) => !p)}
                  className="inline-flex items-center gap-1 text-white/80"
                >
                  {paused ? <Play className="w-3 h-3" /> : <Pause className="w-3 h-3" />}
                  {String(activeIdx + 1).padStart(2, '0')} / {String(slides.length).padStart(2, '0')}
                </button>
              )}
            </div>

            <div className="space-y-4">
              <div className="h-[1px] w-16 bg-[#D4AF6A] carousel-rule-draw" />
              <h1
                className="text-5xl sm:text-6xl font-medium leading-[0.98] text-[#F7F2E8] em-splash-up em-sd-2"
                style={{ fontFamily: pack.displayFont }}
              >
                {c.groomName}
                <span className="block italic text-[#D4AF6A] text-3xl my-1">&amp;</span>
                {c.brideName}
              </h1>
              {(dateLabel || c.ceremonyVenue?.trim()) && (
                <p className="text-xs text-[#E4D7C0]/90 em-splash-left em-sd-3">
                  {[dateLabel, c.ceremonyVenue?.trim()].filter(Boolean).join(' · ')}
                </p>
              )}
              {/* Floating filmstrip switcher */}
              {slides.length > 1 && (
                <>
                  <div className="flex gap-2 pt-2 overflow-x-auto no-scrollbar em-splash-zoom em-sd-4">
                    {slides.map((src, i) => (
                      <button
                        key={`noir-thumb-${i}`}
                        type="button"
                        onClick={() => setActiveIdx(i)}
                        className="w-14 h-10 shrink-0 overflow-hidden rounded-[4px] border transition-all"
                        style={{
                          borderColor: i === activeIdx ? '#D4AF6A' : 'rgba(255,255,255,0.22)',
                          opacity: i === activeIdx ? 1 : 0.52,
                        }}
                      >
                        <img src={src} alt="" referrerPolicy="no-referrer" className="w-full h-full object-cover object-top" />
                      </button>
                    ))}
                  </div>
                  <p className="text-[11px] text-white/55 pt-1 em-splash-up em-sd-5">Gulir ke bawah — latar film tetap berjalan</p>
                </>
              )}
            </div>
          </div>

          <div className="px-5 space-y-12">
            {/* Floating transparent Timecode Countdown directly over moving photo */}
            <RevealSection animClass={pack.sectionAnimClass} className="py-6 text-center space-y-4">
              {hasSection('countdown') && (
                <>
                  <p className="text-[11px] font-mono tracking-[0.22em] text-[#D4AF6A] c-anim-child c-anim-down c-anim-stagger-1">COUNTDOWN · HARI H</p>
                  <div className="flex items-center justify-center gap-3 font-mono tabular-nums text-[#F7F2E8]">
                    {[
                      { label: 'HR', val: countdown.days, motion: 'c-anim-up c-anim-stagger-1' },
                      { label: 'JM', val: countdown.hours, motion: 'c-anim-down c-anim-stagger-2' },
                      { label: 'MN', val: countdown.minutes, motion: 'c-anim-up c-anim-stagger-3' },
                      { label: 'DT', val: countdown.seconds, motion: 'c-anim-zoom c-anim-stagger-4' },
                    ].map((t, i) => (
                      <React.Fragment key={t.label}>
                        <div className={`text-center c-anim-child ${t.motion}`}>
                          <p className="text-3xl sm:text-4xl font-light">{String(t.val).padStart(2, '0')}</p>
                          <p className="text-[9px] text-[#D4AF6A]/85 tracking-widest mt-0.5">{t.label}</p>
                        </div>
                        {i < 3 && <span className="text-2xl text-[#D4AF6A]/50 -mt-4">:</span>}
                      </React.Fragment>
                    ))}
                  </div>
                </>
              )}
              {hasSection('couple_intro') && quoteText && (
                <>
                  <p className="text-xs italic text-white/80 max-w-xs mx-auto leading-relaxed c-anim-child c-anim-up c-anim-stagger-4">
                    &ldquo;{quoteText}&rdquo;
                  </p>
                  {quoteSource && (
                    <p className="text-[10px] font-mono tracking-[0.18em] text-[#D4AF6A] uppercase c-anim-child c-anim-zoom c-anim-stagger-5">
                      — {quoteSource}
                    </p>
                  )}
                </>
              )}
              {hasSection('couple_intro') && headlineText && (
                <p className="text-[11px] text-white/75 max-w-xs mx-auto leading-relaxed c-anim-child c-anim-up c-anim-stagger-5">
                  {headlineText}
                </p>
              )}
            </RevealSection>

            {/* Starring Credits — independent per-person scroll reveals */}
            {hasSection('profiles') && (
              <section id="sec-couple" className="space-y-6">
                <ScrollRevealItem
                  baseClass="c-anim c-anim-left"
                  visibleClass="c-anim-in"
                  batchStepMs={200}
                  className="border-t border-[#D4AF6A]/35 pt-4"
                >
                  <p className="text-[10px] font-mono tracking-[0.22em] text-[#D4AF6A]">STARRING</p>
                  <h2 className="text-3xl mt-1" style={{ fontFamily: pack.displayFont }}>Pemeran Utama</h2>
                </ScrollRevealItem>

                <ScrollRevealItem
                  baseClass="c-anim c-anim-left"
                  visibleClass="c-anim-in"
                  batchStepMs={340}
                  className="flex items-end gap-4"
                >
                  {groomPhoto ? (
                    <img
                      src={groomPhoto}
                      alt={c.groomName}
                      referrerPolicy="no-referrer"
                      className="w-28 h-36 object-cover object-top rounded-sm border border-[#D4AF6A]/45 shrink-0"
                    />
                  ) : (
                    <div
                      className="w-20 h-24 rounded-sm border border-[#D4AF6A]/45 bg-[#D4AF6A]/10 flex items-center justify-center shrink-0"
                      style={{ fontFamily: pack.displayFont }}
                    >
                      <span className="text-3xl text-[#D4AF6A]">{(c.groomName || 'G')[0].toUpperCase()}</span>
                    </div>
                  )}
                  <div className="pb-1 min-w-0">
                    <p className="text-[10px] font-mono text-[#D4AF6A]">THE GROOM</p>
                    <h3 className="text-2xl leading-tight mt-0.5" style={{ fontFamily: pack.displayFont }}>
                      {c.groomFullName || c.groomName}
                    </h3>
                    {groomBio && <p className="text-[11px] text-white/80 mt-1 leading-relaxed">{groomBio}</p>}
                    {hasSection('parents') && groomParents && <p className="text-[11px] text-white/70 mt-1">{groomParents}</p>}
                    {groomIg && (
                      <a
                        href={groomIg.url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 mt-2 text-[11px] text-[#D4AF6A] hover:underline"
                      >
                        <Instagram className="w-3 h-3" /> {groomIg.handle}
                      </a>
                    )}
                  </div>
                </ScrollRevealItem>

                <ScrollRevealItem
                  baseClass="c-anim c-anim-right"
                  visibleClass="c-anim-in"
                  batchStepMs={340}
                  className="flex items-end gap-4 flex-row-reverse text-right"
                >
                  {bridePhoto ? (
                    <img
                      src={bridePhoto}
                      alt={c.brideName}
                      referrerPolicy="no-referrer"
                      className="w-28 h-36 object-cover object-top rounded-sm border border-[#D4AF6A]/45 shrink-0"
                    />
                  ) : (
                    <div
                      className="w-20 h-24 rounded-sm border border-[#D4AF6A]/45 bg-[#D4AF6A]/10 flex items-center justify-center shrink-0"
                      style={{ fontFamily: pack.displayFont }}
                    >
                      <span className="text-3xl text-[#D4AF6A]">{(c.brideName || 'B')[0].toUpperCase()}</span>
                    </div>
                  )}
                  <div className="pb-1 min-w-0">
                    <p className="text-[10px] font-mono text-[#D4AF6A]">THE BRIDE</p>
                    <h3 className="text-2xl leading-tight mt-0.5" style={{ fontFamily: pack.displayFont }}>
                      {c.brideFullName || c.brideName}
                    </h3>
                    {brideBio && <p className="text-[11px] text-white/80 mt-1 leading-relaxed">{brideBio}</p>}
                    {hasSection('parents') && brideParents && <p className="text-[11px] text-white/70 mt-1">{brideParents}</p>}
                    {brideIg && (
                      <a
                        href={brideIg.url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 mt-2 text-[11px] text-[#D4AF6A] hover:underline"
                      >
                        <Instagram className="w-3 h-3" /> {brideIg.handle}
                      </a>
                    )}
                  </div>
                </ScrollRevealItem>
              </section>
            )}

            {/* Double-Feature Screening Plates (Smoked Glass) */}
            {noirEvents.length > 0 && (
              <section id="sec-events" className="space-y-4">
                <ScrollRevealItem
                  baseClass="c-anim c-anim-down"
                  visibleClass="c-anim-in"
                  batchStepMs={180}
                  className="border-t border-[#D4AF6A]/35 pt-4"
                >
                  <p className="text-[10px] font-mono tracking-[0.22em] text-[#D4AF6A]">SCREENING SCHEDULE</p>
                  <h2 className="text-3xl mt-1" style={{ fontFamily: pack.displayFont }}>Jadwal Acara</h2>
                </ScrollRevealItem>
                {noirEvents.map((ev, idx) => (
                  <ScrollRevealItem
                    key={ev.reel}
                    baseClass={`c-anim ${idx % 2 === 0 ? 'c-anim-left' : 'c-anim-right'}`}
                    visibleClass="c-anim-in"
                    batchStepMs={300}
                    className="p-5 border border-[#D4AF6A]/30 bg-black/55 backdrop-blur-md space-y-1.5"
                  >
                    <p className="text-[10px] font-mono text-[#D4AF6A] tracking-widest">{ev.reel}</p>
                    <h3 className="text-2xl" style={{ fontFamily: pack.displayFont }}>{ev.title}</h3>
                    {(ev.date || ev.time) && (
                      <p className="text-xs text-white/85 flex items-center gap-1.5">
                        <Calendar className="w-3.5 h-3.5 text-[#D4AF6A]" /> {[ev.date, ev.time].filter(Boolean).join(' · ')}
                      </p>
                    )}
                    {ev.venue && (
                      <p className="text-xs text-white/85 flex items-center gap-1.5">
                        <MapPin className="w-3.5 h-3.5 text-[#D4AF6A]" /> {ev.venue}
                      </p>
                    )}
                    {ev.addr && <p className="text-[11px] text-white/60">{ev.addr}</p>}
                  </ScrollRevealItem>
                ))}
                {hasSection('location') && mapsUrl && (
                  <ScrollRevealItem baseClass="c-anim c-anim-zoom" visibleClass="c-anim-in" batchStepMs={200}>
                    <a href={mapsUrl} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#D4AF6A] underline underline-offset-4">
                      <MapPin className="w-3.5 h-3.5" /> Buka Peta Lokasi <ArrowUpRight className="w-3.5 h-3.5" />
                    </a>
                  </ScrollRevealItem>
                )}
              </section>
            )}

            {/* Scene-by-Scene Script */}
            {hasSection('love_story') && storyItems.length > 0 && (
              <section className="space-y-4">
                <ScrollRevealItem
                  baseClass="c-anim c-anim-left"
                  visibleClass="c-anim-in"
                  batchStepMs={180}
                  className="border-t border-[#D4AF6A]/35 pt-4"
                >
                  <p className="text-[10px] font-mono tracking-[0.22em] text-[#D4AF6A]">STORYBOARD</p>
                  <h2 className="text-3xl mt-1" style={{ fontFamily: pack.displayFont }}>Alur Kisah</h2>
                </ScrollRevealItem>
                <div className="space-y-3 border-l border-[#D4AF6A]/40 pl-4">
                  {storyItems.map((s, idx) => (
                    <ScrollRevealItem
                      key={s.id || idx}
                      baseClass={`c-anim ${idx % 2 === 0 ? 'c-anim-left' : 'c-anim-right'}`}
                      visibleClass="c-anim-in"
                      batchStepMs={220}
                      className="bg-black/45 backdrop-blur-sm p-3.5 border border-white/10"
                    >
                      <p className="text-[10px] font-mono text-[#D4AF6A]">SCENE 0{idx + 1}{s.year ? ` · ${s.year}` : ''}</p>
                      <h3 className="text-lg mt-0.5" style={{ fontFamily: pack.displayFont }}>{s.title}</h3>
                      <p className="text-xs text-white/75 mt-1 leading-relaxed">{s.description}</p>
                    </ScrollRevealItem>
                  ))}
                </div>
              </section>
            )}

            {/* Contact Sheet Horizontal Gallery */}
            {hasSection('gallery') && slides.length > 0 && (
              <section id="sec-gallery" className="space-y-3">
                <ScrollRevealItem
                  baseClass="c-anim c-anim-down"
                  visibleClass="c-anim-in"
                  batchStepMs={180}
                  className="border-t border-[#D4AF6A]/35 pt-4 flex items-center justify-between"
                >
                  <div>
                    <p className="text-[10px] font-mono tracking-[0.22em] text-[#D4AF6A]">CONTACT SHEET</p>
                    <h2 className="text-3xl mt-1" style={{ fontFamily: pack.displayFont }}>Galeri Film</h2>
                  </div>
                  <span className="text-[11px] text-white/60">Geser →</span>
                </ScrollRevealItem>
                <div className="flex gap-3 overflow-x-auto no-scrollbar pb-2">
                  {slides.map((src, i) => (
                    <ScrollRevealItem
                      key={`cs-${i}`}
                      baseClass={`c-anim ${i % 2 === 0 ? 'c-anim-clip' : 'c-anim-zoom'}`}
                      visibleClass="c-anim-in"
                      batchStepMs={140}
                      className="shrink-0 w-52"
                    >
                      <button
                        type="button"
                        onClick={() => setLightboxIdx(i)}
                        className="w-52 space-y-1.5 text-left"
                      >
                        <div className="w-52 h-64 overflow-hidden border border-[#D4AF6A]/35 bg-black">
                          <img src={src} alt={`Frame ${i + 1}`} referrerPolicy="no-referrer" className="w-full h-full object-cover object-top" />
                        </div>
                        <p className="text-[10px] font-mono text-[#D4AF6A]">FRAME #{String(i + 1).padStart(2, '0')}</p>
                      </button>
                    </ScrollRevealItem>
                  ))}
                </div>
              </section>
            )}

            {/* Digital Gift */}
            {showGift && (
              <section className="space-y-3">
                <ScrollRevealItem baseClass="c-anim c-anim-down" visibleClass="c-anim-in" batchStepMs={160}>
                  <p className="text-[10px] font-mono tracking-[0.22em] text-[#D4AF6A]">TANDA KASIH</p>
                </ScrollRevealItem>
                {giftNote && (
                  <ScrollRevealItem baseClass="c-anim c-anim-up" visibleClass="c-anim-in" batchStepMs={180}>
                    <p className="text-xs text-white/75 leading-relaxed">{giftNote}</p>
                  </ScrollRevealItem>
                )}
                {giftList.map((acc, i) => (
                  <ScrollRevealItem
                    key={i}
                    baseClass={`c-anim ${i % 2 === 0 ? 'c-anim-card-deal' : 'c-anim-tilt'}`}
                    visibleClass="c-anim-in"
                    batchStepMs={220}
                    className="p-4 border border-[#D4AF6A]/30 bg-black/55 backdrop-blur-md flex items-center justify-between gap-2"
                  >
                    <div>
                      <p className="text-xs text-[#D4AF6A] font-semibold">{acc.bankName}</p>
                      <p className="font-mono text-sm tabular-nums">{acc.accountNumber}</p>
                      <p className="text-[11px] text-white/65">a.n. {acc.accountHolder}</p>
                    </div>
                    <button type="button" onClick={() => handleCopyAccount(String(i), acc.accountNumber)} className="px-3 py-1.5 rounded-full text-xs font-semibold bg-[#D4AF6A] text-[#14110E] shrink-0">
                      {copiedAccount === String(i) ? 'Tersalin' : 'Salin'}
                    </button>
                  </ScrollRevealItem>
                ))}
              </section>
            )}

            {(hasSection('rsvp') || hasSection('guestbook')) && (
              <RevealSection id="sec-rsvp" animClass={pack.sectionAnimClass} className="space-y-4">
                <div className="border-t border-[#D4AF6A]/35 pt-4 c-anim-child c-anim-left c-anim-stagger-1">
                  <p className="text-[10px] font-mono tracking-[0.22em] text-[#D4AF6A]">GUEST LIST</p>
                  <h2 className="text-3xl mt-1" style={{ fontFamily: pack.displayFont }}>RSVP &amp; Doa</h2>
                </div>
                <RsvpAndWishesBlock {...rsvpProps} glass />
              </RevealSection>
            )}

            {showQrShare && (
              <RevealSection animClass={pack.sectionAnimClass}>
                <QrSharePassBlock {...qrShareProps} glass />
              </RevealSection>
            )}

            {hasSection('closing') && (
              <RevealSection animClass={pack.sectionAnimClass} className="text-center py-8 space-y-3">
                {closingMessage && (
                  <p className="text-xs text-white/75 max-w-xs mx-auto leading-relaxed c-anim-child c-anim-up c-anim-stagger-1">{closingMessage}</p>
                )}
                {closingSignature && (
                  <p className="text-[10px] font-mono tracking-[0.24em] text-[#D4AF6A] uppercase c-anim-child c-anim-down c-anim-stagger-2">{closingSignature}</p>
                )}
                <p className="text-4xl c-anim-child c-anim-zoom c-anim-stagger-3" style={{ fontFamily: pack.displayFont }}>{c.groomName} &amp; {c.brideName}</p>
                <p className="text-[10px] font-mono tracking-[0.3em] text-white/45 c-anim-child c-anim-up c-anim-stagger-4">FIN · THE END</p>
              </RevealSection>
            )}
          </div>
        </div>
        {chrome}
      </div>
    );
  }

  // =========================================================================
  // 2. VOGUE LOOKBOOK — Authentic High-Fashion Magazine Layout & Photo Breaks
  // =========================================================================
  if (pack.mode === 'editorial-peek') {
    const hasGallerySlides = !hidePhotos && slides.length > 0;
    const nextIdx = slides.length > 0 ? (activeIdx + 1) % slides.length : 0;
    const editorialEvents = [
      hasCeremony
        ? {
            no: '01',
            title: ceremonyTitle,
            date: formatDisplayDate(c.ceremonyDate),
            time: c.ceremonyTime?.trim() || '',
            venue: c.ceremonyVenue?.trim() || '',
            addr: c.ceremonyAddress?.trim() || '',
          }
        : null,
      hasReception
        ? {
            no: '02',
            title: receptionTitle,
            date: formatDisplayDate(c.receptionDate || c.ceremonyDate),
            time: c.receptionTime?.trim() || '',
            venue: c.receptionVenue?.trim() || '',
            addr: c.receptionAddress?.trim() || '',
          }
        : null,
    ].filter((x): x is NonNullable<typeof x> => Boolean(x));

    return (
      <div className="relative w-full min-h-full pb-24" style={{ backgroundColor: '#FAFAFA', color: '#141416', fontFamily: pack.bodyFont }}>
        {/* MAGAZINE COVER HERO */}
        <div
          id="sec-top"
          className={`relative w-full ${hasGallerySlides ? 'min-h-[96dvh]' : 'min-h-[68dvh] border-b border-[#141416]/15'} flex flex-col justify-between overflow-hidden`}
        >
          {hasGallerySlides && (
            <>
              <img
                src={slides[activeIdx]}
                alt={`${c.groomName} & ${c.brideName}`}
                referrerPolicy="no-referrer"
                className="absolute inset-0 w-full h-full object-cover object-top transition-all duration-1000 carousel-ken-burns"
              />
              <div className="absolute inset-0" style={{ background: 'linear-gradient(180deg, rgba(250,250,250,0.92) 0%, rgba(250,250,250,0.04) 34%, rgba(20,20,22,0.86) 100%)' }} />
            </>
          )}

          <div className="relative z-10 px-5 pt-5">
            <div className="flex items-center justify-between text-[10px] font-mono border-y border-[#141416]/50 py-1.5 em-splash-down em-sd-1">
              <span>THE WEDDING ISSUE</span>
              <span>VOL. 01</span>
            </div>
            <h2
              className="text-[54px] sm:text-[66px] font-bold tracking-tight leading-[0.88] text-center mt-2 text-[#141416] em-splash-zoom em-sd-2"
              style={{ fontFamily: pack.displayFont }}
            >
              EMOMENT
            </h2>
          </div>

          <div className={`relative z-10 px-5 pb-8 space-y-3 ${hasGallerySlides ? 'text-white' : 'text-[#141416] pt-10'}`}>
            <p
              className={`text-[11px] font-medium tracking-wider em-splash-down em-sd-3 ${
                hasGallerySlides ? 'text-[#FF9B93]' : 'text-[#C23B32]'
              }`}
            >
              COVER STORY{dateLabel ? ` · ${dateLabel}` : ''}
            </p>
            <h1 className="text-4xl font-medium leading-tight em-splash-up em-sd-4" style={{ fontFamily: pack.displayFont }}>
              {c.groomName} &amp; {c.brideName}
            </h1>
            {c.ceremonyVenue?.trim() && (
              <p className={`text-xs max-w-xs em-splash-up em-sd-5 ${hasGallerySlides ? 'text-white/80' : 'text-[#606068]'}`}>
                {c.ceremonyVenue}
              </p>
            )}
            {hasGallerySlides && slides.length > 1 && (
              <div className="flex items-center gap-3 pt-2 em-splash-up em-sd-6">
                <button
                  type="button"
                  onClick={() => setActiveIdx((activeIdx + 1) % slides.length)}
                  className="px-3 py-1.5 bg-white text-[#141416] text-[11px] font-semibold"
                >
                  Ganti Cover ({String(activeIdx + 1).padStart(2, '0')}/{String(slides.length).padStart(2, '0')})
                </button>
                <button
                  type="button"
                  onClick={() => setPaused((p) => !p)}
                  className="text-[11px] text-white/85 underline underline-offset-4"
                >
                  {paused ? 'Putar Slide' : 'Jeda Slide'}
                </button>
              </div>
            )}
          </div>
        </div>

        {/* Marquee ribbon */}
        <div className="w-full overflow-hidden py-2.5 bg-[#141416] text-white text-[10px] font-mono tracking-[0.22em]">
          <div className="carousel-marquee-track">
            {Array.from({ length: 6 }).map((_, i) => (
              <span key={i} className="mx-6 whitespace-nowrap">{pack.marqueeLabel.toUpperCase()}</span>
            ))}
          </div>
        </div>

        {/* Pull-Quote Spread (Zero card box) */}
        {hasSection('couple_intro') && Boolean(quoteText || headlineText) && (
          <RevealSection animClass={pack.sectionAnimClass} className="px-6 py-10">
            <div className="border-y border-[#141416] py-7 space-y-3">
              <p className="text-[10px] font-mono text-[#C23B32] tracking-[0.2em] c-anim-child c-anim-down c-anim-stagger-1">EDITOR&apos;S NOTE</p>
              {quoteText && (
                <p className="text-2xl italic leading-snug c-anim-child c-anim-clip c-anim-stagger-2" style={{ fontFamily: pack.displayFont }}>
                  &ldquo;{quoteText}&rdquo;
                </p>
              )}
              {quoteText && quoteSource && (
                <p className="text-[10px] font-mono tracking-[0.18em] text-[#606068] uppercase c-anim-child c-anim-up c-anim-stagger-3">— {quoteSource}</p>
              )}
              {headlineText && (
                <p className="text-xs text-[#606068] leading-relaxed c-anim-child c-anim-up c-anim-stagger-4">{headlineText}</p>
              )}
            </div>
          </RevealSection>
        )}

        {/* Minimalist Ticker Countdown */}
        {hasSection('countdown') && (
          <RevealSection animClass={pack.sectionAnimClass} className="px-5 py-8">
            <div className="grid grid-cols-4 border border-[#DEDEE2] bg-white divide-x divide-[#DEDEE2] text-center c-anim-child c-anim-tilt c-anim-stagger-1">
              {[
                { label: 'Hari', val: countdown.days },
                { label: 'Jam', val: countdown.hours },
                { label: 'Menit', val: countdown.minutes },
                { label: 'Detik', val: countdown.seconds },
              ].map((t, idx) => (
                <div key={t.label} className={`py-4 c-anim-child c-anim-up c-anim-stagger-${idx + 2}`}>
                  <p className="text-2xl font-mono tabular-nums font-medium">{String(t.val).padStart(2, '0')}</p>
                  <p className="text-[10px] text-[#606068] mt-0.5">{t.label}</p>
                </div>
              ))}
            </div>
          </RevealSection>
        )}

        {/* Asymmetric 7/5 Magazine Split Profiles */}
        {hasSection('profiles') && (
          <section id="sec-couple" className="px-5 space-y-10 pb-10">
            <ScrollRevealItem
              baseClass="c-anim c-anim-left"
              visibleClass="c-anim-in"
              batchStepMs={180}
              className="flex items-baseline justify-between border-b border-[#141416] pb-2"
            >
              <h2 className="text-3xl font-medium" style={{ fontFamily: pack.displayFont }}>Feature Couple</h2>
              <span className="text-xs font-mono text-[#C23B32]">01</span>
            </ScrollRevealItem>

            <ScrollRevealItem
              baseClass="c-anim c-anim-left"
              visibleClass="c-anim-in"
              batchStepMs={340}
              className="grid grid-cols-12 gap-4 items-end"
            >
              <div className="col-span-7 overflow-hidden bg-[#EAEAEF]">
                {groomPhoto ? (
                  <img src={groomPhoto} alt={c.groomName} referrerPolicy="no-referrer" className="w-full aspect-[3/4] object-cover object-top" />
                ) : (
                  <div className="w-full aspect-[3/4] flex items-center justify-center border border-[#DEDEE2] bg-white" style={{ fontFamily: pack.displayFont }}>
                    <span className="text-5xl text-[#141416]">{(c.groomName || 'G')[0].toUpperCase()}</span>
                  </div>
                )}
              </div>
              <div className="col-span-5 space-y-1.5">
                <p className="text-[10px] font-mono text-[#C23B32]">GROOM</p>
                <h3 className="text-2xl leading-tight font-medium" style={{ fontFamily: pack.displayFont }}>{c.groomFullName || c.groomName}</h3>
                {groomBio && <p className="text-[11px] text-[#3B3B42] leading-relaxed">{groomBio}</p>}
                {hasSection('parents') && groomParents && <p className="text-[11px] text-[#606068] leading-relaxed">{groomParents}</p>}
                {groomIg && (
                  <a href={groomIg.url} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1 pt-1 text-[11px] font-mono text-[#C23B32] hover:underline">
                    <Instagram className="w-3 h-3" /> {groomIg.handle}
                  </a>
                )}
              </div>
            </ScrollRevealItem>

            <ScrollRevealItem
              baseClass="c-anim c-anim-right"
              visibleClass="c-anim-in"
              batchStepMs={340}
              className="grid grid-cols-12 gap-4 items-end"
            >
              <div className="col-span-5 space-y-1.5 text-right">
                <p className="text-[10px] font-mono text-[#C23B32]">BRIDE</p>
                <h3 className="text-2xl leading-tight font-medium" style={{ fontFamily: pack.displayFont }}>{c.brideFullName || c.brideName}</h3>
                {brideBio && <p className="text-[11px] text-[#3B3B42] leading-relaxed">{brideBio}</p>}
                {hasSection('parents') && brideParents && <p className="text-[11px] text-[#606068] leading-relaxed">{brideParents}</p>}
                {brideIg && (
                  <a href={brideIg.url} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1 pt-1 text-[11px] font-mono text-[#C23B32] hover:underline">
                    <Instagram className="w-3 h-3" /> {brideIg.handle}
                  </a>
                )}
              </div>
              <div className="col-span-7 overflow-hidden bg-[#EAEAEF]">
                {bridePhoto ? (
                  <img src={bridePhoto} alt={c.brideName} referrerPolicy="no-referrer" className="w-full aspect-[3/4] object-cover object-top" />
                ) : (
                  <div className="w-full aspect-[3/4] flex items-center justify-center border border-[#DEDEE2] bg-white" style={{ fontFamily: pack.displayFont }}>
                    <span className="text-5xl text-[#141416]">{(c.brideName || 'B')[0].toUpperCase()}</span>
                  </div>
                )}
              </div>
            </ScrollRevealItem>
          </section>
        )}

        {/* Full-Bleed Sticky Locked-Photo Interlude */}
        {hasGallerySlides && (
          <div className="relative my-6">
            <div className="sticky top-0 h-[100dvh] w-full overflow-hidden z-0 pointer-events-none">
              <img
                src={slides[nextIdx]}
                alt=""
                referrerPolicy="no-referrer"
                className="w-full h-full object-cover object-center carousel-slow-breathe"
              />
              <div className="absolute inset-0 bg-gradient-to-b from-black/50 via-black/25 to-black/65" />
            </div>
            <div className="-mt-[100dvh] relative z-10 min-h-[120dvh] flex flex-col justify-between px-6 py-14 text-white">
              <div className="flex items-center justify-between text-[10px] font-mono tracking-[0.26em] uppercase text-white/80 border-b border-white/25 pb-3">
                <span>Photo Essay · Locked Frame</span>
                <span>Plate 0{nextIdx + 1}</span>
              </div>
              <RevealSection animClass={pack.sectionAnimClass} className="space-y-4 my-auto py-16">
                <p className="text-[11px] font-mono tracking-[0.24em] uppercase text-[#F5C6C2] c-anim-child c-anim-down c-anim-stagger-1">
                  Editorial Interlude
                </p>
                <p className="text-4xl italic leading-[1.08] max-w-sm drop-shadow c-anim-child c-anim-up c-anim-stagger-2" style={{ fontFamily: pack.displayFont }}>
                  Two stories framed in one timeless issue.
                </p>
              </RevealSection>
              <div className="flex items-center justify-between text-[10px] font-mono tracking-[0.2em] uppercase text-white/75 border-t border-white/25 pt-3">
                <span>{c.groomName} &amp; {c.brideName}</span>
                <span>Scroll untuk lanjut ↓</span>
              </div>
            </div>
          </div>
        )}

        {/* Numbered Ledger Schedule (No card boxes!) */}
        {editorialEvents.length > 0 && (
          <section id="sec-events" className="px-5 py-8 space-y-5">
            <ScrollRevealItem
              baseClass="c-anim c-anim-left"
              visibleClass="c-anim-in"
              batchStepMs={180}
              className="flex items-baseline justify-between border-b border-[#141416] pb-2"
            >
              <h2 className="text-3xl font-medium" style={{ fontFamily: pack.displayFont }}>The Itinerary</h2>
              <span className="text-xs font-mono text-[#C23B32]">02</span>
            </ScrollRevealItem>
            <div className="divide-y divide-[#DEDEE2]">
              {editorialEvents.map((ev, idx) => (
                <ScrollRevealItem
                  key={ev.no}
                  baseClass={`c-anim ${idx % 2 === 0 ? 'c-anim-left' : 'c-anim-right'}`}
                  visibleClass="c-anim-in"
                  batchStepMs={300}
                  className="py-5 grid grid-cols-12 gap-3 items-start"
                >
                  <span className="col-span-2 text-2xl font-mono text-[#C23B32]">{ev.no}</span>
                  <div className="col-span-10 space-y-1">
                    <h3 className="text-2xl font-medium" style={{ fontFamily: pack.displayFont }}>{ev.title}</h3>
                    {(ev.date || ev.time) && (
                      <p className="text-xs text-[#606068]">{[ev.date, ev.time].filter(Boolean).join(' · ')}</p>
                    )}
                    {ev.venue && <p className="text-xs font-medium text-[#141416]">{ev.venue}</p>}
                    {ev.addr && <p className="text-[11px] text-[#606068]">{ev.addr}</p>}
                  </div>
                </ScrollRevealItem>
              ))}
            </div>
            {hasSection('location') && mapsUrl && (
              <ScrollRevealItem baseClass="c-anim c-anim-up" visibleClass="c-anim-in" batchStepMs={200}>
                <a href={mapsUrl} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#C23B32] border-b border-[#C23B32] pb-0.5">
                  Buka Google Maps <ArrowUpRight className="w-3.5 h-3.5" />
                </a>
              </ScrollRevealItem>
            )}
          </section>
        )}

        {/* Love Story Magazine Ledger */}
        {hasSection('love_story') && storyItems.length > 0 && (
          <section className="px-5 py-6 space-y-4">
            <ScrollRevealItem
              baseClass="c-anim c-anim-left"
              visibleClass="c-anim-in"
              batchStepMs={180}
              className="flex items-baseline justify-between border-b border-[#141416] pb-2"
            >
              <h2 className="text-3xl font-medium" style={{ fontFamily: pack.displayFont }}>Our Story</h2>
              <span className="text-xs font-mono text-[#C23B32]">02B</span>
            </ScrollRevealItem>
            <div className="divide-y divide-[#DEDEE2]">
              {storyItems.map((s, idx) => (
                <ScrollRevealItem
                  key={s.id || idx}
                  baseClass={`c-anim ${idx % 2 === 0 ? 'c-anim-left' : 'c-anim-right'}`}
                  visibleClass="c-anim-in"
                  batchStepMs={220}
                  className="py-4 grid grid-cols-12 gap-3 items-baseline"
                >
                  <span className="col-span-3 text-xs font-mono text-[#C23B32]">{s.year}</span>
                  <div className="col-span-9 space-y-1">
                    <h3 className="text-xl font-medium" style={{ fontFamily: pack.displayFont }}>{s.title}</h3>
                    <p className="text-xs text-[#606068] leading-relaxed">{s.description}</p>
                  </div>
                </ScrollRevealItem>
              ))}
            </div>
          </section>
        )}

        {/* Lookbook Peek Spread Gallery */}
        {hasSection('gallery') && hasGallerySlides && (
          <section id="sec-gallery" className="px-5 py-6 space-y-4">
            <ScrollRevealItem
              baseClass="c-anim c-anim-left"
              visibleClass="c-anim-in"
              batchStepMs={180}
              className="flex items-baseline justify-between border-b border-[#141416] pb-2"
            >
              <h2 className="text-3xl font-medium" style={{ fontFamily: pack.displayFont }}>Lookbook</h2>
              <span className="text-xs font-mono text-[#C23B32]">03</span>
            </ScrollRevealItem>
            <div className="grid grid-cols-12 gap-2">
              <ScrollRevealItem
                baseClass="c-anim c-anim-clip"
                visibleClass="c-anim-in"
                batchStepMs={160}
                className={slides.length > 1 ? 'col-span-8 row-span-2' : 'col-span-12 aspect-[16/10]'}
              >
                <button type="button" onClick={() => setLightboxIdx(0)} className="w-full h-full overflow-hidden bg-[#EAEAEF]">
                  <img src={slides[0]} alt="" referrerPolicy="no-referrer" className="w-full h-full object-cover object-top" />
                </button>
              </ScrollRevealItem>
              {slides[1] && (
                <ScrollRevealItem
                  baseClass="c-anim c-anim-right"
                  visibleClass="c-anim-in"
                  batchStepMs={160}
                  className="col-span-4 aspect-[3/4]"
                >
                  <button type="button" onClick={() => setLightboxIdx(1)} className="w-full h-full overflow-hidden bg-[#EAEAEF]">
                    <img src={slides[1]} alt="" referrerPolicy="no-referrer" className="w-full h-full object-cover object-top" />
                  </button>
                </ScrollRevealItem>
              )}
              {slides[2] && (
                <ScrollRevealItem
                  baseClass="c-anim c-anim-up"
                  visibleClass="c-anim-in"
                  batchStepMs={160}
                  className="col-span-4 aspect-[3/4]"
                >
                  <button type="button" onClick={() => setLightboxIdx(2)} className="w-full h-full overflow-hidden bg-[#EAEAEF]">
                    <img src={slides[2]} alt="" referrerPolicy="no-referrer" className="w-full h-full object-cover object-top" />
                  </button>
                </ScrollRevealItem>
              )}
              {slides[3] && (
                <ScrollRevealItem
                  baseClass="c-anim c-anim-zoom"
                  visibleClass="c-anim-in"
                  batchStepMs={160}
                  className="col-span-12 aspect-[16/10]"
                >
                  <button type="button" onClick={() => setLightboxIdx(3)} className="w-full h-full overflow-hidden bg-[#EAEAEF]">
                    <img src={slides[3]} alt="" referrerPolicy="no-referrer" className="w-full h-full object-cover object-center" />
                  </button>
                </ScrollRevealItem>
              )}
            </div>
          </section>
        )}

        {showGift && (
          <section className="px-5 py-4 space-y-3">
            <ScrollRevealItem baseClass="c-anim c-anim-down" visibleClass="c-anim-in" batchStepMs={160}>
              <p className="text-[10px] font-mono text-[#C23B32] tracking-[0.2em]">WEDDING GIFT</p>
            </ScrollRevealItem>
            {giftNote && (
              <ScrollRevealItem baseClass="c-anim c-anim-up" visibleClass="c-anim-in" batchStepMs={180}>
                <p className="text-xs text-[#606068] leading-relaxed">{giftNote}</p>
              </ScrollRevealItem>
            )}
            {giftList.map((acc, i) => (
              <ScrollRevealItem
                key={i}
                baseClass={`c-anim ${i % 2 === 0 ? 'c-anim-card-deal' : 'c-anim-tilt'}`}
                visibleClass="c-anim-in"
                batchStepMs={220}
                className="border-y border-[#DEDEE2] py-3.5 flex items-center justify-between"
              >
                <div>
                  <p className="text-xs font-semibold">{acc.bankName} · {acc.accountHolder}</p>
                  <p className="font-mono text-sm tabular-nums">{acc.accountNumber}</p>
                </div>
                <button type="button" onClick={() => handleCopyAccount(String(i), acc.accountNumber)} className="text-xs font-semibold text-[#C23B32]">
                  {copiedAccount === String(i) ? 'Disalin' : 'Salin'}
                </button>
              </ScrollRevealItem>
            ))}
          </section>
        )}

        {(hasSection('rsvp') || hasSection('guestbook')) && (
          <RevealSection id="sec-rsvp" animClass={pack.sectionAnimClass} className="px-5 py-8 space-y-4">
            <div className="flex items-baseline justify-between border-b border-[#141416] pb-2 c-anim-child c-anim-left c-anim-stagger-1">
              <h2 className="text-3xl font-medium" style={{ fontFamily: pack.displayFont }}>RSVP</h2>
              <span className="text-xs font-mono text-[#C23B32]">04</span>
            </div>
            <RsvpAndWishesBlock {...rsvpProps} sharp />
          </RevealSection>
        )}

        {showQrShare && (
          <RevealSection animClass={pack.sectionAnimClass} className="px-5 pb-6">
            <QrSharePassBlock {...qrShareProps} sharp />
          </RevealSection>
        )}

        {hasSection('closing') && (
          <RevealSection animClass={pack.sectionAnimClass} className="px-5 py-8 text-center border-t border-[#141416] space-y-2">
            {closingMessage && (
              <p className="text-xs text-[#606068] max-w-xs mx-auto leading-relaxed c-anim-child c-anim-up c-anim-stagger-1">{closingMessage}</p>
            )}
            {closingSignature && (
              <p className="text-[10px] font-mono text-[#C23B32] uppercase tracking-[0.18em] c-anim-child c-anim-down c-anim-stagger-2">{closingSignature}</p>
            )}
            <p className="text-3xl font-medium c-anim-child c-anim-zoom c-anim-stagger-3" style={{ fontFamily: pack.displayFont }}>{c.groomName} &amp; {c.brideName}</p>
            <p className="text-[10px] font-mono text-[#606068] mt-1 c-anim-child c-anim-up c-anim-stagger-4">THE WEDDING ISSUE · END</p>
          </RevealSection>
        )}
        {chrome}
      </div>
    );
  }

  // =========================================================================
  // 3. POLAROID TRAVELOGUE — Animated Collage Wash + Boarding Pass + Deck
  // =========================================================================
  if (pack.mode === 'polaroid-deck') {
    const hasGallerySlides = !hidePhotos && slides.length > 0;
    const prevIdx = slides.length > 0 ? (activeIdx - 1 + slides.length) % slides.length : 0;
    const nextIdx = slides.length > 0 ? (activeIdx + 1) % slides.length : 0;
    const deck = hasGallerySlides
      ? [
          { idx: prevIdx, pos: -1, rot: -8, tx: '-16%', scale: 0.89, z: 10 },
          { idx: nextIdx, pos: 1, rot: 7.5, tx: '16%', scale: 0.89, z: 10 },
          { idx: activeIdx, pos: 0, rot: -1.5, tx: '0%', scale: 1, z: 20 },
        ]
      : [];
    const initials = `${(c.groomName || 'G')[0].toUpperCase()} & ${(c.brideName || 'B')[0].toUpperCase()}`;

    return (
      <div className="relative w-full min-h-full" style={{ backgroundColor: '#F7F3EC', color: pack.text, fontFamily: pack.bodyFont }}>
        {/* LOCKED SOFT ANIMATED PHOTO WASH BACKDROP */}
        <div className="sticky top-0 h-[100dvh] w-full overflow-hidden z-0 pointer-events-none">
          {hasGallerySlides && (
            <img
              src={slides[activeIdx]}
              alt=""
              referrerPolicy="no-referrer"
              className="w-full h-full object-cover blur-[18px] opacity-28 scale-115 transition-all duration-1000 carousel-backdrop-drift"
            />
          )}
          <div className="absolute inset-0 bg-[#F7F3EC]/62" />
        </div>

        <div className="relative z-10 -mt-[100dvh] pb-24 px-5 space-y-10">
          {/* Interactive Stacked Polaroid Hero */}
          <div id="sec-top" className="pt-8 text-center space-y-4">
            <p className="text-xs font-medium text-[#A65E46] em-splash-down em-sd-1">{c.coverTagline || pack.kicker}</p>
            <h1 className="text-4xl font-semibold leading-tight em-splash-up em-sd-2" style={{ fontFamily: pack.displayFont }}>
              {c.groomName} &amp; {c.brideName}
            </h1>
            {dateLabel && <p className="text-xs text-[#6E6155] em-splash-up em-sd-3">{dateLabel}</p>}

            {hasGallerySlides ? (
              <>
                <div className="relative mx-auto w-full max-w-[320px] h-[360px] flex items-center justify-center touch-pan-y em-splash-zoom em-sd-4" onPointerDown={slides.length > 1 ? onSwipeStart : undefined} onPointerUp={slides.length > 1 ? onSwipeEnd : undefined}>
                  {deck.map((d) => (
                    <button
                      key={`pd-${d.idx}-${d.pos}`}
                      type="button"
                      onClick={() => (d.pos === 0 ? setLightboxIdx(d.idx) : setActiveIdx(d.idx))}
                      className="absolute w-[82%] p-3 pb-9 bg-[#FFFDF8] shadow-[0_18px_36px_rgba(44,36,30,0.18)] border border-[#E6DDD0] transition-all duration-700"
                      style={{
                        transform: `translate3d(${d.tx}, 0, 0) rotate(${d.rot}deg) scale(${d.scale})`,
                        zIndex: d.z,
                      }}
                    >
                      <span className="absolute -top-2.5 left-1/2 -translate-x-1/2 w-14 h-4 bg-[#E6D3B3]/80 rotate-[-2deg] rounded-[1px]" aria-hidden="true" />
                      <div className="w-full aspect-[3/4] max-h-[250px] overflow-hidden bg-[#EFE8DC]">
                        <img src={slides[d.idx]} alt="" referrerPolicy="no-referrer" className="w-full h-full object-cover object-top" />
                      </div>
                      <p className="text-[11px] text-center mt-2.5 text-[#5A4D41]" style={{ fontFamily: pack.displayFont }}>
                        Snapshot #{String(d.idx + 1).padStart(2, '0')} · {c.groomName} &amp; {c.brideName}
                      </p>
                    </button>
                  ))}
                </div>
                {slides.length > 1 && (
                  <div className="flex justify-center gap-2 em-splash-up em-sd-5">
                    <button type="button" onClick={() => setActiveIdx(prevIdx)} className="w-9 h-9 rounded-full bg-white border border-[#DDD3C2] flex items-center justify-center"><ChevronLeft className="w-4 h-4" /></button>
                    <button type="button" onClick={() => setPaused((p) => !p)} className="w-9 h-9 rounded-full bg-white border border-[#DDD3C2] flex items-center justify-center">{paused ? <Play className="w-3.5 h-3.5" /> : <Pause className="w-3.5 h-3.5" />}</button>
                    <button type="button" onClick={() => setActiveIdx(nextIdx)} className="w-9 h-9 rounded-full bg-[#A65E46] text-white flex items-center justify-center"><ChevronRight className="w-4 h-4" /></button>
                  </div>
                )}
              </>
            ) : (
              <div className="mx-auto w-44 h-44 bg-[#FFFDF8] border border-dashed border-[#CBBBA3] rounded-2xl shadow-md flex flex-col items-center justify-center gap-1 em-splash-zoom em-sd-4">
                <span className="text-3xl italic font-semibold text-[#A65E46]" style={{ fontFamily: pack.displayFont }}>
                  {initials}
                </span>
                <span className="text-[10px] font-mono tracking-[0.2em] uppercase text-[#6E6155]">Wedding Folio</span>
              </div>
            )}
          </div>

          {/* Tilted Postage-Stamp Countdown */}
          {hasSection('countdown') && (
            <RevealSection animClass={pack.sectionAnimClass} className="grid grid-cols-4 gap-2.5 pt-2">
              {[
                { label: 'Hari', val: countdown.days, rot: '-2.5deg' },
                { label: 'Jam', val: countdown.hours, rot: '2deg' },
                { label: 'Menit', val: countdown.minutes, rot: '-1.5deg' },
                { label: 'Detik', val: countdown.seconds, rot: '2.5deg' },
              ].map((t, idx) => (
                <div
                  key={t.label}
                  className={`c-anim-child ${idx % 2 === 0 ? 'c-anim-card-deal' : 'c-anim-tilt'} c-anim-stagger-${idx + 1}`}
                >
                  <div className="bg-[#FFFDF8] border border-dashed border-[#CBBBA3] py-3.5 text-center shadow-sm" style={{ transform: `rotate(${t.rot})` }}>
                    <p className="text-2xl font-semibold tabular-nums" style={{ fontFamily: pack.displayFont }}>{String(t.val).padStart(2, '0')}</p>
                    <p className="text-[10px] text-[#A65E46]">{t.label}</p>
                  </div>
                </div>
              ))}
            </RevealSection>
          )}

          {/* Opening Quote Note */}
          {hasSection('couple_intro') && Boolean(quoteText || headlineText) && (
            <RevealSection animClass={pack.sectionAnimClass} className="text-center px-2 space-y-1.5">
              {quoteText && (
                <p className="text-xs italic text-[#4E4237] leading-relaxed c-anim-child c-anim-up c-anim-stagger-1">&ldquo;{quoteText}&rdquo;</p>
              )}
              {quoteText && quoteSource && (
                <p className="text-[10px] font-mono text-[#A65E46] uppercase c-anim-child c-anim-down c-anim-stagger-2">— {quoteSource}</p>
              )}
              {headlineText && (
                <p className="text-xs text-[#6E6155] leading-relaxed c-anim-child c-anim-up c-anim-stagger-3">{headlineText}</p>
              )}
            </RevealSection>
          )}

          {/* Open Journal Couple Spread */}
          {hasSection('profiles') && (
            <section id="sec-couple" className="space-y-6">
              <ScrollRevealItem baseClass="c-anim c-anim-down" visibleClass="c-anim-in" batchStepMs={160}>
                <h2 className="text-center text-3xl font-semibold" style={{ fontFamily: pack.displayFont }}>Cerita Berdua</h2>
              </ScrollRevealItem>
              {[
                { role: 'Mempelai Pria', photo: groomPhoto, name: c.groomFullName || c.groomName, initial: (c.groomName || 'G')[0].toUpperCase(), bio: groomBio, sub: groomParents, ig: groomIg, rot: '-2.5deg' },
                { role: 'Mempelai Wanita', photo: bridePhoto, name: c.brideFullName || c.brideName, initial: (c.brideName || 'B')[0].toUpperCase(), bio: brideBio, sub: brideParents, ig: brideIg, rot: '2.5deg' },
              ].map((p, i) => (
                <ScrollRevealItem
                  key={i}
                  baseClass={`c-anim ${i === 0 ? 'c-anim-left' : 'c-anim-right'}`}
                  visibleClass="c-anim-in"
                  batchStepMs={340}
                  className={`flex items-center gap-4 ${i === 1 ? 'flex-row-reverse text-right' : ''}`}
                >
                  <div className="shrink-0">
                    {p.photo ? (
                      <div className="w-32 bg-[#FFFDF8] p-2 pb-5 shadow-md border border-[#E5DCCD]" style={{ transform: `rotate(${p.rot})` }}>
                        <img src={p.photo} alt={p.name} referrerPolicy="no-referrer" className="w-full aspect-[3/4] object-cover object-top" />
                      </div>
                    ) : (
                      <div
                        className="w-20 h-24 bg-[#FFFDF8] p-2 shadow-md border border-[#E5DCCD] flex items-center justify-center"
                        style={{ transform: `rotate(${p.rot})`, fontFamily: pack.displayFont }}
                      >
                        <span className="text-3xl font-semibold text-[#A65E46]">{p.initial}</span>
                      </div>
                    )}
                  </div>
                  <div className="min-w-0 space-y-1">
                    <p className="text-[10px] font-mono uppercase text-[#A65E46]">{p.role}</p>
                    <h3 className="text-xl font-semibold leading-snug" style={{ fontFamily: pack.displayFont }}>{p.name}</h3>
                    {p.bio && <p className="text-xs text-[#4E4237] leading-relaxed">{p.bio}</p>}
                    {hasSection('parents') && p.sub && <p className="text-xs text-[#6E6155]">{p.sub}</p>}
                    {p.ig && (
                      <a href={p.ig.url} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1 pt-1 text-[11px] font-medium text-[#A65E46] hover:underline">
                        <Instagram className="w-3 h-3" /> {p.ig.handle}
                      </a>
                    )}
                  </div>
                </ScrollRevealItem>
              ))}
            </section>
          )}

          {/* Boarding-Pass Event Ticket */}
          {(hasCeremony || hasReception) && (
            <section id="sec-events" className="space-y-4">
              <div className="bg-[#FFFDF8] border border-[#DDD3C2] rounded-2xl shadow-md overflow-hidden">
                <div className="bg-[#A65E46] text-white px-5 py-3 flex items-center justify-between text-xs font-semibold">
                  <span>UNDANGAN PERJALANAN BARU</span>
                  <span className="font-mono">RSVP</span>
                </div>
                <div className="p-5 space-y-4">
                  {hasCeremony && (
                    <ScrollRevealItem baseClass="c-anim c-anim-left" visibleClass="c-anim-in" batchStepMs={300}>
                      <p className="text-[10px] font-mono text-[#A65E46] uppercase">{ceremonyTitle}</p>
                      {(c.ceremonyDate?.trim() || c.ceremonyTime?.trim()) && (
                        <p className="text-lg font-semibold" style={{ fontFamily: pack.displayFont }}>
                          {[formatDisplayDate(c.ceremonyDate), c.ceremonyTime?.trim()].filter(Boolean).join(' · ')}
                        </p>
                      )}
                      {c.ceremonyVenue?.trim() && <p className="text-xs text-[#6E6155] font-medium">{c.ceremonyVenue}</p>}
                      {c.ceremonyAddress?.trim() && <p className="text-[11px] text-[#7D7063] mt-0.5">{c.ceremonyAddress}</p>}
                    </ScrollRevealItem>
                  )}
                  {hasCeremony && hasReception && <div className="border-t border-dashed border-[#CBBBA3]" />}
                  {hasReception && (
                    <ScrollRevealItem baseClass="c-anim c-anim-right" visibleClass="c-anim-in" batchStepMs={300}>
                      <p className="text-[10px] font-mono text-[#A65E46] uppercase">{receptionTitle}</p>
                      {((c.receptionDate || c.ceremonyDate)?.trim() || c.receptionTime?.trim()) && (
                        <p className="text-lg font-semibold" style={{ fontFamily: pack.displayFont }}>
                          {[formatDisplayDate(c.receptionDate || c.ceremonyDate), c.receptionTime?.trim()].filter(Boolean).join(' · ')}
                        </p>
                      )}
                      {c.receptionVenue?.trim() && <p className="text-xs text-[#6E6155] font-medium">{c.receptionVenue}</p>}
                      {c.receptionAddress?.trim() && <p className="text-[11px] text-[#7D7063] mt-0.5">{c.receptionAddress}</p>}
                    </ScrollRevealItem>
                  )}
                  {hasSection('location') && mapsUrl && (
                    <ScrollRevealItem baseClass="c-anim c-anim-up" visibleClass="c-anim-in" batchStepMs={200}>
                      <a href={mapsUrl} target="_blank" rel="noopener noreferrer" className="w-full py-2.5 rounded-xl bg-[#2C241E] text-white text-xs font-semibold inline-flex items-center justify-center gap-1.5">
                        <MapPin className="w-3.5 h-3.5" /> Lihat Lokasi di Peta
                      </a>
                    </ScrollRevealItem>
                  )}
                </div>
              </div>
            </section>
          )}

          {/* Travel Journal Love Story */}
          {hasSection('love_story') && storyItems.length > 0 && (
            <section className="space-y-3">
              <ScrollRevealItem baseClass="c-anim c-anim-down" visibleClass="c-anim-in" batchStepMs={160}>
                <h2 className="text-center text-3xl font-semibold" style={{ fontFamily: pack.displayFont }}>Catatan Perjalanan</h2>
              </ScrollRevealItem>
              <div className="space-y-3">
                {storyItems.map((s, i) => (
                  <ScrollRevealItem
                    key={s.id || i}
                    baseClass={`c-anim ${i % 2 === 0 ? 'c-anim-card-deal' : 'c-anim-right'}`}
                    visibleClass="c-anim-in"
                    batchStepMs={220}
                  >
                    <div className="bg-[#FFFDF8] border border-dashed border-[#CBBBA3] p-4 rounded-xl" style={{ transform: `rotate(${i % 2 === 0 ? '-0.8deg' : '0.8deg'})` }}>
                      {s.year && <p className="text-[10px] font-mono text-[#A65E46]">{s.year}</p>}
                      <h3 className="text-lg font-semibold" style={{ fontFamily: pack.displayFont }}>{s.title}</h3>
                      <p className="text-xs text-[#6E6155] mt-1 leading-relaxed">{s.description}</p>
                    </div>
                  </ScrollRevealItem>
                ))}
              </div>
            </section>
          )}

          {/* Corkboard Polaroid Gallery */}
          {hasSection('gallery') && hasGallerySlides && (
            <section id="sec-gallery" className="space-y-4">
              <ScrollRevealItem baseClass="c-anim c-anim-down" visibleClass="c-anim-in" batchStepMs={160}>
                <h2 className="text-center text-3xl font-semibold" style={{ fontFamily: pack.displayFont }}>Papan Kenangan</h2>
              </ScrollRevealItem>
              <div className="grid grid-cols-2 gap-3.5">
                {slides.map((src, i) => (
                  <ScrollRevealItem
                    key={i}
                    baseClass={`c-anim ${i % 2 === 0 ? 'c-anim-card-deal' : 'c-anim-zoom'}`}
                    visibleClass="c-anim-in"
                    batchStepMs={170}
                  >
                    <button
                      type="button"
                      onClick={() => setLightboxIdx(i)}
                      className="w-full bg-[#FFFDF8] p-2 pb-6 shadow-md border border-[#E6DDD0] transition-transform hover:rotate-0 hover:scale-[1.03]"
                      style={{ transform: `rotate(${i % 2 === 0 ? '-2.2deg' : '2.2deg'})` }}
                    >
                      <img src={src} alt="" referrerPolicy="no-referrer" className="w-full aspect-[3/4] object-cover object-top" />
                    </button>
                  </ScrollRevealItem>
                ))}
              </div>
            </section>
          )}

          {showGift && (
            <section className="space-y-3">
              {giftNote && (
                <ScrollRevealItem baseClass="c-anim c-anim-down" visibleClass="c-anim-in" batchStepMs={160}>
                  <p className="text-xs text-center text-[#6E6155] leading-relaxed">{giftNote}</p>
                </ScrollRevealItem>
              )}
              {giftList.map((acc, i) => (
                <ScrollRevealItem
                  key={i}
                  baseClass={`c-anim ${i % 2 === 0 ? 'c-anim-card-deal' : 'c-anim-tilt'}`}
                  visibleClass="c-anim-in"
                  batchStepMs={220}
                  className="p-4 bg-[#FFFDF8] border border-dashed border-[#CBBBA3] rounded-xl flex items-center justify-between"
                >
                  <div>
                    <p className="text-xs font-semibold text-[#A65E46]">{acc.bankName}</p>
                    <p className="font-mono text-sm">{acc.accountNumber}</p>
                    <p className="text-[11px] text-[#6E6155]">a.n. {acc.accountHolder}</p>
                  </div>
                  <button type="button" onClick={() => handleCopyAccount(String(i), acc.accountNumber)} className="px-3 py-1.5 rounded-full bg-[#A65E46] text-white text-xs font-semibold">
                    {copiedAccount === String(i) ? 'Disalin' : 'Salin'}
                  </button>
                </ScrollRevealItem>
              ))}
            </section>
          )}

          {(hasSection('rsvp') || hasSection('guestbook')) && (
            <RevealSection id="sec-rsvp" animClass={pack.sectionAnimClass}>
              <RsvpAndWishesBlock {...rsvpProps} glass />
            </RevealSection>
          )}

          {showQrShare && (
            <RevealSection animClass={pack.sectionAnimClass}>
              <QrSharePassBlock {...qrShareProps} glass />
            </RevealSection>
          )}

          {hasSection('closing') && (
            <RevealSection animClass={pack.sectionAnimClass} className="text-center space-y-2 py-4">
              {closingMessage && (
                <p className="text-xs text-[#6E6155] max-w-xs mx-auto leading-relaxed c-anim-child c-anim-up c-anim-stagger-1">{closingMessage}</p>
              )}
              {closingSignature && (
                <p className="text-[10px] font-mono text-[#A65E46] uppercase tracking-wider c-anim-child c-anim-down c-anim-stagger-2">{closingSignature}</p>
              )}
              <p className="text-3xl font-semibold c-anim-child c-anim-zoom c-anim-stagger-3" style={{ fontFamily: pack.displayFont }}>{c.groomName} &amp; {c.brideName}</p>
            </RevealSection>
          )}
        </div>
        {chrome}
      </div>
    );
  }

  // =========================================================================
  // 4. PRISM COVERFLOW — Locked Twilight Glass Backdrop + 3D Depth Stage
  // =========================================================================
  if (pack.mode === 'coverflow-3d') {
    const hasGallerySlides = !hidePhotos && slides.length > 0;
    const prevIdx = slides.length > 0 ? (activeIdx - 1 + slides.length) % slides.length : 0;
    const nextIdx = slides.length > 0 ? (activeIdx + 1) % slides.length : 0;
    const stageItems = hasGallerySlides
      ? [
          { idx: prevIdx, offset: -1 },
          { idx: activeIdx, offset: 0 },
          { idx: nextIdx, offset: 1 },
        ]
      : [];
    const initials = `${(c.groomName || 'G')[0].toUpperCase()} & ${(c.brideName || 'B')[0].toUpperCase()}`;
    const coverflowEvents = [
      hasCeremony
        ? {
            title: ceremonyTitle,
            date: formatDisplayDate(c.ceremonyDate),
            time: c.ceremonyTime?.trim() || '',
            venue: c.ceremonyVenue?.trim() || '',
            addr: c.ceremonyAddress?.trim() || '',
          }
        : null,
      hasReception
        ? {
            title: receptionTitle,
            date: formatDisplayDate(c.receptionDate || c.ceremonyDate),
            time: c.receptionTime?.trim() || '',
            venue: c.receptionVenue?.trim() || '',
            addr: c.receptionAddress?.trim() || '',
          }
        : null,
    ].filter((x): x is NonNullable<typeof x> => Boolean(x));

    return (
      <div className="relative w-full min-h-full" style={{ backgroundColor: '#0D1B20', color: pack.text, fontFamily: pack.bodyFont }}>
        {/* LOCKED STICKY TWILIGHT BACKDROP */}
        <div className="sticky top-0 h-[100dvh] w-full overflow-hidden z-0 pointer-events-none">
          {hasGallerySlides &&
            slides.map((src, i) => (
              <img
                key={`cf-bg-${i}`}
                src={src}
                alt=""
                referrerPolicy="no-referrer"
                className={`absolute inset-0 w-full h-full object-cover object-top transition-opacity duration-1000 blur-[4px] ${
                  i === activeIdx ? 'opacity-45 carousel-backdrop-drift' : 'opacity-0'
                }`}
              />
            ))}
          <div className="absolute inset-0 bg-gradient-to-b from-[#0D1B20]/70 via-[#0D1B20]/55 to-[#0D1B20]/94" />
        </div>

        <div className="relative z-10 -mt-[100dvh] pb-24 px-5 space-y-10">
          {/* 3D Coverflow Hero */}
          <div id="sec-top" className="pt-8 text-center space-y-4">
            <p className="text-xs font-medium text-[#8FD0C7] tracking-wide em-splash-down em-sd-1">{c.coverTagline || pack.kicker}</p>
            <h1 className="text-4xl font-normal tracking-wide em-splash-up em-sd-2" style={{ fontFamily: pack.displayFont }}>
              {c.groomName} &amp; {c.brideName}
            </h1>
            {dateLabel && <p className="text-xs text-[#9FC0C6] em-splash-up em-sd-3">{dateLabel}</p>}

            {hasGallerySlides ? (
              <>
                <div className="relative w-full h-[360px] flex items-center justify-center overflow-hidden touch-pan-y em-splash-zoom em-sd-4" style={{ perspective: '1100px' }} onPointerDown={slides.length > 1 ? onSwipeStart : undefined} onPointerUp={slides.length > 1 ? onSwipeEnd : undefined}>
                  {stageItems.map(({ idx, offset }) => (
                    <button
                      key={`cf3d-${idx}-${offset}`}
                      type="button"
                      onClick={() => (offset === 0 ? setLightboxIdx(idx) : setActiveIdx(idx))}
                      className="absolute w-[66%] max-w-[260px] h-[330px] overflow-hidden shadow-2xl transition-all duration-700"
                      style={{
                        borderRadius: '16px',
                        border: `1.5px solid ${offset === 0 ? '#8FD0C7' : 'rgba(255,255,255,0.16)'}`,
                        transform: `translate3d(${offset * 58}%, 0, ${offset === 0 ? 0 : -110}px) rotateY(${offset * -30}deg) scale(${offset === 0 ? 1 : 0.82})`,
                        opacity: offset === 0 ? 1 : 0.52,
                        zIndex: offset === 0 ? 30 : 10,
                      }}
                    >
                      <img src={slides[idx]} alt="" referrerPolicy="no-referrer" className="w-full h-full object-cover object-top" />
                    </button>
                  ))}
                </div>

                {slides.length > 1 && (
                  <div className="flex justify-center gap-2 em-splash-up em-sd-5">
                    <button type="button" onClick={() => setActiveIdx(prevIdx)} className="w-9 h-9 rounded-full bg-white/10 border border-white/20 flex items-center justify-center"><ChevronLeft className="w-4 h-4" /></button>
                    <button type="button" onClick={() => setPaused((p) => !p)} className="w-9 h-9 rounded-full bg-white/10 border border-white/20 flex items-center justify-center">{paused ? <Play className="w-3.5 h-3.5" /> : <Pause className="w-3.5 h-3.5" />}</button>
                    <button type="button" onClick={() => setActiveIdx(nextIdx)} className="w-9 h-9 rounded-full bg-[#8FD0C7] text-[#0D1B20] flex items-center justify-center"><ChevronRight className="w-4 h-4" /></button>
                  </div>
                )}
              </>
            ) : (
              <div className="mx-auto my-4 w-44 h-44 rounded-full border border-[#8FD0C7]/55 bg-[#14272E]/75 backdrop-blur-md flex items-center justify-center shadow-2xl em-splash-zoom em-sd-4">
                <span className="text-3xl italic text-[#8FD0C7]" style={{ fontFamily: pack.displayFont }}>{initials}</span>
              </div>
            )}
          </div>

          {/* Translucent Glass Countdown */}
          {hasSection('countdown') && (
            <RevealSection animClass={pack.sectionAnimClass} className="grid grid-cols-4 gap-2">
              {[
                { label: 'Hari', val: countdown.days },
                { label: 'Jam', val: countdown.hours },
                { label: 'Menit', val: countdown.minutes },
                { label: 'Detik', val: countdown.seconds },
              ].map((t, idx) => (
                <div
                  key={t.label}
                  className={`py-3.5 text-center rounded-2xl bg-white/8 backdrop-blur-md border border-[#8FD0C7]/25 c-anim-child ${
                    idx % 2 === 0 ? 'c-anim-tilt' : 'c-anim-zoom'
                  } c-anim-stagger-${idx + 1}`}
                >
                  <p className="text-2xl font-mono tabular-nums text-[#8FD0C7]">{String(t.val).padStart(2, '0')}</p>
                  <p className="text-[10px] text-white/75">{t.label}</p>
                </div>
              ))}
            </RevealSection>
          )}

          {/* Overlapping 3D Glass Couple Cards */}
          {(hasSection('profiles') || (hasSection('couple_intro') && Boolean(quoteText || headlineText))) && (
            <section id="sec-couple" className="space-y-8 pt-4">
              <ScrollRevealItem
                baseClass="c-anim c-anim-down"
                visibleClass="c-anim-in"
                batchStepMs={160}
                className="text-center space-y-2"
              >
                {hasSection('profiles') && <h2 className="text-3xl" style={{ fontFamily: pack.displayFont }}>The Couple</h2>}
                {hasSection('couple_intro') && quoteText && (
                  <p className="text-xs italic text-[#C5DDE1] max-w-xs mx-auto leading-relaxed">&ldquo;{quoteText}&rdquo;</p>
                )}
                {hasSection('couple_intro') && quoteText && quoteSource && (
                  <p className="text-[10px] font-mono text-[#8FD0C7] uppercase">— {quoteSource}</p>
                )}
                {hasSection('couple_intro') && headlineText && (
                  <p className="text-xs text-[#9FC0C6] max-w-xs mx-auto leading-relaxed">{headlineText}</p>
                )}
              </ScrollRevealItem>
              {hasSection('profiles') && (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-12 sm:gap-3.5 pt-8">
                  {[
                    { role: 'The Groom', photo: groomPhoto, name: c.groomName, full: c.groomFullName || c.groomName, initial: (c.groomName || 'G')[0].toUpperCase(), bio: groomBio, sub: groomParents, ig: groomIg },
                    { role: 'The Bride', photo: bridePhoto, name: c.brideName, full: c.brideFullName || c.brideName, initial: (c.brideName || 'B')[0].toUpperCase(), bio: brideBio, sub: brideParents, ig: brideIg },
                  ].map((p, idx) => (
                    <ScrollRevealItem
                      key={p.role}
                      baseClass={`c-anim ${idx === 0 ? 'c-anim-left' : 'c-anim-right'}`}
                      visibleClass="c-anim-in"
                      batchStepMs={340}
                      className="relative pt-14 pb-5 px-4 text-center rounded-2xl bg-[#14272E]/75 backdrop-blur-md border border-[#8FD0C7]/28 space-y-1.5"
                    >
                      {p.photo ? (
                        <img
                          src={p.photo}
                          alt={p.name}
                          referrerPolicy="no-referrer"
                          className="absolute -top-10 left-1/2 -translate-x-1/2 w-20 h-24 object-cover object-top rounded-xl border-2 border-[#8FD0C7] shadow-xl"
                        />
                      ) : (
                        <div
                          className="absolute -top-9 left-1/2 -translate-x-1/2 w-16 h-16 rounded-xl border-2 border-[#8FD0C7] bg-[#0D1B20] shadow-xl flex items-center justify-center text-2xl text-[#8FD0C7]"
                          style={{ fontFamily: pack.displayFont }}
                        >
                          {p.initial}
                        </div>
                      )}
                      <p className="text-[10px] font-mono uppercase text-[#8FD0C7]">{p.role}</p>
                      <h3 className="text-xl leading-snug" style={{ fontFamily: pack.displayFont }}>{p.full}</h3>
                      {p.bio && <p className="text-[11px] text-white/80 leading-relaxed">{p.bio}</p>}
                      {hasSection('parents') && p.sub && <p className="text-[11px] text-[#9FC0C6]">{p.sub}</p>}
                      {p.ig && (
                        <a href={p.ig.url} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1 pt-1 text-[11px] text-[#8FD0C7] hover:underline">
                          <Instagram className="w-3 h-3" /> {p.ig.handle}
                        </a>
                      )}
                    </ScrollRevealItem>
                  ))}
                </div>
              )}
            </section>
          )}

          {/* Split Glass Bento Events */}
          {coverflowEvents.length > 0 && (
            <section id="sec-events" className="grid grid-cols-1 gap-3">
              {coverflowEvents.map((ev, idx) => (
                <ScrollRevealItem
                  key={ev.title}
                  baseClass={`c-anim ${idx === 0 ? 'c-anim-left' : 'c-anim-right'}`}
                  visibleClass="c-anim-in"
                  batchStepMs={300}
                  className="p-5 rounded-2xl bg-[#14272E]/72 backdrop-blur-md border border-[#8FD0C7]/28 space-y-1.5"
                >
                  <p className="text-[11px] font-medium text-[#8FD0C7]">{ev.title}</p>
                  {ev.date && <p className="text-xl" style={{ fontFamily: pack.displayFont }}>{ev.date}</p>}
                  {(ev.time || ev.venue) && (
                    <p className="text-xs text-[#EBF5F7]/85">{[ev.time, ev.venue].filter(Boolean).join(' · ')}</p>
                  )}
                  {ev.addr && <p className="text-[11px] text-[#9FC0C6]">{ev.addr}</p>}
                </ScrollRevealItem>
              ))}
              {hasSection('location') && mapsUrl && (
                <ScrollRevealItem baseClass="c-anim c-anim-up" visibleClass="c-anim-in" batchStepMs={200}>
                  <a href={mapsUrl} target="_blank" rel="noopener noreferrer" className="w-full py-2.5 rounded-full bg-[#8FD0C7] text-[#0D1B20] text-xs font-semibold text-center inline-flex items-center justify-center gap-1.5">
                    <MapPin className="w-3.5 h-3.5" /> Buka Peta Lokasi
                  </a>
                </ScrollRevealItem>
              )}
            </section>
          )}

          {/* Glass Timeline Love Story */}
          {hasSection('love_story') && storyItems.length > 0 && (
            <section className="space-y-3">
              <ScrollRevealItem baseClass="c-anim c-anim-down" visibleClass="c-anim-in" batchStepMs={160}>
                <h2 className="text-center text-3xl" style={{ fontFamily: pack.displayFont }}>Our Timeline</h2>
              </ScrollRevealItem>
              <div className="space-y-2.5">
                {storyItems.map((s, i) => (
                  <ScrollRevealItem
                    key={s.id || i}
                    baseClass={`c-anim ${i % 2 === 0 ? 'c-anim-tilt' : 'c-anim-right'}`}
                    visibleClass="c-anim-in"
                    batchStepMs={220}
                    className="p-4 rounded-2xl bg-white/8 backdrop-blur-md border border-[#8FD0C7]/24 flex gap-3 items-start"
                  >
                    {s.year && <span className="text-xs font-mono text-[#8FD0C7] shrink-0 pt-0.5">{s.year}</span>}
                    <div>
                      <h3 className="text-base font-medium" style={{ fontFamily: pack.displayFont }}>{s.title}</h3>
                      <p className="text-xs text-[#C5DDE1] leading-relaxed mt-0.5">{s.description}</p>
                    </div>
                  </ScrollRevealItem>
                ))}
              </div>
            </section>
          )}

          {/* Gallery Strip */}
          {hasSection('gallery') && hasGallerySlides && (
            <section id="sec-gallery" className="space-y-3">
              <ScrollRevealItem baseClass="c-anim c-anim-down" visibleClass="c-anim-in" batchStepMs={160}>
                <h2 className="text-center text-3xl" style={{ fontFamily: pack.displayFont }}>Gallery</h2>
              </ScrollRevealItem>
              <div className="flex gap-3 overflow-x-auto no-scrollbar pb-2">
                {slides.map((src, i) => (
                  <ScrollRevealItem
                    key={i}
                    baseClass="c-anim c-anim-clip"
                    visibleClass="c-anim-in"
                    batchStepMs={140}
                    className="shrink-0 w-44 h-56"
                  >
                    <button
                      type="button"
                      onClick={() => setLightboxIdx(i)}
                      className="w-44 h-56 rounded-2xl overflow-hidden border border-[#8FD0C7]/35"
                    >
                      <img src={src} alt="" referrerPolicy="no-referrer" className="w-full h-full object-cover object-top" />
                    </button>
                  </ScrollRevealItem>
                ))}
              </div>
            </section>
          )}

          {showGift && (
            <section className="space-y-2.5">
              {giftNote && (
                <ScrollRevealItem baseClass="c-anim c-anim-down" visibleClass="c-anim-in" batchStepMs={160}>
                  <p className="text-xs text-center text-[#9FC0C6] leading-relaxed">{giftNote}</p>
                </ScrollRevealItem>
              )}
              {giftList.map((acc, i) => (
                <ScrollRevealItem
                  key={i}
                  baseClass={`c-anim ${i % 2 === 0 ? 'c-anim-left' : 'c-anim-right'}`}
                  visibleClass="c-anim-in"
                  batchStepMs={220}
                  className="p-4 rounded-2xl bg-[#14272E]/72 backdrop-blur-md border border-[#8FD0C7]/28 flex items-center justify-between"
                >
                  <div>
                    <p className="text-xs text-[#8FD0C7] font-semibold">{acc.bankName}</p>
                    <p className="font-mono text-sm">{acc.accountNumber}</p>
                    <p className="text-[11px] text-[#9FC0C6]">a.n. {acc.accountHolder}</p>
                  </div>
                  <button type="button" onClick={() => handleCopyAccount(String(i), acc.accountNumber)} className="px-3 py-1.5 rounded-full bg-[#8FD0C7] text-[#0D1B20] text-xs font-semibold">
                    {copiedAccount === String(i) ? 'Disalin' : 'Salin'}
                  </button>
                </ScrollRevealItem>
              ))}
            </section>
          )}

          {(hasSection('rsvp') || hasSection('guestbook')) && (
            <RevealSection id="sec-rsvp" animClass={pack.sectionAnimClass}>
              <RsvpAndWishesBlock {...rsvpProps} glass />
            </RevealSection>
          )}

          {showQrShare && (
            <RevealSection animClass={pack.sectionAnimClass}>
              <QrSharePassBlock {...qrShareProps} glass />
            </RevealSection>
          )}

          {hasSection('closing') && (
            <RevealSection animClass={pack.sectionAnimClass} className="text-center space-y-2 py-4">
              {closingMessage && (
                <p className="text-xs text-[#C5DDE1] max-w-xs mx-auto leading-relaxed c-anim-child c-anim-up c-anim-stagger-1">{closingMessage}</p>
              )}
              {closingSignature && (
                <p className="text-[10px] font-mono text-[#8FD0C7] uppercase tracking-wider c-anim-child c-anim-down c-anim-stagger-2">{closingSignature}</p>
              )}
              <p className="text-3xl c-anim-child c-anim-zoom c-anim-stagger-3" style={{ fontFamily: pack.displayFont }}>{c.groomName} &amp; {c.brideName}</p>
            </RevealSection>
          )}
        </div>
        {chrome}
      </div>
    );
  }

  // =========================================================================
  // 5. ATELIER ARCH ROLL — Locked Daylight Backdrop + Floating Arch Folio
  // =========================================================================
  const hasGallerySlides = !hidePhotos && slides.length > 0;

  return (
    <div className="relative w-full min-h-full" style={{ backgroundColor: '#2B352D', color: pack.text, fontFamily: pack.bodyFont }}>
      {/* LOCKED STICKY FULL-BLEED PHOTO BACKDROP */}
      <div className="sticky top-0 h-[100dvh] w-full overflow-hidden z-0 pointer-events-none">
        {hasGallerySlides &&
          slides.map((src, i) => (
            <img
              key={`arch-bg-${i}`}
              src={src}
              alt=""
              referrerPolicy="no-referrer"
              className={`absolute inset-0 w-full h-full object-cover object-top transition-opacity duration-1000 ${
                i === activeIdx ? 'opacity-100 carousel-backdrop-drift' : 'opacity-0'
              }`}
            />
          ))}
        <div className="absolute inset-0 bg-gradient-to-b from-[#2B352D]/32 via-[#2B352D]/18 to-[#2B352D]/68" />
      </div>

      {/* SCROLLING ARCH FOLIO OVER LOCKED PHOTO */}
      <div className="relative z-10 -mt-[100dvh] pb-24">
        {/* Transparent Window Arch Hero revealing the pinned background */}
        <div id="sec-top" className="min-h-[96dvh] flex flex-col justify-between items-center px-6 py-8 text-white text-center">
          <p className="text-xs italic tracking-wide em-splash-down em-sd-1" style={{ fontFamily: pack.displayFont }}>{c.coverTagline || pack.kicker}</p>
          <div className="w-full max-w-[300px] border border-white/75 rounded-t-full rounded-b-2xl px-6 pt-16 pb-10 bg-white/10 backdrop-blur-[1.5px] space-y-2 em-splash-clip em-sd-2">
            <h1 className="text-4xl font-medium leading-tight em-splash-up em-sd-3" style={{ fontFamily: pack.displayFont }}>
              {c.groomName} &amp; {c.brideName}
            </h1>
            {dateLabel && <p className="text-xs text-white/90 em-splash-up em-sd-4">{dateLabel}</p>}
          </div>
          {hasGallerySlides && slides.length > 1 ? (
            <div className="flex justify-center gap-2 em-splash-up em-sd-5">
              {slides.map((src, i) => (
                <button
                  key={i}
                  type="button"
                  onClick={() => setActiveIdx(i)}
                  className="w-9 h-11 overflow-hidden border transition-all"
                  style={{
                    borderRadius: '999px 999px 4px 4px',
                    borderColor: i === activeIdx ? '#FFFFFF' : 'rgba(255,255,255,0.4)',
                    opacity: i === activeIdx ? 1 : 0.55,
                  }}
                >
                  <img src={src} alt="" referrerPolicy="no-referrer" className="w-full h-full object-cover object-top" />
                </button>
              ))}
            </div>
          ) : (
            <div className="h-4" />
          )}
        </div>

        {/* Floating Alabaster Folio Sheet rising smoothly over locked photo */}
        <div className="mx-3 bg-[#F6F5F1]/96 backdrop-blur-md rounded-t-[180px] rounded-b-3xl px-5 pt-16 pb-12 space-y-12 shadow-2xl border border-white/70">
          {(hasSection('countdown') || (hasSection('couple_intro') && Boolean(quoteText || headlineText))) && (
            <RevealSection animClass={pack.sectionAnimClass} className="text-center space-y-4">
              {hasSection('countdown') && (
                <p className="text-xs italic text-[#8B7349] c-anim-child c-anim-down c-anim-stagger-1" style={{ fontFamily: pack.displayFont }}>Menghitung Hari</p>
              )}
              {hasSection('couple_intro') && quoteText && (
                <p className="text-xs leading-relaxed text-[#626C63] max-w-xs mx-auto c-anim-child c-anim-up c-anim-stagger-2">&ldquo;{quoteText}&rdquo;</p>
              )}
              {hasSection('couple_intro') && quoteText && quoteSource && (
                <p className="text-[10px] font-mono text-[#8B7349] uppercase c-anim-child c-anim-up c-anim-stagger-2">— {quoteSource}</p>
              )}
              {hasSection('couple_intro') && headlineText && (
                <p className="text-xs text-[#626C63] max-w-xs mx-auto leading-relaxed c-anim-child c-anim-up c-anim-stagger-3">{headlineText}</p>
              )}
              {hasSection('countdown') && (
                <div className="grid grid-cols-4 border-y border-[#D7D2C6] py-4 divide-x divide-[#D7D2C6]">
                  {[
                    { label: 'Hari', val: countdown.days },
                    { label: 'Jam', val: countdown.hours },
                    { label: 'Menit', val: countdown.minutes },
                    { label: 'Detik', val: countdown.seconds },
                  ].map((t, idx) => (
                    <div key={t.label} className={`c-anim-child c-anim-up c-anim-stagger-${idx + 2}`}>
                      <p className="text-2xl font-medium tabular-nums" style={{ fontFamily: pack.displayFont }}>{String(t.val).padStart(2, '0')}</p>
                      <p className="text-[10px] text-[#626C63]">{t.label}</p>
                    </div>
                  ))}
                </div>
              )}
            </RevealSection>
          )}

          {/* Symmetrical Side-by-Side Twin Cathedral Arches */}
          {hasSection('profiles') && (
            <section id="sec-couple" className="space-y-5">
              <ScrollRevealItem baseClass="c-anim c-anim-down" visibleClass="c-anim-in" batchStepMs={160}>
                <h2 className="text-center text-3xl font-medium" style={{ fontFamily: pack.displayFont }}>Mempelai Bahagia</h2>
              </ScrollRevealItem>
              <div className="grid grid-cols-2 gap-3.5">
                {[
                  { role: 'Mempelai Pria', photo: groomPhoto, full: c.groomFullName || c.groomName, initial: (c.groomName || 'G')[0].toUpperCase(), bio: groomBio, sub: groomParents, ig: groomIg },
                  { role: 'Mempelai Wanita', photo: bridePhoto, full: c.brideFullName || c.brideName, initial: (c.brideName || 'B')[0].toUpperCase(), bio: brideBio, sub: brideParents, ig: brideIg },
                ].map((p, i) => (
                  <ScrollRevealItem
                    key={i}
                    baseClass={`c-anim ${i === 0 ? 'c-anim-left' : 'c-anim-right'}`}
                    visibleClass="c-anim-in"
                    batchStepMs={340}
                    className="text-center space-y-2"
                  >
                    <div className="p-1.5 border border-[#D7D2C6] rounded-t-full rounded-b-xl bg-white">
                      {p.photo ? (
                        <img src={p.photo} alt={p.full} referrerPolicy="no-referrer" className="w-full aspect-[3/4] object-cover object-top rounded-t-full rounded-b-lg" />
                      ) : (
                        <div
                          className="w-full aspect-[4/5] rounded-t-full rounded-b-lg bg-[#EFECE3] flex items-center justify-center"
                          style={{ fontFamily: pack.displayFont }}
                        >
                          <span className="text-3xl font-medium text-[#8B7349]">{p.initial}</span>
                        </div>
                      )}
                    </div>
                    <p className="text-[10px] italic text-[#8B7349]" style={{ fontFamily: pack.displayFont }}>{p.role}</p>
                    <h3 className="text-lg leading-snug font-medium" style={{ fontFamily: pack.displayFont }}>{p.full}</h3>
                    {p.bio && <p className="text-[11px] text-[#455046] leading-relaxed">{p.bio}</p>}
                    {hasSection('parents') && p.sub && <p className="text-[11px] text-[#626C63]">{p.sub}</p>}
                    {p.ig && (
                      <a href={p.ig.url} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1 text-[11px] text-[#8B7349] hover:underline">
                        <Instagram className="w-3 h-3" /> {p.ig.handle}
                      </a>
                    )}
                  </ScrollRevealItem>
                ))}
              </div>
            </section>
          )}

          {/* Double-Framed Fine-Art Event Plaque */}
          {(hasCeremony || hasReception) && (
            <section id="sec-events">
              <div className="p-1.5 border border-[#D7D2C6] bg-white">
                <div className="border border-[#D7D2C6] px-5 py-7 text-center space-y-5">
                  {hasCeremony && (
                    <ScrollRevealItem baseClass="c-anim c-anim-up" visibleClass="c-anim-in" batchStepMs={300}>
                      <p className="text-xs italic text-[#8B7349]" style={{ fontFamily: pack.displayFont }}>{ceremonyTitle}</p>
                      {c.ceremonyDate?.trim() && (
                        <p className="text-lg font-medium mt-0.5" style={{ fontFamily: pack.displayFont }}>{formatDisplayDate(c.ceremonyDate)}</p>
                      )}
                      {(c.ceremonyTime?.trim() || c.ceremonyVenue?.trim()) && (
                        <p className="text-xs text-[#626C63]">{[c.ceremonyTime?.trim(), c.ceremonyVenue?.trim()].filter(Boolean).join(' · ')}</p>
                      )}
                      {c.ceremonyAddress?.trim() && <p className="text-[11px] text-[#7A837B] mt-1">{c.ceremonyAddress}</p>}
                    </ScrollRevealItem>
                  )}
                  {hasCeremony && hasReception && <div className="h-[1px] w-16 mx-auto bg-[#D7D2C6]" />}
                  {hasReception && (
                    <ScrollRevealItem baseClass="c-anim c-anim-up" visibleClass="c-anim-in" batchStepMs={300}>
                      <p className="text-xs italic text-[#8B7349]" style={{ fontFamily: pack.displayFont }}>{receptionTitle}</p>
                      {(c.receptionDate || c.ceremonyDate)?.trim() && (
                        <p className="text-lg font-medium mt-0.5" style={{ fontFamily: pack.displayFont }}>{formatDisplayDate(c.receptionDate || c.ceremonyDate)}</p>
                      )}
                      {(c.receptionTime?.trim() || c.receptionVenue?.trim()) && (
                        <p className="text-xs text-[#626C63]">{[c.receptionTime?.trim(), c.receptionVenue?.trim()].filter(Boolean).join(' · ')}</p>
                      )}
                      {c.receptionAddress?.trim() && <p className="text-[11px] text-[#7A837B] mt-1">{c.receptionAddress}</p>}
                    </ScrollRevealItem>
                  )}
                  {hasSection('location') && mapsUrl && (
                    <ScrollRevealItem baseClass="c-anim c-anim-zoom" visibleClass="c-anim-in" batchStepMs={200}>
                      <a href={mapsUrl} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-full bg-[#2B352D] text-[#F6F5F1] text-xs font-semibold">
                        <MapPin className="w-3.5 h-3.5" /> Petunjuk Lokasi
                      </a>
                    </ScrollRevealItem>
                  )}
                </div>
              </div>
            </section>
          )}

          {/* Double-Line Minimalist Chronology */}
          {hasSection('love_story') && storyItems.length > 0 && (
            <section className="space-y-4">
              <ScrollRevealItem baseClass="c-anim c-anim-down" visibleClass="c-anim-in" batchStepMs={160}>
                <h2 className="text-center text-3xl font-medium" style={{ fontFamily: pack.displayFont }}>Kisah Kami</h2>
              </ScrollRevealItem>
              <div className="divide-y divide-[#D7D2C6] border-y border-[#D7D2C6]">
                {storyItems.map((s, i) => (
                  <ScrollRevealItem
                    key={s.id || i}
                    baseClass={`c-anim ${i % 2 === 0 ? 'c-anim-left' : 'c-anim-right'}`}
                    visibleClass="c-anim-in"
                    batchStepMs={220}
                    className="py-4 text-center space-y-1"
                  >
                    {s.year && <p className="text-[10px] font-mono text-[#8B7349]">{s.year}</p>}
                    <h3 className="text-lg font-medium" style={{ fontFamily: pack.displayFont }}>{s.title}</h3>
                    <p className="text-xs text-[#626C63] max-w-xs mx-auto leading-relaxed">{s.description}</p>
                  </ScrollRevealItem>
                ))}
              </div>
            </section>
          )}

          {/* Continuous Auto-Scrolling Photo Ribbon Marquee */}
          {hasSection('gallery') && hasGallerySlides && (
            <RevealSection id="sec-gallery" animClass={pack.sectionAnimClass} className="space-y-4 -mx-5 overflow-hidden">
              <h2 className="text-center text-3xl font-medium px-5 c-anim-child c-anim-down c-anim-stagger-1" style={{ fontFamily: pack.displayFont }}>Galeri Atelier</h2>
              <div className="carousel-marquee-track gap-3 px-3 c-anim-child c-anim-zoom c-anim-stagger-2">
                {[...slides, ...slides].map((src, i) => (
                  <button
                    key={i}
                    type="button"
                    onClick={() => setLightboxIdx(i % slides.length)}
                    className="shrink-0 w-36 h-48 overflow-hidden rounded-t-full rounded-b-lg border border-[#D7D2C6] bg-white p-1"
                  >
                    <img src={src} alt="" referrerPolicy="no-referrer" className="w-full h-full object-cover object-top rounded-t-full rounded-b-md" />
                  </button>
                ))}
              </div>
            </RevealSection>
          )}

          {showGift && (
            <section className="space-y-3">
              <ScrollRevealItem baseClass="c-anim c-anim-down" visibleClass="c-anim-in" batchStepMs={160}>
                <p className="text-center text-xs italic text-[#8B7349] inline-flex items-center justify-center gap-1.5 w-full">
                  <Gift className="w-4 h-4" /> Tanda Kasih
                </p>
              </ScrollRevealItem>
              {giftNote && (
                <ScrollRevealItem baseClass="c-anim c-anim-up" visibleClass="c-anim-in" batchStepMs={180}>
                  <p className="text-xs text-center text-[#626C63] leading-relaxed">{giftNote}</p>
                </ScrollRevealItem>
              )}
              {giftList.map((acc, i) => (
                <ScrollRevealItem
                  key={i}
                  baseClass={`c-anim ${i % 2 === 0 ? 'c-anim-card-deal' : 'c-anim-tilt'}`}
                  visibleClass="c-anim-in"
                  batchStepMs={220}
                  className="p-4 border border-[#D7D2C6] bg-white rounded-2xl flex items-center justify-between"
                >
                  <div>
                    <p className="text-xs font-semibold text-[#8B7349]">{acc.bankName}</p>
                    <p className="font-mono text-sm">{acc.accountNumber}</p>
                    <p className="text-[11px] text-[#626C63]">a.n. {acc.accountHolder}</p>
                  </div>
                  <button type="button" onClick={() => handleCopyAccount(String(i), acc.accountNumber)} className="px-3 py-1.5 rounded-full bg-[#2B352D] text-white text-xs font-semibold">
                    {copiedAccount === String(i) ? 'Disalin' : 'Salin'}
                  </button>
                </ScrollRevealItem>
              ))}
            </section>
          )}

          {(hasSection('rsvp') || hasSection('guestbook')) && (
            <RevealSection id="sec-rsvp" animClass={pack.sectionAnimClass}>
              <RsvpAndWishesBlock {...rsvpProps} />
            </RevealSection>
          )}

          {showQrShare && (
            <RevealSection animClass={pack.sectionAnimClass}>
              <QrSharePassBlock {...qrShareProps} />
            </RevealSection>
          )}

          {hasSection('closing') && (
            <RevealSection animClass={pack.sectionAnimClass} className="text-center space-y-2 pt-2">
              {closingMessage && (
                <p className="text-xs text-[#626C63] max-w-xs mx-auto leading-relaxed c-anim-child c-anim-up c-anim-stagger-1">{closingMessage}</p>
              )}
              <Heart className="w-4 h-4 mx-auto text-[#8B7349] c-anim-child c-anim-zoom c-anim-stagger-2" />
              {closingSignature && (
                <p className="text-[10px] italic text-[#8B7349] c-anim-child c-anim-down c-anim-stagger-3" style={{ fontFamily: pack.displayFont }}>{closingSignature}</p>
              )}
              <p className="text-3xl font-medium c-anim-child c-anim-zoom c-anim-stagger-4" style={{ fontFamily: pack.displayFont }}>{c.groomName} &amp; {c.brideName}</p>
            </RevealSection>
          )}
        </div>
      </div>
      {chrome}
    </div>
  );
};
