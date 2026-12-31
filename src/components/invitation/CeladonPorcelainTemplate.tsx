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

interface CeladonPorcelainProps {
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
  mist: '#F3F6F5',
  white: '#FFFFFF',
  celadonBand: '#E5EEEC',
  celadon: '#3F635B',
  cobalt: '#213E68',
  ink: '#1B282A',
  muted: '#586B6B',
  rule: 'rgba(33, 62, 104, 0.22)',
};

const OCTAGON_CLIP = 'polygon(14% 0%, 86% 0%, 100% 10%, 100% 90%, 86% 100%, 14% 100%, 0% 90%, 0% 10%)';

function parseDateSafe(raw?: string): Date {
  if (!raw) return new Date(Date.now() + 30 * 86400000);
  const d = new Date(raw);
  return Number.isNaN(d.getTime()) ? new Date(Date.now() + 30 * 86400000) : d;
}

function formatLongDateId(raw?: string): string {
  if (!raw) return 'Minggu, 8 November 2026';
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

/** Delicate Ming-style square seal chop with couple initials */
const PorcelainSealStamp: React.FC<{ label: string }> = ({ label }) => (
  <span
    className="inline-flex items-center justify-center w-8 h-8 border-2 text-[10px] font-semibold tracking-wider select-none"
    style={{ borderColor: PALETTE.cobalt, color: PALETTE.cobalt }}
  >
    {label}
  </span>
);

/** Minimalist porcelain floral corner sprig SVG */
const PorcelainSprig: React.FC<{ className?: string }> = ({ className = 'w-14 h-10' }) => (
  <svg viewBox="0 0 80 48" fill="none" aria-hidden="true" className={className}>
    <path d="M4 42 C24 36, 44 20, 74 8" stroke={PALETTE.cobalt} strokeWidth="1" strokeOpacity="0.45" />
    <path d="M26 30 C22 20, 28 14, 34 18 C32 24, 30 28, 26 30 Z" fill={PALETTE.celadon} fillOpacity="0.28" />
    <path d="M46 21 C50 10, 58 10, 58 16 C54 20, 50 22, 46 21 Z" fill={PALETTE.cobalt} fillOpacity="0.2" />
    <circle cx="64" cy="11" r="3" fill={PALETTE.cobalt} fillOpacity="0.45" />
    <circle cx="38" cy="24" r="2.2" fill={PALETTE.cobalt} fillOpacity="0.35" />
  </svg>
);

// ==================== 1. SPLASH: MUSEUM PORCELAIN POSTER ====================

export const CeladonPorcelainSplash: React.FC<
  Pick<
    CeladonPorcelainProps,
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
  const cobalt = ov.primaryColor || PALETTE.cobalt;
  const displayFont =
    ov.displayFont || template.typography.displayFont || '"Bodoni Moda", Georgia, serif';
  const scriptFont = template.typography.accentFont || '"Pinyon Script", cursive';
  const bodyFont = ov.bodyFont || template.typography.bodyFont || '"DM Sans", sans-serif';
  const hidePhotos = Boolean(c.hidePhotos);
  const heroPhoto = hidePhotos
    ? ''
    : c.coverPhoto && c.coverPhoto !== GENERATED_ASSETS.weddingCoupleHero
      ? c.coverPhoto
      : GENERATED_ASSETS.celadonPorcelainCover;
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
      } flex flex-col justify-between p-5 sm:p-7 overflow-hidden`}
      style={{ backgroundColor: PALETTE.mist, color: PALETTE.ink, fontFamily: bodyFont }}
    >
      {/* Crisp double cobalt gallery frame */}
      <div
        className="relative flex-1 flex flex-col justify-between border bg-white p-5 sm:p-6"
        style={{ borderColor: cobalt }}
      >
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-1.5 border"
          style={{ borderColor: 'rgba(33,62,104,0.22)' }}
        />

        {/* Masthead */}
        <div className="relative z-10 flex items-center justify-between gap-2 pb-3 border-b" style={{ borderColor: PALETTE.rule }}>
          <div className="flex items-center gap-2.5">
            <PorcelainSealStamp label={`${gInit}${bInit}`} />
            <div className="text-left">
              <p className="text-[10px] tracking-[0.22em] uppercase" style={{ color: cobalt }}>
                {c.coverTagline || 'Porcelain Edition'}
              </p>
              <p className="text-[11px] tabular-nums" style={{ color: PALETTE.muted }}>
                {weddingDate.getFullYear()} · No. 01
              </p>
            </div>
          </div>
          {invitation.music?.enabled && (
            <button
              type="button"
              onClick={onToggleAudio}
              aria-label={audioPlaying ? 'Jeda musik' : 'Putar musik'}
              className="w-8 h-8 rounded-full border flex items-center justify-center cursor-pointer"
              style={{ borderColor: PALETTE.rule, color: cobalt }}
            >
              {audioPlaying ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
            </button>
          )}
        </div>

        {/* Octagonal fine-art photograph */}
        <div className="relative z-10 my-auto py-5 flex flex-col items-center space-y-4">
          {heroPhoto ? (
            <div
              className="w-full max-w-[260px] aspect-[3/4] p-1"
              style={{ backgroundColor: cobalt, clipPath: OCTAGON_CLIP }}
            >
              <div className="w-full h-full overflow-hidden" style={{ clipPath: OCTAGON_CLIP }}>
                <SafeImage
                  src={heroPhoto}
                  alt={`${c.groomName} & ${c.brideName}`}
                  eager
                  className="w-full h-full object-cover object-top"
                />
              </div>
            </div>
          ) : (
            <div
              className="w-40 h-48 p-1"
              style={{ backgroundColor: cobalt, clipPath: OCTAGON_CLIP }}
            >
              <div
                className="w-full h-full flex flex-col items-center justify-center gap-2"
                style={{ backgroundColor: PALETTE.celadonBand, clipPath: OCTAGON_CLIP }}
              >
                <PorcelainSprig className="w-14 h-9" />
                <span className="text-3xl font-normal tracking-wider" style={{ fontFamily: displayFont, color: cobalt }}>
                  {gInit} &amp; {bInit}
                </span>
              </div>
            </div>
          )}

          <div className="text-center space-y-1">
            <h1
              className="text-4xl sm:text-5xl font-normal leading-[1.06] open-stagger-1"
              style={{ fontFamily: displayFont, color: cobalt }}
            >
              {c.groomName} <span style={{ fontFamily: scriptFont, color: PALETTE.celadon }}>&amp;</span> {c.brideName}
            </h1>
            <p className="text-xs pt-1 open-stagger-2" style={{ color: PALETTE.muted }}>
              Kepada Yth. <strong className="font-semibold text-[#1B282A]">{guestName || 'Tamu Undangan'}</strong>
            </p>
          </div>
        </div>

        {/* Bottom action bar */}
        <div className="relative z-10 pt-3 border-t flex items-center justify-between gap-3" style={{ borderColor: PALETTE.rule }}>
          <div className="text-left">
            <p className="text-[10px] tracking-[0.2em] uppercase" style={{ color: PALETTE.celadon }}>
              Simpan Tanggal
            </p>
            <p className="text-xs font-medium tabular-nums" style={{ color: PALETTE.ink }}>
              {formatLongDateId(c.ceremonyDate)}
            </p>
          </div>
          <button
            type="button"
            onClick={onOpenInvitation}
            className="min-h-[42px] px-5 py-2 text-xs font-medium tracking-[0.14em] uppercase transition-opacity hover:opacity-90 cursor-pointer whitespace-nowrap"
            style={{ backgroundColor: cobalt, color: '#FFFFFF' }}
          >
            Buka
          </button>
        </div>
      </div>
    </div>
  );
};

// ==================== 2. OPENED EXPERIENCE: CELADON PORCELAIN ====================

export const CeladonPorcelainExperience: React.FC<CeladonPorcelainProps> = ({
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
  const cobalt = ov.primaryColor || PALETTE.cobalt;
  const displayFont =
    ov.displayFont || template.typography.displayFont || '"Bodoni Moda", Georgia, serif';
  const scriptFont = template.typography.accentFont || '"Pinyon Script", cursive';
  const bodyFont = ov.bodyFont || template.typography.bodyFont || '"DM Sans", sans-serif';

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
  const portraits = useMemo(
    () => resolveCouplePortraits(c, { heroVariant: 'porcelain-celadon', isDark: false }),
    [c]
  );
  const heroPhoto = hidePhotos
    ? ''
    : c.coverPhoto && c.coverPhoto !== GENERATED_ASSETS.weddingCoupleHero
      ? c.coverPhoto
      : GENERATED_ASSETS.celadonPorcelainCover;
  const gallery = useMemo(() => {
    if (hidePhotos) return [];
    return (c.galleryPhotos || []).filter((u) => Boolean(u && u.trim()));
  }, [hidePhotos, c.galleryPhotos]);

  const stories = useMemo(() => c.loveStory || [], [c.loveStory]);
  const hasReception =
    hasSection('reception') &&
    Boolean(c.receptionVenue?.trim() || c.receptionTime?.trim() || c.receptionDate?.trim());

  const gInit = (c.groomName || 'R').trim().charAt(0).toUpperCase();
  const bInit = (c.brideName || 'S').trim().charAt(0).toUpperCase();
  const groomIg = parseInstagram(c.groomInstagram);
  const brideIg = parseInstagram(c.brideInstagram);
  const groomParentLine = hasSection('parents')
    ? formatParentLine('Putra', c.groomFather, c.groomMother)
    : '';
  const brideParentLine = hasSection('parents')
    ? formatParentLine('Putri', c.brideFather, c.brideMother)
    : '';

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
    const el = rootRef.current?.querySelector(`[data-cp-sec="${id}"]`) as HTMLElement | null;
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
      setRsvpDone('Konfirmasi kehadiran berhasil disimpan.');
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
            id: `cp-${Date.now()}`,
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
      style={{ backgroundColor: PALETTE.mist, color: PALETTE.ink, fontFamily: bodyFont }}
    >
      {/* 1. GALLERY HEADER */}
      <section data-cp-sec="home" className="px-6 pt-10 pb-10 bg-white border-b" style={{ borderColor: PALETTE.rule }}>
        <div className="max-w-lg mx-auto space-y-6">
          <div className="flex items-center justify-between">
            <PorcelainSealStamp label={`${gInit}${bInit}`} />
            <PorcelainSprig className="w-16 h-10" />
          </div>
          <div className="space-y-2 text-left">
            <p className="text-[10px] tracking-[0.26em] uppercase" style={{ color: PALETTE.celadon }}>
              {c.coverTagline || 'Undangan Resmi'} · {formatLongDateId(c.ceremonyDate)}
            </p>
            <h1
              className="text-4xl sm:text-5xl font-normal leading-[1.08]"
              style={{ fontFamily: displayFont, color: cobalt }}
            >
              {c.groomName}{' '}
              <span className="font-normal" style={{ fontFamily: scriptFont, color: PALETTE.celadon }}>
                &amp;
              </span>{' '}
              {c.brideName}
            </h1>
          </div>
          {heroPhoto && (
            <div className="aspect-[4/3] overflow-hidden border p-2 bg-[#F3F6F5]" style={{ borderColor: PALETTE.rule }}>
              <SafeImage
                src={heroPhoto}
                alt={`${c.groomName} & ${c.brideName}`}
                eager
                className="w-full h-full object-cover object-top"
              />
            </div>
          )}
          {hasSection('couple_intro') && Boolean(c.openingQuote?.trim() || c.invitationHeadline?.trim()) && (
            <div className="space-y-2 text-left max-w-md">
              {c.openingQuote?.trim() && (
                <p className="text-xs leading-relaxed" style={{ color: PALETTE.muted }}>
                  {c.openingQuote.trim()}
                </p>
              )}
              {c.openingQuoteSource?.trim() && (
                <p className="text-[10px] tracking-[0.2em] uppercase" style={{ color: cobalt }}>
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
            <div className="grid grid-cols-4 border divide-x text-center py-3 tabular-nums" style={{ borderColor: PALETTE.rule }}>
              {[
                { v: cd.days, l: 'Hari' },
                { v: cd.hours, l: 'Jam' },
                { v: cd.minutes, l: 'Menit' },
                { v: cd.seconds, l: 'Detik' },
              ].map((it) => (
                <div key={it.l} style={{ borderColor: PALETTE.rule }}>
                  <p className="text-xl font-normal" style={{ fontFamily: displayFont, color: cobalt }}>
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

      {/* 2. STEPPED ASYMMETRIC COUPLE PROFILES */}
      {hasSection('profiles') && (
        <section data-cp-sec="couple" className="px-6 py-12 space-y-10">
          <div className="max-w-lg mx-auto space-y-10">
            <ScrollRevealItem className="flex items-end justify-between border-b pb-3" style={{ borderColor: PALETTE.rule }}>
              <div>
                <p className="text-[10px] tracking-[0.24em] uppercase" style={{ color: PALETTE.celadon }}>
                  01 · Profil
                </p>
                <h2 className="text-3xl font-normal" style={{ fontFamily: displayFont, color: cobalt }}>
                  Kedua Mempelai
                </h2>
              </div>
              <PorcelainSealStamp label={`${gInit}/${bInit}`} />
            </ScrollRevealItem>

            {/* Groom stepped left */}
            <ScrollRevealItem baseClass="reveal-item reveal-child-left" batchStepMs={260} className="grid grid-cols-12 gap-4 items-center">
              {portraits.groomPhoto?.trim() ? (
                <div className="col-span-5 aspect-[3/4] p-1 bg-white border" style={{ borderColor: cobalt }}>
                  <SafeImage
                    src={portraits.groomPhoto}
                    alt={c.groomFullName || c.groomName}
                    className="w-full h-full object-cover object-top"
                  />
                </div>
              ) : (
                <div className="col-span-4 aspect-square p-2 bg-white border flex items-center justify-center" style={{ borderColor: cobalt }}>
                  <span className="text-3xl font-normal" style={{ fontFamily: displayFont, color: cobalt }}>
                    {gInit}
                  </span>
                </div>
              )}
              <div className={`${portraits.groomPhoto?.trim() ? 'col-span-7' : 'col-span-8'} text-left space-y-1.5`}>
                <p className="text-[10px] tracking-[0.22em] uppercase" style={{ color: PALETTE.celadon }}>
                  Mempelai Pria
                </p>
                <h3 className="text-xl leading-snug" style={{ fontFamily: displayFont, color: cobalt }}>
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
                    className="inline-flex items-center gap-1 text-xs pt-1 hover:underline"
                    style={{ color: cobalt }}
                  >
                    <Instagram className="w-3.5 h-3.5" />
                    <span>{groomIg.handle}</span>
                  </a>
                )}
              </div>
            </ScrollRevealItem>

            {/* Bride stepped right */}
            <ScrollRevealItem baseClass="reveal-item reveal-child-right" batchStepMs={260} className="grid grid-cols-12 gap-4 items-center">
              <div className={`${portraits.bridePhoto?.trim() ? 'col-span-7' : 'col-span-8'} text-right space-y-1.5`}>
                <p className="text-[10px] tracking-[0.22em] uppercase" style={{ color: PALETTE.celadon }}>
                  Mempelai Wanita
                </p>
                <h3 className="text-xl leading-snug" style={{ fontFamily: displayFont, color: cobalt }}>
                  {c.brideFullName || c.brideName}
                </h3>
                {brideParentLine && (
                  <p className="text-xs leading-relaxed" style={{ color: PALETTE.muted }}>
                    {brideParentLine}
                  </p>
                )}
                {c.brideBio && (
                  <p className="text-xs leading-relaxed" style={{ color: PALETTE.ink }}>
                    {c.brideBio}
                  </p>
                )}
                {brideIg && (
                  <a
                    href={brideIg.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 text-xs pt-1 hover:underline"
                    style={{ color: cobalt }}
                  >
                    <Instagram className="w-3.5 h-3.5" />
                    <span>{brideIg.handle}</span>
                  </a>
                )}
              </div>
              {portraits.bridePhoto?.trim() ? (
                <div className="col-span-5 aspect-[3/4] p-1 bg-white border" style={{ borderColor: cobalt }}>
                  <SafeImage
                    src={portraits.bridePhoto}
                    alt={c.brideFullName || c.brideName}
                    className="w-full h-full object-cover object-top"
                  />
                </div>
              ) : (
                <div className="col-span-4 aspect-square p-2 bg-white border flex items-center justify-center" style={{ borderColor: cobalt }}>
                  <span className="text-3xl font-normal" style={{ fontFamily: displayFont, color: cobalt }}>
                    {bInit}
                  </span>
                </div>
              )}
            </ScrollRevealItem>
          </div>
        </section>
      )}

      {/* 3. CELADON WASH STORY CHAPTERS */}
      {hasSection('love_story') && stories.length > 0 && (
        <section
          data-cp-sec="story"
          className="px-6 py-12 border-y"
          style={{ backgroundColor: PALETTE.celadonBand, borderColor: PALETTE.rule }}
        >
          <div className="max-w-lg mx-auto space-y-6">
            <ScrollRevealItem className="text-left">
              <p className="text-[10px] tracking-[0.24em] uppercase" style={{ color: PALETTE.celadon }}>
                02 · Kronologi
              </p>
              <h2 className="text-3xl font-normal" style={{ fontFamily: displayFont, color: cobalt }}>
                Perjalanan Kami
              </h2>
            </ScrollRevealItem>
            <div className="divide-y" style={{ borderColor: PALETTE.rule }}>
              {stories.map((st, idx) => (
                <ScrollRevealItem
                  key={st.id || idx}
                  batchStepMs={180}
                  className="py-4 grid grid-cols-12 gap-3 text-left border-b last:border-b-0"
                  style={{ borderColor: PALETTE.rule }}
                >
                  <div className="col-span-3">
                    <p className="text-2xl tabular-nums leading-none" style={{ fontFamily: displayFont, color: cobalt }}>
                      {String(idx + 1).padStart(2, '0')}
                    </p>
                    <p className="text-[11px] tabular-nums mt-1" style={{ color: PALETTE.celadon }}>
                      {st.year}
                    </p>
                  </div>
                  <div className="col-span-9 space-y-1">
                    <h3 className="text-sm font-semibold">{st.title}</h3>
                    <p className="text-xs leading-relaxed" style={{ color: PALETTE.muted }}>
                      {st.description}
                    </p>
                  </div>
                </ScrollRevealItem>
              ))}
            </div>
          </div>
        </section>
      )}

      {/* 4. EXHIBITION ITINERARY TABLE */}
      {(hasSection('ceremony') || hasReception) && (
        <section data-cp-sec="events" className="px-6 py-12 bg-white">
          <div className="max-w-lg mx-auto space-y-6">
            <ScrollRevealItem className="text-left">
              <p className="text-[10px] tracking-[0.24em] uppercase" style={{ color: PALETTE.celadon }}>
                03 · Agenda
              </p>
              <h2 className="text-3xl font-normal" style={{ fontFamily: displayFont, color: cobalt }}>
                Jadwal Acara
              </h2>
            </ScrollRevealItem>

            <div className="border divide-y" style={{ borderColor: cobalt }}>
              {hasSection('ceremony') && (
                <ScrollRevealItem
                  baseClass="reveal-item reveal-child-left"
                  className={`p-5 grid grid-cols-12 gap-3 text-left ${hasReception ? 'border-b' : ''}`}
                  style={{ borderColor: PALETTE.rule }}
                >
                  <div className="col-span-4">
                    <p className="text-[10px] tracking-[0.2em] uppercase" style={{ color: cobalt }}>
                      {c.ceremonyTitle || 'Akad Nikah'}
                    </p>
                    {c.ceremonyTime && (
                      <p className="text-xs font-semibold tabular-nums mt-1" style={{ color: PALETTE.celadon }}>
                        {c.ceremonyTime}
                      </p>
                    )}
                  </div>
                  <div className="col-span-8 space-y-1">
                    <p className="text-sm font-semibold">{formatLongDateId(c.ceremonyDate)}</p>
                    {c.ceremonyVenue && (
                      <p className="text-xs" style={{ color: PALETTE.ink }}>
                        {c.ceremonyVenue}
                      </p>
                    )}
                    {c.ceremonyAddress && (
                      <p className="text-xs" style={{ color: PALETTE.muted }}>
                        {c.ceremonyAddress}
                      </p>
                    )}
                  </div>
                </ScrollRevealItem>
              )}
              {hasReception && (
                <ScrollRevealItem
                  baseClass="reveal-item reveal-child-right"
                  className="p-5 grid grid-cols-12 gap-3 text-left"
                >
                  <div className="col-span-4">
                    <p className="text-[10px] tracking-[0.2em] uppercase" style={{ color: cobalt }}>
                      {c.receptionTitle || 'Resepsi'}
                    </p>
                    {c.receptionTime && (
                      <p className="text-xs font-semibold tabular-nums mt-1" style={{ color: PALETTE.celadon }}>
                        {c.receptionTime}
                      </p>
                    )}
                  </div>
                  <div className="col-span-8 space-y-1">
                    <p className="text-sm font-semibold">
                      {formatLongDateId(c.receptionDate || c.ceremonyDate)}
                    </p>
                    {(c.receptionVenue || c.ceremonyVenue) && (
                      <p className="text-xs" style={{ color: PALETTE.ink }}>
                        {c.receptionVenue || c.ceremonyVenue}
                      </p>
                    )}
                    {(c.receptionAddress || c.ceremonyAddress) && (
                      <p className="text-xs" style={{ color: PALETTE.muted }}>
                        {c.receptionAddress || c.ceremonyAddress}
                      </p>
                    )}
                  </div>
                </ScrollRevealItem>
              )}
            </div>

            <div className="flex flex-wrap gap-3">
              <a
                href={buildCalendarUrl(
                  `Pernikahan ${c.groomName} & ${c.brideName}`,
                  weddingDate,
                  c.receptionVenue || c.ceremonyVenue || 'Venue',
                  `Undangan ${c.groomName} & ${c.brideName}`
                )}
                target="_blank"
                rel="noopener noreferrer"
                className="min-h-[42px] px-5 py-2 border text-xs font-medium inline-flex items-center gap-2"
                style={{ borderColor: cobalt, color: cobalt }}
              >
                <Calendar className="w-3.5 h-3.5" />
                <span>Simpan Tanggal</span>
              </a>
              {mapsUrl && (
                <a
                  href={mapsUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="min-h-[42px] px-5 py-2 text-xs font-medium inline-flex items-center gap-2 text-white"
                  style={{ backgroundColor: cobalt }}
                >
                  <MapPin className="w-3.5 h-3.5" />
                  <span>Google Maps</span>
                  <ExternalLink className="w-3 h-3" />
                </a>
              )}
            </div>
          </div>
        </section>
      )}

      {/* 5. TILED PORCELAIN GALLERY */}
      {hasSection('gallery') && gallery.length > 0 && (
        <section data-cp-sec="gallery" className="px-6 py-12 space-y-5">
          <div className="max-w-lg mx-auto space-y-5">
            <ScrollRevealItem className="text-left">
              <p className="text-[10px] tracking-[0.24em] uppercase" style={{ color: PALETTE.celadon }}>
                04 · Galeri
              </p>
              <h2 className="text-3xl font-normal" style={{ fontFamily: displayFont, color: cobalt }}>
                Koleksi Potret
              </h2>
            </ScrollRevealItem>
            <div className="grid grid-cols-2 gap-3">
              {gallery.slice(0, 6).map((img, idx) => (
                <ScrollRevealItem
                  key={`${img}-${idx}`}
                  batchStepMs={140}
                  baseClass="reveal-item reveal-child-zoom"
                  className={`${idx === 0 ? 'col-span-2 aspect-[16/10]' : 'aspect-[4/5]'} p-1.5 bg-white border`}
                  style={{ borderColor: PALETTE.rule }}
                >
                  <button
                    type="button"
                    onClick={() => setLightboxIdx(idx)}
                    className="w-full h-full overflow-hidden block cursor-pointer group"
                  >
                    <SafeImage
                      src={img}
                      alt={`Foto ${idx + 1}`}
                      className="w-full h-full object-cover object-top transition-transform duration-700 group-hover:scale-105"
                    />
                  </button>
                </ScrollRevealItem>
              ))}
            </div>
          </div>
        </section>
      )}

      {/* 6. RSVP & WISHES */}
      {(hasSection('rsvp') || hasSection('guestbook')) && (
        <section data-cp-sec="rsvp" className="px-6 py-12 bg-white border-t space-y-8" style={{ borderColor: PALETTE.rule }}>
          <div className="max-w-lg mx-auto space-y-8">
            {hasSection('rsvp') && (
              <div className="border p-6 space-y-4" style={{ borderColor: cobalt }}>
                <div className="text-left">
                  <p className="text-[10px] tracking-[0.24em] uppercase" style={{ color: PALETTE.celadon }}>
                    05 · Konfirmasi
                  </p>
                  <h2 className="text-2xl font-normal" style={{ fontFamily: displayFont, color: cobalt }}>
                    RSVP Tamu
                  </h2>
                </div>
                <form onSubmit={handleRsvp} className="space-y-3 text-left">
                  <input
                    required
                    value={rsvpName}
                    onChange={(e) => setRsvpName(e.target.value)}
                    placeholder="Nama lengkap"
                    className="w-full px-3 py-2.5 text-sm border-b focus:outline-none"
                    style={{ borderColor: PALETTE.rule }}
                  />
                  <div className="grid grid-cols-2 gap-3">
                    <input
                      value={rsvpPhone}
                      onChange={(e) => setRsvpPhone(e.target.value)}
                      placeholder="WhatsApp"
                      className="px-3 py-2 text-xs border-b focus:outline-none"
                      style={{ borderColor: PALETTE.rule }}
                    />
                    <select
                      value={rsvpCount}
                      onChange={(e) => setRsvpCount(Number(e.target.value))}
                      disabled={rsvpStatus === 'not_attending'}
                      className="px-3 py-2 text-xs border-b bg-white"
                      style={{ borderColor: PALETTE.rule }}
                    >
                      {[1, 2, 3, 4, 5].map((n) => (
                        <option key={n} value={n}>
                          {n} Orang
                        </option>
                      ))}
                    </select>
                  </div>
                  <div className="grid grid-cols-2 gap-2.5 pt-1">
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
                        className="py-2 text-xs border cursor-pointer"
                        style={{
                          borderColor: cobalt,
                          backgroundColor: rsvpStatus === opt.id ? cobalt : '#FFFFFF',
                          color: rsvpStatus === opt.id ? '#FFFFFF' : cobalt,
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
                    placeholder="Catatan singkat..."
                    className="w-full px-3 py-2 text-xs border-b focus:outline-none"
                    style={{ borderColor: PALETTE.rule }}
                  />
                  <button
                    type="submit"
                    disabled={rsvpBusy}
                    className="w-full min-h-[44px] text-xs font-medium tracking-[0.16em] uppercase text-white cursor-pointer"
                    style={{ backgroundColor: cobalt }}
                  >
                    {rsvpBusy ? 'Menyimpan...' : 'Kirim Konfirmasi'}
                  </button>
                  {rsvpDone && (
                    <p className="text-xs text-center" style={{ color: PALETTE.celadon }}>
                      {rsvpDone}
                    </p>
                  )}
                </form>
              </div>
            )}

            {hasSection('guestbook') && (
              <div className="space-y-4">
                <h3 className="text-xl text-left" style={{ fontFamily: displayFont, color: cobalt }}>
                  Ucapan &amp; Doa
                </h3>
                <form onSubmit={handleWish} className="space-y-2.5">
                  <div className="grid grid-cols-2 gap-2.5">
                    <input
                      required
                      value={wishName}
                      onChange={(e) => setWishName(e.target.value)}
                      placeholder="Nama"
                      className="px-3 py-2 text-xs border"
                      style={{ borderColor: PALETTE.rule }}
                    />
                    <input
                      value={wishRelation}
                      onChange={(e) => setWishRelation(e.target.value)}
                      placeholder="Hubungan"
                      className="px-3 py-2 text-xs border"
                      style={{ borderColor: PALETTE.rule }}
                    />
                  </div>
                  <textarea
                    rows={2}
                    required
                    value={wishText}
                    onChange={(e) => setWishText(e.target.value)}
                    placeholder="Tuliskan ucapan terbaik..."
                    className="w-full px-3 py-2 text-xs border"
                    style={{ borderColor: PALETTE.rule }}
                  />
                  <button
                    type="submit"
                    disabled={wishBusy}
                    className="min-h-[40px] px-5 border text-xs inline-flex items-center gap-2 cursor-pointer"
                    style={{ borderColor: cobalt, color: cobalt }}
                  >
                    <Send className="w-3.5 h-3.5" />
                    <span>{wishBusy ? 'Mengirim...' : 'Kirim Ucapan'}</span>
                  </button>
                </form>
                <div className="divide-y max-h-[300px] overflow-y-auto" style={{ borderColor: PALETTE.rule }}>
                  {localWishes.map((w, idx) => (
                    <div key={w.id || idx} className="py-3 text-left border-b last:border-b-0" style={{ borderColor: PALETTE.rule }}>
                      <p className="text-xs font-semibold" style={{ color: cobalt }}>
                        {w.authorName}{' '}
                        <span className="font-normal" style={{ color: PALETTE.muted }}>
                          · {w.relation || 'Tamu'}
                        </span>
                      </p>
                      <p className="text-xs mt-0.5" style={{ color: PALETTE.ink }}>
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
        <section className="px-6 py-10 space-y-4">
          <div className="max-w-lg mx-auto space-y-3">
            <div className="flex items-center gap-2">
              <Gift className="w-4 h-4" style={{ color: cobalt }} />
              <h2 className="text-2xl font-normal" style={{ fontFamily: displayFont, color: cobalt }}>
                Hadiah Digital
              </h2>
            </div>
            {c.giftNote && (
              <p className="text-xs leading-relaxed text-left" style={{ color: PALETTE.muted }}>
                {c.giftNote}
              </p>
            )}
            {c.giftAccounts?.map((acc, idx) => {
              const key = acc.id || `cp-g-${idx}`;
              return (
                <div
                  key={key}
                  className="bg-white border p-4 flex items-center justify-between gap-3"
                  style={{ borderColor: PALETTE.rule }}
                >
                  <div className="text-left min-w-0">
                    <p className="text-[10px] tracking-[0.2em] uppercase" style={{ color: PALETTE.celadon }}>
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
                    style={{ borderColor: cobalt, color: cobalt }}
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
          <div className="max-w-lg mx-auto bg-white border p-6 text-center space-y-4" style={{ borderColor: PALETTE.rule }}>
            <p className="text-[10px] tracking-[0.24em] uppercase" style={{ color: PALETTE.celadon }}>
              06 · Akses Tamu
            </p>
            <h2 className="text-2xl font-normal" style={{ fontFamily: displayFont, color: cobalt }}>
              Tiket QR &amp; Bagikan Undangan
            </h2>
            {hasSection('qrcode') && qrDataUrl && (
              <div className="flex flex-col items-center space-y-2">
                <div className="p-2 border bg-white" style={{ borderColor: PALETTE.rule }}>
                  <img src={qrDataUrl} alt="QR Check-In Undangan" className="w-32 h-32 object-contain" />
                </div>
                <p className="text-xs font-medium inline-flex items-center gap-1.5" style={{ color: cobalt }}>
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
                  className="min-h-[40px] px-4 py-2 text-xs font-medium text-white inline-flex items-center gap-2"
                  style={{ backgroundColor: cobalt }}
                >
                  <Share2 className="w-3.5 h-3.5" />
                  <span>Bagikan WhatsApp</span>
                </a>
                <button
                  type="button"
                  onClick={copyInviteLink}
                  className="min-h-[40px] px-4 py-2 border text-xs font-medium inline-flex items-center gap-2 cursor-pointer"
                  style={{ borderColor: cobalt, color: cobalt }}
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
          <PorcelainSealStamp label={`${gInit}${bInit}`} />
          {c.closingMessage?.trim() && (
            <p className="text-xs max-w-sm mx-auto leading-relaxed" style={{ color: PALETTE.muted }}>
              {c.closingMessage}
            </p>
          )}
          {c.closingSignature ? (
            <p className="text-2xl font-normal" style={{ fontFamily: displayFont, color: cobalt }}>
              {c.closingSignature}
            </p>
          ) : (
            <p className="text-2xl font-normal" style={{ fontFamily: displayFont, color: cobalt }}>
              {c.groomName} <span style={{ fontFamily: scriptFont, color: PALETTE.celadon }}>&amp;</span> {c.brideName}
            </p>
          )}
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
          aria-label="Navigasi Celadon Porcelain"
          className="pointer-events-auto inline-flex items-center gap-1 px-2 py-1.5 rounded-full border backdrop-blur-md shadow-lg bg-white/95"
          style={{ borderColor: PALETTE.rule }}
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
                  backgroundColor: active ? cobalt : 'transparent',
                  color: active ? '#FFFFFF' : PALETTE.ink,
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
              style={{ borderColor: PALETTE.rule, color: cobalt }}
            >
              {audioPlaying ? <Volume2 className="w-4 h-4" /> : <Play className="w-4 h-4" />}
            </button>
          )}
        </nav>
      </div>
    </div>
  );
};
