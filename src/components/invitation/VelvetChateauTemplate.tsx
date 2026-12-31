import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Calendar,
  Check,
  ChevronLeft,
  ChevronRight,
  Copy,
  ExternalLink,
  Gift,
  Heart,
  Home,
  Image as ImageIcon,
  Instagram,
  Link2,
  MapPin,
  MessageCircle,
  Pause,
  Play,
  QrCode,
  Send,
  Share2,
  Volume2,
  X,
} from 'lucide-react';
import { InvitationDoc, SectionType, TemplateConfig, WishDoc } from '../../types';
import { GENERATED_ASSETS } from '../../lib/assets';
import { formatParentLine, resolveCouplePortraits } from '../../lib/couplePortraits';
import { SafeImage } from './TemplateOrnaments';
import { ScrollRevealItem } from './ScrollRevealItem';
import { useInvitationShare } from './useInvitationShare';

interface VelvetChateauProps {
  invitation: InvitationDoc;
  template: TemplateConfig;
  guestName?: string;
  mode?: 'preview' | 'public';
  wishes: WishDoc[];
  isOpened: boolean;
  onOpenInvitation: () => void;
  audioPlaying: boolean;
  onToggleAudio: () => void;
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
}

const PALETTE = {
  wine: '#240B10',
  plumDark: '#1A080B',
  smokedCream: '#F2E7DC',
  smokedCreamDeep: '#E6D6C6',
  inkOnCream: '#2D1418',
  mutedOnCream: '#664348',
  brass: '#C7A15B',
  brassSoft: 'rgba(199, 161, 91, 0.34)',
  muted: '#C9B3A9',
};

const ROMAN = ['I', 'II', 'III', 'IV', 'V', 'VI'];

function parseDateSafe(raw?: string): Date {
  if (!raw) return new Date(Date.now() + 30 * 86400000);
  const d = new Date(raw);
  return Number.isNaN(d.getTime()) ? new Date(Date.now() + 30 * 86400000) : d;
}

function formatLongDateId(raw?: string): string {
  if (!raw) return 'Sabtu, 24 Oktober 2026';
  const d = new Date(raw);
  if (Number.isNaN(d.getTime())) return raw;
  return new Intl.DateTimeFormat('id-ID', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  }).format(d);
}

function toRoman(num: number): string {
  const map: Array<[number, string]> = [
    [1000, 'M'],
    [900, 'CM'],
    [500, 'D'],
    [400, 'CD'],
    [100, 'C'],
    [90, 'XC'],
    [50, 'L'],
    [40, 'XL'],
    [10, 'X'],
    [9, 'IX'],
    [5, 'V'],
    [4, 'IV'],
    [1, 'I'],
  ];
  let n = Math.max(1, num);
  let out = '';
  for (const [val, sym] of map) {
    while (n >= val) {
      out += sym;
      n -= val;
    }
  }
  return out;
}

function parseInstagram(raw?: string): { handle: string; url: string } | null {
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

function buildCalendarUrl(title: string, date: Date, venue: string, details: string): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  const next = new Date(date.getTime() + 86400000);
  const ny = next.getFullYear();
  const nm = String(next.getMonth() + 1).padStart(2, '0');
  const nd = String(next.getDate()).padStart(2, '0');
  const params = new URLSearchParams({
    action: 'TEMPLATE',
    text: title,
    dates: `${y}${m}${d}/${ny}${nm}${nd}`,
    location: venue,
    details,
  });
  return `https://calendar.google.com/calendar/render?${params.toString()}`;
}

function useCountdown(target: Date) {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    const id = window.setInterval(() => setNow(Date.now()), 1000);
    return () => window.clearInterval(id);
  }, []);
  const diff = Math.max(0, target.getTime() - now);
  return {
    days: Math.floor(diff / 86400000),
    hours: Math.floor((diff % 86400000) / 3600000),
    minutes: Math.floor((diff % 3600000) / 60000),
    seconds: Math.floor((diff % 60000) / 1000),
  };
}

/** Ornamental baroque diamond brass divider */
const BrassDiamondDivider: React.FC<{ color?: string }> = ({ color = PALETTE.brass }) => (
  <div className="flex items-center justify-center gap-3 my-2" aria-hidden="true">
    <span className="h-px w-12 opacity-50" style={{ backgroundColor: color }} />
    <svg viewBox="0 0 28 16" className="w-7 h-4" fill="none">
      <path d="M14 1L20 8L14 15L8 8L14 1Z" stroke={color} strokeWidth="1" />
      <path d="M2 8L6 5.5L10 8L6 10.5L2 8Z" fill={color} fillOpacity="0.45" />
      <path d="M18 8L22 5.5L26 8L22 10.5L18 8Z" fill={color} fillOpacity="0.45" />
      <circle cx="14" cy="8" r="1.8" fill={color} />
    </svg>
    <span className="h-px w-12 opacity-50" style={{ backgroundColor: color }} />
  </div>
);

/** Subtle antique wax-seal monogram crest */
const BrassWaxSeal: React.FC<{ g: string; b: string; displayFont: string }> = ({
  g,
  b,
  displayFont,
}) => (
  <div
    className="relative w-14 h-14 rounded-full flex items-center justify-center shadow-[0_8px_24px_rgba(0,0,0,0.45)]"
    style={{
      background: 'radial-gradient(circle at 32% 30%, #DFBD78 0%, #B48942 56%, #7E5A23 100%)',
      border: '1px solid rgba(255,235,190,0.55)',
    }}
  >
    <span
      className="w-11 h-11 rounded-full border flex items-center justify-center text-[13px] font-semibold tracking-wider"
      style={{
        borderColor: 'rgba(36,11,16,0.38)',
        color: '#240B10',
        fontFamily: displayFont,
      }}
    >
      {g}&amp;{b}
    </span>
  </div>
);

// ==================== 1. SPLASH: VELVET CHÂTEAU OVAL CAMEO ====================

export const VelvetChateauSplash: React.FC<
  Pick<
    VelvetChateauProps,
    | 'invitation'
    | 'template'
    | 'guestName'
    | 'mode'
    | 'audioPlaying'
    | 'onToggleAudio'
    | 'onOpenInvitation'
  >
> = ({
  invitation,
  template,
  guestName,
  mode = 'public',
  audioPlaying,
  onToggleAudio,
  onOpenInvitation,
}) => {
  const c = invitation.content;
  const ov = invitation.styleOverrides || {};
  const wine = ov.backgroundColor || PALETTE.wine;
  const brass = ov.primaryColor || PALETTE.brass;
  const displayFont =
    ov.displayFont || template.typography.displayFont || '"Cinzel", Georgia, serif';
  const scriptFont = template.typography.accentFont || '"Italianno", "Allura", cursive';
  const bodyFont = ov.bodyFont || template.typography.bodyFont || '"Lora", Georgia, serif';
  const hidePhotos = Boolean(c.hidePhotos);
  const heroPhoto = hidePhotos
    ? ''
    : c.coverPhoto && c.coverPhoto !== GENERATED_ASSETS.weddingCoupleHero
      ? c.coverPhoto
      : GENERATED_ASSETS.velvetChateauCover;
  const weddingDate = useMemo(
    () => parseDateSafe(c.weddingDateIso || c.ceremonyDate),
    [c.weddingDateIso, c.ceremonyDate]
  );
  const gInit = (c.groomName || 'R').trim().charAt(0).toUpperCase();
  const bInit = (c.brideName || 'S').trim().charAt(0).toUpperCase();

  return (
    <div
      className={`relative w-full ${
        mode === 'preview' ? 'min-h-[680px] h-full' : 'min-h-[100dvh]'
      } overflow-hidden flex flex-col items-center justify-between px-6 py-7 text-center`}
      style={{ backgroundColor: wine, color: PALETTE.smokedCream, fontFamily: bodyFont }}
    >
      {/* Subtle velvet atmospheric backdrop */}
      {heroPhoto && (
        <SafeImage
          src={heroPhoto}
          alt=""
          eager
          className="absolute inset-0 w-full h-full object-cover object-center opacity-22 blur-[1px] scale-105"
        />
      )}
      <div
        aria-hidden="true"
        className="absolute inset-0 pointer-events-none"
        style={{
          background:
            'radial-gradient(ellipse at 50% 42%, rgba(92,24,36,0.52) 0%, rgba(36,11,16,0.88) 58%, rgba(20,5,8,0.97) 100%)',
        }}
      />

      {/* Double inset hairline château border */}
      <div
        aria-hidden="true"
        className="pointer-events-none fixed sm:absolute inset-3 border"
        style={{ borderColor: 'rgba(199,161,91,0.34)' }}
      />
      <div
        aria-hidden="true"
        className="pointer-events-none fixed sm:absolute inset-4 border"
        style={{ borderColor: 'rgba(199,161,91,0.16)' }}
      />

      {/* Top row: roman year + music */}
      <div className="relative z-10 w-full flex items-center justify-between px-2">
        <span
          className="text-[11px] tracking-[0.26em] tabular-nums"
          style={{ fontFamily: displayFont, color: brass }}
        >
          {toRoman(weddingDate.getFullYear())}
        </span>
        {invitation.music?.enabled && (
          <button
            type="button"
            onClick={onToggleAudio}
            aria-label={audioPlaying ? 'Jeda musik' : 'Putar musik'}
            className="w-9 h-9 rounded-full border flex items-center justify-center cursor-pointer"
            style={{
              borderColor: 'rgba(199,161,91,0.45)',
              backgroundColor: 'rgba(26,8,11,0.55)',
              color: brass,
            }}
          >
            {audioPlaying ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
          </button>
        )}
      </div>

      {/* Central Oval Cameo Portrait Frame + Side Roman Numeral Day/Month */}
      <div className="relative z-10 flex flex-col items-center space-y-5 my-auto py-4">
        <p className="text-[11px] tracking-[0.3em] uppercase" style={{ color: brass }}>
          {c.coverTagline || 'Undangan Pernikahan'}
        </p>

        <div className="relative flex items-center justify-center gap-4">
          <span
            className="hidden sm:block text-[11px] tracking-[0.28em]"
            style={{ fontFamily: displayFont, color: `${brass}C4` }}
          >
            {String(weddingDate.getDate()).padStart(2, '0')}
          </span>
          <div
            className="relative w-52 sm:w-56 aspect-[3/4] p-1.5 border shadow-[0_24px_56px_rgba(0,0,0,0.65)]"
            style={{
              borderRadius: '999px',
              borderColor: brass,
              backgroundColor: PALETTE.plumDark,
            }}
          >
            <div
              className="w-full h-full overflow-hidden border p-0.5 flex items-center justify-center"
              style={{ borderRadius: '999px', borderColor: 'rgba(199,161,91,0.45)' }}
            >
              {heroPhoto ? (
                <SafeImage
                  src={heroPhoto}
                  alt={`${c.groomName} & ${c.brideName}`}
                  eager
                  className="w-full h-full object-cover object-top"
                  style={{ borderRadius: '999px' }}
                />
              ) : (
                <div
                  className="w-full h-full flex flex-col items-center justify-center gap-2 px-4"
                  style={{
                    borderRadius: '999px',
                    background: 'radial-gradient(circle at 50% 42%, rgba(92,24,36,0.6) 0%, rgba(26,8,11,0.96) 100%)',
                  }}
                >
                  <p className="text-[10px] tracking-[0.26em] uppercase" style={{ color: `${brass}B8` }}>
                    {toRoman(weddingDate.getFullYear())}
                  </p>
                  <span
                    className="text-4xl font-normal tracking-wider"
                    style={{ fontFamily: displayFont, color: brass }}
                  >
                    {gInit} &amp; {bInit}
                  </span>
                  <BrassDiamondDivider color={brass} />
                </div>
              )}
            </div>
            <div className="absolute -bottom-6 left-1/2 -translate-x-1/2">
              <BrassWaxSeal g={gInit} b={bInit} displayFont={displayFont} />
            </div>
          </div>
          <span
            className="hidden sm:block text-[11px] tracking-[0.28em]"
            style={{ fontFamily: displayFont, color: `${brass}C4` }}
          >
            {String(weddingDate.getMonth() + 1).padStart(2, '0')}
          </span>
        </div>

        <div className="pt-5 space-y-1.5">
          <h1
            className="text-5xl sm:text-6xl font-normal leading-[0.95] open-stagger-1"
            style={{ fontFamily: scriptFont, color: PALETTE.smokedCream }}
          >
            {c.groomName} <span style={{ color: brass }}>&amp;</span> {c.brideName}
          </h1>
          <BrassDiamondDivider color={brass} />
          <p className="text-xs italic open-stagger-2" style={{ color: PALETTE.muted }}>
            Kepada Yth. <strong className="not-italic font-semibold text-[#F2E7DC]">{guestName || 'Tamu Undangan'}</strong>
          </p>
        </div>

        <button
          type="button"
          onClick={onOpenInvitation}
          className="min-h-[44px] px-9 py-2.5 border text-xs tracking-[0.22em] uppercase transition-colors hover:bg-[#C7A15B] hover:text-[#240B10] cursor-pointer open-stagger-3"
          style={{
            borderColor: brass,
            color: brass,
            backgroundColor: 'rgba(26,8,11,0.55)',
            fontFamily: displayFont,
          }}
        >
          Buka Undangan
        </button>
      </div>

      <p
        className="relative z-10 text-[11px] tracking-[0.22em] uppercase"
        style={{ fontFamily: displayFont, color: `${PALETTE.muted}CC` }}
      >
        {formatLongDateId(c.ceremonyDate)}
      </p>
    </div>
  );
};

// ==================== 2. OPENED EXPERIENCE: VELVET CHÂTEAU ====================

export const VelvetChateauExperience: React.FC<VelvetChateauProps> = ({
  invitation,
  template,
  guestName,
  mode = 'preview',
  wishes,
  audioPlaying,
  onToggleAudio,
  onSubmitRsvp,
  onSubmitWish,
}) => {
  const c = invitation.content;
  const ov = invitation.styleOverrides || {};
  const wine = ov.backgroundColor || PALETTE.wine;
  const plumDark = ov.surfaceColor || PALETTE.plumDark;
  const brass = ov.primaryColor || PALETTE.brass;
  const cream = ov.textColor || PALETTE.smokedCream;
  const displayFont =
    ov.displayFont || template.typography.displayFont || '"Cinzel", Georgia, serif';
  const scriptFont = template.typography.accentFont || '"Italianno", "Allura", cursive';
  const bodyFont = ov.bodyFont || template.typography.bodyFont || '"Lora", Georgia, serif';

  const enabledSections = useMemo(
    () => [...(invitation.sections || [])].filter((s) => s.enabled).sort((a, b) => a.order - b.order),
    [invitation.sections]
  );
  const hasSection = (id: SectionType) =>
    enabledSections.length === 0 || enabledSections.some((s) => s.id === id);

  const weddingDate = useMemo(
    () => parseDateSafe(c.weddingDateIso || c.ceremonyDate),
    [c.weddingDateIso, c.ceremonyDate]
  );
  const cd = useCountdown(weddingDate);
  const hidePhotos = Boolean(c.hidePhotos);
  const portraits = useMemo(
    () => resolveCouplePortraits(c, { heroVariant: 'velvet-burgundy', isDark: true }),
    [c]
  );
  const heroPhoto = hidePhotos
    ? ''
    : c.coverPhoto && c.coverPhoto !== GENERATED_ASSETS.weddingCoupleHero
      ? c.coverPhoto
      : GENERATED_ASSETS.velvetChateauCover;
  const gInit = (c.groomName || 'R').trim().charAt(0).toUpperCase();
  const bInit = (c.brideName || 'S').trim().charAt(0).toUpperCase();

  const gallery = useMemo(() => {
    if (hidePhotos) return [];
    return (c.galleryPhotos || []).filter((u) => Boolean(u && u.trim()));
  }, [hidePhotos, c.galleryPhotos]);

  const stories = useMemo(() => c.loveStory || [], [c.loveStory]);
  const hasReception =
    hasSection('reception') &&
    Boolean(c.receptionVenue?.trim() || c.receptionTime?.trim() || c.receptionDate?.trim());

  const { waShareUrl, qrDataUrl, copiedLink, copyInviteLink } = useInvitationShare(
    invitation.slug,
    `${c.groomName} & ${c.brideName}`,
    guestName
  );
  const [lightboxIdx, setLightboxIdx] = useState<number | null>(null);
  const [copiedKey, setCopiedKey] = useState<string | null>(null);
  const [rsvpName, setRsvpName] = useState(guestName || '');
  const [rsvpPhone, setRsvpPhone] = useState('');
  const [rsvpStatus, setRsvpStatus] = useState<'attending' | 'not_attending'>('attending');
  const [rsvpCount, setRsvpCount] = useState(2);
  const [rsvpMessage, setRsvpMessage] = useState('');
  const [rsvpBusy, setRsvpBusy] = useState(false);
  const [rsvpDone, setRsvpDone] = useState<string | null>(null);

  const [wishName, setWishName] = useState(guestName || '');
  const [wishRelation, setWishRelation] = useState('');
  const [wishText, setWishText] = useState('');
  const [wishBusy, setWishBusy] = useState(false);
  const [localWishes, setLocalWishes] = useState<WishDoc[]>(wishes);
  useEffect(() => setLocalWishes(wishes), [wishes]);

  const rootRef = useRef<HTMLDivElement | null>(null);
  const [activeSec, setActiveSec] = useState('home');
  const scrollTo = (id: string) => {
    setActiveSec(id);
    const el = rootRef.current?.querySelector(`[data-vc-sec="${id}"]`) as HTMLElement | null;
    if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  const copy = (k: string, v: string) => {
    navigator.clipboard?.writeText(v).catch(() => {});
    setCopiedKey(k);
    window.setTimeout(() => setCopiedKey(null), 1600);
  };

  const handleRsvp = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!rsvpName.trim()) return;
    setRsvpBusy(true);
    setRsvpDone(null);
    try {
      await onSubmitRsvp?.({
        guestName: rsvpName.trim(),
        phone: rsvpPhone.trim(),
        status: rsvpStatus,
        attendeesCount: rsvpStatus === 'not_attending' ? 0 : rsvpCount,
        session: 'Akad & Resepsi Gala',
        message: rsvpMessage.trim(),
      });
      setRsvpDone('Kehadiran Anda telah tercatat di daftar tamu.');
      setRsvpMessage('');
    } catch (err) {
      setRsvpDone(err instanceof Error ? err.message : 'Gagal mengirim RSVP.');
    } finally {
      setRsvpBusy(false);
    }
  };

  const handleWish = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!wishName.trim() || !wishText.trim()) return;
    setWishBusy(true);
    try {
      if (onSubmitWish) {
        await onSubmitWish({
          authorName: wishName.trim(),
          relation: wishRelation.trim() || 'Tamu Kehormatan',
          message: wishText.trim(),
          attendanceBadge: rsvpStatus,
        });
      } else {
        setLocalWishes((prev) => [
          {
            id: `vc-${Date.now()}`,
            invitationId: invitation.id,
            ownerId: invitation.ownerId,
            isPublic: true,
            authorName: wishName.trim(),
            relation: wishRelation.trim() || 'Tamu Kehormatan',
            message: wishText.trim(),
            attendanceBadge: rsvpStatus,
          },
          ...prev,
        ]);
      }
      setWishText('');
    } finally {
      setWishBusy(false);
    }
  };

  const groomIg = parseInstagram(c.groomInstagram);
  const brideIg = parseInstagram(c.brideInstagram);
  const rawMapsQuery =
    c.mapsQuery?.trim() ||
    c.receptionVenue?.trim() ||
    c.ceremonyVenue?.trim() ||
    c.ceremonyAddress?.trim() ||
    '';
  const mapsUrl = c.mapsUrl?.trim()
    ? c.mapsUrl.trim()
    : rawMapsQuery
      ? `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(rawMapsQuery)}`
      : '';

  return (
    <div
      ref={rootRef}
      className="relative w-full min-h-screen overflow-x-clip pb-24"
      style={{ backgroundColor: wine, color: cream, fontFamily: bodyFont }}
    >
      {/* 1. CHÂTEAU HERO */}
      <section data-vc-sec="home" className="relative px-6 pt-12 pb-14 text-center overflow-hidden">
        {heroPhoto && (
          <SafeImage
            src={heroPhoto}
            alt={`${c.groomName} & ${c.brideName}`}
            eager
            className="absolute inset-0 w-full h-full object-cover object-center opacity-28"
          />
        )}
        <div
          aria-hidden="true"
          className="absolute inset-0 pointer-events-none"
          style={{
            background:
              'linear-gradient(180deg, rgba(26,8,11,0.72) 0%, rgba(36,11,16,0.88) 70%, #240B10 100%)',
          }}
        />
        <div className="relative z-10 max-w-md mx-auto space-y-5">
          <div className="flex justify-center">
            <BrassWaxSeal g={gInit} b={bInit} displayFont={displayFont} />
          </div>
          <p className="text-[10px] tracking-[0.34em] uppercase" style={{ color: brass }}>
            {c.coverTagline || 'The Royal Union Of'}
          </p>
          <h1
            className="text-5xl sm:text-6xl font-normal leading-[0.95]"
            style={{ fontFamily: scriptFont, color: cream }}
          >
            {c.groomName} <span style={{ color: brass }}>&amp;</span> {c.brideName}
          </h1>
          <BrassDiamondDivider color={brass} />
          {hasSection('couple_intro') && Boolean(c.openingQuote?.trim() || c.invitationHeadline?.trim()) && (
            <div className="space-y-2">
              {c.openingQuote?.trim() && (
                <p className="text-xs italic leading-relaxed" style={{ color: PALETTE.muted }}>
                  “{c.openingQuote.trim()}”
                </p>
              )}
              {c.openingQuoteSource?.trim() && (
                <p className="text-[10px] tracking-[0.22em] uppercase" style={{ color: brass }}>
                  — {c.openingQuoteSource.trim()}
                </p>
              )}
              {c.invitationHeadline?.trim() && (
                <p className="text-xs leading-relaxed pt-1" style={{ color: `${cream}CC` }}>
                  {c.invitationHeadline.trim()}
                </p>
              )}
            </div>
          )}

          {/* Compact Antique Brass Countdown Box */}
          {(hasSection('countdown') || hasSection('wedding_date')) && (
            <div
              className="grid grid-cols-4 border py-3 mt-4 tabular-nums"
              style={{
                borderColor: PALETTE.brassSoft,
                backgroundColor: 'rgba(26,8,11,0.65)',
              }}
            >
              {[
                { v: cd.days, l: 'Hari' },
                { v: cd.hours, l: 'Jam' },
                { v: cd.minutes, l: 'Menit' },
                { v: cd.seconds, l: 'Detik' },
              ].map((it) => (
                <div key={it.l} className="px-1 border-r last:border-r-0" style={{ borderColor: PALETTE.brassSoft }}>
                  <p className="text-xl font-medium" style={{ fontFamily: displayFont, color: brass }}>
                    {String(it.v).padStart(2, '0')}
                  </p>
                  <p className="text-[9px] tracking-[0.18em] uppercase" style={{ color: PALETTE.muted }}>
                    {it.l}
                  </p>
                </div>
              ))}
            </div>
          )}
        </div>
      </section>

      {/* 2. CAMEO COUPLE PROFILES */}
      {hasSection('profiles') && (
        <section data-vc-sec="couple" className="px-6 py-12 space-y-8">
          <ScrollRevealItem className="text-center space-y-1">
            <p className="text-[10px] tracking-[0.3em] uppercase" style={{ color: brass }}>
              Mempelai Berbahagia
            </p>
            <h2 className="text-2xl tracking-[0.08em]" style={{ fontFamily: displayFont, color: cream }}>
              Groom &amp; Bride
            </h2>
            <BrassDiamondDivider color={brass} />
          </ScrollRevealItem>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-8 max-w-lg mx-auto">
            {[
              {
                key: 'groom',
                label: 'Mempelai Pria',
                photo: portraits.groomPhoto,
                initial: gInit,
                name: c.groomFullName || c.groomName,
                parents: hasSection('parents')
                  ? formatParentLine('Putra', c.groomFather, c.groomMother)
                  : '',
                bio: c.groomBio,
                ig: groomIg,
                reveal: 'reveal-item reveal-child-left',
              },
              {
                key: 'bride',
                label: 'Mempelai Wanita',
                photo: portraits.bridePhoto,
                initial: bInit,
                name: c.brideFullName || c.brideName,
                parents: hasSection('parents')
                  ? formatParentLine('Putri', c.brideFather, c.brideMother)
                  : '',
                bio: c.brideBio,
                ig: brideIg,
                reveal: 'reveal-item reveal-child-right',
              },
            ].map((p) => (
              <ScrollRevealItem key={p.key} baseClass={p.reveal} batchStepMs={280} className="text-center space-y-3">
                {p.photo?.trim() ? (
                  <div
                    className="mx-auto w-44 aspect-[3/4] p-1.5 border"
                    style={{
                      borderRadius: '999px',
                      borderColor: brass,
                      backgroundColor: plumDark,
                    }}
                  >
                    <SafeImage
                      src={p.photo}
                      alt={p.name}
                      className="w-full h-full object-cover object-top"
                      style={{ borderRadius: '999px' }}
                    />
                  </div>
                ) : (
                  <div
                    className="mx-auto w-24 h-24 rounded-full border flex items-center justify-center"
                    style={{ borderColor: brass, backgroundColor: plumDark }}
                  >
                    <span className="text-3xl font-normal" style={{ fontFamily: displayFont, color: brass }}>
                      {p.initial}
                    </span>
                  </div>
                )}
                <p className="text-[10px] tracking-[0.24em] uppercase" style={{ color: brass }}>
                  {p.label}
                </p>
                <h3 className="text-lg leading-snug" style={{ fontFamily: displayFont, color: cream }}>
                  {p.name}
                </h3>
                {p.parents && (
                  <p className="text-xs italic leading-relaxed" style={{ color: PALETTE.muted }}>
                    {p.parents}
                  </p>
                )}
                {p.bio && (
                  <p className="text-xs leading-relaxed" style={{ color: `${cream}B8` }}>
                    {p.bio}
                  </p>
                )}
                {p.ig && (
                  <a
                    href={p.ig.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 text-xs hover:underline"
                    style={{ color: brass }}
                  >
                    <Instagram className="w-3.5 h-3.5" />
                    <span>{p.ig.handle}</span>
                  </a>
                )}
              </ScrollRevealItem>
            ))}
          </div>
        </section>
      )}

      {/* 3. SMOKED CREAM ROMAN-NUMERAL LOVE STORY BAND */}
      {hasSection('love_story') && stories.length > 0 && (
        <section
          data-vc-sec="story"
          className="px-6 py-14 my-4"
          style={{
            background: `linear-gradient(180deg, ${PALETTE.smokedCream} 0%, ${PALETTE.smokedCreamDeep} 100%)`,
            color: PALETTE.inkOnCream,
          }}
        >
          <ScrollRevealItem className="text-center mb-8 space-y-1">
            <p className="text-[10px] tracking-[0.3em] uppercase" style={{ color: PALETTE.mutedOnCream }}>
              Babak Cerita
            </p>
            <h2 className="text-2xl tracking-[0.06em]" style={{ fontFamily: displayFont }}>
              Kisah Kami
            </h2>
            <BrassDiamondDivider color="#8C6A2E" />
          </ScrollRevealItem>

          <div className="max-w-md mx-auto space-y-5">
            {stories.map((st, idx) => (
              <ScrollRevealItem
                key={st.id || idx}
                batchStepMs={200}
                className="flex gap-4 items-start border-b pb-5 last:border-b-0"
                style={{ borderColor: 'rgba(140,106,46,0.28)' }}
              >
                <div className="shrink-0 w-12 text-center">
                  <p className="text-2xl font-medium leading-none" style={{ fontFamily: displayFont, color: '#7B2D38' }}>
                    {ROMAN[idx] || idx + 1}
                  </p>
                  <p className="text-[10px] tabular-nums mt-1" style={{ color: PALETTE.mutedOnCream }}>
                    {st.year}
                  </p>
                </div>
                <div className="text-left space-y-1">
                  <h3 className="text-sm font-semibold">{st.title}</h3>
                  <p className="text-xs italic leading-relaxed" style={{ color: PALETTE.mutedOnCream }}>
                    {st.description}
                  </p>
                </div>
              </ScrollRevealItem>
            ))}
          </div>
        </section>
      )}

      {/* 4. FORMAL GALA INVITATION CARDS */}
      {(hasSection('ceremony') || hasReception) && (
        <section data-vc-sec="events" className="px-6 py-12 space-y-6">
          <ScrollRevealItem className="text-center space-y-1">
            <p className="text-[10px] tracking-[0.3em] uppercase" style={{ color: brass }}>
              Jadwal Jamuan
            </p>
            <h2 className="text-2xl tracking-[0.08em]" style={{ fontFamily: displayFont, color: cream }}>
              Rangkaian Acara
            </h2>
            <BrassDiamondDivider color={brass} />
          </ScrollRevealItem>

          <div className={`grid grid-cols-1 ${hasReception ? 'sm:grid-cols-2' : ''} gap-4 max-w-lg mx-auto`}>
            {hasSection('ceremony') && (
              <ScrollRevealItem
                baseClass="reveal-item reveal-child-left"
                batchStepMs={240}
                className="border p-6 text-center space-y-2.5"
                style={{ borderColor: brass, backgroundColor: plumDark }}
              >
                <p className="text-[10px] tracking-[0.28em] uppercase" style={{ color: brass }}>
                  {c.ceremonyTitle || 'Akad Nikah'}
                </p>
                <h3 className="text-base" style={{ fontFamily: displayFont, color: cream }}>
                  {formatLongDateId(c.ceremonyDate)}
                </h3>
                {c.ceremonyTime && (
                  <p className="text-xs tabular-nums" style={{ color: brass }}>
                    {c.ceremonyTime}
                  </p>
                )}
                {(c.ceremonyVenue || c.ceremonyAddress) && (
                  <p className="text-xs leading-relaxed pt-1" style={{ color: PALETTE.muted }}>
                    {c.ceremonyVenue && <strong className="block text-[#F2E7DC] font-medium">{c.ceremonyVenue}</strong>}
                    {c.ceremonyAddress || ''}
                  </p>
                )}
              </ScrollRevealItem>
            )}
            {hasReception && (
              <ScrollRevealItem
                baseClass="reveal-item reveal-child-right"
                batchStepMs={240}
                className="border p-6 text-center space-y-2.5"
                style={{ borderColor: brass, backgroundColor: plumDark }}
              >
                <p className="text-[10px] tracking-[0.28em] uppercase" style={{ color: brass }}>
                  {c.receptionTitle || 'Resepsi Gala'}
                </p>
                <h3 className="text-base" style={{ fontFamily: displayFont, color: cream }}>
                  {formatLongDateId(c.receptionDate || c.ceremonyDate)}
                </h3>
                {c.receptionTime && (
                  <p className="text-xs tabular-nums" style={{ color: brass }}>
                    {c.receptionTime}
                  </p>
                )}
                {(c.receptionVenue || c.ceremonyVenue || c.receptionAddress || c.ceremonyAddress) && (
                  <p className="text-xs leading-relaxed pt-1" style={{ color: PALETTE.muted }}>
                    <strong className="block text-[#F2E7DC] font-medium">
                      {c.receptionVenue || c.ceremonyVenue}
                    </strong>
                    {c.receptionAddress || c.ceremonyAddress || ''}
                  </p>
                )}
              </ScrollRevealItem>
            )}
          </div>

          <ScrollRevealItem className="flex flex-wrap justify-center gap-3">
            <a
              href={buildCalendarUrl(
                `Pernikahan ${c.groomName} & ${c.brideName}`,
                weddingDate,
                c.receptionVenue || c.ceremonyVenue || 'Venue',
                `Undangan pernikahan ${c.groomName} & ${c.brideName}`
              )}
              target="_blank"
              rel="noopener noreferrer"
              className="min-h-[42px] px-5 py-2 border text-xs inline-flex items-center gap-2 hover:bg-[#C7A15B] hover:text-[#240B10] transition-colors"
              style={{ borderColor: brass, color: brass }}
            >
              <Calendar className="w-3.5 h-3.5" />
              <span>Simpan Tanggal</span>
            </a>
            {mapsUrl && (
              <a
                href={mapsUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="min-h-[42px] px-5 py-2 text-xs font-medium inline-flex items-center gap-2 transition-opacity hover:opacity-90"
                style={{ backgroundColor: brass, color: wine }}
              >
                <MapPin className="w-3.5 h-3.5" />
                <span>Peta Lokasi</span>
                <ExternalLink className="w-3 h-3" />
              </a>
            )}
          </ScrollRevealItem>
        </section>
      )}

      {/* 5. HORIZONTAL FILMSTRIP GALLERY */}
      {hasSection('gallery') && gallery.length > 0 && (
        <section data-vc-sec="gallery" className="py-12 space-y-5">
          <ScrollRevealItem className="px-6 text-center space-y-1">
            <p className="text-[10px] tracking-[0.3em] uppercase" style={{ color: brass }}>
              Arsip Potret
            </p>
            <h2 className="text-2xl tracking-[0.08em]" style={{ fontFamily: displayFont, color: cream }}>
              Galeri Momen
            </h2>
          </ScrollRevealItem>
          <div className="flex gap-3 overflow-x-auto px-6 pb-3 snap-x snap-mandatory">
            {gallery.map((img, idx) => (
              <button
                key={`${img}-${idx}`}
                type="button"
                onClick={() => setLightboxIdx(idx)}
                className="shrink-0 w-56 aspect-[3/4] snap-center p-1.5 border cursor-pointer group"
                style={{ borderColor: PALETTE.brassSoft, backgroundColor: plumDark }}
              >
                <div className="w-full h-full overflow-hidden">
                  <SafeImage
                    src={img}
                    alt={`Galeri ${idx + 1}`}
                    className="w-full h-full object-cover object-top transition-transform duration-700 group-hover:scale-105"
                  />
                </div>
              </button>
            ))}
          </div>
          <p className="text-[11px] italic text-center px-6" style={{ color: PALETTE.muted }}>
            Geser ke samping untuk melihat potret lainnya
          </p>
        </section>
      )}

      {/* 6. RSVP & WISHES */}
      {(hasSection('rsvp') || hasSection('guestbook')) && (
        <section data-vc-sec="rsvp" className="px-6 py-12 space-y-8">
          {hasSection('rsvp') && (
            <ScrollRevealItem
              className="max-w-md mx-auto border p-6 space-y-4"
              style={{ borderColor: PALETTE.brassSoft, backgroundColor: plumDark }}
            >
              <div className="text-center">
                <p className="text-[10px] tracking-[0.3em] uppercase" style={{ color: brass }}>
                  Konfirmasi
                </p>
                <h2 className="text-2xl" style={{ fontFamily: displayFont, color: cream }}>
                  RSVP Jamuan
                </h2>
              </div>
              <form onSubmit={handleRsvp} className="space-y-3 text-left">
                <input
                  type="text"
                  required
                  value={rsvpName}
                  onChange={(e) => setRsvpName(e.target.value)}
                  placeholder="Nama lengkap"
                  className="w-full px-3.5 py-2.5 text-sm border bg-transparent focus:outline-none focus:border-[#C7A15B]"
                  style={{ borderColor: PALETTE.brassSoft, color: cream }}
                />
                <div className="grid grid-cols-2 gap-2.5">
                  <input
                    type="tel"
                    value={rsvpPhone}
                    onChange={(e) => setRsvpPhone(e.target.value)}
                    placeholder="No. WhatsApp"
                    className="w-full px-3 py-2.5 text-xs border bg-transparent focus:outline-none focus:border-[#C7A15B]"
                    style={{ borderColor: PALETTE.brassSoft, color: cream }}
                  />
                  <select
                    value={rsvpCount}
                    onChange={(e) => setRsvpCount(Number(e.target.value))}
                    disabled={rsvpStatus === 'not_attending'}
                    className="w-full px-3 py-2.5 text-xs border focus:outline-none"
                    style={{ borderColor: PALETTE.brassSoft, backgroundColor: wine, color: cream }}
                  >
                    {[1, 2, 3, 4, 5].map((n) => (
                      <option key={n} value={n}>
                        {n} Orang
                      </option>
                    ))}
                  </select>
                </div>
                <div className="grid grid-cols-2 gap-2.5">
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
                      className="py-2.5 text-xs border cursor-pointer"
                      style={{
                        borderColor: rsvpStatus === opt.id ? brass : PALETTE.brassSoft,
                        backgroundColor: rsvpStatus === opt.id ? brass : 'transparent',
                        color: rsvpStatus === opt.id ? wine : cream,
                      }}
                    >
                      {opt.label}
                    </button>
                  ))}
                </div>
                <textarea
                  rows={2}
                  value={rsvpMessage}
                  onChange={(e) => setRsvpMessage(e.target.value)}
                  placeholder="Ucapan atau catatan..."
                  className="w-full px-3.5 py-2.5 text-xs border bg-transparent focus:outline-none focus:border-[#C7A15B]"
                  style={{ borderColor: PALETTE.brassSoft, color: cream }}
                />
                <button
                  type="submit"
                  disabled={rsvpBusy}
                  className="w-full min-h-[44px] text-xs font-semibold tracking-[0.2em] uppercase cursor-pointer"
                  style={{ backgroundColor: brass, color: wine }}
                >
                  {rsvpBusy ? 'Menyimpan...' : 'Kirim RSVP'}
                </button>
                {rsvpDone && (
                  <p className="text-xs text-center" style={{ color: brass }}>
                    {rsvpDone}
                  </p>
                )}
              </form>
            </ScrollRevealItem>
          )}

          {hasSection('guestbook') && (
            <div className="max-w-md mx-auto space-y-4">
              <h3 className="text-xl text-center" style={{ fontFamily: displayFont, color: cream }}>
                Doa &amp; Ucapan
              </h3>
              <form onSubmit={handleWish} className="space-y-2.5">
                <div className="grid grid-cols-2 gap-2.5">
                  <input
                    required
                    value={wishName}
                    onChange={(e) => setWishName(e.target.value)}
                    placeholder="Nama"
                    className="px-3 py-2 text-xs border bg-transparent"
                    style={{ borderColor: PALETTE.brassSoft, color: cream }}
                  />
                  <input
                    value={wishRelation}
                    onChange={(e) => setWishRelation(e.target.value)}
                    placeholder="Hubungan"
                    className="px-3 py-2 text-xs border bg-transparent"
                    style={{ borderColor: PALETTE.brassSoft, color: cream }}
                  />
                </div>
                <textarea
                  rows={2}
                  required
                  value={wishText}
                  onChange={(e) => setWishText(e.target.value)}
                  placeholder="Tuliskan doa restu..."
                  className="w-full px-3 py-2 text-xs border bg-transparent"
                  style={{ borderColor: PALETTE.brassSoft, color: cream }}
                />
                <button
                  type="submit"
                  disabled={wishBusy}
                  className="min-h-[40px] px-5 border text-xs inline-flex items-center gap-2 cursor-pointer"
                  style={{ borderColor: brass, color: brass }}
                >
                  <Send className="w-3.5 h-3.5" />
                  <span>{wishBusy ? 'Mengirim...' : 'Kirim Doa'}</span>
                </button>
              </form>
              <div className="space-y-3 max-h-[300px] overflow-y-auto pr-1">
                {localWishes.map((w, idx) => (
                  <div
                    key={w.id || idx}
                    className="border-b pb-3 text-left"
                    style={{ borderColor: PALETTE.brassSoft }}
                  >
                    <p className="text-xs font-semibold" style={{ color: cream }}>
                      {w.authorName}{' '}
                      <span className="font-normal" style={{ color: brass }}>
                        · {w.relation || 'Tamu'}
                      </span>
                    </p>
                    <p className="text-xs italic mt-0.5" style={{ color: PALETTE.muted }}>
                      {w.message}
                    </p>
                  </div>
                ))}
              </div>
            </div>
          )}
        </section>
      )}

      {/* 7. DIGITAL GIFT */}
      {hasSection('gift') && Boolean(c.giftAccounts?.length || c.giftNote) && (
        <section className="px-6 py-10 space-y-4">
          <div className="text-center space-y-2 max-w-sm mx-auto">
            <Gift className="w-5 h-5 mx-auto" style={{ color: brass }} />
            <h2 className="text-2xl" style={{ fontFamily: displayFont, color: cream }}>
              Tanda Kasih
            </h2>
            {c.giftNote && (
              <p className="text-xs italic leading-relaxed" style={{ color: PALETTE.muted }}>
                {c.giftNote}
              </p>
            )}
          </div>
          {c.giftAccounts && c.giftAccounts.length > 0 && (
            <div className="max-w-sm mx-auto space-y-3">
              {c.giftAccounts.map((acc, idx) => {
                const key = acc.id || `vc-g-${idx}`;
                return (
                  <div
                    key={key}
                    className="border p-4 flex items-center justify-between gap-3"
                    style={{ borderColor: brass, backgroundColor: plumDark }}
                  >
                    <div className="text-left min-w-0">
                      <p className="text-[10px] tracking-[0.22em] uppercase" style={{ color: brass }}>
                        {acc.bankName}
                      </p>
                      <p className="text-base tabular-nums font-medium">{acc.accountNumber}</p>
                      <p className="text-[11px] truncate" style={{ color: PALETTE.muted }}>
                        a.n. {acc.accountHolder}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => copy(key, acc.accountNumber)}
                      className="shrink-0 min-h-[38px] px-3 border text-xs inline-flex items-center gap-1 cursor-pointer"
                      style={{ borderColor: brass, color: brass }}
                    >
                      {copiedKey === key ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                      <span>{copiedKey === key ? 'Disalin' : 'Salin'}</span>
                    </button>
                  </div>
                );
              })}
            </div>
          )}
        </section>
      )}

      {/* 7B. QR CHECK-IN & BAGIKAN UNDANGAN */}
      {(hasSection('qrcode') || hasSection('whatsapp_share')) && (
        <section className="px-6 py-8">
          <div
            className="max-w-md mx-auto border p-6 text-center space-y-4"
            style={{ borderColor: PALETTE.brassSoft, backgroundColor: plumDark }}
          >
            <p className="text-[10px] tracking-[0.28em] uppercase" style={{ color: brass }}>
              Akses Tamu &amp; Bagikan
            </p>
            <h2 className="text-xl" style={{ fontFamily: displayFont, color: cream }}>
              Tiket Check-In Digital
            </h2>
            {hasSection('qrcode') && qrDataUrl && (
              <div className="flex flex-col items-center space-y-2">
                <div className="p-2 bg-white border" style={{ borderColor: brass }}>
                  <img src={qrDataUrl} alt="QR Check-In Undangan" className="w-32 h-32 object-contain" />
                </div>
                <p className="text-[11px] inline-flex items-center gap-1.5" style={{ color: brass }}>
                  <QrCode className="w-3.5 h-3.5" />
                  <span>{guestName || 'Tamu Undangan'}</span>
                </p>
              </div>
            )}
            {hasSection('whatsapp_share') && (
              <div className="flex flex-wrap items-center justify-center gap-2.5">
                <a
                  href={waShareUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="min-h-[40px] px-4 py-2 text-xs font-semibold tracking-[0.14em] uppercase inline-flex items-center gap-2"
                  style={{ backgroundColor: brass, color: wine }}
                >
                  <Share2 className="w-3.5 h-3.5" />
                  <span>Bagikan WhatsApp</span>
                </a>
                <button
                  type="button"
                  onClick={copyInviteLink}
                  className="min-h-[40px] px-4 py-2 border text-xs inline-flex items-center gap-2 cursor-pointer"
                  style={{ borderColor: PALETTE.brassSoft, color: cream }}
                >
                  {copiedLink ? <Check className="w-3.5 h-3.5" /> : <Link2 className="w-3.5 h-3.5" />}
                  <span>{copiedLink ? 'Tautan Disalin' : 'Salin Tautan'}</span>
                </button>
              </div>
            )}
          </div>
        </section>
      )}

      {/* 8. CLOSING */}
      {hasSection('closing') && (
        <section className="px-6 pt-10 pb-8 text-center space-y-3">
          <BrassDiamondDivider color={brass} />
          {c.closingMessage?.trim() && (
            <p className="text-xs italic max-w-sm mx-auto leading-relaxed" style={{ color: PALETTE.muted }}>
              {c.closingMessage}
            </p>
          )}
          <p className="text-5xl leading-none" style={{ fontFamily: scriptFont, color: brass }}>
            {c.closingSignature || `${c.groomName} & ${c.brideName}`}
          </p>
        </section>
      )}

      {lightboxIdx !== null && (
        <div
          className="fixed inset-0 z-50 bg-black/92 flex items-center justify-center p-4"
          onClick={() => setLightboxIdx(null)}
        >
          <button
            type="button"
            onClick={() => setLightboxIdx(null)}
            className="absolute top-4 right-4 w-10 h-10 rounded-full border border-white/25 text-white flex items-center justify-center cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              setLightboxIdx((lightboxIdx - 1 + gallery.length) % gallery.length);
            }}
            className="absolute left-3 w-10 h-10 rounded-full border border-white/25 text-white flex items-center justify-center cursor-pointer"
          >
            <ChevronLeft className="w-5 h-5" />
          </button>
          <img
            src={gallery[lightboxIdx]}
            alt={`Foto ${lightboxIdx + 1}`}
            onClick={(e) => e.stopPropagation()}
            className="max-h-[82vh] max-w-full object-contain"
          />
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              setLightboxIdx((lightboxIdx + 1) % gallery.length);
            }}
            className="absolute right-3 w-10 h-10 rounded-full border border-white/25 text-white flex items-center justify-center cursor-pointer"
          >
            <ChevronRight className="w-5 h-5" />
          </button>
        </div>
      )}

      {/* FLOATING DOCK */}
      <div
        className={`${
          mode === 'public'
            ? 'fixed bottom-4 inset-x-0 z-40 flex justify-center pointer-events-none lg:left-auto lg:right-0 lg:w-[42%] xl:w-[40%]'
            : 'sticky bottom-3 inset-x-0 z-30 flex justify-center pointer-events-none'
        } px-4`}
      >
        <nav
          aria-label="Navigasi Velvet Château"
          className="pointer-events-auto inline-flex items-center gap-1 px-2 py-1.5 rounded-full border backdrop-blur-md shadow-xl"
          style={{ backgroundColor: 'rgba(26,8,11,0.92)', borderColor: PALETTE.brassSoft }}
        >
          {[
            { id: 'home', icon: Home, label: 'Beranda', show: true },
            { id: 'couple', icon: Heart, label: 'Mempelai', show: hasSection('profiles') },
            { id: 'story', icon: Calendar, label: 'Kisah', show: hasSection('love_story') && stories.length > 0 },
            { id: 'gallery', icon: ImageIcon, label: 'Galeri', show: hasSection('gallery') && gallery.length > 0 },
            { id: 'rsvp', icon: MessageCircle, label: 'RSVP', show: hasSection('rsvp') || hasSection('guestbook') },
          ]
            .filter((item) => item.show)
            .map((item) => {
            const Icon = item.icon;
            const active = activeSec === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => scrollTo(item.id)}
                title={item.label}
                aria-label={item.label}
                className="w-9 h-9 rounded-full flex items-center justify-center cursor-pointer"
                style={{
                  backgroundColor: active ? brass : 'transparent',
                  color: active ? wine : cream,
                }}
              >
                <Icon className="w-4 h-4" />
              </button>
            );
          })}
          {invitation.music?.enabled && (
            <button
              type="button"
              onClick={onToggleAudio}
              aria-label={audioPlaying ? 'Jeda musik' : 'Putar musik'}
              className="w-9 h-9 rounded-full flex items-center justify-center border-l ml-0.5 pl-1 cursor-pointer"
              style={{ borderColor: PALETTE.brassSoft, color: brass }}
            >
              {audioPlaying ? <Volume2 className="w-4 h-4" /> : <Play className="w-4 h-4" />}
            </button>
          )}
        </nav>
      </div>
    </div>
  );
};
