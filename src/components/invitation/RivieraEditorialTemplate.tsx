import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Calendar,
  Check,
  ChevronLeft,
  ChevronRight,
  Clock,
  Copy,
  ExternalLink,
  Gift,
  Instagram,
  Link2,
  MapPin,
  MessageCircle,
  Pause,
  Play,
  QrCode,
  Send,
  Share2,
  Sparkles,
  Users,
  Volume2,
  X,
} from 'lucide-react';
import { InvitationDoc, TemplateConfig, WishDoc } from '../../types';
import { GENERATED_ASSETS } from '../../lib/assets';
import {
  buildInvitationUrl,
  buildWhatsAppShareUrl,
  generateQrDataUrl,
} from '../../services/apiClient';
import { SafeImage } from './TemplateOrnaments';
import { formatParentLine, resolveCouplePortraits } from '../../lib/couplePortraits';
import { useElementRevealObserver } from '../../lib/useElementRevealObserver';

export interface RivieraEditorialProps {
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
  bg: '#F4EFE6',
  paper: '#FCFBF8',
  linen: '#ECE6DA',
  ink: '#1C211E',
  muted: '#5D635C',
  cypress: '#264234',
  brass: '#96723B',
  rule: '#D6CEBF',
};

const DRESS_CODE_SWATCHES = [
  { name: 'Alabaster', hex: '#F4EFE6' },
  { name: 'Champagne', hex: '#D8C7A8' },
  { name: 'Cypress', hex: '#264234' },
  { name: 'Antique Brass', hex: '#96723B' },
];

function parseDateSafe(raw?: string, fallbackIso?: string): Date {
  const candidate = raw || fallbackIso;
  if (!candidate) return new Date(Date.now() + 30 * 86400000);
  const parsed = new Date(candidate);
  if (!Number.isNaN(parsed.getTime())) return parsed;
  const isoMatch = fallbackIso ? new Date(fallbackIso) : null;
  if (isoMatch && !Number.isNaN(isoMatch.getTime())) return isoMatch;
  return new Date(Date.now() + 30 * 86400000);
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

function formatIssueDate(raw?: string, fallbackIso?: string): string {
  const d = parseDateSafe(raw, fallbackIso);
  const day = String(d.getDate()).padStart(2, '0');
  const month = String(d.getMonth() + 1).padStart(2, '0');
  return `${day}.${month}.${d.getFullYear()}`;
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

function buildGoogleCalendarUrl(params: {
  title: string;
  dateRaw?: string;
  fallbackIso?: string;
  venue: string;
  details: string;
}): string {
  const d = parseDateSafe(params.dateRaw, params.fallbackIso);
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  const start = `${y}${m}${day}T020000Z`;
  const end = `${y}${m}${day}T080000Z`;
  return `https://calendar.google.com/calendar/render?action=TEMPLATE&text=${encodeURIComponent(
    params.title
  )}&dates=${start}/${end}&location=${encodeURIComponent(params.venue)}&details=${encodeURIComponent(
    params.details
  )}`;
}

// ==================== 1. SPLASH COVER: MEDITERRANEAN MONOGRAPH COVER ====================

export const RivieraEditorialSplash: React.FC<
  Pick<
    RivieraEditorialProps,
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
  const o = invitation.styleOverrides || {};
  const isPreview = mode === 'preview';
  const bg = o.backgroundColor || DEFAULT_PALETTE.bg;
  const paper = o.surfaceColor || DEFAULT_PALETTE.paper;
  const ink = o.textColor || DEFAULT_PALETTE.ink;
  const cypress = o.primaryColor || DEFAULT_PALETTE.cypress;
  const brass = DEFAULT_PALETTE.brass;
  const rule = DEFAULT_PALETTE.rule;
  const displayFont =
    o.displayFont ||
    template.typography.displayFont ||
    '"Cormorant Garamond", "Playfair Display", Georgia, serif';
  const bodyFont =
    o.bodyFont || template.typography.bodyFont || '"Plus Jakarta Sans", sans-serif';

  const hidePhotos = Boolean(c.hidePhotos);
  const heroPhoto = hidePhotos ? '' : c.coverPhoto || GENERATED_ASSETS.rivieraEditorialCover;
  const groomInitial = (c.groomName || 'R').trim().charAt(0).toUpperCase();
  const brideInitial = (c.brideName || 'S').trim().charAt(0).toUpperCase();
  const dateLabel = formatIssueDate(c.ceremonyDate, c.weddingDateIso);

  return (
    <div
      className={`${
        isPreview ? 'min-h-[680px]' : 'min-h-[100dvh]'
      } w-full flex flex-col justify-between px-4 sm:px-6 py-5 transition-colors`}
      style={{ backgroundColor: bg, color: ink, fontFamily: bodyFont }}
    >
      {/* Top Double-Ruled Masthead */}
      <div className="max-w-lg w-full mx-auto em-splash-down em-sd-1">
        <div
          className="border-t-2 border-b py-2 flex items-center justify-between text-[10px] tracking-[0.2em] uppercase tabular-nums"
          style={{ borderColor: ink, color: DEFAULT_PALETTE.muted }}
        >
          <span className="font-semibold" style={{ color: ink }}>
            Maison Riviera
          </span>
          <span>No. 01 · {dateLabel}</span>
          {invitation.music?.enabled !== false ? (
            <button
              type="button"
              onClick={onToggleAudio}
              aria-label={audioPlaying ? 'Jeda musik' : 'Putar musik'}
              className="inline-flex items-center gap-1 font-medium cursor-pointer"
              style={{ color: cypress }}
            >
              <Volume2 className="w-3.5 h-3.5" />
            </button>
          ) : (
            <span>Edisi</span>
          )}
        </div>
      </div>

      {/* Main Front-Page Monograph Plate */}
      <div
        className="max-w-lg w-full mx-auto my-4 border p-3.5 sm:p-5 flex-1 flex flex-col justify-between relative em-splash-tilt em-sd-1"
        style={{ backgroundColor: paper, borderColor: rule }}
      >
        {/* Corner Registration Marks */}
        <span aria-hidden="true" className="absolute top-2 left-2 w-2.5 h-2.5 border-t border-l" style={{ borderColor: brass }} />
        <span aria-hidden="true" className="absolute top-2 right-2 w-2.5 h-2.5 border-t border-r" style={{ borderColor: brass }} />
        <span aria-hidden="true" className="absolute bottom-2 left-2 w-2.5 h-2.5 border-b border-l" style={{ borderColor: brass }} />
        <span aria-hidden="true" className="absolute bottom-2 right-2 w-2.5 h-2.5 border-b border-r" style={{ borderColor: brass }} />

        <div className="text-center pt-1 pb-3">
          <p className="text-[10px] tracking-[0.28em] uppercase em-splash-down em-sd-2" style={{ color: brass }}>
            {c.coverTagline || 'The Wedding Issue'}
          </p>
          <h1
            className="text-4xl sm:text-5xl font-medium mt-1.5 leading-[1.04] tracking-tight em-splash-up em-sd-3"
            style={{ fontFamily: displayFont, color: ink }}
          >
            {c.groomName}{' '}
            <span className="italic font-normal" style={{ color: brass }}>
              &amp;
            </span>{' '}
            {c.brideName}
          </h1>
          {c.ceremonyVenue?.trim() && (
            <p className="text-[11px] mt-1 em-splash-up em-sd-3" style={{ color: DEFAULT_PALETTE.muted }}>
              {c.ceremonyVenue}
            </p>
          )}
        </div>

        {/* Arch-Cut Editorial Plate OR Monogram Monograph Plate */}
        {heroPhoto ? (
          <div
            className="relative w-full aspect-[4/5] max-h-[370px] overflow-hidden border em-splash-clip em-sd-4"
            style={{ borderColor: rule }}
          >
            <SafeImage
              src={heroPhoto}
              alt={`${c.groomName} & ${c.brideName}`}
              className="w-full h-full object-cover object-center transition-transform duration-1000 hover:scale-[1.03]"
            />
            <div
              aria-hidden="true"
              className="absolute inset-x-0 bottom-0 h-28 pointer-events-none"
              style={{
                background:
                  'linear-gradient(180deg, rgba(20,24,22,0) 0%, rgba(20,24,22,0.68) 100%)',
              }}
            />
            <div className="absolute bottom-3 inset-x-3.5 flex items-end justify-between text-[#FAF8F4] text-[10px] tracking-[0.18em] uppercase em-splash-up em-sd-5">
              <span>{formatLongDateId(c.ceremonyDate)}</span>
              <span className="font-serif italic text-base tracking-normal">
                {groomInitial} · {brideInitial}
              </span>
            </div>
          </div>
        ) : (
          <div
            className="w-full py-10 px-6 border flex flex-col items-center justify-center gap-3 em-splash-clip em-sd-4"
            style={{ borderColor: rule, backgroundColor: bg }}
          >
            <div
              className="w-24 h-24 rounded-full border flex items-center justify-center text-3xl italic font-medium"
              style={{ borderColor: brass, color: brass, fontFamily: displayFont, backgroundColor: paper }}
            >
              {groomInitial} · {brideInitial}
            </div>
            <p className="text-[11px] tracking-[0.2em] uppercase" style={{ color: cypress }}>
              {formatLongDateId(c.ceremonyDate)}
            </p>
          </div>
        )}

        {/* Recipient Slip & CTA */}
        <div
          className="mt-4 pt-3.5 border-t text-center space-y-3"
          style={{ borderColor: rule }}
        >
          <div className="space-y-0.5 em-splash-up em-sd-5">
            <p
              className="text-[10px] tracking-[0.22em] uppercase"
              style={{ color: DEFAULT_PALETTE.muted }}
            >
              Kepada Yang Terhormat
            </p>
            <p
              className="text-xl font-medium"
              style={{ fontFamily: displayFont, color: ink }}
            >
              {guestName || 'Keluarga & Sahabat'}
            </p>
            {c.invitationHeadline && (
              <p className="text-[11px] leading-snug" style={{ color: DEFAULT_PALETTE.muted }}>
                {c.invitationHeadline}
              </p>
            )}
          </div>

          <button
            type="button"
            onClick={onOpenInvitation}
            className="w-full py-3 px-5 text-xs font-semibold tracking-[0.2em] uppercase transition-opacity hover:opacity-90 cursor-pointer em-splash-zoom em-sd-6"
            style={{ backgroundColor: cypress, color: '#FAF8F4' }}
          >
            Buka Undangan
          </button>
        </div>
      </div>

      {/* Bottom Colophon */}
      <div className="max-w-lg w-full mx-auto flex items-center justify-between text-[10px] tracking-[0.18em] uppercase em-splash-up em-sd-7" style={{ color: DEFAULT_PALETTE.muted }}>
        <span>{c.ceremonyTime?.trim() || ''}</span>
        <span>{dateLabel}</span>
      </div>
    </div>
  );
};

// ==================== 2. OPENED EXPERIENCE: NEW MONOGRAPH EDITORIAL LAYOUT ====================

export const RivieraEditorialExperience: React.FC<RivieraEditorialProps> = ({
  invitation,
  template,
  guestName,
  mode = 'public',
  wishes,
  audioPlaying,
  onToggleAudio,
  onSubmitRsvp,
  onSubmitWish,
}) => {
  const c = invitation.content;
  const o = invitation.styleOverrides || {};
  const isPreview = mode === 'preview';
  const bg = o.backgroundColor || DEFAULT_PALETTE.bg;
  const paper = o.surfaceColor || DEFAULT_PALETTE.paper;
  const linen = DEFAULT_PALETTE.linen;
  const ink = o.textColor || DEFAULT_PALETTE.ink;
  const muted = DEFAULT_PALETTE.muted;
  const cypress = o.primaryColor || DEFAULT_PALETTE.cypress;
  const brass = DEFAULT_PALETTE.brass;
  const rule = DEFAULT_PALETTE.rule;
  const displayFont =
    o.displayFont ||
    template.typography.displayFont ||
    '"Cormorant Garamond", "Playfair Display", Georgia, serif';
  const bodyFont =
    o.bodyFont || template.typography.bodyFont || '"Plus Jakarta Sans", sans-serif';

  const hidePhotos = Boolean(c.hidePhotos);
  const heroPhoto = hidePhotos ? '' : c.coverPhoto || GENERATED_ASSETS.rivieraEditorialCover;
  const venuePhoto = hidePhotos ? '' : GENERATED_ASSETS.rivieraVenueSpread;
  const gallery = useMemo(() => {
    if (hidePhotos) return [];
    return (c.galleryPhotos || []).filter((u) => Boolean(u && u.trim()));
  }, [c.galleryPhotos, hidePhotos]);

  const stories = c.loveStory || [];
  const accounts = c.giftAccounts || [];

  const targetDate = useMemo(
    () => parseDateSafe(c.ceremonyDate, c.weddingDateIso),
    [c.ceremonyDate, c.weddingDateIso]
  );
  const [nowTs, setNowTs] = useState(() => Date.now());
  useEffect(() => {
    const id = window.setInterval(() => setNowTs(Date.now()), 1000);
    return () => window.clearInterval(id);
  }, []);

  const countdown = useMemo(() => {
    const diff = Math.max(0, targetDate.getTime() - nowTs);
    return {
      days: Math.floor(diff / 86400000),
      hours: Math.floor((diff / 3600000) % 24),
      mins: Math.floor((diff / 60000) % 60),
      secs: Math.floor((diff / 1000) % 60),
    };
  }, [targetDate, nowTs]);

  const invitationUrl = useMemo(
    () => buildInvitationUrl(invitation.slug || 'undangan', guestName),
    [invitation.slug, guestName]
  );

  const [qrDataUrl, setQrDataUrl] = useState<string>('');
  useEffect(() => {
    let active = true;
    generateQrDataUrl(invitationUrl)
      .then((url) => {
        if (active) setQrDataUrl(url);
      })
      .catch(() => {
        if (active) setQrDataUrl('');
      });
    return () => {
      active = false;
    };
  }, [invitationUrl]);

  const [lightboxIdx, setLightboxIdx] = useState<number | null>(null);
  const [copiedId, setCopiedId] = useState<string | null>(null);

  // Attendance stats from wishes feed
  const wishStats = useMemo(() => {
    let attending = 0;
    let declined = 0;
    for (const w of wishes) {
      if (w.attendanceBadge === 'attending') attending += 1;
      else if (w.attendanceBadge === 'not_attending') declined += 1;
    }
    return { total: wishes.length, attending, declined };
  }, [wishes]);

  // RSVP & Wish state
  const [rsvpName, setRsvpName] = useState(guestName || '');
  const [rsvpPhone, setRsvpPhone] = useState('');
  const [rsvpStatus, setRsvpStatus] = useState<'attending' | 'not_attending'>('attending');
  const [rsvpCount, setRsvpCount] = useState(1);
  const [rsvpSession, setRsvpSession] = useState('Akad & Resepsi');
  const [rsvpMessage, setRsvpMessage] = useState('');
  const [rsvpBusy, setRsvpBusy] = useState(false);
  const [rsvpSent, setRsvpSent] = useState(false);
  const [rsvpErr, setRsvpErr] = useState<string | null>(null);

  const [wishName, setWishName] = useState(guestName || '');
  const [wishRelation, setWishRelation] = useState('');
  const [wishText, setWishText] = useState('');
  const [wishBusy, setWishBusy] = useState(false);
  const [wishSent, setWishSent] = useState(false);

  const enabledSections = useMemo(
    () => new Set((invitation.sections || []).filter((s) => s.enabled).map((s) => s.id)),
    [invitation.sections]
  );
  const hasAny = (ids: string[]) =>
    enabledSections.size === 0 || ids.some((id) => enabledSections.has(id as never));

  const groomIg = parseInstagram(c.groomInstagram);
  const brideIg = parseInstagram(c.brideInstagram);
  const ceremonyDateLabel = formatLongDateId(c.ceremonyDate);
  const receptionDateLabel = formatLongDateId(c.receptionDate || c.ceremonyDate);
  const coupleTitle = `${c.groomName} & ${c.brideName}`;
  const groomInitial = (c.groomName || 'R').trim().charAt(0).toUpperCase();
  const brideInitial = (c.brideName || 'S').trim().charAt(0).toUpperCase();

  const waShareUrl = useMemo(
    () =>
      buildWhatsAppShareUrl({
        guestName: guestName && guestName.trim() ? guestName : undefined,
        coupleTitle,
        invitationUrl,
      }),
    [guestName, coupleTitle, invitationUrl]
  );

  const handleCopy = async (id: string, value: string) => {
    try {
      await navigator.clipboard.writeText(value);
      setCopiedId(id);
      window.setTimeout(() => setCopiedId(null), 2200);
    } catch {
      // Clipboard blocked in sandbox
    }
  };

  const handleRsvp = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!rsvpName.trim()) {
      setRsvpErr('Mohon tuliskan nama lengkap Anda.');
      return;
    }
    setRsvpErr(null);
    setRsvpBusy(true);
    try {
      await onSubmitRsvp?.({
        guestName: rsvpName.trim(),
        phone: rsvpPhone.trim(),
        status: rsvpStatus,
        attendeesCount: rsvpStatus === 'attending' ? Math.max(1, rsvpCount) : 0,
        session: rsvpSession,
        message: rsvpMessage.trim(),
      });
      setRsvpSent(true);
      setRsvpMessage('');
    } catch {
      setRsvpErr('Konfirmasi belum berhasil disimpan. Coba beberapa saat lagi.');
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
        relation: wishRelation.trim() || 'Tamu Undangan',
        message: wishText.trim(),
        attendanceBadge: rsvpStatus,
      });
      setWishText('');
      setWishSent(true);
      window.setTimeout(() => setWishSent(false), 3000);
    } finally {
      setWishBusy(false);
    }
  };

  const scrollToId = (id: string) => {
    document.getElementById(id)?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  const storyFallbackPhotos = [
    c.storyCoverPhoto || GENERATED_ASSETS.rivieraVenueSpread,
    GENERATED_ASSETS.weddingRingDetail,
    GENERATED_ASSETS.weddingCoupleHero,
    GENERATED_ASSETS.rivieraEditorialCover,
  ];

  const containerRef = useRef<HTMLDivElement>(null);
  useElementRevealObserver(containerRef, [stories.length, gallery.length, wishes.length, accounts.length]);

  return (
    <div
      ref={containerRef}
      className="relative w-full min-h-full"
      style={{ backgroundColor: bg, color: ink, fontFamily: bodyFont }}
    >
      {/* Running Masthead Header */}
      <header
        className="sticky top-0 z-20 px-4 sm:px-8 border-b em-splash-down em-sd-1"
        style={{ backgroundColor: 'rgba(244, 239, 230, 0.95)', borderColor: rule }}
      >
        <div className="max-w-2xl mx-auto h-12 flex items-center justify-between text-[10px] tracking-[0.22em] uppercase">
          <span className="font-semibold truncate" style={{ color: ink }}>
            {c.groomName} &amp; {c.brideName}
          </span>
          <span className="hidden sm:inline tabular-nums" style={{ color: muted }}>
            Issue {formatIssueDate(c.ceremonyDate, c.weddingDateIso)}
          </span>
          {invitation.music?.enabled !== false && hasAny(['music']) ? (
            <button
              type="button"
              onClick={onToggleAudio}
              className="inline-flex items-center gap-1.5 font-medium cursor-pointer"
              style={{ color: cypress }}
            >
              {audioPlaying ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
              <span>{audioPlaying ? 'Jeda' : 'Musik'}</span>
            </button>
          ) : (
            <span style={{ color: muted }}>Undangan</span>
          )}
        </div>
      </header>

      <article className="max-w-2xl mx-auto px-4 sm:px-8 pt-8 pb-28 space-y-14">
        {/* ==================== 01. FRONTISPIECE HERO ==================== */}
        <section id="riv-hero" className="space-y-6">
          <div className="text-center space-y-2.5 border-b pb-6" style={{ borderColor: ink }}>
            <p
              data-em-reveal=""
              className="text-[10px] tracking-[0.3em] uppercase em-from-down em-delay-1"
              style={{ color: brass }}
            >
              {c.coverTagline || 'Undangan Pernikahan Resmi'}
            </p>
            <h1
              data-em-reveal=""
              className="text-5xl sm:text-6xl font-medium leading-[1.0] tracking-tight em-from-up em-delay-2"
              style={{ fontFamily: displayFont, color: ink }}
            >
              {c.groomName}{' '}
              <span className="italic font-normal" style={{ color: brass }}>
                &amp;
              </span>{' '}
              {c.brideName}
            </h1>
            {c.invitationHeadline && (
              <p
                data-em-reveal=""
                className="text-xs max-w-md mx-auto leading-relaxed em-from-up em-delay-3"
                style={{ color: muted }}
              >
                {c.invitationHeadline}
              </p>
            )}
            <div
              data-em-reveal=""
              className="pt-2 flex flex-wrap items-center justify-center gap-x-4 gap-y-1 text-[11px] font-medium tracking-[0.06em] em-from-zoom em-delay-4"
              style={{ color: cypress }}
            >
              <span>{ceremonyDateLabel}</span>
              <span style={{ color: brass }}>·</span>
              <span>{c.ceremonyVenue}</span>
            </div>
          </div>

          {/* Full Framed Editorial Photograph when photos active */}
          {heroPhoto ? (
            <figure
              data-em-reveal=""
              className="border p-2.5 sm:p-3.5 relative em-from-clip em-delay-2"
              style={{ backgroundColor: paper, borderColor: rule }}
            >
              <div className="aspect-[4/5] sm:aspect-[16/11] w-full overflow-hidden">
                <SafeImage
                  src={heroPhoto}
                  alt={`${c.groomName} & ${c.brideName}`}
                  className="w-full h-full object-cover object-center"
                />
              </div>
              <figcaption
                className="pt-3 flex items-center justify-between text-[10px] tracking-[0.18em] uppercase"
                style={{ color: muted }}
              >
                <span>Plate I · The Couple</span>
                <span className="tabular-nums">
                  {formatIssueDate(c.ceremonyDate, c.weddingDateIso)}
                </span>
              </figcaption>
            </figure>
          ) : (
            <div
              data-em-reveal=""
              className="border py-8 px-4 flex flex-col items-center justify-center gap-2 em-from-zoom em-delay-2"
              style={{ backgroundColor: paper, borderColor: rule }}
            >
              <div
                className="w-20 h-20 rounded-full border flex items-center justify-center text-2xl italic font-medium"
                style={{ borderColor: brass, color: brass, fontFamily: displayFont, backgroundColor: bg }}
              >
                {groomInitial} · {brideInitial}
              </div>
              <p className="text-[10px] tracking-[0.2em] uppercase" style={{ color: muted }}>
                Monograf Pernikahan · {formatIssueDate(c.ceremonyDate, c.weddingDateIso)}
              </p>
            </div>
          )}

          {/* Editorial 4-Column Countdown Ledger */}
          {hasAny(['countdown', 'wedding_date']) && (
            <div
              className="border-t-2 border-b py-5 grid grid-cols-4 text-center divide-x"
              style={{ borderColor: cypress }}
            >
              {[
                { label: 'Hari', value: countdown.days, motion: 'em-from-up em-delay-1' },
                { label: 'Jam', value: countdown.hours, motion: 'em-from-down em-delay-2' },
                { label: 'Menit', value: countdown.mins, motion: 'em-from-up em-delay-3' },
                { label: 'Detik', value: countdown.secs, motion: 'em-from-zoom em-delay-4' },
              ].map((item) => (
                <div
                  key={item.label}
                  data-em-reveal=""
                  className={item.motion}
                  style={{ borderColor: rule }}
                >
                  <p
                    className="text-3xl sm:text-4xl font-medium tabular-nums"
                    style={{ fontFamily: displayFont, color: cypress }}
                  >
                    {String(item.value).padStart(2, '0')}
                  </p>
                  <p
                    className="text-[10px] tracking-[0.22em] uppercase mt-1"
                    style={{ color: muted }}
                  >
                    {item.label}
                  </p>
                </div>
              ))}
            </div>
          )}
        </section>

        {/* ==================== 02. PROLOG / OPENING QUOTE ==================== */}
        {hasAny(['couple_intro']) && c.openingQuote && (
          <section
            data-em-reveal=""
            className="py-7 px-5 sm:px-8 border em-from-tilt em-delay-1"
            style={{ backgroundColor: paper, borderColor: rule }}
          >
            <div className="grid grid-cols-1 sm:grid-cols-12 gap-5 items-start">
              <div data-em-reveal="" className="sm:col-span-3 space-y-1 em-from-left em-delay-1">
                <p className="text-[10px] tracking-[0.24em] uppercase" style={{ color: brass }}>
                  Prolog
                </p>
                <p
                  className="text-6xl leading-none font-serif"
                  style={{ fontFamily: displayFont, color: rule }}
                  aria-hidden="true"
                >
                  “
                </p>
              </div>
              <div className="sm:col-span-9 space-y-3">
                <blockquote
                  data-em-reveal=""
                  className="text-xl sm:text-2xl italic leading-relaxed em-from-right em-delay-2"
                  style={{ fontFamily: displayFont, color: ink }}
                >
                  {c.openingQuote}
                </blockquote>
                {c.openingQuoteSource && (
                  <p
                    data-em-reveal=""
                    className="text-[11px] font-medium tracking-[0.14em] uppercase em-from-up em-delay-3"
                    style={{ color: brass }}
                  >
                    — {c.openingQuoteSource}
                  </p>
                )}
              </div>
            </div>
          </section>
        )}

        {/* ==================== 03. PROFIL MEMPELAI — MONOGRAPH SPREADS ==================== */}
        {hasAny(['profiles', 'parents']) && (
          <section id="riv-couple" className="space-y-9">
            <div className="flex items-end justify-between border-b pb-3" style={{ borderColor: ink }}>
              <div data-em-reveal="" className="em-from-left em-delay-1">
                <p className="text-[10px] tracking-[0.26em] uppercase" style={{ color: brass }}>
                  01 · Profil Mempelai
                </p>
                <h2 className="text-3xl sm:text-4xl font-medium mt-0.5" style={{ fontFamily: displayFont, color: ink }}>
                  Dua Sosok, Satu Kisah
                </h2>
              </div>
              <span
                data-em-reveal=""
                className="text-lg italic hidden sm:inline em-from-right em-delay-2"
                style={{ fontFamily: displayFont, color: brass }}
              >
                {groomInitial} &amp; {brideInitial}
              </span>
            </div>

            {/* Groom Spread */}
            {(() => {
              const portraits = resolveCouplePortraits(c, { heroVariant: 'riviera-editorial', isDark: template.theme.isDark });
              const groomLineage = formatParentLine('Putra', c.groomFather, c.groomMother);
              const brideLineage = formatParentLine('Putri', c.brideFather, c.brideMother);
              return (
                <>
                  <div className="grid grid-cols-1 sm:grid-cols-12 gap-6 items-center">
                    {portraits.groomPhoto?.trim() ? (
                      <div
                        data-em-reveal=""
                        className="sm:col-span-5 border p-2 em-from-left em-delay-1"
                        style={{ backgroundColor: paper, borderColor: rule }}
                      >
                        <div className="aspect-[3/4] overflow-hidden">
                          <SafeImage
                            src={portraits.groomPhoto}
                            alt={c.groomFullName || c.groomName}
                            className="w-full h-full object-cover object-top"
                          />
                        </div>
                      </div>
                    ) : (
                      <div data-em-reveal="" className="sm:col-span-4 flex justify-center em-from-left em-delay-1">
                        <div
                          className="w-28 h-28 rounded-full border flex items-center justify-center text-4xl italic font-medium"
                          style={{ borderColor: brass, color: brass, backgroundColor: paper, fontFamily: displayFont }}
                        >
                          {groomInitial}
                        </div>
                      </div>
                    )}
                    <div
                      data-em-reveal=""
                      className={`${portraits.groomPhoto?.trim() ? 'sm:col-span-7' : 'sm:col-span-8'} space-y-2.5 em-from-right em-delay-2`}
                    >
                      <p className="text-[10px] tracking-[0.24em] uppercase" style={{ color: brass }}>
                        Mempelai Pria
                      </p>
                      <h3
                        className="text-3xl font-medium leading-tight"
                        style={{ fontFamily: displayFont, color: ink }}
                      >
                        {c.groomFullName || c.groomName}
                      </h3>
                      {hasAny(['parents']) && groomLineage && (
                        <p className="text-xs leading-relaxed" style={{ color: muted }}>
                          {groomLineage}
                        </p>
                      )}
                      {c.groomBio && (
                        <p className="text-xs leading-relaxed pt-1 border-t" style={{ color: ink, borderColor: rule }}>
                          {c.groomBio}
                        </p>
                      )}
                      {groomIg && (
                        <a
                          href={groomIg.url}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1.5 text-xs font-medium pt-1 hover:underline"
                          style={{ color: cypress }}
                        >
                          <Instagram className="w-3.5 h-3.5" />
                          <span>{groomIg.handle}</span>
                        </a>
                      )}
                    </div>
                  </div>

                  {/* Center Monogram Rule */}
                  <div className="flex items-center gap-4">
                    <span data-em-reveal="" className="flex-1 h-px em-from-draw-x em-delay-1" style={{ backgroundColor: rule }} />
                    <span
                      data-em-reveal=""
                      className="w-11 h-11 rounded-full border flex items-center justify-center text-sm italic font-medium em-from-zoom em-delay-2"
                      style={{ borderColor: brass, color: brass, fontFamily: displayFont, backgroundColor: paper }}
                    >
                      {groomInitial}&amp;{brideInitial}
                    </span>
                    <span data-em-reveal="" className="flex-1 h-px em-from-draw-x em-delay-1" style={{ backgroundColor: rule }} />
                  </div>

                  {/* Bride Spread */}
                  <div className="grid grid-cols-1 sm:grid-cols-12 gap-6 items-center">
                    <div
                      data-em-reveal=""
                      className={`${portraits.bridePhoto?.trim() ? 'sm:col-span-7' : 'sm:col-span-8'} space-y-2.5 sm:text-right order-2 sm:order-1 em-from-left em-delay-2`}
                    >
                      <p className="text-[10px] tracking-[0.24em] uppercase" style={{ color: brass }}>
                        Mempelai Wanita
                      </p>
                      <h3
                        className="text-3xl font-medium leading-tight"
                        style={{ fontFamily: displayFont, color: ink }}
                      >
                        {c.brideFullName || c.brideName}
                      </h3>
                      {hasAny(['parents']) && brideLineage && (
                        <p className="text-xs leading-relaxed" style={{ color: muted }}>
                          {brideLineage}
                        </p>
                      )}
                      {c.brideBio && (
                        <p className="text-xs leading-relaxed pt-1 border-t" style={{ color: ink, borderColor: rule }}>
                          {c.brideBio}
                        </p>
                      )}
                      {brideIg && (
                        <a
                          href={brideIg.url}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1.5 text-xs font-medium pt-1 hover:underline sm:ml-auto"
                          style={{ color: cypress }}
                        >
                          <Instagram className="w-3.5 h-3.5" />
                          <span>{brideIg.handle}</span>
                        </a>
                      )}
                    </div>
                    {portraits.bridePhoto?.trim() ? (
                      <div
                        data-em-reveal=""
                        className="sm:col-span-5 border p-2 order-1 sm:order-2 em-from-right em-delay-1"
                        style={{ backgroundColor: paper, borderColor: rule }}
                      >
                        <div className="aspect-[3/4] overflow-hidden">
                          <SafeImage
                            src={portraits.bridePhoto}
                            alt={c.brideFullName || c.brideName}
                            className="w-full h-full object-cover object-top"
                          />
                        </div>
                      </div>
                    ) : (
                      <div data-em-reveal="" className="sm:col-span-4 flex justify-center order-1 sm:order-2 em-from-right em-delay-1">
                        <div
                          className="w-28 h-28 rounded-full border flex items-center justify-center text-4xl italic font-medium"
                          style={{ borderColor: brass, color: brass, backgroundColor: paper, fontFamily: displayFont }}
                        >
                          {brideInitial}
                        </div>
                      </div>
                    )}
                  </div>
                </>
              );
            })()}
          </section>
        )}

        {/* ==================== 04. AGENDA ACARA, PETA & DRESS CODE ==================== */}
        {hasAny(['ceremony', 'reception', 'location', 'maps']) && (
          <section id="riv-event" className="space-y-6">
            <div className="flex items-end justify-between border-b pb-3" style={{ borderColor: ink }}>
              <div data-em-reveal="" className="em-from-down em-delay-1">
                <p className="text-[10px] tracking-[0.26em] uppercase" style={{ color: brass }}>
                  02 · Agenda Acara
                </p>
                <h2 className="text-3xl sm:text-4xl font-medium mt-0.5" style={{ fontFamily: displayFont, color: ink }}>
                  Jadwal &amp; Lokasi
                </h2>
              </div>
            </div>

            {venuePhoto && (
              <figure
                data-em-reveal=""
                className="border p-2.5 em-from-clip em-delay-2"
                style={{ backgroundColor: paper, borderColor: rule }}
              >
                <div className="aspect-[16/9] overflow-hidden">
                  <SafeImage
                    src={venuePhoto}
                    alt={c.ceremonyVenue || 'Lokasi Pernikahan'}
                    className="w-full h-full object-cover"
                  />
                </div>
                <figcaption
                  className="pt-2.5 flex items-center justify-between text-[10px] tracking-[0.18em] uppercase"
                  style={{ color: muted }}
                >
                  <span>Plate II · The Venue</span>
                  <span>{c.ceremonyVenue}</span>
                </figcaption>
              </figure>
            )}

            {/* Dual Editorial Ticket Schedule */}
            {(() => {
              const eventList = [
                {
                  enabled: hasAny(['ceremony']),
                  num: 'Sesi I',
                  title: c.ceremonyTitle || 'Akad Nikah',
                  date: ceremonyDateLabel,
                  dateRaw: c.ceremonyDate,
                  time: c.ceremonyTime,
                  venue: c.ceremonyVenue,
                  address: c.ceremonyAddress,
                },
                {
                  enabled:
                    hasAny(['reception']) &&
                    Boolean(c.receptionVenue?.trim() || c.receptionTime?.trim() || c.receptionDate?.trim()),
                  num: 'Sesi II',
                  title: c.receptionTitle || 'Resepsi Pernikahan',
                  date: receptionDateLabel,
                  dateRaw: c.receptionDate || c.ceremonyDate,
                  time: c.receptionTime,
                  venue: c.receptionVenue || c.ceremonyVenue,
                  address: c.receptionAddress || c.ceremonyAddress,
                },
              ].filter((e) => e.enabled);
              return (
                <div className={`grid grid-cols-1 ${eventList.length > 1 ? 'sm:grid-cols-2' : ''} gap-4`}>
                  {eventList.map((evt, idx) => (
                  <div
                    key={evt.num}
                    data-em-reveal=""
                    className={`border p-5 flex flex-col justify-between space-y-4 ${
                      idx % 2 === 0 ? 'em-from-left em-delay-1' : 'em-from-right em-delay-2'
                    }`}
                    style={{ backgroundColor: paper, borderColor: rule }}
                  >
                    <div className="space-y-2.5">
                      <div className="flex items-center justify-between border-b pb-2" style={{ borderColor: rule }}>
                        <span className="text-[10px] tracking-[0.22em] uppercase" style={{ color: brass }}>
                          {evt.num}
                        </span>
                        <span className="inline-flex items-center gap-1 text-[11px] font-medium tabular-nums" style={{ color: cypress }}>
                          <Clock className="w-3.5 h-3.5" />
                          {evt.time}
                        </span>
                      </div>
                      <h3 className="text-2xl font-medium" style={{ fontFamily: displayFont, color: ink }}>
                        {evt.title}
                      </h3>
                      <p className="text-xs font-medium" style={{ color: cypress }}>
                        {evt.date}
                      </p>
                      <div className="text-xs leading-relaxed space-y-0.5" style={{ color: muted }}>
                        <p className="font-semibold" style={{ color: ink }}>
                          {evt.venue}
                        </p>
                        {evt.address && <p>{evt.address}</p>}
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center gap-3 pt-3 border-t text-[11px] font-medium" style={{ borderColor: rule }}>
                      {hasAny(['maps', 'location']) && (c.mapsUrl || c.mapsQuery || evt.venue || c.ceremonyVenue) && (
                        <a
                          href={
                            c.mapsUrl?.trim() ||
                            `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(
                              c.mapsQuery || evt.venue || c.ceremonyVenue || evt.address || ''
                            )}`
                          }
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1 px-3 py-1.5 border hover:opacity-80"
                          style={{ borderColor: cypress, color: cypress }}
                        >
                          <MapPin className="w-3.5 h-3.5" />
                          <span>Peta</span>
                          <ExternalLink className="w-3 h-3" />
                        </a>
                      )}
                      <a
                        href={buildGoogleCalendarUrl({
                          title: `${evt.title} — ${coupleTitle}`,
                          dateRaw: evt.dateRaw,
                          fallbackIso: c.weddingDateIso,
                          venue: `${evt.venue}, ${evt.address}`,
                          details: `Undangan Pernikahan ${coupleTitle}`,
                        })}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 px-3 py-1.5 border hover:opacity-80"
                        style={{ borderColor: rule, color: brass }}
                      >
                        <Calendar className="w-3.5 h-3.5" />
                        <span>Kalender</span>
                      </a>
                    </div>
                  </div>
                  ))}
                </div>
              );
            })()}

            {/* Dress Code / Guest Color Palette Strip */}
            <div
              data-em-reveal=""
              className="border px-5 py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4 em-from-tilt em-delay-1"
              style={{ backgroundColor: linen, borderColor: rule }}
            >
              <div>
                <p className="text-[10px] tracking-[0.22em] uppercase" style={{ color: brass }}>
                  Panduan Busana (Dress Code)
                </p>
                <p className="text-xs mt-0.5" style={{ color: ink }}>
                  Nuansa hangat alabaster, champagne, hijau cypress, dan sentuhan kuningan lembut.
                </p>
              </div>
              <div className="flex items-center gap-2.5 shrink-0">
                {DRESS_CODE_SWATCHES.map((sw, idx) => (
                  <div
                    key={sw.name}
                    data-em-reveal=""
                    className={`text-center em-from-zoom em-delay-${Math.min(idx + 1, 5)}`}
                  >
                    <span
                      className="block w-7 h-7 rounded-full border border-black/15 mx-auto"
                      style={{ backgroundColor: sw.hex }}
                      title={sw.name}
                    />
                  </div>
                ))}
              </div>
            </div>
          </section>
        )}

        {/* ==================== 05. KRONOLOGI KISAH CINTA (PHOTO-BACKED) ==================== */}
        {hasAny(['love_story']) && stories.length > 0 && (
          <section id="riv-story" className="space-y-7">
            <div className="flex items-end justify-between border-b pb-3" style={{ borderColor: ink }}>
              <div data-em-reveal="" className="em-from-left em-delay-1">
                <p className="text-[10px] tracking-[0.26em] uppercase" style={{ color: brass }}>
                  03 · Kronologi
                </p>
                <h2 className="text-3xl sm:text-4xl font-medium mt-0.5" style={{ fontFamily: displayFont, color: ink }}>
                  Jejak Perjalanan Kami
                </h2>
              </div>
            </div>

            <div className="space-y-5">
              {stories.map((item, idx) => {
                const storyImg = hidePhotos
                  ? ''
                  : item.photoUrl || storyFallbackPhotos[idx % storyFallbackPhotos.length];
                const isEven = idx % 2 === 1;
                return (
                  <div
                    key={item.id || idx}
                    data-em-reveal=""
                    className={`border p-3 sm:p-4 grid grid-cols-1 sm:grid-cols-12 gap-4 items-center ${
                      isEven ? 'em-from-right' : 'em-from-left'
                    } em-delay-${Math.min((idx % 3) + 1, 4)}`}
                    style={{ backgroundColor: paper, borderColor: rule }}
                  >
                    {storyImg && (
                      <div
                        data-em-reveal=""
                        className={`sm:col-span-5 aspect-[4/3] overflow-hidden border em-from-clip em-delay-2 ${
                          isEven ? 'sm:order-2' : ''
                        }`}
                        style={{ borderColor: rule }}
                      >
                        <SafeImage
                          src={storyImg}
                          alt={item.title}
                          className="w-full h-full object-cover"
                        />
                      </div>
                    )}
                    <div
                      data-em-reveal=""
                      className={`${storyImg ? 'sm:col-span-7' : 'sm:col-span-12'} space-y-2 em-from-up em-delay-3 ${isEven && storyImg ? 'sm:order-1 sm:text-right' : ''}`}
                    >
                      <div
                        className={`flex items-baseline gap-2.5 ${isEven && storyImg ? 'sm:justify-end' : ''}`}
                      >
                        <span
                          className="text-2xl font-medium tabular-nums"
                          style={{ fontFamily: displayFont, color: brass }}
                        >
                          {String(idx + 1).padStart(2, '0')}
                        </span>
                        <span className="text-[10px] tracking-[0.22em] uppercase tabular-nums" style={{ color: muted }}>
                          {item.year}
                        </span>
                      </div>
                      <h3 className="text-2xl font-medium" style={{ fontFamily: displayFont, color: ink }}>
                        {item.title}
                      </h3>
                      <p className="text-xs leading-relaxed" style={{ color: muted }}>
                        {item.description}
                      </p>
                    </div>
                  </div>
                );
              })}
            </div>
          </section>
        )}

        {/* ==================== 06. GALERI ARSIP VISUAL ==================== */}
        {hasAny(['gallery']) && gallery.length > 0 && (
          <section id="riv-gallery" className="space-y-6">
            <div className="flex items-end justify-between border-b pb-3" style={{ borderColor: ink }}>
              <div data-em-reveal="" className="em-from-left em-delay-1">
                <p className="text-[10px] tracking-[0.26em] uppercase" style={{ color: brass }}>
                  04 · Arsip Visual
                </p>
                <h2 className="text-3xl sm:text-4xl font-medium mt-0.5" style={{ fontFamily: displayFont, color: ink }}>
                  Galeri Momen
                </h2>
              </div>
              <span
                data-em-reveal=""
                className="text-[10px] tracking-[0.18em] uppercase tabular-nums em-from-right em-delay-2"
                style={{ color: muted }}
              >
                {gallery.length} Foto
              </span>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 sm:gap-4">
              {gallery.map((photo, idx) => {
                const animVariant =
                  idx === 0
                    ? 'em-from-clip em-delay-1'
                    : idx % 3 === 1
                      ? 'em-from-left em-delay-2'
                      : idx % 3 === 2
                        ? 'em-from-zoom em-delay-3'
                        : 'em-from-right em-delay-4';
                return (
                  <button
                    key={`${photo}-${idx}`}
                    type="button"
                    data-em-reveal=""
                    onClick={() => setLightboxIdx(idx)}
                    className={`group text-left border p-2 transition-colors cursor-pointer ${animVariant} ${
                      idx === 0 ? 'col-span-2 sm:col-span-3' : ''
                    }`}
                    style={{ backgroundColor: paper, borderColor: rule }}
                  >
                    <div
                      className={`w-full overflow-hidden ${
                        idx === 0 ? 'aspect-[16/9]' : 'aspect-[4/5]'
                      }`}
                    >
                      <SafeImage
                        src={photo}
                        alt={`Arsip foto ${idx + 1}`}
                        className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-[1.03]"
                      />
                    </div>
                    <p
                      className="pt-1.5 text-[10px] tracking-[0.18em] uppercase tabular-nums"
                      style={{ color: muted }}
                    >
                      Fig. {String(idx + 1).padStart(2, '0')}
                    </p>
                  </button>
                );
              })}
            </div>
          </section>
        )}

        {/* ==================== 07. AMPLOP DIGITAL & TANDA KASIH ==================== */}
        {hasAny(['gift']) && (accounts.length > 0 || c.giftNote) && (
          <section id="riv-gift" className="space-y-6">
            <div className="flex items-end justify-between border-b pb-3" style={{ borderColor: ink }}>
              <div data-em-reveal="" className="em-from-down em-delay-1">
                <p className="text-[10px] tracking-[0.26em] uppercase" style={{ color: brass }}>
                  05 · Tanda Kasih
                </p>
                <h2 className="text-3xl sm:text-4xl font-medium mt-0.5" style={{ fontFamily: displayFont, color: ink }}>
                  Amplop Digital
                </h2>
              </div>
              <Gift className="w-5 h-5" style={{ color: brass }} />
            </div>

            <p data-em-reveal="" className="text-xs leading-relaxed em-from-up em-delay-2" style={{ color: muted }}>
              {c.giftNote ||
                'Kehadiran dan doa restu Anda adalah hadiah terindah bagi kami. Namun apabila bermaksud memberikan tanda kasih, dapat disalurkan melalui rekening berikut.'}
            </p>

            {accounts.length > 0 && (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                {accounts.map((acc, idx) => {
                  const isCopied = copiedId === acc.id;
                  return (
                    <div
                      key={acc.id}
                      data-em-reveal=""
                      className={`border border-dashed p-5 flex flex-col justify-between gap-4 ${
                        idx % 2 === 0 ? 'em-from-card-deal em-delay-1' : 'em-from-tilt em-delay-2'
                      }`}
                      style={{ backgroundColor: paper, borderColor: brass }}
                    >
                      <div>
                        <p className="text-[10px] tracking-[0.24em] uppercase" style={{ color: brass }}>
                          {acc.bankName}
                        </p>
                        <p
                          className="text-xl font-mono font-semibold tabular-nums mt-1 break-all"
                          style={{ color: ink }}
                        >
                          {acc.accountNumber}
                        </p>
                        <p className="text-xs mt-1" style={{ color: muted }}>
                          a.n. {acc.accountHolder}
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => handleCopy(acc.id, acc.accountNumber)}
                        className="w-full py-2 text-[11px] font-semibold tracking-[0.14em] uppercase inline-flex items-center justify-center gap-1.5 border transition-colors cursor-pointer"
                        style={{
                          borderColor: isCopied ? cypress : rule,
                          backgroundColor: isCopied ? cypress : 'transparent',
                          color: isCopied ? '#FAF8F4' : cypress,
                        }}
                      >
                        {isCopied ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                        <span>{isCopied ? 'Nomor Tersalin' : 'Salin Nomor Rekening'}</span>
                      </button>
                    </div>
                  );
                })}
              </div>
            )}
          </section>
        )}

        {/* ==================== 08. RSVP, STATISTIK & DOA RESTU ==================== */}
        {hasAny(['rsvp', 'wishes', 'guestbook']) && (
          <section id="riv-rsvp" className="space-y-8">
            <div className="flex items-end justify-between border-b pb-3" style={{ borderColor: ink }}>
              <div data-em-reveal="" className="em-from-left em-delay-1">
                <p className="text-[10px] tracking-[0.26em] uppercase" style={{ color: brass }}>
                  06 · Balas Undangan
                </p>
                <h2 className="text-3xl sm:text-4xl font-medium mt-0.5" style={{ fontFamily: displayFont, color: ink }}>
                  RSVP &amp; Doa Restu
                </h2>
              </div>
            </div>

            {/* Live Attendance & Wishes Summary Strip */}
            <div
              className="grid grid-cols-3 border text-center divide-x"
              style={{ backgroundColor: paper, borderColor: rule }}
            >
              {[
                { label: 'Hadir', value: wishStats.attending, color: cypress },
                { label: 'Berhalangan', value: wishStats.declined, color: brass },
                { label: 'Total Ucapan', value: wishStats.total, color: ink },
              ].map((stat, idx) => (
                <div
                  key={stat.label}
                  data-em-reveal=""
                  className={`py-3.5 px-2 em-from-zoom em-delay-${idx + 1}`}
                  style={{ borderColor: rule }}
                >
                  <p
                    className="text-2xl sm:text-3xl font-medium tabular-nums"
                    style={{ fontFamily: displayFont, color: stat.color }}
                  >
                    {stat.value}
                  </p>
                  <p className="text-[10px] tracking-[0.18em] uppercase mt-0.5" style={{ color: muted }}>
                    {stat.label}
                  </p>
                </div>
              ))}
            </div>

            {hasAny(['rsvp']) && (
              <form
                onSubmit={handleRsvp}
                data-em-reveal=""
                className="border p-5 sm:p-7 space-y-5 text-xs em-from-tilt em-delay-1"
                style={{ backgroundColor: paper, borderColor: rule }}
              >
                <div data-em-reveal="" className="flex items-center gap-2 border-b pb-3 em-from-left em-delay-1" style={{ borderColor: rule }}>
                  <Users className="w-4 h-4" style={{ color: brass }} />
                  <p className="text-[11px] font-semibold tracking-[0.18em] uppercase" style={{ color: ink }}>
                    Kartu Konfirmasi Kehadiran
                  </p>
                </div>

                <div data-em-reveal="" className="grid grid-cols-1 sm:grid-cols-2 gap-5 em-from-up em-delay-2">
                  <div>
                    <label className="block text-[10px] tracking-[0.18em] uppercase mb-1" style={{ color: muted }}>
                      Nama Lengkap
                    </label>
                    <input
                      type="text"
                      value={rsvpName}
                      onChange={(e) => setRsvpName(e.target.value)}
                      placeholder="Tuliskan nama Anda"
                      className="w-full py-2 bg-transparent border-b outline-none"
                      style={{ borderColor: rule, color: ink }}
                    />
                  </div>
                  <div>
                    <label className="block text-[10px] tracking-[0.18em] uppercase mb-1" style={{ color: muted }}>
                      No. WhatsApp
                    </label>
                    <input
                      type="tel"
                      value={rsvpPhone}
                      onChange={(e) => setRsvpPhone(e.target.value)}
                      placeholder="Opsional"
                      className="w-full py-2 bg-transparent border-b outline-none"
                      style={{ borderColor: rule, color: ink }}
                    />
                  </div>
                </div>

                <div data-em-reveal="" className="grid grid-cols-1 sm:grid-cols-3 gap-5 em-from-up em-delay-3">
                  <div>
                    <label className="block text-[10px] tracking-[0.18em] uppercase mb-1" style={{ color: muted }}>
                      Status Kehadiran
                    </label>
                    <select
                      value={rsvpStatus}
                      onChange={(e) => setRsvpStatus(e.target.value as 'attending' | 'not_attending')}
                      className="w-full py-2 bg-transparent border-b outline-none"
                      style={{ borderColor: rule, color: ink }}
                    >
                      <option value="attending">Insha Allah Hadir</option>
                      <option value="not_attending">Berhalangan Hadir</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-[10px] tracking-[0.18em] uppercase mb-1" style={{ color: muted }}>
                      Sesi Acara
                    </label>
                    <select
                      value={rsvpSession}
                      onChange={(e) => setRsvpSession(e.target.value)}
                      className="w-full py-2 bg-transparent border-b outline-none"
                      style={{ borderColor: rule, color: ink }}
                    >
                      <option value="Akad & Resepsi">Akad &amp; Resepsi</option>
                      <option value="Akad Nikah">Akad Nikah</option>
                      <option value="Resepsi">Resepsi</option>
                    </select>
                  </div>
                  {rsvpStatus === 'attending' && (
                    <div>
                      <label className="block text-[10px] tracking-[0.18em] uppercase mb-1" style={{ color: muted }}>
                        Jumlah Tamu
                      </label>
                      <input
                        type="number"
                        min={1}
                        max={10}
                        value={rsvpCount}
                        onChange={(e) => setRsvpCount(Number(e.target.value) || 1)}
                        className="w-full py-2 bg-transparent border-b outline-none tabular-nums"
                        style={{ borderColor: rule, color: ink }}
                      />
                    </div>
                  )}
                </div>

                <div data-em-reveal="" className="em-from-up em-delay-4">
                  <label className="block text-[10px] tracking-[0.18em] uppercase mb-1" style={{ color: muted }}>
                    Pesan Tambahan
                  </label>
                  <textarea
                    rows={2}
                    value={rsvpMessage}
                    onChange={(e) => setRsvpMessage(e.target.value)}
                    placeholder="Tuliskan pesan singkat untuk mempelai (opsional)"
                    className="w-full py-2 bg-transparent border-b outline-none resize-none"
                    style={{ borderColor: rule, color: ink }}
                  />
                </div>

                {rsvpErr && <p className="text-red-700 text-[11px]">{rsvpErr}</p>}
                {rsvpSent && (
                  <p className="text-[11px] font-medium" style={{ color: cypress }}>
                    Terima kasih, konfirmasi kehadiran Anda telah tercatat.
                  </p>
                )}

                <button
                  type="submit"
                  disabled={rsvpBusy}
                  data-em-reveal=""
                  className="w-full py-3 text-xs font-semibold tracking-[0.18em] uppercase inline-flex items-center justify-center gap-2 disabled:opacity-60 cursor-pointer em-from-zoom em-delay-5"
                  style={{ backgroundColor: cypress, color: '#FAF8F4' }}
                >
                  <Send className="w-3.5 h-3.5" />
                  <span>{rsvpBusy ? 'Mengirim…' : 'Kirim Konfirmasi RSVP'}</span>
                </button>
              </form>
            )}

            {hasAny(['wishes', 'guestbook']) && (
              <div className="space-y-5">
                <form
                  onSubmit={handleWish}
                  data-em-reveal=""
                  className="border p-5 space-y-4 text-xs em-from-up em-delay-1"
                  style={{ backgroundColor: paper, borderColor: rule }}
                >
                  <div className="flex items-center gap-2 border-b pb-2.5" style={{ borderColor: rule }}>
                    <Sparkles className="w-4 h-4" style={{ color: brass }} />
                    <p className="text-[11px] font-semibold tracking-[0.18em] uppercase" style={{ color: ink }}>
                      Buku Tamu &amp; Ucapan
                    </p>
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <input
                      type="text"
                      value={wishName}
                      onChange={(e) => setWishName(e.target.value)}
                      placeholder="Nama Anda"
                      className="w-full py-2 bg-transparent border-b outline-none"
                      style={{ borderColor: rule, color: ink }}
                    />
                    <input
                      type="text"
                      value={wishRelation}
                      onChange={(e) => setWishRelation(e.target.value)}
                      placeholder="Kerabat / Sahabat / Rekan"
                      className="w-full py-2 bg-transparent border-b outline-none"
                      style={{ borderColor: rule, color: ink }}
                    />
                  </div>
                  <textarea
                    rows={2}
                    value={wishText}
                    onChange={(e) => setWishText(e.target.value)}
                    placeholder="Tuliskan doa dan ucapan restu…"
                    className="w-full py-2 bg-transparent border-b outline-none resize-none"
                    style={{ borderColor: rule, color: ink }}
                  />
                  <button
                    type="submit"
                    disabled={wishBusy || !wishName.trim() || !wishText.trim()}
                    className="px-5 py-2.5 border text-[11px] font-semibold tracking-[0.16em] uppercase disabled:opacity-50 cursor-pointer"
                    style={{ borderColor: cypress, color: cypress }}
                  >
                    {wishSent ? 'Ucapan Terkirim' : 'Kirim Doa Restu'}
                  </button>
                </form>

                <div className="divide-y border-t border-b" style={{ borderColor: rule }}>
                  {wishes.length === 0 ? (
                    <p className="py-6 text-xs text-center" style={{ color: muted }}>
                      Jadilah yang pertama menuliskan doa restu.
                    </p>
                  ) : (
                    wishes.map((w, idx) => {
                      const badgeText =
                        w.attendanceBadge === 'attending'
                          ? 'Hadir'
                          : w.attendanceBadge === 'not_attending'
                            ? 'Berhalangan'
                            : 'Menunggu';
                      return (
                        <div
                          key={w.id}
                          data-em-reveal=""
                          className={`py-4 space-y-1.5 ${
                            idx % 2 === 0 ? 'em-from-left em-delay-1' : 'em-from-right em-delay-2'
                          }`}
                        >
                          <div className="flex flex-wrap items-baseline justify-between gap-2">
                            <div className="flex items-baseline gap-2">
                              <span
                                className="text-lg font-medium"
                                style={{ fontFamily: displayFont, color: ink }}
                              >
                                {w.authorName}
                              </span>
                              <span className="text-[10px] tracking-[0.14em] uppercase" style={{ color: muted }}>
                                · {w.relation || 'Tamu'}
                              </span>
                            </div>
                            <span
                              className="text-[10px] tracking-[0.16em] uppercase font-medium"
                              style={{
                                color: w.attendanceBadge === 'attending' ? cypress : brass,
                              }}
                            >
                              {badgeText}
                            </span>
                          </div>
                          <p className="text-xs leading-relaxed" style={{ color: muted }}>
                            {w.message}
                          </p>
                        </div>
                      );
                    })
                  )}
                </div>
              </div>
            )}
          </section>
        )}

        {/* ==================== 09. TIKET QR CHECK-IN & BAGIKAN ==================== */}
        {hasAny(['qrcode', 'whatsapp_share']) && (
          <section id="riv-pass" className="space-y-6">
            <div className="flex items-end justify-between border-b pb-3" style={{ borderColor: ink }}>
              <div data-em-reveal="" className="em-from-down em-delay-1">
                <p className="text-[10px] tracking-[0.26em] uppercase" style={{ color: brass }}>
                  07 · Akses Tamu
                </p>
                <h2 className="text-3xl sm:text-4xl font-medium mt-0.5" style={{ fontFamily: displayFont, color: ink }}>
                  Tiket &amp; Bagikan Undangan
                </h2>
              </div>
              <QrCode className="w-5 h-5" style={{ color: brass }} />
            </div>

            <div
              data-em-reveal=""
              className="border p-5 sm:p-6 grid grid-cols-1 sm:grid-cols-12 gap-6 items-center em-from-tilt em-delay-1"
              style={{ backgroundColor: paper, borderColor: rule }}
            >
              {hasAny(['qrcode']) && (
                <div
                  data-em-reveal=""
                  className="sm:col-span-5 flex flex-col items-center text-center sm:border-r sm:pr-5 em-from-zoom em-delay-2"
                  style={{ borderColor: rule }}
                >
                  <div className="p-2.5 border bg-white" style={{ borderColor: rule }}>
                    {qrDataUrl ? (
                      <img
                        src={qrDataUrl}
                        alt="QR Code Undangan Tamu"
                        className="w-36 h-36 object-contain"
                      />
                    ) : (
                      <div className="w-36 h-36 flex items-center justify-center text-[11px]" style={{ color: muted }}>
                        Membuat QR…
                      </div>
                    )}
                  </div>
                  <p className="text-[10px] tracking-[0.2em] uppercase mt-2.5" style={{ color: brass }}>
                    Boarding Check-In
                  </p>
                  <p className="text-sm font-medium mt-0.5" style={{ fontFamily: displayFont, color: ink }}>
                    {guestName || 'Tamu Undangan'}
                  </p>
                </div>
              )}

              {hasAny(['whatsapp_share']) && (
                <div
                  data-em-reveal=""
                  className={`${hasAny(['qrcode']) ? 'sm:col-span-7' : 'sm:col-span-12'} space-y-3 em-from-right em-delay-3`}
                >
                  <div className="flex items-center gap-1.5 text-[10px] tracking-[0.22em] uppercase" style={{ color: brass }}>
                    <Share2 className="w-3.5 h-3.5" />
                    <span>Bagikan Tautan Undangan</span>
                  </div>
                  <p className="text-xs leading-relaxed" style={{ color: muted }}>
                    Simpan tiket QR ini untuk registrasi kedatangan di lokasi acara, atau bagikan tautan
                    undangan resmi kepada keluarga dan kerabat.
                  </p>
                  <div className="flex flex-wrap gap-2.5 pt-1">
                    <a
                      href={waShareUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-2 px-4 py-2.5 text-[11px] font-semibold tracking-[0.14em] uppercase"
                      style={{ backgroundColor: cypress, color: '#FAF8F4' }}
                    >
                      <MessageCircle className="w-3.5 h-3.5" />
                      <span>Bagikan WhatsApp</span>
                    </a>
                    <button
                      type="button"
                      onClick={() => handleCopy('invite-link', invitationUrl)}
                      className="inline-flex items-center gap-2 px-4 py-2.5 border text-[11px] font-semibold tracking-[0.14em] uppercase cursor-pointer"
                      style={{ borderColor: rule, color: ink }}
                    >
                      {copiedId === 'invite-link' ? (
                        <Check className="w-3.5 h-3.5" style={{ color: cypress }} />
                      ) : (
                        <Link2 className="w-3.5 h-3.5" />
                      )}
                      <span>{copiedId === 'invite-link' ? 'Tautan Tersalin' : 'Salin Tautan'}</span>
                    </button>
                  </div>
                </div>
              )}
            </div>
          </section>
        )}

        {/* ==================== 10. CLOSING COLOPHON ==================== */}
        {hasAny(['closing']) && (
          <footer className="pt-10 border-t-2 text-center space-y-3" style={{ borderColor: ink }}>
            {c.closingMessage?.trim() && (
              <p data-em-reveal="" className="text-xs leading-relaxed max-w-md mx-auto em-from-up em-delay-1" style={{ color: muted }}>
                {c.closingMessage}
              </p>
            )}
            <p data-em-reveal="" className="text-3xl sm:text-4xl font-medium em-from-zoom em-delay-2" style={{ fontFamily: displayFont, color: ink }}>
              {c.closingSignature || coupleTitle}
            </p>
            <p data-em-reveal="" className="text-[10px] tracking-[0.26em] uppercase pt-2 em-from-up em-delay-3" style={{ color: muted }}>
              Maison Riviera Edition · {formatIssueDate(c.ceremonyDate, c.weddingDateIso)}
            </p>
          </footer>
        )}
      </article>

      {/* Bottom Editorial Index Dock */}
      <nav
        aria-label="Navigasi undangan"
        className={`${isPreview ? 'sticky' : 'fixed'} bottom-0 inset-x-0 z-20 border-t`}
        style={{ backgroundColor: 'rgba(252, 251, 248, 0.96)', borderColor: rule }}
      >
        <div className="max-w-2xl mx-auto px-4 h-12 flex items-center justify-between text-[10px] tracking-[0.16em] uppercase">
          {[
            { id: 'riv-hero', label: 'Sampul', show: true },
            { id: 'riv-couple', label: 'Mempelai', show: hasAny(['profiles', 'parents']) },
            { id: 'riv-event', label: 'Agenda', show: hasAny(['ceremony', 'reception', 'location', 'maps']) },
            { id: 'riv-gallery', label: 'Galeri', show: hasAny(['gallery']) && gallery.length > 0 },
            { id: 'riv-rsvp', label: 'RSVP', show: hasAny(['rsvp', 'wishes', 'guestbook']) },
          ]
            .filter((nav) => nav.show)
            .map((nav) => (
            <button
              key={nav.id}
              type="button"
              onClick={() => scrollToId(nav.id)}
              className="font-medium hover:opacity-70 whitespace-nowrap cursor-pointer"
              style={{ color: ink }}
            >
              {nav.label}
            </button>
          ))}
        </div>
      </nav>

      {/* Lightbox with Prev / Next */}
      {lightboxIdx !== null && gallery[lightboxIdx] && (
        <div
          className="fixed inset-0 z-50 bg-[#141715]/94 flex items-center justify-center p-4"
          onClick={() => setLightboxIdx(null)}
        >
          <button
            type="button"
            onClick={() => setLightboxIdx(null)}
            className="absolute top-4 right-4 p-2 text-white/90 hover:text-white cursor-pointer"
            aria-label="Tutup foto"
          >
            <X className="w-6 h-6" />
          </button>
          {gallery.length > 1 && (
            <>
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  setLightboxIdx((lightboxIdx - 1 + gallery.length) % gallery.length);
                }}
                aria-label="Foto sebelumnya"
                className="absolute left-3 sm:left-6 p-2 text-white/80 hover:text-white cursor-pointer"
              >
                <ChevronLeft className="w-7 h-7" />
              </button>
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  setLightboxIdx((lightboxIdx + 1) % gallery.length);
                }}
                aria-label="Foto berikutnya"
                className="absolute right-3 sm:right-6 p-2 text-white/80 hover:text-white cursor-pointer"
              >
                <ChevronRight className="w-7 h-7" />
              </button>
            </>
          )}
          <div className="flex flex-col items-center gap-3" onClick={(e) => e.stopPropagation()}>
            <img
              src={gallery[lightboxIdx]}
              alt={`Arsip foto ${lightboxIdx + 1}`}
              referrerPolicy="no-referrer"
              className="max-h-[82vh] max-w-[90vw] object-contain"
            />
            <p className="text-[11px] tracking-[0.22em] uppercase text-white/75 tabular-nums">
              Fig. {String(lightboxIdx + 1).padStart(2, '0')} / {String(gallery.length).padStart(2, '0')}
            </p>
          </div>
        </div>
      )}
    </div>
  );
};
