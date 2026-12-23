import React from 'react';
import { GENERATED_ASSETS } from '../../lib/assets';

interface LuxuryLoaderProps {
  variant?: 'studio' | 'invitation' | 'compact';
  kicker?: string;
  title?: string;
}

export const LuxuryLoader: React.FC<LuxuryLoaderProps> = ({
  variant = 'studio',
  kicker,
  title,
}) => {
  const defaultKicker =
    kicker || (variant === 'invitation' ? 'Undangan Digital' : 'e-Moment Atelier');
  const defaultTitle =
    title ||
    (variant === 'invitation'
      ? 'Menyiapkan Halaman Undangan'
      : 'Membuka Studio e-Moment');

  const emblem = (
    <div className="relative flex h-24 w-24 items-center justify-center select-none">
      {/* Soft Champagne Halo */}
      <div
        aria-hidden="true"
        className="absolute inset-1 rounded-full bg-[radial-gradient(circle,rgba(223,186,116,0.22)_0%,rgba(184,137,74,0.06)_52%,transparent_75%)] luxury-loader-breath"
      />

      {/* Outer Fine Gold Filigree Ring */}
      <svg
        viewBox="0 0 120 120"
        aria-hidden="true"
        className="absolute inset-0 h-full w-full luxury-loader-orbit"
      >
        <defs>
          <linearGradient id="emLoaderGoldOuter" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#DFBA74" stopOpacity="0.95" />
            <stop offset="50%" stopColor="#B8894A" stopOpacity="0.45" />
            <stop offset="100%" stopColor="#DFBA74" stopOpacity="0.08" />
          </linearGradient>
        </defs>
        <circle
          cx="60"
          cy="60"
          r="55"
          fill="none"
          stroke="#C69C5D"
          strokeOpacity="0.18"
          strokeWidth="0.8"
        />
        <circle
          cx="60"
          cy="60"
          r="55"
          fill="none"
          stroke="url(#emLoaderGoldOuter)"
          strokeWidth="1.35"
          strokeLinecap="round"
          strokeDasharray="110 236"
        />
        {/* Cardinal Diamond Sparkles */}
        <circle cx="60" cy="5" r="2" fill="#B8894A" />
        <circle cx="115" cy="60" r="1.3" fill="#DFBA74" opacity="0.7" />
      </svg>

      {/* Counter-Rotating Dotted Botanical Frame */}
      <svg
        viewBox="0 0 120 120"
        aria-hidden="true"
        className="absolute inset-0 h-full w-full luxury-loader-orbit-reverse"
      >
        <circle
          cx="60"
          cy="60"
          r="45"
          fill="none"
          stroke="#B8894A"
          strokeOpacity="0.34"
          strokeWidth="0.9"
          strokeDasharray="2 7"
          strokeLinecap="round"
        />
        <path
          d="M60 12 L62.2 15 L60 18 L57.8 15 Z"
          fill="#B8894A"
          opacity="0.75"
        />
        <path
          d="M60 102 L62.2 105 L60 108 L57.8 105 Z"
          fill="#B8894A"
          opacity="0.5"
        />
      </svg>

      {/* Center Medallion Crest */}
      <div className="relative z-10 flex h-14 w-14 items-center justify-center rounded-full border border-[#DFBA74]/55 bg-[#1E1B18] shadow-[0_8px_24px_rgba(36,32,28,0.14)] overflow-hidden">
        {variant === 'invitation' ? (
          <svg
            viewBox="0 0 48 48"
            aria-hidden="true"
            className="h-8 w-8 text-[#DFBA74]"
          >
            {/* Delicate Interlocking Rings + Monogram Diamond */}
            <circle
              cx="20.5"
              cy="25"
              r="7.5"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.35"
              opacity="0.9"
            />
            <circle
              cx="27.5"
              cy="25"
              r="7.5"
              fill="none"
              stroke="#F3DFB6"
              strokeWidth="1.35"
              opacity="0.85"
            />
            <path
              d="M24 12 L25.6 15.2 L24 18.4 L22.4 15.2 Z"
              fill="#DFBA74"
            />
          </svg>
        ) : (
          <img
            src={GENERATED_ASSETS.brandIcon}
            alt="e-Moment"
            referrerPolicy="no-referrer"
            className="h-full w-full object-cover opacity-95"
          />
        )}
      </div>
    </div>
  );

  if (variant === 'compact') {
    return (
      <div className="flex flex-col items-center justify-center py-20 px-6 text-center">
        {emblem}
        <p className="mt-4 text-[10px] uppercase tracking-[0.28em] text-[#8C7B65] font-medium">
          {defaultKicker}
        </p>
        <p className="mt-1 font-serif text-lg font-medium text-[#24201C]">
          {defaultTitle}
        </p>
      </div>
    );
  }

  return (
    <div className="min-h-[100dvh] bg-[radial-gradient(ellipse_at_top,#FFFDF9_0%,#FAF7F2_48%,#EFE6D6_100%)] flex flex-col items-center justify-center p-6 text-center">
      {emblem}

      <p className="mt-6 text-[10px] uppercase tracking-[0.3em] text-[#8C7B65] font-medium">
        {defaultKicker}
      </p>
      <p className="mt-1.5 font-serif text-xl sm:text-2xl font-medium text-[#24201C] tracking-tight">
        {defaultTitle}
      </p>

      {/* Hairline Shimmer Ornament */}
      <div
        aria-hidden="true"
        className="mt-5 relative h-px w-36 overflow-hidden bg-[#DDD1BE]"
      >
        <div className="absolute inset-y-0 w-16 bg-gradient-to-r from-transparent via-[#B8894A] to-transparent luxury-loader-shimmer" />
      </div>
    </div>
  );
};
