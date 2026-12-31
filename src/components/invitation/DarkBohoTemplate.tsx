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

interface DarkBohoProps {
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

const DEFAULT_PALETTE = {
  obsidian: '#111210',
  surface: '#191B18',
  sand: '#D8C7B1',
  sandDeep: '#C9B59C',
  ivory: '#ECE4D6',
  muted: '#ABA497',
  inkOnSand: '#23201B',
  mutedOnSand: '#52493D',
  border: 'rgba(216, 199, 177, 0.24)',
};

function parseDateSafe(raw?: string): Date {
  if (!raw) return new Date(Date.now() + 30 * 86400000);
  const d = new Date(raw);
  if (!Number.isNaN(d.getTime())) return d;
  return new Date(Date.now() + 30 * 86400000);
}

function formatDotDate(d: Date): string {
  return `${String(d.getDate()).padStart(2, '0')} . ${String(d.getMonth() + 1).padStart(
    2,
    '0'
  )} . ${d.getFullYear()}`;
}

function formatLongDateId(raw?: string): string {
  if (!raw) return 'Sabtu, 18 Oktober 2026';
  const d = new Date(raw);
  if (Number.isNaN(d.getTime())) return raw;
  return new Intl.DateTimeFormat('id-ID', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  }).format(d);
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

function buildGoogleCalendarUrl(title: string, date: Date, venue: string, details: string): string {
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

function useCountdownParts(targetDate: Date) {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    const id = window.setInterval(() => setNow(Date.now()), 1000);
    return () => window.clearInterval(id);
  }, []);
  const diff = Math.max(0, targetDate.getTime() - now);
  return {
    days: Math.floor(diff / 86400000),
    hours: Math.floor((diff % 86400000) / 3600000),
    minutes: Math.floor((diff % 3600000) / 60000),
    seconds: Math.floor((diff % 60000) / 1000),
  };
}

/** Delicate 4-point celestial sparkle accent matching Dark Boho editorial motif */
const BohoStar4: React.FC<{ color: string; className?: string }> = ({
  color,
  className = 'w-6 h-6',
}) => (
  <svg viewBox="0 0 32 32" fill="none" aria-hidden="true" className={className}>
    <path
      d="M16 2 C16.5 11 21 15.5 30 16 C21 16.5 16.5 21 16 30 C15.5 21 11 16.5 2 16 C11 15.5 15.5 11 16 2 Z"
      fill={color}
      fillOpacity="0.9"
    />
  </svg>
);

/** Fine 12-ray starburst line ornament echoing THE BRIDE / THE GROOM spread */
const BohoStarburst: React.FC<{ color: string; className?: string }> = ({
  color,
  className = 'w-14 h-14',
}) => (
  <svg viewBox="0 0 64 64" fill="none" aria-hidden="true" className={className}>
    {Array.from({ length: 12 }).map((_, i) => {
      const angle = (i * 30 * Math.PI) / 180;
      const len = i % 2 === 0 ? 29 : 19;
      return (
        <line
          key={i}
          x1="32"
          y1="32"
          x2={32 + Math.cos(angle) * len}
          y2={32 + Math.sin(angle) * len}
          stroke={color}
          strokeWidth="0.9"
          strokeOpacity="0.82"
          strokeLinecap="round"
        />
      );
    })}
    <circle cx="32" cy="32" r="2.2" fill={color} />
  </svg>
);

// ==================== 1. SPLASH COVER: MOODY FULL-BLEED OBSIDIAN COVER ====================

export const DarkBohoSplash: React.FC<
  Pick<
    DarkBohoProps,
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
  const bg = ov.backgroundColor || DEFAULT_PALETTE.obsidian;
  const sand = ov.primaryColor || DEFAULT_PALETTE.sand;
  const displayFont =
    ov.displayFont ||
    template.typography.displayFont ||
    '"Cormorant Garamond", "Playfair Display", Georgia, serif';
  const scriptFont =
    template.typography.accentFont || '"Mrs Saint Delafield", "Allura", cursive';
  const bodyFont = ov.bodyFont || template.typography.bodyFont || '"Plus Jakarta Sans", sans-serif';

  const hidePhotos = Boolean(c.hidePhotos);
  const heroPhoto = hidePhotos
    ? ''
    : c.coverPhoto && c.coverPhoto !== GENERATED_ASSETS.weddingCoupleHero
      ? c.coverPhoto
      : GENERATED_ASSETS.carouselCinemaNoir;
  const weddingDate = useMemo(
    () => parseDateSafe(c.weddingDateIso || c.ceremonyDate),
    [c.weddingDateIso, c.ceremonyDate]
  );
  const countdown = useCountdownParts(weddingDate);
  const groomInitial = (c.groomName || 'R').trim().charAt(0).toUpperCase();
  const brideInitial = (c.brideName || 'S').trim().charAt(0).toUpperCase();
  const showMusic = Boolean(invitation.music?.enabled);

  return (
    <div
      className={`relative w-full ${
        mode === 'preview' ? 'min-h-[680px] h-full' : 'min-h-[100dvh]'
      } overflow-hidden flex flex-col justify-between px-6 py-7 text-[#F5EFE5]`}
      style={{
        backgroundColor: bg,
        backgroundImage: hidePhotos
          ? `radial-gradient(circle at 50% 42%, rgba(216,199,177,0.14) 0%, rgba(17,18,16,0) 62%)`
          : undefined,
        fontFamily: bodyFont,
      }}
    >
      {/* Full-bleed moody background photo or celestial boho crest */}
      {heroPhoto ? (
        <>
          <SafeImage
            src={heroPhoto}
            alt={`${c.groomName} & ${c.brideName}`}
            eager
            className="absolute inset-0 w-full h-full object-cover object-top"
          />
          <div
            aria-hidden="true"
            className="absolute inset-0 pointer-events-none"
            style={{
              background:
                'linear-gradient(180deg, rgba(13,14,12,0.58) 0%, rgba(13,14,12,0.18) 38%, rgba(13,14,12,0.72) 72%, rgba(13,14,12,0.95) 100%)',
            }}
          />
        </>
      ) : (
        <div
          aria-hidden="true"
          className="relative z-10 my-auto flex flex-col items-center justify-center py-6 pointer-events-none"
        >
          <div
            className="w-40 h-52 border flex flex-col items-center justify-center gap-3"
            style={{
              borderRadius: '999px 999px 6px 6px',
              borderColor: 'rgba(216,199,177,0.38)',
              backgroundColor: 'rgba(25,27,24,0.68)',
            }}
          >
            <BohoStarburst color={sand} className="w-10 h-10 opacity-85" />
            <span className="text-3xl tracking-[0.14em]" style={{ fontFamily: displayFont, color: sand }}>
              {groomInitial} &amp; {brideInitial}
            </span>
          </div>
        </div>
      )}

      {/* Top row: Signature diagonal split monogram P / D + optional music toggle */}
      <div className="relative z-10 flex items-start justify-between gap-4">
        <div
          className="relative w-12 h-12 select-none"
          style={{ fontFamily: displayFont, color: sand }}
          aria-label={`Monogram ${groomInitial} dan ${brideInitial}`}
        >
          <span className="absolute top-0 left-0 text-xl leading-none font-medium">
            {groomInitial}
          </span>
          <span
            aria-hidden="true"
            className="absolute left-1/2 top-1/2 w-8 h-px -translate-x-1/2 -translate-y-1/2 -rotate-45 opacity-70"
            style={{ backgroundColor: sand }}
          />
          <span className="absolute bottom-0 right-0 text-xl leading-none font-medium">
            {brideInitial}
          </span>
        </div>

        {showMusic && (
          <button
            type="button"
            onClick={onToggleAudio}
            aria-label={audioPlaying ? 'Jeda musik' : 'Putar musik'}
            className="w-9 h-9 rounded-full border backdrop-blur-md flex items-center justify-center transition-colors cursor-pointer"
            style={{
              borderColor: 'rgba(216,199,177,0.38)',
              backgroundColor: 'rgba(17,18,16,0.45)',
              color: sand,
            }}
          >
            {audioPlaying ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
          </button>
        )}
      </div>

      {/* Bottom focal stack: script couple name, guest greeting, countdown strip & dot-date */}
      <div className="relative z-10 space-y-5 text-center">
        <div className="space-y-1">
          <p
            className="text-[11px] tracking-[0.26em] uppercase"
            style={{ color: `${sand}D9` }}
          >
            {c.coverTagline || 'The Wedding of'}
          </p>
          <h1
            className="text-5xl sm:text-6xl font-normal leading-[1.08] tracking-normal text-[#F7F1E6] open-stagger-1"
            style={{ fontFamily: scriptFont }}
          >
            {c.groomName} <span style={{ color: sand }}>&amp;</span> {c.brideName}
          </h1>
          <p className="text-xs pt-1 text-[#ECE4D6]/85 open-stagger-2">
            Kepada Yth. <strong className="font-semibold text-white">{guestName || 'Tamu Undangan'}</strong>
          </p>
        </div>

        <div className="open-stagger-3">
          <button
            type="button"
            onClick={onOpenInvitation}
            className="min-h-[44px] px-8 py-2.5 rounded-full border backdrop-blur-md text-xs font-medium tracking-[0.14em] uppercase transition-all duration-200 hover:bg-[#D8C7B1] hover:text-[#111210] cursor-pointer"
            style={{
              borderColor: sand,
              color: '#F5EFE5',
              backgroundColor: 'rgba(17,18,16,0.48)',
            }}
          >
            Buka Undangan
          </button>
        </div>

        {/* Minimal reference countdown bar separated by vertical hairline + dot date */}
        <div
          className="flex items-center justify-between gap-3 pt-3 border-t text-left open-stagger-4"
          style={{ borderColor: 'rgba(216,199,177,0.28)' }}
        >
          <div className="flex items-center gap-3.5 tabular-nums">
            {[
              { value: String(countdown.days).padStart(2, '0'), label: 'hari' },
              { value: String(countdown.hours).padStart(2, '0'), label: 'jam' },
              { value: String(countdown.minutes).padStart(2, '0'), label: 'menit' },
              { value: String(countdown.seconds).padStart(2, '0'), label: 'detik' },
            ].map((item) => (
              <div key={item.label} className="leading-none">
                <p
                  className="text-base sm:text-lg font-medium text-[#F5EFE5]"
                  style={{ fontFamily: displayFont }}
                >
                  {item.value}
                </p>
                <p className="text-[10px] mt-0.5" style={{ color: `${sand}C2` }}>
                  {item.label}
                </p>
              </div>
            ))}
          </div>
          <span
            aria-hidden="true"
            className="h-7 w-px shrink-0"
            style={{ backgroundColor: 'rgba(216,199,177,0.35)' }}
          />
          <p
            className="text-xs sm:text-sm tracking-[0.1em] tabular-nums whitespace-nowrap"
            style={{ fontFamily: displayFont, color: sand }}
          >
            {formatDotDate(weddingDate)}
          </p>
        </div>
      </div>
    </div>
  );
};

// ==================== 2. OPENED EXPERIENCE: OBSIDIAN & WARM SAND BOHO ====================

export const DarkBohoExperience: React.FC<DarkBohoProps> = ({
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
  const obsidian = ov.backgroundColor || DEFAULT_PALETTE.obsidian;
  const surface = ov.surfaceColor || DEFAULT_PALETTE.surface;
  const sand = ov.primaryColor || DEFAULT_PALETTE.sand;
  const ivory = ov.textColor || DEFAULT_PALETTE.ivory;
  const muted = DEFAULT_PALETTE.muted;
  const border = DEFAULT_PALETTE.border;
  const displayFont =
    ov.displayFont ||
    template.typography.displayFont ||
    '"Cormorant Garamond", "Playfair Display", Georgia, serif';
  const scriptFont =
    template.typography.accentFont || '"Mrs Saint Delafield", "Allura", cursive';
  const bodyFont = ov.bodyFont || template.typography.bodyFont || '"Plus Jakarta Sans", sans-serif';

  const enabledSections = useMemo(
    () =>
      [...(invitation.sections || [])]
        .filter((s) => s.enabled)
        .sort((a, b) => a.order - b.order),
    [invitation.sections]
  );
  const hasSection = (id: SectionType) =>
    enabledSections.length === 0 || enabledSections.some((s) => s.id === id);
  const showMusic = Boolean(invitation.music?.enabled && hasSection('music'));

  const weddingDate = useMemo(
    () => parseDateSafe(c.weddingDateIso || c.ceremonyDate),
    [c.weddingDateIso, c.ceremonyDate]
  );
  const countdown = useCountdownParts(weddingDate);

  const hidePhotos = Boolean(c.hidePhotos);
  const portraits = useMemo(
    () => resolveCouplePortraits(c, { heroVariant: 'dark-boho', isDark: true }),
    [c]
  );
  const heroPhoto = hidePhotos
    ? ''
    : c.coverPhoto && c.coverPhoto !== GENERATED_ASSETS.weddingCoupleHero
      ? c.coverPhoto
      : GENERATED_ASSETS.carouselCinemaNoir;
  const archSilhouette = hidePhotos ? '' : GENERATED_ASSETS.luminaClosingFullbleed;
  const venuePhoto = hidePhotos ? '' : GENERATED_ASSETS.luminaVenueFullbleed;

  const galleryItems = useMemo(() => {
    if (hidePhotos) return [];
    return (c.galleryPhotos || []).filter((u) => Boolean(u && u.trim())).slice(0, 8);
  }, [c.galleryPhotos, hidePhotos]);

  const loveStoryItems = useMemo(() => c.loveStory || [], [c.loveStory]);

  const groomParentLine = formatParentLine('Putra', c.groomFather, c.groomMother);
  const brideParentLine = formatParentLine('Putri', c.brideFather, c.brideMother);
  const hasReception =
    hasSection('reception') &&
    Boolean(c.receptionVenue?.trim() || c.receptionTime?.trim() || c.receptionDate?.trim());
  const mapSearchQuery =
    c.mapsQuery?.trim() || c.receptionVenue?.trim() || c.ceremonyVenue?.trim() || c.ceremonyAddress?.trim() || '';

  const groomIg = parseInstagram(c.groomInstagram);
  const brideIg = parseInstagram(c.brideInstagram);
  const groomInitial = (c.groomName || 'R').trim().charAt(0).toUpperCase();
  const brideInitial = (c.brideName || 'S').trim().charAt(0).toUpperCase();

  // QR check-in & WhatsApp share
  const { waShareUrl, qrDataUrl, copiedLink, copyInviteLink } = useInvitationShare(
    invitation.slug,
    `${c.groomName} & ${c.brideName}`,
    guestName
  );

  // Lightbox
  const [lightboxIdx, setLightboxIdx] = useState<number | null>(null);
  // Gift accordion + copy
  const [giftExpanded, setGiftExpanded] = useState(true);
  const [copiedKey, setCopiedKey] = useState<string | null>(null);
  const copyText = (key: string, val: string) => {
    navigator.clipboard?.writeText(val).catch(() => {});
    setCopiedKey(key);
    window.setTimeout(() => setCopiedKey(null), 1800);
  };

  // RSVP & Wishes state
  const [rsvpName, setRsvpName] = useState(guestName || '');
  const [rsvpPhone, setRsvpPhone] = useState('');
  const [rsvpStatus, setRsvpStatus] = useState<'attending' | 'not_attending'>('attending');
  const [rsvpCount, setRsvpCount] = useState(2);
  const [rsvpMessage, setRsvpMessage] = useState('');
  const [rsvpBusy, setRsvpBusy] = useState(false);
  const [rsvpFeedback, setRsvpFeedback] = useState<string | null>(null);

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
    const el = rootRef.current?.querySelector(`[data-db-sec="${id}"]`) as HTMLElement | null;
    if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  const handleRsvp = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!rsvpName.trim()) return;
    setRsvpBusy(true);
    setRsvpFeedback(null);
    try {
      await onSubmitRsvp?.({
        guestName: rsvpName.trim(),
        phone: rsvpPhone.trim(),
        status: rsvpStatus,
        attendeesCount: rsvpStatus === 'not_attending' ? 0 : rsvpCount,
        session: 'Akad & Resepsi',
        message: rsvpMessage.trim(),
      });
      setRsvpFeedback('Terima kasih, konfirmasi kehadiran Anda telah tersimpan.');
      setRsvpMessage('');
    } catch (err) {
      setRsvpFeedback(err instanceof Error ? err.message : 'Gagal mengirim RSVP.');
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
          relation: wishRelation.trim() || 'Tamu Undangan',
          message: wishText.trim(),
          attendanceBadge: rsvpStatus,
        });
      } else {
        setLocalWishes((prev) => [
          {
            id: `db-${Date.now()}`,
            invitationId: invitation.id,
            ownerId: invitation.ownerId,
            isPublic: true,
            authorName: wishName.trim(),
            relation: wishRelation.trim() || 'Tamu Undangan',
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

  const mapsLink = c.mapsUrl?.trim()
    ? c.mapsUrl.trim()
    : mapSearchQuery
      ? `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(mapSearchQuery)}`
      : '';

  return (
    <div
      ref={rootRef}
      className="relative w-full min-h-screen overflow-x-clip pb-24"
      style={{ backgroundColor: obsidian, color: ivory, fontFamily: bodyFont }}
    >
      {/* 1. OPENING FULL-BLEED MOODY HERO OR MONOGRAM CREST */}
      <section
        data-db-sec="home"
        className={`relative ${heroPhoto ? 'min-h-[580px]' : 'min-h-[460px]'} flex flex-col justify-between px-6 py-8 overflow-hidden`}
        style={
          !heroPhoto
            ? {
                backgroundImage:
                  'radial-gradient(circle at 50% 45%, rgba(216,199,177,0.12) 0%, rgba(17,18,16,0) 64%)',
              }
            : undefined
        }
      >
        {heroPhoto ? (
          <>
            <SafeImage
              src={heroPhoto}
              alt={`${c.groomName} & ${c.brideName}`}
              eager
              className="absolute inset-0 w-full h-full object-cover object-top"
            />
            <div
              aria-hidden="true"
              className="absolute inset-0 pointer-events-none"
              style={{
                background:
                  'linear-gradient(180deg, rgba(17,18,16,0.52) 0%, rgba(17,18,16,0.20) 40%, rgba(17,18,16,0.88) 88%, #111210 100%)',
              }}
            />
          </>
        ) : (
          <div className="relative z-10 flex justify-center pt-6 pb-2">
            <div
              className="w-28 h-36 border flex flex-col items-center justify-center gap-2"
              style={{
                borderRadius: '999px 999px 6px 6px',
                borderColor: 'rgba(216,199,177,0.38)',
                backgroundColor: surface,
              }}
            >
              <BohoStarburst color={sand} className="w-8 h-8 opacity-80" />
              <span className="text-2xl tracking-widest" style={{ fontFamily: displayFont, color: sand }}>
                {groomInitial}&amp;{brideInitial}
              </span>
            </div>
          </div>
        )}

        <div className="relative z-10 flex items-center justify-between">
          <div
            className="relative w-11 h-11 select-none"
            style={{ fontFamily: displayFont, color: sand }}
          >
            <span className="absolute top-0 left-0 text-lg leading-none">{groomInitial}</span>
            <span
              aria-hidden="true"
              className="absolute left-1/2 top-1/2 w-7 h-px -translate-x-1/2 -translate-y-1/2 -rotate-45 opacity-70"
              style={{ backgroundColor: sand }}
            />
            <span className="absolute bottom-0 right-0 text-lg leading-none">{brideInitial}</span>
          </div>
          <p className="text-[11px] tracking-[0.2em] uppercase" style={{ color: sand }}>
            {formatDotDate(weddingDate)}
          </p>
        </div>

        <div className="relative z-10 text-center space-y-2 pt-20">
          <p className="text-[11px] tracking-[0.28em] uppercase" style={{ color: `${sand}D9` }}>
            {c.coverTagline || 'The Wedding of'}
          </p>
          <h1
            className="text-5xl sm:text-6xl font-normal leading-[1.06] text-[#F7F1E6]"
            style={{ fontFamily: scriptFont }}
          >
            {c.groomName} <span style={{ color: sand }}>&amp;</span> {c.brideName}
          </h1>
          {c.ceremonyVenue?.trim() && (
            <p className="text-xs text-[#ECE4D6]/80 pt-1">
              {c.ceremonyVenue}
            </p>
          )}

          {/* Compact bottom countdown strip */}
          <div
            className="mt-5 pt-4 border-t grid grid-cols-4 gap-2 max-w-xs mx-auto tabular-nums"
            style={{ borderColor: 'rgba(216,199,177,0.28)' }}
          >
            {[
              { v: countdown.days, l: 'Hari' },
              { v: countdown.hours, l: 'Jam' },
              { v: countdown.minutes, l: 'Menit' },
              { v: countdown.seconds, l: 'Detik' },
            ].map((it) => (
              <div key={it.l} className="text-center">
                <p className="text-xl font-medium text-[#F5EFE5]" style={{ fontFamily: displayFont }}>
                  {String(it.v).padStart(2, '0')}
                </p>
                <p className="text-[10px] tracking-wider uppercase" style={{ color: muted }}>
                  {it.l}
                </p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* 2. OPENING QUOTE */}
      {hasSection('couple_intro') && Boolean(c.openingQuote?.trim() || c.invitationHeadline?.trim()) && (
        <section className="px-6 py-12 text-center relative">
          <ScrollRevealItem className="max-w-md mx-auto space-y-4">
            <div className="flex justify-center">
              <BohoStar4 color={sand} className="w-5 h-5 opacity-80" />
            </div>
            {c.openingQuote?.trim() && (
              <>
                <p
                  className="text-base sm:text-lg italic leading-relaxed"
                  style={{ fontFamily: displayFont, color: ivory }}
                >
                  “{c.openingQuote}”
                </p>
                {c.openingQuoteSource && (
                  <p className="text-[11px] tracking-[0.2em] uppercase" style={{ color: sand }}>
                    {c.openingQuoteSource}
                  </p>
                )}
              </>
            )}
            {c.invitationHeadline && (
              <p className="text-xs leading-relaxed pt-2 max-w-sm mx-auto" style={{ color: muted }}>
                {c.invitationHeadline}
              </p>
            )}
          </ScrollRevealItem>
        </section>
      )}

      {/* 3. SIGNATURE VERTICAL-TYPOGRAPHY COUPLE PROFILES (THE GROOM / THE BRIDE) */}
      {hasSection('profiles') && (
        <section data-db-sec="couple" className="px-6 py-12 space-y-14 relative overflow-hidden">
          <div className="flex items-center justify-between gap-4 border-b pb-3" style={{ borderColor: border }}>
            <ScrollRevealItem className="text-left">
              <p className="text-[10px] tracking-[0.26em] uppercase" style={{ color: sand }}>
                Mempelai
              </p>
              <h2
                className="text-3xl italic font-normal mt-0.5"
                style={{ fontFamily: displayFont, color: ivory }}
              >
                Dua Jiwa Terpilih
              </h2>
            </ScrollRevealItem>
            <BohoStarburst color={sand} className="w-12 h-12 shrink-0 opacity-75" />
          </div>

          {/* THE GROOM — vertical rotated uppercase serif hugging the left edge */}
          <ScrollRevealItem baseClass="reveal-item reveal-child-left" batchStepMs={280} className="relative">
            <div className="flex items-stretch gap-3">
              <div className="flex items-end pb-1 shrink-0 select-none">
                <span
                  className="text-2xl sm:text-[26px] tracking-[0.22em] uppercase font-normal leading-none"
                  style={{
                    fontFamily: displayFont,
                    color: sand,
                    writingMode: 'vertical-rl',
                    transform: 'rotate(180deg)',
                  }}
                >
                  The Groom
                </span>
              </div>
              <div className="flex-1 min-w-0 space-y-4">
                {portraits.groomPhoto?.trim() ? (
                  <div
                    className="relative aspect-[3/4] overflow-hidden border"
                    style={{ borderColor: border, backgroundColor: surface }}
                  >
                    <SafeImage
                      src={portraits.groomPhoto}
                      alt={c.groomFullName || c.groomName}
                      className="w-full h-full object-cover object-top"
                    />
                  </div>
                ) : (
                  <div
                    className="w-24 h-24 rounded-full border flex items-center justify-center text-3xl"
                    style={{ borderColor: sand, backgroundColor: surface, fontFamily: displayFont, color: sand }}
                  >
                    {groomInitial}
                  </div>
                )}
                <div className="space-y-1.5 text-left pr-2">
                  <h3
                    className="text-2xl sm:text-[28px] font-normal leading-tight"
                    style={{ fontFamily: displayFont, color: ivory }}
                  >
                    {c.groomFullName || c.groomName}
                  </h3>
                  {hasSection('parents') && groomParentLine && (
                    <p className="text-xs leading-relaxed" style={{ color: muted }}>
                      {groomParentLine}
                    </p>
                  )}
                  {c.groomBio && (
                    <p className="text-xs leading-relaxed pt-1" style={{ color: `${ivory}B8` }}>
                      {c.groomBio}
                    </p>
                  )}
                  {groomIg && (
                    <a
                      href={groomIg.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1.5 text-xs pt-1 hover:underline"
                      style={{ color: sand }}
                    >
                      <Instagram className="w-3.5 h-3.5" />
                      <span>{groomIg.handle}</span>
                    </a>
                  )}
                </div>
              </div>
            </div>
          </ScrollRevealItem>

          {/* Subtle divider */}
          <div className="flex items-center gap-3 justify-center opacity-75">
            <span className="h-px flex-1 max-w-[90px]" style={{ backgroundColor: border }} />
            <BohoStar4 color={sand} className="w-4 h-4" />
            <span className="h-px flex-1 max-w-[90px]" style={{ backgroundColor: border }} />
          </div>

          {/* THE BRIDE */}
          <ScrollRevealItem baseClass="reveal-item reveal-child-right" batchStepMs={280} className="relative">
            <div className="flex items-stretch gap-3">
              <div className="flex items-end pb-1 shrink-0 select-none">
                <span
                  className="text-2xl sm:text-[26px] tracking-[0.22em] uppercase font-normal leading-none"
                  style={{
                    fontFamily: displayFont,
                    color: sand,
                    writingMode: 'vertical-rl',
                    transform: 'rotate(180deg)',
                  }}
                >
                  The Bride
                </span>
              </div>
              <div className="flex-1 min-w-0 space-y-4">
                {portraits.bridePhoto?.trim() ? (
                  <div
                    className="relative aspect-[3/4] overflow-hidden border"
                    style={{ borderColor: border, backgroundColor: surface }}
                  >
                    <SafeImage
                      src={portraits.bridePhoto}
                      alt={c.brideFullName || c.brideName}
                      className="w-full h-full object-cover object-top"
                    />
                  </div>
                ) : (
                  <div
                    className="w-24 h-24 rounded-full border flex items-center justify-center text-3xl"
                    style={{ borderColor: sand, backgroundColor: surface, fontFamily: displayFont, color: sand }}
                  >
                    {brideInitial}
                  </div>
                )}
                <div className="space-y-1.5 text-left pr-2">
                  <h3
                    className="text-2xl sm:text-[28px] font-normal leading-tight"
                    style={{ fontFamily: displayFont, color: ivory }}
                  >
                    {c.brideFullName || c.brideName}
                  </h3>
                  {hasSection('parents') && brideParentLine && (
                    <p className="text-xs leading-relaxed" style={{ color: muted }}>
                      {brideParentLine}
                    </p>
                  )}
                  {c.brideBio && (
                    <p className="text-xs leading-relaxed pt-1" style={{ color: `${ivory}B8` }}>
                      {c.brideBio}
                    </p>
                  )}
                  {brideIg && (
                    <a
                      href={brideIg.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1.5 text-xs pt-1 hover:underline"
                      style={{ color: sand }}
                    >
                      <Instagram className="w-3.5 h-3.5" />
                      <span>{brideIg.handle}</span>
                    </a>
                  )}
                </div>
              </div>
            </div>
          </ScrollRevealItem>
        </section>
      )}

      {/* 4. ARCHED SILHOUETTE LOVE STORY */}
      {hasSection('love_story') && loveStoryItems.length > 0 && (
        <section data-db-sec="story" className="px-6 py-14 relative overflow-hidden">
          <div className="absolute top-14 left-5 pointer-events-none opacity-80">
            <BohoStar4 color={sand} className="w-6 h-6" />
          </div>
          <div className="absolute top-8 right-6 pointer-events-none opacity-65">
            <BohoStar4 color={sand} className="w-3.5 h-3.5" />
          </div>

          <ScrollRevealItem className="text-center mb-8 space-y-2">
            <p className="text-[10px] tracking-[0.28em] uppercase" style={{ color: muted }}>
              Kisah Perjalanan
            </p>
            <h2
              className="text-3xl sm:text-4xl italic font-normal"
              style={{ fontFamily: displayFont, color: sand }}
            >
              Cerita Cinta Kita
            </h2>
          </ScrollRevealItem>

          {archSilhouette && (
            <ScrollRevealItem baseClass="reveal-item reveal-child-zoom" className="max-w-[270px] mx-auto mb-10 relative">
              <div
                className="aspect-[3/4] overflow-hidden border p-1.5"
                style={{
                  borderRadius: '999px 999px 4px 4px',
                  borderColor: 'rgba(216,199,177,0.45)',
                  backgroundColor: surface,
                }}
              >
                <SafeImage
                  src={archSilhouette}
                  alt="Siluet kisah cinta kedua mempelai"
                  className="w-full h-full object-cover object-center grayscale contrast-110"
                  style={{ borderRadius: '999px 999px 2px 2px' }}
                />
              </div>
              <p
                className="text-4xl italic font-normal leading-none -mt-5 ml-1 drop-shadow-[0_4px_10px_rgba(0,0,0,0.65)]"
                style={{ fontFamily: displayFont, color: ivory }}
              >
                {loveStoryItems[0]?.year || ''}
              </p>
              <p className="text-xs italic mt-1 ml-1" style={{ color: sand }}>
                {loveStoryItems[0]?.title || ''}
              </p>
            </ScrollRevealItem>
          )}

          {/* Timeline milestone entries */}
          <div className="space-y-6 max-w-md mx-auto">
            {loveStoryItems.map((story, idx) => (
              <ScrollRevealItem
                key={story.id || `${story.year}-${idx}`}
                batchStepMs={220}
                className="flex gap-4 items-start border-b pb-5"
                style={{ borderColor: border }}
              >
                <span
                  className="text-xl italic tabular-nums shrink-0 w-14 pt-0.5"
                  style={{ fontFamily: displayFont, color: sand }}
                >
                  {story.year}
                </span>
                <div className="space-y-1 text-left flex-1">
                  <h3 className="text-sm font-semibold tracking-wide" style={{ color: ivory }}>
                    {story.title}
                  </h3>
                  <p className="text-xs leading-relaxed" style={{ color: muted }}>
                    {story.description}
                  </p>
                </div>
              </ScrollRevealItem>
            ))}
          </div>
        </section>
      )}

      {/* 5. AGENDA ACARA (AKAD & RESEPSI) */}
      {(hasSection('ceremony') || hasSection('reception') || hasSection('wedding_date')) && (
        <section data-db-sec="events" className="px-6 py-12 space-y-6">
          <ScrollRevealItem className="text-center space-y-1">
            <p className="text-[10px] tracking-[0.28em] uppercase" style={{ color: sand }}>
              Save The Date
            </p>
            <h2
              className="text-3xl italic font-normal"
              style={{ fontFamily: displayFont, color: ivory }}
            >
              Rangkaian Acara
            </h2>
          </ScrollRevealItem>

          {venuePhoto && (
            <ScrollRevealItem
              baseClass="reveal-item reveal-child-zoom"
              className="relative aspect-[16/10] overflow-hidden border"
              style={{ borderColor: border }}
            >
              <SafeImage
                src={venuePhoto}
                alt={c.receptionVenue || c.ceremonyVenue || 'Lokasi acara pernikahan'}
                className="w-full h-full object-cover object-center"
              />
              <div
                aria-hidden="true"
                className="absolute inset-0 pointer-events-none"
                style={{
                  background: 'linear-gradient(180deg, rgba(17,18,16,0.08) 40%, rgba(17,18,16,0.82) 100%)',
                }}
              />
              <div className="absolute inset-x-0 bottom-0 p-4 flex items-end justify-between gap-2 text-left">
              {(c.receptionVenue?.trim() || c.ceremonyVenue?.trim()) && (
                <div>
                  <p className="text-[10px] tracking-[0.2em] uppercase" style={{ color: sand }}>
                    Lokasi Utama
                  </p>
                  <p className="text-sm font-medium text-white">
                    {c.receptionVenue || c.ceremonyVenue}
                  </p>
                </div>
              )}
                <span
                  className="text-xs tracking-wider tabular-nums shrink-0"
                  style={{ fontFamily: displayFont, color: sand }}
                >
                  {formatDotDate(weddingDate)}
                </span>
              </div>
            </ScrollRevealItem>
          )}

          <div className={`grid grid-cols-1 ${hasReception ? 'sm:grid-cols-2' : ''} gap-4`}>
            {hasSection('ceremony') && (
              <ScrollRevealItem
                batchStepMs={260}
                baseClass="reveal-item reveal-child-left"
                className="border p-5 space-y-2.5 text-center"
                style={{ borderColor: border, backgroundColor: surface }}
              >
                <p className="text-[10px] tracking-[0.26em] uppercase" style={{ color: sand }}>
                  {c.ceremonyTitle || 'Akad Nikah'}
                </p>
                {formatLongDateId(c.ceremonyDate) && (
                  <h3
                    className="text-xl italic font-normal"
                    style={{ fontFamily: displayFont, color: ivory }}
                  >
                    {formatLongDateId(c.ceremonyDate)}
                  </h3>
                )}
                {c.ceremonyTime?.trim() && (
                  <p className="text-xs tabular-nums" style={{ color: sand }}>
                    {c.ceremonyTime}
                  </p>
                )}
                {(c.ceremonyVenue?.trim() || c.ceremonyAddress?.trim()) && (
                  <p className="text-xs leading-relaxed pt-1" style={{ color: muted }}>
                    {c.ceremonyVenue?.trim() && (
                      <strong className="font-medium block mb-0.5" style={{ color: ivory }}>
                        {c.ceremonyVenue}
                      </strong>
                    )}
                    {c.ceremonyAddress || ''}
                  </p>
                )}
              </ScrollRevealItem>
            )}

            {hasReception && (
              <ScrollRevealItem
                batchStepMs={260}
                baseClass="reveal-item reveal-child-right"
                className="border p-5 space-y-2.5 text-center"
                style={{ borderColor: border, backgroundColor: surface }}
              >
                <p className="text-[10px] tracking-[0.26em] uppercase" style={{ color: sand }}>
                  {c.receptionTitle || 'Resepsi'}
                </p>
                {formatLongDateId(c.receptionDate || c.ceremonyDate) && (
                  <h3
                    className="text-xl italic font-normal"
                    style={{ fontFamily: displayFont, color: ivory }}
                  >
                    {formatLongDateId(c.receptionDate || c.ceremonyDate)}
                  </h3>
                )}
                {c.receptionTime?.trim() && (
                  <p className="text-xs tabular-nums" style={{ color: sand }}>
                    {c.receptionTime}
                  </p>
                )}
                {(c.receptionVenue?.trim() || c.ceremonyVenue?.trim() || c.receptionAddress?.trim() || c.ceremonyAddress?.trim()) && (
                  <p className="text-xs leading-relaxed pt-1" style={{ color: muted }}>
                    {(c.receptionVenue?.trim() || c.ceremonyVenue?.trim()) && (
                      <strong className="font-medium block mb-0.5" style={{ color: ivory }}>
                        {c.receptionVenue || c.ceremonyVenue}
                      </strong>
                    )}
                    {c.receptionAddress || c.ceremonyAddress || ''}
                  </p>
                )}
              </ScrollRevealItem>
            )}
          </div>

          <ScrollRevealItem className="flex flex-wrap items-center justify-center gap-3 pt-1">
            <a
              href={buildGoogleCalendarUrl(
                `Pernikahan ${c.groomName} & ${c.brideName}`,
                weddingDate,
                c.receptionVenue || c.ceremonyVenue || 'Lokasi Acara',
                `Undangan pernikahan ${c.groomFullName || c.groomName} & ${c.brideFullName || c.brideName}`
              )}
              target="_blank"
              rel="noopener noreferrer"
              className="min-h-[42px] px-5 py-2 rounded-full border text-xs font-medium inline-flex items-center gap-2 transition-colors hover:bg-[#D8C7B1] hover:text-[#111210]"
              style={{ borderColor: sand, color: sand }}
            >
              <Calendar className="w-3.5 h-3.5" />
              <span>Simpan Tanggal</span>
            </a>
            {mapsLink && (
              <a
                href={mapsLink}
                target="_blank"
                rel="noopener noreferrer"
                className="min-h-[42px] px-5 py-2 rounded-full text-xs font-medium inline-flex items-center gap-2 transition-opacity hover:opacity-90"
                style={{ backgroundColor: sand, color: obsidian }}
              >
                <MapPin className="w-3.5 h-3.5" />
                <span>Petunjuk Lokasi</span>
                <ExternalLink className="w-3 h-3" />
              </a>
            )}
          </ScrollRevealItem>
        </section>
      )}

      {/* 6. WARM SAND SCRAPBOOK GALLERY */}
      {hasSection('gallery') && galleryItems.length > 0 && (
        <section
          data-db-sec="gallery"
          className="px-6 py-14 my-4"
          style={{
            background: `linear-gradient(180deg, ${DEFAULT_PALETTE.sand} 0%, ${DEFAULT_PALETTE.sandDeep} 100%)`,
            color: DEFAULT_PALETTE.inkOnSand,
          }}
        >
          {/* Left-aligned stacked editorial serif + script title */}
          <ScrollRevealItem className="mb-7 flex items-end justify-between gap-4">
            <div className="leading-[0.98] text-left">
              <p
                className="text-3xl sm:text-4xl font-normal tracking-tight"
                style={{ fontFamily: displayFont }}
              >
                moment
              </p>
              <p
                className="text-4xl sm:text-5xl -my-1.5 pl-6 font-normal"
                style={{ fontFamily: scriptFont, color: '#3C3328' }}
              >
                yang
              </p>
              <p
                className="text-3xl sm:text-4xl font-normal italic tracking-tight"
                style={{ fontFamily: displayFont }}
              >
                berharga
              </p>
            </div>
            <BohoStarburst color="#3C3328" className="w-10 h-10 opacity-60 shrink-0" />
          </ScrollRevealItem>

          {/* Asymmetric Scrapbook Collage */}
          <div className="grid grid-cols-12 gap-2.5">
            {galleryItems.slice(0, 5).map((imgUrl, idx) => {
              const spanClass =
                idx === 0
                  ? 'col-span-7 aspect-[4/5]'
                  : idx === 1
                    ? 'col-span-5 aspect-[3/4] self-end'
                    : idx === 2
                      ? 'col-span-4 aspect-square'
                      : idx === 3
                        ? 'col-span-4 aspect-square'
                        : 'col-span-4 aspect-square';
              const isMonoStrip = idx >= 2;
              return (
                <ScrollRevealItem
                  key={`${imgUrl}-${idx}`}
                  batchStepMs={150}
                  baseClass="reveal-item reveal-child-zoom"
                  className={spanClass}
                >
                  <button
                    type="button"
                    onClick={() => setLightboxIdx(idx)}
                    className="w-full h-full overflow-hidden block group cursor-pointer shadow-sm"
                  >
                    <SafeImage
                      src={imgUrl}
                      alt={`Galeri momen ${idx + 1}`}
                      className={`w-full h-full object-cover object-top transition-transform duration-700 group-hover:scale-105 ${
                        isMonoStrip ? 'grayscale contrast-105' : ''
                      }`}
                    />
                  </button>
                </ScrollRevealItem>
              );
            })}
          </div>

          <ScrollRevealItem className="mt-7 max-w-sm mx-auto text-center">
            <p
              className="text-xs sm:text-sm italic leading-relaxed"
              style={{ fontFamily: displayFont, color: DEFAULT_PALETTE.mutedOnSand }}
            >
              “Menciptakan kenangan adalah hadiah yang tak ternilai harganya. Setiap potret
              menyimpan hangatnya cerita yang akan kami bawa selamanya.”
            </p>
          </ScrollRevealItem>
        </section>
      )}

      {/* 7. RSVP & UCAPAN DOA */}
      {(hasSection('rsvp') || hasSection('guestbook')) && (
        <section data-db-sec="rsvp" className="px-6 py-14 space-y-10">
          {hasSection('rsvp') && (
            <ScrollRevealItem className="border p-6 space-y-5" style={{ borderColor: border, backgroundColor: surface }}>
              <div className="text-center space-y-1">
                <p className="text-[10px] tracking-[0.28em] uppercase" style={{ color: sand }}>
                  Konfirmasi Kehadiran
                </p>
                <h2
                  className="text-3xl italic font-normal"
                  style={{ fontFamily: displayFont, color: ivory }}
                >
                  RSVP
                </h2>
              </div>

              <form onSubmit={handleRsvp} className="space-y-3.5 text-left">
                <div>
                  <label className="block text-[11px] mb-1" style={{ color: muted }}>
                    Nama Tamu
                  </label>
                  <input
                    type="text"
                    required
                    value={rsvpName}
                    onChange={(e) => setRsvpName(e.target.value)}
                    placeholder="Nama lengkap Anda"
                    className="w-full px-3.5 py-2.5 text-sm bg-[#111210] border focus:outline-none focus:border-[#D8C7B1]"
                    style={{ borderColor: border, color: ivory }}
                  />
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-[11px] mb-1" style={{ color: muted }}>
                      Nomor WhatsApp (opsional)
                    </label>
                    <input
                      type="tel"
                      value={rsvpPhone}
                      onChange={(e) => setRsvpPhone(e.target.value)}
                      placeholder="08xxxxxxxxxx"
                      className="w-full px-3.5 py-2.5 text-sm bg-[#111210] border focus:outline-none focus:border-[#D8C7B1]"
                      style={{ borderColor: border, color: ivory }}
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] mb-1" style={{ color: muted }}>
                      Jumlah Tamu
                    </label>
                    <select
                      value={rsvpCount}
                      onChange={(e) => setRsvpCount(Number(e.target.value))}
                      disabled={rsvpStatus === 'not_attending'}
                      className="w-full px-3.5 py-2.5 text-sm bg-[#111210] border focus:outline-none focus:border-[#D8C7B1] disabled:opacity-50"
                      style={{ borderColor: border, color: ivory }}
                    >
                      {[1, 2, 3, 4, 5].map((n) => (
                        <option key={n} value={n}>
                          {n} Orang
                        </option>
                      ))}
                    </select>
                  </div>
                </div>
                <div className="grid grid-cols-2 gap-2.5">
                  {(
                    [
                      { id: 'attending', label: 'Hadir' },
                      { id: 'not_attending', label: 'Berhalangan' },
                    ] as const
                  ).map((opt) => {
                    const active = rsvpStatus === opt.id;
                    return (
                      <button
                        key={opt.id}
                        type="button"
                        onClick={() => setRsvpStatus(opt.id)}
                        className="py-2.5 text-xs font-medium border transition-colors cursor-pointer"
                        style={{
                          borderColor: active ? sand : border,
                          backgroundColor: active ? sand : 'transparent',
                          color: active ? obsidian : ivory,
                        }}
                      >
                        {opt.label}
                      </button>
                    );
                  })}
                </div>
                <div>
                  <label className="block text-[11px] mb-1" style={{ color: muted }}>
                    Pesan / Ucapan Singkat
                  </label>
                  <textarea
                    rows={3}
                    value={rsvpMessage}
                    onChange={(e) => setRsvpMessage(e.target.value)}
                    placeholder="Tulis pesan hangat untuk kedua mempelai..."
                    className="w-full px-3.5 py-2.5 text-sm bg-[#111210] border focus:outline-none focus:border-[#D8C7B1]"
                    style={{ borderColor: border, color: ivory }}
                  />
                </div>
                <button
                  type="submit"
                  disabled={rsvpBusy}
                  className="w-full min-h-[44px] py-2.5 text-xs font-semibold tracking-[0.16em] uppercase transition-opacity hover:opacity-90 disabled:opacity-60 cursor-pointer"
                  style={{ backgroundColor: sand, color: obsidian }}
                >
                  {rsvpBusy ? 'Menyimpan...' : 'Kirim Konfirmasi'}
                </button>
                {rsvpFeedback && (
                  <p className="text-xs text-center pt-1" style={{ color: sand }}>
                    {rsvpFeedback}
                  </p>
                )}
              </form>
            </ScrollRevealItem>
          )}

          {hasSection('guestbook') && (
            <div className="space-y-5">
              <ScrollRevealItem className="text-center space-y-1">
                <p className="text-[10px] tracking-[0.28em] uppercase" style={{ color: sand }}>
                  Buku Tamu
                </p>
                <h2
                  className="text-3xl italic font-normal"
                  style={{ fontFamily: displayFont, color: ivory }}
                >
                  Doa &amp; Ucapan
                </h2>
              </ScrollRevealItem>

              <form onSubmit={handleWish} className="space-y-2.5">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  <input
                    type="text"
                    required
                    value={wishName}
                    onChange={(e) => setWishName(e.target.value)}
                    placeholder="Nama Anda"
                    className="w-full px-3.5 py-2.5 text-xs bg-[#191B18] border focus:outline-none focus:border-[#D8C7B1]"
                    style={{ borderColor: border, color: ivory }}
                  />
                  <input
                    type="text"
                    value={wishRelation}
                    onChange={(e) => setWishRelation(e.target.value)}
                    placeholder="Hubungan (Teman / Keluarga)"
                    className="w-full px-3.5 py-2.5 text-xs bg-[#191B18] border focus:outline-none focus:border-[#D8C7B1]"
                    style={{ borderColor: border, color: ivory }}
                  />
                </div>
                <textarea
                  rows={2}
                  required
                  value={wishText}
                  onChange={(e) => setWishText(e.target.value)}
                  placeholder="Tuliskan doa terbaik Anda..."
                  className="w-full px-3.5 py-2.5 text-xs bg-[#191B18] border focus:outline-none focus:border-[#D8C7B1]"
                  style={{ borderColor: border, color: ivory }}
                />
                <button
                  type="submit"
                  disabled={wishBusy}
                  className="min-h-[40px] px-5 py-2 border text-xs font-medium inline-flex items-center gap-2 transition-colors hover:bg-[#D8C7B1] hover:text-[#111210] cursor-pointer"
                  style={{ borderColor: sand, color: sand }}
                >
                  <Send className="w-3.5 h-3.5" />
                  <span>{wishBusy ? 'Mengirim...' : 'Kirim Ucapan'}</span>
                </button>
              </form>

              <div className="space-y-3 max-h-[360px] overflow-y-auto pr-1">
                {localWishes.map((w, idx) => (
                  <ScrollRevealItem
                    key={w.id || idx}
                    batchStepMs={100}
                    className="border-b pb-3.5 text-left space-y-1"
                    style={{ borderColor: border }}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <p className="text-xs font-semibold" style={{ color: ivory }}>
                        {w.authorName}
                        {w.relation && (
                          <span className="font-normal ml-1.5" style={{ color: muted }}>
                            · {w.relation}
                          </span>
                        )}
                      </p>
                      <span className="text-[10px]" style={{ color: sand }}>
                        {w.attendanceBadge === 'attending'
                          ? 'Hadir'
                          : w.attendanceBadge === 'not_attending'
                            ? 'Berhalangan'
                            : 'Doa'}
                      </span>
                    </div>
                    <p className="text-xs leading-relaxed" style={{ color: `${ivory}CC` }}>
                      {w.message}
                    </p>
                  </ScrollRevealItem>
                ))}
              </div>
            </div>
          )}
        </section>
      )}

      {/* 8. DIGITAL GIFT */}
      {hasSection('gift') && Boolean(c.giftAccounts?.length || c.giftNote) && (
        <section data-db-sec="gift" className="px-6 py-10 space-y-5">
          <ScrollRevealItem className="text-center space-y-2">
            <p className="text-[10px] tracking-[0.28em] uppercase" style={{ color: sand }}>
              Tanda Kasih
            </p>
            <h2
              className="text-3xl italic font-normal"
              style={{ fontFamily: displayFont, color: ivory }}
            >
              Amplop Digital
            </h2>
            <p className="text-xs leading-relaxed max-w-sm mx-auto" style={{ color: muted }}>
              {c.giftNote ||
                'Doa restu Anda adalah karunia terbesar. Bagi yang ingin mengirimkan tanda kasih, tersedia rekening berikut.'}
            </p>
            {c.giftAccounts && c.giftAccounts.length > 0 && (
              <button
                type="button"
                onClick={() => setGiftExpanded((v) => !v)}
                className="mt-2 min-h-[40px] px-5 py-2 rounded-full border text-xs font-medium inline-flex items-center gap-2 cursor-pointer"
                style={{ borderColor: sand, color: sand }}
              >
                <Gift className="w-3.5 h-3.5" />
                <span>{giftExpanded ? 'Tutup Rekening' : 'Lihat Rekening'}</span>
              </button>
            )}
          </ScrollRevealItem>

          {giftExpanded && c.giftAccounts && c.giftAccounts.length > 0 && (
            <div className="space-y-3 max-w-sm mx-auto">
              {c.giftAccounts.map((acc, idx) => {
                const key = acc.id || `gift-${idx}`;
                return (
                  <ScrollRevealItem
                    key={key}
                    batchStepMs={160}
                    className="border p-4 flex items-center justify-between gap-3"
                    style={{ borderColor: border, backgroundColor: surface }}
                  >
                    <div className="text-left min-w-0">
                      <p className="text-[10px] tracking-[0.2em] uppercase" style={{ color: sand }}>
                        {acc.bankName}
                      </p>
                      <p className="text-base font-medium tabular-nums mt-0.5" style={{ color: ivory }}>
                        {acc.accountNumber}
                      </p>
                      <p className="text-[11px] truncate" style={{ color: muted }}>
                        a.n. {acc.accountHolder}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => copyText(key, acc.accountNumber)}
                      className="shrink-0 min-h-[38px] px-3.5 py-1.5 border text-xs font-medium inline-flex items-center gap-1.5 cursor-pointer"
                      style={{ borderColor: sand, color: sand }}
                    >
                      {copiedKey === key ? (
                        <>
                          <Check className="w-3.5 h-3.5" />
                          <span>Disalin</span>
                        </>
                      ) : (
                        <>
                          <Copy className="w-3.5 h-3.5" />
                          <span>Salin</span>
                        </>
                      )}
                    </button>
                  </ScrollRevealItem>
                );
              })}
            </div>
          )}
        </section>
      )}

      {/* 8B. QR CHECK-IN PASS & SHARE */}
      {(hasSection('qrcode') || hasSection('whatsapp_share')) && (
        <section className="px-6 py-10 space-y-5">
          <ScrollRevealItem
            className="max-w-md mx-auto border p-5 space-y-5 text-center"
            style={{ borderColor: border, backgroundColor: surface }}
          >
            <div className="space-y-1">
              <p className="text-[10px] tracking-[0.28em] uppercase" style={{ color: sand }}>
                Akses Tamu &amp; Bagikan
              </p>
              <h2 className="text-2xl italic font-normal" style={{ fontFamily: displayFont, color: ivory }}>
                Tiket Check-In Digital
              </h2>
            </div>

            {hasSection('qrcode') && qrDataUrl && (
              <div className="flex flex-col items-center space-y-2">
                <div className="p-2.5 bg-white border" style={{ borderColor: sand }}>
                  <img src={qrDataUrl} alt="QR Check-In Tamu" className="w-32 h-32 object-contain" />
                </div>
                <p className="text-[11px] flex items-center gap-1.5" style={{ color: sand }}>
                  <QrCode className="w-3.5 h-3.5" />
                  <span>{guestName || 'Tamu Undangan'}</span>
                </p>
              </div>
            )}

            {hasSection('whatsapp_share') && (
              <div className="flex flex-wrap items-center justify-center gap-2.5 pt-1">
                <a
                  href={waShareUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="min-h-[40px] px-4 py-2 text-xs font-semibold tracking-[0.12em] uppercase inline-flex items-center gap-2"
                  style={{ backgroundColor: sand, color: obsidian }}
                >
                  <Share2 className="w-3.5 h-3.5" />
                  <span>Bagikan WhatsApp</span>
                </a>
                <button
                  type="button"
                  onClick={copyInviteLink}
                  className="min-h-[40px] px-4 py-2 border text-xs font-medium inline-flex items-center gap-2 cursor-pointer"
                  style={{ borderColor: border, color: ivory }}
                >
                  {copiedLink ? <Check className="w-3.5 h-3.5" /> : <Link2 className="w-3.5 h-3.5" />}
                  <span>{copiedLink ? 'Tautan Disalin' : 'Salin Tautan'}</span>
                </button>
              </div>
            )}
          </ScrollRevealItem>
        </section>
      )}

      {/* 9. CLOSING FAREWELL */}
      {hasSection('closing') && (
        <section className="px-6 pt-12 pb-10 text-center space-y-5">
          {archSilhouette ? (
            <ScrollRevealItem baseClass="reveal-item reveal-child-zoom" className="max-w-[200px] mx-auto">
              <div
                className="aspect-[3/4] overflow-hidden border p-1"
                style={{
                  borderRadius: '999px 999px 4px 4px',
                  borderColor: 'rgba(216,199,177,0.35)',
                  backgroundColor: surface,
                }}
              >
                <SafeImage
                  src={archSilhouette}
                  alt="Terima kasih"
                  className="w-full h-full object-cover object-center grayscale"
                  style={{ borderRadius: '999px 999px 2px 2px' }}
                />
              </div>
            </ScrollRevealItem>
          ) : (
            <div className="flex justify-center">
              <BohoStarburst color={sand} className="w-10 h-10 opacity-80" />
            </div>
          )}
          <ScrollRevealItem className="space-y-2 max-w-sm mx-auto">
            {c.closingMessage?.trim() && (
              <p className="text-xs leading-relaxed" style={{ color: muted }}>
                {c.closingMessage}
              </p>
            )}
            <p
              className="text-4xl font-normal pt-2"
              style={{ fontFamily: scriptFont, color: sand }}
            >
              {c.closingSignature || `${c.groomName} & ${c.brideName}`}
            </p>
            <p className="text-[10px] tracking-[0.26em] uppercase pt-2" style={{ color: muted }}>
              {formatDotDate(weddingDate)}
            </p>
          </ScrollRevealItem>
        </section>
      )}

      {/* LIGHTBOX */}
      {lightboxIdx !== null && (
        <div
          className="fixed inset-0 z-50 bg-black/92 flex items-center justify-center p-4"
          onClick={() => setLightboxIdx(null)}
        >
          <button
            type="button"
            aria-label="Tutup galeri"
            onClick={() => setLightboxIdx(null)}
            className="absolute top-4 right-4 w-10 h-10 rounded-full border border-white/25 text-white flex items-center justify-center cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
          <button
            type="button"
            aria-label="Foto sebelumnya"
            onClick={(e) => {
              e.stopPropagation();
              setLightboxIdx((lightboxIdx - 1 + galleryItems.length) % galleryItems.length);
            }}
            className="absolute left-3 w-10 h-10 rounded-full border border-white/25 text-white flex items-center justify-center cursor-pointer"
          >
            <ChevronLeft className="w-5 h-5" />
          </button>
          <img
            src={galleryItems[lightboxIdx]}
            alt={`Foto ${lightboxIdx + 1}`}
            onClick={(e) => e.stopPropagation()}
            className="max-h-[82vh] max-w-full object-contain"
          />
          <button
            type="button"
            aria-label="Foto berikutnya"
            onClick={(e) => {
              e.stopPropagation();
              setLightboxIdx((lightboxIdx + 1) % galleryItems.length);
            }}
            className="absolute right-3 w-10 h-10 rounded-full border border-white/25 text-white flex items-center justify-center cursor-pointer"
          >
            <ChevronRight className="w-5 h-5" />
          </button>
        </div>
      )}

      {/* FLOATING OBSIDIAN BOTTOM DOCK */}
      <div
        className={`${
          mode === 'public'
            ? 'fixed bottom-4 inset-x-0 z-40 flex justify-center pointer-events-none lg:left-auto lg:right-0 lg:w-[42%] xl:w-[40%]'
            : 'sticky bottom-3 inset-x-0 z-30 flex justify-center pointer-events-none'
        } px-4`}
      >
        <nav
          aria-label="Navigasi Dark Boho"
          className="pointer-events-auto inline-flex items-center gap-1 px-2 py-1.5 rounded-full border backdrop-blur-md shadow-xl"
          style={{
            backgroundColor: 'rgba(17,18,16,0.9)',
            borderColor: 'rgba(216,199,177,0.28)',
          }}
        >
          {[
            { id: 'home', icon: Home, label: 'Beranda', show: true },
            { id: 'couple', icon: Heart, label: 'Mempelai', show: hasSection('profiles') },
            { id: 'story', icon: Calendar, label: 'Kisah', show: hasSection('love_story') && loveStoryItems.length > 0 },
            { id: 'gallery', icon: ImageIcon, label: 'Galeri', show: hasSection('gallery') && galleryItems.length > 0 },
            { id: 'rsvp', icon: MessageCircle, label: 'RSVP', show: hasSection('rsvp') || hasSection('guestbook') },
          ]
            .filter((it) => it.show)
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
                className="w-9 h-9 rounded-full flex items-center justify-center transition-colors cursor-pointer"
                style={{
                  backgroundColor: active ? sand : 'transparent',
                  color: active ? obsidian : ivory,
                }}
              >
                <Icon className="w-4 h-4" />
              </button>
            );
          })}
          {showMusic && (
            <button
              type="button"
              onClick={onToggleAudio}
              aria-label={audioPlaying ? 'Jeda musik' : 'Putar musik'}
              className="w-9 h-9 rounded-full flex items-center justify-center border-l ml-0.5 pl-1 cursor-pointer"
              style={{ borderColor: border, color: sand }}
            >
              {audioPlaying ? <Volume2 className="w-4 h-4" /> : <Play className="w-4 h-4" />}
            </button>
          )}
        </nav>
      </div>
    </div>
  );
};
