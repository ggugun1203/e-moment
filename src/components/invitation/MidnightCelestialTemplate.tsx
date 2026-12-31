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

interface MidnightCelestialProps {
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
  navy: '#0D1526',
  slate: '#152038',
  moon: '#EDF2F8',
  silver: '#C9D4E3',
  muted: '#9AA8C1',
  border: 'rgba(201, 212, 227, 0.22)',
};

function parseDateSafe(raw?: string): Date {
  if (!raw) return new Date(Date.now() + 30 * 86400000);
  const d = new Date(raw);
  return Number.isNaN(d.getTime()) ? new Date(Date.now() + 30 * 86400000) : d;
}

function formatLongDateId(raw?: string): string {
  if (!raw) return 'Sabtu, 21 November 2026';
  const d = new Date(raw);
  if (Number.isNaN(d.getTime())) return raw;
  return new Intl.DateTimeFormat('id-ID', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  }).format(d);
}

function formatDotDate(d: Date): string {
  return `${String(d.getDate()).padStart(2, '0')} · ${String(d.getMonth() + 1).padStart(
    2,
    '0'
  )} · ${d.getFullYear()}`;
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
  const params = new URLSearchParams({
    action: 'TEMPLATE',
    text: title,
    dates: `${y}${m}${d}/${next.getFullYear()}${String(next.getMonth() + 1).padStart(2, '0')}${String(
      next.getDate()
    ).padStart(2, '0')}`,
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

/** Minimalist lunar phase SVG divider */
const MoonPhaseDivider: React.FC<{ color?: string }> = ({ color = PALETTE.silver }) => (
  <div className="flex items-center justify-center gap-3" aria-hidden="true">
    <span className="h-px w-10 opacity-40" style={{ backgroundColor: color }} />
    <svg viewBox="0 0 88 20" className="w-20 h-4" fill="none">
      <circle cx="10" cy="10" r="5" stroke={color} strokeWidth="0.9" strokeOpacity="0.6" />
      <path d="M27 5.5 A5 5 0 1 0 27 14.5 A3.6 3.6 0 1 1 27 5.5 Z" fill={color} fillOpacity="0.7" />
      <circle cx="44" cy="10" r="5.5" fill={color} />
      <path d="M61 5.5 A5 5 0 1 1 61 14.5 A3.6 3.6 0 1 0 61 5.5 Z" fill={color} fillOpacity="0.7" />
      <circle cx="78" cy="10" r="5" stroke={color} strokeWidth="0.9" strokeOpacity="0.6" />
    </svg>
    <span className="h-px w-10 opacity-40" style={{ backgroundColor: color }} />
  </div>
);

/** Crisp starry background accents (pure subtle inline dots, zero blur bloat) */
const StarfieldDots: React.FC = () => (
  <svg
    aria-hidden="true"
    viewBox="0 0 400 400"
    preserveAspectRatio="xMidYMid slice"
    className="pointer-events-none absolute inset-0 w-full h-full opacity-45"
  >
    {[
      [34, 48, 1.3],
      [92, 22, 0.9],
      [148, 66, 1.5],
      [280, 42, 1.2],
      [342, 88, 1.1],
      [372, 28, 0.8],
      [60, 140, 1.0],
      [325, 168, 1.4],
      [44, 290, 1.2],
      [356, 260, 1.0],
      [112, 344, 0.9],
      [298, 355, 1.3],
    ].map(([cx, cy, r], i) => (
      <circle key={i} cx={cx} cy={cy} r={r} fill="#EDF2F8" />
    ))}
    <ellipse
      cx="200"
      cy="200"
      rx="168"
      ry="210"
      stroke="#C9D4E3"
      strokeOpacity="0.16"
      strokeWidth="0.8"
      fill="none"
    />
  </svg>
);

// ==================== 1. SPLASH: NOCTURNE CELESTIAL PILL WINDOW ====================

export const MidnightCelestialSplash: React.FC<
  Pick<
    MidnightCelestialProps,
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
  const navy = ov.backgroundColor || PALETTE.navy;
  const silver = ov.primaryColor || PALETTE.silver;
  const displayFont =
    ov.displayFont || template.typography.displayFont || '"Prata", Georgia, serif';
  const scriptFont =
    template.typography.accentFont || '"Herr Von Muellerhoff", "Allura", cursive';
  const bodyFont = ov.bodyFont || template.typography.bodyFont || '"Plus Jakarta Sans", sans-serif';
  const hidePhotos = Boolean(c.hidePhotos);
  const heroPhoto = hidePhotos
    ? ''
    : c.coverPhoto && c.coverPhoto !== GENERATED_ASSETS.weddingCoupleHero
      ? c.coverPhoto
      : GENERATED_ASSETS.midnightCelestialCover;
  const groomInitial = (c.groomName || 'R').trim().charAt(0).toUpperCase();
  const brideInitial = (c.brideName || 'S').trim().charAt(0).toUpperCase();
  const weddingDate = useMemo(
    () => parseDateSafe(c.weddingDateIso || c.ceremonyDate),
    [c.weddingDateIso, c.ceremonyDate]
  );

  return (
    <div
      className={`relative w-full ${
        mode === 'preview' ? 'min-h-[680px] h-full' : 'min-h-[100dvh]'
      } overflow-hidden flex flex-col justify-between px-6 py-7 text-center`}
      style={{
        background: `radial-gradient(ellipse at 50% 24%, #1A2B4D 0%, ${navy} 62%, #070C17 100%)`,
        color: PALETTE.moon,
        fontFamily: bodyFont,
      }}
    >
      <StarfieldDots />

      {/* Top row */}
      <div className="relative z-10 flex items-center justify-between">
        <span className="text-[11px] tracking-[0.26em] uppercase tabular-nums" style={{ color: silver }}>
          {formatDotDate(weddingDate)}
        </span>
        {invitation.music?.enabled && (
          <button
            type="button"
            onClick={onToggleAudio}
            aria-label={audioPlaying ? 'Jeda musik' : 'Putar musik'}
            className="w-9 h-9 rounded-full border flex items-center justify-center cursor-pointer"
            style={{ borderColor: PALETTE.border, color: silver }}
          >
            {audioPlaying ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
          </button>
        )}
      </div>

      {/* Central tall pill-rounded twilight frame or monogram orb */}
      <div className="relative z-10 flex flex-col items-center space-y-5 my-auto py-4">
        {heroPhoto ? (
          <div
            className="relative w-52 sm:w-56 aspect-[3/4.2] p-1.5 border shadow-[0_24px_60px_rgba(0,0,0,0.65)]"
            style={{
              borderRadius: '999px',
              borderColor: 'rgba(201,212,227,0.45)',
              backgroundColor: 'rgba(21,32,56,0.6)',
            }}
          >
            <SafeImage
              src={heroPhoto}
              alt={`${c.groomName} & ${c.brideName}`}
              eager
              className="w-full h-full object-cover object-top"
              style={{ borderRadius: '999px' }}
            />
          </div>
        ) : (
          <div
            className="relative w-32 h-40 p-2 border flex flex-col items-center justify-center shadow-[0_18px_46px_rgba(0,0,0,0.5)]"
            style={{
              borderRadius: '999px',
              borderColor: 'rgba(201,212,227,0.45)',
              backgroundColor: 'rgba(21,32,56,0.7)',
            }}
          >
            <span className="text-3xl tracking-widest" style={{ fontFamily: displayFont, color: silver }}>
              {groomInitial} &amp; {brideInitial}
            </span>
          </div>
        )}

        <div className="space-y-1">
          <p className="text-[10px] tracking-[0.32em] uppercase" style={{ color: silver }}>
            {c.coverTagline || 'A Celestial Soirée'}
          </p>
          <h1
            className="text-5xl sm:text-6xl font-normal leading-[0.88] py-1 open-stagger-1"
            style={{ fontFamily: scriptFont, color: PALETTE.moon }}
          >
            {c.groomName} &amp; {c.brideName}
          </h1>
          <p className="text-xs pt-1 open-stagger-2" style={{ color: PALETTE.muted }}>
            Kepada Yth. <strong className="font-semibold text-white">{guestName || 'Tamu Undangan'}</strong>
          </p>
        </div>

        <button
          type="button"
          onClick={onOpenInvitation}
          className="min-h-[44px] px-8 py-2.5 rounded-full border text-xs font-medium tracking-[0.2em] uppercase transition-colors hover:bg-[#C9D4E3] hover:text-[#0D1526] cursor-pointer open-stagger-3"
          style={{
            borderColor: silver,
            color: PALETTE.moon,
            backgroundColor: 'rgba(21,32,56,0.55)',
          }}
        >
          Buka Undangan
        </button>
      </div>

      <MoonPhaseDivider color={silver} />
    </div>
  );
};

// ==================== 2. OPENED EXPERIENCE: NOCTURNE STARLIGHT ====================

export const MidnightCelestialExperience: React.FC<MidnightCelestialProps> = ({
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
  const navy = ov.backgroundColor || PALETTE.navy;
  const slate = ov.surfaceColor || PALETTE.slate;
  const silver = ov.primaryColor || PALETTE.silver;
  const displayFont =
    ov.displayFont || template.typography.displayFont || '"Prata", Georgia, serif';
  const scriptFont =
    template.typography.accentFont || '"Herr Von Muellerhoff", "Allura", cursive';
  const bodyFont = ov.bodyFont || template.typography.bodyFont || '"Plus Jakarta Sans", sans-serif';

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
    () => resolveCouplePortraits(c, { heroVariant: 'midnight-celestial', isDark: true }),
    [c]
  );
  const heroPhoto = hidePhotos
    ? ''
    : c.coverPhoto && c.coverPhoto !== GENERATED_ASSETS.weddingCoupleHero
      ? c.coverPhoto
      : GENERATED_ASSETS.midnightCelestialCover;

  const gallery = useMemo(() => {
    if (hidePhotos) return [];
    return (c.galleryPhotos || []).filter((u) => Boolean(u && u.trim())).slice(0, 8);
  }, [c.galleryPhotos, hidePhotos]);

  const stories = useMemo(() => c.loveStory || [], [c.loveStory]);
  const groomInitial = (c.groomName || 'R').trim().charAt(0).toUpperCase();
  const brideInitial = (c.brideName || 'S').trim().charAt(0).toUpperCase();
  const hasReception =
    hasSection('reception') &&
    Boolean(c.receptionVenue?.trim() || c.receptionTime?.trim() || c.receptionDate?.trim());
  const mapSearchQuery =
    c.mapsQuery?.trim() || c.receptionVenue?.trim() || c.ceremonyVenue?.trim() || c.ceremonyAddress?.trim() || '';

  // QR check-in & share
  const { waShareUrl, qrDataUrl, copiedLink, copyInviteLink } = useInvitationShare(
    invitation.slug,
    `${c.groomName} & ${c.brideName}`,
    guestName
  );
  // Widescreen gallery carousel state
  const [slideIdx, setSlideIdx] = useState(0);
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
    const el = rootRef.current?.querySelector(`[data-mc-sec="${id}"]`) as HTMLElement | null;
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
        session: 'Black-Tie Evening Soirée',
        message: rsvpMessage.trim(),
      });
      setRsvpDone('Kehadiran Anda telah tercatat.');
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
          relation: wishRelation.trim() || 'Tamu Undangan',
          message: wishText.trim(),
          attendanceBadge: rsvpStatus,
        });
      } else {
        setLocalWishes((prev) => [
          {
            id: `mc-${Date.now()}`,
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

  const groomIg = parseInstagram(c.groomInstagram);
  const brideIg = parseInstagram(c.brideInstagram);
  const mapsUrl = c.mapsUrl?.trim()
    ? c.mapsUrl.trim()
    : mapSearchQuery
      ? `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(mapSearchQuery)}`
      : '';

  return (
    <div
      ref={rootRef}
      className="relative w-full min-h-screen overflow-x-clip pb-24"
      style={{ backgroundColor: navy, color: PALETTE.moon, fontFamily: bodyFont }}
    >
      {/* 1. CELESTIAL HERO */}
      <section
        data-mc-sec="home"
        className={`relative ${heroPhoto ? 'min-h-[560px]' : 'min-h-[430px]'} flex flex-col justify-end px-6 py-10 overflow-hidden text-center`}
        style={
          !heroPhoto
            ? {
                background: `radial-gradient(ellipse at 50% 24%, #1A2B4D 0%, ${navy} 68%, #070C17 100%)`,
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
                  'linear-gradient(180deg, rgba(13,21,38,0.42) 0%, rgba(13,21,38,0.22) 38%, rgba(13,21,38,0.9) 85%, #0D1526 100%)',
              }}
            />
          </>
        ) : (
          <div className="relative z-10 flex justify-center mb-6">
            <StarfieldDots />
            <div
              className="w-28 h-36 rounded-full border flex items-center justify-center text-3xl tracking-widest"
              style={{ borderColor: silver, backgroundColor: slate, fontFamily: displayFont, color: silver }}
            >
              {groomInitial}&amp;{brideInitial}
            </div>
          </div>
        )}
        <div className="relative z-10 space-y-3">
          {c.coverTagline && (
            <p className="text-[10px] tracking-[0.28em] uppercase" style={{ color: silver }}>
              {c.coverTagline}
            </p>
          )}
          <p className="text-[10px] tracking-[0.34em] uppercase" style={{ color: silver }}>
            {formatDotDate(weddingDate)}
          </p>
          <h1
            className="text-6xl font-normal leading-[0.86] py-1"
            style={{ fontFamily: scriptFont, color: PALETTE.moon }}
          >
            {c.groomName} &amp; {c.brideName}
          </h1>
          {(hasSection('countdown') || hasSection('wedding_date')) && (
            <div className="max-w-xs mx-auto grid grid-cols-4 gap-2 pt-3 border-t tabular-nums" style={{ borderColor: PALETTE.border }}>
              {[
                { v: cd.days, l: 'Hari' },
                { v: cd.hours, l: 'Jam' },
                { v: cd.minutes, l: 'Menit' },
                { v: cd.seconds, l: 'Detik' },
              ].map((it) => (
                <div key={it.l}>
                  <p className="text-xl" style={{ fontFamily: displayFont, color: silver }}>
                    {String(it.v).padStart(2, '0')}
                  </p>
                  <p className="text-[9px] uppercase tracking-widest" style={{ color: PALETTE.muted }}>
                    {it.l}
                  </p>
                </div>
              ))}
            </div>
          )}
        </div>
      </section>

      {/* QUOTE */}
      {hasSection('couple_intro') && Boolean(c.openingQuote?.trim() || c.invitationHeadline?.trim()) && (
        <section className="px-6 py-10 text-center space-y-3">
          <MoonPhaseDivider color={silver} />
          {c.openingQuote?.trim() && (
            <>
              <p className="text-xs italic max-w-sm mx-auto leading-relaxed" style={{ color: PALETTE.muted }}>
                “{c.openingQuote}”
              </p>
              {c.openingQuoteSource && (
                <p className="text-[10px] tracking-[0.22em] uppercase" style={{ color: silver }}>
                  — {c.openingQuoteSource}
                </p>
              )}
            </>
          )}
          {c.invitationHeadline && (
            <p className="text-xs max-w-sm mx-auto leading-relaxed pt-1" style={{ color: PALETTE.moon }}>
              {c.invitationHeadline}
            </p>
          )}
        </section>
      )}

      {/* 2. CIRCULAR SILVER-RIMMED MEDALLION PROFILES */}
      {hasSection('profiles') && (
        <section data-mc-sec="couple" className="px-6 py-10 space-y-10">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-8 max-w-lg mx-auto">
            {[
              {
                key: 'g',
                photo: portraits.groomPhoto,
                initial: groomInitial,
                label: 'The Groom',
                name: c.groomFullName || c.groomName,
                parents: hasSection('parents')
                  ? formatParentLine('Putra', c.groomFather, c.groomMother)
                  : '',
                bio: c.groomBio,
                ig: groomIg,
                reveal: 'reveal-item reveal-child-left',
              },
              {
                key: 'b',
                photo: portraits.bridePhoto,
                initial: brideInitial,
                label: 'The Bride',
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
                <div className={`relative mx-auto ${p.photo?.trim() ? 'w-40 h-40' : 'w-24 h-24'}`}>
                  <div
                    aria-hidden="true"
                    className="absolute -inset-2 rounded-full border border-dashed"
                    style={{ borderColor: 'rgba(201,212,227,0.34)' }}
                  />
                  <div
                    className="w-full h-full rounded-full overflow-hidden border p-1 flex items-center justify-center"
                    style={{ borderColor: silver, backgroundColor: slate }}
                  >
                    {p.photo?.trim() ? (
                      <SafeImage
                        src={p.photo}
                        alt={p.name}
                        className="w-full h-full rounded-full object-cover object-top"
                      />
                    ) : (
                      <span className="text-3xl" style={{ fontFamily: displayFont, color: silver }}>
                        {p.initial}
                      </span>
                    )}
                  </div>
                </div>
                <p className="text-[10px] tracking-[0.26em] uppercase pt-2" style={{ color: silver }}>
                  {p.label}
                </p>
                <h3 className="text-lg font-normal" style={{ fontFamily: displayFont }}>
                  {p.name}
                </h3>
                {p.parents && (
                  <p className="text-xs leading-relaxed" style={{ color: PALETTE.muted }}>
                    {p.parents}
                  </p>
                )}
                {p.bio && (
                  <p className="text-xs leading-relaxed" style={{ color: `${PALETTE.moon}BF` }}>
                    {p.bio}
                  </p>
                )}
                {p.ig && (
                  <a
                    href={p.ig.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 text-xs hover:underline"
                    style={{ color: silver }}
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

      {/* 3. CONSTELLATION SPINE TIMELINE */}
      {hasSection('love_story') && stories.length > 0 && (
        <section data-mc-sec="story" className="px-6 py-12 relative">
          <ScrollRevealItem className="text-center mb-10 space-y-1">
            <p className="text-[10px] tracking-[0.3em] uppercase" style={{ color: silver }}>
              Constellation
            </p>
            <h2 className="text-2xl font-normal" style={{ fontFamily: displayFont }}>
              Kisah Cinta Kami
            </h2>
          </ScrollRevealItem>

          <div className="relative max-w-md mx-auto pl-7 space-y-7">
            <span
              aria-hidden="true"
              className="absolute left-2 top-2 bottom-2 w-px"
              style={{ backgroundColor: 'rgba(201,212,227,0.32)' }}
            />
            {stories.map((st, idx) => (
              <ScrollRevealItem key={st.id || idx} batchStepMs={200} className="relative text-left space-y-1">
                <span
                  aria-hidden="true"
                  className="absolute -left-[25px] top-1.5 w-2.5 h-2.5 rounded-full"
                  style={{ backgroundColor: silver, boxShadow: '0 0 10px rgba(201,212,227,0.7)' }}
                />
                <p className="text-xs tabular-nums tracking-[0.2em]" style={{ color: silver }}>
                  {st.year}
                </p>
                <h3 className="text-sm font-semibold">{st.title}</h3>
                <p className="text-xs leading-relaxed" style={{ color: PALETTE.muted }}>
                  {st.description}
                </p>
              </ScrollRevealItem>
            ))}
          </div>
        </section>
      )}

      {/* 4. BLACK-TIE GALA PASS EVENT CARDS */}
      {(hasSection('ceremony') || hasSection('reception')) && (
        <section data-mc-sec="events" className="px-6 py-12 space-y-5">
          <ScrollRevealItem className="text-center space-y-1">
            <p className="text-[10px] tracking-[0.3em] uppercase" style={{ color: silver }}>
              Evening Itinerary
            </p>
            <h2 className="text-2xl font-normal" style={{ fontFamily: displayFont }}>
              Jadwal Acara
            </h2>
          </ScrollRevealItem>

          <div className="max-w-md mx-auto space-y-4">
            {[
              hasSection('ceremony')
                ? {
                    tag: c.ceremonyTitle || 'Akad Nikah',
                    date: formatLongDateId(c.ceremonyDate),
                    time: c.ceremonyTime || '',
                    venue: c.ceremonyVenue || '',
                    addr: c.ceremonyAddress || '',
                    reveal: 'reveal-item reveal-child-left',
                  }
                : null,
              hasReception
                ? {
                    tag: c.receptionTitle || 'Resepsi Pernikahan',
                    date: formatLongDateId(c.receptionDate || c.ceremonyDate),
                    time: c.receptionTime || '',
                    venue: c.receptionVenue || c.ceremonyVenue || '',
                    addr: c.receptionAddress || c.ceremonyAddress || '',
                    reveal: 'reveal-item reveal-child-right',
                  }
                : null,
            ]
              .filter(Boolean)
              .map((ev) => (
                <ScrollRevealItem
                  key={ev!.tag}
                  baseClass={ev!.reveal}
                  batchStepMs={240}
                  className="rounded-xl border overflow-hidden"
                  style={{ borderColor: PALETTE.border, backgroundColor: slate }}
                >
                  <div className="p-5 text-left space-y-1.5">
                    <p className="text-[10px] tracking-[0.28em] uppercase" style={{ color: silver }}>
                      {ev!.tag}
                    </p>
                    {ev!.date && (
                      <h3 className="text-lg font-normal" style={{ fontFamily: displayFont }}>
                        {ev!.date}
                      </h3>
                    )}
                    {ev!.time?.trim() && (
                      <p className="text-xs tabular-nums" style={{ color: silver }}>
                        {ev!.time}
                      </p>
                    )}
                  </div>
                  {(ev!.venue?.trim() || ev!.addr?.trim()) && (
                    <div
                      className="border-t border-dashed px-5 py-3.5 text-left"
                      style={{ borderColor: PALETTE.border, backgroundColor: 'rgba(13,21,38,0.5)' }}
                    >
                      {ev!.venue?.trim() && <p className="text-xs font-medium">{ev!.venue}</p>}
                      {ev!.addr?.trim() && (
                        <p className="text-[11px] mt-0.5" style={{ color: PALETTE.muted }}>
                          {ev!.addr}
                        </p>
                      )}
                    </div>
                  )}
                </ScrollRevealItem>
              ))}
          </div>

          <div className="flex flex-wrap justify-center gap-3 pt-2">
            <a
              href={buildCalendarUrl(
                `Pernikahan ${c.groomName} & ${c.brideName}`,
                weddingDate,
                c.receptionVenue || c.ceremonyVenue || 'Venue',
                `Undangan ${c.groomName} & ${c.brideName}`
              )}
              target="_blank"
              rel="noopener noreferrer"
              className="min-h-[42px] px-5 py-2 rounded-full border text-xs inline-flex items-center gap-2"
              style={{ borderColor: silver, color: silver }}
            >
              <Calendar className="w-3.5 h-3.5" />
              <span>Simpan Tanggal</span>
            </a>
            {mapsUrl && (
              <a
                href={mapsUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="min-h-[42px] px-5 py-2 rounded-full text-xs font-semibold inline-flex items-center gap-2"
                style={{ backgroundColor: silver, color: navy }}
              >
                <MapPin className="w-3.5 h-3.5" />
                <span>Lokasi</span>
                <ExternalLink className="w-3 h-3" />
              </a>
            )}
          </div>
        </section>
      )}

      {/* 5. WIDESCREEN CAROUSEL GALLERY */}
      {hasSection('gallery') && gallery.length > 0 && (
        <section data-mc-sec="gallery" className="px-6 py-12 space-y-5">
          <div className="flex items-center justify-between max-w-md mx-auto">
            <div className="text-left">
              <p className="text-[10px] tracking-[0.28em] uppercase" style={{ color: silver }}>
                Gallery
              </p>
              <h2 className="text-2xl font-normal" style={{ fontFamily: displayFont }}>
                Potret Malam
              </h2>
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                aria-label="Foto sebelumnya"
                onClick={() => setSlideIdx((i) => (i - 1 + gallery.length) % gallery.length)}
                className="w-9 h-9 rounded-full border flex items-center justify-center cursor-pointer"
                style={{ borderColor: PALETTE.border, color: silver }}
              >
                <ChevronLeft className="w-4 h-4" />
              </button>
              <button
                type="button"
                aria-label="Foto berikutnya"
                onClick={() => setSlideIdx((i) => (i + 1) % gallery.length)}
                className="w-9 h-9 rounded-full border flex items-center justify-center cursor-pointer"
                style={{ borderColor: PALETTE.border, color: silver }}
              >
                <ChevronRight className="w-4 h-4" />
              </button>
            </div>
          </div>

          <div className="max-w-md mx-auto space-y-3">
            <button
              type="button"
              onClick={() => setLightboxIdx(slideIdx)}
              className="w-full aspect-[4/3] rounded-xl overflow-hidden border block cursor-pointer"
              style={{ borderColor: PALETTE.border }}
            >
              <SafeImage
                src={gallery[slideIdx]}
                alt={`Foto ${slideIdx + 1}`}
                className="w-full h-full object-cover object-top"
              />
            </button>
            <div className="grid grid-cols-4 gap-2">
              {gallery.slice(0, 4).map((img, i) => (
                <button
                  key={`${img}-${i}`}
                  type="button"
                  onClick={() => setSlideIdx(i)}
                  className="aspect-square rounded-lg overflow-hidden border cursor-pointer transition-opacity"
                  style={{
                    borderColor: i === slideIdx ? silver : 'transparent',
                    opacity: i === slideIdx ? 1 : 0.55,
                  }}
                >
                  <SafeImage src={img} alt={`Thumb ${i + 1}`} className="w-full h-full object-cover object-top" />
                </button>
              ))}
            </div>
          </div>
        </section>
      )}

      {/* 6. RSVP & WISHES */}
      {(hasSection('rsvp') || hasSection('guestbook')) && (
        <section data-mc-sec="rsvp" className="px-6 py-12 space-y-8">
          <div className="max-w-md mx-auto space-y-8">
            {hasSection('rsvp') && (
              <div
                className="rounded-xl border p-6 space-y-4"
                style={{ borderColor: PALETTE.border, backgroundColor: slate }}
              >
                <h2 className="text-2xl text-center font-normal" style={{ fontFamily: displayFont }}>
                  RSVP Kehadiran
                </h2>
                <form onSubmit={handleRsvp} className="space-y-3">
                  <input
                    required
                    value={rsvpName}
                    onChange={(e) => setRsvpName(e.target.value)}
                    placeholder="Nama lengkap"
                    className="w-full px-3.5 py-2.5 rounded-lg border bg-[#0D1526] text-sm focus:outline-none"
                    style={{ borderColor: PALETTE.border, color: PALETTE.moon }}
                  />
                  <div className="grid grid-cols-2 gap-2.5">
                    <input
                      value={rsvpPhone}
                      onChange={(e) => setRsvpPhone(e.target.value)}
                      placeholder="WhatsApp"
                      className="px-3.5 py-2.5 rounded-lg border bg-[#0D1526] text-xs"
                      style={{ borderColor: PALETTE.border, color: PALETTE.moon }}
                    />
                    <select
                      value={rsvpCount}
                      onChange={(e) => setRsvpCount(Number(e.target.value))}
                      disabled={rsvpStatus === 'not_attending'}
                      className="px-3.5 py-2.5 rounded-lg border bg-[#0D1526] text-xs"
                      style={{ borderColor: PALETTE.border, color: PALETTE.moon }}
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
                        className="py-2.5 rounded-lg border text-xs cursor-pointer"
                        style={{
                          borderColor: rsvpStatus === opt.id ? silver : PALETTE.border,
                          backgroundColor: rsvpStatus === opt.id ? silver : 'transparent',
                          color: rsvpStatus === opt.id ? navy : PALETTE.moon,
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
                    placeholder="Pesan singkat..."
                    className="w-full px-3.5 py-2.5 rounded-lg border bg-[#0D1526] text-xs"
                    style={{ borderColor: PALETTE.border, color: PALETTE.moon }}
                  />
                  <button
                    type="submit"
                    disabled={rsvpBusy}
                    className="w-full min-h-[44px] rounded-full text-xs font-semibold tracking-[0.18em] uppercase cursor-pointer"
                    style={{ backgroundColor: silver, color: navy }}
                  >
                    {rsvpBusy ? 'Menyimpan...' : 'Kirim Konfirmasi'}
                  </button>
                  {rsvpDone && (
                    <p className="text-xs text-center" style={{ color: silver }}>
                      {rsvpDone}
                    </p>
                  )}
                </form>
              </div>
            )}

            {hasSection('guestbook') && (
              <div className="space-y-4">
                <h3 className="text-xl text-center font-normal" style={{ fontFamily: displayFont }}>
                  Doa &amp; Ucapan
                </h3>
                <form onSubmit={handleWish} className="space-y-2.5">
                  <div className="grid grid-cols-2 gap-2.5">
                    <input
                      required
                      value={wishName}
                      onChange={(e) => setWishName(e.target.value)}
                      placeholder="Nama"
                      className="px-3 py-2 rounded-lg border bg-[#152038] text-xs"
                      style={{ borderColor: PALETTE.border, color: PALETTE.moon }}
                    />
                    <input
                      value={wishRelation}
                      onChange={(e) => setWishRelation(e.target.value)}
                      placeholder="Hubungan"
                      className="px-3 py-2 rounded-lg border bg-[#152038] text-xs"
                      style={{ borderColor: PALETTE.border, color: PALETTE.moon }}
                    />
                  </div>
                  <textarea
                    rows={2}
                    required
                    value={wishText}
                    onChange={(e) => setWishText(e.target.value)}
                    placeholder="Tulis ucapan..."
                    className="w-full px-3 py-2 rounded-lg border bg-[#152038] text-xs"
                    style={{ borderColor: PALETTE.border, color: PALETTE.moon }}
                  />
                  <button
                    type="submit"
                    disabled={wishBusy}
                    className="min-h-[40px] px-5 rounded-full border text-xs inline-flex items-center gap-2 cursor-pointer"
                    style={{ borderColor: silver, color: silver }}
                  >
                    <Send className="w-3.5 h-3.5" />
                    <span>{wishBusy ? 'Mengirim...' : 'Kirim Ucapan'}</span>
                  </button>
                </form>
                <div className="space-y-2.5 max-h-[280px] overflow-y-auto">
                  {localWishes.map((w, idx) => (
                    <div
                      key={w.id || idx}
                      className="border-b pb-3 text-left"
                      style={{ borderColor: PALETTE.border }}
                    >
                      <p className="text-xs font-semibold">
                        {w.authorName}{' '}
                        <span className="font-normal" style={{ color: silver }}>
                          · {w.relation || 'Tamu'}
                        </span>
                      </p>
                      <p className="text-xs mt-0.5" style={{ color: PALETTE.muted }}>
                        {w.message}
                      </p>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        </section>
      )}

      {/* 7. DIGITAL GIFT */}
      {hasSection('gift') && Boolean(c.giftAccounts?.length || c.giftNote) && (
        <section className="px-6 py-8">
          <div className="max-w-sm mx-auto space-y-3 text-center">
            <Gift className="w-5 h-5 mx-auto" style={{ color: silver }} />
            <h2 className="text-2xl font-normal" style={{ fontFamily: displayFont }}>
              Amplop Digital
            </h2>
            {c.giftNote && (
              <p className="text-xs leading-relaxed" style={{ color: PALETTE.muted }}>
                {c.giftNote}
              </p>
            )}
            {c.giftAccounts?.map((acc, idx) => {
              const key = acc.id || `mc-g-${idx}`;
              return (
                <div
                  key={key}
                  className="rounded-xl border p-4 flex items-center justify-between gap-3"
                  style={{ borderColor: PALETTE.border, backgroundColor: slate }}
                >
                  <div className="text-left min-w-0">
                    <p className="text-[10px] tracking-[0.2em] uppercase" style={{ color: silver }}>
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
                    className="shrink-0 min-h-[38px] px-3 rounded-full border text-xs inline-flex items-center gap-1 cursor-pointer"
                    style={{ borderColor: silver, color: silver }}
                  >
                    {copiedKey === key ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                    <span>{copiedKey === key ? 'Disalin' : 'Salin'}</span>
                  </button>
                </div>
              );
            })}
          </div>
        </section>
      )}

      {/* 7B. QR CHECK-IN & BAGIKAN */}
      {(hasSection('qrcode') || hasSection('whatsapp_share')) && (
        <section className="px-6 py-8">
          <div
            className="max-w-sm mx-auto rounded-xl border p-6 text-center space-y-4"
            style={{ borderColor: PALETTE.border, backgroundColor: slate }}
          >
            <p className="text-[10px] tracking-[0.28em] uppercase" style={{ color: silver }}>
              Akses Tamu &amp; Bagikan
            </p>
            <h2 className="text-xl font-normal" style={{ fontFamily: displayFont }}>
              Tiket Check-In Digital
            </h2>
            {hasSection('qrcode') && qrDataUrl && (
              <div className="flex flex-col items-center space-y-2">
                <div className="p-2 rounded-xl bg-white border" style={{ borderColor: PALETTE.border }}>
                  <img src={qrDataUrl} alt="QR Check-In Undangan" className="w-32 h-32 object-contain" />
                </div>
                <p className="text-xs inline-flex items-center gap-1.5" style={{ color: silver }}>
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
                  className="min-h-[40px] px-4 py-2 rounded-full text-xs font-semibold inline-flex items-center gap-2"
                  style={{ backgroundColor: silver, color: navy }}
                >
                  <Share2 className="w-3.5 h-3.5" />
                  <span>Bagikan WhatsApp</span>
                </a>
                <button
                  type="button"
                  onClick={copyInviteLink}
                  className="min-h-[40px] px-4 py-2 rounded-full border text-xs inline-flex items-center gap-2 cursor-pointer"
                  style={{ borderColor: PALETTE.border, color: PALETTE.moon }}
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
          <MoonPhaseDivider color={silver} />
          {c.closingMessage?.trim() && (
            <p className="text-xs max-w-sm mx-auto leading-relaxed" style={{ color: PALETTE.muted }}>
              {c.closingMessage}
            </p>
          )}
          <p className="text-6xl leading-[0.86] py-1" style={{ fontFamily: scriptFont, color: silver }}>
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
          aria-label="Navigasi Nocturne Starlight"
          className="pointer-events-auto inline-flex items-center gap-1 px-2 py-1.5 rounded-full border backdrop-blur-md shadow-xl"
          style={{ backgroundColor: 'rgba(13,21,38,0.92)', borderColor: PALETTE.border }}
        >
          {[
            { id: 'home', icon: Home, label: 'Beranda', show: true },
            { id: 'couple', icon: Heart, label: 'Mempelai', show: hasSection('profiles') },
            { id: 'story', icon: Calendar, label: 'Kisah', show: hasSection('love_story') && stories.length > 0 },
            { id: 'gallery', icon: ImageIcon, label: 'Galeri', show: hasSection('gallery') && gallery.length > 0 },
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
                className="w-9 h-9 rounded-full flex items-center justify-center cursor-pointer"
                style={{
                  backgroundColor: active ? silver : 'transparent',
                  color: active ? navy : PALETTE.moon,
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
              style={{ borderColor: PALETTE.border, color: silver }}
            >
              {audioPlaying ? <Volume2 className="w-4 h-4" /> : <Play className="w-4 h-4" />}
            </button>
          )}
        </nav>
      </div>
    </div>
  );
};
