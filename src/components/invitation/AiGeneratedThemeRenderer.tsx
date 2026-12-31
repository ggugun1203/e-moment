import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  BookOpen,
  Calendar,
  Check,
  ChevronLeft,
  ChevronRight,
  Clock,
  Copy,
  Gift,
  Heart,
  Home,
  Image as ImageIcon,
  Instagram,
  MailOpen,
  MapPin,
  Menu,
  MessageCircle,
  Music,
  Pause,
  Play,
  Send,
  Sparkles,
  Volume2,
  X,
} from 'lucide-react';
import {
  AiCustomThemeSpec,
  AnimationPreset,
  InvitationDoc,
  SectionType,
  TemplateConfig,
  WishDoc,
} from '../../types';
import { GENERATED_ASSETS } from '../../lib/assets';
import { formatParentLine, resolveCouplePortraits } from '../../lib/couplePortraits';
import {
  BotanicalHeaderCrown,
  CornerOrnament,
  FallingPetalsOverlay,
  FloatingAmbientParticles,
  MonogramWreathCrest,
  SafeImage,
  SectionDivider,
} from './TemplateOrnaments';
import { useElementRevealObserver } from '../../lib/useElementRevealObserver';

interface AiGeneratedThemeRendererProps {
  invitation: InvitationDoc;
  template: TemplateConfig;
  customTheme: AiCustomThemeSpec;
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

function hexLuminance(hex?: string): number {
  if (!hex) return 0.9;
  const m = hex.trim().match(/^#([0-9a-f]{2})([0-9a-f]{2})([0-9a-f]{2})$/i);
  if (!m) return 0.9;
  return (0.299 * parseInt(m[1], 16) + 0.587 * parseInt(m[2], 16) + 0.114 * parseInt(m[3], 16)) / 255;
}

function formatDateId(raw?: string): string {
  if (!raw) return 'Sabtu, 18 Oktober 2025';
  const d = new Date(raw);
  if (Number.isNaN(d.getTime())) return raw;
  return new Intl.DateTimeFormat('id-ID', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  }).format(d);
}

function parseIg(raw?: string): { handle: string; url: string } | null {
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

export const AiGeneratedThemeRenderer: React.FC<AiGeneratedThemeRendererProps> = ({
  invitation,
  template,
  customTheme,
  guestName,
  mode = 'preview',
  wishes,
  isOpened,
  onOpenInvitation,
  audioPlaying,
  onToggleAudio,
  onSubmitRsvp,
  onSubmitWish,
}) => {
  const ov = invitation.styleOverrides || {};
  const c = invitation.content;

  const primary = ov.primaryColor || template.theme.primary || '#D4AF6A';
  const secondary = ov.secondaryColor || template.theme.secondary || '#2B241C';
  const bg = ov.backgroundColor || template.theme.background || '#0B0A09';
  const surface = ov.surfaceColor || template.theme.surface || '#161412';
  const isDark = hexLuminance(bg) < 0.45;
  const text = ov.textColor || (isDark ? '#F7F2E8' : '#231E1A');
  const mutedText = isDark ? 'rgba(247, 242, 232, 0.78)' : 'rgba(35, 30, 26, 0.72)';
  const border = `${primary}44`;
  const accentText = hexLuminance(primary) > 0.55 ? '#15120E' : '#FFFFFF';
  const displayFont = ov.displayFont || template.typography.displayFont || '"Cormorant Garamond", Georgia, serif';
  const bodyFont = ov.bodyFont || template.typography.bodyFont || '"Plus Jakarta Sans", sans-serif';
  const ornament = ov.ornamentMotif || template.decorations.motif || 'gold-filigree';
  const animationPreset: AnimationPreset = ov.animationPreset || template.animation.preset || 'curtain-rise';

  const kickers = customTheme.sectionKickers;
  const cardRadius = customTheme.cardRadius || '18px';
  const hidePhotos = Boolean(c.hidePhotos);

  const slides = useMemo(() => {
    if (hidePhotos) return [];
    const rawList = ov.freshAiMode
      ? [ov.backgroundImage, c.coverPhoto, ...(c.galleryPhotos || [])]
      : [
          ov.backgroundImage,
          c.coverPhoto,
          ...(c.galleryPhotos || []),
          GENERATED_ASSETS.weddingCoupleHero,
        ];
    return Array.from(new Set(rawList.filter((u): u is string => Boolean(u && u.trim())))).slice(0, 6);
  }, [hidePhotos, ov.freshAiMode, ov.backgroundImage, c.coverPhoto, c.galleryPhotos]);

  const [slideIdx, setSlideIdx] = useState(0);
  const [carouselPaused, setCarouselPaused] = useState(false);
  const [lightboxIdx, setLightboxIdx] = useState<number | null>(null);
  const [navMenuOpen, setNavMenuOpen] = useState(false);
  const [copiedKey, setCopiedKey] = useState<string | null>(null);
  const rootRef = useRef<HTMLDivElement | null>(null);
  const wishesLength = wishes.length;
  const storyLength = c.loveStory?.length || 0;

  useElementRevealObserver(rootRef, [isOpened, slides.length, wishesLength, storyLength]);

  useEffect(() => {
    if (carouselPaused || slides.length <= 1) return;
    const id = window.setInterval(() => {
      setSlideIdx((prev) => (prev + 1) % slides.length);
    }, 3800);
    return () => window.clearInterval(id);
  }, [carouselPaused, slides.length]);

  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    const id = window.setInterval(() => setNow(Date.now()), 1000);
    return () => window.clearInterval(id);
  }, []);

  const targetMs = useMemo(() => {
    const parsed = new Date(c.weddingDateIso || c.ceremonyDate).getTime();
    return Number.isNaN(parsed) ? Date.now() + 30 * 86400000 : parsed;
  }, [c.weddingDateIso, c.ceremonyDate]);

  const diff = Math.max(0, targetMs - now);
  const countdown = {
    days: Math.floor(diff / 86400000),
    hours: Math.floor((diff % 86400000) / 3600000),
    minutes: Math.floor((diff % 3600000) / 60000),
    seconds: Math.floor((diff % 60000) / 1000),
  };

  // RSVP & Wish state
  const [rsvpName, setRsvpName] = useState(guestName || '');
  const [rsvpPhone, setRsvpPhone] = useState('');
  const [rsvpStatus, setRsvpStatus] = useState<'attending' | 'not_attending' | 'pending'>('attending');
  const [rsvpCount, setRsvpCount] = useState(2);
  const [rsvpMessage, setRsvpMessage] = useState('');
  const [rsvpBusy, setRsvpBusy] = useState(false);
  const [rsvpDone, setRsvpDone] = useState<string | null>(null);

  const [wishName, setWishName] = useState(guestName || '');
  const [wishRelation, setWishRelation] = useState('');
  const [wishText, setWishText] = useState('');
  const [wishBusy, setWishBusy] = useState(false);
  const [localWishes, setLocalWishes] = useState<WishDoc[]>(wishes);

  useEffect(() => {
    setLocalWishes(wishes);
  }, [wishes]);

  const enabledSections = useMemo(
    () => [...(invitation.sections || [])].filter((s) => s.enabled).sort((a, b) => a.order - b.order),
    [invitation.sections]
  );
  const hasSection = (id: SectionType) => enabledSections.some((s) => s.id === id);
  const splashEnabled = hasSection('splash');
  const showMusic = Boolean(invitation.music?.enabled && hasSection('music'));
  const coupleMonogram = `${(c.groomName || 'R')[0]} & ${(c.brideName || 'S')[0]}`;

  const getCardStyle = (extra?: React.CSSProperties): React.CSSProperties => {
    switch (customTheme.cardSurfaceStyle) {
      case 'gilded-obsidian':
        return {
          backgroundColor: isDark ? 'rgba(22, 19, 15, 0.88)' : surface,
          border: `1px solid ${primary}66`,
          boxShadow: `inset 0 0 0 1px ${primary}22`,
          borderRadius: cardRadius,
          ...extra,
        };
      case 'smoked-glass':
        return {
          backgroundColor: isDark ? 'rgba(14, 13, 12, 0.62)' : 'rgba(255, 253, 249, 0.78)',
          border: `1px solid ${border}`,
          backdropFilter: 'blur(14px)',
          WebkitBackdropFilter: 'blur(14px)',
          borderRadius: cardRadius,
          ...extra,
        };
      case 'editorial-hairline':
        return {
          backgroundColor: 'transparent',
          border: `1px solid ${border}`,
          borderRadius: '4px',
          ...extra,
        };
      case 'soft-translucent':
        return {
          backgroundColor: isDark ? 'rgba(28, 24, 20, 0.72)' : 'rgba(255, 253, 249, 0.86)',
          border: `1px solid ${border}`,
          backdropFilter: 'blur(8px)',
          borderRadius: cardRadius,
          ...extra,
        };
      case 'alabaster-card':
      default:
        return {
          backgroundColor: surface,
          border: `1px solid ${border}`,
          borderRadius: cardRadius,
          ...extra,
        };
    }
  };

  const isFloralTheme =
    ornament === 'botanical-petals' ||
    ornament === 'blush-petals' ||
    ornament === 'garden-butterfly' ||
    ornament === 'olive-botanical' ||
    customTheme.ambientEffect === 'falling-petals';

  const renderBloomingCorner = (corner: 'tl' | 'br') => (
    <svg
      key={`bloom-${corner}`}
      viewBox="0 0 220 220"
      aria-hidden="true"
      className={`pointer-events-none select-none absolute z-20 w-36 sm:w-44 h-auto ${
        corner === 'tl' ? '-top-2 -left-2' : '-bottom-2 -right-2 rotate-180'
      }`}
    >
      <style>{`
        @keyframes emBloomPulse {
          0%, 100% { transform: scale(0.92); opacity: 0.88; }
          50% { transform: scale(1.07); opacity: 1; }
        }
        @keyframes emPetalSpin {
          from { transform: rotate(0deg); }
          to { transform: rotate(360deg); }
        }
        @keyframes emLeafSway {
          from { transform: rotate(-3deg); }
          to { transform: rotate(4deg); }
        }
      `}</style>
      <path
        d="M14,18 C62,54 114,22 158,58"
        stroke={secondary}
        strokeWidth="2.4"
        fill="none"
        strokeLinecap="round"
        style={{ transformOrigin: '24px 24px', animation: 'emLeafSway 6.2s ease-in-out infinite alternate' }}
      />
      <ellipse
        cx="96"
        cy="38"
        rx="16"
        ry="7"
        fill={secondary}
        fillOpacity="0.46"
        transform="rotate(24 96 38)"
      />
      <ellipse
        cx="132"
        cy="56"
        rx="14"
        ry="6"
        fill={secondary}
        fillOpacity="0.38"
        transform="rotate(-18 132 56)"
      />
      <path
        d="M16,26 C38,84 22,134 52,174"
        stroke={secondary}
        strokeWidth="2"
        fill="none"
        strokeLinecap="round"
      />
      <ellipse
        cx="32"
        cy="112"
        rx="14"
        ry="6"
        fill={secondary}
        fillOpacity="0.42"
        transform="rotate(-64 32 112)"
      />
      <g
        transform="translate(50,50)"
        style={{
          transformOrigin: '50px 50px',
          animation: `emBloomPulse ${corner === 'tl' ? '5.4s' : '6.2s'} ease-in-out infinite`,
        }}
      >
        <g style={{ transformOrigin: '0px 0px', animation: 'emPetalSpin 30s linear infinite' }}>
          {[0, 60, 120, 180, 240, 300].map((deg) => (
            <ellipse
              key={deg}
              cx="0"
              cy="-24"
              rx="13"
              ry="22"
              fill={primary}
              fillOpacity={deg % 120 === 0 ? 0.34 : 0.24}
              transform={`rotate(${deg})`}
            />
          ))}
        </g>
        <circle cx="0" cy="0" r="8.5" fill="#E8C99A" />
      </g>
      <g
        transform="translate(112,24) scale(0.62)"
        style={{
          transformOrigin: '112px 24px',
          animation: 'emBloomPulse 4.8s ease-in-out 1.1s infinite',
        }}
      >
        {[0, 72, 144, 216, 288].map((deg) => (
          <circle
            key={deg}
            cx="0"
            cy="-16"
            r="10.5"
            fill={isDark ? '#E8C99A' : '#F3CBD3'}
            fillOpacity={isDark ? 0.38 : 0.72}
            transform={`rotate(${deg})`}
          />
        ))}
        <circle cx="0" cy="0" r="6" fill="#E3B97E" />
      </g>
    </svg>
  );

  const renderHeroFrameDecor = () => {
    const isFiligree =
      customTheme.heroFrameShape === 'full-bleed-filigree' ||
      customTheme.heroFrameShape === 'double-gold-rect' ||
      ornament === 'gold-filigree';
    return (
      <>
        {isFiligree && (
          <div
            aria-hidden="true"
            className="absolute inset-3 sm:inset-4 pointer-events-none z-20"
            style={{
              border: `1px solid ${primary}66`,
              borderRadius:
                customTheme.heroFrameShape === 'scalloped-arch' ? '180px 180px 20px 20px' : cardRadius,
              boxShadow: `inset 0 0 0 5px transparent, inset 0 0 0 6px ${primary}26`,
            }}
          />
        )}
        {isFloralTheme && !isDark ? (
          <>
            {renderBloomingCorner('tl')}
            {renderBloomingCorner('br')}
          </>
        ) : (
          <>
            <CornerOrnament motif={ornament} color={primary} position="top-left" />
            <CornerOrnament motif={ornament} color={primary} position="top-right" />
            <CornerOrnament motif={ornament} color={primary} position="bottom-left" />
            <CornerOrnament motif={ornament} color={primary} position="bottom-right" />
          </>
        )}
      </>
    );
  };

  const renderAmbientParticles = () => {
    if (customTheme.ambientEffect === 'falling-petals') {
      return (
        <FallingPetalsOverlay
          color={primary}
          secondaryColor={secondary}
          mode={mode === 'public' ? 'fixed' : 'absolute'}
          count={12}
        />
      );
    }
    if (customTheme.ambientEffect === 'gold-dust' || customTheme.ambientEffect === 'soft-glow') {
      return (
        <FloatingAmbientParticles
          color={primary}
          accentColor={primary}
          preset={animationPreset}
          motif={ornament}
          hideButterflies
        />
      );
    }
    return null;
  };

  const scrollToSec = (id: SectionType) => {
    const el = rootRef.current?.querySelector(`[data-ai-sec="${id}"]`) as HTMLElement | null;
    if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  const copyAccount = (key: string, value: string) => {
    navigator.clipboard?.writeText(value).catch(() => {});
    setCopiedKey(key);
    window.setTimeout(() => setCopiedKey(null), 1800);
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
      setRsvpDone('Terima kasih! Konfirmasi kehadiran Anda telah tersimpan.');
      setRsvpMessage('');
    } catch (err) {
      setRsvpDone(err instanceof Error ? err.message : 'Gagal mengirim konfirmasi.');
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
            id: `local-${Date.now()}`,
            invitationId: invitation.id,
            ownerId: invitation.ownerId,
            isPublic: true,
            authorName: wishName.trim(),
            relation: wishRelation.trim() || 'Tamu',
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

  const splashViewportClass = mode === 'public' ? 'min-h-[100dvh]' : 'min-h-full';
  const heroViewportClass = mode === 'public' ? 'min-h-[100dvh]' : 'min-h-[540px]';

  const splashEventMeta = [c.ceremonyDate ? formatDateId(c.ceremonyDate) : '', c.ceremonyVenue?.trim()]
    .filter(Boolean)
    .join(' · ');

  // ==================== 1. SPLASH COVER (BESPOKE AI COMPOSITION) ====================
  if (!isOpened && splashEnabled) {
    const isArchFrame =
      customTheme.heroComposition === 'carousel-arch-frame' ||
      customTheme.heroComposition === 'arch-sanctuary';
    const isPolaroid = customTheme.heroComposition === 'carousel-polaroid-stack';
    const isEditorial =
      customTheme.heroComposition === 'carousel-editorial-cover' ||
      customTheme.heroComposition === 'split-editorial-cover';
    const splashCenterPhoto = hidePhotos
      ? ''
      : customTheme.usesPhotoCarousel
        ? slides[slideIdx] || c.coverPhoto || ''
        : c.coverPhoto || ov.backgroundImage || '';
    const hasSplashBgPhoto =
      !hidePhotos &&
      (customTheme.usesPhotoCarousel ? slides.length > 0 : Boolean(ov.backgroundImage || c.coverPhoto));

    return (
      <div
        className={`relative w-full ${splashViewportClass} overflow-hidden flex flex-col justify-between px-6 py-8`}
        style={{ backgroundColor: bg, color: text, fontFamily: bodyFont }}
      >
        {/* Background Media Layer */}
        {!hidePhotos && customTheme.usesPhotoCarousel && slides.length > 0 ? (
          <>
            {slides.map((src, i) => (
              <img
                key={`ai-splash-slide-${i}`}
                src={src}
                alt={`${c.groomName} & ${c.brideName}`}
                referrerPolicy="no-referrer"
                className={`absolute inset-0 w-full h-full object-cover object-top transition-all duration-1000 ${
                  i === slideIdx
                    ? 'opacity-100 scale-105'
                    : 'opacity-0 scale-100 pointer-events-none'
                }`}
              />
            ))}
            <div
              className="absolute inset-0 pointer-events-none"
              style={{
                background: isDark
                  ? 'linear-gradient(180deg, rgba(11,10,9,0.62) 0%, rgba(11,10,9,0.22) 44%, rgba(11,10,9,0.92) 100%)'
                  : 'linear-gradient(180deg, rgba(250,247,242,0.72) 0%, rgba(250,247,242,0.18) 44%, rgba(20,17,14,0.84) 100%)',
              }}
            />
          </>
        ) : (
          !hidePhotos &&
          (ov.backgroundImage || c.coverPhoto) && (
            <>
              <SafeImage
                src={ov.backgroundImage || c.coverPhoto}
                alt={`${c.groomName} & ${c.brideName}`}
                eager
                className={`absolute inset-0 w-full h-full object-cover object-center ${
                  ov.backgroundImage ? 'opacity-92' : 'opacity-80'
                }`}
              />
              <div
                className="absolute inset-0 pointer-events-none"
                style={{
                  background: isDark
                    ? 'linear-gradient(180deg, rgba(11,10,9,0.52) 0%, rgba(11,10,9,0.34) 50%, rgba(11,10,9,0.88) 100%)'
                    : 'linear-gradient(180deg, rgba(255,252,247,0.44) 0%, rgba(255,252,247,0.34) 50%, rgba(255,252,247,0.86) 100%)',
                }}
              />
            </>
          )
        )}

        {renderAmbientParticles()}
        {renderHeroFrameDecor()}

        {/* Top Bar: Music + Interactive Carousel Progress / Kicker */}
        <div className="relative z-30 flex items-center justify-between gap-3 em-splash-down em-sd-1">
          <div className="min-w-0">
            <p className="text-[10px] tracking-[0.22em] uppercase truncate" style={{ color: primary }}>
              {kickers.heroKicker}
            </p>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            {customTheme.usesPhotoCarousel && !hidePhotos && slides.length > 1 && (
              <div className="flex items-center gap-1">
                <button
                  type="button"
                  onClick={() => setSlideIdx((p) => (p - 1 + slides.length) % slides.length)}
                  aria-label="Foto sebelumnya"
                  className="w-7 h-7 rounded-full flex items-center justify-center border backdrop-blur-md"
                  style={{ borderColor: `${primary}66`, backgroundColor: 'rgba(0,0,0,0.35)', color: '#FFFFFF' }}
                >
                  <ChevronLeft className="w-3.5 h-3.5" />
                </button>
                <span className="text-[10px] font-mono tabular-nums px-1.5 text-white/85">
                  {String(slideIdx + 1).padStart(2, '0')}/{String(slides.length).padStart(2, '0')}
                </span>
                <button
                  type="button"
                  onClick={() => setSlideIdx((p) => (p + 1) % slides.length)}
                  aria-label="Foto berikutnya"
                  className="w-7 h-7 rounded-full flex items-center justify-center border backdrop-blur-md"
                  style={{ borderColor: `${primary}66`, backgroundColor: 'rgba(0,0,0,0.35)', color: '#FFFFFF' }}
                >
                  <ChevronRight className="w-3.5 h-3.5" />
                </button>
              </div>
            )}
            {showMusic && (
              <button
                type="button"
                onClick={onToggleAudio}
                aria-label="Putar atau jeda musik"
                className="w-8 h-8 rounded-full flex items-center justify-center border backdrop-blur-md"
                style={{ borderColor: `${primary}66`, backgroundColor: 'rgba(0,0,0,0.4)', color: primary }}
              >
                {audioPlaying ? <Volume2 className="w-3.5 h-3.5" /> : <Music className="w-3.5 h-3.5" />}
              </button>
            )}
          </div>
        </div>

        {/* Center Composition (Differs genuinely by heroComposition!) */}
        <div className="relative z-30 my-auto py-4 flex flex-col items-center">
          {!splashCenterPhoto ? (
            <div className="py-2 em-splash-zoom em-sd-2">
              <MonogramWreathCrest initials={coupleMonogram} color={primary} displayFont={displayFont} compact />
            </div>
          ) : isArchFrame ? (
            <div
              className="w-52 sm:w-60 aspect-[3/4] p-1.5 border shadow-2xl overflow-hidden em-splash-clip em-sd-2"
              style={{
                borderColor: primary,
                borderRadius: '160px 160px 18px 18px',
                backgroundColor: isDark ? 'rgba(18,15,12,0.75)' : 'rgba(255,253,249,0.85)',
              }}
            >
              <div
                className="w-full h-full overflow-hidden relative"
                style={{ borderRadius: '150px 150px 14px 14px' }}
              >
                <SafeImage
                  src={splashCenterPhoto}
                  alt={`${c.groomName} & ${c.brideName}`}
                  eager
                  className="w-full h-full object-cover object-top transition-all duration-700"
                />
              </div>
            </div>
          ) : isPolaroid ? (
            <div className="em-splash-tilt em-sd-2">
              <div
                className="relative w-52 aspect-[4/5] bg-[#FFFDF8] p-2 pb-7 shadow-2xl -rotate-2 border"
                style={{ borderColor: primary }}
              >
                <SafeImage
                  src={splashCenterPhoto}
                  alt={`${c.groomName} & ${c.brideName}`}
                  eager
                  className="w-full h-full object-cover object-top"
                />
                <p className="text-center text-xs mt-1.5 text-[#2C241E]" style={{ fontFamily: displayFont }}>
                  {c.groomName} &amp; {c.brideName}
                </p>
              </div>
            </div>
          ) : customTheme.heroComposition === 'floating-glass-portrait' ? (
            <div
              className="w-56 sm:w-64 p-2 border backdrop-blur-xl shadow-2xl em-splash-tilt em-sd-2"
              style={{
                borderColor: `${primary}88`,
                backgroundColor: isDark ? 'rgba(18,16,14,0.45)' : 'rgba(255,253,249,0.55)',
                borderRadius: cardRadius,
              }}
            >
              <div className="aspect-[4/5] overflow-hidden" style={{ borderRadius: '12px' }}>
                <SafeImage
                  src={splashCenterPhoto}
                  alt={`${c.groomName} & ${c.brideName}`}
                  eager
                  className="w-full h-full object-cover object-top transition-all duration-700"
                />
              </div>
            </div>
          ) : customTheme.heroComposition === 'carousel-spotlight' && customTheme.usesPhotoCarousel ? (
            <div
              className="w-60 sm:w-64 aspect-[4/5] p-1 border shadow-2xl overflow-hidden em-splash-clip em-sd-2"
              style={{
                borderColor: `${primary}99`,
                backgroundColor: 'rgba(10,9,8,0.5)',
                borderRadius: cardRadius,
                boxShadow: `0 22px 45px rgba(0,0,0,0.48), 0 0 0 1px ${primary}33`,
              }}
            >
              <div className="w-full h-full overflow-hidden relative" style={{ borderRadius: '12px' }}>
                <SafeImage
                  src={splashCenterPhoto}
                  alt={`${c.groomName} & ${c.brideName}`}
                  eager
                  className="w-full h-full object-cover object-top transition-all duration-700"
                />
              </div>
            </div>
          ) : (
            <div className="py-2 em-splash-zoom em-sd-2">
              <MonogramWreathCrest initials={coupleMonogram} color={primary} displayFont={displayFont} compact />
            </div>
          )}

          {/* Interactive Slide Thumbnails strip when Carousel enabled */}
          {customTheme.usesPhotoCarousel && !hidePhotos && slides.length > 1 && (
            <div className="flex items-center justify-center gap-1.5 mt-4 em-splash-up em-sd-3">
              {slides.map((src, i) => (
                <button
                  key={`splash-thumb-${i}`}
                  type="button"
                  onClick={() => setSlideIdx(i)}
                  className="w-10 h-10 rounded-lg overflow-hidden border transition-all"
                  style={{
                    borderColor: i === slideIdx ? primary : 'rgba(255,255,255,0.28)',
                    opacity: i === slideIdx ? 1 : 0.55,
                    transform: i === slideIdx ? 'scale(1.08)' : 'scale(1)',
                  }}
                >
                  <img src={src} alt="" referrerPolicy="no-referrer" className="w-full h-full object-cover object-top" />
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Bottom Typography & Guest Card */}
        <div
          className={`relative z-30 max-w-sm w-full mx-auto space-y-3 ${
            isEditorial ? 'text-left' : 'text-center'
          }`}
        >
          <p className="text-[11px] tracking-[0.2em] uppercase em-splash-down em-sd-3" style={{ color: primary }}>
            {c.coverTagline || 'The Wedding Of'}
          </p>
          <h1
            className="text-4xl sm:text-5xl font-semibold leading-[1.04] em-splash-up em-sd-4"
            style={{
              fontFamily: displayFont,
              color: hasSplashBgPhoto && customTheme.usesPhotoCarousel ? '#FAF6EE' : isDark ? '#FAF6EE' : primary,
            }}
          >
            {c.groomName} <span className="italic font-normal" style={{ color: primary }}>&amp;</span>{' '}
            {c.brideName}
          </h1>
          {splashEventMeta && (
            <p
              className="text-xs em-splash-up em-sd-5"
              style={{ color: hasSplashBgPhoto && customTheme.usesPhotoCarousel ? 'rgba(255,255,255,0.84)' : mutedText }}
            >
              {splashEventMeta}
            </p>
          )}

          <div
            className="py-2.5 px-4 border backdrop-blur-md em-splash-tilt em-sd-6"
            style={{
              borderColor: `${primary}55`,
              backgroundColor:
                (hasSplashBgPhoto && customTheme.usesPhotoCarousel) || isDark
                  ? 'rgba(14,12,10,0.64)'
                  : 'rgba(255,253,249,0.84)',
              borderRadius: cardRadius,
            }}
          >
            <p
              className="text-[10px]"
              style={{ color: hasSplashBgPhoto && customTheme.usesPhotoCarousel ? 'rgba(255,255,255,0.7)' : mutedText }}
            >
              Kepada Yth. Bapak/Ibu/Saudara/i
            </p>
            <p
              className="text-sm font-semibold mt-0.5 truncate"
              style={{ color: hasSplashBgPhoto && customTheme.usesPhotoCarousel ? '#FFFFFF' : text }}
            >
              {guestName || 'Tamu Undangan Tercinta'}
            </p>
          </div>

          <button
            type="button"
            onClick={onOpenInvitation}
            className="w-full py-3 px-6 text-xs font-semibold inline-flex items-center justify-center gap-2 shadow-xl transition-transform hover:scale-[1.02] active:scale-[0.98] em-splash-up em-sd-7"
            style={{
              backgroundColor: primary,
              color: accentText,
              borderRadius: isEditorial ? '4px' : '999px',
            }}
          >
            <MailOpen className="w-4 h-4" />
            <span>Buka Undangan</span>
          </button>
        </div>
      </div>
    );
  }

  // ==================== 2. FULL BESPOKE INVITATION EXPERIENCE ====================
  const portraits = resolveCouplePortraits(c, {
    isDark,
    profileStyle: customTheme.profileStyle,
  });

  const people = [
    {
      role: 'Mempelai Pria',
      short: c.groomName,
      full: c.groomFullName || c.groomName,
      parents: formatParentLine('Putra', c.groomFather, c.groomMother),
      bio: c.groomBio,
      ig: parseIg(c.groomInstagram),
      photo: portraits.groomPhoto,
      initial: (c.groomName || 'G')[0].toUpperCase(),
    },
    {
      role: 'Mempelai Wanita',
      short: c.brideName,
      full: c.brideFullName || c.brideName,
      parents: formatParentLine('Putri', c.brideFather, c.brideMother),
      bio: c.brideBio,
      ig: parseIg(c.brideInstagram),
      photo: portraits.bridePhoto,
      initial: (c.brideName || 'B')[0].toUpperCase(),
    },
  ];

  const storyItems = (c.loveStory || []).filter(
    (item) => item && (item.title?.trim() || item.description?.trim())
  );

  const hasReception =
    hasSection('reception') &&
    Boolean(c.receptionVenue?.trim() || c.receptionTime?.trim() || c.receptionDate?.trim());

  const hasHeroBgPhoto =
    !hidePhotos &&
    (customTheme.usesPhotoCarousel ? slides.length > 0 : Boolean(ov.backgroundImage || c.coverPhoto));

  const navTargets = [
    { id: 'splash' as SectionType, label: 'Sampul', icon: Home },
    { id: 'profiles' as SectionType, label: 'Mempelai', icon: Heart },
    { id: 'ceremony' as SectionType, label: 'Acara', icon: Calendar },
    { id: 'love_story' as SectionType, label: 'Kisah', icon: BookOpen },
    { id: 'gallery' as SectionType, label: 'Galeri', icon: ImageIcon },
    { id: 'rsvp' as SectionType, label: 'RSVP', icon: MessageCircle },
  ].filter((n) => {
    if (n.id === 'splash') return true;
    if (n.id === 'love_story') return hasSection('love_story') && storyItems.length > 0;
    if (n.id === 'gallery') return hasSection('gallery') && slides.length > 0;
    if (n.id === 'ceremony') return hasSection('ceremony') || hasReception;
    return hasSection(n.id);
  });

  return (
    <div
      ref={rootRef}
      className="relative w-full min-h-full overflow-x-clip"
      style={{ backgroundColor: bg, color: text, fontFamily: bodyFont }}
    >
      {renderAmbientParticles()}

      <div className="mx-auto w-full pb-24" style={{ maxWidth: mode === 'public' ? '640px' : '100%' }}>
        {/* HERO STAGE (With Live Interactive Photo Carousel when requested) */}
        <header
          data-ai-sec="splash"
          className={`relative w-full ${heroViewportClass} flex flex-col justify-between px-6 py-9 overflow-hidden`}
        >
          {!hidePhotos && customTheme.usesPhotoCarousel && slides.length > 0 ? (
            <>
              {slides.map((src, i) => (
                <img
                  key={`hero-carousel-${i}`}
                  src={src}
                  alt=""
                  referrerPolicy="no-referrer"
                  className={`absolute inset-0 w-full h-full object-cover object-top transition-all duration-1000 ${
                    i === slideIdx ? 'opacity-100 scale-105' : 'opacity-0 scale-100 pointer-events-none'
                  }`}
                />
              ))}
              <div
                className="absolute inset-0 pointer-events-none"
                style={{
                  background: isDark
                    ? 'linear-gradient(180deg, rgba(11,10,9,0.58) 0%, rgba(11,10,9,0.28) 46%, rgba(11,10,9,0.94) 100%)'
                    : 'linear-gradient(180deg, rgba(250,247,242,0.55) 0%, rgba(18,15,12,0.22) 48%, rgba(18,15,12,0.90) 100%)',
                }}
              />
            </>
          ) : (
            !hidePhotos &&
            (ov.backgroundImage || c.coverPhoto) && (
              <>
                <SafeImage
                  src={ov.backgroundImage || c.coverPhoto}
                  alt={`${c.groomName} & ${c.brideName}`}
                  className="absolute inset-0 w-full h-full object-cover object-top opacity-75"
                />
                <div
                  className="absolute inset-0 pointer-events-none"
                  style={{
                    background: isDark
                      ? 'linear-gradient(180deg, rgba(11,10,9,0.55) 0%, rgba(11,10,9,0.88) 100%)'
                      : 'linear-gradient(180deg, rgba(250,247,242,0.55) 0%, rgba(250,247,242,0.94) 100%)',
                  }}
                />
              </>
            )
          )}

          {renderHeroFrameDecor()}

          <div className="relative z-20 flex items-center justify-between gap-2 em-splash-down em-sd-1">
            <span className="text-[10px] tracking-[0.22em] uppercase" style={{ color: primary }}>
              {kickers.heroKicker}
            </span>
            {customTheme.usesPhotoCarousel && !hidePhotos && slides.length > 1 && (
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => setCarouselPaused((p) => !p)}
                  aria-label={carouselPaused ? 'Putar carousel' : 'Jeda carousel'}
                  className="px-2.5 py-1 rounded-full text-[10px] border backdrop-blur-md inline-flex items-center gap-1"
                  style={{ borderColor: `${primary}66`, backgroundColor: 'rgba(0,0,0,0.45)', color: '#FAF6EE' }}
                >
                  {carouselPaused ? <Play className="w-3 h-3" /> : <Pause className="w-3 h-3" />}
                  <span className="font-mono tabular-nums">
                    {String(slideIdx + 1).padStart(2, '0')}/{String(slides.length).padStart(2, '0')}
                  </span>
                </button>
              </div>
            )}
          </div>

          <div className="relative z-20 mt-auto pt-8 text-center space-y-3">
            <div className="em-splash-zoom em-sd-2">
              {hidePhotos ? (
                <MonogramWreathCrest initials={coupleMonogram} color={primary} displayFont={displayFont} compact />
              ) : (
                <BotanicalHeaderCrown motif={ornament} color={primary} />
              )}
            </div>
            <p className="text-[11px] tracking-[0.22em] uppercase em-splash-down em-sd-3" style={{ color: primary }}>
              {c.coverTagline || 'The Wedding Of'}
            </p>
            <h1
              className="text-4xl sm:text-5xl font-semibold leading-tight em-splash-up em-sd-4"
              style={{
                fontFamily: displayFont,
                color: hasHeroBgPhoto && customTheme.usesPhotoCarousel ? '#FAF6EE' : isDark ? '#FAF6EE' : primary,
              }}
            >
              {c.groomName} <span className="italic font-normal" style={{ color: primary }}>&amp;</span>{' '}
              {c.brideName}
            </h1>
            {splashEventMeta && (
              <p
                className="text-xs em-splash-up em-sd-5"
                style={{ color: hasHeroBgPhoto && customTheme.usesPhotoCarousel ? 'rgba(255,255,255,0.84)' : mutedText }}
              >
                {splashEventMeta}
              </p>
            )}

            {/* Interactive Photo Carousel Controller Strip */}
            {customTheme.usesPhotoCarousel && !hidePhotos && slides.length > 1 && (
              <div className="pt-2 flex items-center justify-center gap-2 overflow-x-auto no-scrollbar em-splash-up em-sd-6">
                <button
                  type="button"
                  onClick={() => setSlideIdx((p) => (p - 1 + slides.length) % slides.length)}
                  aria-label="Slide sebelumnya"
                  className="w-8 h-8 rounded-full border shrink-0 flex items-center justify-center bg-black/45 text-white"
                  style={{ borderColor: `${primary}66` }}
                >
                  <ChevronLeft className="w-4 h-4" />
                </button>
                {slides.map((src, i) => (
                  <button
                    key={`hero-thumb-${i}`}
                    type="button"
                    onClick={() => setSlideIdx(i)}
                    className="w-12 h-9 shrink-0 rounded-md overflow-hidden border transition-all"
                    style={{
                      borderColor: i === slideIdx ? primary : 'rgba(255,255,255,0.25)',
                      opacity: i === slideIdx ? 1 : 0.55,
                    }}
                  >
                    <img src={src} alt="" referrerPolicy="no-referrer" className="w-full h-full object-cover object-top" />
                  </button>
                ))}
                <button
                  type="button"
                  onClick={() => setSlideIdx((p) => (p + 1) % slides.length)}
                  aria-label="Slide berikutnya"
                  className="w-8 h-8 rounded-full border shrink-0 flex items-center justify-center bg-black/45 text-white"
                  style={{ borderColor: `${primary}66` }}
                >
                  <ChevronRight className="w-4 h-4" />
                </button>
              </div>
            )}
          </div>
        </header>

        {/* OPENING QUOTE */}
        {hasSection('couple_intro') && Boolean(c.openingQuote?.trim() || c.invitationHeadline?.trim()) && (
          <section data-ai-sec="couple_intro" className="px-6 py-10 text-center space-y-4">
            <p
              data-em-reveal=""
              className="text-[10px] tracking-[0.24em] uppercase em-from-down em-delay-1"
              style={{ color: primary }}
            >
              {kickers.quoteKicker}
            </p>
            <div
              data-em-reveal=""
              className="p-6 relative em-from-tilt em-delay-2"
              style={getCardStyle()}
            >
              <CornerOrnament motif={ornament} color={primary} position="top-left" subtle />
              <CornerOrnament motif={ornament} color={primary} position="bottom-right" subtle />
              {c.openingQuote?.trim() && (
                <>
                  <p className="text-sm italic leading-relaxed" style={{ fontFamily: displayFont }}>
                    &ldquo;{c.openingQuote}&rdquo;
                  </p>
                  {c.openingQuoteSource?.trim() && (
                    <p className="text-xs font-medium mt-2.5" style={{ color: primary }}>
                      — {c.openingQuoteSource}
                    </p>
                  )}
                </>
              )}
              {c.openingQuote?.trim() && c.invitationHeadline?.trim() && (
                <SectionDivider style={template.decorations.dividerStyle} color={primary} />
              )}
              {c.invitationHeadline?.trim() && (
                <p className="text-xs leading-relaxed" style={{ color: mutedText }}>
                  {c.invitationHeadline}
                </p>
              )}
            </div>
          </section>
        )}

        {/* COUPLE PROFILES (Respects AI-chosen profileStyle!) */}
        {hasSection('profiles') && (
          <section data-ai-sec="profiles" className="px-6 py-10 space-y-6">
            <div className="text-center space-y-1">
              <p
                data-em-reveal=""
                className="text-[10px] tracking-[0.24em] uppercase em-from-down em-delay-1"
                style={{ color: primary }}
              >
                {kickers.coupleKicker}
              </p>
              <h2
                data-em-reveal=""
                className="text-3xl font-semibold em-from-up em-delay-2"
                style={{ fontFamily: displayFont, color: text }}
              >
                {kickers.coupleTitle}
              </h2>
            </div>

            {customTheme.profileStyle === 'editorial-split' ? (
              <div className="space-y-5">
                {people.map((p, idx) => (
                  <div
                    key={p.role}
                    data-em-reveal=""
                    className={`flex items-stretch gap-4 p-4 ${idx === 1 ? 'flex-row-reverse text-right em-from-right' : 'text-left em-from-left'} em-delay-${idx + 1}`}
                    style={getCardStyle()}
                  >
                    {p.photo ? (
                      <div
                        data-em-reveal=""
                        className="w-28 aspect-[3/4] shrink-0 overflow-hidden border em-from-clip em-delay-2"
                        style={{ borderColor: primary, borderRadius: '8px' }}
                      >
                        <SafeImage src={p.photo} alt={p.full} className="w-full h-full object-cover object-top" />
                      </div>
                    ) : (
                      <div
                        className="w-20 h-24 shrink-0 flex items-center justify-center border"
                        style={{
                          borderColor: `${primary}66`,
                          borderRadius: '8px',
                          backgroundColor: `${primary}14`,
                          color: primary,
                          fontFamily: displayFont,
                        }}
                      >
                        <span className="text-3xl font-semibold">{p.initial}</span>
                      </div>
                    )}
                    <div className="flex-1 flex flex-col justify-center min-w-0">
                      <p className="text-[10px] tracking-[0.2em] uppercase" style={{ color: primary }}>{p.role}</p>
                      <h3 className="text-2xl font-semibold mt-1" style={{ fontFamily: displayFont }}>{p.full}</h3>
                      {p.parents && <p className="text-[11px] mt-1" style={{ color: mutedText }}>{p.parents}</p>}
                      {p.bio && <p className="text-xs mt-1.5 leading-relaxed" style={{ color: mutedText }}>{p.bio}</p>}
                      {p.ig && (
                        <a href={p.ig.url} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1 mt-2 text-[11px]" style={{ color: primary }}>
                          <Instagram className="w-3 h-3" /> {p.ig.handle}
                        </a>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            ) : customTheme.profileStyle === 'overlap-showcase' ? (
              <div className="space-y-6">
                {people.map((p, idx) => (
                  <div key={p.role} className="relative max-w-sm mx-auto">
                    {p.photo && (
                      <div data-em-reveal="" className={`relative mx-2 ${idx === 0 ? 'em-from-clip' : 'em-from-zoom'} em-delay-1`}>
                        <div
                          className={`absolute inset-0 border pointer-events-none ${idx === 0 ? 'translate-x-2 translate-y-2' : '-translate-x-2 translate-y-2'}`}
                          style={{ borderColor: primary, borderRadius: '14px' }}
                        />
                        <div className="relative aspect-[4/3] overflow-hidden border" style={{ borderColor: border, borderRadius: '14px' }}>
                          <SafeImage src={p.photo} alt={p.full} className="w-full h-full object-cover object-top" />
                        </div>
                      </div>
                    )}
                    <div
                      data-em-reveal=""
                      className={`relative z-10 ${p.photo ? '-mt-6 mx-4' : 'mx-0'} p-4 text-center shadow-lg ${idx === 0 ? 'em-from-left' : 'em-from-right'} em-delay-2`}
                      style={getCardStyle()}
                    >
                      {!p.photo && (
                        <div
                          className="w-14 h-14 mx-auto mb-2.5 rounded-full border flex items-center justify-center text-xl font-semibold"
                          style={{ borderColor: `${primary}88`, backgroundColor: `${primary}14`, color: primary, fontFamily: displayFont }}
                        >
                          {p.initial}
                        </div>
                      )}
                      <p className="text-[10px] tracking-[0.2em] uppercase" style={{ color: primary }}>{p.role}</p>
                      <h3 className="text-xl font-semibold mt-0.5" style={{ fontFamily: displayFont }}>{p.full}</h3>
                      {p.parents && <p className="text-[11px] mt-1" style={{ color: mutedText }}>{p.parents}</p>}
                      {p.bio && <p className="text-xs mt-1.5 leading-relaxed" style={{ color: mutedText }}>{p.bio}</p>}
                      {p.ig && (
                        <a href={p.ig.url} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1 mt-2 text-[11px]" style={{ color: primary }}>
                          <Instagram className="w-3 h-3" /> {p.ig.handle}
                        </a>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                {people.map((p, idx) => {
                  const isArchProfile = customTheme.profileStyle === 'arch-sanctuary';
                  const isFullPhoto = customTheme.profileStyle === 'full-photo-card';
                  const isDiamond = customTheme.profileStyle === 'diamond-crest';
                  if (isFullPhoto) {
                    return (
                      <div
                        key={p.role}
                        data-em-reveal=""
                        className={`relative ${p.photo ? 'min-h-[380px] justify-end text-left' : 'min-h-[210px] justify-center text-center'} overflow-hidden border flex flex-col em-from-clip em-delay-${idx + 1}`}
                        style={{
                          borderColor: primary,
                          borderRadius: cardRadius,
                          backgroundColor: p.photo ? undefined : surface,
                        }}
                      >
                        {p.photo ? (
                          <>
                            <SafeImage src={p.photo} alt={p.full} className="absolute inset-0 w-full h-full object-cover object-top" />
                            <div
                              className="absolute inset-0 pointer-events-none"
                              style={{ background: 'linear-gradient(180deg, rgba(14,12,10,0) 42%, rgba(14,12,10,0.88) 100%)' }}
                            />
                          </>
                        ) : null}
                        <div className={`relative z-10 p-5 ${p.photo ? 'text-[#FAF6EE]' : ''}`} style={p.photo ? undefined : { color: text }}>
                          {!p.photo && (
                            <div
                              className="w-16 h-16 mx-auto mb-3 rounded-full border flex items-center justify-center text-2xl font-semibold"
                              style={{ borderColor: primary, backgroundColor: `${primary}14`, color: primary, fontFamily: displayFont }}
                            >
                              {p.initial}
                            </div>
                          )}
                          <p className="text-[10px] tracking-[0.2em] uppercase" style={{ color: primary }}>{p.role}</p>
                          <h3 className={`text-xl font-semibold mt-0.5 ${p.photo ? 'text-white' : ''}`} style={{ fontFamily: displayFont }}>{p.full}</h3>
                          {p.parents && (
                            <p className={`text-[11px] mt-0.5 ${p.photo ? 'text-white/80' : ''}`} style={p.photo ? undefined : { color: mutedText }}>
                              {p.parents}
                            </p>
                          )}
                        </div>
                      </div>
                    );
                  }
                  return (
                    <div
                      key={p.role}
                      data-em-reveal=""
                      className={`p-5 text-center ${idx === 0 ? 'em-from-left' : 'em-from-right'} em-delay-${idx + 1}`}
                      style={getCardStyle({
                        borderRadius: isArchProfile ? '140px 140px 20px 20px' : cardRadius,
                      })}
                    >
                      <div
                        data-em-reveal=""
                        className={`${p.photo ? 'w-28 h-36' : 'w-20 h-20'} mx-auto mb-3.5 overflow-hidden border-2 p-1 em-from-zoom em-delay-2 flex items-center justify-center`}
                        style={{
                          borderColor: primary,
                          borderRadius: isArchProfile ? '999px 999px 14px 14px' : isDiamond ? '12px' : '999px',
                          backgroundColor: p.photo ? undefined : `${primary}14`,
                          clipPath: isDiamond ? 'polygon(20% 0%, 80% 0%, 100% 20%, 100% 80%, 80% 100%, 20% 100%, 0% 80%, 0% 20%)' : undefined,
                        }}
                      >
                        {p.photo ? (
                          <SafeImage src={p.photo} alt={p.full} className="w-full h-full object-cover object-top rounded-[inherit]" />
                        ) : (
                          <span className="text-2xl font-semibold" style={{ fontFamily: displayFont, color: primary }}>
                            {p.initial}
                          </span>
                        )}
                      </div>
                      <p className="text-[10px] tracking-[0.2em] uppercase" style={{ color: primary }}>{p.role}</p>
                      <h3 className="text-xl font-semibold mt-1" style={{ fontFamily: displayFont }}>{p.full}</h3>
                      {p.parents && <p className="text-[11px] mt-1" style={{ color: mutedText }}>{p.parents}</p>}
                      {p.bio && <p className="text-xs mt-1.5 leading-relaxed" style={{ color: mutedText }}>{p.bio}</p>}
                      {p.ig && (
                        <a href={p.ig.url} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1 mt-2 text-[11px]" style={{ color: primary }}>
                          <Instagram className="w-3 h-3" /> {p.ig.handle}
                        </a>
                      )}
                    </div>
                  );
                })}
              </div>
            )}
          </section>
        )}

        {/* COUNTDOWN */}
        {hasSection('countdown') && (
          <section data-ai-sec="countdown" className="px-6 py-8">
            <div data-em-reveal="" className="p-6 text-center space-y-4 relative overflow-hidden em-from-tilt em-delay-1" style={getCardStyle()}>
              <p className="text-[10px] tracking-[0.24em] uppercase" style={{ color: primary }}>
                Menuju Hari Bahagia
              </p>
              <div className="grid grid-cols-4 gap-2.5 max-w-md mx-auto">
                {[
                  { label: 'Hari', val: countdown.days },
                  { label: 'Jam', val: countdown.hours },
                  { label: 'Menit', val: countdown.minutes },
                  { label: 'Detik', val: countdown.seconds },
                ].map((u, idx) => (
                  <div
                    key={u.label}
                    data-em-reveal=""
                    className={`py-3 px-2 border em-from-up em-delay-${idx + 2}`}
                    style={{
                      borderColor: `${primary}55`,
                      backgroundColor: isDark ? 'rgba(0,0,0,0.3)' : 'rgba(255,255,255,0.65)',
                      borderRadius:
                        customTheme.countdownStyle === 'arch-capsule' ? '999px 999px 12px 12px' : '12px',
                    }}
                  >
                    <p className="text-2xl font-semibold tabular-nums" style={{ fontFamily: displayFont, color: primary }}>
                      {String(u.val).padStart(2, '0')}
                    </p>
                    <p className="text-[10px] mt-0.5" style={{ color: mutedText }}>{u.label}</p>
                  </div>
                ))}
              </div>
            </div>
          </section>
        )}

        {/* EVENTS: CEREMONY & RECEPTION */}
        {(hasSection('ceremony') || hasReception) && (
          <section data-ai-sec="ceremony" className="px-6 py-10 space-y-5">
            <div className="text-center space-y-1">
              <p data-em-reveal="" className="text-[10px] tracking-[0.24em] uppercase em-from-down em-delay-1" style={{ color: primary }}>
                {kickers.eventsKicker}
              </p>
              <h2 data-em-reveal="" className="text-3xl font-semibold em-from-up em-delay-2" style={{ fontFamily: displayFont }}>
                {kickers.eventsTitle}
              </h2>
            </div>

            <div
              className={
                (customTheme.eventStyle === 'gilded-plaque' ||
                  customTheme.eventStyle === 'highland-chapel-card') &&
                hasSection('ceremony') &&
                hasReception
                  ? 'grid grid-cols-1 sm:grid-cols-2 gap-4'
                  : 'grid grid-cols-1 gap-4'
              }
            >
              {[
                hasSection('ceremony')
                  ? {
                      key: 'ceremony',
                      title: c.ceremonyTitle || 'Akad Nikah',
                      date: c.ceremonyDate?.trim() ? formatDateId(c.ceremonyDate) : '',
                      time: c.ceremonyTime?.trim() || '',
                      venue: c.ceremonyVenue?.trim() || '',
                      address: c.ceremonyAddress?.trim() || '',
                    }
                  : null,
                hasReception
                  ? {
                      key: 'reception',
                      title: c.receptionTitle || 'Resepsi Pernikahan',
                      date: (c.receptionDate || c.ceremonyDate)?.trim()
                        ? formatDateId(c.receptionDate || c.ceremonyDate)
                        : '',
                      time: c.receptionTime?.trim() || '',
                      venue: c.receptionVenue?.trim() || '',
                      address: c.receptionAddress?.trim() || '',
                    }
                  : null,
              ]
                .filter((x): x is NonNullable<typeof x> => Boolean(x))
                .map((ev, idx) => {
                  const isLedger =
                    customTheme.eventStyle === 'editorial-ledger' ||
                    customTheme.eventStyle === 'postcard-stamp';
                  return (
                    <div
                      key={ev.key}
                      data-em-reveal=""
                      className={`p-6 space-y-2.5 relative ${
                        isLedger ? 'text-left border-l-4' : 'text-center'
                      } ${idx === 0 ? 'em-from-left' : 'em-from-right'} em-delay-${idx + 1}`}
                      style={getCardStyle({
                        borderRadius:
                          customTheme.eventStyle === 'arched-sanctuary'
                            ? '140px 140px 20px 20px'
                            : isLedger
                              ? '6px'
                              : cardRadius,
                        ...(isLedger ? { borderLeftColor: primary } : {}),
                      })}
                    >
                      <h3 className="text-2xl font-semibold" style={{ fontFamily: displayFont, color: primary }}>
                        {ev.title}
                      </h3>
                      {(ev.date || ev.time) && (
                        <div className="space-y-1 text-xs" style={{ color: text }}>
                          {ev.date && (
                            <p
                              className={`flex items-center gap-1.5 font-medium ${
                                isLedger ? 'justify-start' : 'justify-center'
                              }`}
                            >
                              <Calendar className="w-3.5 h-3.5" style={{ color: primary }} /> {ev.date}
                            </p>
                          )}
                          {ev.time && (
                            <p
                              className={`flex items-center gap-1.5 ${
                                isLedger ? 'justify-start' : 'justify-center'
                              }`}
                              style={{ color: mutedText }}
                            >
                              <Clock className="w-3.5 h-3.5" style={{ color: primary }} /> {ev.time}
                            </p>
                          )}
                        </div>
                      )}
                      {(ev.venue || ev.address) && (
                        <div className="pt-2 border-t text-xs" style={{ borderColor: border }}>
                          {ev.venue && <p className="font-semibold" style={{ color: text }}>{ev.venue}</p>}
                          {ev.address && <p className="mt-0.5 leading-relaxed" style={{ color: mutedText }}>{ev.address}</p>}
                        </div>
                      )}
                    </div>
                  );
                })}
            </div>

            {hasSection('location') && c.mapsUrl && (
              <div data-em-reveal="" className="text-center em-from-zoom em-delay-3">
                <a
                  href={c.mapsUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full text-xs font-semibold shadow-md"
                  style={{ backgroundColor: primary, color: accentText }}
                >
                  <MapPin className="w-3.5 h-3.5" />
                  <span>Buka Petunjuk Arah Google Maps</span>
                </a>
              </div>
            )}
          </section>
        )}

        {/* LOVE STORY */}
        {hasSection('love_story') && storyItems.length > 0 && (
          <section data-ai-sec="love_story" className="px-6 py-10 space-y-5">
            <div className="text-center space-y-1">
              <p data-em-reveal="" className="text-[10px] tracking-[0.24em] uppercase em-from-down em-delay-1" style={{ color: primary }}>
                {kickers.storyKicker}
              </p>
              <h2 data-em-reveal="" className="text-3xl font-semibold em-from-up em-delay-2" style={{ fontFamily: displayFont }}>
                Kisah Cinta Kami
              </h2>
            </div>
            <div
              className={
                customTheme.storyStyle === 'vertical-timeline' ||
                customTheme.storyStyle === 'royal-chronicle'
                  ? 'relative pl-6 space-y-4 border-l ml-2'
                  : 'space-y-3'
              }
              style={
                customTheme.storyStyle === 'vertical-timeline' ||
                customTheme.storyStyle === 'royal-chronicle'
                  ? { borderColor: `${primary}66` }
                  : undefined
              }
            >
              {storyItems.map((item, idx) => {
                const isTimeline =
                  customTheme.storyStyle === 'vertical-timeline' ||
                  customTheme.storyStyle === 'royal-chronicle';
                const isAlternate =
                  customTheme.storyStyle === 'editorial-chapters' ||
                  customTheme.storyStyle === 'photo-magazine';
                return (
                  <div
                    key={item.id || idx}
                    data-em-reveal=""
                    className={`p-5 relative ${
                      isAlternate && idx % 2 === 1 ? 'text-right' : 'text-left'
                    } ${idx % 2 === 0 ? 'em-from-left' : 'em-from-right'} em-delay-${Math.min(idx + 1, 5)}`}
                    style={getCardStyle()}
                  >
                    {isTimeline && (
                      <span
                        className="w-2.5 h-2.5 rounded-full absolute -left-[30px] top-6 border"
                        style={{ backgroundColor: primary, borderColor: bg }}
                      />
                    )}
                    <div
                      className={`flex items-center gap-2 text-[11px] font-mono ${
                        isAlternate && idx % 2 === 1 ? 'justify-end' : ''
                      }`}
                      style={{ color: primary }}
                    >
                      <span>{String(idx + 1).padStart(2, '0')}</span>
                      <span>·</span>
                      <span>{item.year}</span>
                    </div>
                    <h3 className="text-lg font-semibold mt-1" style={{ fontFamily: displayFont }}>
                      {item.title}
                    </h3>
                    <p className="text-xs leading-relaxed mt-1" style={{ color: mutedText }}>
                      {item.description}
                    </p>
                  </div>
                );
              })}
            </div>
          </section>
        )}

        {/* GALLERY */}
        {hasSection('gallery') && slides.length > 0 && (
          <section data-ai-sec="gallery" className="px-6 py-10 space-y-5">
            <div className="text-center space-y-1">
              <p data-em-reveal="" className="text-[10px] tracking-[0.24em] uppercase em-from-down em-delay-1" style={{ color: primary }}>
                {kickers.galleryKicker}
              </p>
              <h2 data-em-reveal="" className="text-3xl font-semibold em-from-up em-delay-2" style={{ fontFamily: displayFont }}>
                Galeri Momen
              </h2>
            </div>
            <div className="grid grid-cols-2 gap-3">
              {slides.map((src, i) => (
                <button
                  key={`ai-gal-${i}`}
                  type="button"
                  onClick={() => setLightboxIdx(i)}
                  data-em-reveal=""
                  className={`overflow-hidden border relative group ${
                    customTheme.galleryStyle === 'masonry-showcase' && i === 0 ? 'col-span-2 aspect-[16/10]' : 'aspect-[3/4]'
                  } ${i === 0 ? 'em-from-clip' : i % 2 === 0 ? 'em-from-card-deal' : 'em-from-zoom'} em-delay-${Math.min((i % 4) + 1, 5)}`}
                  style={{
                    borderColor: `${primary}66`,
                    borderRadius: customTheme.galleryStyle === 'arched-mosaic' ? '999px 999px 14px 14px' : cardRadius,
                  }}
                >
                  <SafeImage
                    src={src}
                    alt={`Galeri ${i + 1}`}
                    className="w-full h-full object-cover object-top transition-transform duration-700 group-hover:scale-105"
                  />
                </button>
              ))}
            </div>
          </section>
        )}

        {/* RSVP & WISHES */}
        {(hasSection('rsvp') || hasSection('guestbook')) && (
          <section data-ai-sec="rsvp" className="px-6 py-10 space-y-5">
            <div className="text-center space-y-1">
              <p data-em-reveal="" className="text-[10px] tracking-[0.24em] uppercase em-from-down em-delay-1" style={{ color: primary }}>
                {kickers.rsvpKicker}
              </p>
              <h2 data-em-reveal="" className="text-3xl font-semibold em-from-up em-delay-2" style={{ fontFamily: displayFont }}>
                RSVP &amp; Ucapan Doa
              </h2>
            </div>

            {hasSection('rsvp') && (
              <form
                onSubmit={handleRsvp}
                data-em-reveal=""
                className="p-5 space-y-3 text-xs em-from-tilt em-delay-1"
                style={getCardStyle()}
              >
                <input
                  type="text"
                  required
                  value={rsvpName}
                  onChange={(e) => setRsvpName(e.target.value)}
                  placeholder="Nama lengkap Anda"
                  className="w-full px-3.5 py-2.5 rounded-xl border outline-none bg-transparent"
                  style={{ borderColor: border, color: text }}
                />
                <div className="grid grid-cols-2 gap-2">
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
                      className="py-2 rounded-xl font-semibold border transition-colors"
                      style={{
                        backgroundColor: rsvpStatus === opt.id ? primary : 'transparent',
                        color: rsvpStatus === opt.id ? accentText : text,
                        borderColor: rsvpStatus === opt.id ? primary : border,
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
                    className="w-full px-3.5 py-2.5 rounded-xl border outline-none bg-transparent tabular-nums"
                    style={{ borderColor: border, color: text }}
                  />
                )}
                <textarea
                  rows={2}
                  value={rsvpMessage}
                  onChange={(e) => setRsvpMessage(e.target.value)}
                  placeholder="Catatan kehadiran (opsional)"
                  className="w-full px-3.5 py-2.5 rounded-xl border outline-none bg-transparent"
                  style={{ borderColor: border, color: text }}
                />
                {rsvpDone && <p className="text-[11px]" style={{ color: primary }}>{rsvpDone}</p>}
                <button
                  type="submit"
                  disabled={rsvpBusy}
                  className="w-full py-2.5 rounded-full font-semibold inline-flex items-center justify-center gap-2"
                  style={{ backgroundColor: primary, color: accentText }}
                >
                  <Send className="w-3.5 h-3.5" />
                  <span>{rsvpBusy ? 'Mengirim...' : 'Kirim Konfirmasi'}</span>
                </button>
              </form>
            )}

            {hasSection('guestbook') && (
              <div className="space-y-3">
                <form
                  onSubmit={handleWish}
                  data-em-reveal=""
                  className="p-5 space-y-3 text-xs em-from-left em-delay-2"
                  style={getCardStyle()}
                >
                  <div className="grid grid-cols-2 gap-2">
                    <input
                      type="text"
                      required
                      value={wishName}
                      onChange={(e) => setWishName(e.target.value)}
                      placeholder="Nama Anda"
                      className="px-3 py-2 rounded-xl border outline-none bg-transparent"
                      style={{ borderColor: border, color: text }}
                    />
                    <input
                      type="text"
                      value={wishRelation}
                      onChange={(e) => setWishRelation(e.target.value)}
                      placeholder="Hubungan / Relasi"
                      className="px-3 py-2 rounded-xl border outline-none bg-transparent"
                      style={{ borderColor: border, color: text }}
                    />
                  </div>
                  <textarea
                    rows={2}
                    required
                    value={wishText}
                    onChange={(e) => setWishText(e.target.value)}
                    placeholder="Tuliskan doa restu untuk kedua mempelai..."
                    className="w-full px-3.5 py-2.5 rounded-xl border outline-none bg-transparent"
                    style={{ borderColor: border, color: text }}
                  />
                  <button
                    type="submit"
                    disabled={wishBusy}
                    className="px-5 py-2 rounded-full font-semibold border"
                    style={{ borderColor: primary, color: primary }}
                  >
                    {wishBusy ? 'Mengirim...' : 'Kirim Ucapan'}
                  </button>
                </form>

                {localWishes.slice(0, 6).map((w, idx) => (
                  <div
                    key={w.id}
                    data-em-reveal=""
                    className={`p-4 text-xs ${idx % 2 === 0 ? 'em-from-up' : 'em-from-right'} em-delay-${Math.min(idx + 1, 5)}`}
                    style={getCardStyle()}
                  >
                    <p className="font-semibold">
                      {w.authorName}
                      {w.relation && <span style={{ color: mutedText }}> · {w.relation}</span>}
                    </p>
                    <p className="mt-1 leading-relaxed" style={{ color: mutedText }}>
                      {w.message}
                    </p>
                  </div>
                ))}
              </div>
            )}
          </section>
        )}

        {/* GIFT ACCOUNTS */}
        {hasSection('gift') && c.giftAccounts && c.giftAccounts.length > 0 && (
          <section data-ai-sec="gift" className="px-6 py-10 space-y-4">
            <div className="text-center space-y-1">
              <p data-em-reveal="" className="text-[10px] tracking-[0.24em] uppercase em-from-down em-delay-1" style={{ color: primary }}>
                {kickers.giftKicker}
              </p>
              <h2 data-em-reveal="" className="text-3xl font-semibold em-from-up em-delay-2" style={{ fontFamily: displayFont }}>
                Hadiah Pernikahan
              </h2>
              {c.giftNote && (
                <p data-em-reveal="" className="text-xs max-w-sm mx-auto em-from-up em-delay-3" style={{ color: mutedText }}>
                  {c.giftNote}
                </p>
              )}
            </div>
            <div className="space-y-3">
              {c.giftAccounts.map((acc, idx) => (
                <div
                  key={acc.id}
                  data-em-reveal=""
                  className={`p-4 flex items-center justify-between gap-3 ${
                    idx % 2 === 0 ? 'em-from-card-deal' : 'em-from-right'
                  } em-delay-${Math.min(idx + 1, 5)}`}
                  style={getCardStyle()}
                >
                  <div className="min-w-0">
                    <p className="text-[11px] font-semibold" style={{ color: primary }}>{acc.bankName}</p>
                    <p className="text-base font-mono font-semibold tabular-nums">{acc.accountNumber}</p>
                    <p className="text-[11px]" style={{ color: mutedText }}>a.n. {acc.accountHolder}</p>
                  </div>
                  <button
                    type="button"
                    onClick={() => copyAccount(acc.id, acc.accountNumber)}
                    className="px-3 py-1.5 rounded-full text-[11px] font-semibold shrink-0 inline-flex items-center gap-1"
                    style={{ backgroundColor: primary, color: accentText }}
                  >
                    {copiedKey === acc.id ? <Check className="w-3 h-3" /> : <Copy className="w-3 h-3" />}
                    <span>{copiedKey === acc.id ? 'Disalin' : 'Salin'}</span>
                  </button>
                </div>
              ))}
            </div>
          </section>
        )}

        {/* CLOSING */}
        {hasSection('closing') && (
          <section data-ai-sec="closing" className="px-6 py-12 text-center space-y-4">
            <div data-em-reveal="" className="em-from-zoom em-delay-1">
              <MonogramWreathCrest initials={coupleMonogram} color={primary} displayFont={displayFont} compact />
            </div>
            {c.closingMessage?.trim() && (
              <p data-em-reveal="" className="text-xs leading-relaxed max-w-sm mx-auto em-from-up em-delay-2" style={{ color: mutedText }}>
                {c.closingMessage}
              </p>
            )}
            <h3 data-em-reveal="" className="text-3xl font-semibold em-from-down em-delay-3" style={{ fontFamily: displayFont, color: primary }}>
              {c.closingSignature || `${c.groomName} & ${c.brideName}`}
            </h3>
            {!(invitation.seo?.whiteLabelEnabled && invitation.seo?.hideWatermark) && (
              <p data-em-reveal="" className="text-[10px] opacity-60 pt-2 em-from-up em-delay-4">Dibuat dengan Undangan Digital e-Moment</p>
            )}
          </section>
        )}
      </div>

      {/* Floating Bottom Navigation Dock */}
      <div
        className={
          mode === 'public'
            ? 'fixed bottom-3 inset-x-3 z-40 flex justify-center pointer-events-none'
            : 'sticky bottom-3 inset-x-3 z-30 flex justify-center pointer-events-none pb-2'
        }
      >
        <div
          className="pointer-events-auto flex items-center gap-1 px-2.5 py-1.5 rounded-full border shadow-xl backdrop-blur-md max-w-full overflow-x-auto no-scrollbar"
          style={{
            backgroundColor: isDark ? 'rgba(18, 16, 13, 0.92)' : 'rgba(255, 253, 249, 0.94)',
            borderColor: `${primary}66`,
            color: text,
          }}
        >
          {customTheme.navStyle === 'floating-orb' ? (
            <>
              <button
                type="button"
                onClick={() => setNavMenuOpen((v) => !v)}
                className="px-3 py-1.5 rounded-full text-[11px] font-medium inline-flex items-center gap-1.5"
                style={{ backgroundColor: primary, color: accentText }}
              >
                <Menu className="w-3.5 h-3.5" />
                <span>Menu Undangan</span>
              </button>
              {navMenuOpen &&
                navTargets.map((n) => (
                  <button
                    key={n.id}
                    type="button"
                    onClick={() => {
                      scrollToSec(n.id);
                      setNavMenuOpen(false);
                    }}
                    className="px-2.5 py-1 text-[11px] rounded-full whitespace-nowrap hover:opacity-80"
                  >
                    {n.label}
                  </button>
                ))}
            </>
          ) : (
            navTargets.map((n) => {
              const Icon = n.icon;
              return (
                <button
                  key={n.id}
                  type="button"
                  onClick={() => scrollToSec(n.id)}
                  className="px-2.5 py-1 rounded-full text-[11px] font-medium inline-flex items-center gap-1 whitespace-nowrap hover:opacity-80"
                >
                  <Icon className="w-3 h-3" style={{ color: primary }} />
                  <span>{n.label}</span>
                </button>
              );
            })
          )}
          {showMusic && (
            <button
              type="button"
              onClick={onToggleAudio}
              aria-label="Putar atau jeda musik"
              className="w-7 h-7 rounded-full flex items-center justify-center shrink-0"
              style={{ backgroundColor: audioPlaying ? primary : `${primary}22`, color: audioPlaying ? accentText : primary }}
            >
              {audioPlaying ? <Volume2 className="w-3.5 h-3.5" /> : <Music className="w-3.5 h-3.5" />}
            </button>
          )}
        </div>
      </div>

      {/* Lightbox */}
      {lightboxIdx !== null && slides[lightboxIdx] && (
        <div
          className="fixed inset-0 z-50 bg-black/92 flex items-center justify-center p-4"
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
          <img
            src={slides[lightboxIdx]}
            alt={`Foto ${lightboxIdx + 1}`}
            referrerPolicy="no-referrer"
            className="max-h-[85vh] max-w-[90vw] object-contain rounded-xl"
            onClick={(e) => e.stopPropagation()}
          />
        </div>
      )}
    </div>
  );
};
