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

interface TerracottaVillaProps {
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
  alabaster: '#F6EFE6',
  sand: '#E7D7C5',
  terracotta: '#B55E3F',
  terracottaDeep: '#95492F',
  olive: '#2E3524',
  ink: '#2E261F',
  muted: '#6A5B4D',
  border: 'rgba(181, 94, 63, 0.26)',
};

function parseDateSafe(raw?: string): Date {
  if (!raw) return new Date(Date.now() + 30 * 86400000);
  const d = new Date(raw);
  return Number.isNaN(d.getTime()) ? new Date(Date.now() + 30 * 86400000) : d;
}

function formatLongDateId(raw?: string): string {
  if (!raw) return 'Sabtu, 14 November 2026';
  const d = new Date(raw);
  if (Number.isNaN(d.getTime())) return raw;
  return new Intl.DateTimeFormat('id-ID', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  }).format(d);
}

function formatShortDate(d: Date): string {
  return `${String(d.getDate()).padStart(2, '0')} / ${String(d.getMonth() + 1).padStart(
    2,
    '0'
  )} / ${d.getFullYear()}`;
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

/** Delicate curved olive sprig SVG matching Mediterranean terracotta villa motif */
const OliveSprig: React.FC<{ color?: string; className?: string }> = ({
  color = PALETTE.olive,
  className = 'w-14 h-6',
}) => (
  <svg viewBox="0 0 90 36" fill="none" aria-hidden="true" className={className}>
    <path d="M4 28 C28 18, 56 16, 86 10" stroke={color} strokeWidth="1.2" strokeLinecap="round" />
    {[
      'M20 22 C14 14, 18 8, 25 14 Z',
      'M36 18 C32 9, 39 6, 42 15 Z',
      'M54 15 C52 6, 60 5, 61 14 Z',
      'M30 21 C34 29, 26 32, 23 23 Z',
      'M48 18 C52 26, 44 29, 41 20 Z',
      'M68 13 C72 20, 65 23, 62 15 Z',
    ].map((d, i) => (
      <path key={i} d={d} fill={color} fillOpacity="0.65" />
    ))}
  </svg>
);

// ==================== 1. SPLASH: SUNLIT TERRACOTTA KEYHOLE ARCH ====================

export const TerracottaVillaSplash: React.FC<
  Pick<
    TerracottaVillaProps,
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
  const clay = ov.primaryColor || PALETTE.terracotta;
  const displayFont =
    ov.displayFont || template.typography.displayFont || '"Fraunces", Georgia, serif';
  const scriptFont = template.typography.accentFont || '"Beau Rivage", "Allura", cursive';
  const bodyFont = ov.bodyFont || template.typography.bodyFont || '"Manrope", sans-serif';
  const hidePhotos = Boolean(c.hidePhotos);
  const heroPhoto = hidePhotos
    ? ''
    : c.coverPhoto && c.coverPhoto !== GENERATED_ASSETS.weddingCoupleHero
      ? c.coverPhoto
      : GENERATED_ASSETS.terracottaVillaCover;
  const gInit = (c.groomName || 'R').trim().charAt(0).toUpperCase();
  const bInit = (c.brideName || 'S').trim().charAt(0).toUpperCase();
  const weddingDate = useMemo(
    () => parseDateSafe(c.weddingDateIso || c.ceremonyDate),
    [c.weddingDateIso, c.ceremonyDate]
  );

  return (
    <div
      className={`relative w-full ${
        mode === 'preview' ? 'min-h-[680px] h-full' : 'min-h-[100dvh]'
      } flex flex-col justify-between overflow-hidden`}
      style={{ backgroundColor: clay, color: PALETTE.alabaster, fontFamily: bodyFont }}
    >
      {/* Top bar */}
      <div className="relative z-10 flex items-center justify-between px-6 pt-6">
        <span className="text-[11px] tracking-[0.22em] uppercase text-[#F6EFE6]/85">
          {c.coverTagline || 'Sunlit Villa Edition'}
        </span>
        {invitation.music?.enabled && (
          <button
            type="button"
            onClick={onToggleAudio}
            aria-label={audioPlaying ? 'Jeda musik' : 'Putar musik'}
            className="w-9 h-9 rounded-full border border-[#F6EFE6]/40 flex items-center justify-center cursor-pointer"
          >
            {audioPlaying ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
          </button>
        )}
      </div>

      {/* Center arched keyhole photo + warm script title */}
      <div className="relative z-10 flex-1 flex flex-col items-center justify-center px-6 py-4 text-center space-y-4">
        {heroPhoto ? (
          <div
            className="relative w-full max-w-[260px] aspect-[3/4] overflow-hidden shadow-[0_24px_50px_rgba(46,38,31,0.32)] p-1.5"
            style={{
              borderRadius: '999px 999px 24px 24px',
              backgroundColor: PALETTE.alabaster,
            }}
          >
            <SafeImage
              src={heroPhoto}
              alt={`${c.groomName} & ${c.brideName}`}
              eager
              className="w-full h-full object-cover object-top"
              style={{ borderRadius: '999px 999px 18px 18px' }}
            />
          </div>
        ) : (
          <div
            className="w-40 h-52 flex flex-col items-center justify-center gap-2 border p-4 shadow-[0_18px_40px_rgba(46,38,31,0.2)]"
            style={{
              borderRadius: '999px 999px 22px 22px',
              backgroundColor: PALETTE.alabaster,
              borderColor: 'rgba(46,53,36,0.2)',
              color: PALETTE.olive,
            }}
          >
            <OliveSprig color={PALETTE.olive} className="w-14 h-6" />
            <span className="text-4xl font-normal tracking-wider" style={{ fontFamily: displayFont }}>
              {gInit} &amp; {bInit}
            </span>
          </div>
        )}

        <div className="space-y-1">
          <h1
            className="text-5xl sm:text-6xl font-normal leading-[0.95] open-stagger-1"
            style={{ fontFamily: scriptFont, color: PALETTE.alabaster }}
          >
            {c.groomName} &amp; {c.brideName}
          </h1>
          <p className="text-xs text-[#F6EFE6]/90 open-stagger-2">
            Kepada Yth. <strong className="font-semibold text-white">{guestName || 'Tamu Undangan'}</strong>
          </p>
        </div>

        <button
          type="button"
          onClick={onOpenInvitation}
          className="min-h-[44px] px-8 py-2.5 rounded-full text-xs font-semibold tracking-[0.16em] uppercase transition-transform hover:scale-[1.02] cursor-pointer open-stagger-3"
          style={{ backgroundColor: PALETTE.alabaster, color: PALETTE.olive }}
        >
          Buka Undangan
        </button>
      </div>

      {/* Bottom Olive Agenda Ribbon */}
      <div
        className="relative z-10 px-6 py-3.5 flex items-center justify-between gap-2 text-[11px] tabular-nums"
        style={{ backgroundColor: PALETTE.olive, color: PALETTE.alabaster }}
      >
        <span className="truncate">{c.ceremonyVenue?.trim() || ''}</span>
        <span style={{ fontFamily: displayFont }} className="whitespace-nowrap shrink-0">
          {formatShortDate(weddingDate)}
        </span>
      </div>
    </div>
  );
};

// ==================== 2. OPENED EXPERIENCE: SUNLIT CLAY ====================

export const TerracottaVillaExperience: React.FC<TerracottaVillaProps> = ({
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
  const clay = ov.primaryColor || PALETTE.terracotta;
  const displayFont =
    ov.displayFont || template.typography.displayFont || '"Fraunces", Georgia, serif';
  const scriptFont = template.typography.accentFont || '"Beau Rivage", "Allura", cursive';
  const bodyFont = ov.bodyFont || template.typography.bodyFont || '"Manrope", sans-serif';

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
  const { waShareUrl, qrDataUrl, copiedLink, copyInviteLink } = useInvitationShare(
    invitation.slug,
    `${c.groomName} & ${c.brideName}`,
    guestName
  );
  const hidePhotos = Boolean(c.hidePhotos);
  const gInit = (c.groomName || 'R').trim().charAt(0).toUpperCase();
  const bInit = (c.brideName || 'S').trim().charAt(0).toUpperCase();
  const portraits = useMemo(
    () => resolveCouplePortraits(c, { heroVariant: 'terracotta-desert', isDark: false }),
    [c]
  );
  const heroPhoto = hidePhotos
    ? ''
    : c.coverPhoto && c.coverPhoto !== GENERATED_ASSETS.weddingCoupleHero
      ? c.coverPhoto
      : GENERATED_ASSETS.terracottaVillaCover;

  const gallery = useMemo(() => {
    if (hidePhotos) return [];
    return (c.galleryPhotos || []).filter((u) => Boolean(u && u.trim()));
  }, [hidePhotos, c.galleryPhotos]);

  const stories = useMemo(() => c.loveStory || [], [c.loveStory]);
  const hasReception =
    hasSection('reception') &&
    Boolean(c.receptionVenue?.trim() || c.receptionTime?.trim() || c.receptionDate?.trim());

  // Interactive swipeable story card deck state
  const [storyIdx, setStoryIdx] = useState(0);
  const activeStory = stories.length > 0 ? stories[storyIdx % stories.length] : null;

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
    const el = rootRef.current?.querySelector(`[data-tv-sec="${id}"]`) as HTMLElement | null;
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
        session: 'Akad & Resepsi',
        message: rsvpMessage.trim(),
      });
      setRsvpDone('Terima kasih, kehadiran Anda telah dikonfirmasi.');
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
          relation: wishRelation.trim() || 'Sahabat',
          message: wishText.trim(),
          attendanceBadge: rsvpStatus,
        });
      } else {
        setLocalWishes((prev) => [
          {
            id: `tv-${Date.now()}`,
            invitationId: invitation.id,
            ownerId: invitation.ownerId,
            isPublic: true,
            authorName: wishName.trim(),
            relation: wishRelation.trim() || 'Sahabat',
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
  const groomParentLine = hasSection('parents')
    ? formatParentLine('Putra', c.groomFather, c.groomMother)
    : '';
  const brideParentLine = hasSection('parents')
    ? formatParentLine('Putri', c.brideFather, c.brideMother)
    : '';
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
      style={{ backgroundColor: PALETTE.alabaster, color: PALETTE.ink, fontFamily: bodyFont }}
    >
      {/* 1. SUNLIT HERO */}
      <section data-tv-sec="home" className="relative px-6 pt-10 pb-12 text-center space-y-5">
        <div className="flex justify-center">
          <OliveSprig color={PALETTE.olive} className="w-20 h-8" />
        </div>
        <div className="space-y-1">
          <p className="text-[11px] tracking-[0.26em] uppercase" style={{ color: clay }}>
            {c.coverTagline || 'We Are Getting Married'}
          </p>
          <h1
            className="text-5xl sm:text-6xl font-normal leading-[0.95]"
            style={{ fontFamily: scriptFont, color: PALETTE.olive }}
          >
            {c.groomName} <span style={{ color: clay }}>&amp;</span> {c.brideName}
          </h1>
          <p className="text-xs pt-1 tabular-nums" style={{ color: PALETTE.muted }}>
            {formatLongDateId(c.ceremonyDate)}
            {c.ceremonyVenue ? ` · ${c.ceremonyVenue}` : ''}
          </p>
        </div>
        {heroPhoto ? (
          <div
            className="max-w-sm mx-auto aspect-[4/5] overflow-hidden p-2 shadow-sm"
            style={{
              borderRadius: '999px 999px 20px 20px',
              backgroundColor: PALETTE.sand,
            }}
          >
            <SafeImage
              src={heroPhoto}
              alt={`${c.groomName} & ${c.brideName}`}
              eager
              className="w-full h-full object-cover object-top"
              style={{ borderRadius: '999px 999px 14px 14px' }}
            />
          </div>
        ) : (
          <div
            className="max-w-[200px] mx-auto py-8 px-4 border flex flex-col items-center justify-center gap-2"
            style={{
              borderRadius: '999px 999px 20px 20px',
              backgroundColor: PALETTE.sand,
              borderColor: PALETTE.border,
            }}
          >
            <span className="text-4xl font-normal tracking-wider" style={{ fontFamily: displayFont, color: PALETTE.olive }}>
              {gInit} &amp; {bInit}
            </span>
          </div>
        )}
        {hasSection('couple_intro') && Boolean(c.openingQuote?.trim() || c.invitationHeadline?.trim()) && (
          <div className="space-y-2 max-w-sm mx-auto">
            {c.openingQuote?.trim() && (
              <p className="text-xs leading-relaxed italic" style={{ color: PALETTE.muted }}>
                “{c.openingQuote.trim()}”
              </p>
            )}
            {c.openingQuoteSource?.trim() && (
              <p className="text-[10px] tracking-[0.22em] uppercase" style={{ color: clay }}>
                — {c.openingQuoteSource.trim()}
              </p>
            )}
            {c.invitationHeadline?.trim() && (
              <p className="text-xs leading-relaxed pt-1" style={{ color: PALETTE.ink }}>
                {c.invitationHeadline.trim()}
              </p>
            )}
          </div>
        )}
        {(hasSection('countdown') || hasSection('wedding_date')) && (
          <div
            className="max-w-sm mx-auto grid grid-cols-4 gap-2 rounded-2xl p-3.5 tabular-nums border"
            style={{ backgroundColor: '#FFFFFF', borderColor: PALETTE.border }}
          >
            {[
              { v: cd.days, l: 'Hari' },
              { v: cd.hours, l: 'Jam' },
              { v: cd.minutes, l: 'Menit' },
              { v: cd.seconds, l: 'Detik' },
            ].map((it) => (
              <div key={it.l} className="text-center">
                <p className="text-xl font-normal" style={{ fontFamily: displayFont, color: clay }}>
                  {String(it.v).padStart(2, '0')}
                </p>
                <p className="text-[10px] uppercase tracking-wider" style={{ color: PALETTE.muted }}>
                  {it.l}
                </p>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* 2. ALTERNATING CLAY & CREAM COUPLE CARDS */}
      {hasSection('profiles') && (
        <section data-tv-sec="couple" className="px-6 py-10 space-y-5">
          <ScrollRevealItem className="text-center space-y-1 pb-2">
            <p className="text-[10px] tracking-[0.28em] uppercase" style={{ color: clay }}>
              The Couple
            </p>
            <h2 className="text-3xl font-normal" style={{ fontFamily: displayFont, color: PALETTE.olive }}>
              Dua Hati Satu Cerita
            </h2>
          </ScrollRevealItem>

          {/* Groom card — warm sand */}
          <ScrollRevealItem
            baseClass="reveal-item reveal-child-left"
            batchStepMs={260}
            className="max-w-lg mx-auto rounded-3xl p-5 flex flex-col sm:flex-row items-center gap-5 text-center sm:text-left"
            style={{ backgroundColor: PALETTE.sand }}
          >
            {portraits.groomPhoto?.trim() ? (
              <div
                className="w-36 shrink-0 aspect-[3/4] overflow-hidden"
                style={{ borderRadius: '999px 999px 16px 16px' }}
              >
                <SafeImage
                  src={portraits.groomPhoto}
                  alt={c.groomFullName || c.groomName}
                  className="w-full h-full object-cover object-top"
                />
              </div>
            ) : (
              <div
                className="w-20 h-24 shrink-0 flex items-center justify-center border"
                style={{
                  borderRadius: '999px 999px 14px 14px',
                  borderColor: PALETTE.border,
                  backgroundColor: PALETTE.alabaster,
                }}
              >
                <span className="text-2xl font-normal" style={{ fontFamily: displayFont, color: PALETTE.olive }}>
                  {gInit}
                </span>
              </div>
            )}
            <div className="space-y-1.5">
              <p className="text-[10px] tracking-[0.24em] uppercase" style={{ color: clay }}>
                Mempelai Pria
              </p>
              <h3 className="text-2xl font-normal leading-tight" style={{ fontFamily: displayFont, color: PALETTE.olive }}>
                {c.groomFullName || c.groomName}
              </h3>
              {groomParentLine && (
                <p className="text-xs leading-relaxed" style={{ color: PALETTE.muted }}>
                  {groomParentLine}
                </p>
              )}
              {c.groomBio && (
                <p className="text-xs leading-relaxed" style={{ color: PALETTE.ink }}>
                  {c.groomBio}
                </p>
              )}
              {groomIg && (
                <a
                  href={groomIg.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1 text-xs font-medium pt-1 hover:underline"
                  style={{ color: clay }}
                >
                  <Instagram className="w-3.5 h-3.5" />
                  <span>{groomIg.handle}</span>
                </a>
              )}
            </div>
          </ScrollRevealItem>

          {/* Bride card — terracotta clay */}
          <ScrollRevealItem
            baseClass="reveal-item reveal-child-right"
            batchStepMs={260}
            className="max-w-lg mx-auto rounded-3xl p-5 flex flex-col sm:flex-row-reverse items-center gap-5 text-center sm:text-right text-[#F6EFE6]"
            style={{ backgroundColor: clay }}
          >
            {portraits.bridePhoto?.trim() ? (
              <div
                className="w-36 shrink-0 aspect-[3/4] overflow-hidden"
                style={{ borderRadius: '999px 999px 16px 16px' }}
              >
                <SafeImage
                  src={portraits.bridePhoto}
                  alt={c.brideFullName || c.brideName}
                  className="w-full h-full object-cover object-top"
                />
              </div>
            ) : (
              <div
                className="w-20 h-24 shrink-0 flex items-center justify-center border"
                style={{
                  borderRadius: '999px 999px 14px 14px',
                  borderColor: 'rgba(246,239,230,0.45)',
                  backgroundColor: 'rgba(46,38,31,0.16)',
                }}
              >
                <span className="text-2xl font-normal text-[#F6EFE6]" style={{ fontFamily: displayFont }}>
                  {bInit}
                </span>
              </div>
            )}
            <div className="space-y-1.5">
              <p className="text-[10px] tracking-[0.24em] uppercase text-[#F6EFE6]/85">
                Mempelai Wanita
              </p>
              <h3 className="text-2xl font-normal leading-tight" style={{ fontFamily: displayFont }}>
                {c.brideFullName || c.brideName}
              </h3>
              {brideParentLine && (
                <p className="text-xs leading-relaxed text-[#F6EFE6]/85">
                  {brideParentLine}
                </p>
              )}
              {c.brideBio && (
                <p className="text-xs leading-relaxed text-[#F6EFE6]/90">
                  {c.brideBio}
                </p>
              )}
              {brideIg && (
                <a
                  href={brideIg.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1 text-xs font-medium pt-1 hover:underline text-white"
                >
                  <Instagram className="w-3.5 h-3.5" />
                  <span>{brideIg.handle}</span>
                </a>
              )}
            </div>
          </ScrollRevealItem>
        </section>
      )}

      {/* 3. INTERACTIVE SWIPEABLE STORY CARD DECK */}
      {hasSection('love_story') && activeStory && (
        <section data-tv-sec="story" className="px-6 py-12 space-y-6">
          <ScrollRevealItem className="text-center space-y-1">
            <p className="text-[10px] tracking-[0.28em] uppercase" style={{ color: clay }}>
              Love Story
            </p>
            <h2 className="text-3xl font-normal" style={{ fontFamily: displayFont, color: PALETTE.olive }}>
              Kisah Perjalanan
            </h2>
          </ScrollRevealItem>

          <div className="max-w-sm mx-auto">
            <div
              className="rounded-3xl p-7 text-center space-y-3 shadow-sm border min-h-[210px] flex flex-col justify-center"
              style={{ backgroundColor: '#FFFFFF', borderColor: PALETTE.border }}
            >
              <p className="text-3xl tabular-nums font-normal" style={{ fontFamily: displayFont, color: clay }}>
                {activeStory.year}
              </p>
              <h3 className="text-lg font-semibold" style={{ color: PALETTE.olive }}>
                {activeStory.title}
              </h3>
              <p className="text-xs leading-relaxed" style={{ color: PALETTE.muted }}>
                {activeStory.description}
              </p>
            </div>

            <div className="flex items-center justify-between gap-4 mt-4 px-2">
              <button
                type="button"
                onClick={() => setStoryIdx((i) => (i - 1 + stories.length) % stories.length)}
                aria-label="Cerita sebelumnya"
                className="w-10 h-10 rounded-full border flex items-center justify-center cursor-pointer"
                style={{ borderColor: PALETTE.border, color: PALETTE.olive }}
              >
                <ChevronLeft className="w-4 h-4" />
              </button>
              <div className="flex items-center gap-1.5">
                {stories.map((_, i) => (
                  <button
                    key={i}
                    type="button"
                    aria-label={`Babak ${i + 1}`}
                    onClick={() => setStoryIdx(i)}
                    className="h-2 rounded-full transition-all cursor-pointer"
                    style={{
                      width: i === storyIdx % stories.length ? '20px' : '8px',
                      backgroundColor: i === storyIdx % stories.length ? clay : PALETTE.sand,
                    }}
                  />
                ))}
              </div>
              <button
                type="button"
                onClick={() => setStoryIdx((i) => (i + 1) % stories.length)}
                aria-label="Cerita berikutnya"
                className="w-10 h-10 rounded-full border flex items-center justify-center cursor-pointer"
                style={{ borderColor: PALETTE.border, color: PALETTE.olive }}
              >
                <ChevronRight className="w-4 h-4" />
              </button>
            </div>
          </div>
        </section>
      )}

      {/* 4. BOLD TERRACOTTA SAVE-THE-DATE POSTER BLOCK */}
      {(hasSection('ceremony') || hasReception) && (
        <section
          data-tv-sec="events"
          className="px-6 py-14 my-2 text-[#F6EFE6]"
          style={{ backgroundColor: PALETTE.olive }}
        >
          <div className="max-w-lg mx-auto space-y-6 text-center">
            <OliveSprig color="#E7D7C5" className="w-16 h-7 mx-auto" />
            <div>
              <p className="text-[10px] tracking-[0.28em] uppercase text-[#E7D7C5]">
                Save The Date
              </p>
              <h2 className="text-4xl font-normal" style={{ fontFamily: scriptFont }}>
                Rangkaian Acara
              </h2>
            </div>

            <div className={`grid grid-cols-1 ${hasReception ? 'sm:grid-cols-2' : ''} gap-4`}>
              {hasSection('ceremony') && (
                <ScrollRevealItem
                  baseClass="reveal-item reveal-child-left"
                  batchStepMs={240}
                  className="p-6 text-center space-y-2"
                  style={{
                    borderRadius: '999px 999px 18px 18px',
                    backgroundColor: PALETTE.alabaster,
                    color: PALETTE.ink,
                  }}
                >
                  <p className="text-[10px] tracking-[0.22em] uppercase" style={{ color: clay }}>
                    {c.ceremonyTitle || 'Akad Nikah'}
                  </p>
                  <h3 className="text-base font-medium" style={{ fontFamily: displayFont, color: PALETTE.olive }}>
                    {formatLongDateId(c.ceremonyDate)}
                  </h3>
                  {c.ceremonyTime && (
                    <p className="text-xs font-semibold tabular-nums" style={{ color: clay }}>
                      {c.ceremonyTime}
                    </p>
                  )}
                  {(c.ceremonyVenue || c.ceremonyAddress) && (
                    <p className="text-xs pt-1" style={{ color: PALETTE.muted }}>
                      {c.ceremonyVenue && <strong className="block text-[#2E261F]">{c.ceremonyVenue}</strong>}
                      {c.ceremonyAddress || ''}
                    </p>
                  )}
                </ScrollRevealItem>
              )}
              {hasReception && (
                <ScrollRevealItem
                  baseClass="reveal-item reveal-child-right"
                  batchStepMs={240}
                  className="p-6 text-center space-y-2"
                  style={{
                    borderRadius: '999px 999px 18px 18px',
                    backgroundColor: clay,
                    color: '#FFFFFF',
                  }}
                >
                  <p className="text-[10px] tracking-[0.22em] uppercase text-[#F6EFE6]/90">
                    {c.receptionTitle || 'Resepsi'}
                  </p>
                  <h3 className="text-base font-medium" style={{ fontFamily: displayFont }}>
                    {formatLongDateId(c.receptionDate || c.ceremonyDate)}
                  </h3>
                  {c.receptionTime && (
                    <p className="text-xs font-semibold tabular-nums text-[#F6EFE6]">
                      {c.receptionTime}
                    </p>
                  )}
                  {(c.receptionVenue || c.ceremonyVenue || c.receptionAddress || c.ceremonyAddress) && (
                    <p className="text-xs pt-1 text-[#F6EFE6]/90">
                      <strong className="block text-white">{c.receptionVenue || c.ceremonyVenue}</strong>
                      {c.receptionAddress || c.ceremonyAddress || ''}
                    </p>
                  )}
                </ScrollRevealItem>
              )}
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
                className="min-h-[42px] px-5 py-2 rounded-full border border-[#E7D7C5] text-[#E7D7C5] text-xs font-medium inline-flex items-center gap-2"
              >
                <Calendar className="w-3.5 h-3.5" />
                <span>Kalender</span>
              </a>
              {mapsUrl && (
                <a
                  href={mapsUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="min-h-[42px] px-5 py-2 rounded-full text-xs font-semibold inline-flex items-center gap-2"
                  style={{ backgroundColor: PALETTE.alabaster, color: PALETTE.olive }}
                >
                  <MapPin className="w-3.5 h-3.5" />
                  <span>Buka Peta</span>
                  <ExternalLink className="w-3 h-3" />
                </a>
              )}
            </div>
          </div>
        </section>
      )}

      {/* 5. SUNLIT POLAROID GALLERY */}
      {hasSection('gallery') && gallery.length > 0 && (
        <section data-tv-sec="gallery" className="px-6 py-12 space-y-6">
          <ScrollRevealItem className="text-center space-y-1">
            <p className="text-[10px] tracking-[0.28em] uppercase" style={{ color: clay }}>
              Memories
            </p>
            <h2 className="text-3xl font-normal" style={{ fontFamily: displayFont, color: PALETTE.olive }}>
              Galeri Momen
            </h2>
          </ScrollRevealItem>
          <div className="grid grid-cols-2 gap-4 max-w-md mx-auto">
            {gallery.slice(0, 4).map((img, idx) => (
              <button
                key={`${img}-${idx}`}
                type="button"
                onClick={() => setLightboxIdx(idx)}
                className={`bg-white p-2 pb-6 shadow-md cursor-pointer transition-transform hover:scale-[1.03] ${
                  idx % 2 === 0 ? '-rotate-2' : 'rotate-2 translate-y-2'
                }`}
              >
                <div className="aspect-[4/5] overflow-hidden">
                  <SafeImage
                    src={img}
                    alt={`Polaroid ${idx + 1}`}
                    className="w-full h-full object-cover object-top"
                  />
                </div>
              </button>
            ))}
          </div>
        </section>
      )}

      {/* 6. RSVP & WISHES */}
      {(hasSection('rsvp') || hasSection('guestbook')) && (
        <section data-tv-sec="rsvp" className="px-6 py-12 space-y-8">
          <div className="max-w-md mx-auto space-y-8">
            {hasSection('rsvp') && (
              <div className="rounded-3xl p-6 space-y-4" style={{ backgroundColor: PALETTE.sand }}>
                <div className="text-center">
                  <h2 className="text-2xl font-normal" style={{ fontFamily: displayFont, color: PALETTE.olive }}>
                    Konfirmasi Kehadiran
                  </h2>
                </div>
                <form onSubmit={handleRsvp} className="space-y-3">
                  <input
                    required
                    value={rsvpName}
                    onChange={(e) => setRsvpName(e.target.value)}
                    placeholder="Nama lengkap"
                    className="w-full px-4 py-2.5 rounded-xl bg-white text-sm focus:outline-none"
                  />
                  <div className="grid grid-cols-2 gap-2.5">
                    <input
                      value={rsvpPhone}
                      onChange={(e) => setRsvpPhone(e.target.value)}
                      placeholder="No. WhatsApp"
                      className="px-3.5 py-2.5 rounded-xl bg-white text-xs focus:outline-none"
                    />
                    <select
                      value={rsvpCount}
                      onChange={(e) => setRsvpCount(Number(e.target.value))}
                      disabled={rsvpStatus === 'not_attending'}
                      className="px-3.5 py-2.5 rounded-xl bg-white text-xs"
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
                        className="py-2.5 rounded-xl text-xs font-medium cursor-pointer"
                        style={{
                          backgroundColor: rsvpStatus === opt.id ? clay : '#FFFFFF',
                          color: rsvpStatus === opt.id ? '#FFFFFF' : PALETTE.olive,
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
                    className="w-full px-4 py-2.5 rounded-xl bg-white text-xs focus:outline-none"
                  />
                  <button
                    type="submit"
                    disabled={rsvpBusy}
                    className="w-full min-h-[44px] rounded-full text-xs font-semibold tracking-[0.14em] uppercase text-white cursor-pointer"
                    style={{ backgroundColor: PALETTE.olive }}
                  >
                    {rsvpBusy ? 'Menyimpan...' : 'Kirim RSVP'}
                  </button>
                  {rsvpDone && (
                    <p className="text-xs text-center font-medium" style={{ color: PALETTE.olive }}>
                      {rsvpDone}
                    </p>
                  )}
                </form>
              </div>
            )}

            {hasSection('guestbook') && (
              <div className="space-y-4">
                <h3 className="text-2xl text-center font-normal" style={{ fontFamily: displayFont, color: PALETTE.olive }}>
                  Ucapan &amp; Doa
                </h3>
                <form onSubmit={handleWish} className="space-y-2.5">
                  <div className="grid grid-cols-2 gap-2.5">
                    <input
                      required
                      value={wishName}
                      onChange={(e) => setWishName(e.target.value)}
                      placeholder="Nama"
                      className="px-3.5 py-2.5 rounded-xl bg-white text-xs border"
                      style={{ borderColor: PALETTE.border }}
                    />
                    <input
                      value={wishRelation}
                      onChange={(e) => setWishRelation(e.target.value)}
                      placeholder="Hubungan"
                      className="px-3.5 py-2.5 rounded-xl bg-white text-xs border"
                      style={{ borderColor: PALETTE.border }}
                    />
                  </div>
                  <textarea
                    rows={2}
                    required
                    value={wishText}
                    onChange={(e) => setWishText(e.target.value)}
                    placeholder="Tulis ucapan hangat..."
                    className="w-full px-3.5 py-2.5 rounded-xl bg-white text-xs border"
                    style={{ borderColor: PALETTE.border }}
                  />
                  <button
                    type="submit"
                    disabled={wishBusy}
                    className="min-h-[40px] px-5 rounded-full text-xs font-medium text-white inline-flex items-center gap-2 cursor-pointer"
                    style={{ backgroundColor: clay }}
                  >
                    <Send className="w-3.5 h-3.5" />
                    <span>{wishBusy ? 'Mengirim...' : 'Kirim Ucapan'}</span>
                  </button>
                </form>
                <div className="space-y-2.5 max-h-[280px] overflow-y-auto">
                  {localWishes.map((w, idx) => (
                    <div key={w.id || idx} className="rounded-2xl bg-white p-3.5 text-left">
                      <p className="text-xs font-semibold" style={{ color: PALETTE.olive }}>
                        {w.authorName}{' '}
                        <span className="font-normal" style={{ color: clay }}>
                          · {w.relation || 'Tamu'}
                        </span>
                      </p>
                      <p className="text-xs mt-1" style={{ color: PALETTE.muted }}>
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
            <Gift className="w-5 h-5 mx-auto" style={{ color: clay }} />
            <h2 className="text-2xl font-normal" style={{ fontFamily: displayFont, color: PALETTE.olive }}>
              Tanda Kasih
            </h2>
            {c.giftNote && (
              <p className="text-xs leading-relaxed" style={{ color: PALETTE.muted }}>
                {c.giftNote}
              </p>
            )}
            {c.giftAccounts?.map((acc, idx) => {
              const key = acc.id || `tv-g-${idx}`;
              return (
                <div
                  key={key}
                  className="rounded-2xl bg-white p-4 border flex items-center justify-between gap-3"
                  style={{ borderColor: PALETTE.border }}
                >
                  <div className="text-left min-w-0">
                    <p className="text-[10px] tracking-[0.2em] uppercase" style={{ color: clay }}>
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
                    className="shrink-0 min-h-[38px] px-3.5 rounded-full text-xs text-white inline-flex items-center gap-1 cursor-pointer"
                    style={{ backgroundColor: PALETTE.olive }}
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
            className="max-w-sm mx-auto rounded-3xl bg-white border p-6 text-center space-y-4 shadow-xs"
            style={{ borderColor: PALETTE.border }}
          >
            <p className="text-[10px] tracking-[0.24em] uppercase" style={{ color: clay }}>
              Akses Tamu &amp; Bagikan
            </p>
            <h2 className="text-2xl font-normal" style={{ fontFamily: displayFont, color: PALETTE.olive }}>
              Tiket Check-In Digital
            </h2>
            {hasSection('qrcode') && qrDataUrl && (
              <div className="flex flex-col items-center space-y-2">
                <div className="p-2 rounded-2xl border bg-white" style={{ borderColor: PALETTE.border }}>
                  <img src={qrDataUrl} alt="QR Check-In Undangan" className="w-32 h-32 object-contain" />
                </div>
                <p className="text-xs font-medium inline-flex items-center gap-1.5" style={{ color: PALETTE.olive }}>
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
                  className="min-h-[40px] px-4 py-2 rounded-full text-xs font-medium text-white inline-flex items-center gap-2"
                  style={{ backgroundColor: PALETTE.olive }}
                >
                  <Share2 className="w-3.5 h-3.5" />
                  <span>Bagikan WhatsApp</span>
                </a>
                <button
                  type="button"
                  onClick={copyInviteLink}
                  className="min-h-[40px] px-4 py-2 rounded-full border text-xs font-medium inline-flex items-center gap-2 cursor-pointer"
                  style={{ borderColor: PALETTE.border, color: PALETTE.olive }}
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
          <OliveSprig color={clay} className="w-16 h-7 mx-auto" />
          {c.closingMessage?.trim() && (
            <p className="text-xs max-w-sm mx-auto leading-relaxed" style={{ color: PALETTE.muted }}>
              {c.closingMessage}
            </p>
          )}
          <p className="text-5xl leading-none" style={{ fontFamily: scriptFont, color: PALETTE.olive }}>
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
          aria-label="Navigasi Sunlit Clay"
          className="pointer-events-auto inline-flex items-center gap-1 px-2 py-1.5 rounded-full border backdrop-blur-md shadow-xl"
          style={{ backgroundColor: 'rgba(46,53,36,0.92)', borderColor: 'rgba(231,215,197,0.3)' }}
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
                  backgroundColor: active ? clay : 'transparent',
                  color: '#F6EFE6',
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
              className="w-9 h-9 rounded-full flex items-center justify-center border-l ml-0.5 pl-1 border-[#E7D7C5]/25 text-[#E7D7C5] cursor-pointer"
            >
              {audioPlaying ? <Volume2 className="w-4 h-4" /> : <Play className="w-4 h-4" />}
            </button>
          )}
        </nav>
      </div>
    </div>
  );
};
