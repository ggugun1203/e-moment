import React, { useEffect, useState } from 'react';
import { AnimationPreset, OrnamentMotif } from '../../types';

export function isSafeMediaUrl(url?: string): boolean {
  if (!url) return false;
  const trimmed = url.trim();
  if (trimmed.startsWith('/')) return !trimmed.startsWith('//');
  if (/^data:image\/(jpeg|jpg|png|webp|gif|avif);base64,/i.test(trimmed)) return true;
  try {
    const parsed = new URL(trimmed);
    return parsed.protocol === 'https:' || parsed.protocol === 'http:';
  } catch {
    return false;
  }
}

export const SafeImage: React.FC<{
  src?: string;
  alt: string;
  className?: string;
  style?: React.CSSProperties;
  fallbackLabel?: string;
  eager?: boolean;
}> = ({ src, alt, className = '', style, fallbackLabel, eager = false }) => {
  const [failed, setFailed] = useState(false);
  const safeSrc = isSafeMediaUrl(src) ? src!.trim() : '';

  useEffect(() => {
    setFailed(false);
  }, [safeSrc]);

  if (!safeSrc || failed) {
    return (
      <div
        className={`flex flex-col items-center justify-center bg-gradient-to-br from-[#F3ECE1] via-[#FAF7F2] to-[#E9DFC9] text-[#7A6B58] p-4 text-center ${className}`}
        style={style}
        role="img"
        aria-label={alt}
      >
        <svg className="w-8 h-8 mb-2 opacity-60" viewBox="0 0 32 32" fill="none">
          <path
            d="M16 4C12 10 8 13 8 18C8 22.4 11.6 26 16 26C20.4 26 24 22.4 24 18C24 13 20 10 16 4Z"
            stroke="currentColor"
            strokeWidth="1.5"
          />
          <path d="M16 11V25" stroke="currentColor" strokeWidth="1.3" />
        </svg>
        <span className="text-xs font-medium">{fallbackLabel || alt}</span>
      </div>
    );
  }

  return (
    <img
      src={safeSrc}
      alt={alt}
      style={style}
      referrerPolicy="no-referrer"
      loading={eager ? 'eager' : 'lazy'}
      decoding="async"
      onError={() => setFailed(true)}
      className={className}
    />
  );
};

export const SectionDivider: React.FC<{
  style: 'flourish' | 'diamond' | 'botanical' | 'hairline';
  color: string;
}> = ({ style, color }) => {
  if (style === 'hairline') {
    return (
      <div className="flex items-center justify-center gap-2 my-4" style={{ color }}>
        <span className="w-12 h-px opacity-40" style={{ backgroundColor: color }} />
        <span className="w-1 h-1 rotate-45 opacity-70" style={{ backgroundColor: color }} />
        <span className="w-12 h-px opacity-40" style={{ backgroundColor: color }} />
      </div>
    );
  }

  if (style === 'diamond') {
    return (
      <div className="flex items-center justify-center gap-3 my-4" style={{ color }}>
        <span className="h-px w-14 opacity-40" style={{ backgroundColor: color }} />
        <svg className="animate-gold-shimmer" width="24" height="16" viewBox="0 0 24 16" fill="none">
          <path d="M12 1L18 8L12 15L6 8L12 1Z" stroke="currentColor" strokeWidth="1.15" />
          <path d="M2 8L5 5.5L8 8L5 10.5L2 8Z" fill="currentColor" fillOpacity="0.35" />
          <path d="M16 8L19 5.5L22 8L19 10.5L16 8Z" fill="currentColor" fillOpacity="0.35" />
          <circle cx="12" cy="8" r="2" fill="currentColor" />
        </svg>
        <span className="h-px w-14 opacity-40" style={{ backgroundColor: color }} />
      </div>
    );
  }

  if (style === 'botanical') {
    return (
      <div className="flex items-center justify-center gap-2.5 my-4" style={{ color }}>
        <span className="h-px w-11 opacity-35" style={{ backgroundColor: color }} />
        <svg width="46" height="18" viewBox="0 0 46 18" fill="none">
          <path
            d="M3 9C10 9 14 4 23 9C32 14 36 9 43 9"
            stroke="currentColor"
            strokeWidth="1.15"
            strokeLinecap="round"
          />
          <path
            d="M15 8C13 4 16 2 20 5C19 7.5 17 8.5 15 8Z"
            fill="currentColor"
            fillOpacity="0.22"
            stroke="currentColor"
            strokeWidth="0.9"
          />
          <path
            d="M31 10C33 14 30 16 26 13C27 10.5 29 9.5 31 10Z"
            fill="currentColor"
            fillOpacity="0.22"
            stroke="currentColor"
            strokeWidth="0.9"
          />
          <circle cx="23" cy="9" r="2.1" fill="currentColor" />
        </svg>
        <span className="h-px w-11 opacity-35" style={{ backgroundColor: color }} />
      </div>
    );
  }

  return (
    <div className="flex items-center justify-center gap-2.5 my-4" style={{ color }}>
      <span className="h-px w-12 opacity-35" style={{ backgroundColor: color }} />
      <svg width="36" height="16" viewBox="0 0 36 16" fill="none">
        <path
          d="M2 8C7 2 12 2 18 8C24 14 29 14 34 8"
          stroke="currentColor"
          strokeWidth="1.2"
          strokeLinecap="round"
        />
        <path
          d="M18 3L20.5 8L18 13L15.5 8L18 3Z"
          fill="currentColor"
          fillOpacity="0.25"
          stroke="currentColor"
          strokeWidth="0.95"
        />
      </svg>
      <span className="h-px w-12 opacity-35" style={{ backgroundColor: color }} />
    </div>
  );
};

/** Delicate animated botanical / filigree crown ornament placed above hero or section titles */
export const BotanicalHeaderCrown: React.FC<{
  motif: OrnamentMotif;
  color: string;
}> = ({ motif, color }) => {
  if (motif === 'minimal-line' || motif === 'editorial-rule') {
    return (
      <div className="flex items-center justify-center gap-2 mb-3 opacity-70" style={{ color }}>
        <span className="w-8 h-px" style={{ backgroundColor: color }} />
        <span className="w-1.5 h-1.5 rotate-45 border" style={{ borderColor: color }} />
        <span className="w-8 h-px" style={{ backgroundColor: color }} />
      </div>
    );
  }

  if (motif === 'islamic-arch' || motif === 'batik-corner' || motif === 'songket-crest') {
    return (
      <div className="flex justify-center mb-3" style={{ color }}>
        <svg
          className="animate-gold-shimmer w-24 h-8"
          viewBox="0 0 120 40"
          fill="none"
          aria-hidden="true"
        >
          <path
            d="M12 30C28 30 42 18 60 6C78 18 92 30 108 30"
            stroke="currentColor"
            strokeWidth="1.2"
            strokeLinecap="round"
          />
          <path
            d="M28 30C42 26 50 18 60 12C70 18 78 26 92 30"
            stroke="currentColor"
            strokeWidth="0.9"
            strokeDasharray="2 3"
          />
          <path
            d="M60 15L66 22L60 29L54 22L60 15Z"
            fill="currentColor"
            fillOpacity="0.24"
            stroke="currentColor"
            strokeWidth="1.1"
          />
          <circle cx="60" cy="22" r="2" fill="currentColor" />
          <circle cx="38" cy="27" r="1.5" fill="currentColor" fillOpacity="0.65" />
          <circle cx="82" cy="27" r="1.5" fill="currentColor" fillOpacity="0.65" />
        </svg>
      </div>
    );
  }

  return (
    <div className="flex justify-center mb-3" style={{ color }}>
      <svg
        className="animate-soft-float w-28 h-9"
        viewBox="0 0 140 42"
        fill="none"
        aria-hidden="true"
      >
        <path
          d="M14 28C32 24 48 16 70 16C92 16 108 24 126 28"
          stroke="currentColor"
          strokeWidth="1.1"
          strokeLinecap="round"
        />
        <path
          d="M44 19C41 11 49 7 56 14C52 18 48 20 44 19Z"
          fill="currentColor"
          fillOpacity="0.18"
          stroke="currentColor"
          strokeWidth="1"
        />
        <path
          d="M96 19C99 11 91 7 84 14C88 18 92 20 96 19Z"
          fill="currentColor"
          fillOpacity="0.18"
          stroke="currentColor"
          strokeWidth="1"
        />
        <path
          d="M70 6C74 11 74 17 70 21C66 17 66 11 70 6Z"
          fill="currentColor"
          fillOpacity="0.28"
          stroke="currentColor"
          strokeWidth="1.05"
        />
        <circle cx="70" cy="25" r="2" fill="currentColor" />
        <circle cx="28" cy="25" r="1.4" fill="currentColor" fillOpacity="0.55" />
        <circle cx="112" cy="25" r="1.4" fill="currentColor" fillOpacity="0.55" />
      </svg>
    </div>
  );
};

/** Ornate animated couple monogram crest with slow rotating filigree halo */
export const MonogramWreathCrest: React.FC<{
  initials: string;
  color: string;
  displayFont: string;
  compact?: boolean;
}> = ({ initials, color, displayFont, compact = false }) => {
  const size = compact ? 'w-16 h-16' : 'w-20 h-20';
  return (
    <div className={`relative ${size} mx-auto flex items-center justify-center`} style={{ color }}>
      <svg
        className="absolute inset-0 w-full h-full animate-slow-orbit opacity-70"
        viewBox="0 0 88 88"
        fill="none"
        aria-hidden="true"
      >
        <circle
          cx="44"
          cy="44"
          r="39"
          stroke="currentColor"
          strokeWidth="0.9"
          strokeDasharray="3 5"
        />
        <circle cx="44" cy="5" r="2.1" fill="currentColor" />
        <circle cx="44" cy="83" r="2.1" fill="currentColor" />
        <circle cx="5" cy="44" r="1.6" fill="currentColor" fillOpacity="0.6" />
        <circle cx="83" cy="44" r="1.6" fill="currentColor" fillOpacity="0.6" />
      </svg>
      <svg
        className="absolute inset-1 w-[calc(100%-8px)] h-[calc(100%-8px)] opacity-80"
        viewBox="0 0 80 80"
        fill="none"
        aria-hidden="true"
      >
        <circle cx="40" cy="40" r="35" stroke="currentColor" strokeWidth="1.1" />
        <circle cx="40" cy="40" r="31" stroke="currentColor" strokeWidth="0.6" strokeOpacity="0.55" />
      </svg>
      <span
        className={`relative z-10 font-semibold tracking-wider ${compact ? 'text-base' : 'text-lg'}`}
        style={{ fontFamily: displayFont }}
      >
        {initials}
      </span>
    </div>
  );
};

/** Subtle animated floating botanical petals or champagne sparkles overlay */
export const FloatingAmbientParticles: React.FC<{
  color: string;
  preset: AnimationPreset;
  motif: OrnamentMotif;
}> = ({ color, preset, motif }) => {
  if (preset === 'minimal-clean' || motif === 'minimal-line') {
    return null;
  }

  const isSparkle =
    preset === 'royal-reveal' ||
    motif === 'gold-filigree' ||
    motif === 'islamic-arch' ||
    motif === 'batik-corner' ||
    motif === 'songket-crest';

  const items = [
    { left: '10%', top: '8%', delay: '0s', duration: '9.5s', size: 12 },
    { left: '26%', top: '16%', delay: '2.1s', duration: '11s', size: 10 },
    { left: '72%', top: '10%', delay: '1.2s', duration: '10s', size: 13 },
    { left: '86%', top: '22%', delay: '3.4s', duration: '12s', size: 10 },
    { left: '48%', top: '6%', delay: '4.2s', duration: '10.5s', size: 11 },
    { left: '18%', top: '42%', delay: '2.8s', duration: '8.8s', size: 9 },
    { left: '80%', top: '48%', delay: '0.8s', duration: '9.2s', size: 9 },
  ];

  return (
    <div className="pointer-events-none absolute inset-0 overflow-hidden z-[1]" aria-hidden="true">
      {items.map((item, idx) =>
        isSparkle ? (
          <svg
            key={idx}
            className="absolute animate-sparkle-float"
            style={{
              left: item.left,
              top: item.top,
              width: item.size,
              height: item.size,
              color,
              animationDelay: item.delay,
              animationDuration: `${4 + (idx % 3)}s`,
            }}
            viewBox="0 0 16 16"
            fill="none"
          >
            <path
              d="M8 1L9.6 6.4L15 8L9.6 9.6L8 15L6.4 9.6L1 8L6.4 6.4L8 1Z"
              fill="currentColor"
              fillOpacity="0.6"
            />
          </svg>
        ) : (
          <svg
            key={idx}
            className="absolute animate-petal-fall"
            style={{
              left: item.left,
              top: item.top,
              width: item.size + 2,
              height: item.size + 2,
              color,
              animationDelay: item.delay,
              animationDuration: item.duration,
            }}
            viewBox="0 0 20 20"
            fill="none"
          >
            <path
              d="M10 2C14.5 5 16 11 10 18C4 11 5.5 5 10 2Z"
              fill="currentColor"
              fillOpacity="0.28"
              stroke="currentColor"
              strokeOpacity="0.45"
              strokeWidth="0.9"
            />
          </svg>
        )
      )}
    </div>
  );
};

export const CornerOrnament: React.FC<{
  motif: OrnamentMotif;
  color: string;
  position: 'top-left' | 'top-right' | 'bottom-left' | 'bottom-right';
}> = ({ motif, color, position }) => {
  const rotationClass =
    position === 'top-left'
      ? ''
      : position === 'top-right'
        ? 'scale-x-[-1]'
        : position === 'bottom-left'
          ? 'scale-y-[-1]'
          : 'scale-x-[-1] scale-y-[-1]';

  const posClass =
    position === 'top-left'
      ? 'top-2 left-2'
      : position === 'top-right'
        ? 'top-2 right-2'
        : position === 'bottom-left'
          ? 'bottom-2 left-2'
          : 'bottom-2 right-2';

  const swayClass =
    position === 'top-left' || position === 'bottom-right'
      ? 'animate-botanical-sway'
      : 'animate-botanical-sway-rev';

  const originStyle: React.CSSProperties = {
    transformOrigin: '10% 10%',
  };

  if (motif === 'minimal-line' || motif === 'editorial-rule') {
    return (
      <div className={`pointer-events-none absolute ${posClass} ${rotationClass} z-[2]`}>
        <svg className="w-10 h-10 opacity-50" viewBox="0 0 40 40" fill="none" style={{ color }}>
          <path d="M2 30V2H30" stroke="currentColor" strokeWidth="1" />
          <path d="M7 22V7H22" stroke="currentColor" strokeWidth="0.7" strokeOpacity="0.5" />
          <rect x="4.5" y="4.5" width="3" height="3" transform="rotate(45 6 6)" fill="currentColor" />
        </svg>
      </div>
    );
  }

  if (motif === 'gold-filigree') {
    return (
      <div className={`pointer-events-none absolute ${posClass} ${rotationClass} z-[2]`}>
        <svg
          className="w-16 h-16 animate-gold-shimmer"
          viewBox="0 0 72 72"
          fill="none"
          style={{ color }}
        >
          <path d="M4 60V12C4 7.6 7.6 4 12 4H60" stroke="currentColor" strokeWidth="1.4" />
          <path d="M10 52V18C10 13.6 13.6 10 18 10H52" stroke="currentColor" strokeWidth="0.9" strokeOpacity="0.7" />
          <path
            d="M14 42C14 26 24 14 42 14C32 22 22 32 14 42Z"
            fill="currentColor"
            fillOpacity="0.16"
            stroke="currentColor"
            strokeWidth="1"
          />
          <path d="M16 16L24 12L20 20L12 24L16 16Z" fill="currentColor" fillOpacity="0.45" />
          <circle cx="14" cy="14" r="2.5" fill="currentColor" />
          <circle cx="32" cy="10" r="1.4" fill="currentColor" fillOpacity="0.7" />
          <circle cx="10" cy="32" r="1.4" fill="currentColor" fillOpacity="0.7" />
        </svg>
      </div>
    );
  }

  if (motif === 'islamic-arch' || motif === 'batik-corner' || motif === 'songket-crest') {
    return (
      <div className={`pointer-events-none absolute ${posClass} ${rotationClass} z-[2]`}>
        <svg
          className="w-16 h-16 animate-gold-shimmer"
          viewBox="0 0 72 72"
          fill="none"
          style={{ color }}
        >
          <path d="M4 60V12C4 7.6 7.6 4 12 4H60" stroke="currentColor" strokeWidth="1.4" />
          <path d="M10 50V17C10 13.1 13.1 10 17 10H50" stroke="currentColor" strokeWidth="1" strokeDasharray="3 3" />
          <path d="M14 14L28 14L14 28Z" fill="currentColor" fillOpacity="0.22" />
          <path d="M22 22L30 18L26 26L18 30L22 22Z" stroke="currentColor" strokeWidth="1" fill="currentColor" fillOpacity="0.18" />
          <circle cx="14" cy="14" r="3.2" stroke="currentColor" strokeWidth="1.2" />
          <circle cx="14" cy="14" r="1.2" fill="currentColor" />
        </svg>
      </div>
    );
  }

  if (motif === 'olive-botanical' || motif === 'rustic-wreath') {
    return (
      <div className={`pointer-events-none absolute ${posClass} ${rotationClass} z-[2]`}>
        <svg
          className={`w-20 h-20 opacity-75 ${swayClass}`}
          viewBox="0 0 84 84"
          fill="none"
          style={{ color, ...originStyle }}
        >
          <path
            d="M8 70C10 42 24 22 64 10"
            stroke="currentColor"
            strokeWidth="1.25"
            strokeLinecap="round"
          />
          <path
            d="M16 54C8 48 9 37 18 33C24 40 23 49 16 54Z"
            fill="currentColor"
            fillOpacity="0.16"
            stroke="currentColor"
            strokeWidth="1"
          />
          <path
            d="M27 38C18 32 21 21 31 19C35 27 33 35 27 38Z"
            fill="currentColor"
            fillOpacity="0.18"
            stroke="currentColor"
            strokeWidth="1"
          />
          <path
            d="M42 23C36 14 45 7 54 11C53 19 48 24 42 23Z"
            fill="currentColor"
            fillOpacity="0.16"
            stroke="currentColor"
            strokeWidth="1"
          />
          <path
            d="M24 56C32 52 38 44 37 36C29 38 24 46 24 56Z"
            fill="currentColor"
            fillOpacity="0.12"
            stroke="currentColor"
            strokeWidth="0.95"
          />
          <circle cx="20" cy="24" r="2.2" fill="currentColor" fillOpacity="0.55" />
          <circle cx="38" cy="14" r="1.8" fill="currentColor" fillOpacity="0.5" />
        </svg>
      </div>
    );
  }

  // Default floral rose & botanical corner (white-roses / blush-petals)
  return (
    <div className={`pointer-events-none absolute ${posClass} ${rotationClass} z-[2]`}>
      <svg
        className={`w-20 h-20 opacity-75 ${swayClass}`}
        viewBox="0 0 84 84"
        fill="none"
        style={{ color, ...originStyle }}
      >
        <path
          d="M8 68C10 38 22 18 54 10C38 24 26 38 20 58"
          stroke="currentColor"
          strokeWidth="1.25"
          strokeLinecap="round"
        />
        <path
          d="M16 50C7 42 9 28 20 22C29 28 27 42 16 50Z"
          stroke="currentColor"
          strokeWidth="1.05"
          fill="currentColor"
          fillOpacity="0.14"
        />
        <path
          d="M32 28C32 16 44 9 58 12C53 23 44 30 32 28Z"
          stroke="currentColor"
          strokeWidth="1.05"
          fill="currentColor"
          fillOpacity="0.12"
        />
        {/* Layered Rosebud */}
        <circle cx="20" cy="18" r="6.5" fill="currentColor" fillOpacity="0.14" stroke="currentColor" strokeWidth="1" />
        <path
          d="M17 18C17 15.8 20 15 21.5 16.5C23 18 21.5 21 19 20.5C17.2 20 17 18.8 18.2 18"
          stroke="currentColor"
          strokeWidth="1"
          strokeLinecap="round"
        />
        <circle cx="36" cy="16" r="2.2" fill="currentColor" fillOpacity="0.45" />
        <circle cx="13" cy="36" r="1.8" fill="currentColor" fillOpacity="0.45" />
      </svg>
    </div>
  );
};
