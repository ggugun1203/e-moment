import React, { useId, useLayoutEffect, useRef, useState } from 'react';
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
  ButterflyGardenOverlay,
  CornerOrnament,
  FallingPetalsThumbOverlay,
  isFloralPngMotif,
  MonogramWreathCrest,
  SafeImage,
} from '../invitation/TemplateOrnaments';
import { FreshReferenceThumbnail, isFreshReferenceVariant } from '../invitation/FreshReferenceLayouts';
import { CarouselPhotoThumbnail, isCarouselPhotoVariant } from '../invitation/CarouselPhotoTemplates';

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
const VIRTUAL_SCREEN_W = 208;
const VIRTUAL_SCREEN_H = 382;
const BEZEL_PAD = 6;
const PHONE_OUTER_W = VIRTUAL_SCREEN_W + BEZEL_PAD * 2;
const PHONE_OUTER_H = VIRTUAL_SCREEN_H + BEZEL_PAD * 2;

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
  const stageRef = useRef<HTMLDivElement | null>(null);
  const [phoneScale, setPhoneScale] = useState(0.62);

  useLayoutEffect(() => {
    if (!showPhoneFrame) return;
    const el = stageRef.current;
    if (!el) return;

    const updateScale = () => {
      const rect = el.getBoundingClientRect();
      if (rect.width <= 0 || rect.height <= 0) return;
      const padX = Math.max(12, Math.min(24, rect.width * 0.08));
      const padY = Math.max(10, Math.min(20, rect.height * 0.06));
      const next = Math.min(
        (rect.width - padX * 2) / PHONE_OUTER_W,
        (rect.height - padY * 2) / PHONE_OUTER_H
      );
      setPhoneScale(Math.max(0.32, Math.min(1.35, next)));
    };

    updateScale();
    const ro = new ResizeObserver(updateScale);
    ro.observe(el);
    return () => ro.disconnect();
  }, [showPhoneFrame]);

  const theme = template.theme;
  const displayFont = template.typography.displayFont;
  const bodyFont = template.typography.bodyFont;
  const variant = template.layout.heroVariant;
  const motif = template.decorations.motif;
  const coupleMonogram = `${(groomName || 'R')[0]} & ${(brideName || 'S')[0]}`;
  const isMisty = isMistyBotanicalVariant(variant);
  const mistyPack = getMistyVisualPack(variant);

  const renderSplashScreen = () => {
    if (isCarouselPhotoVariant(variant)) {
      return (
        <CarouselPhotoThumbnail
          variant={variant}
          groomName={groomName}
          brideName={brideName}
          coverPhoto={coverPhoto}
        />
      );
    }

    if (isFreshReferenceVariant(variant)) {
      return (
        <FreshReferenceThumbnail
          template={template}
          variant={variant}
          groomName={groomName}
          brideName={brideName}
          coverPhoto={coverPhoto}
        />
      );
    }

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
              <div className="relative z-10 w-[86%] aspect-[3/4.05] max-w-[172px] -mt-3">
                <svg className="absolute w-0 h-0 pointer-events-none" aria-hidden="true">
                  <defs>
                    <clipPath id={clipId} clipPathUnits="objectBoundingBox">
                      <path d={frameGeom.unitPath} />
                    </clipPath>
                  </defs>
                </svg>
                <div
                  className="w-full h-full flex flex-col items-center justify-center px-3 py-4 backdrop-blur-[1.5px]"
                  style={{
                    clipPath: `url(#${clipId})`,
                    WebkitClipPath: `url(#${clipId})`,
                    background: mistyPack.medallionGradient,
                  }}
                >
                  <p
                    className="text-[7px] font-semibold tracking-[0.2em] uppercase mb-1 whitespace-nowrap"
                    style={{ color: mistyPack.mutedColor }}
                  >
                    The Wedding Of
                  </p>
                  <p
                    className="text-[20px] font-semibold leading-[1.06] whitespace-nowrap"
                    style={{ fontFamily: displayFont, color: mistyPack.textColor }}
                  >
                    {groomName}
                  </p>
                  <span
                    className="text-[12px] italic leading-none my-0.5"
                    style={{ fontFamily: displayFont, color: mistyPack.mutedColor }}
                  >
                    &amp;
                  </span>
                  <p
                    className="text-[20px] font-semibold leading-[1.06] whitespace-nowrap"
                    style={{ fontFamily: displayFont, color: mistyPack.textColor }}
                  >
                    {brideName}
                  </p>
                  <p
                    className="text-[7px] tracking-[0.14em] mt-2 whitespace-nowrap"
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
                    className="mt-0.5 px-3 py-1 rounded-full text-[7.5px] font-medium text-white shadow-sm whitespace-nowrap"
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
            <div className="mb-2.5 leading-[1.08]">
              <p className="text-[20px] font-medium whitespace-nowrap" style={{ fontFamily: displayFont }}>
                {groomName} <span className="italic font-normal">&amp;</span>
              </p>
              <p className="text-[20px] font-medium whitespace-nowrap" style={{ fontFamily: displayFont }}>
                {brideName}
              </p>
            </div>
            <div className="w-[62%] max-w-[122px] aspect-[4/5] rounded-xl overflow-hidden shadow-[0_8px_18px_rgba(62,48,34,0.14)] mb-2.5">
              <SafeImage
                src={coverPhoto}
                alt={template.name}
                className="w-full h-full object-cover object-top"
              />
            </div>
            <p className="text-[7.5px] tracking-[0.16em] mb-2 whitespace-nowrap" style={{ color: theme.mutedText }}>
              Our Wedding Day
            </p>
            <span
              className="px-3.5 py-1 rounded-full text-[7.5px] font-medium border whitespace-nowrap"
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
                opacity:
                  motif === 'garden-butterfly' || motif === 'botanical-petals'
                    ? theme.isDark
                      ? 0.34
                      : 0.36
                    : theme.isDark
                      ? 0.64
                      : 0.68,
              }}
            />
          </div>
        )}

        {motif === 'garden-butterfly' && (
          <ButterflyGardenOverlay color={theme.primary} secondaryColor={theme.accent} compact />
        )}
        {motif === 'botanical-petals' && (
          <FallingPetalsThumbOverlay color={theme.primary} secondaryColor={theme.accent} />
        )}

        {isFloralPngMotif(motif) ? (
          <>
            <CornerOrnament motif={motif} color={theme.primary} position="top-left" compact />
            <CornerOrnament motif={motif} color={theme.primary} position="top-right" compact />
            <CornerOrnament motif={motif} color={theme.primary} position="bottom-left" compact />
            <CornerOrnament motif={motif} color={theme.primary} position="bottom-right" compact />
          </>
        ) : (
          <>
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
          </>
        )}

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
          <p className="text-[7px] tracking-[0.18em] uppercase mt-1 mb-0.5 whitespace-nowrap" style={{ color: theme.mutedText }}>
            Undangan Pernikahan
          </p>

          {isEditorial ? (
            <p
              className="text-[17px] font-semibold leading-tight my-1 whitespace-nowrap"
              style={{ fontFamily: displayFont, color: theme.primary }}
            >
              {groomName} &amp; {brideName}
            </p>
          ) : (
            <>
              <div className="scale-[0.42] -my-6">
                <MonogramWreathCrest
                  initials={coupleMonogram}
                  color={theme.primary}
                  displayFont={displayFont}
                  compact
                />
              </div>
              <p
                className="text-[16px] font-semibold leading-tight mt-0.5 whitespace-nowrap"
                style={{ fontFamily: displayFont, color: theme.primary }}
              >
                {groomName} &amp; {brideName}
              </p>
            </>
          )}

          <div
            className="w-[64px] h-[80px] overflow-hidden border my-2 shadow-xs"
            style={{
              borderColor: theme.primary,
              borderRadius: isArch
                ? '999px 999px 8px 8px'
                : variant === 'floral-wreath'
                  ? '999px'
                  : '8px',
            }}
          >
            <SafeImage
              src={coverPhoto}
              alt={`${groomName} & ${brideName}`}
              className="w-full h-full object-cover object-top"
            />
          </div>

          <p className="text-[7px] leading-tight mb-2 whitespace-nowrap truncate max-w-full" style={{ color: theme.mutedText }}>
            Kepada Yth. <strong style={{ color: theme.text }}>{guestName}</strong>
          </p>

          <span
            className="inline-flex items-center gap-1 px-3 py-1 rounded-full text-[7.5px] font-semibold shadow-xs whitespace-nowrap"
            style={{
              backgroundColor: theme.primary,
              color: theme.isDark ? '#141210' : '#FFFFFF',
            }}
          >
            <MailOpen className="w-2.5 h-2.5" />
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
      ref={stageRef}
      className="relative w-full h-full flex items-center justify-center overflow-hidden select-none"
      style={{ background: stageBg }}
    >
      {/* Fixed-ratio scaled container keeps bezel + screen typography identical across every viewport */}
      <div
        className="relative shrink-0"
        style={{
          width: `${PHONE_OUTER_W * phoneScale}px`,
          height: `${PHONE_OUTER_H * phoneScale}px`,
        }}
      >
        <div
          className="absolute top-0 left-0 origin-top-left rounded-[30px] bg-[#181615] p-[6px] shadow-[0_20px_40px_rgba(20,16,12,0.28)] ring-1 ring-white/25"
          style={{
            width: `${PHONE_OUTER_W}px`,
            height: `${PHONE_OUTER_H}px`,
            transform: `scale(${phoneScale})`,
          }}
        >
          {/* Subtle side hardware accents */}
          <span
            aria-hidden="true"
            className="absolute -left-[2.5px] top-14 w-[2.5px] h-6 rounded-l bg-[#2F2B28]"
          />
          <span
            aria-hidden="true"
            className="absolute -left-[2.5px] top-24 w-[2.5px] h-8 rounded-l bg-[#2F2B28]"
          />
          <span
            aria-hidden="true"
            className="absolute -right-[2.5px] top-20 w-[2.5px] h-10 rounded-r bg-[#2F2B28]"
          />

          {/* Inner Mobile Screen Viewport */}
          <div
            className="relative rounded-[24px] overflow-hidden bg-black"
            style={{ width: `${VIRTUAL_SCREEN_W}px`, height: `${VIRTUAL_SCREEN_H}px` }}
          >
            {/* Dynamic Island / Speaker Pill */}
            <div
              aria-hidden="true"
              className="absolute top-2 left-1/2 -translate-x-1/2 z-30 w-14 h-3 rounded-full bg-[#121110]/90 flex items-center justify-end pr-1.5"
            >
              <span className="w-1.5 h-1.5 rounded-full bg-[#2E3845]" />
            </div>

            {/* Authentic Mobile Splash Screen */}
            {renderSplashScreen()}

            {/* Bottom Home Gesture Bar */}
            <div
              aria-hidden="true"
              className="absolute bottom-1.5 left-1/2 -translate-x-1/2 z-30 w-16 h-[3.5px] rounded-full bg-black/25 backdrop-blur-xs"
            />
          </div>
        </div>
      </div>
    </div>
  );
};
