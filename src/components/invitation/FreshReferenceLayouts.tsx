import React from 'react';
import { Calendar, ChevronDown, Clock, Instagram, MailOpen, MapPin, Music, Pause } from 'lucide-react';
import { HeroLayoutVariant, LoveStoryItem, TemplateConfig } from '../../types';
import { GENERATED_ASSETS } from '../../lib/assets';
import { SafeImage } from './TemplateOrnaments';
import { ScrollRevealItem } from './ScrollRevealItem';

export type FreshReferenceVariant =
  | 'batak-ulos-ribbon'
  | 'sage-watercolor-deck'
  | 'noir-aysha-spotlight'
  | 'ivory-lantern-arch'
  | 'phinisi-blush-ribbon';

export function isFreshReferenceVariant(
  variant: HeroLayoutVariant | string
): variant is FreshReferenceVariant {
  return (
    variant === 'batak-ulos-ribbon' ||
    variant === 'sage-watercolor-deck' ||
    variant === 'noir-aysha-spotlight' ||
    variant === 'ivory-lantern-arch' ||
    variant === 'phinisi-blush-ribbon'
  );
}

interface RefPalette {
  bg: string;
  bgImage: string;
  bgAlt: string;
  scrim?: string;
  surface: string;
  cardBg: string;
  border: string;
  accent: string;
  text: string;
  muted: string;
  buttonBg: string;
  buttonText: string;
  isDark: boolean;
  cornerPng?: string;
  cornerRight?: boolean;
}

export const FRESH_REF_PALETTES: Record<FreshReferenceVariant, RefPalette> = {
  'batak-ulos-ribbon': {
    bg: '#4E070C',
    bgImage: GENERATED_ASSETS.refBatakCrimsonBg,
    bgAlt: 'Latar adat Batak Merah Ulos emas',
    scrim: 'radial-gradient(circle at 50% 48%, rgba(88,10,16,0.36) 0%, rgba(44,4,8,0.68) 100%)',
    surface: '#5D0C12',
    cardBg: 'rgba(62, 6, 10, 0.86)',
    border: 'rgba(228, 186, 98, 0.65)',
    accent: '#E4BA62',
    text: '#FBF0D9',
    muted: '#E6CD98',
    buttonBg: '#E4BA62',
    buttonText: '#380408',
    isDark: true,
  },
  'sage-watercolor-deck': {
    bg: '#EDF3ED',
    bgImage: GENERATED_ASSETS.refSageWatercolorBg,
    bgAlt: 'Latar cat air hijau sage botani',
    scrim: 'linear-gradient(180deg, rgba(237,243,237,0.22) 0%, rgba(237,243,237,0.10) 50%, rgba(237,243,237,0.30) 100%)',
    surface: '#F6FAF6',
    cardBg: 'rgba(255, 255, 255, 0.88)',
    border: '#C6D9C7',
    accent: '#4E7358',
    text: '#26392C',
    muted: '#57705E',
    buttonBg: '#4E7358',
    buttonText: '#FFFFFF',
    isDark: false,
    cornerPng: GENERATED_ASSETS.floralOliveBotanicalCorner,
  },
  'noir-aysha-spotlight': {
    bg: '#0E0E10',
    bgImage: GENERATED_ASSETS.refNoirAyshaBg,
    bgAlt: 'Latar obsidian hitam mewah dengan garis emas',
    surface: '#16161A',
    cardBg: 'rgba(22, 22, 26, 0.90)',
    border: 'rgba(223, 194, 133, 0.42)',
    accent: '#DFC285',
    text: '#F5EFE3',
    muted: '#C1B7A6',
    buttonBg: 'transparent',
    buttonText: '#DFC285',
    isDark: true,
    cornerPng: GENERATED_ASSETS.refNoirGoldFloralCorner,
  },
  'ivory-lantern-arch': {
    bg: '#FAF6ED',
    bgImage: GENERATED_ASSETS.refIvoryLanternBg,
    bgAlt: 'Latar gading emas dengan lentera bulan sabit Islami',
    scrim: 'linear-gradient(180deg, rgba(250,246,237,0.12) 0%, rgba(250,246,237,0.06) 50%, rgba(250,246,237,0.22) 100%)',
    surface: '#FFFFFF',
    cardBg: 'rgba(255, 255, 255, 0.90)',
    border: '#DEC99A',
    accent: '#B58B34',
    text: '#3F321E',
    muted: '#7B6946',
    buttonBg: '#B58B34',
    buttonText: '#FFFFFF',
    isDark: false,
  },
  'phinisi-blush-ribbon': {
    bg: '#FDF0F3',
    bgImage: GENERATED_ASSETS.refPhinisiBlushBg,
    bgAlt: 'Latar pastel blush pink ombak rose gold',
    scrim: 'linear-gradient(180deg, rgba(253,240,243,0.16) 0%, rgba(253,240,243,0.08) 50%, rgba(253,240,243,0.24) 100%)',
    surface: '#FFF8FA',
    cardBg: 'rgba(255, 250, 252, 0.90)',
    border: '#E9C5D0',
    accent: '#C26F84',
    text: '#4B2A34',
    muted: '#8D5D6C',
    buttonBg: '#C26F84',
    buttonText: '#FFFFFF',
    isDark: false,
    cornerPng: GENERATED_ASSETS.floralBlushPeonyCorner,
    cornerRight: true,
  },
};

interface FreshReferenceSplashProps {
  variant: FreshReferenceVariant;
  isHero?: boolean;
  viewportClass: string;
  typographyWeightClasses?: string;
  typographyWeightStyle?: React.CSSProperties;
  displayFont: string;
  bodyFont: string;
  primaryColor: string;
  textColor: string;
  mutedColor: string;
  groomName: string;
  brideName: string;
  coverPhoto?: string;
  coverTagline?: string;
  hidePhotos?: boolean;
  ceremonyDate?: string;
  ceremonyVenue?: string;
  guestName?: string;
  showMusicButton?: boolean;
  isPlaying?: boolean;
  onToggleMusic?: () => void;
  onOpenInvitation?: () => void;
}

export const FreshReferenceSplash: React.FC<FreshReferenceSplashProps> = ({
  variant,
  isHero = false,
  viewportClass,
  typographyWeightClasses = '',
  typographyWeightStyle,
  displayFont,
  bodyFont,
  primaryColor,
  groomName,
  brideName,
  coverPhoto,
  coverTagline,
  hidePhotos = false,
  ceremonyDate,
  ceremonyVenue,
  guestName,
  showMusicButton = false,
  isPlaying = false,
  onToggleMusic,
  onOpenInvitation,
}) => {
  const safeCouplePhoto = hidePhotos ? '' : coverPhoto || GENERATED_ASSETS.weddingCoupleHero;
  const monogram = `${(groomName[0] || 'R').toUpperCase()} & ${(brideName[0] || 'S').toUpperCase()}`;

  // 1. BATAK MERAH ULOS
  if (variant === 'batak-ulos-ribbon') {
    return (
      <div
        className={`relative w-full ${viewportClass} flex flex-col items-center justify-center px-10 py-10 overflow-hidden text-center ${typographyWeightClasses}`}
        style={{ backgroundColor: '#52080D', color: '#FBF0D9', fontFamily: bodyFont, ...typographyWeightStyle }}
      >
        <SafeImage
          src={GENERATED_ASSETS.refBatakCrimsonBg}
          alt="Latar adat Batak Merah Ulos emas"
          eager
          className="absolute inset-0 w-full h-full object-cover object-center"
        />
        <div
          className="absolute inset-0 pointer-events-none"
          style={{
            background:
              'radial-gradient(circle at 50% 48%, rgba(88,10,16,0.32) 0%, rgba(44,4,8,0.62) 100%)',
          }}
        />
        <div className="relative z-10 w-full max-w-[300px] mx-auto flex flex-col items-center">
          <div className="flex items-center gap-2 mb-3 open-stagger-1">
            <span className="h-px w-8 bg-[#E4BA62]/70" />
            <span className="w-2 h-2 rotate-45 border border-[#E4BA62]" />
            <span className="h-px w-8 bg-[#E4BA62]/70" />
          </div>
          <p className="text-[10px] tracking-[0.28em] uppercase text-[#EED08B] mb-3 open-stagger-1">
            {coverTagline || 'MARHUSIP & PERNIKAHAN'}
          </p>

          <div className="relative p-1.5 border-2 border-[#E4BA62]/85 rounded-[20px] bg-[#3E0509]/80 shadow-xl mb-4 open-stagger-photo">
            <span className="absolute -top-1.5 -left-1.5 w-3 h-3 border-t-2 border-l-2 border-[#F5DB9A]" />
            <span className="absolute -top-1.5 -right-1.5 w-3 h-3 border-t-2 border-r-2 border-[#F5DB9A]" />
            <span className="absolute -bottom-1.5 -left-1.5 w-3 h-3 border-b-2 border-l-2 border-[#F5DB9A]" />
            <span className="absolute -bottom-1.5 -right-1.5 w-3 h-3 border-b-2 border-r-2 border-[#F5DB9A]" />
            {safeCouplePhoto ? (
              <div className="w-40 sm:w-44 aspect-[4/5] overflow-hidden rounded-[14px] border border-[#E4BA62]/45">
                <SafeImage
                  src={safeCouplePhoto}
                  alt={`${groomName} & ${brideName}`}
                  eager
                  className="w-full h-full object-cover object-top"
                />
              </div>
            ) : (
              <div className="w-36 h-36 rounded-[14px] border border-[#E4BA62]/45 bg-[#2B0407]/70 flex flex-col items-center justify-center px-3">
                <span className="text-3xl font-semibold tracking-[0.12em] text-[#F5DB9A]" style={{ fontFamily: displayFont }}>
                  {monogram}
                </span>
                <span className="text-[9px] tracking-[0.26em] uppercase text-[#E4BA62]/80 mt-2">
                  The Wedding
                </span>
              </div>
            )}
          </div>

          <div className="w-full py-2.5 px-4 border-y border-[#E4BA62]/75 bg-[#3B0609]/80 mb-3 open-stagger-2">
            <h1
              className="text-3xl sm:text-[34px] font-semibold leading-tight text-[#FBF0D9]"
              style={{ fontFamily: displayFont }}
            >
              {groomName} <span className="text-[#E4BA62] italic font-normal">&amp;</span> {brideName}
            </h1>
          </div>

          {!isHero ? (
            <>
              <div className="mb-4 open-stagger-4">
                <p className="text-[10px] tracking-[0.2em] uppercase text-[#E6CD98]/85">
                  Kepada Yth. Bapak/Ibu/Saudara/i
                </p>
                <p className="text-sm font-semibold text-white mt-0.5">
                  {guestName || 'Tamu Undangan'}
                </p>
              </div>
              <button
                type="button"
                onClick={onOpenInvitation}
                className="open-stagger-5 inline-flex items-center justify-center gap-2 px-6 py-2.5 rounded-full text-xs font-semibold tracking-[0.12em] uppercase shadow-lg transition-transform hover:scale-[1.03] active:scale-[0.98]"
                style={{ backgroundColor: primaryColor || '#E4BA62', color: '#380408' }}
              >
                <MailOpen className="w-3.5 h-3.5" />
                <span>Buka Undangan</span>
              </button>
              {showMusicButton && onToggleMusic && (
                <button
                  type="button"
                  onClick={onToggleMusic}
                  className="open-stagger-6 mt-3 inline-flex items-center gap-1.5 text-[11px] text-[#EED08B]/90 hover:text-white"
                >
                  {isPlaying ? <Pause className="w-3 h-3" /> : <Music className="w-3 h-3" />}
                  <span>{isPlaying ? 'Jeda Musik' : 'Putar Musik'}</span>
                </button>
              )}
            </>
          ) : (
            <div className="open-stagger-4 space-y-1">
              <p className="text-xs font-medium tracking-[0.16em] text-[#EED08B]">{ceremonyDate}</p>
              {ceremonyVenue && <p className="text-[11px] text-[#FBF0D9]/80">{ceremonyVenue}</p>}
              <div className="flex flex-col items-center -space-y-2.5 pt-3 text-[#E4BA62]/80">
                <ChevronDown className="w-4 h-4" />
                <ChevronDown className="w-4 h-4" />
              </div>
            </div>
          )}
        </div>
      </div>
    );
  }

  // 2. SAGE WATERCOLOR DECK
  if (variant === 'sage-watercolor-deck') {
    return (
      <div
        className={`relative w-full ${viewportClass} flex flex-col items-center justify-center px-6 py-10 overflow-hidden text-center ${typographyWeightClasses}`}
        style={{ backgroundColor: '#EDF3ED', color: '#273A2D', fontFamily: bodyFont, ...typographyWeightStyle }}
      >
        <SafeImage
          src={GENERATED_ASSETS.refSageWatercolorBg}
          alt="Latar cat air hijau sage botani"
          eager
          className="absolute inset-0 w-full h-full object-cover object-center"
        />
        <img
          src={GENERATED_ASSETS.floralOliveBotanicalCorner}
          alt=""
          aria-hidden="true"
          referrerPolicy="no-referrer"
          decoding="async"
          className="absolute -top-2 -left-2 w-28 sm:w-32 h-auto pointer-events-none select-none animate-botanical-sway"
        />
        <img
          src={GENERATED_ASSETS.floralOliveBotanicalCorner}
          alt=""
          aria-hidden="true"
          referrerPolicy="no-referrer"
          decoding="async"
          className="absolute -bottom-2 -right-2 w-28 sm:w-32 h-auto pointer-events-none select-none scale-x-[-1] scale-y-[-1] animate-botanical-sway-rev"
        />

        <div className="relative z-10 w-full max-w-[310px] mx-auto flex flex-col items-center">
          <p className="text-[10px] tracking-[0.26em] uppercase font-medium text-[#526E59] mb-4 open-stagger-1">
            {coverTagline || 'THE WEDDING OF'}
          </p>

          <div className="relative mb-5 open-stagger-photo">
            <div
              className="absolute inset-0 bg-[#DDE8DD]/90 border border-white rounded-t-[130px] rounded-b-2xl -rotate-6 scale-[1.03] shadow-sm"
              aria-hidden="true"
            />
            {safeCouplePhoto ? (
              <div className="relative w-48 sm:w-52 aspect-[4/5] rounded-t-[130px] rounded-b-2xl overflow-hidden border-[5px] border-white shadow-lg bg-white">
                <SafeImage
                  src={safeCouplePhoto}
                  alt={`${groomName} & ${brideName}`}
                  eager
                  className="w-full h-full object-cover object-top"
                />
              </div>
            ) : (
              <div className="relative w-40 h-44 rounded-t-[130px] rounded-b-2xl border-[5px] border-white shadow-lg bg-[#F6FAF6] flex flex-col items-center justify-center px-4">
                <span className="text-3xl font-semibold tracking-[0.1em] text-[#253B2C]" style={{ fontFamily: displayFont }}>
                  {monogram}
                </span>
                <span className="h-px w-10 bg-[#4E7358]/40 my-2" />
                <span className="text-[9px] tracking-[0.24em] uppercase text-[#526E59]">
                  Wedding Crest
                </span>
              </div>
            )}
          </div>

          <h1
            className="text-4xl font-semibold leading-tight text-[#253B2C] mb-1 open-stagger-2"
            style={{ fontFamily: displayFont }}
          >
            {groomName} <span className="italic font-normal text-[#5C8066]">&amp;</span> {brideName}
          </h1>
          <p className="text-xs text-[#546E5C] mb-4 open-stagger-3">{ceremonyDate}</p>

          {!isHero ? (
            <>
              <div className="w-full py-2.5 px-4 rounded-2xl bg-white/88 border border-[#C7D9C9] mb-4 open-stagger-4">
                <p className="text-[10px] uppercase tracking-[0.18em] text-[#5D7864]">Kepada Yth.</p>
                <p className="text-sm font-semibold text-[#24382A] mt-0.5">
                  {guestName || 'Tamu Undangan'}
                </p>
              </div>
              <button
                type="button"
                onClick={onOpenInvitation}
                className="open-stagger-5 inline-flex items-center justify-center gap-2 px-7 py-2.5 rounded-full text-xs font-medium tracking-[0.1em] text-white shadow-md transition-transform hover:scale-[1.03] active:scale-[0.98]"
                style={{ backgroundColor: primaryColor || '#4E7358' }}
              >
                <MailOpen className="w-3.5 h-3.5" />
                <span>Buka Undangan</span>
              </button>
              {showMusicButton && onToggleMusic && (
                <button
                  type="button"
                  onClick={onToggleMusic}
                  className="open-stagger-6 mt-3 inline-flex items-center gap-1.5 text-[11px] text-[#4E7358] hover:opacity-80"
                >
                  {isPlaying ? <Pause className="w-3 h-3" /> : <Music className="w-3 h-3" />}
                  <span>{isPlaying ? 'Jeda Musik' : 'Putar Musik'}</span>
                </button>
              )}
            </>
          ) : (
            <div className="open-stagger-4 text-[#4E7358]">
              {ceremonyVenue && <p className="text-xs mb-2">{ceremonyVenue}</p>}
              <div className="flex flex-col items-center -space-y-2.5 opacity-75">
                <ChevronDown className="w-4 h-4" />
                <ChevronDown className="w-4 h-4" />
              </div>
            </div>
          )}
        </div>
      </div>
    );
  }

  // 3. NOIR AYSHA GOLD
  if (variant === 'noir-aysha-spotlight') {
    return (
      <div
        className={`relative w-full ${viewportClass} flex flex-col items-center justify-center px-6 py-10 overflow-hidden text-center ${typographyWeightClasses}`}
        style={{ backgroundColor: '#0E0E10', color: '#F5EFE3', fontFamily: bodyFont, ...typographyWeightStyle }}
      >
        <SafeImage
          src={GENERATED_ASSETS.refNoirAyshaBg}
          alt="Latar obsidian hitam mewah dengan garis emas"
          eager
          className="absolute inset-0 w-full h-full object-cover object-center"
        />
        <img
          src={GENERATED_ASSETS.refNoirGoldFloralCorner}
          alt=""
          aria-hidden="true"
          referrerPolicy="no-referrer"
          decoding="async"
          className="absolute -top-2 -left-2 w-32 sm:w-40 h-auto pointer-events-none select-none animate-botanical-sway"
        />
        <img
          src={GENERATED_ASSETS.refNoirGoldFloralCorner}
          alt=""
          aria-hidden="true"
          referrerPolicy="no-referrer"
          decoding="async"
          className="absolute -bottom-2 -right-2 w-32 sm:w-40 h-auto pointer-events-none select-none scale-x-[-1] scale-y-[-1] animate-botanical-sway-rev"
        />

        <div className="relative z-10 w-full max-w-[300px] mx-auto flex flex-col items-center">
          <p className="text-[11px] tracking-[0.38em] uppercase text-[#DFC285]/85 mb-1 open-stagger-1">
            {monogram}
          </p>
          <span className="h-6 w-px bg-gradient-to-b from-transparent via-[#DFC285]/80 to-[#DFC285] mb-3 open-stagger-1" />

          <div className="relative p-1.5 rounded-t-[160px] rounded-b-lg border border-[#DFC285]/55 bg-white/[0.05] shadow-2xl mb-4 open-stagger-photo">
            {safeCouplePhoto ? (
              <div className="w-44 sm:w-48 aspect-[3/4] rounded-t-[150px] rounded-b-md overflow-hidden">
                <SafeImage
                  src={safeCouplePhoto}
                  alt={`${groomName} & ${brideName}`}
                  eager
                  className="w-full h-full object-cover object-top grayscale-[28%] contrast-[1.06]"
                />
              </div>
            ) : (
              <div className="w-36 h-44 rounded-t-[150px] rounded-b-md bg-[#16161A]/90 flex flex-col items-center justify-center px-3">
                <span className="text-3xl font-medium tracking-[0.12em] text-[#DFC285]" style={{ fontFamily: displayFont }}>
                  {monogram}
                </span>
                <span className="text-[9px] tracking-[0.26em] uppercase text-[#C9BDA6] mt-2">
                  The Wedding
                </span>
              </div>
            )}
          </div>

          <p className="text-[10px] tracking-[0.28em] uppercase text-[#C9BDA6] mb-1 open-stagger-2">
            {coverTagline || 'WALIMATUL URS'}
          </p>
          <h1
            className="text-3xl sm:text-[36px] font-medium tracking-[0.04em] leading-tight text-[#F8F1E4] mb-1.5 open-stagger-2"
            style={{ fontFamily: displayFont }}
          >
            {groomName} <span className="text-[#DFC285] italic font-normal">&amp;</span> {brideName}
          </h1>
          <p className="text-[11px] tracking-[0.18em] text-[#DFC285]/85 mb-4 open-stagger-3">
            {ceremonyDate}
          </p>

          {!isHero ? (
            <>
              <div className="mb-4 open-stagger-4">
                <p className="text-[10px] tracking-[0.2em] uppercase text-[#B5AB9A]">Kepada Yth.</p>
                <p className="text-sm font-medium text-white mt-0.5">
                  {guestName || 'Tamu Undangan'}
                </p>
              </div>
              <button
                type="button"
                onClick={onOpenInvitation}
                className="open-stagger-5 inline-flex items-center justify-center gap-2 px-7 py-2.5 rounded-full text-[11px] font-medium tracking-[0.18em] uppercase border border-[#DFC285] text-[#DFC285] bg-[#DFC285]/10 hover:bg-[#DFC285] hover:text-[#111114] transition-colors"
              >
                <MailOpen className="w-3.5 h-3.5" />
                <span>Buka Undangan</span>
              </button>
              {showMusicButton && onToggleMusic && (
                <button
                  type="button"
                  onClick={onToggleMusic}
                  className="open-stagger-6 mt-3 inline-flex items-center gap-1.5 text-[11px] text-[#C9BDA6] hover:text-[#DFC285]"
                >
                  {isPlaying ? <Pause className="w-3 h-3" /> : <Music className="w-3 h-3" />}
                  <span>{isPlaying ? 'Jeda Musik' : 'Putar Musik'}</span>
                </button>
              )}
            </>
          ) : (
            <div className="open-stagger-4 text-[#DFC285]/80">
              {ceremonyVenue && <p className="text-[11px] text-[#D8CEBE] mb-2">{ceremonyVenue}</p>}
              <div className="flex flex-col items-center -space-y-2.5">
                <ChevronDown className="w-4 h-4" />
                <ChevronDown className="w-4 h-4" />
              </div>
            </div>
          )}
        </div>
      </div>
    );
  }

  // 4. IVORY LANTERN ARCH
  if (variant === 'ivory-lantern-arch') {
    return (
      <div
        className={`relative w-full ${viewportClass} flex flex-col items-center justify-center px-6 py-12 overflow-hidden text-center ${typographyWeightClasses}`}
        style={{ backgroundColor: '#FAF6ED', color: '#3F321E', fontFamily: bodyFont, ...typographyWeightStyle }}
      >
        <SafeImage
          src={GENERATED_ASSETS.refIvoryLanternBg}
          alt="Latar gading emas dengan lentera bulan sabit Islami"
          eager
          className="absolute inset-0 w-full h-full object-cover object-center"
        />

        <div className="relative z-10 w-full max-w-[300px] mx-auto flex flex-col items-center mt-4">
          <p className="text-[10px] tracking-[0.26em] uppercase text-[#9A7A3A] font-medium mb-1 open-stagger-1">
            {coverTagline || 'WALIMATUL URS'}
          </p>
          <p className="text-xs italic text-[#7A643B] mb-4 open-stagger-1" style={{ fontFamily: displayFont }}>
            Bismillahirrahmanirrahim
          </p>

          <div className="p-2 rounded-t-[999px] rounded-b-xl border border-[#C9A24A]/70 bg-white/90 shadow-md mb-4 open-stagger-photo">
            {safeCouplePhoto ? (
              <div className="w-44 sm:w-48 aspect-[4/5] rounded-t-[999px] rounded-b-lg overflow-hidden border border-[#E5D2A3]">
                <SafeImage
                  src={safeCouplePhoto}
                  alt={`${groomName} & ${brideName}`}
                  eager
                  className="w-full h-full object-cover object-top"
                />
              </div>
            ) : (
              <div className="w-36 h-44 rounded-t-[999px] rounded-b-lg border border-[#E5D2A3] bg-[#FAF6ED]/80 flex flex-col items-center justify-center px-3">
                <span className="text-3xl font-semibold tracking-[0.12em] text-[#B58B34]" style={{ fontFamily: displayFont }}>
                  {monogram}
                </span>
                <span className="text-[9px] tracking-[0.22em] uppercase text-[#8E7034] mt-2">
                  Walimatul Urs
                </span>
              </div>
            )}
          </div>

          <h1
            className="text-3xl sm:text-[36px] font-semibold leading-tight text-[#433319] mb-1 open-stagger-2"
            style={{ fontFamily: displayFont }}
          >
            {groomName} <span className="italic font-normal text-[#B88D34]">&amp;</span> {brideName}
          </h1>
          <p className="text-[11px] font-medium tracking-[0.14em] text-[#8E7034] mb-4 open-stagger-3">
            {ceremonyDate}
          </p>

          {!isHero ? (
            <>
              <div className="w-full py-2 px-4 rounded-full bg-white/90 border border-[#DFCCA1] mb-4 open-stagger-4">
                <p className="text-[10px] tracking-[0.16em] uppercase text-[#8E7340]">Kepada Yth.</p>
                <p className="text-sm font-semibold text-[#3C2E18]">
                  {guestName || 'Tamu Undangan'}
                </p>
              </div>
              <button
                type="button"
                onClick={onOpenInvitation}
                className="open-stagger-5 inline-flex items-center justify-center gap-2 px-7 py-2.5 rounded-full text-xs font-medium tracking-[0.1em] text-white shadow-md transition-transform hover:scale-[1.03] active:scale-[0.98]"
                style={{ backgroundColor: primaryColor || '#B58B34' }}
              >
                <MailOpen className="w-3.5 h-3.5" />
                <span>Buka Undangan</span>
              </button>
              {showMusicButton && onToggleMusic && (
                <button
                  type="button"
                  onClick={onToggleMusic}
                  className="open-stagger-6 mt-3 inline-flex items-center gap-1.5 text-[11px] text-[#9A7A3A] hover:opacity-80"
                >
                  {isPlaying ? <Pause className="w-3 h-3" /> : <Music className="w-3 h-3" />}
                  <span>{isPlaying ? 'Jeda Musik' : 'Putar Musik'}</span>
                </button>
              )}
            </>
          ) : (
            <div className="open-stagger-4 text-[#9A7A3A]">
              {ceremonyVenue && <p className="text-xs text-[#6E5B38] mb-2">{ceremonyVenue}</p>}
              <div className="flex flex-col items-center -space-y-2.5 opacity-80">
                <ChevronDown className="w-4 h-4" />
                <ChevronDown className="w-4 h-4" />
              </div>
            </div>
          )}
        </div>
      </div>
    );
  }

  // 5. PHINISI BLUSH COUTURE
  return (
    <div
      className={`relative w-full ${viewportClass} flex flex-col items-center justify-center px-6 py-10 overflow-hidden text-center ${typographyWeightClasses}`}
      style={{ backgroundColor: '#FDF0F3', color: '#4B2A34', fontFamily: bodyFont, ...typographyWeightStyle }}
    >
      <SafeImage
        src={GENERATED_ASSETS.refPhinisiBlushBg}
        alt="Latar pastel blush pink ombak rose gold"
        eager
        className="absolute inset-0 w-full h-full object-cover object-center"
      />
      <img
        src={GENERATED_ASSETS.floralBlushPeonyCorner}
        alt=""
        aria-hidden="true"
        referrerPolicy="no-referrer"
        decoding="async"
        className="absolute -top-2 -right-2 w-28 sm:w-32 h-auto pointer-events-none select-none scale-x-[-1] animate-botanical-sway-rev"
      />

      <div className="relative z-10 w-full max-w-[304px] mx-auto flex flex-col items-center">
        <p className="text-[10px] tracking-[0.26em] uppercase font-medium text-[#A95F73] mb-3 open-stagger-1">
          {coverTagline || 'THE WEDDING OF'}
        </p>

        <div className="relative mb-5 open-stagger-photo">
          <div
            className="absolute inset-0 translate-x-2.5 translate-y-2.5 rounded-[28px] border border-[#C87E90]/60 bg-[#FBE2E8]/80"
            aria-hidden="true"
          />
          {safeCouplePhoto ? (
            <div className="relative w-48 sm:w-52 aspect-[4/5] rounded-[28px] overflow-hidden border-[4px] border-white shadow-md bg-white">
              <SafeImage
                src={safeCouplePhoto}
                alt={`${groomName} & ${brideName}`}
                eager
                className="w-full h-full object-cover object-top"
              />
            </div>
          ) : (
            <div className="relative w-40 h-44 rounded-[28px] border-[4px] border-white shadow-md bg-[#FFF8FA] flex flex-col items-center justify-center px-4">
              <span className="text-3xl font-semibold tracking-[0.12em] text-[#C26F84]" style={{ fontFamily: displayFont }}>
                {monogram}
              </span>
              <span className="h-px w-10 bg-[#D8A1B0]/70 my-2" />
              <span className="text-[9px] tracking-[0.22em] uppercase text-[#A95F73]">
                The Wedding
              </span>
            </div>
          )}
        </div>

        <h1
          className="text-4xl font-semibold leading-tight text-[#4D2934] mb-1.5 open-stagger-2"
          style={{ fontFamily: displayFont }}
        >
          {groomName} <span className="italic font-normal text-[#C26F84]">&amp;</span> {brideName}
        </h1>
        <div className="inline-flex items-center gap-2 py-1 px-4 border-y border-[#D8A1B0]/70 mb-4 open-stagger-3">
          <span className="text-[11px] font-medium tracking-[0.14em] text-[#8E5363]">
            {ceremonyDate}
          </span>
        </div>

        {!isHero ? (
          <>
            <div className="mb-4 open-stagger-4">
              <p className="text-[10px] tracking-[0.18em] uppercase text-[#9A6070]">Kepada Yth.</p>
              <p className="text-sm font-semibold text-[#4B2A34] mt-0.5">
                {guestName || 'Tamu Undangan'}
              </p>
            </div>
            <button
              type="button"
              onClick={onOpenInvitation}
              className="open-stagger-5 inline-flex items-center justify-center gap-2 px-7 py-2.5 rounded-full text-xs font-medium tracking-[0.1em] text-white shadow-md transition-transform hover:scale-[1.03] active:scale-[0.98]"
              style={{ backgroundColor: primaryColor || '#C26F84' }}
            >
              <MailOpen className="w-3.5 h-3.5" />
              <span>Buka Undangan</span>
            </button>
            {showMusicButton && onToggleMusic && (
              <button
                type="button"
                onClick={onToggleMusic}
                className="open-stagger-6 mt-3 inline-flex items-center gap-1.5 text-[11px] text-[#B36076] hover:opacity-80"
              >
                {isPlaying ? <Pause className="w-3 h-3" /> : <Music className="w-3 h-3" />}
                <span>{isPlaying ? 'Jeda Musik' : 'Putar Musik'}</span>
              </button>
            )}
          </>
        ) : (
          <div className="open-stagger-4 text-[#A95F73]">
            {ceremonyVenue && <p className="text-xs text-[#7D4B5A] mb-2">{ceremonyVenue}</p>}
            <div className="flex flex-col items-center -space-y-2.5 opacity-80">
              <ChevronDown className="w-4 h-4" />
              <ChevronDown className="w-4 h-4" />
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

// ==================== FRESH COHESIVE SECTION LAYOUTS ====================

export const FreshReferenceQuote: React.FC<{
  variant: FreshReferenceVariant;
  displayFont: string;
  accentFont: string;
  openingQuote: string;
  openingQuoteSource?: string;
  invitationHeadline?: string;
  groomName: string;
  brideName: string;
}> = ({
  variant,
  displayFont,
  accentFont,
  openingQuote,
  openingQuoteSource,
  invitationHeadline,
  groomName,
  brideName,
}) => {
  const pal = FRESH_REF_PALETTES[variant];
  const hasQuote = Boolean(openingQuote && openingQuote.trim());
  const hasHeadline = Boolean(invitationHeadline && invitationHeadline.trim());
  if (!hasQuote && !hasHeadline) return null;
  const initials = `${(groomName[0] || 'R').toUpperCase()} · ${(brideName[0] || 'S').toUpperCase()}`;

  if (variant === 'noir-aysha-spotlight') {
    return (
      <div className="max-w-sm mx-auto text-left pl-5 border-l-2 reveal-child reveal-child-left reveal-delay-1" style={{ borderColor: pal.accent }}>
        <p className="text-[10px] tracking-[0.28em] uppercase mb-2 reveal-child reveal-child-down reveal-delay-1" style={{ color: pal.accent }}>
          {initials} — Prelude
        </p>
        {hasQuote && (
          <p className="text-[15px] italic leading-relaxed reveal-child reveal-child-right reveal-delay-2" style={{ fontFamily: accentFont, color: pal.text }}>
            {openingQuote}
          </p>
        )}
        {hasQuote && openingQuoteSource && (
          <p className="text-xs mt-2.5 font-medium reveal-child reveal-child-up reveal-delay-3" style={{ color: pal.accent }}>
            — {openingQuoteSource}
          </p>
        )}
        {hasHeadline && (
          <p className={`text-xs leading-relaxed ${hasQuote ? 'mt-3 pt-3 border-t border-white/10' : ''} reveal-child reveal-child-up reveal-delay-4`} style={{ color: pal.muted }}>
            {invitationHeadline}
          </p>
        )}
      </div>
    );
  }

  if (variant === 'batak-ulos-ribbon') {
    return (
      <div
        className="max-w-sm mx-auto px-5 py-6 rounded-xl border-y-2 text-center reveal-child reveal-child-tilt reveal-delay-1"
        style={{ backgroundColor: pal.cardBg, borderColor: pal.accent }}
      >
        <div className="flex items-center justify-center gap-2 mb-3 reveal-child reveal-child-down reveal-delay-1">
          <span className="h-px w-8 bg-[#E4BA62]/60" />
          <span className="text-[10px] tracking-[0.26em] uppercase" style={{ color: pal.accent }}>
            Horas
          </span>
          <span className="h-px w-8 bg-[#E4BA62]/60" />
        </div>
        {hasQuote && (
          <p className="text-sm italic leading-relaxed reveal-child reveal-child-zoom reveal-delay-2" style={{ fontFamily: accentFont, color: pal.text }}>
            {openingQuote}
          </p>
        )}
        {hasQuote && openingQuoteSource && (
          <p className="text-xs mt-2 font-medium reveal-child reveal-child-up reveal-delay-3" style={{ color: pal.accent }}>
            — {openingQuoteSource}
          </p>
        )}
        {hasHeadline && (
          <p className={`text-xs leading-relaxed ${hasQuote ? 'mt-3' : ''} reveal-child reveal-child-up reveal-delay-4`} style={{ color: pal.muted }}>
            {invitationHeadline}
          </p>
        )}
      </div>
    );
  }

  if (variant === 'ivory-lantern-arch') {
    return (
      <div
        className="max-w-sm mx-auto px-6 py-7 rounded-t-[999px] rounded-b-2xl border bg-white/90 shadow-sm text-center reveal-child reveal-child-zoom reveal-delay-1"
        style={{ borderColor: pal.border }}
      >
        <p className="text-[10px] tracking-[0.24em] uppercase mb-2 reveal-child reveal-child-down reveal-delay-2" style={{ color: pal.accent }}>
          Assalamu&apos;alaikum
        </p>
        {hasQuote && (
          <p className="text-sm italic leading-relaxed reveal-child reveal-child-up reveal-delay-3" style={{ fontFamily: accentFont, color: pal.text }}>
            {openingQuote}
          </p>
        )}
        {hasQuote && openingQuoteSource && (
          <p className="text-xs mt-2 font-semibold reveal-child reveal-child-up reveal-delay-4" style={{ color: pal.accent }}>
            — {openingQuoteSource}
          </p>
        )}
        {hasHeadline && (
          <p className={`text-xs leading-relaxed ${hasQuote ? 'mt-3 pt-3 border-t' : ''} reveal-child reveal-child-up reveal-delay-5`} style={{ borderColor: pal.border, color: pal.muted }}>
            {invitationHeadline}
          </p>
        )}
      </div>
    );
  }

  if (variant === 'phinisi-blush-ribbon') {
    return (
      <div className="relative max-w-sm mx-auto reveal-child reveal-child-card-deal reveal-delay-1">
        <div
          className="absolute inset-0 translate-x-2 translate-y-2 rounded-3xl border"
          style={{ borderColor: pal.border, backgroundColor: '#FCE6EC' }}
          aria-hidden="true"
        />
        <div
          className="relative px-6 py-6 rounded-3xl border text-center shadow-sm"
          style={{ backgroundColor: pal.cardBg, borderColor: '#FFFFFF' }}
        >
          <p className="text-xs tracking-[0.24em] uppercase mb-2 font-medium reveal-child reveal-child-down reveal-delay-2" style={{ color: pal.accent, fontFamily: displayFont }}>
            {initials}
          </p>
          {hasQuote && (
            <p className="text-sm italic leading-relaxed reveal-child reveal-child-up reveal-delay-3" style={{ fontFamily: accentFont, color: pal.text }}>
              {openingQuote}
            </p>
          )}
          {hasQuote && openingQuoteSource && (
            <p className="text-xs mt-2 font-medium reveal-child reveal-child-up reveal-delay-4" style={{ color: pal.accent }}>
              — {openingQuoteSource}
            </p>
          )}
          {hasHeadline && (
            <p className={`text-xs leading-relaxed ${hasQuote ? 'mt-3' : ''} reveal-child reveal-child-up reveal-delay-5`} style={{ color: pal.muted }}>
              {invitationHeadline}
            </p>
          )}
        </div>
      </div>
    );
  }

  // sage-watercolor-deck
  return (
    <div
      className="relative max-w-sm mx-auto px-6 py-6 rounded-2xl border bg-white/88 shadow-sm text-center reveal-child reveal-child-tilt reveal-delay-1"
      style={{ borderColor: pal.border }}
    >
      <p className="text-[10px] tracking-[0.26em] uppercase mb-2 reveal-child reveal-child-down reveal-delay-2" style={{ color: pal.accent }}>
        {initials}
      </p>
      {hasQuote && (
        <p className="text-sm italic leading-relaxed reveal-child reveal-child-up reveal-delay-3" style={{ fontFamily: accentFont, color: pal.text }}>
          {openingQuote}
        </p>
      )}
      {hasQuote && openingQuoteSource && (
        <p className="text-xs mt-2 font-semibold reveal-child reveal-child-up reveal-delay-4" style={{ color: pal.accent }}>
          — {openingQuoteSource}
        </p>
      )}
      {hasHeadline && (
        <p className={`text-xs leading-relaxed ${hasQuote ? 'mt-3 pt-3 border-t' : ''} reveal-child reveal-child-up reveal-delay-5`} style={{ borderColor: pal.border, color: pal.muted }}>
          {invitationHeadline}
        </p>
      )}
    </div>
  );
};

export interface RefPerson {
  label: string;
  short: string;
  full: string;
  bio: string;
  ig?: string;
  photo: string;
}

export const FreshReferenceProfiles: React.FC<{
  variant: FreshReferenceVariant;
  displayFont: string;
  people: RefPerson[];
}> = ({ variant, displayFont, people }) => {
  const pal = FRESH_REF_PALETTES[variant];

  return (
    <div className="max-w-md mx-auto">
      <div className="text-center mb-6">
        <p className="text-[10px] tracking-[0.28em] uppercase mb-1 reveal-child reveal-child-down reveal-delay-1" style={{ color: pal.accent }}>
          Mempelai
        </p>
        <h2 className="text-3xl font-semibold reveal-child reveal-child-up reveal-delay-2" style={{ fontFamily: displayFont, color: pal.text }}>
          Bride &amp; Groom
        </h2>
      </div>

      {variant === 'sage-watercolor-deck' ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-6 items-start">
          {people.map((person, idx) => (
            <ScrollRevealItem
              key={person.label}
              baseClass={`reveal-item ${idx === 0 ? 'reveal-child-left' : 'reveal-child-right'}`}
              visibleClass="reveal-item-visible"
              batchStepMs={340}
              className={idx === 1 ? 'sm:mt-4' : ''}
            >
              <div
                className={`bg-white p-3 pb-5 rounded-xl border shadow-sm text-center ${
                  idx === 0 ? 'sm:-rotate-2' : 'sm:rotate-2'
                }`}
                style={{ borderColor: pal.border }}
              >
                {person.photo?.trim() ? (
                  <div className="aspect-[4/5] w-full overflow-hidden rounded-t-full rounded-b-lg mb-3 reveal-child reveal-child-clip reveal-delay-1">
                    <SafeImage src={person.photo} alt={person.full} className="w-full h-full object-cover object-top" />
                  </div>
                ) : (
                  <div
                    className="w-16 h-16 mx-auto rounded-full border flex items-center justify-center mb-3 text-2xl font-semibold"
                    style={{ borderColor: pal.border, backgroundColor: pal.surface, color: pal.accent, fontFamily: displayFont }}
                  >
                    {(person.short || person.full || 'M')[0]}
                  </div>
                )}
                <p className="text-[10px] tracking-[0.2em] uppercase" style={{ color: pal.accent }}>
                  {person.label}
                </p>
                <h3 className="text-xl font-semibold mt-0.5" style={{ fontFamily: displayFont, color: pal.text }}>
                  {person.full}
                </h3>
                {person.bio?.trim() && (
                  <p className="text-[11px] leading-relaxed mt-1.5" style={{ color: pal.muted }}>
                    {person.bio}
                  </p>
                )}
                {person.ig && (
                  <p className="inline-flex items-center gap-1 text-[11px] mt-2 font-medium" style={{ color: pal.accent }}>
                    <Instagram className="w-3 h-3" />
                    <span>{person.ig}</span>
                  </p>
                )}
              </div>
            </ScrollRevealItem>
          ))}
        </div>
      ) : variant === 'noir-aysha-spotlight' ? (
        <div className="space-y-5">
          {people.map((person, idx) => (
            <ScrollRevealItem
              key={person.label}
              baseClass={`reveal-item ${idx === 1 ? 'reveal-child-right' : 'reveal-child-left'}`}
              visibleClass="reveal-item-visible"
              batchStepMs={340}
            >
              <div
                className={`flex items-center gap-4 p-3 rounded-xl border ${
                  idx === 1 ? 'flex-row-reverse text-right' : 'text-left'
                }`}
                style={{ backgroundColor: pal.cardBg, borderColor: pal.border }}
              >
                {person.photo?.trim() ? (
                  <div className="w-24 sm:w-28 shrink-0 aspect-[3/4] rounded-t-full rounded-b overflow-hidden border border-[#DFC285]/45 reveal-child reveal-child-zoom reveal-delay-1">
                    <SafeImage
                      src={person.photo}
                      alt={person.full}
                      className="w-full h-full object-cover object-top grayscale-[25%]"
                    />
                  </div>
                ) : (
                  <div
                    className="w-16 h-20 shrink-0 rounded-t-full rounded-b border border-[#DFC285]/45 bg-white/[0.04] flex items-center justify-center text-2xl font-medium"
                    style={{ color: pal.accent, fontFamily: displayFont }}
                  >
                    {(person.short || person.full || 'M')[0]}
                  </div>
                )}
                <div className="flex-1 min-w-0">
                  <p className="text-[10px] tracking-[0.24em] uppercase" style={{ color: pal.accent }}>
                    0{idx + 1} · {person.label}
                  </p>
                  <h3 className="text-2xl font-medium mt-0.5 leading-snug" style={{ fontFamily: displayFont, color: pal.text }}>
                    {person.full}
                  </h3>
                  {person.bio?.trim() && (
                    <p className="text-[11px] leading-relaxed mt-1.5" style={{ color: pal.muted }}>
                      {person.bio}
                    </p>
                  )}
                  {person.ig && (
                    <p className="inline-flex items-center gap-1 text-[11px] mt-2" style={{ color: pal.accent }}>
                      <Instagram className="w-3 h-3" />
                      <span>{person.ig}</span>
                    </p>
                  )}
                </div>
              </div>
            </ScrollRevealItem>
          ))}
        </div>
      ) : variant === 'batak-ulos-ribbon' ? (
        <div className="space-y-5">
          {people.map((person, idx) => (
            <ScrollRevealItem
              key={person.label}
              baseClass={`reveal-item ${idx === 0 ? 'reveal-child-left' : 'reveal-child-right'}`}
              visibleClass="reveal-item-visible"
              batchStepMs={340}
            >
              <div
                className="relative p-5 rounded-xl border-2 text-center"
                style={{ backgroundColor: pal.cardBg, borderColor: pal.accent }}
              >
                {person.photo?.trim() ? (
                  <div className="w-28 h-28 mx-auto rounded-full p-1 border border-[#E4BA62] mb-3 reveal-child reveal-child-zoom reveal-delay-1">
                    <div className="w-full h-full rounded-full overflow-hidden">
                      <SafeImage src={person.photo} alt={person.full} className="w-full h-full object-cover object-top" />
                    </div>
                  </div>
                ) : (
                  <div
                    className="w-16 h-16 mx-auto rounded-full border border-[#E4BA62] bg-[#3B0609]/80 flex items-center justify-center mb-3 text-2xl font-semibold"
                    style={{ color: '#E4BA62', fontFamily: displayFont }}
                  >
                    {(person.short || person.full || 'M')[0]}
                  </div>
                )}
                <div className="inline-block px-4 py-1 border-y border-[#E4BA62]/70 mb-2">
                  <h3 className="text-xl font-semibold" style={{ fontFamily: displayFont, color: pal.text }}>
                    {person.full}
                  </h3>
                </div>
                <p className="text-[10px] tracking-[0.2em] uppercase" style={{ color: pal.accent }}>
                  {person.label}
                </p>
                {person.bio?.trim() && (
                  <p className="text-[11px] leading-relaxed mt-1.5 max-w-xs mx-auto" style={{ color: pal.muted }}>
                    {person.bio}
                  </p>
                )}
                {person.ig && (
                  <p className="inline-flex items-center gap-1 text-[11px] mt-2" style={{ color: pal.accent }}>
                    <Instagram className="w-3 h-3" />
                    <span>{person.ig}</span>
                  </p>
                )}
              </div>
            </ScrollRevealItem>
          ))}
        </div>
      ) : variant === 'ivory-lantern-arch' ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          {people.map((person, idx) => (
            <ScrollRevealItem
              key={person.label}
              baseClass={`reveal-item ${idx === 0 ? 'reveal-child-left' : 'reveal-child-right'}`}
              visibleClass="reveal-item-visible"
              batchStepMs={340}
            >
              <div
                className="p-4 pt-5 rounded-t-[999px] rounded-b-xl border bg-white text-center shadow-xs h-full"
                style={{ borderColor: pal.border }}
              >
                {person.photo?.trim() ? (
                  <div className="w-28 aspect-[4/5] mx-auto rounded-t-[999px] rounded-b-lg overflow-hidden border mb-3 reveal-child reveal-child-zoom reveal-delay-1" style={{ borderColor: pal.accent }}>
                    <SafeImage src={person.photo} alt={person.full} className="w-full h-full object-cover object-top" />
                  </div>
                ) : (
                  <div
                    className="w-16 h-16 mx-auto rounded-full border mb-3 flex items-center justify-center text-2xl font-semibold"
                    style={{ borderColor: pal.accent, backgroundColor: '#FAF6ED', color: pal.accent, fontFamily: displayFont }}
                  >
                    {(person.short || person.full || 'M')[0]}
                  </div>
                )}
                <p className="text-[10px] tracking-[0.2em] uppercase" style={{ color: pal.accent }}>
                  {person.label}
                </p>
                <h3 className="text-lg font-semibold mt-0.5 leading-snug" style={{ fontFamily: displayFont, color: pal.text }}>
                  {person.full}
                </h3>
                {person.bio?.trim() && (
                  <p className="text-[11px] leading-relaxed mt-1.5" style={{ color: pal.muted }}>
                    {person.bio}
                  </p>
                )}
                {person.ig && (
                  <p className="inline-flex items-center gap-1 text-[11px] mt-2" style={{ color: pal.accent }}>
                    <Instagram className="w-3 h-3" />
                    <span>{person.ig}</span>
                  </p>
                )}
              </div>
            </ScrollRevealItem>
          ))}
        </div>
      ) : (
        // phinisi-blush-ribbon
        <div className="space-y-5">
          {people.map((person, idx) => (
            <ScrollRevealItem
              key={person.label}
              baseClass={`reveal-item ${idx === 0 ? 'reveal-child-card-deal' : 'reveal-child-tilt'}`}
              visibleClass="reveal-item-visible"
              batchStepMs={340}
              className="relative"
            >
              <div
                className="absolute inset-0 translate-x-1.5 translate-y-1.5 rounded-3xl border"
                style={{ borderColor: pal.border, backgroundColor: '#FBE3EA' }}
                aria-hidden="true"
              />
              <div className="relative flex items-center gap-4 p-4 rounded-3xl bg-white border border-white shadow-xs">
                {person.photo?.trim() ? (
                  <div className="w-20 h-24 shrink-0 rounded-2xl overflow-hidden border-2 border-[#F5D6DF] reveal-child reveal-child-zoom reveal-delay-1">
                    <SafeImage src={person.photo} alt={person.full} className="w-full h-full object-cover object-top" />
                  </div>
                ) : (
                  <div
                    className="w-16 h-16 shrink-0 rounded-2xl border-2 border-[#F5D6DF] bg-[#FFF8FA] flex items-center justify-center text-2xl font-semibold"
                    style={{ color: pal.accent, fontFamily: displayFont }}
                  >
                    {(person.short || person.full || 'M')[0]}
                  </div>
                )}
                <div className="text-left min-w-0">
                  <p className="text-[10px] tracking-[0.2em] uppercase" style={{ color: pal.accent }}>
                    {person.label}
                  </p>
                  <h3 className="text-xl font-semibold mt-0.5 leading-snug" style={{ fontFamily: displayFont, color: pal.text }}>
                    {person.full}
                  </h3>
                  {person.bio?.trim() && (
                    <p className="text-[11px] leading-relaxed mt-1" style={{ color: pal.muted }}>
                      {person.bio}
                    </p>
                  )}
                  {person.ig && (
                    <p className="inline-flex items-center gap-1 text-[11px] mt-1.5" style={{ color: pal.accent }}>
                      <Instagram className="w-3 h-3" />
                      <span>{person.ig}</span>
                    </p>
                  )}
                </div>
              </div>
            </ScrollRevealItem>
          ))}
        </div>
      )}
    </div>
  );
};

export const FreshReferenceCountdown: React.FC<{
  variant: FreshReferenceVariant;
  displayFont: string;
  units: Array<{ label: string; value: number }>;
}> = ({ variant, displayFont, units }) => {
  const pal = FRESH_REF_PALETTES[variant];

  return (
    <div className="max-w-sm mx-auto text-center">
      <p className="text-[10px] tracking-[0.28em] uppercase mb-3 reveal-child reveal-child-down reveal-delay-1" style={{ color: pal.accent }}>
        Menuju Hari Bahagia
      </p>
      <div className={`grid grid-cols-4 ${variant === 'noir-aysha-spotlight' ? 'gap-0 divide-x' : 'gap-2.5'}`} style={variant === 'noir-aysha-spotlight' ? { borderColor: pal.border } : undefined}>
        {units.map((u) => (
          <ScrollRevealItem
            key={u.label}
            baseClass="reveal-item reveal-child-zoom"
            visibleClass="reveal-item-visible"
            batchStepMs={110}
            className={
              variant === 'batak-ulos-ribbon'
                ? 'py-3 px-1 rounded-lg border-y-2'
                : variant === 'sage-watercolor-deck'
                  ? 'py-3.5 px-1 rounded-full bg-white border shadow-xs'
                  : variant === 'ivory-lantern-arch'
                    ? 'py-3 px-1 rounded-t-full rounded-b-lg bg-white border shadow-xs'
                    : variant === 'phinisi-blush-ribbon'
                      ? 'py-3 px-1 rounded-2xl bg-white border-2 shadow-xs'
                      : 'py-2 px-1'
            }
            style={{
              backgroundColor: variant === 'batak-ulos-ribbon' ? pal.cardBg : undefined,
              borderColor: pal.border,
            }}
          >
            <div className="text-2xl font-semibold tabular-nums" style={{ fontFamily: displayFont, color: pal.text }}>
              {String(u.value).padStart(2, '0')}
            </div>
            <div className="text-[10px] tracking-[0.14em] uppercase mt-0.5" style={{ color: pal.muted }}>
              {u.label}
            </div>
          </ScrollRevealItem>
        ))}
      </div>
    </div>
  );
};

export const FreshReferenceEventCard: React.FC<{
  variant: FreshReferenceVariant;
  displayFont: string;
  title: string;
  date: string;
  time: string;
  venue: string;
  address: string;
  mapsUrl?: string;
  isCeremony: boolean;
}> = ({ variant, displayFont, title, date, time, venue, address, mapsUrl, isCeremony }) => {
  const pal = FRESH_REF_PALETTES[variant];
  const safeMaps =
    mapsUrl && (mapsUrl.startsWith('https://') || mapsUrl.startsWith('http://'))
      ? mapsUrl
      : undefined;

  return (
    <div className="max-w-sm mx-auto">
      <div
        className={`overflow-hidden text-center reveal-child ${
          isCeremony ? 'reveal-child-tilt reveal-delay-1' : 'reveal-child-card-deal reveal-delay-2'
        } ${
          variant === 'batak-ulos-ribbon'
            ? 'rounded-xl border-2'
            : variant === 'sage-watercolor-deck'
              ? 'rounded-2xl border bg-white shadow-sm'
              : variant === 'ivory-lantern-arch'
                ? 'rounded-t-[140px] rounded-b-2xl border bg-white shadow-xs'
                : variant === 'phinisi-blush-ribbon'
                  ? 'rounded-3xl border-2 bg-white shadow-sm'
                  : 'rounded-xl border'
        }`}
        style={{
          backgroundColor: pal.isDark ? pal.cardBg : undefined,
          borderColor: variant === 'batak-ulos-ribbon' ? pal.accent : pal.border,
        }}
      >
        <div
          className="px-5 py-3 border-b"
          style={{
            borderColor: pal.border,
            backgroundColor:
              variant === 'batak-ulos-ribbon'
                ? 'rgba(228,186,98,0.12)'
                : variant === 'noir-aysha-spotlight'
                  ? 'rgba(223,194,133,0.08)'
                  : variant === 'phinisi-blush-ribbon'
                    ? '#FDEBF0'
                    : variant === 'sage-watercolor-deck'
                      ? '#EDF4EE'
                      : '#FAF4E7',
          }}
        >
          <p className="text-[10px] tracking-[0.26em] uppercase reveal-child reveal-child-down reveal-delay-2" style={{ color: pal.accent }}>
            {isCeremony ? 'Acara Utama' : 'Walimah'}
          </p>
          <h3 className="text-2xl font-semibold mt-0.5 reveal-child reveal-child-up reveal-delay-3" style={{ fontFamily: displayFont, color: pal.text }}>
            {title}
          </h3>
        </div>
        <div className="p-5 space-y-2">
          {date?.trim() && (
            <p className="inline-flex items-center gap-1.5 text-sm font-semibold reveal-child reveal-child-left reveal-delay-3" style={{ color: pal.text }}>
              <Calendar className="w-3.5 h-3.5" style={{ color: pal.accent }} />
              <span>{date}</span>
            </p>
          )}
          {time?.trim() && (
            <p className="flex items-center justify-center gap-1.5 text-xs reveal-child reveal-child-right reveal-delay-3" style={{ color: pal.muted }}>
              <Clock className="w-3.5 h-3.5" style={{ color: pal.accent }} />
              <span>{time}</span>
            </p>
          )}
          {(venue?.trim() || address?.trim()) && (
            <div className="pt-2 reveal-child reveal-child-up reveal-delay-4">
              {venue?.trim() && (
                <p className="text-sm font-semibold" style={{ color: pal.text }}>
                  {venue}
                </p>
              )}
              {address?.trim() && (
                <p className="text-xs leading-relaxed mt-1" style={{ color: pal.muted }}>
                  {address}
                </p>
              )}
            </div>
          )}
          {safeMaps && (
            <div className="pt-3 reveal-child reveal-child-zoom reveal-delay-5">
              <a
                href={safeMaps}
                target="_blank"
                rel="noopener noreferrer"
                className={`inline-flex items-center gap-1.5 px-5 py-2 rounded-full text-xs font-medium ${
                  variant === 'noir-aysha-spotlight' ? 'border border-[#DFC285]' : ''
                }`}
                style={{ backgroundColor: pal.buttonBg, color: pal.buttonText }}
              >
                <MapPin className="w-3.5 h-3.5" />
                <span>Lihat Lokasi</span>
              </a>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export const FreshReferenceStory: React.FC<{
  variant: FreshReferenceVariant;
  displayFont: string;
  stories: LoveStoryItem[];
}> = ({ variant, displayFont, stories }) => {
  if (!stories || stories.length === 0) return null;
  const pal = FRESH_REF_PALETTES[variant];

  return (
    <div className="max-w-md mx-auto">
      <div className="text-center mb-6">
        <p className="text-[10px] tracking-[0.28em] uppercase mb-1 reveal-child reveal-child-down reveal-delay-1" style={{ color: pal.accent }}>
          Perjalanan Cinta
        </p>
        <h2 className="text-3xl font-semibold reveal-child reveal-child-up reveal-delay-2" style={{ fontFamily: displayFont, color: pal.text }}>
          Kisah Kami
        </h2>
      </div>
      <div className="space-y-4">
        {stories.map((item, idx) => (
          <ScrollRevealItem
            key={item.id}
            baseClass={`reveal-item ${idx % 2 === 0 ? 'reveal-child-left' : 'reveal-child-right'}`}
            visibleClass="reveal-item-visible"
            batchStepMs={220}
            className="flex gap-3.5 items-start p-4 rounded-2xl border"
            style={{
              backgroundColor: pal.cardBg,
              borderColor: pal.border,
            }}
          >
            <div
              className="w-9 h-9 shrink-0 rounded-full flex items-center justify-center text-xs font-semibold border reveal-child reveal-child-zoom reveal-delay-1"
              style={{ borderColor: pal.accent, color: pal.accent, fontFamily: displayFont }}
            >
              0{idx + 1}
            </div>
            <div className="text-left min-w-0 flex-1">
              <p className="text-[10px] tracking-[0.18em] uppercase" style={{ color: pal.accent }}>
                {item.year}
              </p>
              <h3 className="text-lg font-semibold mt-0.5" style={{ fontFamily: displayFont, color: pal.text }}>
                {item.title}
              </h3>
              <p className="text-xs leading-relaxed mt-1" style={{ color: pal.muted }}>
                {item.description}
              </p>
            </div>
          </ScrollRevealItem>
        ))}
      </div>
    </div>
  );
};

export const FreshReferenceClosing: React.FC<{
  variant: FreshReferenceVariant;
  displayFont: string;
  closingMessage: string;
  closingSignature: string;
  ceremonyDate?: string;
  creditNode: React.ReactNode;
}> = ({ variant, displayFont, closingMessage, closingSignature, ceremonyDate, creditNode }) => {
  const pal = FRESH_REF_PALETTES[variant];

  return (
    <div
      className="relative w-full min-h-[480px] flex flex-col items-center justify-center px-7 pt-14 pb-28 overflow-hidden text-center"
      style={{ backgroundColor: pal.bg, color: pal.text }}
    >
      {/* EXACT SAME opening backdrop artwork */}
      <SafeImage
        src={pal.bgImage}
        alt={pal.bgAlt}
        className="absolute inset-0 w-full h-full object-cover object-center"
      />
      {pal.scrim && (
        <div className="absolute inset-0 pointer-events-none" style={{ background: pal.scrim }} />
      )}
      {pal.cornerPng && (
        <>
          <img
            src={pal.cornerPng}
            alt=""
            aria-hidden="true"
            referrerPolicy="no-referrer"
            loading="lazy"
            decoding="async"
            className={`absolute -top-2 ${
              pal.cornerRight ? '-right-2 scale-x-[-1] animate-botanical-sway-rev' : '-left-2 animate-botanical-sway'
            } w-28 sm:w-32 h-auto pointer-events-none select-none`}
          />
          <img
            src={pal.cornerPng}
            alt=""
            aria-hidden="true"
            referrerPolicy="no-referrer"
            loading="lazy"
            decoding="async"
            className={`absolute -bottom-2 ${
              pal.cornerRight ? '-left-2 scale-y-[-1] animate-botanical-sway' : '-right-2 scale-x-[-1] scale-y-[-1] animate-botanical-sway-rev'
            } w-28 sm:w-32 h-auto pointer-events-none select-none`}
          />
        </>
      )}

      <div className="relative z-10 w-full max-w-[310px] mx-auto reveal-child reveal-child-tilt reveal-delay-1">
        {variant === 'phinisi-blush-ribbon' && (
          <div
            className="absolute inset-0 translate-x-2 translate-y-2 rounded-3xl border"
            style={{ borderColor: pal.border, backgroundColor: '#FBE2E8' }}
            aria-hidden="true"
          />
        )}
        <div
          className={`relative px-6 py-9 ${
            variant === 'ivory-lantern-arch'
              ? 'rounded-t-[999px] rounded-b-2xl border bg-white/90 shadow-md'
              : variant === 'batak-ulos-ribbon'
                ? 'rounded-xl border-2'
                : variant === 'noir-aysha-spotlight'
                  ? 'rounded-t-[130px] rounded-b-xl border'
                  : variant === 'phinisi-blush-ribbon'
                    ? 'rounded-3xl border-2 border-white shadow-md'
                    : 'rounded-t-[120px] rounded-b-2xl border-4 border-white shadow-md'
          }`}
          style={{
            backgroundColor: pal.cardBg,
            borderColor:
              variant === 'batak-ulos-ribbon'
                ? pal.accent
                : variant === 'sage-watercolor-deck' || variant === 'phinisi-blush-ribbon'
                  ? '#FFFFFF'
                  : pal.border,
          }}
        >
          <p className="text-[10px] font-semibold tracking-[0.26em] uppercase mb-3 reveal-child reveal-child-down reveal-delay-2" style={{ color: pal.accent }}>
            Terima Kasih
          </p>
          {closingMessage?.trim() && (
            <p className="text-xs leading-relaxed mb-5 reveal-child reveal-child-up reveal-delay-3" style={{ color: pal.muted }}>
              {closingMessage}
            </p>
          )}
          <p className="text-[10px] tracking-[0.22em] uppercase mb-1 reveal-child reveal-child-up reveal-delay-4" style={{ color: pal.muted }}>
            Dengan Segenap Cinta
          </p>
          <h3 className="text-3xl font-semibold leading-tight reveal-child reveal-child-zoom reveal-delay-5" style={{ fontFamily: displayFont, color: pal.text }}>
            {closingSignature}
          </h3>
          {ceremonyDate && (
            <p className="text-[11px] font-medium mt-2 reveal-child reveal-child-up reveal-delay-5" style={{ color: pal.accent }}>
              {ceremonyDate}
            </p>
          )}
          <div className="mt-5 reveal-child reveal-child-up reveal-delay-6" style={{ color: pal.muted }}>
            {creditNode}
          </div>
        </div>
      </div>
    </div>
  );
};

interface FreshReferenceThumbnailProps {
  template: TemplateConfig;
  variant: FreshReferenceVariant;
  groomName: string;
  brideName: string;
  coverPhoto?: string;
}

export const FreshReferenceThumbnail: React.FC<FreshReferenceThumbnailProps> = ({
  template,
  variant,
  groomName,
  brideName,
  coverPhoto,
}) => {
  const { theme, typography } = template;
  const displayFont = typography.displayFont;
  const bodyFont = typography.bodyFont;
  const photo = coverPhoto || GENERATED_ASSETS.weddingCoupleHero;

  if (variant === 'batak-ulos-ribbon') {
    return (
      <div
        className="relative w-full h-full flex flex-col items-center justify-center px-5 py-4 overflow-hidden text-center select-none"
        style={{ backgroundColor: '#52080D', color: '#FBF0D9', fontFamily: bodyFont }}
      >
        <SafeImage
          src={GENERATED_ASSETS.refBatakCrimsonBg}
          alt={template.name}
          className="absolute inset-0 w-full h-full object-cover"
        />
        <div
          className="absolute inset-0 pointer-events-none"
          style={{ background: 'radial-gradient(circle, rgba(88,10,16,0.28) 0%, rgba(44,4,8,0.6) 100%)' }}
        />
        <div className="relative z-10 flex flex-col items-center w-full">
          <p className="text-[6.5px] tracking-[0.22em] uppercase text-[#EED08B] mb-1.5">Adat Batak</p>
          <div className="p-1 border border-[#E4BA62]/85 rounded-lg bg-[#3B0609]/80 mb-2">
            <div className="w-20 aspect-[4/5] rounded overflow-hidden">
              <SafeImage src={photo} alt={template.name} className="w-full h-full object-cover object-top" />
            </div>
          </div>
          <div className="w-full py-1 border-y border-[#E4BA62]/75 bg-[#3B0609]/80 mb-2">
            <p className="text-[14px] font-semibold leading-tight whitespace-nowrap" style={{ fontFamily: displayFont }}>
              {groomName} <span className="text-[#E4BA62] italic font-normal">&amp;</span> {brideName}
            </p>
          </div>
          <span
            className="px-3 py-0.5 rounded-full text-[7px] font-semibold uppercase tracking-[0.1em]"
            style={{ backgroundColor: theme.primary, color: '#380408' }}
          >
            Buka Undangan
          </span>
        </div>
      </div>
    );
  }

  if (variant === 'sage-watercolor-deck') {
    return (
      <div
        className="relative w-full h-full flex flex-col items-center justify-center px-3 py-4 overflow-hidden text-center select-none"
        style={{ backgroundColor: '#EDF3ED', color: '#273A2D', fontFamily: bodyFont }}
      >
        <SafeImage
          src={GENERATED_ASSETS.refSageWatercolorBg}
          alt={template.name}
          className="absolute inset-0 w-full h-full object-cover"
        />
        <img
          src={GENERATED_ASSETS.floralOliveBotanicalCorner}
          alt=""
          aria-hidden="true"
          loading="lazy"
          decoding="async"
          className="absolute -top-1 -left-1 w-14 h-auto pointer-events-none"
        />
        <div className="relative z-10 flex flex-col items-center w-full">
          <p className="text-[6.5px] tracking-[0.2em] uppercase text-[#526E59] mb-2">The Wedding Of</p>
          <div className="relative mb-2.5">
            <div className="absolute inset-0 bg-[#DDE8DD] border border-white rounded-t-full rounded-b-lg -rotate-6 scale-[1.03]" />
            <div className="relative w-[84px] aspect-[4/5] rounded-t-full rounded-b-lg overflow-hidden border-[3px] border-white shadow-sm">
              <SafeImage src={photo} alt={template.name} className="w-full h-full object-cover object-top" />
            </div>
          </div>
          <p className="text-[15px] font-semibold leading-tight mb-1.5 whitespace-nowrap" style={{ fontFamily: displayFont }}>
            {groomName} <span className="italic font-normal text-[#5C8066]">&amp;</span> {brideName}
          </p>
          <span
            className="px-3.5 py-0.5 rounded-full text-[7px] font-medium text-white"
            style={{ backgroundColor: theme.primary }}
          >
            Buka Undangan
          </span>
        </div>
      </div>
    );
  }

  if (variant === 'noir-aysha-spotlight') {
    return (
      <div
        className="relative w-full h-full flex flex-col items-center justify-center px-3 py-4 overflow-hidden text-center select-none"
        style={{ backgroundColor: '#0E0E10', color: '#F5EFE3', fontFamily: bodyFont }}
      >
        <SafeImage
          src={GENERATED_ASSETS.refNoirAyshaBg}
          alt={template.name}
          className="absolute inset-0 w-full h-full object-cover"
        />
        <img
          src={GENERATED_ASSETS.refNoirGoldFloralCorner}
          alt=""
          aria-hidden="true"
          loading="lazy"
          decoding="async"
          className="absolute -top-1 -left-1 w-16 h-auto pointer-events-none"
        />
        <img
          src={GENERATED_ASSETS.refNoirGoldFloralCorner}
          alt=""
          aria-hidden="true"
          loading="lazy"
          decoding="async"
          className="absolute -bottom-1 -right-1 w-16 h-auto pointer-events-none scale-x-[-1] scale-y-[-1]"
        />
        <div className="relative z-10 flex flex-col items-center w-full">
          <div className="p-1 rounded-t-full rounded-b border border-[#DFC285]/55 bg-white/[0.04] mb-2">
            <div className="w-[78px] aspect-[3/4] rounded-t-full rounded-b-sm overflow-hidden">
              <SafeImage
                src={photo}
                alt={template.name}
                className="w-full h-full object-cover object-top grayscale-[28%]"
              />
            </div>
          </div>
          <p
            className="text-[14.5px] font-medium leading-tight tracking-wide mb-1.5 whitespace-nowrap"
            style={{ fontFamily: displayFont }}
          >
            {groomName} <span className="text-[#DFC285] italic font-normal">&amp;</span> {brideName}
          </p>
          <span className="px-3 py-0.5 rounded-full text-[6.5px] tracking-[0.16em] uppercase border border-[#DFC285] text-[#DFC285]">
            Buka Undangan
          </span>
        </div>
      </div>
    );
  }

  if (variant === 'ivory-lantern-arch') {
    return (
      <div
        className="relative w-full h-full flex flex-col items-center justify-center px-3 py-5 overflow-hidden text-center select-none"
        style={{ backgroundColor: '#FAF6ED', color: '#3F321E', fontFamily: bodyFont }}
      >
        <SafeImage
          src={GENERATED_ASSETS.refIvoryLanternBg}
          alt={template.name}
          className="absolute inset-0 w-full h-full object-cover"
        />
        <div className="relative z-10 flex flex-col items-center w-full mt-2">
          <p className="text-[6.5px] tracking-[0.2em] uppercase text-[#9A7A3A] mb-1.5">Walimatul Urs</p>
          <div className="p-1 rounded-t-full rounded-b-md border border-[#C9A24A]/70 bg-white/90 shadow-xs mb-2">
            <div className="w-[78px] aspect-[4/5] rounded-t-full rounded-b overflow-hidden border border-[#E5D2A3]">
              <SafeImage src={photo} alt={template.name} className="w-full h-full object-cover object-top" />
            </div>
          </div>
          <p className="text-[14.5px] font-semibold leading-tight mb-1.5 whitespace-nowrap" style={{ fontFamily: displayFont }}>
            {groomName} <span className="italic font-normal text-[#B88D34]">&amp;</span> {brideName}
          </p>
          <span
            className="px-3.5 py-0.5 rounded-full text-[7px] font-medium text-white"
            style={{ backgroundColor: theme.primary }}
          >
            Buka Undangan
          </span>
        </div>
      </div>
    );
  }

  return (
    <div
      className="relative w-full h-full flex flex-col items-center justify-center px-3 py-4 overflow-hidden text-center select-none"
      style={{ backgroundColor: '#FDF0F3', color: '#4B2A34', fontFamily: bodyFont }}
    >
      <SafeImage
        src={GENERATED_ASSETS.refPhinisiBlushBg}
        alt={template.name}
        className="absolute inset-0 w-full h-full object-cover"
      />
      <img
        src={GENERATED_ASSETS.floralBlushPeonyCorner}
        alt=""
        aria-hidden="true"
        loading="lazy"
        decoding="async"
        className="absolute -top-1 -right-1 w-14 h-auto pointer-events-none scale-x-[-1]"
      />
      <div className="relative z-10 flex flex-col items-center w-full">
        <p className="text-[6.5px] tracking-[0.2em] uppercase text-[#A95F73] mb-2">The Wedding Of</p>
        <div className="relative mb-2.5">
          <div className="absolute inset-0 translate-x-1.5 translate-y-1.5 rounded-2xl border border-[#C87E90]/60 bg-[#FBE2E8]/80" />
          <div className="relative w-[82px] aspect-[4/5] rounded-2xl overflow-hidden border-[3px] border-white shadow-xs">
            <SafeImage src={photo} alt={template.name} className="w-full h-full object-cover object-top" />
          </div>
        </div>
        <p className="text-[15px] font-semibold leading-tight mb-1.5 whitespace-nowrap" style={{ fontFamily: displayFont }}>
          {groomName} <span className="italic font-normal text-[#C26F84]">&amp;</span> {brideName}
        </p>
        <span
          className="px-3.5 py-0.5 rounded-full text-[7px] font-medium text-white"
          style={{ backgroundColor: theme.primary }}
        >
          Buka Undangan
        </span>
      </div>
    </div>
  );
};
