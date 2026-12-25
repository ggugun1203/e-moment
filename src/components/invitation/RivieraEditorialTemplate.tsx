import React, { useEffect, useMemo, useState } from 'react';
import {
  Calendar,
  Check,
  Copy,
  ExternalLink,
  Instagram,
  MapPin,
  Pause,
  Play,
  Send,
  Volume2,
  X,
} from 'lucide-react';
import { InvitationDoc, TemplateConfig, WishDoc } from '../../types';
import { GENERATED_ASSETS } from '../../lib/assets';
import { SafeImage } from './TemplateOrnaments';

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
  bg: '#F5F2EC',
  paper: '#FCFBF8',
  ink: '#1D211F',
  muted: '#5F655E',
  cypress: '#2F4A3C',
  brass: '#9A783F',
  rule: '#D9D2C5',
};

function parseDateSafe(raw?: string): Date {
  if (!raw) return new Date(Date.now() + 30 * 86400000);
  const d = new Date(raw);
  return Number.isNaN(d.getTime()) ? new Date(Date.now() + 30 * 86400000) : d;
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

function formatIssueDate(raw?: string): string {
  const d = parseDateSafe(raw);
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
  venue: string;
  details: string;
}): string {
  const d = parseDateSafe(params.dateRaw);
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

// ==================== 1. SPLASH COVER: EDITORIAL BROADSHEET FRONT PAGE ====================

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

  const heroPhoto = c.coverPhoto || GENERATED_ASSETS.rivieraEditorialCover;
  const groomInitial = (c.groomName || 'R').trim().charAt(0).toUpperCase();
  const brideInitial = (c.brideName || 'S').trim().charAt(0).toUpperCase();

  return (
    <div
      className={`${
        isPreview ? 'min-h-[680px]' : 'min-h-[100dvh]'
      } w-full flex flex-col justify-between px-4 sm:px-6 py-5 transition-colors`}
      style={{ backgroundColor: bg, color: ink, fontFamily: bodyFont }}
    >
      {/* Masthead Top Strip */}
      <div className="max-w-lg w-full mx-auto">
        <div
          className="border-t border-b py-2 flex items-center justify-between text-[10px] tracking-[0.2em] uppercase tabular-nums"
          style={{ borderColor: rule, color: DEFAULT_PALETTE.muted }}
        >
          <span>Maison Riviera</span>
          <span>No. 01 · {formatIssueDate(c.ceremonyDate)}</span>
          {invitation.music?.enabled !== false ? (
            <button
              type="button"
              onClick={onToggleAudio}
              aria-label={audioPlaying ? 'Jeda musik' : 'Putar musik'}
              className="inline-flex items-center gap-1 font-medium"
              style={{ color: cypress }}
            >
              <Volume2 className="w-3.5 h-3.5" />
            </button>
          ) : (
            <span>Undangan</span>
          )}
        </div>
      </div>

      {/* Main Front-Page Broadsheet Composition */}
      <div
        className="max-w-lg w-full mx-auto my-4 border p-3.5 sm:p-5 flex-1 flex flex-col justify-between"
        style={{ backgroundColor: paper, borderColor: rule }}
      >
        <div className="text-center pt-1 pb-3">
          <p
            className="text-[10px] tracking-[0.26em] uppercase"
            style={{ color: brass }}
          >
            The Wedding Issue
          </p>
          <h1
            className="text-4xl sm:text-5xl font-medium mt-1.5 leading-[1.06] tracking-tight"
            style={{ fontFamily: displayFont, color: ink }}
          >
            {c.groomName} <span className="italic font-normal" style={{ color: brass }}>&amp;</span>{' '}
            {c.brideName}
          </h1>
        </div>

        {/* Print Plate Photograph with hairline border */}
        <div
          className="relative w-full aspect-[4/5] max-h-[380px] overflow-hidden border"
          style={{ borderColor: rule }}
        >
          <SafeImage
            src={heroPhoto}
            alt={`${c.groomName} & ${c.brideName}`}
            className="w-full h-full object-cover object-center transition-transform duration-1000 hover:scale-[1.03]"
          />
          <div
            aria-hidden="true"
            className="absolute inset-x-0 bottom-0 h-24 pointer-events-none"
            style={{
              background:
                'linear-gradient(180deg, rgba(20,24,22,0) 0%, rgba(20,24,22,0.58) 100%)',
            }}
          />
          <div className="absolute bottom-3 inset-x-3 flex items-end justify-between text-[#FAF8F4] text-[10px] tracking-[0.18em] uppercase">
            <span>{c.ceremonyVenue || 'Courtyard Ceremony'}</span>
            <span className="font-serif italic text-sm tracking-normal">
              {groomInitial} | {brideInitial}
            </span>
          </div>
        </div>

        {/* Printed Recipient Stationery Slip & Open CTA */}
        <div
          className="mt-4 pt-4 border-t text-center space-y-3"
          style={{ borderColor: rule }}
        >
          <div className="space-y-0.5">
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
          </div>

          <button
            type="button"
            onClick={onOpenInvitation}
            className="w-full py-3 px-5 text-xs font-semibold tracking-[0.18em] uppercase transition-colors cursor-pointer"
            style={{ backgroundColor: cypress, color: '#FAF8F4' }}
          >
            Buka Undangan
          </button>
        </div>
      </div>

      {/* Subtle Bottom Edition Colophon */}
      <p
        className="text-center text-[10px] tracking-[0.18em] uppercase"
        style={{ color: DEFAULT_PALETTE.muted }}
      >
        {formatLongDateId(c.ceremonyDate)}
      </p>
    </div>
  );
};

// ==================== 2. OPENED EXPERIENCE: MEDITERRANEAN EDITORIAL BROADSHEET ====================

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

  const heroPhoto = c.coverPhoto || GENERATED_ASSETS.rivieraEditorialCover;
  const venuePhoto = GENERATED_ASSETS.rivieraVenueSpread;
  const gallery =
    c.galleryPhotos && c.galleryPhotos.length > 0
      ? c.galleryPhotos
      : [
          GENERATED_ASSETS.rivieraVenueSpread,
          GENERATED_ASSETS.rivieraEditorialCover,
          GENERATED_ASSETS.weddingCoupleHero,
          GENERATED_ASSETS.weddingRingDetail,
        ];
  const stories = c.loveStory || [];
  const accounts = c.giftAccounts || [];

  const targetDate = useMemo(() => parseDateSafe(c.ceremonyDate), [c.ceremonyDate]);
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

  const [lightboxUrl, setLightboxUrl] = useState<string | null>(null);
  const [copiedId, setCopiedId] = useState<string | null>(null);

  // RSVP & Wish state
  const [rsvpName, setRsvpName] = useState(guestName || '');
  const [rsvpPhone, setRsvpPhone] = useState('');
  const [rsvpStatus, setRsvpStatus] = useState<'attending' | 'not_attending'>('attending');
  const [rsvpCount, setRsvpCount] = useState(1);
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
  const showSection = (id: string) =>
    enabledSections.size === 0 || enabledSections.has(id as never);

  const groomIg = parseInstagram(c.groomInstagram);
  const brideIg = parseInstagram(c.brideInstagram);
  const ceremonyDateLabel = formatLongDateId(c.ceremonyDate);
  const receptionDateLabel = formatLongDateId(c.receptionDate || c.ceremonyDate);

  const handleCopy = async (id: string, value: string) => {
    try {
      await navigator.clipboard.writeText(value);
      setCopiedId(id);
      window.setTimeout(() => setCopiedId(null), 2000);
    } catch {
      // Clipboard blocked in restricted sandbox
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
        session: 'Akad & Resepsi',
        message: rsvpMessage.trim(),
      });
      setRsvpSent(true);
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

  return (
    <div
      className="relative w-full min-h-full"
      style={{ backgroundColor: bg, color: ink, fontFamily: bodyFont }}
    >
      {/* Top Running Editorial Masthead */}
      <div
        className={`${isPreview ? 'sticky' : 'sticky'} top-0 z-20 px-4 sm:px-8 border-b`}
        style={{ backgroundColor: 'rgba(245, 242, 236, 0.94)', borderColor: rule }}
      >
        <div className="max-w-xl mx-auto h-11 flex items-center justify-between text-[10px] tracking-[0.22em] uppercase">
          <span className="font-semibold" style={{ color: ink }}>
            {c.groomName} &amp; {c.brideName}
          </span>
          <span className="hidden sm:inline tabular-nums" style={{ color: muted }}>
            Edisi {formatIssueDate(c.ceremonyDate)}
          </span>
          {invitation.music?.enabled !== false ? (
            <button
              type="button"
              onClick={onToggleAudio}
              className="inline-flex items-center gap-1.5 font-medium"
              style={{ color: cypress }}
            >
              {audioPlaying ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
              <span>{audioPlaying ? 'Jeda' : 'Musik'}</span>
            </button>
          ) : (
            <span style={{ color: muted }}>Undangan</span>
          )}
        </div>
      </div>

      <article className="max-w-xl mx-auto px-4 sm:px-8 pt-8 pb-28 space-y-12">
        {/* 01. HERO FRONTISPIECE */}
        <header id="riv-hero" className="space-y-6">
          <div className="text-center space-y-2">
            <p className="text-[10px] tracking-[0.28em] uppercase" style={{ color: brass }}>
              Undangan Pernikahan Resmi
            </p>
            <h1
              className="text-5xl sm:text-6xl font-medium leading-[1.02] tracking-tight"
              style={{ fontFamily: displayFont, color: ink }}
            >
              {c.groomName} <span className="italic font-normal" style={{ color: brass }}>&amp;</span>{' '}
              {c.brideName}
            </h1>
            <p className="text-xs tracking-[0.06em]" style={{ color: muted }}>
              {ceremonyDateLabel} · {c.ceremonyVenue}
            </p>
          </div>

          <figure
            className="border p-2.5 sm:p-3"
            style={{ backgroundColor: paper, borderColor: rule }}
          >
            <div className="aspect-[4/5] w-full overflow-hidden">
              <SafeImage
                src={heroPhoto}
                alt={`${c.groomName} & ${c.brideName}`}
                className="w-full h-full object-cover object-center"
              />
            </div>
            <figcaption
              className="pt-2.5 flex items-center justify-between text-[10px] tracking-[0.16em] uppercase"
              style={{ color: muted }}
            >
              <span>Plate I · The Couple</span>
              <span className="tabular-nums">{formatIssueDate(c.ceremonyDate)}</span>
            </figcaption>
          </figure>

          {/* Horizontal Rule-Divided Live Countdown Strip */}
          <div
            className="grid grid-cols-4 border-t border-b py-4 text-center divide-x"
            style={{ borderColor: rule }}
          >
            {[
              { label: 'Hari', value: countdown.days },
              { label: 'Jam', value: countdown.hours },
              { label: 'Menit', value: countdown.mins },
              { label: 'Detik', value: countdown.secs },
            ].map((item) => (
              <div key={item.label} style={{ borderColor: rule }}>
                <p
                  className="text-2xl sm:text-3xl font-medium tabular-nums"
                  style={{ fontFamily: displayFont, color: cypress }}
                >
                  {String(item.value).padStart(2, '0')}
                </p>
                <p
                  className="text-[10px] tracking-[0.2em] uppercase mt-0.5"
                  style={{ color: muted }}
                >
                  {item.label}
                </p>
              </div>
            ))}
          </div>
        </header>

        {/* 02. EDITORIAL PULL-QUOTE */}
        {showSection('quote') && (
          <section className="py-6 border-b" style={{ borderColor: rule }}>
            <div className="grid grid-cols-1 sm:grid-cols-12 gap-4 items-start">
              <div className="sm:col-span-3">
                <p
                  className="text-[10px] tracking-[0.22em] uppercase"
                  style={{ color: brass }}
                >
                  Prolog
                </p>
                <p
                  className="text-5xl leading-none font-serif mt-1"
                  style={{ fontFamily: displayFont, color: rule }}
                  aria-hidden="true"
                >
                  “
                </p>
              </div>
              <div className="sm:col-span-9 space-y-3">
                <blockquote
                  className="text-xl sm:text-2xl italic leading-relaxed"
                  style={{ fontFamily: displayFont, color: ink }}
                >
                  {c.openingQuote}
                </blockquote>
                <p
                  className="text-[11px] font-medium tracking-[0.12em] uppercase"
                  style={{ color: muted }}
                >
                  — {c.openingQuoteSource}
                </p>
              </div>
            </div>
          </section>
        )}

        {/* 03. COUPLE MONOGRAPH — STAGGERED 2-COLUMN SPREADS */}
        {showSection('couple') && (
          <section id="riv-couple" className="space-y-8">
            <div className="flex items-baseline justify-between border-b pb-3" style={{ borderColor: rule }}>
              <div>
                <p className="text-[10px] tracking-[0.24em] uppercase" style={{ color: brass }}>
                  01 · Profil Mempelai
                </p>
                <h2
                  className="text-3xl font-medium mt-0.5"
                  style={{ fontFamily: displayFont, color: ink }}
                >
                  Dua Sosok, Satu Kisah
                </h2>
              </div>
            </div>

            {/* Groom: Photo Left, Text Right */}
            <div className="grid grid-cols-1 sm:grid-cols-12 gap-5 items-center">
              <div
                className="sm:col-span-5 border p-2"
                style={{ backgroundColor: paper, borderColor: rule }}
              >
                <div className="aspect-[3/4] overflow-hidden">
                  <SafeImage
                    src={c.groomPhoto || GENERATED_ASSETS.avatarGroom}
                    alt={c.groomFullName || c.groomName}
                    className="w-full h-full object-cover object-top"
                  />
                </div>
              </div>
              <div className="sm:col-span-7 space-y-2">
                <p className="text-[10px] tracking-[0.22em] uppercase" style={{ color: brass }}>
                  Mempelai Pria
                </p>
                <h3
                  className="text-3xl font-medium leading-tight"
                  style={{ fontFamily: displayFont, color: ink }}
                >
                  {c.groomFullName || c.groomName}
                </h3>
                {(c.groomFather || c.groomMother) && (
                  <p className="text-xs leading-relaxed" style={{ color: muted }}>
                    Putra dari Bapak {c.groomFather} &amp; Ibu {c.groomMother}
                  </p>
                )}
                {c.groomBio && (
                  <p className="text-xs leading-relaxed pt-1" style={{ color: ink }}>
                    {c.groomBio}
                  </p>
                )}
                {groomIg && (
                  <a
                    href={groomIg.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 text-xs pt-1 hover:underline"
                    style={{ color: cypress }}
                  >
                    <Instagram className="w-3.5 h-3.5" />
                    <span>{groomIg.handle}</span>
                  </a>
                )}
              </div>
            </div>

            <div className="border-t" style={{ borderColor: rule }} />

            {/* Bride: Text Left, Photo Right (Staggered Symmetry) */}
            <div className="grid grid-cols-1 sm:grid-cols-12 gap-5 items-center">
              <div className="sm:col-span-7 space-y-2 sm:text-right order-2 sm:order-1">
                <p className="text-[10px] tracking-[0.22em] uppercase" style={{ color: brass }}>
                  Mempelai Wanita
                </p>
                <h3
                  className="text-3xl font-medium leading-tight"
                  style={{ fontFamily: displayFont, color: ink }}
                >
                  {c.brideFullName || c.brideName}
                </h3>
                {(c.brideFather || c.brideMother) && (
                  <p className="text-xs leading-relaxed" style={{ color: muted }}>
                    Putri dari Bapak {c.brideFather} &amp; Ibu {c.brideMother}
                  </p>
                )}
                {c.brideBio && (
                  <p className="text-xs leading-relaxed pt-1" style={{ color: ink }}>
                    {c.brideBio}
                  </p>
                )}
                {brideIg && (
                  <a
                    href={brideIg.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 text-xs pt-1 hover:underline sm:ml-auto"
                    style={{ color: cypress }}
                  >
                    <Instagram className="w-3.5 h-3.5" />
                    <span>{brideIg.handle}</span>
                  </a>
                )}
              </div>
              <div
                className="sm:col-span-5 border p-2 order-1 sm:order-2"
                style={{ backgroundColor: paper, borderColor: rule }}
              >
                <div className="aspect-[3/4] overflow-hidden">
                  <SafeImage
                    src={c.bridePhoto || GENERATED_ASSETS.avatarBride}
                    alt={c.brideFullName || c.brideName}
                    className="w-full h-full object-cover object-top"
                  />
                </div>
              </div>
            </div>
          </section>
        )}

        {/* 04. VENUE PANORAMA & EDITORIAL AGENDA LEDGER */}
        {showSection('event') && (
          <section id="riv-event" className="space-y-6">
            <div className="flex items-baseline justify-between border-b pb-3" style={{ borderColor: rule }}>
              <div>
                <p className="text-[10px] tracking-[0.24em] uppercase" style={{ color: brass }}>
                  02 · Agenda Acara
                </p>
                <h2
                  className="text-3xl font-medium mt-0.5"
                  style={{ fontFamily: displayFont, color: ink }}
                >
                  Jadwal &amp; Lokasi
                </h2>
              </div>
            </div>

            <figure
              className="border p-2"
              style={{ backgroundColor: paper, borderColor: rule }}
            >
              <div className="aspect-[16/9] overflow-hidden">
                <SafeImage
                  src={venuePhoto}
                  alt={c.ceremonyVenue || 'Venue Pernikahan'}
                  className="w-full h-full object-cover"
                />
              </div>
              <figcaption
                className="pt-2 flex items-center justify-between text-[10px] tracking-[0.16em] uppercase"
                style={{ color: muted }}
              >
                <span>Plate II · The Venue</span>
                <span>{c.ceremonyVenue}</span>
              </figcaption>
            </figure>

            {/* Printed Ledger Rows */}
            <div
              className="border divide-y"
              style={{ backgroundColor: paper, borderColor: rule }}
            >
              {[
                {
                  index: 'I',
                  title: c.ceremonyTitle || 'Akad Nikah',
                  date: ceremonyDateLabel,
                  time: c.ceremonyTime,
                  venue: c.ceremonyVenue,
                  address: c.ceremonyAddress,
                },
                {
                  index: 'II',
                  title: c.receptionTitle || 'Resepsi Pernikahan',
                  date: receptionDateLabel,
                  time: c.receptionTime,
                  venue: c.receptionVenue || c.ceremonyVenue,
                  address: c.receptionAddress || c.ceremonyAddress,
                },
              ].map((evt) => (
                <div
                  key={evt.index}
                  className="p-5 sm:p-6 grid grid-cols-1 sm:grid-cols-12 gap-4"
                  style={{ borderColor: rule }}
                >
                  <div className="sm:col-span-4 space-y-1">
                    <p
                      className="text-[10px] tracking-[0.22em] uppercase"
                      style={{ color: brass }}
                    >
                      Sesi {evt.index}
                    </p>
                    <p
                      className="text-xl font-medium tabular-nums"
                      style={{ fontFamily: displayFont, color: cypress }}
                    >
                      {evt.time}
                    </p>
                    <p className="text-[11px]" style={{ color: muted }}>
                      {evt.date}
                    </p>
                  </div>
                  <div className="sm:col-span-8 space-y-2">
                    <h3
                      className="text-2xl font-medium"
                      style={{ fontFamily: displayFont, color: ink }}
                    >
                      {evt.title}
                    </h3>
                    <p className="text-xs leading-relaxed" style={{ color: ink }}>
                      <strong>{evt.venue}</strong>
                      {evt.address ? ` — ${evt.address}` : ''}
                    </p>
                    <div className="flex flex-wrap items-center gap-4 pt-1 text-[11px] font-medium">
                      {c.mapsUrl && (
                        <a
                          href={c.mapsUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1 border-b pb-0.5 hover:opacity-75"
                          style={{ color: cypress, borderColor: cypress }}
                        >
                          <MapPin className="w-3.5 h-3.5" />
                          <span>Petunjuk Arah</span>
                          <ExternalLink className="w-3 h-3" />
                        </a>
                      )}
                      <a
                        href={buildGoogleCalendarUrl({
                          title: `${evt.title} — ${c.groomName} & ${c.brideName}`,
                          dateRaw: c.ceremonyDate,
                          venue: `${evt.venue}, ${evt.address}`,
                          details: `Undangan Pernikahan ${c.groomName} & ${c.brideName}`,
                        })}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 border-b pb-0.5 hover:opacity-75"
                        style={{ color: brass, borderColor: brass }}
                      >
                        <Calendar className="w-3.5 h-3.5" />
                        <span>Simpan Kalender</span>
                      </a>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </section>
        )}

        {/* 05. LOVE STORY — MONOGRAPH CHAPTER INDEX */}
        {showSection('love_story') && stories.length > 0 && (
          <section id="riv-story" className="space-y-6">
            <div className="flex items-baseline justify-between border-b pb-3" style={{ borderColor: rule }}>
              <div>
                <p className="text-[10px] tracking-[0.24em] uppercase" style={{ color: brass }}>
                  03 · Kronologi
                </p>
                <h2
                  className="text-3xl font-medium mt-0.5"
                  style={{ fontFamily: displayFont, color: ink }}
                >
                  Jejak Perjalanan Kami
                </h2>
              </div>
            </div>

            <div className="divide-y border-b" style={{ borderColor: rule }}>
              {stories.map((item, idx) => (
                <div
                  key={item.id || idx}
                  className="py-5 grid grid-cols-12 gap-4 items-start"
                  style={{ borderColor: rule }}
                >
                  <div className="col-span-3 sm:col-span-2">
                    <p
                      className="text-2xl font-medium tabular-nums"
                      style={{ fontFamily: displayFont, color: brass }}
                    >
                      {String(idx + 1).padStart(2, '0')}
                    </p>
                    <p className="text-[10px] tracking-wider tabular-nums" style={{ color: muted }}>
                      {item.year}
                    </p>
                  </div>
                  <div className="col-span-9 sm:col-span-10 space-y-1">
                    <h3
                      className="text-xl font-medium"
                      style={{ fontFamily: displayFont, color: ink }}
                    >
                      {item.title}
                    </h3>
                    <p className="text-xs leading-relaxed" style={{ color: muted }}>
                      {item.description}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          </section>
        )}

        {/* 06. GALLERY — CURATED CONTACT SHEET */}
        {showSection('gallery') && (
          <section id="riv-gallery" className="space-y-6">
            <div className="flex items-baseline justify-between border-b pb-3" style={{ borderColor: rule }}>
              <div>
                <p className="text-[10px] tracking-[0.24em] uppercase" style={{ color: brass }}>
                  04 · Arsip Visual
                </p>
                <h2
                  className="text-3xl font-medium mt-0.5"
                  style={{ fontFamily: displayFont, color: ink }}
                >
                  Galeri Momen
                </h2>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3 sm:gap-4">
              {gallery.map((photo, idx) => (
                <button
                  key={`${photo}-${idx}`}
                  type="button"
                  onClick={() => setLightboxUrl(photo)}
                  className={`group text-left border p-2 transition-colors ${
                    idx === 0 ? 'col-span-2' : ''
                  }`}
                  style={{ backgroundColor: paper, borderColor: rule }}
                >
                  <div
                    className={`w-full overflow-hidden ${
                      idx === 0 ? 'aspect-[16/10]' : 'aspect-[4/5]'
                    }`}
                  >
                    <SafeImage
                      src={photo}
                      alt={`Arsip foto ${idx + 1}`}
                      className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-[1.03]"
                    />
                  </div>
                  <p
                    className="pt-1.5 text-[10px] tracking-[0.16em] uppercase tabular-nums"
                    style={{ color: muted }}
                  >
                    Fig. {String(idx + 1).padStart(2, '0')}
                  </p>
                </button>
              ))}
            </div>
          </section>
        )}

        {/* 07. DIGITAL GIFT — PERFORATED STATIONERY VOUCHERS */}
        {showSection('gift') && accounts.length > 0 && (
          <section id="riv-gift" className="space-y-6">
            <div className="flex items-baseline justify-between border-b pb-3" style={{ borderColor: rule }}>
              <div>
                <p className="text-[10px] tracking-[0.24em] uppercase" style={{ color: brass }}>
                  05 · Tanda Kasih
                </p>
                <h2
                  className="text-3xl font-medium mt-0.5"
                  style={{ fontFamily: displayFont, color: ink }}
                >
                  Amplop Digital
                </h2>
              </div>
            </div>

            <p className="text-xs leading-relaxed" style={{ color: muted }}>
              {c.giftNote ||
                'Kehadiran dan doa restu Anda adalah hadiah terindah bagi kami. Namun apabila bermaksud memberikan tanda kasih, dapat disalurkan melalui rekening berikut.'}
            </p>

            <div className="space-y-3">
              {accounts.map((acc) => {
                const isCopied = copiedId === acc.id;
                return (
                  <div
                    key={acc.id}
                    className="border border-dashed p-5 flex flex-wrap items-center justify-between gap-4"
                    style={{ backgroundColor: paper, borderColor: brass }}
                  >
                    <div>
                      <p
                        className="text-[10px] tracking-[0.22em] uppercase"
                        style={{ color: brass }}
                      >
                        {acc.bankName}
                      </p>
                      <p
                        className="text-xl font-mono font-semibold tabular-nums mt-0.5"
                        style={{ color: ink }}
                      >
                        {acc.accountNumber}
                      </p>
                      <p className="text-xs mt-0.5" style={{ color: muted }}>
                        a.n. {acc.accountHolder}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => handleCopy(acc.id, acc.accountNumber)}
                      className="px-4 py-2 text-[11px] font-semibold tracking-[0.14em] uppercase inline-flex items-center gap-1.5 border transition-colors"
                      style={{
                        borderColor: isCopied ? cypress : rule,
                        backgroundColor: isCopied ? cypress : 'transparent',
                        color: isCopied ? '#FAF8F4' : cypress,
                      }}
                    >
                      {isCopied ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                      <span>{isCopied ? 'Tersalin' : 'Salin'}</span>
                    </button>
                  </div>
                );
              })}
            </div>
          </section>
        )}

        {/* 08. RSVP POSTCARD & GUESTBOOK */}
        {(showSection('rsvp') || showSection('wishes')) && (
          <section id="riv-rsvp" className="space-y-8">
            <div className="flex items-baseline justify-between border-b pb-3" style={{ borderColor: rule }}>
              <div>
                <p className="text-[10px] tracking-[0.24em] uppercase" style={{ color: brass }}>
                  06 · Balas Undangan
                </p>
                <h2
                  className="text-3xl font-medium mt-0.5"
                  style={{ fontFamily: displayFont, color: ink }}
                >
                  RSVP &amp; Doa Restu
                </h2>
              </div>
            </div>

            {showSection('rsvp') && (
              <form
                onSubmit={handleRsvp}
                className="border p-5 sm:p-7 space-y-5 text-xs"
                style={{ backgroundColor: paper, borderColor: rule }}
              >
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
                  <div>
                    <label
                      className="block text-[10px] tracking-[0.18em] uppercase mb-1"
                      style={{ color: muted }}
                    >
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
                    <label
                      className="block text-[10px] tracking-[0.18em] uppercase mb-1"
                      style={{ color: muted }}
                    >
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

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
                  <div>
                    <label
                      className="block text-[10px] tracking-[0.18em] uppercase mb-1"
                      style={{ color: muted }}
                    >
                      Konfirmasi Kehadiran
                    </label>
                    <select
                      value={rsvpStatus}
                      onChange={(e) =>
                        setRsvpStatus(e.target.value as 'attending' | 'not_attending')
                      }
                      className="w-full py-2 bg-transparent border-b outline-none"
                      style={{ borderColor: rule, color: ink }}
                    >
                      <option value="attending">Insha Allah Hadir</option>
                      <option value="not_attending">Berhalangan Hadir</option>
                    </select>
                  </div>
                  {rsvpStatus === 'attending' && (
                    <div>
                      <label
                        className="block text-[10px] tracking-[0.18em] uppercase mb-1"
                        style={{ color: muted }}
                      >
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

                <div>
                  <label
                    className="block text-[10px] tracking-[0.18em] uppercase mb-1"
                    style={{ color: muted }}
                  >
                    Catatan
                  </label>
                  <textarea
                    rows={2}
                    value={rsvpMessage}
                    onChange={(e) => setRsvpMessage(e.target.value)}
                    placeholder="Pesan singkat untuk mempelai (opsional)"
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
                  className="w-full py-3 text-xs font-semibold tracking-[0.18em] uppercase inline-flex items-center justify-center gap-2 disabled:opacity-60"
                  style={{ backgroundColor: cypress, color: '#FAF8F4' }}
                >
                  <Send className="w-3.5 h-3.5" />
                  <span>{rsvpBusy ? 'Mengirim…' : 'Kirim Konfirmasi'}</span>
                </button>
              </form>
            )}

            {showSection('wishes') && (
              <div className="space-y-5">
                <form onSubmit={handleWish} className="space-y-4 text-xs">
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
                      placeholder="Kerabat / Sahabat"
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
                    className="px-5 py-2.5 border text-[11px] font-semibold tracking-[0.16em] uppercase disabled:opacity-50"
                    style={{ borderColor: cypress, color: cypress }}
                  >
                    {wishSent ? 'Ucapan Terkirim' : 'Kirim Doa Restu'}
                  </button>
                </form>

                <div className="divide-y border-t border-b" style={{ borderColor: rule }}>
                  {wishes.length === 0 ? (
                    <p className="py-5 text-xs text-center" style={{ color: muted }}>
                      Jadilah yang pertama menuliskan doa restu.
                    </p>
                  ) : (
                    wishes.map((w) => (
                      <div key={w.id} className="py-4 space-y-1">
                        <div className="flex items-baseline justify-between gap-2">
                          <span
                            className="text-base font-medium"
                            style={{ fontFamily: displayFont, color: ink }}
                          >
                            {w.authorName}
                          </span>
                          <span
                            className="text-[10px] tracking-[0.16em] uppercase"
                            style={{ color: brass }}
                          >
                            {w.relation || 'Tamu'}
                          </span>
                        </div>
                        <p className="text-xs leading-relaxed" style={{ color: muted }}>
                          {w.message}
                        </p>
                      </div>
                    ))
                  )}
                </div>
              </div>
            )}
          </section>
        )}

        {/* 09. CLOSING COLOPHON */}
        <footer className="pt-8 border-t text-center space-y-3" style={{ borderColor: rule }}>
          <p className="text-xs leading-relaxed max-w-md mx-auto" style={{ color: muted }}>
            {c.closingMessage ||
              'Merupakan suatu kehormatan dan kebahagiaan bagi kami apabila Bapak/Ibu/Saudara/i berkenan hadir dan memberikan doa restu.'}
          </p>
          <p
            className="text-3xl sm:text-4xl font-medium"
            style={{ fontFamily: displayFont, color: ink }}
          >
            {c.groomName} <span className="italic" style={{ color: brass }}>&amp;</span>{' '}
            {c.brideName}
          </p>
          <p
            className="text-[10px] tracking-[0.24em] uppercase pt-2"
            style={{ color: muted }}
          >
            Maison Riviera Edition · {formatIssueDate(c.ceremonyDate)}
          </p>
        </footer>
      </article>

      {/* Quiet Editorial Bottom Navigation Bar */}
      <nav
        aria-label="Navigasi undangan"
        className={`${isPreview ? 'sticky' : 'fixed'} bottom-0 inset-x-0 z-20 border-t`}
        style={{ backgroundColor: 'rgba(252, 251, 248, 0.96)', borderColor: rule }}
      >
        <div className="max-w-xl mx-auto px-4 h-12 flex items-center justify-between text-[10px] tracking-[0.16em] uppercase">
          {[
            { id: 'riv-hero', label: 'Sampul' },
            { id: 'riv-couple', label: 'Mempelai' },
            { id: 'riv-event', label: 'Agenda' },
            { id: 'riv-gallery', label: 'Galeri' },
            { id: 'riv-rsvp', label: 'RSVP' },
          ].map((nav) => (
            <button
              key={nav.id}
              type="button"
              onClick={() => scrollToId(nav.id)}
              className="font-medium hover:opacity-70 whitespace-nowrap"
              style={{ color: ink }}
            >
              {nav.label}
            </button>
          ))}
        </div>
      </nav>

      {/* Lightbox */}
      {lightboxUrl && (
        <div
          className="fixed inset-0 z-50 bg-[#141715]/92 flex items-center justify-center p-4"
          onClick={() => setLightboxUrl(null)}
        >
          <button
            type="button"
            onClick={() => setLightboxUrl(null)}
            className="absolute top-4 right-4 p-2 text-white/90 hover:text-white"
            aria-label="Tutup foto"
          >
            <X className="w-6 h-6" />
          </button>
          <img
            src={lightboxUrl}
            alt="Pratinjau galeri"
            referrerPolicy="no-referrer"
            className="max-h-[88vh] max-w-[92vw] object-contain"
          />
        </div>
      )}
    </div>
  );
};
