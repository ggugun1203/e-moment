import React, { useId } from 'react';
import { ChevronDown, MailOpen } from 'lucide-react';
import { TemplateConfig } from '../../types';
import { GENERATED_ASSETS } from '../../lib/assets';
import {
  MISTY_FRAME_GEOMETRY,
  getMistyVisualPack,
  isMistyBotanicalVariant,
} from '../../lib/mistyThemes';
import {
  BotanicalHeaderCrown,
  CornerOrnament,
  MonogramWreathCrest,
  SafeImage,
} from '../invitation/TemplateOrnaments';

interface TemplateSplashThumbnailProps {
  template: TemplateConfig;
  groomName?: string;
  brideName?: string;
  coverPhoto?: string;
  guestName?: string;
  /** Wrap the live mobile splash screen inside a realistic smartphone mockup bezel */
  showPhoneFrame?: boolean;
  /** Enable subtle live floral sway inside the preview */
  animated?: boolean;
}

/**
 * Renders a crisp miniature mobile Opening Splash screen for each template,
 * optionally framed inside a sleek smartphone mockup bezel.
 */
export const TemplateSplashThumbnail: React.FC<TemplateSplashThumbnailProps> = ({
  template,
  groomName = 'Rizky',
  brideName = 'Sinta',
  coverPhoto = GENERATED_ASSETS.weddingCoupleHero,
  guestName = 'Tamu Undangan',
  showPhoneFrame = true,
  animated = true,
}) => {
  const rawId = useId();
  const clipId = `thumb-ogee-${rawId.replace(/:/g, '')}`;
  const theme = template.theme;
  const displayFont = template.typography.displayFont;
  const bodyFont = template.typography.bodyFont;
  const variant = template.layout.heroVariant;
  const motif = template.decorations.motif;
  const coupleMonogram = `${(groomName || 'R')[0]} & ${(brideName || 'S')[0]}`;
  const isMisty = isMistyBotanicalVariant(variant);
  const mistyPack = getMistyVisualPack(variant);

  const renderSplashScreen = () => {
    if (isMisty) {
      return (
        <div
          className="relative w-full h-full flex flex-col items-center justify-center px-3 py-6 overflow-hidden text-center select-none"
          style={{ backgroundColor: mistyPack.baseBg, color: mistyPack.textColor, fontFamily: bodyFont }}
        >
          <SafeImage
            src={mistyPack.bgImage}
            alt={template.name}
            className="absolute inset-0 w-full h-full object-cover object-center opacity-85"
          />
          <div className="absolute inset-0" style={{ background: mistyPack.splashScrim }} />
          <img
            src={mistyPack.floralSide}
            alt=""
            aria-hidden="true"
            className={`absolute -top-2 -left-4 w-16 h-auto pointer-events-none z-20 ${
              animated ? 'floral-sway-left' : '-scale-x-100'
            }`}
          />
          <img
            src={mistyPack.floralSide}
            alt=""
            aria-hidden="true"
            className={`absolute -top-2 -right-4 w-16 h-auto pointer-events-none z-20 ${
              animated ? 'floral-sway-right' : ''
            }`}
          />
          <img
            src={mistyPack.floralBottom}
            alt=""
            aria-hidden="true"
            className={`absolute -bottom-1.5 inset-x-0 w-full h-auto pointer-events-none z-20 ${
              animated ? 'floral-sway-bottom' : ''
            }`}
          />

          {(() => {
            const frameGeom = MISTY_FRAME_GEOMETRY[mistyPack.frameShape];
            return (
              <div className="relative z-10 w-[86%] aspect-[3/4.2] max-w-[168px]">
                <svg className="absolute w-0 h-0 pointer-events-none" aria-hidden="true">
                  <defs>
                    <clipPath id={clipId} clipPathUnits="objectBoundingBox">
                      <path d={frameGeom.unitPath} />
                    </clipPath>
                  </defs>
                </svg>
                <div
                  className="w-full h-full flex flex-col items-center justify-center px-2.5 py-4 backdrop-blur-[1.5px]"
                  style={{
                    clipPath: `url(#${clipId})`,
                    WebkitClipPath: `url(#${clipId})`,
                    background: mistyPack.medallionGradient,
                  }}
                >
                  <p
                    className="text-[6px] font-semibold tracking-[0.22em] uppercase mb-1"
                    style={{ color: mistyPack.mutedColor }}
                  >
                    The Wedding Of
                  </p>
                  <p
                    className="text-[17px] font-semibold leading-[1.06]"
                    style={{ fontFamily: displayFont, color: mistyPack.textColor }}
                  >
                    {groomName}
                  </p>
                  <span
                    className="text-[10px] italic"
                    style={{ fontFamily: displayFont, color: mistyPack.mutedColor }}
                  >
                    &amp;
                  </span>
                  <p
                    className="text-[17px] font-semibold leading-[1.06]"
                    style={{ fontFamily: displayFont, color: mistyPack.textColor }}
                  >
                    {brideName}
                  </p>
                  <p
                    className="text-[6px] tracking-[0.14em] mt-1.5"
                    style={{ color: mistyPack.kickerColor }}
                  >
                    Our Wedding Day
                  </p>
                  <div
                    className="flex flex-col items-center -space-y-1.5 my-1 opacity-80"
                    style={{ color: mistyPack.mutedColor }}
                  >
                    <ChevronDown className="w-2.5 h-2.5" />
                    <ChevronDown className="w-2.5 h-2.5" />
                  </div>
                  <span
                    className="mt-0.5 px-2.5 py-0.5 rounded-full text-[6.5px] font-medium text-white shadow-sm"
                    style={{ backgroundColor: theme.primary }}
                  >
                    Buka Undangan
                  </span>
                </div>
                <svg
                  viewBox="0 0 100 100"
                  preserveAspectRatio="none"
                  className="absolute inset-0 w-full h-full pointer-events-none z-20"
                  aria-hidden="true"
                >
                  <path
                    d={frameGeom.svgPath}
                    fill="none"
                    stroke={mistyPack.medallionStroke}
                    strokeWidth="1.05"
                    strokeDasharray={frameGeom.dashedOuter ? '2.2 1.8' : undefined}
                    vectorEffect="non-scaling-stroke"
                  />
                  <g
                    transform={`translate(50 50) scale(${frameGeom.innerScaleX} ${frameGeom.innerScaleY}) translate(-50 -50)`}
                  >
                    <path
                      d={frameGeom.svgPath}
                      fill="none"
                      stroke={mistyPack.medallionStroke}
                      strokeOpacity="0.68"
                      strokeWidth="0.7"
                      vectorEffect="non-scaling-stroke"
                    />
                  </g>
                  {frameGeom.accentStyle === 'sakura-apex' && (
                    <>
                      <path d="M50 4.2 L52.4 7 L50 9.8 L47.6 7 Z" fill={mistyPack.medallionStroke} />
                      <path d="M50 90.2 L52.4 93 L50 95.8 L47.6 93 Z" fill={mistyPack.medallionStroke} />
                    </>
                  )}
                  {frameGeom.accentStyle === 'azure-diamonds' && (
                    <>
                      <path d="M13 10.5 L15.5 13 L13 15.5 L10.5 13 Z" fill={mistyPack.medallionStroke} />
                      <path d="M87 10.5 L89.5 13 L87 15.5 L84.5 13 Z" fill={mistyPack.medallionStroke} />
                      <path d="M13 84.5 L15.5 87 L13 89.5 L10.5 87 Z" fill={mistyPack.medallionStroke} />
                      <path d="M87 84.5 L89.5 87 L87 89.5 L84.5 87 Z" fill={mistyPack.medallionStroke} />
                    </>
                  )}
                  {frameGeom.accentStyle === 'lavender-beads' && (
                    <>
                      <circle cx="50" cy="6.2" r="1.4" fill={mistyPack.medallionStroke} />
                      <circle cx="50" cy="93.8" r="1.4" fill={mistyPack.medallionStroke} />
                    </>
                  )}
                </svg>
              </div>
            );
          })()}
        </div>
      );
    }

    if (variant === 'sand-botanical') {
      return (
        <div
          className="relative w-full h-full flex flex-col items-center justify-center px-3 py-6 overflow-hidden text-center select-none"
          style={{ backgroundColor: theme.background, color: theme.text, fontFamily: bodyFont }}
        >
          <img
            src={GENERATED_ASSETS.watercolorCornerRose}
            alt=""
            aria-hidden="true"
            className="absolute -top-1 -right-2 w-20 h-auto pointer-events-none"
          />
          <div className="relative z-10 flex flex-col items-center w-full">
            <div className="mb-2 leading-[1.06]">
              <p className="text-[18px] font-medium" style={{ fontFamily: displayFont }}>
                {groomName} <span className="italic font-normal">&amp;</span>
              </p>
              <p className="text-[18px] font-medium" style={{ fontFamily: displayFont }}>
                {brideName}
              </p>
            </div>
            <div className="w-[62%] max-w-[110px] aspect-[4/5] rounded-xl overflow-hidden shadow-[0_8px_18px_rgba(62,48,34,0.14)] mb-2">
              <SafeImage
                src={coverPhoto}
                alt={template.name}
                className="w-full h-full object-cover object-top"
              />
            </div>
            <p className="text-[6.5px] tracking-[0.16em] mb-1.5" style={{ color: theme.mutedText }}>
              Our Wedding Day
            </p>
            <span
              className="px-3 py-0.5 rounded-full text-[6.5px] font-medium border"
              style={{ borderColor: theme.border, backgroundColor: '#FFFFFF', color: theme.text }}
            >
              Buka Undangan
            </span>
          </div>
        </div>
      );
    }

    const isArch =
      variant === 'framed-arch' || variant === 'islamic-mihrab' || variant === 'botanical-split';
    const isEditorial = variant === 'editorial-magazine' || variant === 'minimal-monogram';
    const isPostcard = variant === 'rustic-postcard';
    const heroBg = template.background.imageUrl;

    return (
      <div
        className="relative w-full h-full flex flex-col items-center justify-center px-3 py-6 overflow-hidden text-center select-none"
        style={{ backgroundColor: theme.background, color: theme.text, fontFamily: bodyFont }}
      >
        {heroBg && (
          <div className="absolute inset-0 pointer-events-none">
            <SafeImage src={heroBg} alt={template.name} className="w-full h-full object-cover" />
            <div
              className="absolute inset-0"
              style={{
                backgroundColor: theme.background,
                opacity: theme.isDark ? 0.64 : 0.68,
              }}
            />
          </div>
        )}

        <div className="scale-[0.42] origin-top-left absolute top-0 left-0 pointer-events-none">
          <CornerOrnament motif={motif} color={theme.primary} position="top-left" />
        </div>
        <div className="scale-[0.42] origin-top-right absolute top-0 right-0 pointer-events-none">
          <CornerOrnament motif={motif} color={theme.primary} position="top-right" />
        </div>
        <div className="scale-[0.42] origin-bottom-left absolute bottom-0 left-0 pointer-events-none">
          <CornerOrnament motif={motif} color={theme.primary} position="bottom-left" />
        </div>
        <div className="scale-[0.42] origin-bottom-right absolute bottom-0 right-0 pointer-events-none">
          <CornerOrnament motif={motif} color={theme.primary} position="bottom-right" />
        </div>

        <div
          className={`relative z-10 w-[88%] px-2.5 py-3.5 border backdrop-blur-[2px] flex flex-col items-center ${
            isPostcard ? 'border-dashed' : ''
          }`}
          style={{
            borderColor: theme.border,
            backgroundColor: theme.isDark ? 'rgba(18,15,12,0.6)' : 'rgba(255,253,249,0.74)',
            borderRadius: isArch
              ? '999px 999px 12px 12px'
              : isEditorial
                ? '4px'
                : template.layout.cardRadius,
          }}
        >
          <div className="scale-[0.5] -my-2">
            <BotanicalHeaderCrown motif={motif} color={theme.primary} />
          </div>
          <p className="text-[6px] tracking-[0.2em] uppercase mt-1 mb-0.5" style={{ color: theme.mutedText }}>
            Undangan Pernikahan
          </p>

          {isEditorial ? (
            <p
              className="text-[16px] font-semibold leading-tight my-1"
              style={{ fontFamily: displayFont, color: theme.primary }}
            >
              {groomName} &amp; {brideName}
            </p>
          ) : (
            <>
              <div className="scale-[0.38] -my-7">
                <MonogramWreathCrest
                  initials={coupleMonogram}
                  color={theme.primary}
                  displayFont={displayFont}
                  compact
                />
              </div>
              <p
                className="text-[15px] font-semibold leading-tight mt-0.5"
                style={{ fontFamily: displayFont, color: theme.primary }}
              >
                {groomName} &amp; {brideName}
              </p>
            </>
          )}

          <div
            className="w-[46px] h-[58px] overflow-hidden border my-1.5 shadow-xs"
            style={{
              borderColor: theme.primary,
              borderRadius: isArch
                ? '999px 999px 6px 6px'
                : variant === 'floral-wreath'
                  ? '999px'
                  : '7px',
            }}
          >
            <SafeImage
              src={coverPhoto}
              alt={`${groomName} & ${brideName}`}
              className="w-full h-full object-cover object-top"
            />
          </div>

          <p className="text-[5.5px] leading-tight mb-1.5" style={{ color: theme.mutedText }}>
            Kepada Yth. <strong style={{ color: theme.text }}>{guestName}</strong>
          </p>

          <span
            className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[6px] font-semibold shadow-xs"
            style={{
              backgroundColor: theme.primary,
              color: theme.isDark ? '#141210' : '#FFFFFF',
            }}
          >
            <MailOpen className="w-2 h-2" />
            Buka Undangan
          </span>
        </div>
      </div>
    );
  };

  if (!showPhoneFrame) {
    return renderSplashScreen();
  }

  // Ambient studio stage tinted subtly from the template's palette
  const stageBg = isMisty
    ? `radial-gradient(circle at 50% 25%, ${mistyPack.baseBg} 0%, ${mistyPack.bandBg}44 100%)`
    : theme.isDark
      ? `radial-gradient(circle at 50% 25%, #2B2622 0%, #171412 100%)`
      : `radial-gradient(circle at 50% 22%, #FFFFFF 0%, ${theme.background} 65%, ${theme.border}88 100%)`;

  return (
    <div
      className="relative w-full h-full flex items-center justify-center px-5 py-4 overflow-hidden select-none"
      style={{ background: stageBg }}
    >
      {/* Realistic Slim Smartphone Mockup Bezel */}
      <div className="relative h-full max-h-full aspect-[9/18.2] rounded-[26px] bg-[#181615] p-[5px] shadow-[0_18px_36px_rgba(20,16,12,0.28)] ring-1 ring-white/25 flex flex-col">
        {/* Subtle side hardware accents */}
        <span
          aria-hidden="true"
          className="absolute -left-[2.5px] top-12 w-[2px] h-5 rounded-l bg-[#2F2B28]"
        />
        <span
          aria-hidden="true"
          className="absolute -left-[2.5px] top-20 w-[2px] h-7 rounded-l bg-[#2F2B28]"
        />
        <span
          aria-hidden="true"
          className="absolute -right-[2.5px] top-16 w-[2px] h-9 rounded-r bg-[#2F2B28]"
        />

        {/* Inner Mobile Screen Viewport */}
        <div className="relative w-full h-full rounded-[21px] overflow-hidden bg-black">
          {/* Dynamic Island / Speaker Pill */}
          <div
            aria-hidden="true"
            className="absolute top-1.5 left-1/2 -translate-x-1/2 z-30 w-12 h-2.5 rounded-full bg-[#121110]/90 flex items-center justify-end pr-1.5"
          >
            <span className="w-1 h-1 rounded-full bg-[#2E3845]" />
          </div>

          {/* Authentic Mobile Splash Screen */}
          {renderSplashScreen()}

          {/* Bottom Home Gesture Bar */}
          <div
            aria-hidden="true"
            className="absolute bottom-1 left-1/2 -translate-x-1/2 z-30 w-14 h-[3px] rounded-full bg-black/25 backdrop-blur-xs"
          />
        </div>
      </div>
    </div>
  );
};
