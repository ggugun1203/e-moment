import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Box,
  Calendar,
  Check,
  ChevronDown,
  ChevronUp,
  Clock,
  Copy,
  ExternalLink,
  Eye,
  Gift,
  Heart,
  Image as ImageIcon,
  MapPin,
  MessageCircle,
  Pause,
  Play,
  Send,
  Volume2,
  X,
} from 'lucide-react';
import { InvitationDoc, TemplateConfig, WishDoc } from '../../types';
import { GENERATED_ASSETS } from '../../lib/assets';
import { AURELIA_ATMOSPHERES, AureliaAtmosphereId } from '../../lib/aurelia3dTextures';
import { Aurelia3DScene } from './Aurelia3DScene';
import { SafeImage } from './TemplateOrnaments';

export interface Spatial3DPavilionProps {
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

function parseDateSafe(raw?: string): Date {
  if (!raw) return new Date(Date.now() + 30 * 86400000);
  const d = new Date(raw);
  return Number.isNaN(d.getTime()) ? new Date(Date.now() + 30 * 86400000) : d;
}

export const Spatial3DPavilionExperience: React.FC<Spatial3DPavilionProps> = ({
  invitation,
  template,
  guestName,
  mode = 'public',
  wishes,
  isOpened,
  onOpenInvitation,
  audioPlaying,
  onToggleAudio,
  onSubmitRsvp,
  onSubmitWish,
}) => {
  const c = invitation.content;
  const isPreview = mode === 'preview';
  const displayFont =
    invitation.styleOverrides?.displayFont ||
    template.typography.displayFont ||
    '"Cinzel", "Cormorant Garamond", Georgia, serif';
  const bodyFont =
    invitation.styleOverrides?.bodyFont ||
    template.typography.bodyFont ||
    '"Plus Jakarta Sans", sans-serif';

  const [atmosphere, setAtmosphere] = useState<AureliaAtmosphereId>('obsidian');
  const [scenePhase, setScenePhase] = useState<'envelope' | 'opening' | 'pavilion'>(() =>
    isOpened ? 'pavilion' : 'envelope'
  );
  const [exploreMode, setExploreMode] = useState(false);
  const [dockExpanded, setDockExpanded] = useState(true);
  const [scrollProgress, setScrollProgress] = useState(0);
  const [lightboxUrl, setLightboxUrl] = useState<string | null>(null);
  const [copiedKey, setCopiedKey] = useState<string | null>(null);

  // Countdown tick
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

  // RSVP & Wish form state
  const [rsvpName, setRsvpName] = useState(guestName || '');
  const [rsvpPhone, setRsvpPhone] = useState('');
  const [rsvpStatus, setRsvpStatus] = useState<'attending' | 'not_attending'>('attending');
  const [rsvpCount, setRsvpCount] = useState(1);
  const [rsvpMessage, setRsvpMessage] = useState('');
  const [rsvpSubmitting, setRsvpSubmitting] = useState(false);
  const [rsvpDone, setRsvpDone] = useState(false);
  const [rsvpError, setRsvpError] = useState<string | null>(null);

  const [wishName, setWishName] = useState(guestName || '');
  const [wishRelation, setWishRelation] = useState('');
  const [wishText, setWishText] = useState('');
  const [wishSubmitting, setWishSubmitting] = useState(false);
  const [wishDone, setWishDone] = useState(false);

  const scrollContainerRef = useRef<HTMLDivElement | null>(null);
  const openTimerRef = useRef<number | null>(null);

  // Sync external startOpened prop changes (e.g., promo video studio or live editor)
  useEffect(() => {
    if (isOpened && scenePhase === 'envelope') {
      setScenePhase('pavilion');
    } else if (!isOpened && scenePhase === 'pavilion') {
      setScenePhase('envelope');
      setExploreMode(false);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isOpened]);

  useEffect(() => {
    return () => {
      if (openTimerRef.current !== null) window.clearTimeout(openTimerRef.current);
    };
  }, []);

  // Keyboard 'H' shortcut to toggle bottom dock (Cinema/Zen Mode)
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (
        e.key.toLowerCase() === 'h' &&
        !(e.target instanceof HTMLInputElement) &&
        !(e.target instanceof HTMLTextAreaElement)
      ) {
        setDockExpanded((prev) => !prev);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  const handleOpen3DEnvelope = () => {
    if (scenePhase !== 'envelope') return;
    setScenePhase('opening');
    openTimerRef.current = window.setTimeout(() => {
      setScenePhase('pavilion');
      onOpenInvitation();
    }, 1350);
  };

  const handleScroll = (e: React.UIEvent<HTMLDivElement>) => {
    const el = e.currentTarget;
    const max = Math.max(1, el.scrollHeight - el.clientHeight);
    setScrollProgress(Math.min(1, Math.max(0, el.scrollTop / max)));
  };

  const jumpToSection = (id: string) => {
    setExploreMode(false);
    window.setTimeout(() => {
      const target = document.getElementById(id);
      if (target) {
        target.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }
    }, 60);
  };

  const handleCopy = async (key: string, value: string) => {
    try {
      await navigator.clipboard.writeText(value);
      setCopiedKey(key);
      window.setTimeout(() => setCopiedKey(null), 2000);
    } catch {
      // Clipboard blocked in restricted sandbox
    }
  };

  const handleSubmitRsvpForm = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!rsvpName.trim()) {
      setRsvpError('Mohon isi nama lengkap Anda.');
      return;
    }
    setRsvpError(null);
    setRsvpSubmitting(true);
    try {
      await onSubmitRsvp?.({
        guestName: rsvpName.trim(),
        phone: rsvpPhone.trim(),
        status: rsvpStatus,
        attendeesCount: rsvpStatus === 'attending' ? Math.max(1, rsvpCount) : 0,
        session: 'Akad & Resepsi',
        message: rsvpMessage.trim(),
      });
      setRsvpDone(true);
    } catch {
      setRsvpError('Gagal mengirim konfirmasi. Silakan coba lagi.');
    } finally {
      setRsvpSubmitting(false);
    }
  };

  const handleSubmitWishForm = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!wishName.trim() || !wishText.trim()) return;
    setWishSubmitting(true);
    try {
      await onSubmitWish?.({
        authorName: wishName.trim(),
        relation: wishRelation.trim() || 'Tamu Undangan',
        message: wishText.trim(),
        attendanceBadge: rsvpStatus,
      });
      setWishText('');
      setWishDone(true);
      window.setTimeout(() => setWishDone(false), 3000);
    } finally {
      setWishSubmitting(false);
    }
  };

  const pal = AURELIA_ATMOSPHERES[atmosphere];
  const dateLabel = formatLongDateId(c.ceremonyDate);
  const receptionDateLabel = formatLongDateId(c.receptionDate || c.ceremonyDate);
  const gallery =
    c.galleryPhotos && c.galleryPhotos.length > 0
      ? c.galleryPhotos
      : [
          GENERATED_ASSETS.aurelia3dPavilionCover,
          GENERATED_ASSETS.weddingCoupleHero,
          GENERATED_ASSETS.weddingCeremonyVenue,
          GENERATED_ASSETS.weddingRingDetail,
        ];
  const banks = c.giftAccounts || [];
  const stories = c.loveStory || [];
  const enabledSections = new Set(
    (invitation.sections || []).filter((s) => s.enabled).map((s) => s.id)
  );
  const showSection = (type: string) =>
    enabledSections.size === 0 || enabledSections.has(type as never);

  const rootPosClass = isPreview ? 'relative w-full h-full min-h-[680px]' : 'relative w-full min-h-[100dvh]';
  const stagePosClass = isPreview ? 'absolute inset-0 z-0' : 'fixed inset-0 z-0';
  const dockPosClass = isPreview ? 'absolute' : 'fixed';

  return (
    <div
      className={`${rootPosClass} overflow-x-hidden transition-colors duration-300`}
      style={{
        backgroundColor: pal.bgHex,
        color: pal.uiText,
        fontFamily: bodyFont,
      }}
    >
      {/* Persistent Real-Time Three.js WebGL 3D Stage (Zero backdrop-blur overlays on top!) */}
      <div className={stagePosClass}>
        <Aurelia3DScene
          phase={scenePhase}
          atmosphere={atmosphere}
          scrollProgress={scrollProgress}
          exploreMode={exploreMode}
          groomName={c.groomName || 'Rizky'}
          brideName={c.brideName || 'Sinta'}
          dateLabel={dateLabel}
          venueLabel={c.ceremonyVenue || 'Royal Glass Pavilion'}
          fallbackImage={GENERATED_ASSETS.aurelia3dPavilionCover}
        />
      </div>

      {/* Subtle top-edge ambient vignette for legibility without covering center 3D model */}
      <div
        aria-hidden="true"
        className={`${stagePosClass} pointer-events-none`}
        style={{
          background: pal.isDark
            ? 'linear-gradient(180deg, rgba(12,10,8,0.52) 0%, rgba(12,10,8,0) 26%, rgba(12,10,8,0) 68%, rgba(12,10,8,0.68) 100%)'
            : 'linear-gradient(180deg, rgba(238,231,219,0.55) 0%, rgba(238,231,219,0) 25%, rgba(238,231,219,0) 68%, rgba(238,231,219,0.68) 100%)',
        }}
      />

      {/* ==================== SPLASH: 3D WAX-SEAL ENVELOPE ==================== */}
      {scenePhase !== 'pavilion' && (
        <div
          className={`${
            isPreview ? 'absolute inset-0' : 'fixed inset-0'
          } z-20 flex flex-col justify-between pointer-events-none p-5 sm:p-8`}
        >
          {/* Minimal Top Title Spec (Unboxed editorial typography) */}
          <div className="flex flex-col items-center text-center pt-6 sm:pt-4">
            <p
              className="text-[11px] font-medium tracking-[0.26em] uppercase"
              style={{ color: pal.uiAccent }}
            >
              Aurelia 3D · Undangan Pernikahan
            </p>
            <p className="text-[11px] mt-1" style={{ color: pal.uiMuted }}>
              Sentuh &amp; geser untuk memutar amplop 360°
            </p>
          </div>

          {/* Bottom Centered Envelope Action Dock (No backdrop-blur over WebGL) */}
          <div className="flex flex-col items-center gap-3 pb-2 pointer-events-auto">
            <div
              className="w-full max-w-md rounded-2xl border px-6 py-5 text-center shadow-2xl transition-opacity duration-500"
              style={{
                backgroundColor: pal.uiSurfaceStrong,
                borderColor: pal.uiBorder,
                opacity: scenePhase === 'opening' ? 0.35 : 1,
              }}
            >
              <p className="text-[11px] tracking-[0.18em] uppercase" style={{ color: pal.uiMuted }}>
                Kepada Yth. {guestName || 'Keluarga & Sahabat'}
              </p>
              <h1
                className="text-3xl sm:text-4xl font-semibold mt-1.5 leading-tight"
                style={{ fontFamily: displayFont, color: pal.uiText }}
              >
                {c.groomName || 'Rizky'} <span style={{ color: pal.uiAccent }}>&amp;</span>{' '}
                {c.brideName || 'Sinta'}
              </h1>
              <p className="text-xs mt-1.5" style={{ color: pal.uiMuted }}>
                {dateLabel} · {c.ceremonyVenue || 'Royal Glass Pavilion'}
              </p>

              <div className="mt-4 flex flex-wrap items-center justify-center gap-2">
                <button
                  type="button"
                  onClick={handleOpen3DEnvelope}
                  disabled={scenePhase === 'opening'}
                  className="px-6 py-2.5 rounded-xl text-xs font-semibold tracking-wide inline-flex items-center gap-2 transition-transform active:scale-95 disabled:opacity-70"
                  style={{
                    backgroundColor: pal.uiAccent,
                    color: pal.isDark ? '#181411' : '#FFFFFF',
                  }}
                >
                  <Box className="w-4 h-4" />
                  <span>{scenePhase === 'opening' ? 'Membuka Undangan 3D…' : 'Buka Undangan 3D'}</span>
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ==================== OPENED: SCROLLING CHAPTERS OVER 3D PAVILION ==================== */}
      {scenePhase === 'pavilion' && (
        <>
          {/* Main Scroll Container over live 3D scene */}
          <div
            ref={scrollContainerRef}
            onScroll={handleScroll}
            className={`${
              isPreview ? 'absolute inset-0' : 'relative z-10 min-h-[100dvh]'
            } overflow-y-auto overflow-x-hidden transition-opacity duration-500 ${
              exploreMode ? 'opacity-0 pointer-events-none' : 'opacity-100'
            }`}
            style={{ zIndex: 10 }}
          >
            {/* Opening Spacer so guests admire the floating 3D rings & pavilion right away */}
            <section
              id="sec-3d-hero"
              className="flex flex-col justify-between items-center px-5 pt-16 pb-28 text-center"
              style={{ minHeight: isPreview ? 520 : '92dvh' }}
            >
              <div className="max-w-lg mx-auto">
                <p
                  className="text-[11px] font-medium tracking-[0.28em] uppercase"
                  style={{ color: pal.uiAccent }}
                >
                  The Wedding Of
                </p>
                <h1
                  className="text-4xl sm:text-6xl font-semibold mt-2 leading-tight tracking-tight"
                  style={{ fontFamily: displayFont, color: pal.uiText }}
                >
                  {c.groomName} <span style={{ color: pal.uiAccent }}>&amp;</span> {c.brideName}
                </h1>
                <p className="text-xs sm:text-sm mt-3" style={{ color: pal.uiMuted }}>
                  {dateLabel} · {c.ceremonyVenue}
                </p>
              </div>

              <div className="mt-auto pt-24 flex flex-col items-center gap-3">
                <button
                  type="button"
                  onClick={() => setExploreMode(true)}
                  className="px-4 py-2 rounded-xl border text-xs font-medium inline-flex items-center gap-2 transition-colors"
                  style={{
                    backgroundColor: pal.uiSurface,
                    borderColor: pal.uiBorder,
                    color: pal.uiText,
                  }}
                >
                  <Eye className="w-3.5 h-3.5" style={{ color: pal.uiAccent }} />
                  <span>Putar &amp; Jelajahi Paviliun 3D</span>
                </button>
                <button
                  type="button"
                  onClick={() => jumpToSection('sec-3d-quote')}
                  className="text-[11px] tracking-[0.18em] uppercase inline-flex items-center gap-1"
                  style={{ color: pal.uiMuted }}
                >
                  <span>Gulir ke Bawah</span>
                  <ChevronDown className="w-3.5 h-3.5" />
                </button>
              </div>
            </section>

            {/* Stacked Editorial Glass-Free Translucent Cards over the Living 3D Pavilion */}
            <div className="max-w-xl mx-auto px-4 sm:px-6 space-y-8 pb-36">
              {/* Quote / Ayat */}
              {showSection('quote') && (
                <section
                  id="sec-3d-quote"
                  className="rounded-2xl border p-7 sm:p-9 text-center"
                  style={{
                    backgroundColor: pal.uiSurfaceStrong,
                    borderColor: pal.uiBorder,
                  }}
                >
                  <p
                    className="text-[11px] tracking-[0.22em] uppercase mb-4"
                    style={{ color: pal.uiAccent }}
                  >
                    Untaian Doa
                  </p>
                  <p
                    className="text-base sm:text-lg italic leading-relaxed"
                    style={{ fontFamily: template.typography.accentFont, color: pal.uiText }}
                  >
                    “{c.openingQuote}”
                  </p>
                  <p className="text-xs mt-4 font-medium" style={{ color: pal.uiMuted }}>
                    — {c.openingQuoteSource}
                  </p>
                </section>
              )}

              {/* Mempelai Pria & Wanita */}
              {showSection('couple') && (
                <section
                  id="sec-3d-couple"
                  className="rounded-2xl border p-6 sm:p-8 space-y-6"
                  style={{
                    backgroundColor: pal.uiSurfaceStrong,
                    borderColor: pal.uiBorder,
                  }}
                >
                  <div className="text-center">
                    <p
                      className="text-[11px] tracking-[0.22em] uppercase"
                      style={{ color: pal.uiAccent }}
                    >
                      Mempelai Bahagia
                    </p>
                    <h2
                      className="text-2xl sm:text-3xl font-semibold mt-1"
                      style={{ fontFamily: displayFont, color: pal.uiText }}
                    >
                      Dua Hati Satu Janji
                    </h2>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
                    {[
                      {
                        label: 'Mempelai Pria',
                        name: c.groomFullName || c.groomName,
                        parents: [c.groomFather, c.groomMother].filter(Boolean).join(' & ')
                          ? `Putra dari ${[c.groomFather, c.groomMother].filter(Boolean).join(' & ')}`
                          : c.groomBio,
                        photo: c.groomPhoto || GENERATED_ASSETS.avatarGroom,
                      },
                      {
                        label: 'Mempelai Wanita',
                        name: c.brideFullName || c.brideName,
                        parents: [c.brideFather, c.brideMother].filter(Boolean).join(' & ')
                          ? `Putri dari ${[c.brideFather, c.brideMother].filter(Boolean).join(' & ')}`
                          : c.brideBio,
                        photo: c.bridePhoto || GENERATED_ASSETS.avatarBride,
                      },
                    ].map((person) => (
                      <div
                        key={person.label}
                        className="rounded-xl border p-5 text-center transition-transform duration-300 hover:-translate-y-1"
                        style={{
                          backgroundColor: pal.uiSurface,
                          borderColor: pal.uiBorder,
                        }}
                      >
                        <div
                          className="w-28 h-28 mx-auto rounded-full overflow-hidden border-2 mb-4"
                          style={{ borderColor: pal.uiAccent }}
                        >
                          <SafeImage
                            src={person.photo}
                            alt={person.name}
                            className="w-full h-full object-cover object-top"
                          />
                        </div>
                        <p
                          className="text-[10px] tracking-[0.2em] uppercase"
                          style={{ color: pal.uiAccent }}
                        >
                          {person.label}
                        </p>
                        <h3
                          className="text-xl font-semibold mt-1"
                          style={{ fontFamily: displayFont, color: pal.uiText }}
                        >
                          {person.name}
                        </h3>
                        <p className="text-xs mt-2 leading-relaxed" style={{ color: pal.uiMuted }}>
                          {person.parents}
                        </p>
                      </div>
                    ))}
                  </div>
                </section>
              )}

              {/* Countdown + Acara */}
              {showSection('event') && (
                <section
                  id="sec-3d-event"
                  className="rounded-2xl border p-6 sm:p-8 space-y-6"
                  style={{
                    backgroundColor: pal.uiSurfaceStrong,
                    borderColor: pal.uiBorder,
                  }}
                >
                  <div className="text-center">
                    <p
                      className="text-[11px] tracking-[0.22em] uppercase"
                      style={{ color: pal.uiAccent }}
                    >
                      Save The Date
                    </p>
                    <h2
                      className="text-2xl sm:text-3xl font-semibold mt-1"
                      style={{ fontFamily: displayFont, color: pal.uiText }}
                    >
                      Waktu &amp; Lokasi Acara
                    </h2>
                  </div>

                  {/* Live Countdown */}
                  <div className="grid grid-cols-4 gap-2.5">
                    {[
                      { label: 'Hari', val: countdown.days },
                      { label: 'Jam', val: countdown.hours },
                      { label: 'Menit', val: countdown.mins },
                      { label: 'Detik', val: countdown.secs },
                    ].map((unit) => (
                      <div
                        key={unit.label}
                        className="rounded-xl border py-3 px-2 text-center"
                        style={{
                          backgroundColor: pal.uiSurface,
                          borderColor: pal.uiBorder,
                        }}
                      >
                        <p
                          className="text-2xl font-semibold tabular-nums"
                          style={{ fontFamily: displayFont, color: pal.uiAccent }}
                        >
                          {String(unit.val).padStart(2, '0')}
                        </p>
                        <p className="text-[10px] uppercase tracking-wider mt-0.5" style={{ color: pal.uiMuted }}>
                          {unit.label}
                        </p>
                      </div>
                    ))}
                  </div>

                  {/* Akad & Resepsi Details */}
                  <div className="space-y-4">
                    {[
                      {
                        title: 'Akad Nikah',
                        date: dateLabel,
                        time: c.ceremonyTime,
                        venue: c.ceremonyVenue,
                        address: c.ceremonyAddress,
                        mapUrl: c.mapsUrl,
                      },
                      {
                        title: 'Resepsi Pernikahan',
                        date: receptionDateLabel,
                        time: c.receptionTime,
                        venue: c.receptionVenue || c.ceremonyVenue,
                        address: c.receptionAddress || c.ceremonyAddress,
                        mapUrl: c.mapsUrl,
                      },
                    ].map((evt) => (
                      <div
                        key={evt.title}
                        className="rounded-xl border p-5 space-y-2.5"
                        style={{
                          backgroundColor: pal.uiSurface,
                          borderColor: pal.uiBorder,
                        }}
                      >
                        <div className="flex items-center justify-between gap-2">
                          <h3
                            className="text-lg font-semibold"
                            style={{ fontFamily: displayFont, color: pal.uiText }}
                          >
                            {evt.title}
                          </h3>
                          <Calendar className="w-4 h-4 shrink-0" style={{ color: pal.uiAccent }} />
                        </div>
                        <p className="text-xs flex items-center gap-2" style={{ color: pal.uiText }}>
                          <Clock className="w-3.5 h-3.5 shrink-0" style={{ color: pal.uiAccent }} />
                          <span>
                            {evt.date} · {evt.time}
                          </span>
                        </p>
                        <p className="text-xs flex items-start gap-2" style={{ color: pal.uiMuted }}>
                          <MapPin className="w-3.5 h-3.5 shrink-0 mt-0.5" style={{ color: pal.uiAccent }} />
                          <span>
                            <strong style={{ color: pal.uiText }}>{evt.venue}</strong>
                            {evt.address ? ` — ${evt.address}` : ''}
                          </span>
                        </p>
                        {evt.mapUrl && (
                          <div className="pt-1">
                            <a
                              href={evt.mapUrl}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="inline-flex items-center gap-1.5 text-xs font-semibold px-3.5 py-2 rounded-lg border"
                              style={{
                                borderColor: pal.uiAccent,
                                color: pal.uiAccent,
                              }}
                            >
                              <ExternalLink className="w-3.5 h-3.5" />
                              <span>Buka Google Maps</span>
                            </a>
                          </div>
                        )}
                      </div>
                    ))}
                  </div>
                </section>
              )}

              {/* Kisah Cinta */}
              {showSection('love_story') && stories.length > 0 && (
                <section
                  id="sec-3d-story"
                  className="rounded-2xl border p-6 sm:p-8 space-y-5"
                  style={{
                    backgroundColor: pal.uiSurfaceStrong,
                    borderColor: pal.uiBorder,
                  }}
                >
                  <div className="text-center">
                    <p
                      className="text-[11px] tracking-[0.22em] uppercase"
                      style={{ color: pal.uiAccent }}
                    >
                      Perjalanan Cinta
                    </p>
                    <h2
                      className="text-2xl sm:text-3xl font-semibold mt-1"
                      style={{ fontFamily: displayFont, color: pal.uiText }}
                    >
                      Kisah Kami
                    </h2>
                  </div>

                  <div className="space-y-4">
                    {stories.map((st, idx) => (
                      <div
                        key={st.id || idx}
                        className="rounded-xl border p-4 space-y-1"
                        style={{
                          backgroundColor: pal.uiSurface,
                          borderColor: pal.uiBorder,
                        }}
                      >
                        <p className="text-[11px] font-medium tabular-nums" style={{ color: pal.uiAccent }}>
                          {st.year}
                        </p>
                        <h3 className="text-base font-semibold" style={{ fontFamily: displayFont }}>
                          {st.title}
                        </h3>
                        <p className="text-xs leading-relaxed" style={{ color: pal.uiMuted }}>
                          {st.description}
                        </p>
                      </div>
                    ))}
                  </div>
                </section>
              )}

              {/* Galeri Foto */}
              {showSection('gallery') && (
                <section
                  id="sec-3d-gallery"
                  className="rounded-2xl border p-6 sm:p-8 space-y-5"
                  style={{
                    backgroundColor: pal.uiSurfaceStrong,
                    borderColor: pal.uiBorder,
                  }}
                >
                  <div className="text-center">
                    <p
                      className="text-[11px] tracking-[0.22em] uppercase"
                      style={{ color: pal.uiAccent }}
                    >
                      Momen Terindah
                    </p>
                    <h2
                      className="text-2xl sm:text-3xl font-semibold mt-1 flex items-center justify-center gap-2"
                      style={{ fontFamily: displayFont }}
                    >
                      Galeri Foto
                    </h2>
                  </div>

                  <div className="grid grid-cols-2 gap-3">
                    {gallery.map((photo, idx) => (
                      <button
                        key={`${photo}-${idx}`}
                        type="button"
                        onClick={() => setLightboxUrl(photo)}
                        className={`group relative overflow-hidden rounded-xl border ${
                          idx === 0 ? 'col-span-2 aspect-[16/10]' : 'aspect-[4/5]'
                        }`}
                        style={{ borderColor: pal.uiBorder }}
                      >
                        <SafeImage
                          src={photo}
                          alt={`Galeri ${idx + 1}`}
                          className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105"
                        />
                      </button>
                    ))}
                  </div>
                </section>
              )}

              {/* Amplop Digital */}
              {showSection('gift') && banks.length > 0 && (
                <section
                  id="sec-3d-gift"
                  className="rounded-2xl border p-6 sm:p-8 space-y-5"
                  style={{
                    backgroundColor: pal.uiSurfaceStrong,
                    borderColor: pal.uiBorder,
                  }}
                >
                  <div className="text-center">
                    <p
                      className="text-[11px] tracking-[0.22em] uppercase"
                      style={{ color: pal.uiAccent }}
                    >
                      Tanda Kasih
                    </p>
                    <h2
                      className="text-2xl sm:text-3xl font-semibold mt-1 inline-flex items-center gap-2"
                      style={{ fontFamily: displayFont }}
                    >
                      <Gift className="w-5 h-5" style={{ color: pal.uiAccent }} /> Amplop Digital
                    </h2>
                    <p className="text-xs mt-1.5" style={{ color: pal.uiMuted }}>
                      Doa restu Anda merupakan karunia terindah bagi kami.
                    </p>
                  </div>

                  <div className="space-y-3">
                    {banks.map((acc) => {
                      const copied = copiedKey === acc.id;
                      return (
                        <div
                          key={acc.id}
                          className="rounded-xl border p-4 flex flex-wrap items-center justify-between gap-3"
                          style={{
                            backgroundColor: pal.uiSurface,
                            borderColor: pal.uiBorder,
                          }}
                        >
                          <div>
                            <p className="text-[11px] uppercase tracking-wider" style={{ color: pal.uiAccent }}>
                              {acc.bankName}
                            </p>
                            <p className="text-lg font-mono font-semibold tabular-nums mt-0.5">
                              {acc.accountNumber}
                            </p>
                            <p className="text-xs" style={{ color: pal.uiMuted }}>
                              a.n. {acc.accountHolder}
                            </p>
                          </div>
                          <button
                            type="button"
                            onClick={() => handleCopy(acc.id, acc.accountNumber)}
                            className="px-3.5 py-2 rounded-lg text-xs font-semibold inline-flex items-center gap-1.5 border"
                            style={{
                              borderColor: pal.uiAccent,
                              color: copied ? '#FFFFFF' : pal.uiAccent,
                              backgroundColor: copied ? '#1F7A4D' : 'transparent',
                            }}
                          >
                            {copied ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                            <span>{copied ? 'Tersalin' : 'Salin Nomor'}</span>
                          </button>
                        </div>
                      );
                    })}
                  </div>
                </section>
              )}

              {/* RSVP & Ucapan */}
              {(showSection('rsvp') || showSection('wishes')) && (
                <section
                  id="sec-3d-rsvp"
                  className="rounded-2xl border p-6 sm:p-8 space-y-6"
                  style={{
                    backgroundColor: pal.uiSurfaceStrong,
                    borderColor: pal.uiBorder,
                  }}
                >
                  <div className="text-center">
                    <p
                      className="text-[11px] tracking-[0.22em] uppercase"
                      style={{ color: pal.uiAccent }}
                    >
                      Konfirmasi &amp; Doa
                    </p>
                    <h2
                      className="text-2xl sm:text-3xl font-semibold mt-1"
                      style={{ fontFamily: displayFont }}
                    >
                      RSVP &amp; Buku Tamu
                    </h2>
                  </div>

                  {showSection('rsvp') && (
                    <form onSubmit={handleSubmitRsvpForm} className="space-y-3 text-xs">
                      <input
                        type="text"
                        value={rsvpName}
                        onChange={(e) => setRsvpName(e.target.value)}
                        placeholder="Nama lengkap"
                        className="w-full px-3.5 py-2.5 rounded-xl border bg-transparent"
                        style={{ borderColor: pal.uiBorder, color: pal.uiText }}
                      />
                      <div className="grid grid-cols-2 gap-2.5">
                        <input
                          type="tel"
                          value={rsvpPhone}
                          onChange={(e) => setRsvpPhone(e.target.value)}
                          placeholder="No. WhatsApp (opsional)"
                          className="w-full px-3.5 py-2.5 rounded-xl border bg-transparent"
                          style={{ borderColor: pal.uiBorder, color: pal.uiText }}
                        />
                        <select
                          value={rsvpStatus}
                          onChange={(e) =>
                            setRsvpStatus(e.target.value as 'attending' | 'not_attending')
                          }
                          className="w-full px-3 py-2.5 rounded-xl border"
                          style={{
                            borderColor: pal.uiBorder,
                            backgroundColor: pal.uiSurfaceStrong,
                            color: pal.uiText,
                          }}
                        >
                          <option value="attending">Hadir</option>
                          <option value="not_attending">Berhalangan Hadir</option>
                        </select>
                      </div>
                      {rsvpStatus === 'attending' && (
                        <input
                          type="number"
                          min={1}
                          max={10}
                          value={rsvpCount}
                          onChange={(e) => setRsvpCount(Number(e.target.value) || 1)}
                          placeholder="Jumlah tamu"
                          className="w-full px-3.5 py-2.5 rounded-xl border bg-transparent"
                          style={{ borderColor: pal.uiBorder, color: pal.uiText }}
                        />
                      )}
                      <textarea
                        rows={2}
                        value={rsvpMessage}
                        onChange={(e) => setRsvpMessage(e.target.value)}
                        placeholder="Catatan kehadiran (opsional)"
                        className="w-full px-3.5 py-2.5 rounded-xl border bg-transparent"
                        style={{ borderColor: pal.uiBorder, color: pal.uiText }}
                      />
                      {rsvpError && <p className="text-red-400 text-[11px]">{rsvpError}</p>}
                      {rsvpDone && (
                        <p className="text-emerald-400 text-[11px] font-medium">
                          Terima kasih, konfirmasi kehadiran Anda telah tersimpan.
                        </p>
                      )}
                      <button
                        type="submit"
                        disabled={rsvpSubmitting}
                        className="w-full py-2.5 rounded-xl text-xs font-semibold inline-flex items-center justify-center gap-2 disabled:opacity-60"
                        style={{
                          backgroundColor: pal.uiAccent,
                          color: pal.isDark ? '#181411' : '#FFFFFF',
                        }}
                      >
                        <Send className="w-3.5 h-3.5" />
                        <span>{rsvpSubmitting ? 'Mengirim…' : 'Kirim Konfirmasi'}</span>
                      </button>
                    </form>
                  )}

                  {showSection('wishes') && (
                    <div className="pt-4 border-t space-y-4" style={{ borderColor: pal.uiBorder }}>
                      <form onSubmit={handleSubmitWishForm} className="space-y-2.5 text-xs">
                        <div className="grid grid-cols-2 gap-2.5">
                          <input
                            type="text"
                            value={wishName}
                            onChange={(e) => setWishName(e.target.value)}
                            placeholder="Nama Anda"
                            className="w-full px-3 py-2 rounded-xl border bg-transparent"
                            style={{ borderColor: pal.uiBorder, color: pal.uiText }}
                          />
                          <input
                            type="text"
                            value={wishRelation}
                            onChange={(e) => setWishRelation(e.target.value)}
                            placeholder="Hubungan (cth: Sahabat)"
                            className="w-full px-3 py-2 rounded-xl border bg-transparent"
                            style={{ borderColor: pal.uiBorder, color: pal.uiText }}
                          />
                        </div>
                        <textarea
                          rows={2}
                          value={wishText}
                          onChange={(e) => setWishText(e.target.value)}
                          placeholder="Tulis doa dan ucapan terbaik untuk kedua mempelai…"
                          className="w-full px-3 py-2 rounded-xl border bg-transparent"
                          style={{ borderColor: pal.uiBorder, color: pal.uiText }}
                        />
                        <button
                          type="submit"
                          disabled={wishSubmitting || !wishName.trim() || !wishText.trim()}
                          className="px-4 py-2 rounded-xl border text-xs font-semibold inline-flex items-center gap-1.5 disabled:opacity-50"
                          style={{ borderColor: pal.uiAccent, color: pal.uiAccent }}
                        >
                          <MessageCircle className="w-3.5 h-3.5" />
                          <span>{wishDone ? 'Ucapan Terkirim' : 'Kirim Ucapan'}</span>
                        </button>
                      </form>

                      <div className="space-y-2.5 max-h-64 overflow-y-auto pr-1">
                        {wishes.length === 0 ? (
                          <p className="text-xs text-center py-3" style={{ color: pal.uiMuted }}>
                            Jadilah yang pertama memberikan doa terbaik.
                          </p>
                        ) : (
                          wishes.map((w) => (
                            <div
                              key={w.id}
                              className="rounded-xl border p-3.5 text-xs"
                              style={{
                                backgroundColor: pal.uiSurface,
                                borderColor: pal.uiBorder,
                              }}
                            >
                              <div className="flex items-center justify-between gap-2">
                                <span className="font-semibold">{w.authorName}</span>
                                <span className="text-[10px]" style={{ color: pal.uiAccent }}>
                                  {w.relation || 'Tamu'}
                                </span>
                              </div>
                              <p className="mt-1 leading-relaxed" style={{ color: pal.uiMuted }}>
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

              {/* Closing Footer */}
              <footer
                className="rounded-2xl border p-7 text-center space-y-2"
                style={{
                  backgroundColor: pal.uiSurfaceStrong,
                  borderColor: pal.uiBorder,
                }}
              >
                <Heart className="w-5 h-5 mx-auto" style={{ color: pal.uiAccent }} />
                <p className="text-xs leading-relaxed" style={{ color: pal.uiMuted }}>
                  Merupakan suatu kehormatan dan kebahagiaan bagi kami apabila Bapak/Ibu/Saudara/i berkenan hadir dan memberikan doa restu.
                </p>
                <p
                  className="text-2xl font-semibold pt-1"
                  style={{ fontFamily: displayFont, color: pal.uiText }}
                >
                  {c.groomName} &amp; {c.brideName}
                </p>
              </footer>
            </div>
          </div>

          {/* Explore 3D Floating Exit Banner (Only when user hides cards to inspect 3D freely) */}
          {exploreMode && (
            <div
              className={`${dockPosClass} top-5 left-1/2 -translate-x-1/2 z-30 rounded-xl border px-4 py-2 text-center`}
              style={{
                backgroundColor: pal.uiSurfaceStrong,
                borderColor: pal.uiBorder,
              }}
            >
              <p className="text-[11px] font-medium" style={{ color: pal.uiText }}>
                Mode Jelajahi 3D · Geser untuk orbit 360°, cubit/scroll untuk zoom
              </p>
            </div>
          )}

          {/* Unified Collapsible Bottom Control Dock (Zero backdrop-filter over WebGL) */}
          <div
            className={`${dockPosClass} bottom-3 left-1/2 -translate-x-1/2 z-30 flex flex-col items-center max-w-[94vw]`}
          >
            <button
              type="button"
              onClick={() => setDockExpanded((v) => !v)}
              className="mb-1.5 px-3 py-1 rounded-t-xl border border-b-0 text-[10px] font-semibold tracking-wide inline-flex items-center gap-1"
              style={{
                backgroundColor: pal.uiSurfaceStrong,
                borderColor: pal.uiBorder,
                color: pal.uiMuted,
              }}
            >
              {dockExpanded ? <ChevronDown className="w-3 h-3" /> : <ChevronUp className="w-3 h-3" />}
              <span>{dockExpanded ? 'Tutup Kontrol' : 'Kontrol 3D'}</span>
            </button>

            {dockExpanded && (
              <div
                className="rounded-2xl border px-3 py-2 shadow-2xl flex flex-wrap items-center justify-center gap-2"
                style={{
                  backgroundColor: pal.uiSurfaceStrong,
                  borderColor: pal.uiBorder,
                }}
              >
                {/* 3D Atmosphere Swatches */}
                <div className="flex items-center gap-1 pr-2 border-r" style={{ borderColor: pal.uiBorder }}>
                  {(['obsidian', 'ivory', 'rose'] as AureliaAtmosphereId[]).map((atmoId) => {
                    const active = atmosphere === atmoId;
                    const item = AURELIA_ATMOSPHERES[atmoId];
                    return (
                      <button
                        key={atmoId}
                        type="button"
                        onClick={() => setAtmosphere(atmoId)}
                        title={item.label}
                        className="px-2.5 py-1.5 rounded-lg text-[10px] font-semibold transition-colors whitespace-nowrap"
                        style={{
                          backgroundColor: active ? pal.uiAccent : 'transparent',
                          color: active ? (pal.isDark ? '#181411' : '#FFFFFF') : pal.uiMuted,
                        }}
                      >
                        {atmoId === 'obsidian' ? 'Gold' : atmoId === 'ivory' ? 'Ivory' : 'Rose'}
                      </button>
                    );
                  })}
                </div>

                {/* Toggle Jelajahi 3D vs Invitation Cards */}
                <button
                  type="button"
                  onClick={() => setExploreMode((v) => !v)}
                  className="px-3 py-1.5 rounded-lg text-[11px] font-semibold inline-flex items-center gap-1.5 whitespace-nowrap"
                  style={{
                    backgroundColor: exploreMode ? pal.uiAccent : 'transparent',
                    color: exploreMode ? (pal.isDark ? '#181411' : '#FFFFFF') : pal.uiText,
                  }}
                >
                  <Box className="w-3.5 h-3.5" />
                  <span>{exploreMode ? 'Tampilkan Kartu' : 'Jelajahi 3D'}</span>
                </button>

                {/* Quick Chapter Shortcuts (Compact on desktop/tablet) */}
                {!isPreview && (
                  <div className="hidden sm:flex items-center gap-1 pl-2 border-l" style={{ borderColor: pal.uiBorder }}>
                    <button
                      type="button"
                      onClick={() => jumpToSection('sec-3d-couple')}
                      className="px-2 py-1 text-[10px] font-medium hover:underline whitespace-nowrap"
                      style={{ color: pal.uiMuted }}
                    >
                      Mempelai
                    </button>
                    <button
                      type="button"
                      onClick={() => jumpToSection('sec-3d-event')}
                      className="px-2 py-1 text-[10px] font-medium hover:underline whitespace-nowrap"
                      style={{ color: pal.uiMuted }}
                    >
                      Acara
                    </button>
                    <button
                      type="button"
                      onClick={() => jumpToSection('sec-3d-gallery')}
                      className="px-2 py-1 text-[10px] font-medium hover:underline inline-flex items-center gap-1 whitespace-nowrap"
                      style={{ color: pal.uiMuted }}
                    >
                      <ImageIcon className="w-3 h-3" />
                      Galeri
                    </button>
                    <button
                      type="button"
                      onClick={() => jumpToSection('sec-3d-rsvp')}
                      className="px-2 py-1 text-[10px] font-medium hover:underline whitespace-nowrap"
                      style={{ color: pal.uiMuted }}
                    >
                      RSVP
                    </button>
                  </div>
                )}

                {/* Audio Control */}
                {invitation.music?.enabled !== false && (
                  <button
                    type="button"
                    onClick={onToggleAudio}
                    aria-label={audioPlaying ? 'Jeda musik' : 'Putar musik'}
                    className="p-1.5 rounded-lg border"
                    style={{ borderColor: pal.uiBorder, color: pal.uiAccent }}
                  >
                    {audioPlaying ? (
                      <Pause className="w-3.5 h-3.5" />
                    ) : (
                      <Play className="w-3.5 h-3.5" />
                    )}
                  </button>
                )}
              </div>
            )}
          </div>
        </>
      )}

      {/* Optional Splash Audio Toggle Top-Right */}
      {scenePhase !== 'pavilion' && invitation.music?.enabled !== false && (
        <button
          type="button"
          onClick={onToggleAudio}
          aria-label="Kontrol musik latar"
          className={`${dockPosClass} top-4 right-4 z-30 p-2 rounded-full border`}
          style={{
            backgroundColor: pal.uiSurfaceStrong,
            borderColor: pal.uiBorder,
            color: pal.uiAccent,
          }}
        >
          <Volume2 className="w-4 h-4" />
        </button>
      )}

      {/* Lightbox Modal for Gallery */}
      {lightboxUrl && (
        <div
          className="fixed inset-0 z-50 bg-black/90 flex items-center justify-center p-4"
          onClick={() => setLightboxUrl(null)}
        >
          <button
            type="button"
            onClick={() => setLightboxUrl(null)}
            className="absolute top-4 right-4 p-2 rounded-full bg-white/15 text-white"
            aria-label="Tutup foto"
          >
            <X className="w-5 h-5" />
          </button>
          <img
            src={lightboxUrl}
            alt="Foto galeri"
            referrerPolicy="no-referrer"
            className="max-h-[88vh] max-w-[92vw] rounded-xl object-contain"
          />
        </div>
      )}
    </div>
  );
};
