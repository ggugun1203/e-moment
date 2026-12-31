import React, { createContext, useContext, useEffect, useId, useMemo, useRef, useState } from 'react';
import {
  BookOpen,
  Calendar,
  Check,
  ChevronDown,
  Clock,
  Copy,
  Download,
  ExternalLink,
  Gift,
  Heart,
  Home,
  Image as ImageIcon,
  MapPin,
  Maximize2,
  Menu,
  MessageCircle,
  Minimize2,
  Music,
  Pause,
  Play,
  QrCode,
  Send,
  Share2,
  Sparkles,
  Volume2,
  X,
} from 'lucide-react';
import {
  AnimationPreset,
  FontWeightPreset,
  InvitationDoc,
  InvitationSectionConfig,
  SectionBackgroundConfig,
  SectionType,
  TemplateConfig,
  WishDoc,
} from '../../types';
import {
  buildInvitationUrl,
  buildWhatsAppShareUrl,
  generateQrDataUrl,
} from '../../services/apiClient';
import {
  BotanicalHeaderCrown,
  CornerOrnament,
  FallingPetalsOverlay,
  FloatingAmbientParticles,
  isFloralPngMotif,
  MonogramWreathCrest,
  RoamingButterfliesOverlay,
  SafeImage,
  SectionDivider,
} from './TemplateOrnaments';
import {
  FRESH_REF_PALETTES,
  FreshReferenceClosing,
  FreshReferenceCountdown,
  FreshReferenceEventCard,
  FreshReferenceProfiles,
  FreshReferenceQuote,
  FreshReferenceSplash,
  FreshReferenceStory,
  isFreshReferenceVariant,
} from './FreshReferenceLayouts';
import { resolveTemplateBlockDesign } from './TemplateBlockStyles';
import { GENERATED_ASSETS } from '../../lib/assets';
import {
  MISTY_FRAME_GEOMETRY,
  MistyFrameShape,
  getMistyVisualPack,
  isMistyBotanicalVariant,
} from '../../lib/mistyThemes';
import {
  CarouselPhotoExperience,
  CarouselPhotoSplash,
  isCarouselPhotoVariant,
} from './CarouselPhotoTemplates';
import { AiGeneratedThemeRenderer } from './AiGeneratedThemeRenderer';
import { AiCodeThemeFrame } from './AiCodeThemeFrame';
import { AutoScrollControl } from './AutoScrollControl';
import { KoreanRomanceExperience, KoreanRomanceSplash } from './KoreanRomanceTemplate';
import { FullBleedModernExperience, FullBleedModernSplash } from './FullBleedModernTemplate';
import {
  RivieraEditorialExperience,
  RivieraEditorialSplash,
} from './RivieraEditorialTemplate';
import { DarkBohoExperience, DarkBohoSplash } from './DarkBohoTemplate';
import { VelvetChateauExperience, VelvetChateauSplash } from './VelvetChateauTemplate';
import { CeladonPorcelainExperience, CeladonPorcelainSplash } from './CeladonPorcelainTemplate';
import { TerracottaVillaExperience, TerracottaVillaSplash } from './TerracottaVillaTemplate';
import { MidnightCelestialExperience, MidnightCelestialSplash } from './MidnightCelestialTemplate';
import { WeddingAudioController } from '../../lib/musicLibrary';
import { formatParentLine, resolveCouplePortraits } from '../../lib/couplePortraits';
import { ScrollRevealItem } from './ScrollRevealItem';

interface InvitationRendererProps {
  invitation: InvitationDoc;
  template: TemplateConfig;
  guestName?: string;
  mode?: 'preview' | 'public';
  wishes?: WishDoc[];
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
  startOpened?: boolean;
  onOpenedChange?: (opened: boolean) => void;
}

/** Unified wedding background music hook supporting curated library tracks and custom uploaded/URL audio */
function useWeddingAudio(music?: InvitationDoc['music']) {
  const controllerRef = useRef<WeddingAudioController | null>(null);
  const [playing, setPlaying] = useState(false);

  if (!controllerRef.current) {
    controllerRef.current = new WeddingAudioController((next) => setPlaying(next));
  }

  const musicConfigRef = useRef(music);
  musicConfigRef.current = music;

  const stop = () => {
    controllerRef.current?.stop();
  };

  const start = () => {
    const cfg = musicConfigRef.current;
    controllerRef.current?.start({
      trackId: cfg?.trackId,
      trackTitle: cfg?.trackTitle,
      sourceType: cfg?.sourceType,
      audioUrl: cfg?.audioUrl,
    });
  };

  // Switch live track seamlessly if user changes track/source while playing
  const trackKey = `${music?.sourceType || 'library'}|${music?.trackId || ''}|${music?.trackTitle || ''}|${music?.audioUrl || ''}`;
  useEffect(() => {
    if (controllerRef.current?.isPlaying()) {
      start();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [trackKey]);

  useEffect(() => () => controllerRef.current?.stop(), []);

  return {
    playing,
    toggle: () => (playing ? stop() : start()),
    start,
    stop,
  };
}

const FONT_WEIGHT_MAP: Record<FontWeightPreset, number> = {
  light: 300,
  normal: 400,
  medium: 500,
  semibold: 600,
  bold: 700,
};

function useCountdown(isoDate: string) {
  const compute = () => {
    const target = new Date(isoDate).getTime();
    const diff = Math.max(0, target - Date.now());
    return {
      days: Math.floor(diff / (1000 * 60 * 60 * 24)),
      hours: Math.floor((diff / (1000 * 60 * 60)) % 24),
      minutes: Math.floor((diff / (1000 * 60)) % 60),
      seconds: Math.floor((diff / 1000) % 60),
    };
  };
  const [timeLeft, setTimeLeft] = useState(compute);
  useEffect(() => {
    const id = window.setInterval(() => setTimeLeft(compute()), 1000);
    return () => window.clearInterval(id);
  }, [isoDate]);
  return timeLeft;
}

/**
 * Polymorphic botanical frame supporting 4 distinct architectural silhouettes:
 * - ogee (Misty Sage Highland): pointed Moorish-botanical scalloped ogee
 * - sakura-arch (Sakura Mist Garden): soft cathedral blossom dome arch with petal finials
 * - azure-chamfer (Azure Hydrangea Mist): Regency concave-corner octagon with corner diamonds
 * - lavender-oval (Lavender Valley Mist): French Provence château oval cartouche with beaded outer rim
 */
const OgeeMedallionFrame: React.FC<{
  className?: string;
  strokeColor?: string;
  doubleLine?: boolean;
  frameShape?: MistyFrameShape;
  children: React.ReactNode;
}> = ({
  className = '',
  strokeColor = 'rgba(255,255,255,0.88)',
  doubleLine = true,
  frameShape = 'ogee',
  children,
}) => {
  const rawId = useId();
  const clipId = `botanical-frame-${rawId.replace(/:/g, '')}`;
  const geom = MISTY_FRAME_GEOMETRY[frameShape] || MISTY_FRAME_GEOMETRY.ogee;
  return (
    <div className={`relative ${className}`}>
      <svg className="absolute w-0 h-0 pointer-events-none" aria-hidden="true">
        <defs>
          <clipPath id={clipId} clipPathUnits="objectBoundingBox">
            <path d={geom.unitPath} />
          </clipPath>
        </defs>
      </svg>
      <div
        className="relative w-full h-full overflow-hidden"
        style={{ clipPath: `url(#${clipId})`, WebkitClipPath: `url(#${clipId})` }}
      >
        {children}
      </div>
      <svg
        viewBox="0 0 100 100"
        preserveAspectRatio="none"
        className="absolute inset-0 w-full h-full pointer-events-none select-none z-20"
        aria-hidden="true"
      >
        <path
          d={geom.svgPath}
          fill="none"
          stroke={strokeColor}
          strokeWidth={geom.dashedOuter ? '1' : '0.95'}
          strokeDasharray={geom.dashedOuter ? '2.2 1.8' : undefined}
          vectorEffect="non-scaling-stroke"
        />
        {doubleLine && (
          <g
            transform={`translate(50 50) scale(${geom.innerScaleX} ${geom.innerScaleY}) translate(-50 -50)`}
          >
            <path
              d={geom.svgPath}
              fill="none"
              stroke={strokeColor}
              strokeOpacity="0.68"
              strokeWidth="0.7"
              vectorEffect="non-scaling-stroke"
            />
          </g>
        )}
        {geom.accentStyle === 'sakura-apex' && (
          <>
            <path d="M50 4.2 L52.4 7 L50 9.8 L47.6 7 Z" fill={strokeColor} fillOpacity="0.92" />
            <path d="M50 90.2 L52.4 93 L50 95.8 L47.6 93 Z" fill={strokeColor} fillOpacity="0.92" />
          </>
        )}
        {geom.accentStyle === 'azure-diamonds' && (
          <>
            <path d="M13 10.5 L15.4 13 L13 15.4 L10.6 13 Z" fill={strokeColor} fillOpacity="0.92" />
            <path d="M87 10.5 L89.4 13 L87 15.4 L84.6 13 Z" fill={strokeColor} fillOpacity="0.92" />
            <path d="M13 84.6 L15.4 87 L13 89.4 L10.6 87 Z" fill={strokeColor} fillOpacity="0.92" />
            <path d="M87 84.6 L89.4 87 L87 89.4 L84.6 87 Z" fill={strokeColor} fillOpacity="0.92" />
          </>
        )}
        {geom.accentStyle === 'lavender-beads' && (
          <>
            <circle cx="50" cy="6.2" r="1.4" fill={strokeColor} fillOpacity="0.9" />
            <circle cx="50" cy="93.8" r="1.4" fill={strokeColor} fillOpacity="0.9" />
            <circle cx="9.2" cy="50" r="1.1" fill={strokeColor} fillOpacity="0.7" />
            <circle cx="90.8" cy="50" r="1.1" fill={strokeColor} fillOpacity="0.7" />
          </>
        )}
        {geom.accentStyle === 'autumn-finial' && (
          <>
            <path d="M50 4.5 L53 8.8 L50 13.1 L47 8.8 Z" fill={strokeColor} fillOpacity="0.9" />
            <line x1="36" y1="93.2" x2="64" y2="93.2" stroke={strokeColor} strokeOpacity="0.75" strokeWidth="0.7" vectorEffect="non-scaling-stroke" />
          </>
        )}
        {geom.accentStyle === 'oasis-stars' && (
          <>
            <circle cx="50" cy="5.8" r="1.6" fill={strokeColor} fillOpacity="0.92" />
            <circle cx="17.5" cy="92.2" r="1.2" fill={strokeColor} fillOpacity="0.82" />
            <circle cx="82.5" cy="92.2" r="1.2" fill={strokeColor} fillOpacity="0.82" />
          </>
        )}
        {geom.accentStyle === 'terrace-petals' && (
          <>
            <path d="M50 3.8 Q53 7.5 50 11 Q47 7.5 50 3.8 Z" fill={strokeColor} fillOpacity="0.92" />
            <path d="M44 9.5 Q47 10.6 49 12.2" fill="none" stroke={strokeColor} strokeOpacity="0.78" strokeWidth="0.7" vectorEffect="non-scaling-stroke" />
            <path d="M56 9.5 Q53 10.6 51 12.2" fill="none" stroke={strokeColor} strokeOpacity="0.78" strokeWidth="0.7" vectorEffect="non-scaling-stroke" />
          </>
        )}
        {geom.accentStyle === 'fjord-chevrons' && (
          <>
            <path d="M44 8.5 L50 5.2 L56 8.5" fill="none" stroke={strokeColor} strokeOpacity="0.92" strokeWidth="0.8" vectorEffect="non-scaling-stroke" />
            <path d="M44 91.5 L50 94.8 L56 91.5" fill="none" stroke={strokeColor} strokeOpacity="0.92" strokeWidth="0.8" vectorEffect="non-scaling-stroke" />
          </>
        )}
        {geom.accentStyle === 'alpine-rosette' && (
          <>
            <circle cx="50" cy="6.4" r="1.5" fill={strokeColor} fillOpacity="0.92" />
            <circle cx="44.5" cy="7.4" r="0.85" fill={strokeColor} fillOpacity="0.75" />
            <circle cx="55.5" cy="7.4" r="0.85" fill={strokeColor} fillOpacity="0.75" />
            <circle cx="50" cy="93.6" r="1.5" fill={strokeColor} fillOpacity="0.92" />
          </>
        )}
      </svg>
    </div>
  );
};

/** Detect nearest vertical scroll container (for preview phone/desktop frames) or fallback to window */
function findScrollParent(el: HTMLElement | null): HTMLElement | null {
  if (!el) return null;
  const doc = el.ownerDocument || document;
  const win = doc.defaultView || window;
  let node = el.parentElement;
  while (node && node !== doc.body && node !== doc.documentElement) {
    const { overflowY } = win.getComputedStyle(node);
    if (
      (overflowY === 'auto' || overflowY === 'scroll') &&
      node.scrollHeight > node.clientHeight + 4
    ) {
      return node;
    }
    node = node.parentElement;
  }
  return null;
}

const SEAMLESS_EXCLUDED_VARIANTS = new Set<string>([
  'dark-boho',
  'velvet-burgundy',
  'porcelain-celadon',
  'terracotta-desert',
  'midnight-celestial',
  'riviera-editorial',
  'fullbleed-modern',
  'korean-romance',
  'carousel-cinema-noir',
  'carousel-polaroid-story',
  'carousel-editorial-vogue',
  'carousel-3d-coverflow',
  'carousel-atelier-arch',
  'misty-sage-highland',
  'misty-sakura-garden',
  'misty-azure-hydrangea',
  'misty-lavender-valley',
  'misty-amber-autumn',
  'misty-terracotta-oasis',
  'misty-emerald-terrace',
  'misty-glacier-fjord',
  'misty-twilight-alpine',
  'sand-botanical',
  'batak-ulos-ribbon',
  'sage-watercolor-deck',
  'noir-aysha-spotlight',
  'ivory-lantern-arch',
  'phinisi-blush-ribbon',
]);

const SEAMLESS_AIRY_SECTIONS = new Set<string>([
  'couple_intro',
  'parents',
  'countdown',
  'reception',
  'gallery',
  'maps',
  'rsvp',
  'wishes',
  'gift',
  'whatsapp_share',
]);

const SEAMLESS_SECTION_FLIP: Record<string, string> = {
  parents: 'scale-x-[-1]',
  countdown: 'scale-x-[-1] scale-y-[-1]',
  ceremony: 'scale-x-[-1]',
  reception: 'scale-y-[-1]',
  gallery: 'scale-x-[-1]',
  location: 'scale-x-[-1]',
  maps: 'scale-y-[-1]',
  rsvp: 'scale-x-[-1]',
  guestbook: 'scale-x-[-1]',
  gift: 'scale-x-[-1] scale-y-[-1]',
  whatsapp_share: 'scale-x-[-1]',
};

function hexToRgbTuple(hex?: string, fallback: [number, number, number] = [252, 248, 238]): [number, number, number] {
  const clean = (hex || '').trim().replace(/^#/, '');
  if (/^[0-9a-f]{3}$/i.test(clean)) {
    return [
      parseInt(clean[0] + clean[0], 16),
      parseInt(clean[1] + clean[1], 16),
      parseInt(clean[2] + clean[2], 16),
    ];
  }
  if (/^[0-9a-f]{6}$/i.test(clean)) {
    return [
      parseInt(clean.slice(0, 2), 16),
      parseInt(clean.slice(2, 4), 16),
      parseInt(clean.slice(4, 6), 16),
    ];
  }
  return fallback;
}

const SeamlessSectionContext = createContext<{
  active: boolean;
  templateBgUrl?: string;
  isDark: boolean;
}>({ active: false, isDark: false });

/** Silky center-triggered scroll reveal wrapper with optional full-bleed photo backdrop */
const ScrollRevealSection: React.FC<{
  preset: AnimationPreset;
  sectionId?: string;
  className?: string;
  style?: React.CSSProperties;
  backdrop?: SectionBackgroundConfig;
  themeBgColor?: string;
  children: React.ReactNode;
}> = ({ preset, sectionId, className = '', style, backdrop, themeBgColor, children }) => {
  const seamlessCtx = useContext(SeamlessSectionContext);
  const ref = useRef<HTMLDivElement | null>(null);
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    setVisible(false);
    const el = ref.current;
    if (!el || typeof IntersectionObserver === 'undefined') {
      setVisible(true);
      return;
    }

    if (window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) {
      setVisible(true);
      return;
    }

    const scrollRoot = findScrollParent(el);

    const checkPosition = () => {
      const rect = el.getBoundingClientRect();
      if (scrollRoot) {
        const rootRect = scrollRoot.getBoundingClientRect();
        // Trigger smoothly once section enters 78% viewport height so stacked cards wait cleanly until scrolled in
        const triggerLine = rootRect.top + rootRect.height * 0.78;
        const nearBottom =
          scrollRoot.scrollTop + scrollRoot.clientHeight >= scrollRoot.scrollHeight - 48;
        if (rect.top <= triggerLine || nearBottom) {
          setVisible(true);
          return true;
        }
      } else {
        const triggerLine = window.innerHeight * 0.78;
        const nearBottom =
          window.scrollY + window.innerHeight >= document.documentElement.scrollHeight - 48;
        if (rect.top <= triggerLine || nearBottom) {
          setVisible(true);
          return true;
        }
      }
      return false;
    };

    // Viewport observer triggers per-element entrances smoothly as the section scrolls into view
    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            setVisible(true);
            observer.disconnect();
          }
        });
      },
      {
        root: scrollRoot,
        rootMargin: '0px 0px -16% 0px',
        threshold: 0.05,
      }
    );

    observer.observe(el);

    const onScroll = () => {
      if (checkPosition()) {
        observer.disconnect();
        scrollTarget.removeEventListener('scroll', onScroll);
      }
    };
    const scrollTarget: HTMLElement | Window = scrollRoot || window;
    scrollTarget.addEventListener('scroll', onScroll, { passive: true });

    const initTimer = window.setTimeout(() => {
      if (checkPosition()) {
        observer.disconnect();
        scrollTarget.removeEventListener('scroll', onScroll);
      }
    }, 120);

    return () => {
      observer.disconnect();
      scrollTarget.removeEventListener('scroll', onScroll);
      window.clearTimeout(initTimer);
    };
  }, [preset]);

  const hasPhotoBackdrop = Boolean(backdrop?.imageUrl?.trim());
  const overlayOpacity = Math.min(0.92, Math.max(0.1, backdrop?.overlayOpacity ?? 0.55));
  const blurPx = backdrop?.blurPx ?? 0;

  const isSunflowerSectionBg =
    hasPhotoBackdrop &&
    (backdrop?.imageUrl === GENERATED_ASSETS.gardenSunflowerMeadowSection ||
      backdrop?.imageUrl === GENERATED_ASSETS.gardenSunflowerClosing ||
      backdrop?.imageUrl === GENERATED_ASSETS.gardenSunflowerWash);

  const isAutoTemplateSeamless =
    hasPhotoBackdrop &&
    !isSunflowerSectionBg &&
    seamlessCtx.active &&
    Boolean(seamlessCtx.templateBgUrl) &&
    backdrop?.imageUrl === seamlessCtx.templateBgUrl;

  const isAnySeamlessBg = isSunflowerSectionBg || isAutoTemplateSeamless;

  const scrimStyle: React.CSSProperties | undefined = hasPhotoBackdrop
    ? isSunflowerSectionBg
      ? sectionId === 'closing'
        ? {
            background:
              'linear-gradient(180deg, #FCF8EE 0%, rgba(252,248,238,0.72) 12%, rgba(252,248,238,0.14) 28%, rgba(252,248,238,0.06) 65%, rgba(252,248,238,0.02) 100%)',
          }
        : {
            background:
              'linear-gradient(180deg, #FCF8EE 0%, rgba(252,248,238,0.78) 11%, rgba(252,248,238,0.16) 26%, rgba(252,248,238,0.06) 50%, rgba(252,248,238,0.16) 74%, rgba(252,248,238,0.78) 89%, #FCF8EE 100%)',
          }
      : isAutoTemplateSeamless
        ? (() => {
            const [r, g, b] = hexToRgbTuple(
              themeBgColor,
              seamlessCtx.isDark ? [18, 16, 14] : [252, 248, 238]
            );
            const isAiry = Boolean(sectionId && SEAMLESS_AIRY_SECTIONS.has(sectionId));
            const centerAlpha = seamlessCtx.isDark
              ? isAiry
                ? 0.7
                : 0.48
              : isAiry
                ? 0.62
                : 0.28;
            const shoulderAlpha = Math.min(0.92, centerAlpha + 0.2);
            const edgeFade = Math.min(0.94, Math.max(0.76, centerAlpha + 0.34));
            if (sectionId === 'closing') {
              return {
                background: `linear-gradient(180deg, rgb(${r},${g},${b}) 0%, rgba(${r},${g},${b},${edgeFade}) 12%, rgba(${r},${g},${b},${centerAlpha + 0.06}) 28%, rgba(${r},${g},${b},${Math.max(0.18, centerAlpha - 0.08)}) 65%, rgba(${r},${g},${b},${Math.max(0.12, centerAlpha - 0.14)}) 100%)`,
              };
            }
            return {
              background: `linear-gradient(180deg, rgb(${r},${g},${b}) 0%, rgba(${r},${g},${b},${edgeFade}) 11%, rgba(${r},${g},${b},${shoulderAlpha}) 24%, rgba(${r},${g},${b},${centerAlpha}) 50%, rgba(${r},${g},${b},${shoulderAlpha}) 76%, rgba(${r},${g},${b},${edgeFade}) 89%, rgb(${r},${g},${b}) 100%)`,
            };
          })()
        : backdrop?.overlayTone === 'light'
          ? {
              background: `linear-gradient(180deg, rgba(255,252,247,${Math.max(0.12, overlayOpacity - 0.14)}) 0%, rgba(255,252,247,${overlayOpacity}) 55%, rgba(255,252,247,${Math.min(0.95, overlayOpacity + 0.1)}) 100%)`,
            }
          : backdrop?.overlayTone === 'theme'
            ? {
                backgroundColor: themeBgColor || '#1C1815',
                opacity: overlayOpacity,
              }
            : {
                background: `linear-gradient(180deg, rgba(16,13,11,${Math.max(0.1, overlayOpacity - 0.22)}) 0%, rgba(16,13,11,${overlayOpacity}) 58%, rgba(16,13,11,${Math.min(0.92, overlayOpacity + 0.12)}) 100%)`,
              }
    : undefined;

  return (
    <div
      ref={ref}
      data-section-id={sectionId}
      style={{
        contentVisibility: sectionId === 'splash' || hasPhotoBackdrop ? undefined : 'auto',
        containIntrinsicSize: sectionId === 'splash' || hasPhotoBackdrop ? undefined : 'auto 480px',
        ...style,
      }}
      className={`reveal-block reveal-mode-${preset} overflow-x-clip ${
        visible ? 'reveal-block-visible' : 'reveal-block-pending'
      } ${hasPhotoBackdrop ? 'relative overflow-hidden' : ''} ${className}`}
    >
      {hasPhotoBackdrop && backdrop?.imageUrl && (() => {
        const isSunflowerBottomBg =
          backdrop.imageUrl === GENERATED_ASSETS.gardenSunflowerMeadowSection ||
          backdrop.imageUrl === GENERATED_ASSETS.gardenSunflowerClosing;
        const isSunflowerWashBg = backdrop.imageUrl === GENERATED_ASSETS.gardenSunflowerWash;
        const posClass = isSunflowerBottomBg
          ? 'object-bottom'
          : isSunflowerWashBg || isAutoTemplateSeamless
            ? 'object-center'
            : 'object-top';
        const motionClass = isAnySeamlessBg ? 'em-sunflower-backdrop' : '';
        const flipClass = isAnySeamlessBg && sectionId ? SEAMLESS_SECTION_FLIP[sectionId] || '' : '';
        return (
          <div className="absolute inset-0 pointer-events-none select-none overflow-hidden">
            <div className={`w-full h-full ${flipClass}`}>
              <SafeImage
                src={backdrop.imageUrl}
                alt="Latar foto bagian undangan"
                className={`w-full h-full object-cover ${posClass} scale-105 ${motionClass}`}
                style={blurPx > 0 ? { filter: `blur(${blurPx}px)` } : undefined}
              />
            </div>
            <div className="absolute inset-0" style={scrimStyle} />
          </div>
        );
      })()}
      {hasPhotoBackdrop ? <div className="relative z-10">{children}</div> : children}
    </div>
  );
};

const EMPTY_WISHES: WishDoc[] = [];

function resolveSafeBrandUrl(raw?: string): string | null {
  const trimmed = (raw || '').trim();
  if (!trimmed) return null;
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol === 'https:' || parsed.protocol === 'http:') {
      return parsed.toString();
    }
  } catch {
    return null;
  }
  return null;
}

export const InvitationRenderer: React.FC<InvitationRendererProps> = ({
  invitation,
  template,
  guestName,
  mode = 'preview',
  wishes = EMPTY_WISHES,
  onSubmitRsvp,
  onSubmitWish,
  startOpened = false,
  onOpenedChange,
}) => {
  const overrides = invitation.styleOverrides || {};
  const isFreshAi = Boolean(overrides.freshAiMode);
  const isCarouselTemplate = isCarouselPhotoVariant(template.layout.heroVariant);
  const isKoreanRomanceTemplate = template.layout.heroVariant === 'korean-romance';
  const isFullBleedModernTemplate = template.layout.heroVariant === 'fullbleed-modern';
  const isRivieraEditorialTemplate = template.layout.heroVariant === 'riviera-editorial';
  const isDarkBohoTemplate = template.layout.heroVariant === 'dark-boho';
  const isVelvetBurgundyTemplate = template.layout.heroVariant === 'velvet-burgundy';
  const isPorcelainCeladonTemplate = template.layout.heroVariant === 'porcelain-celadon';
  const isTerracottaDesertTemplate = template.layout.heroVariant === 'terracotta-desert';
  const isMidnightCelestialTemplate = template.layout.heroVariant === 'midnight-celestial';
  const isSunflowerMeadow = template.id === 'tpl-garden-sunflower-meadow';
  const isSeamlessTheme =
    !isFreshAi && !SEAMLESS_EXCLUDED_VARIANTS.has(template.layout.heroVariant);
  const templateAutoBgUrl =
    isSeamlessTheme && !isSunflowerMeadow && template.background?.imageUrl?.trim()
      ? template.background.imageUrl.trim()
      : undefined;
  const hideRedundantCornerPngs =
    isSunflowerMeadow ||
    (isSeamlessTheme &&
      Boolean(templateAutoBgUrl) &&
      (template.id.startsWith('tpl-garden-') ||
        template.id.startsWith('tpl-botanical-') ||
        template.id.startsWith('tpl-floral-')));
  const effectiveHeroVariant =
    isFreshAi &&
    !isCarouselTemplate &&
    !isKoreanRomanceTemplate &&
    !isFullBleedModernTemplate &&
    !isRivieraEditorialTemplate &&
    !isDarkBohoTemplate &&
    !isVelvetBurgundyTemplate &&
    !isPorcelainCeladonTemplate &&
    !isTerracottaDesertTemplate &&
    !isMidnightCelestialTemplate
      ? overrides.ornamentMotif === 'minimal-line' || overrides.ornamentMotif === 'editorial-rule'
        ? 'minimal-monogram'
        : 'framed-arch'
      : template.layout.heroVariant;

  const bgHex = overrides.backgroundColor || template.theme.background;
  const computedDark = (() => {
    const m = bgHex?.trim().match(/^#([0-9a-f]{2})([0-9a-f]{2})([0-9a-f]{2})$/i);
    if (!m) return null;
    const lum =
      (0.299 * parseInt(m[1], 16) + 0.587 * parseInt(m[2], 16) + 0.114 * parseInt(m[3], 16)) / 255;
    return lum < 0.48;
  })();
  const effectiveIsDark = isFreshAi ? (computedDark ?? template.theme.isDark) : template.theme.isDark;
  const primaryColor = overrides.primaryColor || template.theme.primary;
  const [bgR, bgG, bgB] = hexToRgbTuple(bgHex, effectiveIsDark ? [18, 16, 14] : [252, 248, 238]);
  const [primR, primG, primB] = hexToRgbTuple(primaryColor, [199, 138, 44]);
  const softBorderColor = isSunflowerMeadow
    ? 'rgba(199, 138, 44, 0.13)'
    : effectiveIsDark
      ? `rgba(${primR}, ${primG}, ${primB}, 0.2)`
      : `rgba(${primR}, ${primG}, ${primB}, 0.14)`;
  const softSurfaceColor = isSunflowerMeadow
    ? 'rgba(255, 253, 247, 0.72)'
    : effectiveIsDark
      ? `rgba(${bgR}, ${bgG}, ${bgB}, 0.62)`
      : 'rgba(255, 253, 249, 0.74)';
  const seamlessRootClass = isSunflowerMeadow
    ? 'em-sunflower-meadow'
    : isSeamlessTheme
      ? `em-seamless-theme ${effectiveIsDark ? 'em-seamless-dark' : 'em-seamless-light'}`
      : '';
  const mergedTheme = {
    ...template.theme,
    primary: primaryColor,
    secondary: overrides.secondaryColor || template.theme.secondary,
    background: bgHex,
    surface:
      overrides.surfaceColor ||
      (isSeamlessTheme && !isFreshAi ? softSurfaceColor : template.theme.surface),
    text: overrides.textColor || template.theme.text,
    mutedText: isFreshAi
      ? effectiveIsDark
        ? 'rgba(248, 242, 232, 0.8)'
        : 'rgba(42, 36, 30, 0.72)'
      : template.theme.mutedText,
    border: isFreshAi
      ? `${primaryColor}55`
      : isSeamlessTheme
        ? softBorderColor
        : template.theme.border,
    isDark: effectiveIsDark,
  };

  const displayFont = overrides.displayFont || template.typography.displayFont;
  const bodyFont = overrides.bodyFont || template.typography.bodyFont;
  const headingWeightCss = overrides.headingWeight ? FONT_WEIGHT_MAP[overrides.headingWeight] : undefined;
  const bodyWeightCss = overrides.bodyWeight ? FONT_WEIGHT_MAP[overrides.bodyWeight] : undefined;
  const typographyWeightClasses = `${headingWeightCss ? 'inv-has-heading-weight' : ''} ${
    bodyWeightCss ? 'inv-has-body-weight' : ''
  }`.trim();
  const typographyWeightStyle = {
    ...(headingWeightCss ? { '--inv-heading-weight': headingWeightCss } : {}),
    ...(bodyWeightCss ? { '--inv-body-weight': bodyWeightCss } : {}),
  } as React.CSSProperties;
  const ornamentMotif = overrides.ornamentMotif || template.decorations.motif;
  const animationPreset = overrides.animationPreset || template.animation.preset;
  const animClass =
    animationPreset === 'floral-drift'
      ? 'animate-floral-drift'
      : animationPreset === 'royal-reveal'
        ? 'animate-royal-reveal'
        : animationPreset === 'slide-right'
          ? 'animate-slide-right'
          : animationPreset === 'slide-left'
            ? 'animate-slide-left'
            : animationPreset === 'zoom-soft'
              ? 'animate-zoom-soft'
              : animationPreset === 'curtain-rise'
                ? 'animate-curtain-rise'
                : animationPreset === 'minimal-clean'
                  ? 'animate-minimal-clean'
                  : 'animate-fade-up';
  const splashViewportClass = mode === 'public' ? 'min-h-[100dvh]' : 'min-h-full';
  const heroViewportClass = mode === 'public' ? 'min-h-[100dvh]' : 'min-h-[650px]';
  const spacing = overrides.spacing || template.layout.spacing;
  const sectionPad = spacing === 'airy' ? 'py-10 px-6' : spacing === 'compact' ? 'py-6 px-5' : 'py-8 px-6';
  const blockDesign = useMemo(
    () => resolveTemplateBlockDesign(effectiveHeroVariant, invitation.styleOverrides),
    [effectiveHeroVariant, invitation.styleOverrides]
  );

  const getSectionBackdrop = (sectionId: SectionType): SectionBackgroundConfig | undefined => {
    const customMap = overrides.sectionBackgrounds;
    if (customMap && sectionId in customMap) {
      const custom = customMap[sectionId];
      if (custom && custom.imageUrl === '$SHARED$') {
        return overrides.backgroundImage?.trim()
          ? { ...custom, imageUrl: overrides.backgroundImage }
          : undefined;
      }
      return custom && custom.imageUrl.trim() ? custom : undefined;
    }
    if (isFreshAi) {
      return undefined;
    }
    if (isSunflowerMeadow) {
      const sunflowerDefaults: Partial<Record<SectionType, SectionBackgroundConfig>> = {
        couple_intro: {
          imageUrl: GENERATED_ASSETS.gardenSunflowerWash,
          overlayTone: 'light',
          overlayOpacity: 0.14,
          blurPx: 0,
        },
        profiles: {
          imageUrl: GENERATED_ASSETS.gardenSunflowerMeadowSection,
          overlayTone: 'light',
          overlayOpacity: 0.14,
          blurPx: 0,
        },
        parents: {
          imageUrl: GENERATED_ASSETS.gardenSunflowerWash,
          overlayTone: 'light',
          overlayOpacity: 0.14,
          blurPx: 0,
        },
        wedding_date: {
          imageUrl: GENERATED_ASSETS.gardenSunflowerMeadowSection,
          overlayTone: 'light',
          overlayOpacity: 0.12,
          blurPx: 0,
        },
        countdown: {
          imageUrl: GENERATED_ASSETS.gardenSunflowerWash,
          overlayTone: 'light',
          overlayOpacity: 0.14,
          blurPx: 0,
        },
        ceremony: {
          imageUrl: GENERATED_ASSETS.gardenSunflowerMeadowSection,
          overlayTone: 'light',
          overlayOpacity: 0.14,
          blurPx: 0,
        },
        reception: {
          imageUrl: GENERATED_ASSETS.gardenSunflowerWash,
          overlayTone: 'light',
          overlayOpacity: 0.14,
          blurPx: 0,
        },
        love_story: {
          imageUrl: GENERATED_ASSETS.gardenSunflowerMeadowSection,
          overlayTone: 'light',
          overlayOpacity: 0.14,
          blurPx: 0,
        },
        gallery: {
          imageUrl: GENERATED_ASSETS.gardenSunflowerWash,
          overlayTone: 'light',
          overlayOpacity: 0.14,
          blurPx: 0,
        },
        location: {
          imageUrl: GENERATED_ASSETS.gardenSunflowerMeadowSection,
          overlayTone: 'light',
          overlayOpacity: 0.14,
          blurPx: 0,
        },
        maps: {
          imageUrl: GENERATED_ASSETS.gardenSunflowerWash,
          overlayTone: 'light',
          overlayOpacity: 0.14,
          blurPx: 0,
        },
        rsvp: {
          imageUrl: GENERATED_ASSETS.gardenSunflowerWash,
          overlayTone: 'light',
          overlayOpacity: 0.16,
          blurPx: 0,
        },
        guestbook: {
          imageUrl: GENERATED_ASSETS.gardenSunflowerClosing,
          overlayTone: 'light',
          overlayOpacity: 0.14,
          blurPx: 0,
        },
        wishes: {
          imageUrl: GENERATED_ASSETS.gardenSunflowerWash,
          overlayTone: 'light',
          overlayOpacity: 0.14,
          blurPx: 0,
        },
        gift: {
          imageUrl: GENERATED_ASSETS.gardenSunflowerWash,
          overlayTone: 'light',
          overlayOpacity: 0.16,
          blurPx: 0,
        },
        qrcode: {
          imageUrl: GENERATED_ASSETS.gardenSunflowerMeadowSection,
          overlayTone: 'light',
          overlayOpacity: 0.14,
          blurPx: 0,
        },
        whatsapp_share: {
          imageUrl: GENERATED_ASSETS.gardenSunflowerWash,
          overlayTone: 'light',
          overlayOpacity: 0.14,
          blurPx: 0,
        },
        closing: {
          imageUrl: GENERATED_ASSETS.gardenSunflowerClosing,
          overlayTone: 'light',
          overlayOpacity: 0.12,
          blurPx: 0,
        },
      };
      const sfBg = sunflowerDefaults[sectionId];
      if (sfBg) return sfBg;
    }
    if (templateAutoBgUrl && sectionId !== 'splash') {
      const isAiry = SEAMLESS_AIRY_SECTIONS.has(sectionId);
      return {
        imageUrl: templateAutoBgUrl,
        overlayTone: effectiveIsDark ? 'dark' : 'light',
        overlayOpacity: effectiveIsDark ? (isAiry ? 0.7 : 0.48) : isAiry ? 0.62 : 0.28,
        blurPx: 0,
      };
    }
    const def = blockDesign.defaultSectionBackgrounds?.[sectionId];
    return def && def.imageUrl.trim() ? def : undefined;
  };

  const getSectionTheme = (sectionId: SectionType) => {
    const bg = getSectionBackdrop(sectionId);
    if (!bg) return mergedTheme;
    if (bg.overlayTone === 'dark') {
      if (isSeamlessTheme && !isSunflowerMeadow) {
        return {
          ...mergedTheme,
          primary: mergedTheme.isDark ? mergedTheme.primary : '#E8C688',
          secondary: '#D9BA82',
          text: '#FAF6EE',
          mutedText: 'rgba(248, 242, 232, 0.84)',
          surface: `rgba(${bgR}, ${bgG}, ${bgB}, 0.6)`,
          border: `rgba(${primR}, ${primG}, ${primB}, 0.22)`,
          isDark: true,
        };
      }
      return {
        ...mergedTheme,
        primary: mergedTheme.isDark ? mergedTheme.primary : '#E8C688',
        secondary: '#D9BA82',
        text: '#FAF6EE',
        mutedText: 'rgba(248, 242, 232, 0.84)',
        surface: 'rgba(18, 15, 12, 0.56)',
        border: 'rgba(232, 198, 136, 0.42)',
        isDark: true,
      };
    }
    if (bg.overlayTone === 'light') {
      if (isSunflowerMeadow) {
        return {
          ...mergedTheme,
          text: '#352A18',
          mutedText: '#6F5D40',
          surface: 'rgba(255, 253, 247, 0.72)',
          border: 'rgba(199, 138, 44, 0.12)',
          isDark: false,
        };
      }
      if (isSeamlessTheme) {
        return {
          ...mergedTheme,
          surface: 'rgba(255, 253, 249, 0.74)',
          border: `rgba(${primR}, ${primG}, ${primB}, 0.14)`,
          isDark: false,
        };
      }
      return {
        ...mergedTheme,
        text: '#231E1A',
        mutedText: '#4F453B',
        surface: 'rgba(255, 253, 249, 0.82)',
        border: 'rgba(184, 137, 74, 0.34)',
        isDark: false,
      };
    }
    return {
      ...mergedTheme,
      surface: mergedTheme.isDark ? 'rgba(20, 17, 14, 0.62)' : 'rgba(255, 253, 249, 0.82)',
    };
  };

  const c = invitation.content;
  const hidePhotos = Boolean(c.hidePhotos);
  const galleryItems = useMemo(
    () => (hidePhotos ? [] : (c.galleryPhotos || []).filter((u): u is string => Boolean(u && u.trim()))),
    [hidePhotos, c.galleryPhotos]
  );
  const isSectionRenderable = useMemo(() => {
    const hasParents = Boolean(
      c.groomFather?.trim() || c.groomMother?.trim() || c.brideFather?.trim() || c.brideMother?.trim()
    );
    const hasReception = Boolean(
      c.receptionVenue?.trim() || c.receptionTime?.trim() || c.receptionDate?.trim()
    );
    const hasStory = (c.loveStory || []).length > 0;
    const hasGift = Boolean((c.giftAccounts || []).length > 0 || c.giftNote?.trim());
    const hasCoupleIntro = Boolean(c.openingQuote?.trim() || c.invitationHeadline?.trim());
    const hasMaps = Boolean(
      c.mapsUrl?.trim() ||
        c.mapsQuery?.trim() ||
        c.ceremonyAddress?.trim() ||
        c.ceremonyVenue?.trim() ||
        c.receptionVenue?.trim()
    );
    const hasLocation = Boolean(c.ceremonyVenue?.trim() || c.ceremonyAddress?.trim());

    return (id: SectionType): boolean => {
      switch (id) {
        case 'gallery':
          return galleryItems.length > 0;
        case 'love_story':
          return hasStory;
        case 'parents':
          return hasParents;
        case 'reception':
          return hasReception;
        case 'gift':
          return hasGift;
        case 'couple_intro':
          return hasCoupleIntro;
        case 'maps':
          return hasMaps;
        case 'location':
          return hasLocation;
        default:
          return true;
      }
    };
  }, [
    c.groomFather,
    c.groomMother,
    c.brideFather,
    c.brideMother,
    c.receptionVenue,
    c.receptionTime,
    c.receptionDate,
    c.loveStory,
    c.giftAccounts,
    c.giftNote,
    c.openingQuote,
    c.invitationHeadline,
    c.mapsUrl,
    c.mapsQuery,
    c.ceremonyAddress,
    c.ceremonyVenue,
    galleryItems.length,
  ]);

  const enabledSections = useMemo(() => {
    const list = (invitation.sections || []).filter((s) => s.enabled && isSectionRenderable(s.id));
    return [...list].sort((a, b) => a.order - b.order);
  }, [invitation.sections, isSectionRenderable]);

  const hasSection = (id: SectionType) => enabledSections.some((s) => s.id === id);
  const splashEnabled = hasSection('splash');

  const [isOpened, setIsOpened] = useState(startOpened || !splashEnabled);
  const [lightboxImg, setLightboxImg] = useState<string | null>(null);
  const [copiedKey, setCopiedKey] = useState<string | null>(null);
  const [qrDataUrl, setQrDataUrl] = useState<string>('');

  // RSVP form state
  const [rsvpName, setRsvpName] = useState(guestName || '');
  const [rsvpPhone, setRsvpPhone] = useState('');
  const [rsvpStatus, setRsvpStatus] = useState<'attending' | 'not_attending' | 'pending'>('attending');
  const [rsvpCount, setRsvpCount] = useState(2);
  const [rsvpSession, setRsvpSession] = useState('Akad & Resepsi');
  const [rsvpMessage, setRsvpMessage] = useState('');
  const [rsvpBusy, setRsvpBusy] = useState(false);
  const [rsvpFeedback, setRsvpFeedback] = useState<string | null>(null);

  // Guestbook / Wish form state
  const [wishName, setWishName] = useState(guestName || '');
  const [wishRelation, setWishRelation] = useState('');
  const [wishText, setWishText] = useState('');
  const [wishBusy, setWishBusy] = useState(false);
  const [localWishes, setLocalWishes] = useState<WishDoc[]>(wishes);

  useEffect(() => {
    setLocalWishes((prev) => {
      if (prev === wishes) return prev;
      if (prev.length === 0 && wishes.length === 0) return prev;
      return wishes;
    });
  }, [wishes]);

  useEffect(() => {
    if (mode === 'preview') {
      setIsOpened(startOpened || !splashEnabled);
    } else if (startOpened) {
      setIsOpened(true);
    }
  }, [startOpened, mode, splashEnabled]);

  const audio = useWeddingAudio(invitation.music);
  const countdown = useCountdown(invitation.content.weddingDateIso);
  const rootContainerRef = useRef<HTMLDivElement | null>(null);
  const [activeNavId, setActiveNavId] = useState<string>('splash');
  const [navMenuOpen, setNavMenuOpen] = useState(false);

  const navTargets = useMemo(() => {
    const items: Array<{ id: SectionType; label: string; icon: React.ComponentType<{ className?: string }> }> = [];
    const has = (id: SectionType) => enabledSections.some((s) => s.id === id);
    if (has('splash')) items.push({ id: 'splash', label: 'Beranda', icon: Home });
    if (has('profiles')) items.push({ id: 'profiles', label: 'Mempelai', icon: Heart });
    else if (has('couple_intro')) items.push({ id: 'couple_intro', label: 'Mempelai', icon: Heart });
    if (has('ceremony')) items.push({ id: 'ceremony', label: 'Acara', icon: Calendar });
    else if (has('reception')) items.push({ id: 'reception', label: 'Acara', icon: Calendar });
    else if (has('wedding_date')) items.push({ id: 'wedding_date', label: 'Acara', icon: Calendar });
    if (has('love_story')) items.push({ id: 'love_story', label: 'Cerita', icon: BookOpen });
    if (has('gallery')) items.push({ id: 'gallery', label: 'Galeri', icon: ImageIcon });
    if (has('rsvp')) items.push({ id: 'rsvp', label: 'RSVP', icon: MessageCircle });
    else if (has('guestbook')) items.push({ id: 'guestbook', label: 'Ucapan', icon: MessageCircle });
    if (has('gift')) items.push({ id: 'gift', label: 'Hadiah', icon: Gift });
    if (has('closing')) items.push({ id: 'closing', label: 'Penutup', icon: Sparkles });
    return items;
  }, [enabledSections]);

  // Track currently visible section for bottom navigation highlight
  useEffect(() => {
    if (!isOpened || navTargets.length === 0) return;
    const rootEl = rootContainerRef.current;
    if (!rootEl) return;
    const scrollRoot = findScrollParent(rootEl);
    const scrollTarget: HTMLElement | Window = scrollRoot || window;

    const updateActiveSection = () => {
      const refLine = scrollRoot
        ? scrollRoot.getBoundingClientRect().top + scrollRoot.getBoundingClientRect().height * 0.42
        : window.innerHeight * 0.42;

      let current: string = navTargets[0].id;
      for (const item of navTargets) {
        const el = rootEl.querySelector(`[data-section-id="${item.id}"]`) as HTMLElement | null;
        if (!el) continue;
        const rect = el.getBoundingClientRect();
        if (rect.top <= refLine) {
          current = item.id;
        }
      }
      setActiveNavId((prev) => (prev === current ? prev : current));
    };

    updateActiveSection();
    scrollTarget.addEventListener('scroll', updateActiveSection, { passive: true });
    return () => {
      scrollTarget.removeEventListener('scroll', updateActiveSection);
    };
  }, [isOpened, navTargets]);

  const scrollToInvitationSection = (sectionId: SectionType) => {
    const rootEl = rootContainerRef.current;
    if (!rootEl) return;
    const el = rootEl.querySelector(`[data-section-id="${sectionId}"]`) as HTMLElement | null;
    if (!el) return;
    setActiveNavId(sectionId);
    const scrollRoot = findScrollParent(rootEl);
    if (scrollRoot) {
      const containerRect = scrollRoot.getBoundingClientRect();
      const elRect = el.getBoundingClientRect();
      const nextTop = scrollRoot.scrollTop + (elRect.top - containerRect.top);
      scrollRoot.scrollTo({ top: Math.max(0, nextTop), behavior: 'smooth' });
    } else {
      el.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  };

  const shareUrl = buildInvitationUrl(invitation.slug, guestName);

  useEffect(() => {
    generateQrDataUrl(shareUrl)
      .then(setQrDataUrl)
      .catch(() => {});
  }, [shareUrl]);

  const copyText = (key: string, value: string) => {
    navigator.clipboard?.writeText(value).catch(() => {});
    setCopiedKey(key);
    window.setTimeout(() => setCopiedKey(null), 1800);
  };

  const [isFullscreen, setIsFullscreen] = useState(false);

  useEffect(() => {
    const syncFs = () => {
      const doc = document as Document & { webkitFullscreenElement?: Element | null };
      setIsFullscreen(Boolean(doc.fullscreenElement || doc.webkitFullscreenElement));
    };
    document.addEventListener('fullscreenchange', syncFs);
    document.addEventListener('webkitfullscreenchange', syncFs);
    syncFs();
    return () => {
      document.removeEventListener('fullscreenchange', syncFs);
      document.removeEventListener('webkitfullscreenchange', syncFs);
    };
  }, []);

  const enterFullscreen = () => {
    try {
      const el = document.documentElement as HTMLElement & {
        webkitRequestFullscreen?: () => Promise<void> | void;
      };
      if (el.requestFullscreen) {
        const res = el.requestFullscreen();
        if (res && typeof (res as Promise<void>).catch === 'function') {
          (res as Promise<void>).catch(() => {});
        }
      } else if (el.webkitRequestFullscreen) {
        el.webkitRequestFullscreen();
      }
    } catch {
      // Ignore fullscreen restriction inside sandboxed iframes or unsupported browsers
    }
  };

  const toggleFullscreen = () => {
    try {
      const doc = document as Document & {
        webkitFullscreenElement?: Element | null;
        webkitExitFullscreen?: () => Promise<void> | void;
      };
      if (doc.fullscreenElement || doc.webkitFullscreenElement) {
        if (doc.exitFullscreen) {
          doc.exitFullscreen().catch(() => {});
        } else if (doc.webkitExitFullscreen) {
          doc.webkitExitFullscreen();
        }
      } else {
        enterFullscreen();
      }
    } catch {
      // Ignore fullscreen toggle errors
    }
  };

  const handleOpenInvitation = () => {
    if (mode === 'public') {
      enterFullscreen();
    }
    setIsOpened(true);
    onOpenedChange?.(true);
    if (invitation.music?.enabled && invitation.music?.autoplayOnOpen && hasSection('music')) {
      audio.start();
    }
  };

  const handleRsvpSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!rsvpName.trim()) return;
    setRsvpBusy(true);
    setRsvpFeedback(null);
    try {
      if (onSubmitRsvp) {
        await onSubmitRsvp({
          guestName: rsvpName.trim(),
          phone: rsvpPhone.trim(),
          status: rsvpStatus,
          attendeesCount: rsvpStatus === 'not_attending' ? 0 : rsvpCount,
          session: rsvpSession,
          message: rsvpMessage.trim(),
        });
      }
      setRsvpFeedback('Terima kasih! Konfirmasi kehadiran Anda telah tercatat.');
      setRsvpMessage('');
    } catch (err) {
      setRsvpFeedback(err instanceof Error ? err.message : 'Gagal mengirim RSVP saat ini.');
    } finally {
      setRsvpBusy(false);
    }
  };

  const handleWishSubmit = async (e: React.FormEvent) => {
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
            id: `preview-${Date.now()}`,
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

  const heroBgImage = isFreshAi
    ? overrides.backgroundImage || ''
    : overrides.backgroundImage || template.background.imageUrl;
  const coupleMonogram = `${(c.groomName || 'R')[0]} & ${(c.brideName || 'S')[0]}`;

  // Preload key opened-view images quietly while the visitor is on the splash cover
  useEffect(() => {
    const resolved = resolveCouplePortraits(c, {
      heroVariant: template.layout.heroVariant,
      isDark: mergedTheme.isDark,
    });
    const targets = Array.from(
      new Set(
        hidePhotos
          ? [heroBgImage]
          : [heroBgImage, c.coverPhoto, resolved.groomPhoto, resolved.bridePhoto]
      )
    ).filter((u): u is string => Boolean(u && typeof u === 'string' && u.trim()));

    const preloaded: HTMLImageElement[] = [];
    for (const url of targets) {
      const img = new window.Image();
      img.decoding = 'async';
      img.src = url;
      preloaded.push(img);
    }
    return () => {
      preloaded.length = 0;
    };
  }, [
    heroBgImage,
    hidePhotos,
    c.coverPhoto,
    c.groomPhoto,
    c.bridePhoto,
    template.layout.heroVariant,
    mergedTheme.isDark,
  ]);

  const [codeFrameFailed, setCodeFrameFailed] = useState(false);
  useEffect(() => {
    setCodeFrameFailed(false);
  }, [overrides.aiGeneratedHtml]);

  const autoScrollNode = (
    <AutoScrollControl
      active={isOpened}
      isPreview={mode === 'preview'}
      isDark={mergedTheme.isDark}
      accentColor={mergedTheme.primary}
    />
  );

  if (
    !codeFrameFailed &&
    overrides.aiGeneratedHtml &&
    overrides.aiGeneratedHtml.trim().length > 200
  ) {
    return (
      <>
        <AiCodeThemeFrame
          invitation={invitation}
          htmlTemplate={overrides.aiGeneratedHtml}
          guestName={guestName}
          mode={mode}
          wishes={localWishes}
          isOpened={isOpened}
          onOpenInvitation={handleOpenInvitation}
          audioPlaying={audio.playing}
          onToggleAudio={audio.toggle}
          onRenderFallback={() => setCodeFrameFailed(true)}
          onSubmitRsvp={onSubmitRsvp}
          onSubmitWish={onSubmitWish}
        />
        {autoScrollNode}
      </>
    );
  }

  const customAiTheme = overrides.aiCustomTheme;
  if (customAiTheme) {
    return (
      <>
        <AiGeneratedThemeRenderer
          invitation={invitation}
          template={template}
          customTheme={customAiTheme}
          guestName={guestName}
          mode={mode}
          wishes={localWishes}
          isOpened={isOpened}
          onOpenInvitation={handleOpenInvitation}
          audioPlaying={audio.playing}
          onToggleAudio={audio.toggle}
          onSubmitRsvp={onSubmitRsvp}
          onSubmitWish={onSubmitWish}
        />
        {autoScrollNode}
      </>
    );
  }

  const isMistyTheme = !isFreshAi && isMistyBotanicalVariant(effectiveHeroVariant);
  const mistyPack = getMistyVisualPack(effectiveHeroVariant);
  const isCarouselTheme = isCarouselPhotoVariant(effectiveHeroVariant);
  const isKoreanRomanceTheme = effectiveHeroVariant === 'korean-romance';
  const isFullBleedModernTheme = effectiveHeroVariant === 'fullbleed-modern';
  const isRivieraEditorialTheme = effectiveHeroVariant === 'riviera-editorial';
  const isDarkBohoTheme = effectiveHeroVariant === 'dark-boho';
  const isVelvetBurgundyTheme = effectiveHeroVariant === 'velvet-burgundy';
  const isPorcelainCeladonTheme = effectiveHeroVariant === 'porcelain-celadon';
  const isTerracottaDesertTheme = effectiveHeroVariant === 'terracotta-desert';
  const isMidnightCelestialTheme = effectiveHeroVariant === 'midnight-celestial';

  // ==================== OPENING SPLASH SCREEN ====================
  if (!isOpened && splashEnabled) {
    if (isVelvetBurgundyTheme) {
      return (
        <VelvetChateauSplash
          key={`splash-velvet-${template.id}`}
          invitation={invitation}
          template={template}
          guestName={guestName}
          mode={mode}
          audioPlaying={audio.playing}
          onToggleAudio={audio.toggle}
          onOpenInvitation={handleOpenInvitation}
        />
      );
    }
    if (isPorcelainCeladonTheme) {
      return (
        <CeladonPorcelainSplash
          key={`splash-celadon-${template.id}`}
          invitation={invitation}
          template={template}
          guestName={guestName}
          mode={mode}
          audioPlaying={audio.playing}
          onToggleAudio={audio.toggle}
          onOpenInvitation={handleOpenInvitation}
        />
      );
    }
    if (isTerracottaDesertTheme) {
      return (
        <TerracottaVillaSplash
          key={`splash-terracotta-${template.id}`}
          invitation={invitation}
          template={template}
          guestName={guestName}
          mode={mode}
          audioPlaying={audio.playing}
          onToggleAudio={audio.toggle}
          onOpenInvitation={handleOpenInvitation}
        />
      );
    }
    if (isMidnightCelestialTheme) {
      return (
        <MidnightCelestialSplash
          key={`splash-midnight-${template.id}`}
          invitation={invitation}
          template={template}
          guestName={guestName}
          mode={mode}
          audioPlaying={audio.playing}
          onToggleAudio={audio.toggle}
          onOpenInvitation={handleOpenInvitation}
        />
      );
    }
    if (isDarkBohoTheme) {
      return (
        <DarkBohoSplash
          key={`splash-darkboho-${template.id}`}
          invitation={invitation}
          template={template}
          guestName={guestName}
          mode={mode}
          audioPlaying={audio.playing}
          onToggleAudio={audio.toggle}
          onOpenInvitation={handleOpenInvitation}
        />
      );
    }
    if (isRivieraEditorialTheme) {
      return (
        <RivieraEditorialSplash
          key={`splash-riviera-${template.id}`}
          invitation={invitation}
          template={template}
          guestName={guestName}
          mode={mode}
          audioPlaying={audio.playing}
          onToggleAudio={audio.toggle}
          onOpenInvitation={handleOpenInvitation}
        />
      );
    }
    if (isFullBleedModernTheme) {
      return (
        <FullBleedModernSplash
          key={`splash-lumina-${template.id}`}
          invitation={invitation}
          template={template}
          guestName={guestName}
          mode={mode}
          audioPlaying={audio.playing}
          onToggleAudio={audio.toggle}
          onOpenInvitation={handleOpenInvitation}
        />
      );
    }

    if (isKoreanRomanceTheme) {
      return (
        <KoreanRomanceSplash
          key={`splash-korean-${template.id}`}
          invitation={invitation}
          template={template}
          guestName={guestName}
          mode={mode}
          audioPlaying={audio.playing}
          onToggleAudio={audio.toggle}
          onOpenInvitation={handleOpenInvitation}
        />
      );
    }

    if (isCarouselTheme) {
      return (
        <CarouselPhotoSplash
          key={`splash-carousel-${template.id}`}
          variant={effectiveHeroVariant}
          viewportClass={splashViewportClass}
          groomName={c.groomName}
          brideName={c.brideName}
          coverPhoto={hidePhotos ? '' : c.coverPhoto}
          galleryPhotos={hidePhotos ? [] : c.galleryPhotos}
          ceremonyDate={c.ceremonyDate}
          coverTagline={c.coverTagline}
          guestName={guestName}
          accentColor={overrides.primaryColor}
          backgroundColor={overrides.backgroundColor}
          displayFont={overrides.displayFont}
          bodyFont={overrides.bodyFont}
          extraBackdropImage={overrides.backgroundImage}
          ornamentMotif={overrides.ornamentMotif}
          hidePhotos={hidePhotos}
          showMusicButton={Boolean(invitation.music?.enabled && hasSection('music'))}
          isPlaying={audio.playing}
          onToggleMusic={audio.toggle}
          onOpenInvitation={handleOpenInvitation}
        />
      );
    }

    const isSandBotanical = !isFreshAi && effectiveHeroVariant === 'sand-botanical';
    const isFreshRef = !isFreshAi && isFreshReferenceVariant(effectiveHeroVariant);

    if (isFreshRef && isFreshReferenceVariant(effectiveHeroVariant)) {
      return (
        <FreshReferenceSplash
          key={`splash-ref-${template.id}-${animationPreset}`}
          variant={effectiveHeroVariant}
          viewportClass={splashViewportClass}
          typographyWeightClasses={typographyWeightClasses}
          typographyWeightStyle={typographyWeightStyle}
          displayFont={displayFont}
          bodyFont={bodyFont}
          primaryColor={mergedTheme.primary}
          textColor={mergedTheme.text}
          mutedColor={mergedTheme.mutedText}
          groomName={c.groomName}
          brideName={c.brideName}
          coverPhoto={hidePhotos ? '' : c.coverPhoto}
          hidePhotos={hidePhotos}
          coverTagline={c.coverTagline}
          ceremonyDate={c.ceremonyDate}
          ceremonyVenue={c.ceremonyVenue}
          guestName={guestName}
          showMusicButton={Boolean(invitation.music?.enabled && hasSection('music'))}
          isPlaying={audio.playing}
          onToggleMusic={audio.toggle}
          onOpenInvitation={handleOpenInvitation}
        />
      );
    }

    if (isMistyTheme) {
      return (
        <div
          key={`splash-misty-${template.id}-${animationPreset}`}
          className={`relative w-full ${splashViewportClass} flex flex-col items-center justify-center py-8 px-5 overflow-hidden text-center ${typographyWeightClasses}`}
          style={{
            backgroundColor: mistyPack.baseBg,
            color: mistyPack.textColor,
            fontFamily: bodyFont,
            ...typographyWeightStyle,
          }}
        >
          {/* Ethereal misty mountain watercolor backdrop */}
          <SafeImage
            src={mistyPack.bgImage}
            alt={mistyPack.bgAlt}
            eager
            className="absolute inset-0 w-full h-full object-cover object-center opacity-82"
          />
          <div
            className="absolute inset-0 pointer-events-none"
            style={{ background: mistyPack.splashScrim }}
          />

          {/* True transparent PNG32 botanical side & bottom swaying floral sprays */}
          <img
            src={mistyPack.floralSide}
            alt=""
            aria-hidden="true"
            decoding="async"
            className={`absolute -top-6 -left-10 w-36 sm:w-44 h-auto pointer-events-none select-none z-20 open-stagger-floral floral-sway-left ${mistyPack.floralShadow}`}
          />
          <img
            src={mistyPack.floralSide}
            alt=""
            aria-hidden="true"
            decoding="async"
            className={`absolute -top-6 -right-10 w-36 sm:w-44 h-auto pointer-events-none select-none z-20 open-stagger-floral floral-sway-right ${mistyPack.floralShadow}`}
          />
          <img
            src={mistyPack.floralBottom}
            alt=""
            aria-hidden="true"
            decoding="async"
            className={`absolute -bottom-3 left-0 right-0 w-full h-auto pointer-events-none select-none z-20 open-stagger-floral floral-sway-bottom ${mistyPack.floralShadow}`}
          />

          {/* Centered frosted architectural medallion */}
          <OgeeMedallionFrame
            frameShape={mistyPack.frameShape}
            className="relative z-10 w-full max-w-[330px] min-h-[430px] mx-auto open-stagger-1"
            strokeColor={mistyPack.medallionStroke}
          >
            <div
              className="w-full h-full min-h-[430px] flex flex-col items-center justify-center px-8 py-12 backdrop-blur-[2px]"
              style={{ background: mistyPack.medallionGradient }}
            >
              <p
                className="text-[10px] font-semibold tracking-[0.26em] uppercase mb-2 open-stagger-1"
                style={{ color: mistyPack.mutedColor }}
              >
                {c.coverTagline || 'The Wedding Of'}
              </p>
              <h1
                className="text-4xl sm:text-[44px] font-semibold leading-[1.08] open-stagger-2"
                style={{ fontFamily: displayFont, color: mistyPack.textColor }}
              >
                {c.groomName}
              </h1>
              <span
                className="text-xl italic font-medium my-0.5 open-stagger-2"
                style={{ fontFamily: displayFont, color: mistyPack.mutedColor }}
              >
                &amp;
              </span>
              <h1
                className="text-4xl sm:text-[44px] font-semibold leading-[1.08] open-stagger-3"
                style={{ fontFamily: displayFont, color: mistyPack.textColor }}
              >
                {c.brideName}
              </h1>

              <p
                className="text-xs font-medium tracking-[0.16em] mt-3 open-stagger-4"
                style={{ color: mistyPack.kickerColor }}
              >
                Our Wedding Day
              </p>

              {/* Signature stacked triple chevron */}
              <div
                className="flex flex-col items-center -space-y-2.5 my-2.5 opacity-80 open-stagger-4 animate-bounce"
                style={{ color: mistyPack.mutedColor }}
              >
                <ChevronDown className="w-4 h-4" />
                <ChevronDown className="w-4 h-4" />
                <ChevronDown className="w-4 h-4" />
              </div>

              {guestName && (
                <div className="mb-3 px-3 py-1.5 rounded-xl bg-white/70 border border-white/85 open-stagger-4">
                  <p className="text-[10px]" style={{ color: mistyPack.mutedColor }}>
                    Kepada Yth.
                  </p>
                  <p className="text-xs font-semibold" style={{ color: mistyPack.textColor }}>
                    {guestName}
                  </p>
                </div>
              )}

              <button
                type="button"
                onClick={handleOpenInvitation}
                className="inline-flex items-center justify-center gap-2 px-7 py-2.5 rounded-full text-xs tracking-[0.14em] font-medium text-white shadow-md transition-all hover:scale-[1.03] active:scale-[0.98] open-stagger-5"
                style={{ backgroundColor: mergedTheme.primary || mistyPack.dockActiveBg }}
              >
                <span>Buka Undangan</span>
              </button>

              {invitation.music?.enabled && hasSection('music') && (
                <button
                  type="button"
                  onClick={audio.toggle}
                  className="mt-2.5 inline-flex items-center gap-1.5 text-[11px] hover:opacity-80 open-stagger-6"
                  style={{ color: mistyPack.kickerColor }}
                >
                  {audio.playing ? <Pause className="w-3 h-3" /> : <Music className="w-3 h-3" />}
                  <span>{audio.playing ? 'Jeda Musik' : 'Putar Musik'}</span>
                </button>
              )}
            </div>
          </OgeeMedallionFrame>
        </div>
      );
    }

    if (isSandBotanical) {
      return (
        <div
          key={`splash-sand-${animationPreset}`}
          className={`relative w-full ${splashViewportClass} flex flex-col items-center justify-center py-10 px-6 overflow-hidden text-center ${typographyWeightClasses}`}
          style={{
            backgroundColor: mergedTheme.background,
            color: mergedTheme.text,
            fontFamily: bodyFont,
            ...typographyWeightStyle,
          }}
        >
          {/* Top-right seamless watercolor rose & eucalyptus spray */}
          <div className="absolute -top-3 -right-4 w-48 sm:w-56 pointer-events-none select-none open-stagger-floral">
            <img
              src={GENERATED_ASSETS.watercolorCornerRose}
              alt=""
              aria-hidden="true"
              decoding="async"
              className="w-full h-auto drop-shadow-[0_4px_10px_rgba(42,36,32,0.08)] animate-botanical-sway"
            />
          </div>

          <div className="relative z-10 w-full max-w-[320px] mx-auto flex flex-col items-center">
            {/* Stacked romantic serif couple names */}
            <div className="mb-5">
              <h1
                className="text-4xl sm:text-[42px] font-medium leading-[1.08] tracking-tight open-stagger-2"
                style={{ fontFamily: displayFont, color: mergedTheme.text }}
              >
                {c.groomName} <span className="italic font-normal">&amp;</span>
              </h1>
              <h1
                className="text-4xl sm:text-[42px] font-medium leading-[1.08] tracking-tight open-stagger-3"
                style={{ fontFamily: displayFont, color: mergedTheme.text }}
              >
                {c.brideName}
              </h1>
            </div>

            {/* Central rounded-rectangle romantic couple portrait or monogram crest */}
            {!hidePhotos && c.coverPhoto?.trim() ? (
              <div className="w-56 sm:w-60 aspect-[4/5] rounded-2xl overflow-hidden shadow-[0_14px_34px_rgba(62,48,34,0.12)] mb-5 open-stagger-photo">
                <SafeImage
                  src={c.coverPhoto}
                  alt={`${c.groomName} & ${c.brideName}`}
                  eager
                  className="w-full h-full object-cover"
                />
              </div>
            ) : (
              <div className="my-5 open-stagger-photo">
                <MonogramWreathCrest
                  initials={coupleMonogram}
                  color={mergedTheme.primary}
                  displayFont={displayFont}
                />
              </div>
            )}

            {/* Tagline & guest personalization */}
            <div className="open-stagger-4 mb-5 space-y-1">
              <p className="text-xs font-medium tracking-wide" style={{ color: mergedTheme.text }}>
                {c.coverTagline || 'Our Wedding Day'}
              </p>
              <p className="text-[11px]" style={{ color: mergedTheme.mutedText }}>
                Kepada Yth. <strong style={{ color: mergedTheme.text }}>{guestName || 'Tamu Undangan'}</strong>
              </p>
            </div>

            {/* Crisp minimalist outline pill button matching reference */}
            <button
              type="button"
              onClick={handleOpenInvitation}
              className="open-stagger-5 px-7 py-2.5 rounded-full text-xs font-medium border transition-all duration-300 hover:bg-[#EFE6D8] active:scale-[0.98] cursor-pointer"
              style={{
                borderColor: '#CBBBA7',
                backgroundColor: '#FBF9F5',
                color: mergedTheme.text,
              }}
            >
              Buka Undangan
            </button>

            {invitation.music?.enabled && hasSection('music') && (
              <button
                type="button"
                onClick={audio.toggle}
                className="open-stagger-6 mt-3.5 inline-flex items-center gap-1.5 text-[11px] px-3 py-1 rounded-full border transition-colors"
                style={{ borderColor: mergedTheme.border, color: mergedTheme.mutedText }}
              >
                {audio.playing ? <Pause className="w-3 h-3" /> : <Play className="w-3 h-3" />}
                <span>{audio.playing ? 'Jeda Musik' : 'Putar Musik'}</span>
              </button>
            )}
          </div>
        </div>
      );
    }

    const isArch =
      effectiveHeroVariant === 'framed-arch' ||
      effectiveHeroVariant === 'islamic-mihrab' ||
      effectiveHeroVariant === 'botanical-split';
    const isEditorial =
      effectiveHeroVariant === 'editorial-magazine' ||
      effectiveHeroVariant === 'minimal-monogram';

    return (
      <div
        className={`relative w-full ${splashViewportClass} flex flex-col items-center justify-center py-8 px-5 overflow-x-clip text-center ${typographyWeightClasses} ${seamlessRootClass}`}
        style={{
          backgroundColor: mergedTheme.background,
          color: mergedTheme.text,
          fontFamily: bodyFont,
          ...typographyWeightStyle,
        }}
      >
        {heroBgImage && (
          <div className="absolute inset-0 pointer-events-none">
            <SafeImage
              src={heroBgImage}
              alt="Latar sampul undangan pernikahan"
              eager
              className="w-full h-full object-cover"
            />
            <div
              className="absolute inset-0"
              style={{
                backgroundColor: mergedTheme.background,
                opacity: isFreshAi
                  ? mergedTheme.isDark
                    ? 0.34
                    : 0.28
                  : ornamentMotif === 'garden-butterfly' || ornamentMotif === 'botanical-petals'
                    ? mergedTheme.isDark
                      ? 0.34
                      : 0.38
                    : mergedTheme.isDark
                      ? 0.62
                      : 0.65,
              }}
            />
          </div>
        )}

        <FloatingAmbientParticles
          color={mergedTheme.primary}
          accentColor={mergedTheme.accent}
          preset={animationPreset}
          motif={ornamentMotif}
          hideButterflies
        />
        {ornamentMotif === 'garden-butterfly' && (
          <RoamingButterfliesOverlay
            color={mergedTheme.primary}
            secondaryColor={mergedTheme.accent}
            mode={mode === 'public' ? 'fixed' : 'absolute'}
            count={mode === 'public' ? 6 : 5}
          />
        )}
        {ornamentMotif === 'botanical-petals' && (
          <FallingPetalsOverlay
            color={mergedTheme.primary}
            secondaryColor={mergedTheme.accent}
            mode={mode === 'public' ? 'fixed' : 'absolute'}
            count={mode === 'public' ? 18 : 12}
          />
        )}
        {!hideRedundantCornerPngs && (
          <>
            <CornerOrnament motif={ornamentMotif} color={mergedTheme.primary} position="top-left" />
            <CornerOrnament motif={ornamentMotif} color={mergedTheme.primary} position="top-right" />
            <CornerOrnament motif={ornamentMotif} color={mergedTheme.primary} position="bottom-left" />
            <CornerOrnament motif={ornamentMotif} color={mergedTheme.primary} position="bottom-right" />
          </>
        )}

        <div
          key={`splash-${animationPreset}`}
          className={`relative z-10 w-full max-w-sm mx-auto p-6 sm:p-7 flex flex-col items-center ${animClass}`}
          style={{
            backgroundColor: isSeamlessTheme
              ? softSurfaceColor
              : mergedTheme.isDark
                ? 'rgba(20,20,18,0.74)'
                : 'rgba(255,253,249,0.88)',
            border: isSeamlessTheme
              ? `1px solid ${softBorderColor}`
              : `1px solid ${mergedTheme.border}`,
            boxShadow: isSeamlessTheme
              ? effectiveIsDark
                ? '0 20px 50px -24px rgba(0, 0, 0, 0.55)'
                : `0 18px 46px -24px rgba(${primR}, ${primG}, ${primB}, 0.22)`
              : undefined,
            borderRadius: isArch ? '180px 180px 24px 24px' : template.layout.cardRadius,
            backdropFilter: isSeamlessTheme ? 'blur(10px)' : 'blur(6px)',
          }}
        >
          <div className="open-stagger-1">
            <BotanicalHeaderCrown motif={ornamentMotif} color={mergedTheme.primary} />
          </div>

          <span
            className="text-[11px] tracking-[0.22em] font-medium mb-3 open-stagger-1"
            style={{ color: mergedTheme.mutedText }}
          >
            {c.coverTagline || 'UNDANGAN PERNIKAHAN'}
          </span>

          {!isEditorial && !hidePhotos && c.coverPhoto?.trim() ? (
            <div
              className="w-28 h-36 mb-4 overflow-hidden border-2 shadow-sm open-stagger-photo"
              style={{
                borderColor: mergedTheme.primary,
                borderRadius: isArch ? '999px 999px 14px 14px' : '12px',
              }}
            >
              <SafeImage
                src={c.coverPhoto}
                alt={`${c.groomName} & ${c.brideName}`}
                className="w-full h-full object-cover"
              />
            </div>
          ) : (
            <div className="mb-4 open-stagger-photo">
              <MonogramWreathCrest
                initials={coupleMonogram}
                color={mergedTheme.primary}
                displayFont={displayFont}
                compact
              />
            </div>
          )}

          <h1
            className="text-4xl font-semibold leading-tight mb-2 open-stagger-2"
            style={{ fontFamily: displayFont, color: mergedTheme.primary }}
          >
            {c.groomName} <span className="italic font-normal">&amp;</span> {c.brideName}
          </h1>

          <div className="w-full open-stagger-3">
            <SectionDivider style={template.decorations.dividerStyle} color={mergedTheme.primary} />
          </div>

          <div className="space-y-1 text-xs mb-5 open-stagger-3" style={{ color: mergedTheme.mutedText }}>
            <p className="font-medium" style={{ color: mergedTheme.text }}>
              {c.ceremonyDate}
            </p>
            <p>{c.ceremonyVenue}</p>
          </div>

          <div
            className="w-full py-3 px-4 mb-5 border text-center open-stagger-4"
            style={{
              borderColor: mergedTheme.border,
              backgroundColor: mergedTheme.background,
              borderRadius: '12px',
            }}
          >
            <p className="text-[11px] mb-0.5" style={{ color: mergedTheme.mutedText }}>
              Kepada Yth. Bapak/Ibu/Saudara/i
            </p>
            <p className="text-sm font-semibold" style={{ color: mergedTheme.text }}>
              {guestName || 'Tamu Undangan Tercinta'}
            </p>
          </div>

          <button
            type="button"
            onClick={handleOpenInvitation}
            className="open-stagger-5 w-full py-3 px-6 rounded-full text-sm font-medium inline-flex items-center justify-center gap-2 transition-transform active:scale-[0.98] cursor-pointer shadow-sm"
            style={{
              backgroundColor: mergedTheme.primary,
              color: mergedTheme.isDark ? '#141210' : '#FFFFFF',
            }}
          >
            <span>Buka Undangan</span>
            <Sparkles className="w-4 h-4" />
          </button>

          {invitation.music?.enabled && hasSection('music') && (
            <button
              type="button"
              onClick={audio.toggle}
              className="open-stagger-6 mt-3 inline-flex items-center gap-1.5 text-xs px-3 py-1.5 rounded-full border transition-colors"
              style={{ borderColor: mergedTheme.border, color: mergedTheme.mutedText }}
            >
              {audio.playing ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
              <span>{audio.playing ? 'Jeda Musik' : 'Putar Musik'}</span>
            </button>
          )}
        </div>
      </div>
    );
  }

  // ==================== FULL SCROLLABLE INVITATION EXPERIENCE ====================
  const renderSection = (section: InvitationSectionConfig) => {
    switch (section.id) {
      case 'splash': {
        const isMistyHighlandCover = blockDesign.heroStyle === 'misty-sage-highland-cover';
        const isSandCover = blockDesign.heroStyle === 'sand-botanical-cover';
        const isEditorialHero = blockDesign.heroStyle === 'editorial-masthead';
        const isRoyalHero = blockDesign.heroStyle === 'royal-frame';
        const isFloralOvalHero = blockDesign.heroStyle === 'floral-oval';
        const isPostcardHero = blockDesign.heroStyle === 'postcard-hero';

        if (!isFreshAi && isFreshReferenceVariant(effectiveHeroVariant)) {
          return (
            <header
              key={`splash-hero-${template.id}-${animationPreset}`}
              data-section-id="splash"
              className="w-full"
            >
              <FreshReferenceSplash
                variant={effectiveHeroVariant}
                isHero
                viewportClass={heroViewportClass}
                typographyWeightClasses={typographyWeightClasses}
                typographyWeightStyle={typographyWeightStyle}
                displayFont={displayFont}
                bodyFont={bodyFont}
                primaryColor={mergedTheme.primary}
                textColor={mergedTheme.text}
                mutedColor={mergedTheme.mutedText}
                groomName={c.groomName}
                brideName={c.brideName}
                coverPhoto={hidePhotos ? '' : c.coverPhoto}
                hidePhotos={hidePhotos}
                coverTagline={c.coverTagline}
                ceremonyDate={c.ceremonyDate}
                ceremonyVenue={c.ceremonyVenue}
              />
            </header>
          );
        }

        if (isMistyHighlandCover) {
          return (
            <header
              key={`splash-hero-${template.id}-${animationPreset}`}
              data-section-id="splash"
              className={`relative w-full ${heroViewportClass} flex flex-col items-center justify-center overflow-hidden px-5 py-12 text-center`}
              style={{ backgroundColor: mistyPack.baseBg }}
            >
              <SafeImage
                src={mistyPack.bgImage}
                alt={mistyPack.bgAlt}
                eager
                className="absolute inset-0 w-full h-full object-cover object-center opacity-82"
              />
              <div
                className="absolute inset-0 pointer-events-none"
                style={{ background: mistyPack.splashScrim }}
              />
              <img
                src={mistyPack.floralSide}
                alt=""
                aria-hidden="true"
                decoding="async"
                className={`absolute -top-6 -left-10 w-36 h-auto pointer-events-none select-none z-20 open-stagger-floral floral-sway-left ${mistyPack.floralShadow}`}
              />
              <img
                src={mistyPack.floralSide}
                alt=""
                aria-hidden="true"
                decoding="async"
                className={`absolute -top-6 -right-10 w-36 h-auto pointer-events-none select-none z-20 open-stagger-floral floral-sway-right ${mistyPack.floralShadow}`}
              />
              <img
                src={mistyPack.floralBottom}
                alt=""
                aria-hidden="true"
                decoding="async"
                className={`absolute -bottom-2 left-0 right-0 w-full h-auto pointer-events-none select-none z-20 open-stagger-floral floral-sway-bottom ${mistyPack.floralShadow}`}
              />

              <OgeeMedallionFrame
                frameShape={mistyPack.frameShape}
                className="relative z-10 w-full max-w-[320px] min-h-[380px] mx-auto open-stagger-1"
                strokeColor={mistyPack.medallionStroke}
              >
                <div
                  className="w-full h-full min-h-[380px] flex flex-col items-center justify-center px-7 py-10 backdrop-blur-[2px]"
                  style={{ background: mistyPack.medallionGradient }}
                >
                  <h1
                    className="text-4xl sm:text-[44px] font-semibold leading-[1.08] open-stagger-2"
                    style={{ fontFamily: displayFont, color: mistyPack.textColor }}
                  >
                    {c.groomName}
                  </h1>
                  <span
                    className="text-xl italic font-medium my-0.5 open-stagger-2"
                    style={{ fontFamily: displayFont, color: mistyPack.mutedColor }}
                  >
                    &amp;
                  </span>
                  <h1
                    className="text-4xl sm:text-[44px] font-semibold leading-[1.08] open-stagger-3"
                    style={{ fontFamily: displayFont, color: mistyPack.textColor }}
                  >
                    {c.brideName}
                  </h1>
                  <p
                    className="text-xs font-medium tracking-[0.16em] mt-3 open-stagger-4"
                    style={{ color: mistyPack.kickerColor }}
                  >
                    Our Wedding Day
                  </p>
                  <p
                    className="text-[11px] font-semibold mt-1 open-stagger-4"
                    style={{ color: mistyPack.mutedColor }}
                  >
                    {c.ceremonyDate}
                  </p>
                  <div
                    className="flex flex-col items-center -space-y-2.5 mt-3 opacity-75 open-stagger-5"
                    style={{ color: mistyPack.mutedColor }}
                  >
                    <ChevronDown className="w-4 h-4" />
                    <ChevronDown className="w-4 h-4" />
                    <ChevronDown className="w-4 h-4" />
                  </div>
                </div>
              </OgeeMedallionFrame>
            </header>
          );
        }

        if (isSandCover) {
          return (
            <header
              key={`splash-hero-${template.id}-${animationPreset}`}
              data-section-id="splash"
              className={`relative w-full ${heroViewportClass} flex flex-col items-center justify-center overflow-hidden px-6 py-12 text-center`}
              style={{ backgroundColor: mergedTheme.background }}
            >
              <div className="absolute -top-3 -right-4 w-48 sm:w-56 pointer-events-none select-none open-stagger-floral">
                <img
                  src={GENERATED_ASSETS.watercolorCornerRose}
                  alt=""
                  aria-hidden="true"
                  className="w-full h-auto drop-shadow-[0_4px_10px_rgba(42,36,32,0.08)] animate-botanical-sway"
                />
              </div>
              <div className="relative z-10 max-w-[320px] mx-auto">
                <div className="mb-5">
                  <h1
                    className="text-4xl sm:text-[42px] font-normal leading-[1.08] open-stagger-2"
                    style={{ fontFamily: displayFont, color: mergedTheme.text }}
                  >
                    {c.groomName} <span className="italic font-normal">&amp;</span>
                  </h1>
                  <h1
                    className="text-4xl sm:text-[42px] font-normal leading-[1.08] open-stagger-3"
                    style={{ fontFamily: displayFont, color: mergedTheme.text }}
                  >
                    {c.brideName}
                  </h1>
                </div>
                {!hidePhotos && c.coverPhoto?.trim() ? (
                  <div className="w-56 sm:w-60 aspect-[4/5] mx-auto rounded-2xl overflow-hidden shadow-[0_14px_34px_rgba(62,48,34,0.12)] mb-5 open-stagger-photo">
                    <SafeImage
                      src={c.coverPhoto}
                      alt={`${c.groomName} dan ${c.brideName}`}
                      className="w-full h-full object-cover transition-transform duration-1000 hover:scale-105"
                    />
                  </div>
                ) : (
                  <div className="my-5 open-stagger-photo">
                    <MonogramWreathCrest
                      initials={coupleMonogram}
                      color={mergedTheme.primary}
                      displayFont={displayFont}
                    />
                  </div>
                )}
                <p className="text-xs font-medium tracking-wide open-stagger-4" style={{ color: mergedTheme.text }}>
                  {c.coverTagline || 'Our Wedding Day'}
                </p>
                <p className="text-xs mt-1 open-stagger-4" style={{ color: mergedTheme.mutedText }}>
                  {c.ceremonyDate} · {c.ceremonyVenue}
                </p>
              </div>
            </header>
          );
        }

        return (
          <header
            key={`splash-hero-${template.id}-${animationPreset}`}
            data-section-id="splash"
            className={`relative w-full ${heroViewportClass} flex flex-col items-center justify-center overflow-hidden px-6 py-12 ${animClass} ${
              isEditorialHero ? 'text-left' : 'text-center'
            }`}
            style={
              isSeamlessTheme
                ? undefined
                : { borderBottom: `1px solid ${mergedTheme.border}` }
            }
          >
            {heroBgImage && (
              <div className="absolute inset-0 pointer-events-none">
                <SafeImage
                  src={heroBgImage}
                  alt="Latar ornamen undangan"
                  className={`w-full h-full object-cover ${isSeamlessTheme ? 'em-sunflower-backdrop' : ''}`}
                />
                {isSeamlessTheme ? (
                  <div
                    className="absolute inset-0"
                    style={{
                      background: isSunflowerMeadow
                        ? 'linear-gradient(180deg, rgba(252,248,238,0.16) 0%, rgba(252,248,238,0.14) 68%, rgba(252,248,238,0.72) 86%, #FCF8EE 100%)'
                        : effectiveIsDark
                          ? `linear-gradient(180deg, rgba(${bgR},${bgG},${bgB},0.48) 0%, rgba(${bgR},${bgG},${bgB},0.36) 66%, rgba(${bgR},${bgG},${bgB},0.78) 86%, rgb(${bgR},${bgG},${bgB}) 100%)`
                          : `linear-gradient(180deg, rgba(${bgR},${bgG},${bgB},0.22) 0%, rgba(${bgR},${bgG},${bgB},0.18) 66%, rgba(${bgR},${bgG},${bgB},0.72) 86%, rgb(${bgR},${bgG},${bgB}) 100%)`,
                    }}
                  />
                ) : (
                  <div
                    className="absolute inset-0"
                    style={{
                      backgroundColor: mergedTheme.background,
                      opacity:
                        ornamentMotif === 'garden-butterfly' || ornamentMotif === 'botanical-petals'
                          ? mergedTheme.isDark
                            ? 0.38
                            : 0.42
                          : mergedTheme.isDark
                            ? 0.68
                            : 0.72,
                    }}
                  />
                )}
              </div>
            )}
            <FloatingAmbientParticles
              color={mergedTheme.primary}
              accentColor={mergedTheme.accent}
              preset={animationPreset}
              motif={ornamentMotif}
              hideButterflies
            />
            {!hideRedundantCornerPngs && (
              <>
                <CornerOrnament motif={ornamentMotif} color={mergedTheme.primary} position="top-left" />
                <CornerOrnament motif={ornamentMotif} color={mergedTheme.primary} position="top-right" />
                <CornerOrnament motif={ornamentMotif} color={mergedTheme.primary} position="bottom-left" />
                <CornerOrnament motif={ornamentMotif} color={mergedTheme.primary} position="bottom-right" />
              </>
            )}

            <div className="relative z-10">
              {isEditorialHero ? (
                <div className="space-y-4">
                  <div
                    className="flex items-center justify-between text-[10px] tracking-[0.24em] pb-2 border-b open-stagger-1"
                    style={{ borderColor: mergedTheme.border, color: mergedTheme.mutedText }}
                  >
                    <span>{c.coverTagline || 'UNDANGAN PERNIKAHAN'}</span>
                    <span>{blockDesign.sectionKicker}</span>
                  </div>
                  <h1
                    className="text-4xl sm:text-5xl font-semibold leading-[1.06] open-stagger-2"
                    style={{ fontFamily: displayFont, color: mergedTheme.primary }}
                  >
                    {c.groomName} <span className="italic font-normal">&amp;</span> {c.brideName}
                  </h1>
                  {!hidePhotos && c.coverPhoto?.trim() ? (
                    <div className="aspect-[16/11] w-full overflow-hidden border open-stagger-photo" style={{ borderColor: mergedTheme.border }}>
                      <SafeImage
                        src={c.coverPhoto}
                        alt={`${c.groomName} dan ${c.brideName}`}
                        className="w-full h-full object-cover transition-transform duration-1000 hover:scale-105"
                      />
                    </div>
                  ) : (
                    <div className="py-5 border-y flex justify-center open-stagger-photo" style={{ borderColor: mergedTheme.border }}>
                      <MonogramWreathCrest
                        initials={coupleMonogram}
                        color={mergedTheme.primary}
                        displayFont={displayFont}
                      />
                    </div>
                  )}
                  <div
                    className="flex items-center justify-between gap-3 pt-2 border-t text-xs open-stagger-4"
                    style={{ borderColor: mergedTheme.border }}
                  >
                    <div>
                      <p className="font-semibold" style={{ color: mergedTheme.text }}>
                        {c.ceremonyDate}
                      </p>
                      <p style={{ color: mergedTheme.mutedText }}>{c.ceremonyVenue}</p>
                    </div>
                    {guestName && (
                      <div className="text-right">
                        <span className="text-[10px] block" style={{ color: mergedTheme.mutedText }}>
                          Tamu Kehormatan
                        </span>
                        <span className="font-semibold" style={{ color: mergedTheme.primary }}>
                          {guestName}
                        </span>
                      </div>
                    )}
                  </div>
                </div>
              ) : isRoyalHero ? (
                <div
                  className="p-5 border open-stagger-1"
                  style={{
                    borderColor: mergedTheme.primary,
                    backgroundColor: mergedTheme.isDark ? 'rgba(18,15,12,0.52)' : 'rgba(255,253,249,0.72)',
                    borderRadius: template.layout.cardRadius,
                  }}
                >
                  <div
                    className="p-5 border"
                    style={{
                      borderColor: mergedTheme.border,
                      borderRadius: '10px',
                    }}
                  >
                    <div className="open-stagger-2">
                      <MonogramWreathCrest
                        initials={coupleMonogram}
                        color={mergedTheme.primary}
                        displayFont={displayFont}
                        compact
                      />
                    </div>
                    <p className="text-[10px] tracking-[0.26em] mt-3 mb-1.5 open-stagger-3" style={{ color: mergedTheme.mutedText }}>
                      {c.coverTagline}
                    </p>
                    <h1
                      className="text-4xl font-semibold leading-tight mb-3 open-stagger-3"
                      style={{ fontFamily: displayFont, color: mergedTheme.primary }}
                    >
                      {c.groomName} &amp; {c.brideName}
                    </h1>
                    {!hidePhotos && c.coverPhoto?.trim() && (
                      <div
                        className="mx-auto max-w-[230px] aspect-[4/5] overflow-hidden border-2 my-4 shadow-md open-stagger-photo"
                        style={{ borderColor: mergedTheme.primary, borderRadius: '12px' }}
                      >
                        <SafeImage
                          src={c.coverPhoto}
                          alt={`${c.groomName} dan ${c.brideName}`}
                          className="w-full h-full object-cover transition-transform duration-1000 hover:scale-105"
                        />
                      </div>
                    )}
                    <p className="text-sm font-medium open-stagger-4" style={{ color: mergedTheme.text }}>
                      {c.ceremonyDate}
                    </p>
                    <p className="text-xs mt-1 open-stagger-5" style={{ color: mergedTheme.mutedText }}>
                      {c.ceremonyVenue}
                    </p>
                  </div>
                </div>
              ) : (
                <>
                  <div className="open-stagger-floral">
                    <BotanicalHeaderCrown motif={ornamentMotif} color={mergedTheme.primary} />
                  </div>
                  <p className="text-[11px] tracking-[0.24em] mb-2 open-stagger-1" style={{ color: mergedTheme.mutedText }}>
                    {c.coverTagline}
                  </p>
                  <h1
                    className="text-4xl sm:text-5xl font-semibold leading-tight mb-3 open-stagger-2"
                    style={{ fontFamily: displayFont, color: mergedTheme.primary }}
                  >
                    {c.groomName} &amp; {c.brideName}
                  </h1>
                  {guestName && (
                    <p className="text-xs mb-4 open-stagger-3" style={{ color: mergedTheme.mutedText }}>
                      Undangan Khusus untuk <strong style={{ color: mergedTheme.text }}>{guestName}</strong>
                    </p>
                  )}
                  {!hidePhotos && c.coverPhoto?.trim() ? (
                    <div
                      className={`mx-auto max-w-[240px] overflow-hidden my-4 open-stagger-photo ${
                        isSeamlessTheme
                          ? effectiveIsDark
                            ? 'p-2 bg-black/25 shadow-[0_16px_38px_-18px_rgba(0,0,0,0.6)] border'
                            : 'p-2 bg-[#FFFDF7]/90 shadow-[0_14px_34px_-18px_rgba(92,72,38,0.26)] border'
                          : isPostcardHero
                            ? 'p-2.5 bg-white border border-dashed shadow-sm'
                            : 'border-2 shadow-sm'
                      }`}
                      style={{
                        borderColor: isSeamlessTheme ? softBorderColor : mergedTheme.primary,
                        borderRadius: isFloralOvalHero
                          ? '999px'
                          : isPostcardHero
                            ? '14px'
                            : '160px 160px 18px 18px',
                      }}
                    >
                      <div
                        className="aspect-[3/4] overflow-hidden"
                        style={{
                          borderRadius: isFloralOvalHero
                            ? '999px'
                            : isPostcardHero
                              ? '8px'
                              : '152px 152px 12px 12px',
                        }}
                      >
                        <SafeImage
                          src={c.coverPhoto}
                          alt={`${c.groomName} dan ${c.brideName}`}
                          className="w-full h-full object-cover transition-transform duration-1000 hover:scale-105"
                        />
                      </div>
                    </div>
                  ) : (
                    <div className="my-5 open-stagger-photo">
                      <MonogramWreathCrest
                        initials={coupleMonogram}
                        color={mergedTheme.primary}
                        displayFont={displayFont}
                      />
                    </div>
                  )}
                  <p className="text-sm font-medium mt-3 open-stagger-4" style={{ color: mergedTheme.text }}>
                    {c.ceremonyDate}
                  </p>
                  <p className="text-xs mt-1 open-stagger-5" style={{ color: mergedTheme.mutedText }}>
                    {c.ceremonyVenue}
                  </p>
                </>
              )}
            </div>
          </header>
        );
      }

      case 'couple_intro': {
        const st = getSectionTheme('couple_intro');
        const bg = getSectionBackdrop('couple_intro');
        const isHighland = isMistyTheme && !bg;
        const isSand = !isFreshAi && effectiveHeroVariant === 'sand-botanical' && !bg;
        if (!isFreshAi && !bg && isFreshReferenceVariant(effectiveHeroVariant)) {
          const pal = FRESH_REF_PALETTES[effectiveHeroVariant];
          return (
            <ScrollRevealSection
              key={`${section.id}-${animationPreset}`}
              preset={animationPreset}
              sectionId="couple_intro"
              themeBgColor={pal.bg}
              className="relative overflow-hidden px-6 py-12"
              style={{ backgroundColor: pal.bg, color: pal.text }}
            >
              <FreshReferenceQuote
                variant={effectiveHeroVariant}
                displayFont={displayFont}
                accentFont={template.typography.accentFont}
                openingQuote={c.openingQuote}
                openingQuoteSource={c.openingQuoteSource}
                invitationHeadline={c.invitationHeadline}
                groomName={c.groomName}
                brideName={c.brideName}
              />
            </ScrollRevealSection>
          );
        }
        return (
          <ScrollRevealSection
            key={`${section.id}-${animationPreset}`}
            preset={animationPreset}
            sectionId="couple_intro"
            backdrop={bg}
            themeBgColor={mergedTheme.background}
            className={`${
              isHighland
                ? 'relative overflow-hidden py-10 px-5'
                : isSand
                  ? 'py-10 px-6 rounded-t-[32px] -mt-3 relative z-10'
                : bg
                  ? 'relative overflow-hidden py-14 px-6'
                  : `relative overflow-hidden ${sectionPad}`
            } text-center`}
            style={{
              color: isHighland ? '#FFFFFF' : st.text,
              backgroundColor: isHighland
                ? mistyPack.bandBg
                : isSand
                  ? mergedTheme.background
                  : undefined,
            }}
          >
            {isHighland ? (
              <div className="relative">
                {!hidePhotos && c.coverPhoto?.trim() && (
                  <div className="relative max-w-[340px] mx-auto mb-6 reveal-child reveal-child-zoom">
                    <OgeeMedallionFrame
                      frameShape={mistyPack.frameShape}
                      className="w-full aspect-[4/5] mx-auto drop-shadow-[0_14px_28px_rgba(32,50,38,0.22)]"
                      strokeColor={mistyPack.medallionStroke}
                    >
                      <SafeImage
                        src={c.coverPhoto}
                        alt={`${c.groomName} dan ${c.brideName}`}
                        className="w-full h-full object-cover object-top"
                      />
                    </OgeeMedallionFrame>
                    <img
                      src={mistyPack.floralBottom}
                      alt=""
                      aria-hidden="true"
                      className={`absolute pointer-events-none select-none z-30 floral-sway-bottom ${mistyPack.floralShadow} ${
                        mistyPack.frameShape === 'ogee'
                          ? '-bottom-5 inset-x-0 w-full h-auto'
                          : '-bottom-5 -left-4 w-[calc(100%+32px)] max-w-none h-auto'
                      }`}
                    />
                  </div>
                )}
                {c.openingQuote?.trim() && (
                  <div className="relative z-10 pt-4 max-w-sm mx-auto reveal-child reveal-child-up reveal-delay-2">
                    <p
                      className="text-sm italic leading-relaxed text-white/95"
                      style={{ fontFamily: template.typography.accentFont }}
                    >
                      {c.openingQuote}
                    </p>
                    {c.openingQuoteSource && (
                      <p className="text-[11px] tracking-widest mt-2 text-white/85">
                        — {c.openingQuoteSource}
                      </p>
                    )}
                  </div>
                )}
              </div>
            ) : isSand ? (
              <>
                <div className="inline-flex items-center justify-center w-9 h-9 rounded-t-full border mb-3 reveal-child reveal-child-zoom" style={{ borderColor: st.border, color: st.primary }}>
                  <Heart className="w-4 h-4" />
                </div>
                <h2 className="text-2xl font-medium mb-1 reveal-child reveal-child-down reveal-delay-1" style={{ fontFamily: displayFont, color: st.text }}>
                  Bride &amp; Groom
                </h2>
                <div className="max-w-[230px] mx-auto my-2.5 pointer-events-none select-none reveal-child reveal-child-zoom reveal-delay-1">
                  <img
                    src={GENERATED_ASSETS.watercolorBouquetDivider}
                    alt=""
                    aria-hidden="true"
                    className="w-full h-auto drop-shadow-[0_3px_8px_rgba(42,36,32,0.07)]"
                  />
                </div>
                {c.openingQuote?.trim() && (
                  <>
                    <p
                      className="text-sm italic leading-relaxed max-w-sm mx-auto mt-1 reveal-child reveal-child-up reveal-delay-2"
                      style={{ fontFamily: template.typography.accentFont, color: st.text }}
                    >
                      {c.openingQuote}
                    </p>
                    {c.openingQuoteSource && (
                      <p className="text-xs font-medium mt-2 reveal-child reveal-child-up reveal-delay-3" style={{ color: st.primary }}>
                        — {c.openingQuoteSource}
                      </p>
                    )}
                  </>
                )}
                {c.invitationHeadline?.trim() && (
                  <p className="text-xs leading-relaxed max-w-sm mx-auto mt-3 reveal-child reveal-child-up reveal-delay-3" style={{ color: st.mutedText }}>
                    {c.invitationHeadline}
                  </p>
                )}
              </>
            ) : (
              <>
                {isFloralPngMotif(ornamentMotif) && !hideRedundantCornerPngs && (
                  <>
                    <CornerOrnament motif={ornamentMotif} color={st.primary} position="top-left" subtle />
                    <CornerOrnament motif={ornamentMotif} color={st.primary} position="top-right" subtle />
                  </>
                )}
                <div className="relative z-10 reveal-child reveal-child-zoom">
                  <MonogramWreathCrest
                    initials={coupleMonogram}
                    color={st.primary}
                    displayFont={displayFont}
                    compact
                  />
                </div>
                {c.openingQuote?.trim() && (
                  <>
                    <p
                      className="relative z-10 text-base italic leading-relaxed max-w-md mx-auto mt-4 reveal-child reveal-child-up reveal-delay-1"
                      style={{ fontFamily: template.typography.accentFont, color: st.text }}
                    >
                      {c.openingQuote}
                    </p>
                    {c.openingQuoteSource && (
                      <p className="relative z-10 text-xs font-medium mt-2 reveal-child reveal-child-up reveal-delay-2" style={{ color: st.primary }}>
                        — {c.openingQuoteSource}
                      </p>
                    )}
                  </>
                )}
                <div className="relative z-10 reveal-child reveal-child-zoom reveal-delay-2">
                  <SectionDivider style={template.decorations.dividerStyle} color={st.primary} />
                </div>
                {c.invitationHeadline?.trim() && (
                  <p className="relative z-10 text-sm leading-relaxed max-w-md mx-auto reveal-child reveal-child-up reveal-delay-3" style={{ color: st.mutedText }}>
                    {c.invitationHeadline}
                  </p>
                )}
              </>
            )}
          </ScrollRevealSection>
        );
      }

      case 'profiles': {
        const st = getSectionTheme('profiles');
        const bg = getSectionBackdrop('profiles');
        const couplePortraits = resolveCouplePortraits(c, {
          heroVariant: effectiveHeroVariant,
          isDark: mergedTheme.isDark,
          profileStyle: blockDesign.profileStyle,
        });
        const people = [
          {
            label: 'Mempelai Pria',
            short: c.groomName,
            full: c.groomFullName,
            bio: c.groomBio,
            ig: c.groomInstagram,
            photo: couplePortraits.groomPhoto,
          },
          {
            label: 'Mempelai Wanita',
            short: c.brideName,
            full: c.brideFullName,
            bio: c.brideBio,
            ig: c.brideInstagram,
            photo: couplePortraits.bridePhoto,
          },
        ];

        if (!isFreshAi && !bg && isFreshReferenceVariant(effectiveHeroVariant)) {
          const pal = FRESH_REF_PALETTES[effectiveHeroVariant];
          return (
            <ScrollRevealSection
              key={`${section.id}-${animationPreset}`}
              preset={animationPreset}
              sectionId="profiles"
              themeBgColor={pal.bg}
              className="relative overflow-hidden px-5 py-12"
              style={{ backgroundColor: pal.surface, color: pal.text }}
            >
              <FreshReferenceProfiles
                variant={effectiveHeroVariant}
                displayFont={displayFont}
                people={people}
              />
            </ScrollRevealSection>
          );
        }

        return (
          <ScrollRevealSection
            key={`${section.id}-${animationPreset}-${blockDesign.profileStyle}`}
            preset={animationPreset}
            sectionId="profiles"
            backdrop={bg}
            themeBgColor={mergedTheme.background}
            className={
              blockDesign.profileStyle === 'ogee-medallion' && !bg
                ? 'relative overflow-hidden py-12 px-5'
                : blockDesign.profileStyle === 'sand-botanical-cards' && !bg
                  ? 'py-10 px-6'
                  : bg
                    ? 'pt-32 pb-10 px-6'
                    : sectionPad
            }
            style={{
              color: blockDesign.profileStyle === 'ogee-medallion' && !bg ? '#FFFFFF' : st.text,
              backgroundColor:
                blockDesign.profileStyle === 'ogee-medallion' && !bg
                  ? mistyPack.bandBg
                  : blockDesign.profileStyle === 'sand-botanical-cards' && !bg
                    ? mergedTheme.accent || '#E3D6C4'
                    : undefined,
            }}
          >
            {blockDesign.profileStyle !== 'sand-botanical-cards' &&
              blockDesign.profileStyle !== 'ogee-medallion' && (
              <div
                className={`${
                  blockDesign.profileStyle === 'editorial-split'
                    ? 'text-left mb-6 pb-3 border-b'
                    : 'text-center mb-6'
                } reveal-child reveal-child-down`}
                style={{ borderColor: st.border }}
              >
                <p className="text-xs tracking-widest mb-1" style={{ color: st.primary }}>
                  {blockDesign.sectionKicker}
                </p>
                <h2 className="text-2xl font-semibold" style={{ fontFamily: displayFont, color: st.text }}>
                  Pasangan Berbahagia
                </h2>
              </div>
            )}

            {/* 0A. OGEE MEDALLION (Misty Botanical Series): Seamless full-bleed misty valley wash + swaying hugging floral garlands */}
            {blockDesign.profileStyle === 'ogee-medallion' ? (
              <>
                {!bg && (
                  <div
                    className="absolute inset-x-0 top-0 h-72 pointer-events-none opacity-28"
                    style={{
                      backgroundImage: `url(${mistyPack.bgImage})`,
                      backgroundSize: 'cover',
                      backgroundPosition: 'top center',
                      maskImage: 'linear-gradient(180deg, rgba(0,0,0,0.85) 0%, rgba(0,0,0,0.45) 55%, transparent 100%)',
                      WebkitMaskImage:
                        'linear-gradient(180deg, rgba(0,0,0,0.85) 0%, rgba(0,0,0,0.45) 55%, transparent 100%)',
                    }}
                  />
                )}
                <div className="relative z-10 text-center max-w-sm mx-auto mb-9 reveal-child reveal-child-up">
                  <p className="text-[10px] font-semibold tracking-[0.26em] uppercase text-white/85 mb-1.5">
                    Pasangan Mempelai
                  </p>
                  <h2
                    className="text-3xl sm:text-[34px] font-semibold mb-2.5 text-white drop-shadow-[0_1px_6px_rgba(28,46,35,0.22)]"
                    style={{ fontFamily: displayFont }}
                  >
                    Bride &amp; Groom
                  </h2>
                  <p className="text-[13px] font-medium leading-relaxed text-white/95">
                    {c.invitationHeadline}
                  </p>
                </div>
                <div className="relative z-10 space-y-12 max-w-sm mx-auto">
                  {people.map((person, idx) => {
                    const lineage = formatParentLine(
                      idx === 0 ? 'Putra' : 'Putri',
                      idx === 0 ? c.groomFather : c.brideFather,
                      idx === 0 ? c.groomMother : c.brideMother
                    );
                    const initials = (person.short || person.full || '?').slice(0, 1).toUpperCase();
                    return (
                      <ScrollRevealItem
                        key={person.label}
                        baseClass={`reveal-item ${idx === 0 ? 'reveal-child-left' : 'reveal-child-right'}`}
                        visibleClass="reveal-item-visible"
                        batchStepMs={340}
                        className="text-center"
                      >
                        {person.photo?.trim() ? (
                          <div className="relative mx-auto w-64 sm:w-72 aspect-[4/5] mb-7">
                            <OgeeMedallionFrame
                              frameShape={mistyPack.frameShape}
                              className="relative z-10 w-full h-full drop-shadow-[0_14px_28px_rgba(32,50,38,0.24)]"
                              strokeColor={mistyPack.medallionStroke}
                            >
                              <SafeImage
                                src={person.photo}
                                alt={person.full}
                                className="w-full h-full object-cover object-top"
                              />
                            </OgeeMedallionFrame>
                            {mistyPack.frameShape === 'ogee' ? (
                              <>
                                <img
                                  src={mistyPack.floralSide}
                                  alt=""
                                  aria-hidden="true"
                                  decoding="async"
                                  className={`absolute bottom-2 -left-4 w-20 sm:w-24 h-auto pointer-events-none select-none z-20 floral-sway-left ${mistyPack.floralShadow}`}
                                />
                                <img
                                  src={mistyPack.floralSide}
                                  alt=""
                                  aria-hidden="true"
                                  decoding="async"
                                  className={`absolute bottom-2 -right-4 w-20 sm:w-24 h-auto pointer-events-none select-none z-20 floral-sway-right ${mistyPack.floralShadow}`}
                                />
                                <div className="absolute -bottom-5 left-1/2 -translate-x-1/2 w-[108%] pointer-events-none select-none z-20">
                                  <img
                                    src={mistyPack.floralBottom}
                                    alt=""
                                    aria-hidden="true"
                                    decoding="async"
                                    className={`w-full h-auto floral-sway-bottom ${mistyPack.floralShadow}`}
                                  />
                                </div>
                              </>
                            ) : (
                              <div className="absolute -bottom-5 left-1/2 -translate-x-1/2 w-[114%] pointer-events-none select-none z-20">
                                <img
                                  src={mistyPack.floralBottom}
                                  alt=""
                                  aria-hidden="true"
                                  decoding="async"
                                  className={`w-full h-auto floral-sway-bottom ${mistyPack.floralShadow}`}
                                />
                              </div>
                            )}
                          </div>
                        ) : (
                          <div
                            className="mx-auto w-24 h-24 rounded-full mb-5 flex items-center justify-center border border-white/50 bg-white/15 text-3xl font-semibold text-white"
                            style={{ fontFamily: displayFont }}
                          >
                            {initials}
                          </div>
                        )}
                        <p className="text-[10px] font-semibold tracking-[0.24em] uppercase text-white/85 mb-1">
                          {person.label}
                        </p>
                        <h3
                          className="text-2xl sm:text-[28px] font-semibold text-white mb-1.5 drop-shadow-[0_1px_6px_rgba(28,46,35,0.22)]"
                          style={{ fontFamily: displayFont }}
                        >
                          {person.full}
                        </h3>
                        {lineage && (
                          <p className="text-[13px] font-medium text-white/95 mb-1.5">{lineage}</p>
                        )}
                        {person.bio?.trim() && (
                          <p className="text-xs leading-relaxed text-white/88 max-w-xs mx-auto mb-3">
                            {person.bio}
                          </p>
                        )}
                        {person.ig && (
                          <span className="inline-block text-xs font-medium px-3.5 py-1 rounded-full bg-white/18 border border-white/35 text-white backdrop-blur-[2px]">
                            {person.ig}
                          </span>
                        )}
                      </ScrollRevealItem>
                    );
                  })}
                </div>
              </>
            ) : blockDesign.profileStyle === 'sand-botanical-cards' ? (
              <div className="space-y-4 max-w-sm mx-auto">
                {people.map((person, idx) => {
                  const lineage = formatParentLine(
                    idx === 0 ? 'Putra' : 'Putri',
                    idx === 0 ? c.groomFather : c.brideFather,
                    idx === 0 ? c.groomMother : c.brideMother
                  );
                  const initials = (person.short || person.full || '?').slice(0, 1).toUpperCase();
                  return (
                    <React.Fragment key={person.label}>
                      {idx === 1 && (
                        <ScrollRevealItem
                          baseClass="reveal-item reveal-child-zoom"
                          visibleClass="reveal-item-visible"
                          batchStepMs={160}
                          className="text-center text-3xl py-1"
                          style={{ fontFamily: displayFont, color: st.text }}
                        >
                          &amp;
                        </ScrollRevealItem>
                      )}
                      <ScrollRevealItem
                        baseClass={`reveal-item ${idx === 0 ? 'reveal-child-left' : 'reveal-child-right'}`}
                        visibleClass="reveal-item-visible"
                        batchStepMs={340}
                      >
                        <div
                          className={`relative rounded-2xl px-6 pb-6 pt-8 text-center shadow-[0_6px_22px_rgba(74,58,40,0.06)] overflow-hidden ${
                            bg ? 'backdrop-blur-md' : ''
                          }`}
                          style={{ backgroundColor: bg ? 'rgba(251,249,245,0.84)' : '#FBF9F5' }}
                        >
                          <div className="relative mx-auto w-28 h-28 mb-4">
                            <img
                              src={GENERATED_ASSETS.watercolorCornerRose}
                              alt=""
                              aria-hidden="true"
                              className={`absolute -top-4 w-24 h-24 object-contain drop-shadow-[0_3px_8px_rgba(42,36,32,0.08)] pointer-events-none select-none ${
                                idx === 0 ? '-left-10 -scale-x-100' : '-right-10'
                              }`}
                            />
                            {person.photo?.trim() ? (
                              <div className="relative z-10 w-full h-full rounded-xl overflow-hidden shadow-sm border border-[#EDE5D9]">
                                <SafeImage src={person.photo} alt={person.full} className="w-full h-full object-cover object-top" />
                              </div>
                            ) : (
                              <div
                                className="relative z-10 w-full h-full rounded-full flex items-center justify-center shadow-sm border border-[#EDE5D9] bg-[#F5EFE6] text-3xl font-semibold text-[#5C4936]"
                                style={{ fontFamily: displayFont }}
                              >
                                {initials}
                              </div>
                            )}
                          </div>
                          <h3
                            className="text-xl font-medium mb-1"
                            style={{ fontFamily: displayFont, color: '#2A2420' }}
                          >
                            {person.full}
                          </h3>
                          {lineage && (
                            <p className="text-[11px] leading-relaxed text-[#6F655B] mb-1.5">
                              {lineage}
                            </p>
                          )}
                          {person.bio?.trim() && (
                            <p className="text-[11px] leading-relaxed text-[#7B7066] mb-2">
                              {person.bio}
                            </p>
                          )}
                          {person.ig && (
                            <span className="inline-block text-[11px] font-medium text-[#8F775E]">
                              {person.ig}
                            </span>
                          )}
                        </div>
                      </ScrollRevealItem>
                    </React.Fragment>
                  );
                })}
              </div>
            ) : blockDesign.profileStyle === 'full-photo-card' ? (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                {people.map((person, idx) => {
                  const hasPhoto = Boolean(person.photo?.trim());
                  const initials = (person.short || person.full || '?').slice(0, 1).toUpperCase();
                  return (
                    <ScrollRevealItem
                      key={person.label}
                      baseClass={`reveal-item ${idx === 0 ? 'reveal-child-left' : 'reveal-child-right'}`}
                      visibleClass="reveal-item-visible"
                      batchStepMs={340}
                    >
                      <div
                        className={`group relative ${
                          hasPhoto ? 'min-h-[420px] sm:min-h-[450px]' : 'min-h-[250px]'
                        } overflow-hidden border flex flex-col justify-end text-left`}
                        style={{
                          borderColor: st.primary,
                          borderRadius: template.layout.cardRadius,
                          background: hasPhoto
                            ? undefined
                            : `linear-gradient(155deg, ${st.surface}, #181410)`,
                        }}
                      >
                        {hasPhoto ? (
                          <SafeImage
                            src={person.photo}
                            alt={person.full}
                            className="absolute inset-0 w-full h-full object-cover object-top transition-transform duration-1000 group-hover:scale-105"
                          />
                        ) : (
                          <div className="pt-8 px-4 flex justify-center">
                            <div
                              className="w-20 h-20 rounded-full border flex items-center justify-center text-3xl font-semibold"
                              style={{
                                borderColor: st.primary,
                                color: '#E8C688',
                                fontFamily: displayFont,
                              }}
                            >
                              {initials}
                            </div>
                          </div>
                        )}
                        {hasPhoto && (
                          <div
                            className="absolute inset-0 pointer-events-none"
                            style={{
                              background:
                                'linear-gradient(180deg, rgba(16,13,11,0) 0%, rgba(16,13,11,0) 56%, rgba(16,13,11,0.52) 76%, rgba(16,13,11,0.88) 100%)',
                            }}
                          />
                        )}
                        <div
                          className="absolute inset-2 border pointer-events-none"
                          style={{
                            borderColor: 'rgba(232,198,136,0.28)',
                            borderRadius: '10px',
                          }}
                        />
                        <div className="relative z-10 px-4 pb-4 pt-6 text-[#FAF6EE]">
                          <div className="flex items-center justify-between gap-2 mb-0.5">
                            <p className="text-[10px] tracking-[0.2em] text-[#E8C688] drop-shadow-sm">
                              0{idx + 1} · {person.label}
                            </p>
                            {person.ig && (
                              <span className="text-[10px] font-medium text-[#E8C688]/95 truncate">
                                {person.ig}
                              </span>
                            )}
                          </div>
                          <h3
                            className="text-lg font-semibold leading-snug text-white drop-shadow-sm"
                            style={{ fontFamily: displayFont }}
                          >
                            {person.full}
                          </h3>
                          {person.bio?.trim() && (
                            <p className="text-[11px] leading-relaxed text-white/85 mt-0.5 line-clamp-2">
                              {person.bio}
                            </p>
                          )}
                        </div>
                      </div>
                    </ScrollRevealItem>
                  );
                })}
              </div>
            ) : blockDesign.profileStyle === 'editorial-split' ? (
              /* 2. EDITORIAL SPLIT: Majalah asimetris kanan-kiri dengan potret atau monogram */
              <div className="space-y-5">
                {people.map((person, idx) => {
                  const initials = (person.short || person.full || '?').slice(0, 1).toUpperCase();
                  return (
                    <ScrollRevealItem
                      key={person.label}
                      baseClass={`reveal-item ${idx === 0 ? 'reveal-child-left' : 'reveal-child-right'}`}
                      visibleClass="reveal-item-visible"
                      batchStepMs={340}
                    >
                      <div
                        className={`flex items-stretch gap-4 pb-5 border-b ${
                          idx === 1 ? 'flex-row-reverse text-right' : 'text-left'
                        }`}
                        style={{ borderColor: st.border }}
                      >
                        <div
                          className="w-24 sm:w-28 aspect-[3/4] shrink-0 overflow-hidden border flex items-center justify-center"
                          style={{ borderColor: st.border, backgroundColor: st.surface }}
                        >
                          {person.photo?.trim() ? (
                            <SafeImage src={person.photo} alt={person.full} className="w-full h-full object-cover object-top" />
                          ) : (
                            <span className="text-4xl font-semibold" style={{ fontFamily: displayFont, color: st.primary }}>
                              {initials}
                            </span>
                          )}
                        </div>
                        <div className="min-w-0 flex-1 flex flex-col justify-center">
                          <p className="text-[10px] tracking-[0.2em]" style={{ color: st.mutedText }}>
                            0{idx + 1} · {person.label}
                          </p>
                          <h3
                            className="text-2xl font-semibold mt-1 mb-1.5 leading-snug"
                            style={{ fontFamily: displayFont, color: st.primary }}
                          >
                            {person.full}
                          </h3>
                          {person.bio?.trim() && (
                            <p className="text-xs leading-relaxed mb-2" style={{ color: st.mutedText }}>
                              {person.bio}
                            </p>
                          )}
                          {person.ig && (
                            <span className="text-[11px] font-medium" style={{ color: st.secondary }}>
                              {person.ig}
                            </span>
                          )}
                        </div>
                      </div>
                    </ScrollRevealItem>
                  );
                })}
              </div>
            ) : blockDesign.profileStyle === 'polaroid-tilt' ? (
              /* 3. POLAROID TILT */
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-6 pt-2">
                {people.map((person, idx) => {
                  const initials = (person.short || person.full || '?').slice(0, 1).toUpperCase();
                  return (
                    <ScrollRevealItem
                      key={person.label}
                      baseClass={`reveal-item ${idx === 0 ? 'reveal-child-card-deal' : 'reveal-child-tilt'}`}
                      visibleClass="reveal-item-visible"
                      batchStepMs={340}
                      className="text-center"
                    >
                      <div
                        className={`relative mx-auto max-w-[230px] bg-[#FFFDF9] p-2.5 pb-6 shadow-md border border-[#E5DBC9] transition-transform duration-500 hover:rotate-0 ${
                          idx === 0 ? '-rotate-2' : 'rotate-2'
                        }`}
                      >
                        <span
                          className="absolute -top-2.5 left-1/2 -translate-x-1/2 w-14 h-4 opacity-70"
                          style={{
                            backgroundColor: st.primary,
                            transform: idx === 0 ? 'translateX(-50%) rotate(-3deg)' : 'translateX(-50%) rotate(3deg)',
                          }}
                        />
                        <div className="aspect-square overflow-hidden bg-[#F1EAE0] flex items-center justify-center">
                          {person.photo?.trim() ? (
                            <SafeImage src={person.photo} alt={person.full} className="w-full h-full object-cover object-top" />
                          ) : (
                            <span className="text-5xl font-semibold text-[#5C4936]" style={{ fontFamily: displayFont }}>
                              {initials}
                            </span>
                          )}
                        </div>
                        <p
                          className="text-lg font-semibold mt-3 text-[#2A241E]"
                          style={{ fontFamily: displayFont }}
                        >
                          {person.short}
                        </p>
                      </div>
                      <div className="mt-4 px-2">
                        <p className="text-[11px] tracking-widest mb-0.5" style={{ color: st.primary }}>
                          {person.label}
                        </p>
                        <h3 className="text-base font-semibold mb-1" style={{ fontFamily: displayFont, color: st.text }}>
                          {person.full}
                        </h3>
                        {person.bio?.trim() && (
                          <p className="text-xs leading-relaxed mb-1.5" style={{ color: st.mutedText }}>
                            {person.bio}
                          </p>
                        )}
                        {person.ig && (
                          <span className="text-[11px] font-medium" style={{ color: st.secondary }}>
                            {person.ig}
                          </span>
                        )}
                      </div>
                    </ScrollRevealItem>
                  );
                })}
              </div>
            ) : blockDesign.profileStyle === 'diamond-crest' ? (
              /* 4. DIAMOND CREST */
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
                {people.map((person, idx) => {
                  const initials = (person.short || person.full || '?').slice(0, 1).toUpperCase();
                  return (
                    <ScrollRevealItem
                      key={person.label}
                      baseClass={`reveal-item ${idx === 0 ? 'reveal-child-left' : 'reveal-child-right'}`}
                      visibleClass="reveal-item-visible"
                      batchStepMs={340}
                    >
                      <div
                        className="p-5 text-center border relative h-full"
                        style={{
                          backgroundColor: st.surface,
                          borderColor: st.primary,
                          borderRadius: '8px',
                          boxShadow: `inset 0 0 0 3px ${mergedTheme.background}, inset 0 0 0 4px ${st.border}`,
                        }}
                      >
                        <div
                          className="w-28 h-32 mx-auto mb-3 p-1"
                          style={{
                            backgroundColor: st.primary,
                            clipPath:
                              'polygon(20% 0%, 80% 0%, 100% 20%, 100% 80%, 80% 100%, 20% 100%, 0% 80%, 0% 20%)',
                          }}
                        >
                          <div
                            className="w-full h-full overflow-hidden flex items-center justify-center"
                            style={{
                              backgroundColor: mergedTheme.background,
                              clipPath:
                                'polygon(20% 0%, 80% 0%, 100% 20%, 100% 80%, 80% 100%, 20% 100%, 0% 80%, 0% 20%)',
                            }}
                          >
                            {person.photo?.trim() ? (
                              <SafeImage src={person.photo} alt={person.full} className="w-full h-full object-cover object-top" />
                            ) : (
                              <span className="text-4xl font-semibold" style={{ fontFamily: displayFont, color: st.primary }}>
                                {initials}
                              </span>
                            )}
                          </div>
                        </div>
                        <p className="text-[10px] tracking-[0.22em] mb-1" style={{ color: st.mutedText }}>
                          ✦ {person.label} ✦
                        </p>
                        <h3 className="text-lg font-semibold mb-1.5" style={{ fontFamily: displayFont, color: st.primary }}>
                          {person.full}
                        </h3>
                        {person.bio?.trim() && (
                          <p className="text-xs leading-relaxed mb-2" style={{ color: st.mutedText }}>
                            {person.bio}
                          </p>
                        )}
                        {person.ig && (
                          <span className="text-xs font-medium" style={{ color: st.secondary }}>
                            {person.ig}
                          </span>
                        )}
                      </div>
                    </ScrollRevealItem>
                  );
                })}
              </div>
            ) : blockDesign.profileStyle === 'overlap-showcase' ? (
              /* 5. OVERLAP SHOWCASE */
              <div className="space-y-6">
                {people.map((person, idx) => {
                  const hasPhoto = Boolean(person.photo?.trim());
                  const initials = (person.short || person.full || '?').slice(0, 1).toUpperCase();
                  return (
                    <ScrollRevealItem
                      key={person.label}
                      baseClass={`reveal-item ${idx === 0 ? 'reveal-child-left' : 'reveal-child-right'}`}
                      visibleClass="reveal-item-visible"
                      batchStepMs={340}
                      className="relative max-w-sm mx-auto"
                    >
                      {hasPhoto && (
                        <div className="relative mx-2">
                          <div
                            className={`absolute inset-0 border pointer-events-none ${
                              idx === 0 ? 'translate-x-2 translate-y-2' : '-translate-x-2 translate-y-2'
                            }`}
                            style={{ borderColor: st.primary, borderRadius: '14px' }}
                          />
                          <div
                            className="relative aspect-[4/3] overflow-hidden border"
                            style={{ borderColor: st.border, borderRadius: '14px' }}
                          >
                            <SafeImage src={person.photo} alt={person.full} className="w-full h-full object-cover object-top" />
                          </div>
                        </div>
                      )}
                      <div
                        className={`relative z-10 ${hasPhoto ? '-mt-7 mx-5' : ''} p-4 border text-center shadow-sm backdrop-blur-sm`}
                        style={{
                          backgroundColor: st.surface,
                          borderColor: st.border,
                          borderRadius: '14px',
                        }}
                      >
                        {!hasPhoto && (
                          <div
                            className="w-16 h-16 rounded-full mx-auto mb-2.5 border flex items-center justify-center text-2xl font-semibold"
                            style={{ borderColor: st.primary, color: st.primary, fontFamily: displayFont }}
                          >
                            {initials}
                          </div>
                        )}
                        <p className="text-[10px] tracking-[0.2em] mb-0.5" style={{ color: st.primary }}>
                          {person.label}
                        </p>
                        <h3 className="text-lg font-semibold mb-1" style={{ fontFamily: displayFont, color: st.text }}>
                          {person.full}
                        </h3>
                        {person.bio?.trim() && (
                          <p className="text-xs leading-relaxed mb-1.5" style={{ color: st.mutedText }}>
                            {person.bio}
                          </p>
                        )}
                        {person.ig && (
                          <span className="text-[11px] font-medium" style={{ color: st.secondary }}>
                            {person.ig}
                          </span>
                        )}
                      </div>
                    </ScrollRevealItem>
                  );
                })}
              </div>
            ) : blockDesign.profileStyle === 'arch-sanctuary' ? (
              /* 6. ARCH SANCTUARY */
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
                {people.map((person, idx) => {
                  const initials = (person.short || person.full || '?').slice(0, 1).toUpperCase();
                  return (
                    <ScrollRevealItem
                      key={person.label}
                      baseClass={`reveal-item ${idx === 0 ? 'reveal-child-left' : 'reveal-child-right'}`}
                      visibleClass="reveal-item-visible"
                      batchStepMs={340}
                    >
                      <div
                        className="p-5 pt-6 text-center border relative h-full"
                        style={{
                          backgroundColor: st.surface,
                          borderColor: st.border,
                          borderRadius: '140px 140px 20px 20px',
                        }}
                      >
                        <div
                          className="w-24 h-32 mx-auto mb-3.5 overflow-hidden border-2 p-1"
                          style={{
                            borderColor: st.primary,
                            borderRadius: '999px 999px 14px 14px',
                          }}
                        >
                          <div
                            className="w-full h-full overflow-hidden flex items-center justify-center"
                            style={{ borderRadius: '999px 999px 10px 10px', backgroundColor: mergedTheme.background }}
                          >
                            {person.photo?.trim() ? (
                              <SafeImage src={person.photo} alt={person.full} className="w-full h-full object-cover object-top" />
                            ) : (
                              <span className="text-3xl font-semibold" style={{ fontFamily: displayFont, color: st.primary }}>
                                {initials}
                              </span>
                            )}
                          </div>
                        </div>
                        <p className="text-[11px] tracking-widest mb-1" style={{ color: st.mutedText }}>
                          {person.label}
                        </p>
                        <h3 className="text-lg font-semibold mb-1.5" style={{ fontFamily: displayFont, color: st.primary }}>
                          {person.full}
                        </h3>
                        {person.bio?.trim() && (
                          <p className="text-xs leading-relaxed mb-2" style={{ color: st.mutedText }}>
                            {person.bio}
                          </p>
                        )}
                        {person.ig && (
                          <span className="text-xs font-medium" style={{ color: st.secondary }}>
                            {person.ig}
                          </span>
                        )}
                      </div>
                    </ScrollRevealItem>
                  );
                })}
              </div>
            ) : blockDesign.profileStyle === 'botanical-oval' ? (
              /* 7. BOTANICAL OVAL */
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
                {people.map((person, idx) => {
                  const initials = (person.short || person.full || '?').slice(0, 1).toUpperCase();
                  return (
                    <ScrollRevealItem
                      key={person.label}
                      baseClass={`reveal-item ${idx === 0 ? 'reveal-child-left' : 'reveal-child-right'}`}
                      visibleClass="reveal-item-visible"
                      batchStepMs={340}
                      className="text-center px-2"
                    >
                      <div
                        className="w-28 h-36 mx-auto mb-3.5 rounded-full p-1.5 border"
                        style={{ borderColor: st.primary }}
                      >
                        <div
                          className="w-full h-full rounded-full overflow-hidden border flex items-center justify-center"
                          style={{ borderColor: st.border, backgroundColor: st.surface }}
                        >
                          {person.photo?.trim() ? (
                            <SafeImage src={person.photo} alt={person.full} className="w-full h-full object-cover object-top" />
                          ) : (
                            <span className="text-4xl font-semibold" style={{ fontFamily: displayFont, color: st.primary }}>
                              {initials}
                            </span>
                          )}
                        </div>
                      </div>
                      <p className="text-[11px] tracking-widest mb-1" style={{ color: st.primary }}>
                        {person.label}
                      </p>
                      <h3 className="text-xl font-semibold mb-1" style={{ fontFamily: displayFont, color: st.text }}>
                        {person.full}
                      </h3>
                      {person.bio?.trim() && (
                        <p className="text-xs leading-relaxed mb-1.5" style={{ color: st.mutedText }}>
                          {person.bio}
                        </p>
                      )}
                      {person.ig && (
                        <span className="text-xs font-medium" style={{ color: st.secondary }}>
                          {person.ig}
                        </span>
                      )}
                    </ScrollRevealItem>
                  );
                })}
              </div>
            ) : (
              /* 8. CLASSIC CIRCLE */
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
                {people.map((person, idx) => {
                  const initials = (person.short || person.full || '?').slice(0, 1).toUpperCase();
                  return (
                    <ScrollRevealItem
                      key={person.label}
                      baseClass={`reveal-item ${idx === 0 ? 'reveal-child-left' : 'reveal-child-right'}`}
                      visibleClass="reveal-item-visible"
                      batchStepMs={340}
                    >
                      <div
                        className="p-5 text-center border h-full"
                        style={{
                          backgroundColor: st.surface,
                          borderColor: st.border,
                          borderRadius: template.layout.cardRadius,
                        }}
                      >
                        <div
                          className="w-24 h-24 rounded-full mx-auto mb-3 overflow-hidden border-2 p-1 flex items-center justify-center"
                          style={{ borderColor: st.primary, backgroundColor: mergedTheme.background }}
                        >
                          {person.photo?.trim() ? (
                            <SafeImage
                              src={person.photo}
                              alt={person.full}
                              className="w-full h-full rounded-full object-cover object-top"
                            />
                          ) : (
                            <span className="text-3xl font-semibold" style={{ fontFamily: displayFont, color: st.primary }}>
                              {initials}
                            </span>
                          )}
                        </div>
                        <p className="text-[11px] tracking-widest mb-1" style={{ color: st.mutedText }}>
                          {person.label}
                        </p>
                        <h3 className="text-lg font-semibold mb-1.5" style={{ fontFamily: displayFont, color: st.primary }}>
                          {person.full}
                        </h3>
                        {person.bio?.trim() && (
                          <p className="text-xs leading-relaxed mb-2" style={{ color: st.mutedText }}>
                            {person.bio}
                          </p>
                        )}
                        {person.ig && (
                          <span className="text-xs font-medium" style={{ color: st.secondary }}>
                            {person.ig}
                          </span>
                        )}
                      </div>
                    </ScrollRevealItem>
                  );
                })}
              </div>
            )}
          </ScrollRevealSection>
        );
      }

      case 'parents': {
        const st = getSectionTheme('parents');
        const bg = getSectionBackdrop('parents');
        const hasGroomParents = Boolean(c.groomFather?.trim() || c.groomMother?.trim());
        const hasBrideParents = Boolean(c.brideFather?.trim() || c.brideMother?.trim());
        if (!hasGroomParents && !hasBrideParents) return null;
        return (
          <ScrollRevealSection
            key={`${section.id}-${animationPreset}`}
            preset={animationPreset}
            sectionId="parents"
            backdrop={bg}
            themeBgColor={mergedTheme.background}
            className={`${bg ? 'py-12 px-6' : sectionPad} text-center`}
            style={{ color: st.text }}
          >
            <div
              className={`p-6 border ${blockDesign.eventStyle === 'postcard-stamp' && !isSeamlessTheme ? 'border-dashed' : ''} ${isSeamlessTheme ? 'backdrop-blur-[6px] shadow-[0_12px_34px_-22px_rgba(58,44,24,0.22)]' : ''}`}
              style={{
                backgroundColor: blockDesign.eventStyle === 'editorial-ledger' && !bg ? 'transparent' : st.surface,
                borderColor: st.border,
                borderRadius: template.layout.cardRadius,
              }}
            >
              <p className="text-xs tracking-widest mb-3 reveal-child reveal-child-down" style={{ color: st.primary }}>
                Dengan Doa Restu Kedua Orang Tua
              </p>
              <div className={`grid grid-cols-1 ${hasGroomParents && hasBrideParents ? 'sm:grid-cols-2' : ''} gap-4 text-sm`}>
                {hasGroomParents && (
                  <ScrollRevealItem
                    baseClass="reveal-item reveal-child-left"
                    visibleClass="reveal-item-visible"
                    batchStepMs={300}
                  >
                    <p className="text-xs mb-1" style={{ color: st.mutedText }}>
                      Putra dari Pasangan
                    </p>
                    {c.groomFather?.trim() && <p className="font-medium">{c.groomFather}</p>}
                    {c.groomMother?.trim() && <p className="font-medium">{c.groomMother}</p>}
                  </ScrollRevealItem>
                )}
                {hasBrideParents && (
                  <ScrollRevealItem
                    baseClass="reveal-item reveal-child-right"
                    visibleClass="reveal-item-visible"
                    batchStepMs={300}
                  >
                    <p className="text-xs mb-1" style={{ color: st.mutedText }}>
                      Putri dari Pasangan
                    </p>
                    {c.brideFather?.trim() && <p className="font-medium">{c.brideFather}</p>}
                    {c.brideMother?.trim() && <p className="font-medium">{c.brideMother}</p>}
                  </ScrollRevealItem>
                )}
              </div>
            </div>
          </ScrollRevealSection>
        );
      }

      case 'wedding_date': {
        const st = getSectionTheme('wedding_date');
        const bg = getSectionBackdrop('wedding_date');
        return (
          <ScrollRevealSection
            key={`${section.id}-${animationPreset}`}
            preset={animationPreset}
            sectionId="wedding_date"
            backdrop={bg}
            themeBgColor={mergedTheme.background}
            className={`${bg ? 'py-14 px-6' : sectionPad} text-center`}
            style={{ color: st.text }}
          >
            <p
              className="text-xs tracking-widest mb-1 reveal-child reveal-child-down"
              style={{ color: st.primary }}
            >
              Simpan Tanggalnya
            </p>
            <h2
              className="text-3xl font-semibold reveal-child reveal-child-zoom reveal-delay-1"
              style={{ fontFamily: displayFont, color: st.text }}
            >
              {c.ceremonyDate}
            </h2>
            <p
              className="text-xs mt-1.5 reveal-child reveal-child-up reveal-delay-2"
              style={{ color: st.mutedText }}
            >
              {c.ceremonyVenue}
            </p>
          </ScrollRevealSection>
        );
      }

      case 'countdown': {
        const st = getSectionTheme('countdown');
        const bg = getSectionBackdrop('countdown');
        const units = [
          { label: 'Hari', value: countdown.days },
          { label: 'Jam', value: countdown.hours },
          { label: 'Menit', value: countdown.minutes },
          { label: 'Detik', value: countdown.seconds },
        ];

        if (!isFreshAi && !bg && isFreshReferenceVariant(effectiveHeroVariant)) {
          const pal = FRESH_REF_PALETTES[effectiveHeroVariant];
          return (
            <ScrollRevealSection
              key={`${section.id}-${animationPreset}`}
              preset={animationPreset}
              sectionId="countdown"
              themeBgColor={pal.bg}
              className="relative overflow-hidden px-5 py-10"
              style={{ backgroundColor: pal.bg, color: pal.text }}
            >
              <FreshReferenceCountdown
                variant={effectiveHeroVariant}
                displayFont={displayFont}
                units={units}
              />
            </ScrollRevealSection>
          );
        }

        return (
          <ScrollRevealSection
            key={`${section.id}-${animationPreset}-${blockDesign.countdownStyle}`}
            preset={animationPreset}
            sectionId="countdown"
            backdrop={bg}
            themeBgColor={mergedTheme.background}
            className={
              blockDesign.countdownStyle === 'sand-colon-bar' && !bg
                ? 'px-6 py-9 text-center'
                : bg
                  ? 'py-10 px-6'
                  : 'px-6 pb-8'
            }
            style={{
              color: st.text,
              backgroundColor:
                blockDesign.countdownStyle === 'sand-colon-bar' && !bg
                  ? mergedTheme.accent || '#E3D6C4'
                  : undefined,
            }}
          >
            {blockDesign.countdownStyle === 'sand-colon-bar' ? (
              <div className="max-w-sm mx-auto text-center">
                <div className="flex items-start justify-center gap-2 sm:gap-3">
                  {units.map((unit, idx) => (
                    <React.Fragment key={unit.label}>
                      {idx > 0 && (
                        <span
                          className="text-2xl sm:text-3xl leading-none pt-0.5 opacity-60"
                          style={{ fontFamily: displayFont, color: st.text }}
                        >
                          :
                        </span>
                      )}
                      <ScrollRevealItem
                        baseClass="reveal-item reveal-child-zoom"
                        visibleClass="reveal-item-visible"
                        batchStepMs={110}
                        className="min-w-[52px]"
                      >
                        <div
                          className="text-2xl sm:text-3xl font-normal tabular-nums leading-none"
                          style={{ fontFamily: displayFont, color: st.text }}
                        >
                          {String(unit.value).padStart(2, '0')}
                        </div>
                        <div className="text-[10px] mt-1.5" style={{ color: st.mutedText }}>
                          {unit.label}
                        </div>
                      </ScrollRevealItem>
                    </React.Fragment>
                  ))}
                </div>
                <div className="mt-5 reveal-child reveal-child-up reveal-delay-2">
                  <span
                    className="inline-block px-5 py-1.5 rounded-md text-xs font-medium text-white shadow-xs"
                    style={{ backgroundColor: st.primary }}
                  >
                    Simpan Tanggal
                  </span>
                </div>
              </div>
            ) : blockDesign.countdownStyle === 'photo-banner' ? (
              <div
                className="relative overflow-hidden border px-4 py-8 text-center"
                style={{
                  borderColor: st.primary,
                  borderRadius: template.layout.cardRadius,
                  background: `linear-gradient(135deg, ${st.surface}, #181410)`,
                }}
              >
                {!hidePhotos && (c.coverPhoto?.trim() || c.galleryPhotos?.[0]?.trim()) && (
                  <SafeImage
                    src={c.coverPhoto || c.galleryPhotos?.[0]}
                    alt="Latar hitung mundur"
                    className="absolute inset-0 w-full h-full object-cover scale-105"
                  />
                )}
                <div
                  className="absolute inset-0"
                  style={{
                    background:
                      'linear-gradient(180deg, rgba(16,13,11,0.58) 0%, rgba(16,13,11,0.78) 100%)',
                  }}
                />
                <div className="relative z-10">
                  <p className="text-[11px] tracking-[0.22em] text-[#E8C688] mb-3 reveal-child reveal-child-down">
                    Menuju Hari Bahagia
                  </p>
                  <div className="grid grid-cols-4 gap-2 max-w-md mx-auto">
                    {units.map((unit) => (
                      <ScrollRevealItem
                        key={unit.label}
                        baseClass="reveal-item reveal-child-zoom"
                        visibleClass="reveal-item-visible"
                        batchStepMs={110}
                        className="py-3 px-1.5 rounded-xl border border-white/25 bg-black/35 backdrop-blur-sm"
                      >
                        <div
                          className="text-2xl font-semibold tabular-nums text-white"
                          style={{ fontFamily: displayFont }}
                        >
                          {String(unit.value).padStart(2, '0')}
                        </div>
                        <div className="text-[10px] tracking-wider text-white/75 mt-0.5">
                          {unit.label}
                        </div>
                      </ScrollRevealItem>
                    ))}
                  </div>
                </div>
              </div>
            ) : blockDesign.countdownStyle === 'editorial-strip' ? (
              <div
                className="grid grid-cols-4 border-y py-4 max-w-md mx-auto divide-x"
                style={{ borderColor: st.border }}
              >
                {units.map((unit) => (
                  <ScrollRevealItem
                    key={unit.label}
                    baseClass="reveal-item reveal-child-up"
                    visibleClass="reveal-item-visible"
                    batchStepMs={110}
                    className="text-center px-2"
                    style={{ borderColor: st.border }}
                  >
                    <div
                      className="text-3xl font-semibold tabular-nums"
                      style={{ fontFamily: displayFont, color: st.primary }}
                    >
                      {String(unit.value).padStart(2, '0')}
                    </div>
                    <div className="text-[10px] tracking-[0.18em] mt-1" style={{ color: st.mutedText }}>
                      {unit.label}
                    </div>
                  </ScrollRevealItem>
                ))}
              </div>
            ) : (
              <div className="grid grid-cols-4 gap-2.5 max-w-md mx-auto">
                {units.map((unit) => {
                  const isArchCapsule = blockDesign.countdownStyle === 'arch-capsule';
                  const isRoyalGrid = blockDesign.countdownStyle === 'royal-grid';
                  return (
                    <ScrollRevealItem
                      key={unit.label}
                      baseClass="reveal-item reveal-child-zoom"
                      visibleClass="reveal-item-visible"
                      batchStepMs={110}
                      className="py-4 px-2 text-center border"
                      style={{
                        backgroundColor: st.surface,
                        borderColor: isRoyalGrid ? st.primary : st.border,
                        borderRadius: isArchCapsule
                          ? '999px 999px 14px 14px'
                          : isRoyalGrid
                            ? '6px'
                            : '16px',
                      }}
                    >
                      <div
                        className="text-2xl font-semibold tabular-nums"
                        style={{ fontFamily: displayFont, color: st.primary }}
                      >
                        {String(unit.value).padStart(2, '0')}
                      </div>
                      <div className="text-[11px] mt-0.5" style={{ color: st.mutedText }}>
                        {unit.label}
                      </div>
                    </ScrollRevealItem>
                  );
                })}
              </div>
            )}
          </ScrollRevealSection>
        );
      }

      case 'ceremony':
      case 'reception': {
        const isCeremony = section.id === 'ceremony';
        const st = getSectionTheme(section.id);
        const bg = getSectionBackdrop(section.id);
        const title = isCeremony ? c.ceremonyTitle : c.receptionTitle;
        const date = isCeremony ? c.ceremonyDate : c.receptionDate;
        const time = isCeremony ? c.ceremonyTime : c.receptionTime;
        const venue = isCeremony ? c.ceremonyVenue : c.receptionVenue;
        const address = isCeremony ? c.ceremonyAddress : c.receptionAddress;
        const Icon = isCeremony ? Calendar : Heart;
        const eventPhoto = hidePhotos
          ? ''
          : isCeremony
            ? c.galleryPhotos?.[0] || c.coverPhoto
            : c.galleryPhotos?.[1] || c.coverPhoto;

        if (!isFreshAi && !bg && isFreshReferenceVariant(effectiveHeroVariant)) {
          const pal = FRESH_REF_PALETTES[effectiveHeroVariant];
          const mapSearchQuery = c.mapsQuery?.trim() || address?.trim() || venue?.trim() || '';
          const mapsLink =
            c.mapsUrl?.trim() ||
            ((hasSection('maps') || hasSection('location')) && mapSearchQuery
              ? `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(mapSearchQuery)}`
              : undefined);
          return (
            <ScrollRevealSection
              key={`${section.id}-${animationPreset}`}
              preset={animationPreset}
              sectionId={section.id}
              themeBgColor={pal.surface}
              className={`relative overflow-hidden px-5 ${isCeremony ? 'pt-10 pb-4' : 'pt-3 pb-10'}`}
              style={{ backgroundColor: pal.surface, color: pal.text }}
            >
              <FreshReferenceEventCard
                variant={effectiveHeroVariant}
                displayFont={displayFont}
                title={title}
                date={date}
                time={time}
                venue={venue}
                address={address}
                mapsUrl={mapsLink}
                isCeremony={isCeremony}
              />
            </ScrollRevealSection>
          );
        }

        return (
          <ScrollRevealSection
            key={`${section.id}-${animationPreset}-${blockDesign.eventStyle}`}
            preset={animationPreset}
            sectionId={section.id}
            backdrop={bg}
            themeBgColor={mergedTheme.background}
            className={
              blockDesign.eventStyle === 'highland-chapel-card' && !bg
                ? isCeremony
                  ? 'relative overflow-hidden px-5 pt-10 pb-5'
                  : 'relative overflow-hidden px-5 pt-2 pb-10'
                : bg
                  ? 'py-10 px-6'
                  : isCeremony
                    ? 'px-6 pb-5'
                    : 'px-6 pb-8'
            }
            style={{
              color: blockDesign.eventStyle === 'highland-chapel-card' && !bg ? '#FFFFFF' : st.text,
              backgroundColor:
                blockDesign.eventStyle === 'highland-chapel-card' && !bg ? mistyPack.bandBg : undefined,
            }}
          >
            {blockDesign.eventStyle === 'highland-chapel-card' ? (
              <div className="relative max-w-sm mx-auto">
                {/* Screen 05 Lokasi header band shown above Ceremony */}
                {isCeremony && (
                  <div className="relative text-center mb-6 px-2 reveal-child reveal-child-up">
                    <img
                      src={mistyPack.floralSide}
                      alt=""
                      aria-hidden="true"
                      className="absolute -top-8 -left-10 w-24 h-auto pointer-events-none select-none opacity-90 floral-sway-left"
                    />
                    <img
                      src={mistyPack.floralSide}
                      alt=""
                      aria-hidden="true"
                      className="absolute -top-8 -right-10 w-24 h-auto pointer-events-none select-none opacity-90 floral-sway-right"
                    />
                    <h2
                      className="relative z-10 text-3xl font-normal text-white mb-2"
                      style={{ fontFamily: displayFont }}
                    >
                      Lokasi
                    </h2>
                    <p className="relative z-10 text-[11px] leading-relaxed text-white/90">
                      Dengan penuh rasa hormat kami mengharapkan kehadiran Bapak/Ibu/Saudara sekalian pada Acara Pernikahan kami yang akan kami laksanakan pada:
                    </p>
                    <p className="relative z-10 text-sm font-semibold text-white mt-2">
                      {date}
                    </p>
                  </div>
                )}

                {/* Mountain Chapel Card with Translucent Ogee Arch inside */}
                {(() => {
                  const parsedDate = new Date(c.weddingDateIso);
                  const validDate = !Number.isNaN(parsedDate.getTime());
                  const dayNum = validDate
                    ? String(parsedDate.getDate()).padStart(2, '0')
                    : '08';
                  const dayName = validDate
                    ? parsedDate.toLocaleDateString('id-ID', { weekday: 'long' })
                    : '';
                  const monthYear = validDate
                    ? parsedDate.toLocaleDateString('id-ID', { month: 'long', year: 'numeric' })
                    : date;
                  return (
                    <div
                      className={`relative overflow-hidden shadow-[0_12px_28px_rgba(32,50,38,0.2)] pt-6 pb-8 px-4 reveal-child ${
                        mistyPack.cardOuterClass
                      } ${
                        isCeremony ? 'reveal-child-right reveal-delay-1' : 'reveal-child-left reveal-delay-1'
                      }`}
                    >
                      <SafeImage
                        src={mistyPack.bgImage}
                        alt={title}
                        className="absolute inset-0 w-full h-full object-cover object-bottom"
                      />
                      <div
                        className="absolute inset-0 pointer-events-none"
                        style={{ background: mistyPack.splashScrim }}
                      />
                      <OgeeMedallionFrame
                        frameShape={mistyPack.frameShape}
                        className="relative z-10 w-full min-h-[300px] mx-auto"
                        strokeColor={mistyPack.medallionStroke}
                      >
                        <div
                          className="w-full min-h-[300px] flex flex-col items-center justify-center text-center px-7 py-10 backdrop-blur-[2px]"
                          style={{
                            background: mistyPack.medallionGradient,
                            color: mistyPack.textColor,
                          }}
                        >
                          <h3
                            className="text-2xl font-normal mb-2"
                            style={{ fontFamily: displayFont, color: mistyPack.textColor }}
                          >
                            {title}
                          </h3>
                          {dayName && (
                            <p className="text-xs" style={{ color: mistyPack.mutedColor }}>
                              {dayName},
                            </p>
                          )}
                          <div
                            className="text-4xl font-normal leading-none my-1 tabular-nums"
                            style={{ fontFamily: displayFont, color: mistyPack.textColor }}
                          >
                            {dayNum}
                          </div>
                          <p className="text-xs font-medium" style={{ color: mistyPack.kickerColor }}>
                            {monthYear}
                          </p>
                          {time?.trim() && (
                            <p
                              className="text-[11px] mt-1.5 inline-flex items-center gap-1"
                              style={{ color: mistyPack.mutedColor }}
                            >
                              <Clock className="w-3 h-3" /> {time}
                            </p>
                          )}
                          {(venue?.trim() || address?.trim()) && (
                            <>
                              <div
                                className="w-10 h-px my-3 opacity-60"
                                style={{ backgroundColor: mistyPack.bandBg }}
                              />
                              {venue?.trim() && (
                                <p className="text-xs font-semibold" style={{ color: mistyPack.textColor }}>
                                  {venue}
                                </p>
                              )}
                              {address?.trim() && (
                                <p
                                  className="text-[11px] mt-0.5 leading-relaxed max-w-[210px]"
                                  style={{ color: mistyPack.mutedColor }}
                                >
                                  {address}
                                </p>
                              )}
                            </>
                          )}
                        </div>
                      </OgeeMedallionFrame>
                    </div>
                  );
                })()}
              </div>
            ) : blockDesign.eventStyle === 'photo-backdrop-card' ? (
              <div
                className={`relative overflow-hidden border p-7 text-center text-[#FAF6EE] reveal-child ${
                  isCeremony ? 'reveal-child-right' : 'reveal-child-left'
                }`}
                style={{
                  borderColor: st.primary,
                  borderRadius: template.layout.cardRadius,
                  background: `linear-gradient(155deg, ${st.surface}, #181410)`,
                }}
              >
                {!hidePhotos && eventPhoto?.trim() && (
                  <SafeImage
                    src={eventPhoto}
                    alt={title}
                    className="absolute inset-0 w-full h-full object-cover scale-105"
                  />
                )}
                <div
                  className="absolute inset-0"
                  style={{
                    background:
                      'linear-gradient(180deg, rgba(16,13,11,0.52) 0%, rgba(16,13,11,0.78) 60%, rgba(16,13,11,0.88) 100%)',
                  }}
                />
                <div
                  className="absolute inset-2.5 border pointer-events-none"
                  style={{ borderColor: 'rgba(232,198,136,0.38)', borderRadius: '10px' }}
                />
                <div className="relative z-10">
                  <Icon className="w-5 h-5 mx-auto mb-2 text-[#E8C688] reveal-child reveal-child-zoom reveal-delay-1" />
                  <h3 className="text-2xl font-semibold mb-2 text-white reveal-child reveal-child-up reveal-delay-1" style={{ fontFamily: displayFont }}>
                    {title}
                  </h3>
                  {date?.trim() && (
                    <p className="text-sm font-medium text-white/95 reveal-child reveal-child-up reveal-delay-2">{date}</p>
                  )}
                  {time?.trim() && (
                    <p className="text-xs mt-1 inline-flex items-center gap-1 text-[#E8C688] reveal-child reveal-child-up reveal-delay-2">
                      <Clock className="w-3.5 h-3.5" /> {time}
                    </p>
                  )}
                  {(venue?.trim() || address?.trim()) && (
                    <>
                      <SectionDivider style={template.decorations.dividerStyle} color="#E8C688" />
                      {venue?.trim() && (
                        <p className="text-sm font-semibold text-white reveal-child reveal-child-up reveal-delay-3">{venue}</p>
                      )}
                      {address?.trim() && (
                        <p className="text-xs mt-1 max-w-xs mx-auto text-white/80 leading-relaxed reveal-child reveal-child-up reveal-delay-3">
                          {address}
                        </p>
                      )}
                    </>
                  )}
                </div>
              </div>
            ) : blockDesign.eventStyle === 'editorial-ledger' ? (
              <div className="py-5 border-t text-left" style={{ borderColor: st.border }}>
                <div className="flex items-baseline justify-between gap-3 mb-2 reveal-child reveal-child-left">
                  <h3 className="text-2xl font-semibold" style={{ fontFamily: displayFont, color: st.primary }}>
                    {title}
                  </h3>
                  <span className="font-mono text-xs tabular-nums" style={{ color: st.mutedText }}>
                    {isCeremony ? '01' : '02'}
                  </span>
                </div>
                {(date?.trim() || time?.trim()) && (
                  <p className="text-sm font-medium reveal-child reveal-child-up reveal-delay-1">
                    {[date?.trim(), time?.trim()].filter(Boolean).join(' · ')}
                  </p>
                )}
                {venue?.trim() && (
                  <p className="text-sm font-medium mt-2 reveal-child reveal-child-up reveal-delay-2">{venue}</p>
                )}
                {address?.trim() && (
                  <p className="text-xs mt-1 leading-relaxed reveal-child reveal-child-up reveal-delay-2" style={{ color: st.mutedText }}>
                    {address}
                  </p>
                )}
              </div>
            ) : (
              <div
                className={`p-6 border text-center relative overflow-hidden reveal-child ${
                  isCeremony ? 'reveal-child-right' : 'reveal-child-left'
                } ${
                  blockDesign.eventStyle === 'postcard-stamp' && !isSeamlessTheme ? 'border-dashed' : ''
                } ${isSeamlessTheme ? 'backdrop-blur-[6px] shadow-[0_14px_36px_-22px_rgba(58,44,24,0.24)]' : ''}`}
                style={{
                  backgroundColor: st.surface,
                  borderColor: blockDesign.eventStyle === 'gilded-plaque' ? st.primary : st.border,
                  borderRadius:
                    blockDesign.eventStyle === 'arched-sanctuary'
                      ? '140px 140px 20px 20px'
                      : template.layout.cardRadius,
                  boxShadow:
                    blockDesign.eventStyle === 'gilded-plaque'
                      ? `inset 0 0 0 4px ${mergedTheme.background}, inset 0 0 0 5px ${st.border}`
                      : undefined,
                }}
              >
                {blockDesign.eventStyle === 'arched-sanctuary' && (
                  <BotanicalHeaderCrown motif={ornamentMotif} color={st.primary} />
                )}
                <Icon className="w-5 h-5 mx-auto mb-2 reveal-child reveal-child-zoom reveal-delay-1" style={{ color: st.primary }} />
                <h3 className="text-xl font-semibold mb-2 reveal-child reveal-child-up reveal-delay-1" style={{ fontFamily: displayFont }}>
                  {title}
                </h3>
                {date?.trim() && (
                  <p className="text-sm font-medium reveal-child reveal-child-up reveal-delay-2">{date}</p>
                )}
                {time?.trim() && (
                  <p className="text-xs mt-1 inline-flex items-center gap-1 reveal-child reveal-child-up reveal-delay-2" style={{ color: st.mutedText }}>
                    <Clock className="w-3.5 h-3.5" /> {time}
                  </p>
                )}
                {(venue?.trim() || address?.trim()) && (
                  <>
                    <SectionDivider style={template.decorations.dividerStyle} color={st.primary} />
                    {venue?.trim() && (
                      <p className="text-sm font-medium reveal-child reveal-child-up reveal-delay-3">{venue}</p>
                    )}
                    {address?.trim() && (
                      <p className="text-xs mt-1 max-w-xs mx-auto reveal-child reveal-child-up reveal-delay-3" style={{ color: st.mutedText }}>
                        {address}
                      </p>
                    )}
                  </>
                )}
              </div>
            )}
          </ScrollRevealSection>
        );
      }

      case 'love_story': {
        const st = getSectionTheme('love_story');
        const bg = getSectionBackdrop('love_story');
        const storyPhotoMode = hidePhotos
          ? 'none'
          : c.storyPhotoMode ||
            (blockDesign.storyStyle === 'sand-story-spray' ||
            blockDesign.storyStyle === 'highland-dome-story'
              ? 'single-cover'
              : blockDesign.storyStyle === 'photo-magazine' ||
                  (c.loveStory || []).some((it) => Boolean(it.photoUrl?.trim()))
                ? 'per-story'
                : 'none');
        const storyCoverSrc = hidePhotos
          ? ''
          : c.storyCoverPhoto?.trim() || c.galleryPhotos?.[0] || c.coverPhoto;
        const resolveStoryItemPhoto = (
          itemPhoto: string | undefined,
          idx: number,
          fallbackToGallery: boolean
        ) => {
          if (hidePhotos) return '';
          if (itemPhoto?.trim()) return itemPhoto.trim();
          if (!fallbackToGallery) return '';
          return galleryItems.length > 0
            ? galleryItems[idx % galleryItems.length]
            : c.coverPhoto;
        };

        if (!isFreshAi && !bg && isFreshReferenceVariant(effectiveHeroVariant)) {
          const pal = FRESH_REF_PALETTES[effectiveHeroVariant];
          return (
            <ScrollRevealSection
              key={`${section.id}-${animationPreset}`}
              preset={animationPreset}
              sectionId="love_story"
              themeBgColor={pal.bg}
              className="relative overflow-hidden px-5 py-12"
              style={{ backgroundColor: pal.bg, color: pal.text }}
            >
              <FreshReferenceStory
                variant={effectiveHeroVariant}
                displayFont={displayFont}
                stories={c.loveStory || []}
              />
            </ScrollRevealSection>
          );
        }

        return (
          <ScrollRevealSection
            key={`${section.id}-${animationPreset}-${blockDesign.storyStyle}-${storyPhotoMode}`}
            preset={animationPreset}
            sectionId="love_story"
            backdrop={bg}
            themeBgColor={mergedTheme.background}
            className={
              blockDesign.storyStyle === 'highland-dome-story' && !bg
                ? 'relative overflow-hidden pb-12 px-6 pt-0'
                : bg
                  ? 'py-12 px-6'
                  : sectionPad
            }
            style={{
              color: st.text,
              backgroundColor:
                blockDesign.storyStyle === 'highland-dome-story' && !bg ? mistyPack.baseBg : undefined,
            }}
          >
            {blockDesign.storyStyle === 'highland-dome-story' && !bg && (
              <>
                <SafeImage
                  src={mistyPack.bgImage}
                  alt=""
                  className="absolute inset-0 w-full h-full object-cover object-center opacity-35 pointer-events-none"
                />
                <div
                  className="absolute inset-0 pointer-events-none"
                  style={{ background: mistyPack.storyScrim }}
                />
              </>
            )}

            {/* Screen 04: Misty hanging semi-circular dome photo emerging from top edge */}
            {blockDesign.storyStyle === 'highland-dome-story' ? (
              <div className="relative z-10 max-w-sm mx-auto text-center">
                {storyPhotoMode === 'single-cover' && storyCoverSrc && (
                    <button
                      type="button"
                      onClick={() => setLightboxImg(storyCoverSrc)}
                      className={`group block w-72 sm:w-80 h-56 mx-auto mb-7 overflow-hidden shadow-[0_12px_28px_rgba(43,59,50,0.18)] focus:outline-none reveal-child reveal-child-zoom ${mistyPack.storyDomeClass}`}
                    >
                    <SafeImage
                      src={storyCoverSrc}
                      alt="Foto kisah cinta"
                      className="w-full h-full object-cover object-top transition-transform duration-700 group-hover:scale-105"
                    />
                  </button>
                )}

                <div className={`${storyPhotoMode === 'single-cover' ? 'mb-5' : 'pt-10 mb-5'} reveal-child reveal-child-down`}>
                  <h2
                    className="text-3xl font-normal"
                    style={{ fontFamily: displayFont, color: mistyPack.textColor }}
                  >
                    Our Story
                  </h2>
                </div>

                <div className="space-y-5 text-center">
                  {(c.loveStory || []).map((item, idx) => {
                    const itemImg =
                      storyPhotoMode === 'per-story'
                        ? resolveStoryItemPhoto(item.photoUrl, idx, false)
                        : '';
                    const dirClass = idx % 2 === 0 ? 'reveal-child-left' : 'reveal-child-right';
                    return (
                      <ScrollRevealItem
                        key={item.id}
                        baseClass={`reveal-item ${dirClass}`}
                        visibleClass="reveal-item-visible"
                        batchStepMs={220}
                        className="space-y-2.5"
                      >
                        {itemImg && (
                          <button
                            type="button"
                            onClick={() => setLightboxImg(itemImg)}
                            className="group block w-full aspect-[16/10] rounded-2xl overflow-hidden shadow-sm border border-white/80 focus:outline-none"
                          >
                            <SafeImage
                              src={itemImg}
                              alt={item.title}
                              className="w-full h-full object-cover transition-transform duration-700 group-hover:scale-105"
                            />
                          </button>
                        )}
                        <div className="space-y-1">
                          <p
                            className="text-[11px] font-medium tracking-widest tabular-nums"
                            style={{ color: mergedTheme.primary || mistyPack.mutedColor }}
                          >
                            {item.year} · {item.title}
                          </p>
                          <p
                            className="text-xs italic leading-relaxed"
                            style={{ color: mistyPack.kickerColor }}
                          >
                            {item.description}
                          </p>
                        </div>
                      </ScrollRevealItem>
                    );
                  })}
                </div>
              </div>
            ) : (
              <>
                <div className={`${blockDesign.storyStyle === 'editorial-chapters' ? 'text-left mb-5' : 'text-center mb-6'} reveal-child reveal-child-down`}>
                  <p className="text-xs tracking-widest mb-1" style={{ color: st.primary }}>
                    Perjalanan Kami
                  </p>
                  <h2 className="text-2xl font-semibold" style={{ fontFamily: displayFont }}>
                    Kisah Cinta
                  </h2>
                </div>

                {/* Cover Foto Keseluruhan Cerita untuk gaya non-sand-story-spray saat mode single-cover */}
                {storyPhotoMode === 'single-cover' &&
                  blockDesign.storyStyle !== 'sand-story-spray' &&
                  storyCoverSrc && (
                    <button
                      type="button"
                      onClick={() => setLightboxImg(storyCoverSrc)}
                      className="group block w-full mb-5 overflow-hidden border shadow-sm focus:outline-none reveal-child reveal-child-zoom reveal-delay-1"
                      style={{
                        borderColor: st.border,
                        borderRadius: template.layout.cardRadius,
                      }}
                    >
                      <div className="aspect-[16/10] w-full overflow-hidden">
                        <SafeImage
                          src={storyCoverSrc}
                          alt="Foto cover kisah cinta"
                          className="w-full h-full object-cover transition-transform duration-700 group-hover:scale-105"
                        />
                      </div>
                    </button>
                  )}

            {blockDesign.storyStyle === 'sand-story-spray' ? (
              <div className="max-w-sm mx-auto text-center">
                {storyPhotoMode === 'single-cover' && storyCoverSrc && (
                  <div className="relative mb-6 reveal-child reveal-child-zoom reveal-delay-1">
                    <img
                      src={GENERATED_ASSETS.watercolorCornerRose}
                      alt=""
                      aria-hidden="true"
                      className="absolute -bottom-8 -left-7 w-28 h-28 object-contain drop-shadow-[0_3px_8px_rgba(42,36,32,0.08)] -scale-x-100 pointer-events-none select-none"
                    />
                    <img
                      src={GENERATED_ASSETS.watercolorCornerRose}
                      alt=""
                      aria-hidden="true"
                      className="absolute -bottom-8 -right-7 w-28 h-28 object-contain drop-shadow-[0_3px_8px_rgba(42,36,32,0.08)] pointer-events-none select-none"
                    />
                    <button
                      type="button"
                      onClick={() => setLightboxImg(storyCoverSrc)}
                      className="relative z-10 block w-full aspect-[16/10] rounded-2xl overflow-hidden shadow-sm border border-[#EAE0D2] focus:outline-none group"
                    >
                      <SafeImage
                        src={storyCoverSrc}
                        alt="Kisah cinta mempelai"
                        className="w-full h-full object-cover transition-transform duration-700 group-hover:scale-105"
                      />
                    </button>
                  </div>
                )}
                {storyPhotoMode === 'none' && (
                  <div className="max-w-[180px] mx-auto mb-4 pointer-events-none select-none reveal-child reveal-child-zoom">
                    <img
                      src={GENERATED_ASSETS.watercolorBouquetDivider}
                      alt=""
                      aria-hidden="true"
                      className="w-full h-auto drop-shadow-[0_3px_8px_rgba(42,36,32,0.07)]"
                    />
                  </div>
                )}
                <div className="relative z-10 space-y-5 pt-2 text-center">
                  {(c.loveStory || []).map((item, idx) => {
                    const itemImg =
                      storyPhotoMode === 'per-story'
                        ? resolveStoryItemPhoto(item.photoUrl, idx, false)
                        : '';
                    return (
                      <ScrollRevealItem
                        key={item.id}
                        baseClass={`reveal-item ${idx % 2 === 0 ? 'reveal-child-left' : 'reveal-child-right'}`}
                        visibleClass="reveal-item-visible"
                        batchStepMs={220}
                        className="space-y-2"
                      >
                        {itemImg && (
                          <button
                            type="button"
                            onClick={() => setLightboxImg(itemImg)}
                            className="block w-full aspect-[16/10] rounded-2xl overflow-hidden shadow-sm border border-[#EAE0D2] focus:outline-none group"
                          >
                            <SafeImage
                              src={itemImg}
                              alt={item.title}
                              className="w-full h-full object-cover transition-transform duration-700 group-hover:scale-105"
                            />
                          </button>
                        )}
                        <div className="space-y-1">
                          <p className="text-[11px] font-medium tracking-widest tabular-nums" style={{ color: st.primary }}>
                            {item.year} · {item.title}
                          </p>
                          <p className="text-xs leading-relaxed" style={{ color: st.mutedText }}>
                            {item.description}
                          </p>
                        </div>
                      </ScrollRevealItem>
                    );
                  })}
                </div>
              </div>
            ) : blockDesign.storyStyle === 'photo-magazine' ? (
              <div className="space-y-4">
                {(c.loveStory || []).map((item, idx) => {
                  const storyImg =
                    storyPhotoMode === 'per-story'
                      ? resolveStoryItemPhoto(item.photoUrl, idx, true)
                      : '';
                  return (
                    <ScrollRevealItem
                      key={item.id}
                      baseClass={`reveal-item ${idx % 2 === 0 ? 'reveal-child-left' : 'reveal-child-right'}`}
                      visibleClass="reveal-item-visible"
                      batchStepMs={220}
                    >
                      <div
                        className="relative overflow-hidden border"
                        style={{
                          borderColor: st.border,
                          borderRadius: template.layout.cardRadius,
                          backgroundColor: st.surface,
                        }}
                      >
                        {storyImg ? (
                          <button
                            type="button"
                            onClick={() => setLightboxImg(storyImg)}
                            className="relative block w-full h-36 overflow-hidden text-left focus:outline-none group"
                          >
                            <SafeImage
                              src={storyImg}
                              alt={item.title}
                              className="w-full h-full object-cover transition-transform duration-700 group-hover:scale-105"
                            />
                            <div
                              className="absolute inset-0"
                              style={{
                                background:
                                  'linear-gradient(180deg, rgba(16,13,11,0.04) 0%, rgba(16,13,11,0.18) 45%, rgba(16,13,11,0.78) 100%)',
                              }}
                            />
                            <div className="absolute bottom-2.5 left-4 right-4 flex items-baseline justify-between text-white">
                              <h4 className="text-base font-semibold" style={{ fontFamily: displayFont }}>
                                {item.title}
                              </h4>
                              <span className="font-mono text-xs tabular-nums text-[#E8C688]">
                                {item.year}
                              </span>
                            </div>
                          </button>
                        ) : (
                          <div className="px-4 pt-4 pb-1 flex items-baseline justify-between gap-2">
                            <h4 className="text-base font-semibold" style={{ fontFamily: displayFont }}>
                              {item.title}
                            </h4>
                            <span className="font-mono text-xs tabular-nums" style={{ color: st.primary }}>
                              {item.year}
                            </span>
                          </div>
                        )}
                        <p className="p-4 pt-3 text-xs leading-relaxed" style={{ color: st.mutedText }}>
                          {item.description}
                        </p>
                      </div>
                    </ScrollRevealItem>
                  );
                })}
              </div>
            ) : blockDesign.storyStyle === 'editorial-chapters' ? (
              <div className="divide-y border-y" style={{ borderColor: st.border }}>
                {(c.loveStory || []).map((item, idx) => {
                  const itemImg =
                    storyPhotoMode === 'per-story'
                      ? resolveStoryItemPhoto(item.photoUrl, idx, false)
                      : '';
                  return (
                    <ScrollRevealItem
                      key={item.id}
                      baseClass={`reveal-item ${idx % 2 === 0 ? 'reveal-child-left' : 'reveal-child-right'}`}
                      visibleClass="reveal-item-visible"
                      batchStepMs={220}
                      className="py-4 text-left space-y-2.5"
                      style={{ borderColor: st.border }}
                    >
                      {itemImg && (
                        <button
                          type="button"
                          onClick={() => setLightboxImg(itemImg)}
                          className="block w-full aspect-[16/9] overflow-hidden border focus:outline-none group"
                          style={{ borderColor: st.border, borderRadius: '4px' }}
                        >
                          <SafeImage
                            src={itemImg}
                            alt={item.title}
                            className="w-full h-full object-cover transition-transform duration-700 group-hover:scale-105"
                          />
                        </button>
                      )}
                      <div>
                        <div className="flex items-baseline justify-between gap-2 mb-1">
                          <h4 className="text-base font-semibold" style={{ fontFamily: displayFont }}>
                            {item.title}
                          </h4>
                          <span className="font-mono text-xs tabular-nums" style={{ color: st.primary }}>
                            0{idx + 1} / {item.year}
                          </span>
                        </div>
                        <p className="text-xs leading-relaxed" style={{ color: st.mutedText }}>
                          {item.description}
                        </p>
                      </div>
                    </ScrollRevealItem>
                  );
                })}
              </div>
            ) : blockDesign.storyStyle === 'vertical-timeline' ? (
              <div className="relative pl-6 space-y-5">
                <span
                  className="absolute left-2 top-2 bottom-2 w-px opacity-45"
                  style={{ backgroundColor: st.primary }}
                />
                {(c.loveStory || []).map((item, idx) => {
                  const itemImg =
                    storyPhotoMode === 'per-story'
                      ? resolveStoryItemPhoto(item.photoUrl, idx, false)
                      : '';
                  return (
                    <ScrollRevealItem
                      key={item.id}
                      baseClass={`reveal-item ${idx % 2 === 0 ? 'reveal-child-right' : 'reveal-child-left'}`}
                      visibleClass="reveal-item-visible"
                      batchStepMs={220}
                      className="relative"
                    >
                      <span
                        className="absolute -left-[20px] top-4 w-2.5 h-2.5 rounded-full border-2"
                        style={{ backgroundColor: mergedTheme.background, borderColor: st.primary }}
                      />
                      <div
                        className="border text-left overflow-hidden"
                        style={{
                          backgroundColor: st.surface,
                          borderColor: st.border,
                          borderRadius: template.layout.cardRadius,
                        }}
                      >
                        {itemImg && (
                          <button
                            type="button"
                            onClick={() => setLightboxImg(itemImg)}
                            className="block w-full aspect-[16/9] overflow-hidden focus:outline-none group"
                          >
                            <SafeImage
                              src={itemImg}
                              alt={item.title}
                              className="w-full h-full object-cover transition-transform duration-700 group-hover:scale-105"
                            />
                          </button>
                        )}
                        <div className="p-4">
                          <div className="text-xs font-semibold tabular-nums mb-0.5" style={{ color: st.primary }}>
                            {item.year}
                          </div>
                          <h4 className="text-base font-semibold mb-1" style={{ fontFamily: displayFont }}>
                            {item.title}
                          </h4>
                          <p className="text-xs leading-relaxed" style={{ color: st.mutedText }}>
                            {item.description}
                          </p>
                        </div>
                      </div>
                    </ScrollRevealItem>
                  );
                })}
              </div>
            ) : (
              <div className="space-y-4">
                {(c.loveStory || []).map((item, idx) => {
                  const itemImg =
                    storyPhotoMode === 'per-story'
                      ? resolveStoryItemPhoto(item.photoUrl, idx, false)
                      : '';
                  return (
                    <ScrollRevealItem
                      key={item.id}
                      baseClass={`reveal-item ${idx % 2 === 0 ? 'reveal-child-left' : 'reveal-child-right'}`}
                      visibleClass="reveal-item-visible"
                      batchStepMs={220}
                    >
                      <div
                        className={`border text-center overflow-hidden ${
                          blockDesign.storyStyle === 'postcard-notes' && !isSeamlessTheme ? 'border-dashed' : ''
                        } ${isSeamlessTheme ? 'backdrop-blur-[6px] shadow-[0_14px_34px_-22px_rgba(58,44,24,0.22)]' : ''}`}
                        style={{
                          backgroundColor: st.surface,
                          borderColor: blockDesign.storyStyle === 'royal-chronicle' ? st.primary : st.border,
                          borderRadius: template.layout.cardRadius,
                        }}
                      >
                        {itemImg && (
                          <button
                            type="button"
                            onClick={() => setLightboxImg(itemImg)}
                            className="block w-full aspect-[16/9] overflow-hidden focus:outline-none group"
                          >
                            <SafeImage
                              src={itemImg}
                              alt={item.title}
                              className="w-full h-full object-cover transition-transform duration-700 group-hover:scale-105"
                            />
                          </button>
                        )}
                        <div className="p-5">
                          <div className="text-xs font-semibold tracking-widest tabular-nums mb-1" style={{ color: st.primary }}>
                            ✦ {item.year} ✦
                          </div>
                          <h4 className="text-base font-semibold mb-1.5" style={{ fontFamily: displayFont }}>
                            {item.title}
                          </h4>
                          <p className="text-xs leading-relaxed max-w-sm mx-auto" style={{ color: st.mutedText }}>
                            {item.description}
                          </p>
                        </div>
                      </div>
                    </ScrollRevealItem>
                  );
                })}
              </div>
            )}
              </>
            )}
          </ScrollRevealSection>
        );
      }

      case 'gallery': {
        const st = getSectionTheme('gallery');
        const bg = getSectionBackdrop('gallery');
        return (
          <ScrollRevealSection
            key={`${section.id}-${animationPreset}-${blockDesign.galleryStyle}`}
            preset={animationPreset}
            sectionId="gallery"
            backdrop={bg}
            themeBgColor={mergedTheme.background}
            className={bg ? 'py-12 px-6' : sectionPad}
            style={{ color: st.text }}
          >
            <div
              className={`${
                blockDesign.galleryStyle === 'editorial-filmstrip' ? 'text-left' : 'text-center'
              } mb-5 reveal-child reveal-child-up`}
            >
              <p className="text-xs tracking-widest mb-1" style={{ color: st.primary }}>
                Momen Abadi
              </p>
              <h2 className="text-2xl font-semibold" style={{ fontFamily: displayFont }}>
                Galeri Foto
              </h2>
            </div>
            <div
              className={
                blockDesign.galleryStyle === 'sand-journal-grid'
                  ? 'grid grid-cols-2 gap-2.5'
                  : 'grid grid-cols-2 gap-3'
              }
            >
              {galleryItems.map((photoUrl, idx) => {
                const isSandGrid = blockDesign.galleryStyle === 'sand-journal-grid';
                const isMasonry = blockDesign.galleryStyle === 'masonry-showcase';
                const isFeaturedWide =
                  !isSandGrid &&
                  (blockDesign.galleryStyle === 'editorial-filmstrip' ||
                    blockDesign.galleryStyle === 'arched-mosaic' ||
                    isMasonry) &&
                  idx === 0;
                const isPolaroid = blockDesign.galleryStyle === 'polaroid-keepsake';
                const isArchedTile = blockDesign.galleryStyle === 'arched-mosaic' && idx > 0;
                const isGilded = blockDesign.galleryStyle === 'gilded-gallery';

                return (
                  <ScrollRevealItem
                    key={`${photoUrl}-${idx}`}
                    baseClass={`reveal-item ${idx % 2 === 0 ? 'reveal-child-zoom' : 'reveal-child-up'}`}
                    visibleClass="reveal-item-visible"
                    batchStepMs={170}
                    className={isFeaturedWide ? 'col-span-2' : ''}
                  >
                    <button
                      type="button"
                      onClick={() => setLightboxImg(photoUrl)}
                      className={`group relative w-full overflow-hidden border focus:outline-none transition-transform duration-500 ${
                        isFeaturedWide
                          ? 'aspect-[16/10]'
                          : isMasonry && idx % 2 === 1
                            ? 'aspect-[3/4]'
                            : 'aspect-[4/3]'
                      } ${isPolaroid ? 'p-1.5 pb-4 bg-white shadow-sm hover:-translate-y-0.5' : ''}`}
                      style={{
                        borderColor: isGilded ? st.primary : st.border,
                        borderRadius: isSandGrid
                          ? '12px'
                          : isArchedTile
                            ? '80px 80px 12px 12px'
                            : isPolaroid
                              ? '8px'
                              : blockDesign.galleryStyle === 'editorial-filmstrip'
                                ? '2px'
                                : template.layout.cardRadius,
                      }}
                    >
                      <SafeImage
                        src={photoUrl}
                        alt={`Momen galeri pernikahan ${idx + 1}`}
                        className={`w-full h-full object-cover transition-transform duration-700 group-hover:scale-105 ${
                          isPolaroid ? 'rounded-[4px]' : ''
                        }`}
                      />
                    </button>
                  </ScrollRevealItem>
                );
              })}
            </div>
          </ScrollRevealSection>
        );
      }

      case 'location':
        return (
          <ScrollRevealSection
            key={`${section.id}-${animationPreset}`}
            preset={animationPreset}
            sectionId="location"
            className="px-6 pt-4 pb-3 text-center"
          >
            <MapPin
              className="w-5 h-5 mx-auto mb-2 reveal-child reveal-child-down"
              style={{ color: mergedTheme.primary }}
            />
            <h2
              className="text-2xl font-semibold mb-1 reveal-child reveal-child-left reveal-delay-1"
              style={{ fontFamily: displayFont }}
            >
              Lokasi Acara
            </h2>
            <p className="text-sm font-medium reveal-child reveal-child-right reveal-delay-2">
              {c.ceremonyVenue}
            </p>
            <p
              className="text-xs mt-1 max-w-sm mx-auto reveal-child reveal-child-up reveal-delay-3"
              style={{ color: mergedTheme.mutedText }}
            >
              {c.ceremonyAddress}
            </p>
          </ScrollRevealSection>
        );

      case 'maps': {
        const mapSearchQuery =
          c.mapsQuery?.trim() ||
          c.ceremonyAddress?.trim() ||
          c.ceremonyVenue?.trim() ||
          c.receptionVenue?.trim() ||
          '';
        const hasValidDirectUrl = Boolean(c.mapsUrl && /^https?:\/\//i.test(c.mapsUrl.trim()));
        if (!mapSearchQuery && !hasValidDirectUrl) return null;
        const embedSrc = mapSearchQuery
          ? `https://www.google.com/maps?q=${encodeURIComponent(mapSearchQuery)}&output=embed`
          : '';
        return (
          <ScrollRevealSection
            key={`${section.id}-${animationPreset}`}
            preset={animationPreset}
            sectionId="maps"
            className="px-6 pb-8"
          >
            {embedSrc && (
              <div
                className="overflow-hidden border mb-3 reveal-child reveal-child-zoom"
                style={{ borderColor: mergedTheme.border, borderRadius: template.layout.cardRadius }}
              >
                <iframe
                  title="Peta Lokasi Pernikahan Google Maps"
                  src={embedSrc}
                  className="w-full h-52 border-0"
                  loading="lazy"
                  referrerPolicy="no-referrer-when-downgrade"
                />
              </div>
            )}
            <div className="text-center reveal-child reveal-child-up reveal-delay-2">
              <a
                href={
                  hasValidDirectUrl
                    ? c.mapsUrl.trim()
                    : `https://maps.google.com/?q=${encodeURIComponent(mapSearchQuery)}`
                }
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full text-xs font-medium border transition-colors"
                style={{
                  borderColor: mergedTheme.primary,
                  color: mergedTheme.primary,
                }}
              >
                <MapPin className="w-3.5 h-3.5" />
                <span>Buka di Google Maps</span>
                <ExternalLink className="w-3.5 h-3.5" />
              </a>
            </div>
          </ScrollRevealSection>
        );
      }

      case 'music':
        return null; // Rendered as floating persistent audio controller below

      case 'rsvp': {
        const st = getSectionTheme('rsvp');
        const bg = getSectionBackdrop('rsvp');
        const isSandBotanicalRsvp = !isFreshAi && effectiveHeroVariant === 'sand-botanical';
        return (
          <ScrollRevealSection
            key={`${section.id}-${animationPreset}`}
            preset={animationPreset}
            sectionId="rsvp"
            backdrop={bg}
            themeBgColor={mergedTheme.background}
            className={bg ? 'py-12 px-6' : sectionPad}
            style={{ color: st.text }}
          >
            {isSandBotanicalRsvp && !bg && !hidePhotos && (
              <div className="mb-5 reveal-child reveal-child-clip">
                <div
                  className="w-full aspect-[16/10] overflow-hidden border shadow-sm"
                  style={{
                    borderRadius: '18px',
                    borderColor: st.border,
                  }}
                >
                  <SafeImage
                    src={GENERATED_ASSETS.sandBotanicalBanner}
                    alt="Momen romantis lokasi pernikahan"
                    className="w-full h-full object-cover"
                  />
                </div>
              </div>
            )}
            <div
              className={`${
                isSandBotanicalRsvp && !bg ? 'p-5 border' : 'p-6 border backdrop-blur-sm'
              } reveal-child reveal-child-tilt`}
              style={{
                backgroundColor: isSandBotanicalRsvp && !bg ? '#F6F1EA' : st.surface,
                borderColor: st.border,
                borderRadius: isSandBotanicalRsvp ? '18px' : template.layout.cardRadius,
              }}
            >
              <div className="text-center mb-5 reveal-child reveal-child-down reveal-delay-1">
                {!isSandBotanicalRsvp && (
                  <p className="text-xs tracking-widest mb-1" style={{ color: st.primary }}>
                    Konfirmasi Kehadiran
                  </p>
                )}
                <h2
                  className={isSandBotanicalRsvp ? 'text-xl font-medium' : 'text-2xl font-semibold'}
                  style={{ fontFamily: displayFont }}
                >
                  {isSandBotanicalRsvp ? 'Konfirmasi Kehadiran / RSVP' : 'RSVP'}
                </h2>
              </div>

              <form onSubmit={handleRsvpSubmit} className="space-y-3.5">
                <div className="reveal-child reveal-child-left reveal-delay-1">
                  <label className="block text-xs mb-1" style={{ color: st.mutedText }}>
                    Nama Lengkap
                  </label>
                  <input
                    type="text"
                    required
                    maxLength={120}
                    value={rsvpName}
                    onChange={(e) => setRsvpName(e.target.value)}
                    placeholder="Masukkan nama Anda"
                    className={`w-full px-3.5 py-2.5 text-sm rounded-xl border focus:outline-none ${
                      isSandBotanicalRsvp && !bg ? 'bg-white' : 'bg-transparent'
                    }`}
                    style={{ borderColor: st.border }}
                  />
                </div>
                <div className="grid grid-cols-2 gap-3 reveal-child reveal-child-right reveal-delay-2">
                  <div>
                    <label className="block text-xs mb-1" style={{ color: st.mutedText }}>
                      Kehadiran
                    </label>
                    <select
                      value={rsvpStatus}
                      onChange={(e) =>
                        setRsvpStatus(e.target.value as 'attending' | 'not_attending' | 'pending')
                      }
                      className="w-full px-3 py-2.5 text-sm rounded-xl border focus:outline-none"
                      style={{
                        borderColor: st.border,
                        backgroundColor: isSandBotanicalRsvp && !bg ? '#FFFFFF' : mergedTheme.surface,
                        color: mergedTheme.text,
                      }}
                    >
                      <option value="attending">Hadir</option>
                      <option value="not_attending">Tidak Hadir</option>
                      <option value="pending">Masih Ragu</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-xs mb-1" style={{ color: st.mutedText }}>
                      Jumlah Tamu
                    </label>
                    <input
                      type="number"
                      min={0}
                      max={10}
                      value={rsvpCount}
                      onChange={(e) => setRsvpCount(Number(e.target.value))}
                      className={`w-full px-3 py-2.5 text-sm rounded-xl border tabular-nums focus:outline-none ${
                        isSandBotanicalRsvp && !bg ? 'bg-white' : 'bg-transparent'
                      }`}
                      style={{ borderColor: st.border }}
                    />
                  </div>
                </div>
                <div className="grid grid-cols-2 gap-3 reveal-child reveal-child-left reveal-delay-3">
                  <div>
                    <label className="block text-xs mb-1" style={{ color: st.mutedText }}>
                      WhatsApp / Telepon
                    </label>
                    <input
                      type="tel"
                      maxLength={40}
                      value={rsvpPhone}
                      onChange={(e) => setRsvpPhone(e.target.value)}
                      placeholder="+62 812..."
                      className={`w-full px-3.5 py-2.5 text-sm rounded-xl border focus:outline-none ${
                        isSandBotanicalRsvp && !bg ? 'bg-white' : 'bg-transparent'
                      }`}
                      style={{ borderColor: st.border }}
                    />
                  </div>
                  <div>
                    <label className="block text-xs mb-1" style={{ color: st.mutedText }}>
                      Sesi Acara
                    </label>
                    <select
                      value={rsvpSession}
                      onChange={(e) => setRsvpSession(e.target.value)}
                      className="w-full px-3 py-2.5 text-sm rounded-xl border focus:outline-none"
                      style={{
                        borderColor: st.border,
                        backgroundColor: isSandBotanicalRsvp && !bg ? '#FFFFFF' : mergedTheme.surface,
                        color: mergedTheme.text,
                      }}
                    >
                      <option value="Akad & Resepsi">Akad &amp; Resepsi</option>
                      <option value="Akad Nikah Saja">Akad Nikah Saja</option>
                      <option value="Resepsi Saja">Resepsi Saja</option>
                    </select>
                  </div>
                </div>
                <div className="reveal-child reveal-child-up reveal-delay-4">
                  <label className="block text-xs mb-1" style={{ color: st.mutedText }}>
                    Catatan untuk Mempelai (Opsional)
                  </label>
                  <textarea
                    rows={2}
                    maxLength={500}
                    value={rsvpMessage}
                    onChange={(e) => setRsvpMessage(e.target.value)}
                    placeholder="Pesan singkat atau catatan khusus..."
                    className={`w-full px-3.5 py-2 text-sm rounded-xl border focus:outline-none ${
                      isSandBotanicalRsvp && !bg ? 'bg-white' : 'bg-transparent'
                    }`}
                    style={{ borderColor: st.border }}
                  />
                </div>
                <button
                  type="submit"
                  disabled={rsvpBusy}
                  className={`w-full py-2.5 px-5 text-sm font-medium inline-flex items-center justify-center gap-2 transition-opacity disabled:opacity-60 reveal-child reveal-child-zoom reveal-delay-5 ${
                    isSandBotanicalRsvp ? 'rounded-xl' : 'rounded-full'
                  }`}
                  style={{
                    backgroundColor: mergedTheme.primary,
                    color: mergedTheme.isDark ? '#141210' : '#FFFFFF',
                  }}
                >
                  <Send className="w-4 h-4" />
                  <span>
                    {rsvpBusy
                      ? 'Mengirim...'
                      : isSandBotanicalRsvp
                        ? 'Kirim RSVP'
                        : 'Konfirmasi Kehadiran'}
                  </span>
                </button>
                {rsvpFeedback && (
                  <p className="text-xs text-center pt-1" style={{ color: st.primary }}>
                    {rsvpFeedback}
                  </p>
                )}
              </form>
            </div>
          </ScrollRevealSection>
        );
      }

      case 'guestbook': {
        const st = getSectionTheme('guestbook');
        const bg = getSectionBackdrop('guestbook');
        return (
          <ScrollRevealSection
            key={`${section.id}-${animationPreset}`}
            preset={animationPreset}
            sectionId="guestbook"
            backdrop={bg}
            themeBgColor={mergedTheme.background}
            className={bg ? 'py-10 px-6' : 'px-6 pb-5'}
            style={{ color: st.text }}
          >
            <div
              className="p-6 border backdrop-blur-sm reveal-child reveal-child-tilt"
              style={{
                backgroundColor: st.surface,
                borderColor: st.border,
                borderRadius: template.layout.cardRadius,
              }}
            >
              <div className="text-center mb-4 reveal-child reveal-child-down reveal-delay-1">
                <p className="text-xs tracking-widest mb-1" style={{ color: st.primary }}>
                  Buku Tamu Digital
                </p>
                <h2 className="text-2xl font-semibold" style={{ fontFamily: displayFont }}>
                  Kirim Ucapan &amp; Doa
                </h2>
              </div>
              <form onSubmit={handleWishSubmit} className="space-y-3">
                <div className="grid grid-cols-2 gap-3 reveal-child reveal-child-left reveal-delay-2">
                  <input
                    type="text"
                    required
                    maxLength={100}
                    value={wishName}
                    onChange={(e) => setWishName(e.target.value)}
                    placeholder="Nama Anda"
                    className="w-full px-3.5 py-2 text-sm rounded-xl border bg-transparent focus:outline-none"
                    style={{ borderColor: mergedTheme.border }}
                  />
                  <input
                    type="text"
                    maxLength={80}
                    value={wishRelation}
                    onChange={(e) => setWishRelation(e.target.value)}
                    placeholder="Sahabat / Keluarga / Rekan"
                    className="w-full px-3.5 py-2 text-sm rounded-xl border bg-transparent focus:outline-none"
                    style={{ borderColor: mergedTheme.border }}
                  />
                </div>
                <textarea
                  rows={3}
                  required
                  maxLength={600}
                  value={wishText}
                  onChange={(e) => setWishText(e.target.value)}
                  placeholder="Tuliskan ucapan hangat dan doa terbaik untuk kedua mempelai..."
                  className="w-full px-3.5 py-2.5 text-sm rounded-xl border bg-transparent focus:outline-none reveal-child reveal-child-right reveal-delay-3"
                  style={{ borderColor: mergedTheme.border }}
                />
                <button
                  type="submit"
                  disabled={wishBusy}
                  className="w-full py-2.5 px-5 rounded-full text-sm font-medium inline-flex items-center justify-center gap-2 reveal-child reveal-child-zoom reveal-delay-4"
                  style={{
                    backgroundColor: mergedTheme.secondary,
                    color: '#FFFFFF',
                  }}
                >
                  <MessageCircle className="w-4 h-4" />
                  <span>{wishBusy ? 'Mengirim Ucapan...' : 'Kirim Ucapan'}</span>
                </button>
              </form>
            </div>
          </ScrollRevealSection>
        );
      }

      case 'wishes':
        return (
          <ScrollRevealSection
            key={`${section.id}-${animationPreset}`}
            preset={animationPreset}
            sectionId="wishes"
            className="px-6 pb-8"
          >
            <div className="space-y-3 max-h-72 overflow-y-auto pr-1">
              {localWishes.length === 0 ? (
                <div
                  className="p-5 text-center border text-xs"
                  style={{
                    borderColor: mergedTheme.border,
                    color: mergedTheme.mutedText,
                    borderRadius: template.layout.cardRadius,
                  }}
                >
                  Jadilah yang pertama mengirim doa restu untuk {c.groomName} &amp; {c.brideName}.
                </div>
              ) : (
                localWishes.map((w) => (
                  <ScrollRevealItem
                    key={w.id}
                    baseClass="reveal-item reveal-child-up"
                    visibleClass="reveal-item-visible"
                    batchStepMs={130}
                  >
                    <div
                      className="p-4 border"
                      style={{
                        backgroundColor: mergedTheme.surface,
                        borderColor: mergedTheme.border,
                        borderRadius: template.layout.cardRadius,
                      }}
                    >
                      <div className="flex items-center justify-between gap-2 mb-1">
                        <span className="text-sm font-semibold">{w.authorName}</span>
                        <span className="text-[11px]" style={{ color: mergedTheme.mutedText }}>
                          {w.relation || 'Tamu'}
                        </span>
                      </div>
                      <p className="text-xs leading-relaxed" style={{ color: mergedTheme.mutedText }}>
                        {w.message}
                      </p>
                    </div>
                  </ScrollRevealItem>
                ))
              )}
            </div>
          </ScrollRevealSection>
        );

      case 'gift': {
        const st = getSectionTheme('gift');
        const bg = getSectionBackdrop('gift');
        return (
          <ScrollRevealSection
            key={`${section.id}-${animationPreset}`}
            preset={animationPreset}
            sectionId="gift"
            backdrop={bg}
            themeBgColor={mergedTheme.background}
            className={bg ? 'py-12 px-6' : sectionPad}
            style={{ color: st.text }}
          >
            <div
              className="p-6 border text-center backdrop-blur-sm reveal-child reveal-child-zoom"
              style={{
                backgroundColor: st.surface,
                borderColor: st.border,
                borderRadius: template.layout.cardRadius,
              }}
            >
              <Gift
                className="w-5 h-5 mx-auto mb-2 reveal-child reveal-child-down reveal-delay-1"
                style={{ color: st.primary }}
              />
              <h2
                className="text-2xl font-semibold mb-2 reveal-child reveal-child-up reveal-delay-1"
                style={{ fontFamily: displayFont }}
              >
                Hadiah Pernikahan
              </h2>
              {c.giftNote?.trim() && (
                <p
                  className="text-xs leading-relaxed mb-5 max-w-sm mx-auto reveal-child reveal-child-up reveal-delay-2"
                  style={{ color: st.mutedText }}
                >
                  {c.giftNote}
                </p>
              )}
              {(c.giftAccounts || []).length > 0 && (
              <div className="space-y-3">
                {(c.giftAccounts || []).map((acc, idx) => (
                  <ScrollRevealItem
                    key={acc.id}
                    baseClass={`reveal-item ${idx % 2 === 0 ? 'reveal-child-left' : 'reveal-child-right'}`}
                    visibleClass="reveal-item-visible"
                    batchStepMs={200}
                  >
                    <div
                      className="p-4 border text-left flex items-center justify-between gap-3"
                      style={{ borderColor: mergedTheme.border, borderRadius: '12px' }}
                    >
                      <div>
                        <p className="text-xs font-semibold" style={{ color: mergedTheme.primary }}>
                          {acc.bankName}
                        </p>
                        <p className="text-sm font-mono font-semibold tabular-nums mt-0.5">
                          {acc.accountNumber}
                        </p>
                        <p className="text-xs mt-0.5" style={{ color: mergedTheme.mutedText }}>
                          a.n. {acc.accountHolder}
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => copyText(acc.id, acc.accountNumber)}
                        className="px-3 py-1.5 rounded-lg border text-xs font-medium inline-flex items-center gap-1.5 shrink-0"
                        style={{ borderColor: mergedTheme.border }}
                      >
                        {copiedKey === acc.id ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                        <span>{copiedKey === acc.id ? 'Tersalin' : 'Salin'}</span>
                      </button>
                    </div>
                  </ScrollRevealItem>
                ))}
              </div>
              )}
            </div>
          </ScrollRevealSection>
        );
      }

      case 'qrcode':
        return (
          <ScrollRevealSection
            key={`${section.id}-${animationPreset}`}
            preset={animationPreset}
            sectionId="qrcode"
            className="px-6 pb-8 text-center"
          >
            <div
              className="p-6 border reveal-child reveal-child-zoom"
              style={{
                backgroundColor: mergedTheme.surface,
                borderColor: mergedTheme.border,
                borderRadius: template.layout.cardRadius,
              }}
            >
              <QrCode className="w-5 h-5 mx-auto mb-2 reveal-child reveal-child-down reveal-delay-1" style={{ color: mergedTheme.primary }} />
              <h3 className="text-lg font-semibold mb-1 reveal-child reveal-child-up reveal-delay-1" style={{ fontFamily: displayFont }}>
                QR Code Undangan Digital
              </h3>
              <p className="text-xs mb-4 reveal-child reveal-child-up reveal-delay-2" style={{ color: mergedTheme.mutedText }}>
                Pindai di meja penerima tamu atau bagikan kepada kerabat.
              </p>
              {qrDataUrl && (
                <div className="inline-flex flex-col items-center reveal-child reveal-child-zoom reveal-delay-2">
                  <img
                    src={qrDataUrl}
                    alt="QR Code Undangan"
                    className="w-36 h-36 rounded-xl border p-1.5 bg-white"
                    style={{ borderColor: mergedTheme.border }}
                  />
                  <a
                    href={qrDataUrl}
                    download={`e-moment-${invitation.slug}-qr.png`}
                    className="mt-3 inline-flex items-center gap-1.5 text-xs font-medium hover:underline"
                    style={{ color: mergedTheme.primary }}
                  >
                    <Download className="w-3.5 h-3.5" /> Unduh QR Code
                  </a>
                </div>
              )}
            </div>
          </ScrollRevealSection>
        );

      case 'whatsapp_share':
        return (
          <ScrollRevealSection
            key={`${section.id}-${animationPreset}`}
            preset={animationPreset}
            sectionId="whatsapp_share"
            className="px-6 pb-8"
          >
            <div className="flex flex-wrap items-center justify-center gap-2.5 reveal-stagger-group">
              <a
                href={buildWhatsAppShareUrl({
                  guestName,
                  coupleTitle: `${c.groomName} & ${c.brideName}`,
                  invitationUrl: shareUrl,
                })}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-2 px-4 py-2.5 rounded-full text-xs font-medium bg-[#1F7A4D] text-white hover:opacity-95 transition-opacity"
              >
                <Share2 className="w-3.5 h-3.5" />
                <span>Bagikan via WhatsApp</span>
              </a>
              <button
                type="button"
                onClick={() => copyText('inv-link', shareUrl)}
                className="inline-flex items-center gap-2 px-4 py-2.5 rounded-full text-xs font-medium border"
                style={{ borderColor: mergedTheme.border, backgroundColor: mergedTheme.surface }}
              >
                {copiedKey === 'inv-link' ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                <span>{copiedKey === 'inv-link' ? 'Tautan Disalin' : 'Salin Tautan'}</span>
              </button>
            </div>
          </ScrollRevealSection>
        );

      case 'closing': {
        const st = getSectionTheme('closing');
        const bg = getSectionBackdrop('closing');
        const isMistyHighlandClosing = isMistyTheme && !bg;

        if (!isFreshAi && !bg && isFreshReferenceVariant(effectiveHeroVariant)) {
          const creditNode = (() => {
            if (invitation.seo?.whiteLabelEnabled && invitation.seo?.hideWatermark) return null;
            const isWl = invitation.seo?.whiteLabelEnabled === true;
            const customBrand = isWl ? (invitation.seo?.brandName || '').trim() : '';
            const safeUrl = isWl ? resolveSafeBrandUrl(invitation.seo?.brandUrl) : null;
            if (isWl && customBrand) {
              return (
                <p className="text-[10px] opacity-80">
                  Dibuat dengan{' '}
                  {safeUrl ? (
                    <a
                      href={safeUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="underline underline-offset-2 hover:opacity-100"
                    >
                      {customBrand}
                    </a>
                  ) : (
                    <span>{customBrand}</span>
                  )}
                </p>
              );
            }
            return <p className="text-[10px] opacity-75">Dibuat dengan Undangan Digital e-Moment</p>;
          })();

          return (
            <ScrollRevealSection
              key={`${section.id}-${animationPreset}`}
              preset={animationPreset}
              sectionId="closing"
              themeBgColor={FRESH_REF_PALETTES[effectiveHeroVariant].bg}
              className="w-full"
            >
              <FreshReferenceClosing
                variant={effectiveHeroVariant}
                displayFont={displayFont}
                closingMessage={c.closingMessage}
                closingSignature={c.closingSignature || `${c.groomName} & ${c.brideName}`}
                ceremonyDate={c.ceremonyDate}
                creditNode={creditNode}
              />
            </ScrollRevealSection>
          );
        }

        if (isMistyHighlandClosing) {
          return (
            <ScrollRevealSection
              key={`${section.id}-${animationPreset}`}
              preset={animationPreset}
              sectionId="closing"
              themeBgColor={mistyPack.baseBg}
              className="relative w-full min-h-[520px] flex flex-col items-center justify-center px-5 pt-14 pb-28 text-center overflow-hidden"
              style={{ backgroundColor: mistyPack.baseBg, color: mistyPack.textColor }}
            >
              {/* Same atmospheric misty valley backdrop as opening */}
              <SafeImage
                src={mistyPack.bgImage}
                alt={mistyPack.bgAlt}
                className="absolute inset-0 w-full h-full object-cover object-center opacity-82"
              />
              <div
                className="absolute inset-0 pointer-events-none"
                style={{ background: mistyPack.closingScrim }}
              />
              <img
                src={mistyPack.floralSide}
                alt=""
                aria-hidden="true"
                decoding="async"
                className={`absolute -top-6 -left-10 w-36 sm:w-44 h-auto pointer-events-none select-none z-20 floral-sway-left ${mistyPack.floralShadow}`}
              />
              <img
                src={mistyPack.floralSide}
                alt=""
                aria-hidden="true"
                decoding="async"
                className={`absolute -top-6 -right-10 w-36 sm:w-44 h-auto pointer-events-none select-none z-20 floral-sway-right ${mistyPack.floralShadow}`}
              />
              <img
                src={mistyPack.floralBottom}
                alt=""
                aria-hidden="true"
                decoding="async"
                className={`absolute -bottom-3 left-0 right-0 w-full h-auto pointer-events-none select-none z-20 floral-sway-bottom ${mistyPack.floralShadow}`}
              />

              <OgeeMedallionFrame
                frameShape={mistyPack.frameShape}
                className="relative z-10 w-full max-w-[330px] min-h-[380px] mx-auto reveal-child reveal-child-zoom"
                strokeColor={mistyPack.medallionStroke}
              >
                <div
                  className="w-full h-full min-h-[380px] flex flex-col items-center justify-center px-8 py-12 backdrop-blur-[2px]"
                  style={{ background: mistyPack.medallionGradient }}
                >
                  <p
                    className="text-[10px] font-semibold tracking-[0.26em] uppercase mb-3 reveal-child reveal-child-down reveal-delay-1"
                    style={{ color: mistyPack.mutedColor }}
                  >
                    Terima Kasih
                  </p>
                  {c.closingMessage?.trim() && (
                    <p
                      className="text-xs font-medium leading-relaxed max-w-[230px] mx-auto mb-5 reveal-child reveal-child-up reveal-delay-2"
                      style={{ color: mistyPack.kickerColor }}
                    >
                      {c.closingMessage}
                    </p>
                  )}
                  <p
                    className="text-[10px] font-semibold tracking-[0.22em] uppercase mb-1 reveal-child reveal-child-left reveal-delay-2"
                    style={{ color: mistyPack.mutedColor }}
                  >
                    Dengan Segenap Cinta
                  </p>
                  <h3
                    className="text-3xl sm:text-[34px] font-semibold leading-tight reveal-child reveal-child-zoom reveal-delay-3"
                    style={{ fontFamily: displayFont, color: mistyPack.textColor }}
                  >
                    {c.closingSignature || `${c.groomName} & ${c.brideName}`}
                  </h3>
                  <p className="text-[11px] font-medium mt-2 reveal-child reveal-child-right reveal-delay-3" style={{ color: mistyPack.mutedColor }}>
                    {c.ceremonyDate}
                  </p>
                  {!(invitation.seo?.whiteLabelEnabled && invitation.seo?.hideWatermark) && (() => {
                    const isWl = invitation.seo?.whiteLabelEnabled === true;
                    const customBrand = isWl ? (invitation.seo?.brandName || '').trim() : '';
                    const safeUrl = isWl ? resolveSafeBrandUrl(invitation.seo?.brandUrl) : null;
                    if (isWl && customBrand) {
                      return (
                        <p className="text-[10px] mt-5 opacity-75 reveal-child reveal-child-up reveal-delay-4" style={{ color: mistyPack.mutedColor }}>
                          Dibuat dengan{' '}
                          {safeUrl ? (
                            <a
                              href={safeUrl}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="underline underline-offset-2 hover:opacity-100"
                            >
                              {customBrand}
                            </a>
                          ) : (
                            <span>{customBrand}</span>
                          )}
                        </p>
                      );
                    }
                    return (
                      <p className="text-[10px] mt-5 opacity-75 reveal-child reveal-child-up reveal-delay-4" style={{ color: mistyPack.mutedColor }}>
                        Dibuat dengan Undangan Digital e-Moment
                      </p>
                    );
                  })()}
                </div>
              </OgeeMedallionFrame>
            </ScrollRevealSection>
          );
        }

        return (
          <ScrollRevealSection
            key={`${section.id}-${animationPreset}`}
            preset={animationPreset}
            sectionId="closing"
            backdrop={bg}
            themeBgColor={mergedTheme.background}
            className={`relative px-6 pt-14 pb-28 text-center overflow-hidden ${isSeamlessTheme ? '' : 'border-t'}`}
            style={{ borderColor: st.border, color: st.text }}
          >
            <FloatingAmbientParticles
              color={st.primary}
              accentColor={st.accent}
              preset={animationPreset}
              motif={ornamentMotif}
              hideButterflies
            />
            {!hideRedundantCornerPngs && (
              <>
                <CornerOrnament motif={ornamentMotif} color={st.primary} position="top-left" />
                <CornerOrnament motif={ornamentMotif} color={st.primary} position="top-right" />
                <CornerOrnament motif={ornamentMotif} color={st.primary} position="bottom-left" />
                <CornerOrnament motif={ornamentMotif} color={st.primary} position="bottom-right" />
              </>
            )}
            <div className="relative z-10">
              <div className="mb-4 reveal-child reveal-child-zoom">
                <MonogramWreathCrest
                  initials={coupleMonogram}
                  color={st.primary}
                  displayFont={displayFont}
                  compact
                />
              </div>
              {c.closingMessage?.trim() && (
                <p className="text-xs leading-relaxed max-w-sm mx-auto mb-4 reveal-child reveal-child-up reveal-delay-1" style={{ color: st.mutedText }}>
                  {c.closingMessage}
                </p>
              )}
              <p className="text-xs tracking-widest mb-1 reveal-child reveal-child-left reveal-delay-2" style={{ color: st.mutedText }}>
                Dengan Segenap Cinta
              </p>
              <h3
                className="text-3xl font-semibold reveal-child reveal-child-zoom reveal-delay-2"
                style={{ fontFamily: displayFont, color: st.primary }}
              >
                {c.closingSignature || `${c.groomName} & ${c.brideName}`}
              </h3>
              {!(invitation.seo?.whiteLabelEnabled && invitation.seo?.hideWatermark) && (() => {
                const isWl = invitation.seo?.whiteLabelEnabled === true;
                const customBrand = isWl ? (invitation.seo?.brandName || '').trim() : '';
                const safeUrl = isWl ? resolveSafeBrandUrl(invitation.seo?.brandUrl) : null;
                if (isWl && customBrand) {
                  return (
                    <p className="text-[11px] mt-6 opacity-60 reveal-child reveal-child-up reveal-delay-3">
                      Dibuat dengan{' '}
                      {safeUrl ? (
                        <a
                          href={safeUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="underline underline-offset-2 hover:opacity-100"
                        >
                          {customBrand}
                        </a>
                      ) : (
                        <span>{customBrand}</span>
                      )}
                    </p>
                  );
                }
                return (
                  <p className="text-[11px] mt-6 opacity-60 reveal-child reveal-child-up reveal-delay-3">
                    Dibuat dengan Undangan Digital e-Moment
                  </p>
                );
              })()}
            </div>
          </ScrollRevealSection>
        );
      }

      default:
        return null;
    }
  };

  const navStyle: 'sticky-dock' | 'hamburger-drawer' | 'floating-orb' | 'floating-pill' = isMistyTheme
    ? 'sticky-dock'
    : effectiveHeroVariant === 'editorial-magazine' ||
        effectiveHeroVariant === 'minimal-monogram' ||
        effectiveHeroVariant === 'botanical-split'
      ? 'hamburger-drawer'
      : effectiveHeroVariant === 'royal-crest' ||
          effectiveHeroVariant === 'islamic-mihrab' ||
          effectiveHeroVariant === 'javanese-heritage' ||
          effectiveHeroVariant === 'cultural-medallion'
        ? 'floating-orb'
        : 'floating-pill';

  const dockBg = isMistyTheme
    ? mistyPack.dockBg
    : mergedTheme.isDark
      ? 'rgba(20, 18, 16, 0.92)'
      : 'rgba(255, 253, 249, 0.95)';
  const dockBorder = isMistyTheme ? 'rgba(255, 255, 255, 0.2)' : mergedTheme.border;
  const dockText = isMistyTheme || mergedTheme.isDark ? '#F5F7F5' : mergedTheme.text;
  const dockAccent = isMistyTheme ? mistyPack.dockAccent : mergedTheme.primary;

  const hasNavControls = navTargets.length > 1 || (invitation.music?.enabled && hasSection('music'));

  if (isVelvetBurgundyTheme) {
    return (
      <>
        <VelvetChateauExperience
          invitation={invitation}
          template={template}
          guestName={guestName}
          mode={mode}
          wishes={localWishes}
          isOpened={isOpened}
          onOpenInvitation={handleOpenInvitation}
          audioPlaying={audio.playing}
          onToggleAudio={audio.toggle}
          onSubmitRsvp={onSubmitRsvp}
          onSubmitWish={onSubmitWish}
        />
        {autoScrollNode}
      </>
    );
  }

  if (isPorcelainCeladonTheme) {
    return (
      <>
        <CeladonPorcelainExperience
          invitation={invitation}
          template={template}
          guestName={guestName}
          mode={mode}
          wishes={localWishes}
          isOpened={isOpened}
          onOpenInvitation={handleOpenInvitation}
          audioPlaying={audio.playing}
          onToggleAudio={audio.toggle}
          onSubmitRsvp={onSubmitRsvp}
          onSubmitWish={onSubmitWish}
        />
        {autoScrollNode}
      </>
    );
  }

  if (isTerracottaDesertTheme) {
    return (
      <>
        <TerracottaVillaExperience
          invitation={invitation}
          template={template}
          guestName={guestName}
          mode={mode}
          wishes={localWishes}
          isOpened={isOpened}
          onOpenInvitation={handleOpenInvitation}
          audioPlaying={audio.playing}
          onToggleAudio={audio.toggle}
          onSubmitRsvp={onSubmitRsvp}
          onSubmitWish={onSubmitWish}
        />
        {autoScrollNode}
      </>
    );
  }

  if (isMidnightCelestialTheme) {
    return (
      <>
        <MidnightCelestialExperience
          invitation={invitation}
          template={template}
          guestName={guestName}
          mode={mode}
          wishes={localWishes}
          isOpened={isOpened}
          onOpenInvitation={handleOpenInvitation}
          audioPlaying={audio.playing}
          onToggleAudio={audio.toggle}
          onSubmitRsvp={onSubmitRsvp}
          onSubmitWish={onSubmitWish}
        />
        {autoScrollNode}
      </>
    );
  }

  if (isDarkBohoTheme) {
    return (
      <>
        <DarkBohoExperience
          invitation={invitation}
          template={template}
          guestName={guestName}
          mode={mode}
          wishes={localWishes}
          isOpened={isOpened}
          onOpenInvitation={handleOpenInvitation}
          audioPlaying={audio.playing}
          onToggleAudio={audio.toggle}
          onSubmitRsvp={onSubmitRsvp}
          onSubmitWish={onSubmitWish}
        />
        {autoScrollNode}
      </>
    );
  }

  if (isRivieraEditorialTheme) {
    return (
      <>
        <RivieraEditorialExperience
          invitation={invitation}
          template={template}
          guestName={guestName}
          mode={mode}
          wishes={localWishes}
          isOpened={isOpened}
          onOpenInvitation={handleOpenInvitation}
          audioPlaying={audio.playing}
          onToggleAudio={audio.toggle}
          onSubmitRsvp={onSubmitRsvp}
          onSubmitWish={onSubmitWish}
        />
        {autoScrollNode}
      </>
    );
  }

  if (isFullBleedModernTheme) {
    return (
      <>
        <FullBleedModernExperience
          invitation={invitation}
          template={template}
          guestName={guestName}
          mode={mode}
          wishes={localWishes}
          isOpened={isOpened}
          onOpenInvitation={handleOpenInvitation}
          audioPlaying={audio.playing}
          onToggleAudio={audio.toggle}
          onSubmitRsvp={onSubmitRsvp}
          onSubmitWish={onSubmitWish}
        />
        {autoScrollNode}
      </>
    );
  }

  if (isKoreanRomanceTheme) {
    return (
      <>
        <KoreanRomanceExperience
          invitation={invitation}
          template={template}
          guestName={guestName}
          mode={mode}
          wishes={localWishes}
          isOpened={isOpened}
          onOpenInvitation={handleOpenInvitation}
          audioPlaying={audio.playing}
          onToggleAudio={audio.toggle}
          onSubmitRsvp={onSubmitRsvp}
          onSubmitWish={onSubmitWish}
        />
        {autoScrollNode}
      </>
    );
  }

  if (isCarouselTheme) {
    return (
      <>
        <CarouselPhotoExperience
          variant={effectiveHeroVariant}
          invitation={invitation}
          wishes={localWishes}
          guestName={guestName}
          mode={mode}
          showMusicButton={Boolean(invitation.music?.enabled && hasSection('music'))}
          isPlaying={audio.playing}
          onToggleMusic={audio.toggle}
          onSubmitRsvp={onSubmitRsvp}
          onSubmitWish={onSubmitWish}
        />
        {autoScrollNode}
      </>
    );
  }

  return (
    <SeamlessSectionContext.Provider
      value={{
        active: isSeamlessTheme && !isSunflowerMeadow,
        templateBgUrl: templateAutoBgUrl,
        isDark: effectiveIsDark,
      }}
    >
    <div
      ref={rootContainerRef}
      className={`relative w-full min-h-full ${typographyWeightClasses} ${seamlessRootClass}`}
      style={{
        backgroundColor: mergedTheme.background,
        color: mergedTheme.text,
        fontFamily: bodyFont,
        ...typographyWeightStyle,
      }}
    >
      {/* Continuous sticky/fixed roaming butterflies flying randomly across every section */}
      {ornamentMotif === 'garden-butterfly' && (
        <RoamingButterfliesOverlay
          color={mergedTheme.primary}
          secondaryColor={mergedTheme.accent}
          mode={mode === 'public' ? 'fixed' : 'sticky'}
          count={mode === 'public' ? 6 : 5}
        />
      )}
      {/* Continuous sticky/fixed falling flower petals drifting across every section */}
      {ornamentMotif === 'botanical-petals' && (
        <FallingPetalsOverlay
          color={mergedTheme.primary}
          secondaryColor={mergedTheme.accent}
          mode={mode === 'public' ? 'fixed' : 'sticky'}
          count={mode === 'public' ? 18 : 12}
        />
      )}

      {/* 1. Editorial Hamburger Menu (Top-Right Button + Slide-Over Chapter Drawer) */}
      {hasNavControls && navStyle === 'hamburger-drawer' && (
        <>
          <div
            className={
              mode === 'public'
                ? 'fixed top-3.5 right-3.5 z-40 flex items-center gap-2'
                : 'sticky top-0 h-0 z-30 flex justify-end pr-3 pt-3 pointer-events-none'
            }
          >
            <div className="pointer-events-auto flex items-center gap-1.5">
              {invitation.music?.enabled && hasSection('music') && (
                <button
                  type="button"
                  onClick={audio.toggle}
                  title={invitation.music.trackTitle}
                  aria-label={audio.playing ? 'Jeda musik pernikahan' : 'Putar musik pernikahan'}
                  className="w-9 h-9 rounded-full border shadow-sm backdrop-blur-md flex items-center justify-center transition-transform active:scale-95"
                  style={{
                    backgroundColor: audio.playing ? mergedTheme.primary : dockBg,
                    borderColor: dockBorder,
                    color: audio.playing ? (mergedTheme.isDark ? '#141210' : '#FFFFFF') : dockText,
                  }}
                >
                  {audio.playing ? (
                    <Volume2 className="w-4 h-4 animate-pulse" />
                  ) : (
                    <Music className="w-4 h-4" />
                  )}
                </button>
              )}
              <button
                type="button"
                onClick={() => setNavMenuOpen(true)}
                aria-label="Buka menu navigasi undangan"
                className="w-9 h-9 rounded-full border shadow-sm backdrop-blur-md flex items-center justify-center transition-transform active:scale-95"
                style={{
                  backgroundColor: dockBg,
                  borderColor: dockBorder,
                  color: dockText,
                }}
              >
                <Menu className="w-4 h-4" />
              </button>
            </div>
          </div>

          {navMenuOpen && (
            <div
              className="fixed inset-0 z-50 bg-black/50 backdrop-blur-[2px] flex justify-end"
              onClick={() => setNavMenuOpen(false)}
            >
              <aside
                aria-label="Daftar bab undangan"
                onClick={(e) => e.stopPropagation()}
                className="w-72 max-w-[85vw] h-full p-6 flex flex-col justify-between shadow-2xl border-l animate-slide-left"
                style={{
                  backgroundColor: mergedTheme.background,
                  borderColor: mergedTheme.border,
                  color: mergedTheme.text,
                }}
              >
                <div className="space-y-6">
                  <div className="flex items-center justify-between pb-4 border-b" style={{ borderColor: mergedTheme.border }}>
                    <div>
                      <p className="text-[10px] tracking-[0.24em] uppercase opacity-65">Navigasi</p>
                      <p className="text-xl font-semibold mt-0.5" style={{ fontFamily: displayFont, color: mergedTheme.primary }}>
                        {coupleMonogram}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => setNavMenuOpen(false)}
                      aria-label="Tutup menu"
                      className="w-8 h-8 rounded-full border flex items-center justify-center"
                      style={{ borderColor: mergedTheme.border, color: mergedTheme.text }}
                    >
                      <X className="w-4 h-4" />
                    </button>
                  </div>

                  <nav className="space-y-1.5">
                    {navTargets.map((item, idx) => {
                      const active = activeNavId === item.id;
                      const Icon = item.icon;
                      return (
                        <button
                          key={item.id}
                          type="button"
                          onClick={() => {
                            scrollToInvitationSection(item.id);
                            setNavMenuOpen(false);
                          }}
                          className="w-full px-3.5 py-2.5 rounded-xl flex items-center justify-between text-left transition-colors"
                          style={{
                            backgroundColor: active ? `${mergedTheme.primary}1A` : 'transparent',
                            color: active ? mergedTheme.primary : mergedTheme.text,
                          }}
                        >
                          <span className="inline-flex items-center gap-3 text-sm font-medium">
                            <span className="font-mono text-[10px] opacity-60">
                              {String(idx + 1).padStart(2, '0')}
                            </span>
                            <span>{item.label}</span>
                          </span>
                          <Icon className="w-3.5 h-3.5 opacity-75" />
                        </button>
                      );
                    })}
                  </nav>
                </div>

                {mode === 'public' && (
                  <button
                    type="button"
                    onClick={() => {
                      toggleFullscreen();
                      setNavMenuOpen(false);
                    }}
                    className="w-full py-2.5 px-4 rounded-xl border text-xs font-medium inline-flex items-center justify-center gap-2"
                    style={{ borderColor: mergedTheme.border, color: mergedTheme.text }}
                  >
                    {isFullscreen ? <Minimize2 className="w-3.5 h-3.5" /> : <Maximize2 className="w-3.5 h-3.5" />}
                    <span>{isFullscreen ? 'Keluar Layar Penuh' : 'Layar Penuh'}</span>
                  </button>
                )}
              </aside>
            </div>
          )}
        </>
      )}

      <div
        className="mx-auto w-full overflow-x-clip animate-curtain-bloom"
        style={{ maxWidth: mode === 'public' ? '640px' : '100%', backgroundColor: mergedTheme.background }}
      >
        {enabledSections.map((section) => renderSection(section))}
      </div>

      {/* 2. Misty Sticky Bottom Frosted Glass Dock */}
      {hasNavControls && navStyle === 'sticky-dock' && (
        <div
          className={
            mode === 'public'
              ? 'fixed bottom-0 inset-x-0 z-40 flex justify-center pointer-events-none lg:left-auto lg:right-0 lg:w-[42%] xl:w-[40%]'
              : 'sticky bottom-0 inset-x-0 z-30 flex justify-center pointer-events-none'
          }
        >
          <nav
            aria-label="Navigasi bagian undangan"
            className={`pointer-events-auto w-full ${
              mode === 'public' ? 'max-w-[640px]' : 'max-w-full'
            } flex items-center gap-1 px-2.5 pt-1.5 pb-[max(0.5rem,env(safe-area-inset-bottom))] border-t shadow-[0_-6px_24px_rgba(0,0,0,0.16)] backdrop-blur-md`}
            style={{
              backgroundColor: dockBg,
              borderColor: dockBorder,
              color: dockText,
            }}
          >
            <div className="min-w-0 flex-1 flex items-center justify-start sm:justify-center gap-0.5 px-0.5 overflow-x-auto touch-pan-x no-scrollbar">
              {navTargets.map((item) => {
                const Icon = item.icon;
                const active = activeNavId === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => scrollToInvitationSection(item.id)}
                    className="flex flex-col items-center justify-center min-w-[46px] px-2 py-1 rounded-xl transition-all shrink-0"
                    style={{
                      backgroundColor: active ? 'rgba(255,255,255,0.16)' : 'transparent',
                      color: active ? dockAccent : dockText,
                      opacity: active ? 1 : 0.72,
                    }}
                  >
                    <Icon className="w-3.5 h-3.5" />
                    <span className="text-[9px] font-medium leading-none mt-1 whitespace-nowrap">
                      {item.label}
                    </span>
                  </button>
                );
              })}
            </div>

            {((invitation.music?.enabled && hasSection('music')) || mode === 'public') && (
              <div
                className="w-px h-6 mx-0.5 shrink-0 opacity-25"
                style={{ backgroundColor: dockText }}
              />
            )}

            <div className="flex items-center gap-1 shrink-0">
              {invitation.music?.enabled && hasSection('music') && (
                <button
                  type="button"
                  onClick={audio.toggle}
                  title={invitation.music.trackTitle}
                  aria-label={audio.playing ? 'Jeda musik pernikahan' : 'Putar musik pernikahan'}
                  className="w-8 h-8 rounded-xl flex items-center justify-center shrink-0 transition-transform active:scale-95"
                  style={{
                    backgroundColor: audio.playing ? mistyPack.dockActiveBg : 'rgba(255,255,255,0.14)',
                    color: audio.playing ? '#FFFFFF' : dockAccent,
                  }}
                >
                  {audio.playing ? (
                    <Volume2 className="w-3.5 h-3.5 animate-pulse" />
                  ) : (
                    <Music className="w-3.5 h-3.5" />
                  )}
                </button>
              )}

              {mode === 'public' && (
                <button
                  type="button"
                  onClick={toggleFullscreen}
                  title={isFullscreen ? 'Keluar layar penuh' : 'Mode layar penuh'}
                  aria-label={isFullscreen ? 'Keluar layar penuh' : 'Mode layar penuh'}
                  className="w-8 h-8 rounded-xl flex items-center justify-center shrink-0 transition-transform active:scale-95"
                  style={{
                    backgroundColor: isFullscreen ? mistyPack.dockActiveBg : 'rgba(255,255,255,0.14)',
                    color: isFullscreen ? '#FFFFFF' : dockAccent,
                  }}
                >
                  {isFullscreen ? (
                    <Minimize2 className="w-3.5 h-3.5" />
                  ) : (
                    <Maximize2 className="w-3.5 h-3.5" />
                  )}
                </button>
              )}
            </div>
          </nav>
        </div>
      )}

      {/* 3. Classic / Romantic / Fresh AI Centered Floating Capsule Pill */}
      {hasNavControls && navStyle === 'floating-pill' && (
        <div
          className={
            mode === 'public'
              ? 'fixed bottom-3 inset-x-3 z-40 flex justify-center pointer-events-none pb-[env(safe-area-inset-bottom)]'
              : 'sticky bottom-3 inset-x-0 px-3 z-30 flex justify-center pointer-events-none pb-3'
          }
        >
          <nav
            aria-label="Navigasi kapsul undangan"
            className="pointer-events-auto max-w-full flex items-center gap-1 px-2 py-1.5 rounded-full border shadow-[0_10px_30px_rgba(0,0,0,0.18)] backdrop-blur-md"
            style={{
              backgroundColor: dockBg,
              borderColor: dockBorder,
              color: dockText,
            }}
          >
            <div className="min-w-0 flex items-center gap-0.5 overflow-x-auto touch-pan-x no-scrollbar">
              {navTargets.map((item) => {
                const Icon = item.icon;
                const active = activeNavId === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => scrollToInvitationSection(item.id)}
                    title={item.label}
                    aria-label={item.label}
                    className="flex items-center gap-1 px-2.5 py-1.5 rounded-full transition-all shrink-0"
                    style={{
                      backgroundColor: active ? mergedTheme.primary : 'transparent',
                      color: active ? (mergedTheme.isDark ? '#141210' : '#FFFFFF') : dockText,
                      opacity: active ? 1 : 0.72,
                    }}
                  >
                    <Icon className="w-3.5 h-3.5" />
                    {active && (
                      <span className="text-[10px] font-medium leading-none whitespace-nowrap">
                        {item.label}
                      </span>
                    )}
                  </button>
                );
              })}
            </div>

            {invitation.music?.enabled && hasSection('music') && (
              <button
                type="button"
                onClick={audio.toggle}
                title={invitation.music.trackTitle}
                aria-label={audio.playing ? 'Jeda musik pernikahan' : 'Putar musik pernikahan'}
                className="w-7 h-7 rounded-full flex items-center justify-center shrink-0 transition-transform active:scale-95 ml-0.5"
                style={{
                  backgroundColor: audio.playing ? mergedTheme.primary : `${mergedTheme.primary}1F`,
                  color: audio.playing ? (mergedTheme.isDark ? '#141210' : '#FFFFFF') : dockAccent,
                }}
              >
                {audio.playing ? (
                  <Volume2 className="w-3.5 h-3.5 animate-pulse" />
                ) : (
                  <Music className="w-3.5 h-3.5" />
                )}
              </button>
            )}

            {mode === 'public' && (
              <button
                type="button"
                onClick={toggleFullscreen}
                title={isFullscreen ? 'Keluar layar penuh' : 'Mode layar penuh'}
                aria-label={isFullscreen ? 'Keluar layar penuh' : 'Mode layar penuh'}
                className="w-7 h-7 rounded-full flex items-center justify-center shrink-0 transition-transform active:scale-95"
                style={{
                  backgroundColor: isFullscreen ? mergedTheme.primary : `${mergedTheme.primary}1F`,
                  color: isFullscreen ? (mergedTheme.isDark ? '#141210' : '#FFFFFF') : dockAccent,
                }}
              >
                {isFullscreen ? (
                  <Minimize2 className="w-3.5 h-3.5" />
                ) : (
                  <Maximize2 className="w-3.5 h-3.5" />
                )}
              </button>
            )}
          </nav>
        </div>
      )}

      {/* 4. Luxury / Royal / Heritage / Islamic Expandable Corner Orb */}
      {hasNavControls && navStyle === 'floating-orb' && (
        <div
          className={
            mode === 'public'
              ? 'fixed bottom-4 right-4 z-40 flex flex-col items-end gap-2 pb-[env(safe-area-inset-bottom)] pointer-events-none'
              : 'sticky bottom-4 z-30 flex flex-col items-end gap-2 pr-3 pb-3 pointer-events-none'
          }
        >
          {navMenuOpen && (
            <nav
              aria-label="Menu cepat undangan"
              className="pointer-events-auto flex flex-col gap-1 p-2 rounded-2xl border shadow-2xl backdrop-blur-md animate-fade-up min-w-[154px]"
              style={{
                backgroundColor: dockBg,
                borderColor: mergedTheme.primary,
                color: dockText,
              }}
            >
              {navTargets.map((item) => {
                const Icon = item.icon;
                const active = activeNavId === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => {
                      scrollToInvitationSection(item.id);
                      setNavMenuOpen(false);
                    }}
                    className="px-3 py-2 rounded-xl flex items-center gap-2.5 text-xs font-medium text-left transition-colors"
                    style={{
                      backgroundColor: active ? `${mergedTheme.primary}29` : 'transparent',
                      color: active ? dockAccent : dockText,
                    }}
                  >
                    <Icon className="w-3.5 h-3.5 shrink-0" />
                    <span className="whitespace-nowrap">{item.label}</span>
                  </button>
                );
              })}
              {mode === 'public' && (
                <button
                  type="button"
                  onClick={() => {
                    toggleFullscreen();
                    setNavMenuOpen(false);
                  }}
                  className="mt-1 pt-2 px-3 pb-1 border-t flex items-center gap-2.5 text-xs opacity-80"
                  style={{ borderColor: dockBorder }}
                >
                  {isFullscreen ? <Minimize2 className="w-3.5 h-3.5" /> : <Maximize2 className="w-3.5 h-3.5" />}
                  <span>{isFullscreen ? 'Keluar Layar Penuh' : 'Layar Penuh'}</span>
                </button>
              )}
            </nav>
          )}

          <div className="pointer-events-auto flex items-center gap-2">
            {invitation.music?.enabled && hasSection('music') && (
              <button
                type="button"
                onClick={audio.toggle}
                title={invitation.music.trackTitle}
                aria-label={audio.playing ? 'Jeda musik pernikahan' : 'Putar musik pernikahan'}
                className="w-10 h-10 rounded-full border shadow-lg backdrop-blur-md flex items-center justify-center transition-transform active:scale-95"
                style={{
                  backgroundColor: audio.playing ? mergedTheme.primary : dockBg,
                  borderColor: mergedTheme.primary,
                  color: audio.playing ? (mergedTheme.isDark ? '#141210' : '#FFFFFF') : dockAccent,
                }}
              >
                {audio.playing ? (
                  <Volume2 className="w-4 h-4 animate-pulse" />
                ) : (
                  <Music className="w-4 h-4" />
                )}
              </button>
            )}
            <button
              type="button"
              onClick={() => setNavMenuOpen((v) => !v)}
              aria-label={navMenuOpen ? 'Tutup menu navigasi' : 'Buka menu navigasi'}
              className="w-11 h-11 rounded-full border-2 shadow-xl flex items-center justify-center transition-transform active:scale-95"
              style={{
                backgroundColor: mergedTheme.primary,
                borderColor: mergedTheme.isDark ? 'rgba(255,255,255,0.28)' : '#FFFFFF',
                color: mergedTheme.isDark ? '#141210' : '#FFFFFF',
              }}
            >
              {navMenuOpen ? <X className="w-4 h-4" /> : <Menu className="w-4 h-4" />}
            </button>
          </div>
        </div>
      )}

      {/* Gallery Lightbox */}
      {lightboxImg && (
        <div
          className="fixed inset-0 z-50 bg-black/80 flex items-center justify-center p-4"
          onClick={() => setLightboxImg(null)}
        >
          <button
            type="button"
            onClick={() => setLightboxImg(null)}
            className="absolute top-4 right-4 p-2 rounded-full bg-white/15 text-white hover:bg-white/25"
            aria-label="Tutup foto"
          >
            <X className="w-5 h-5" />
          </button>
          <img
            src={lightboxImg}
            alt="Momen pernikahan"
            className="max-w-full max-h-[85vh] rounded-xl object-contain"
          />
        </div>
      )}
      {autoScrollNode}
    </div>
    </SeamlessSectionContext.Provider>
  );
};
