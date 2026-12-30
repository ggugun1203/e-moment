import React, { useEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { AnimationPreset, OrnamentMotif } from '../../types';
import { GENERATED_ASSETS } from '../../lib/assets';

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
  const [failedSrc, setFailedSrc] = useState<string | null>(null);
  const safeSrc = isSafeMediaUrl(src) ? src!.trim() : '';
  const failed = Boolean(safeSrc && failedSrc === safeSrc);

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
      decoding={eager ? 'sync' : 'async'}
      fetchPriority={eager ? 'high' : 'auto'}
      onError={() => setFailedSrc(safeSrc)}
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

/** Detailed SVG butterfly with independently flapping left & right wings (viewBox 0 0 48 40, pivot at 24,20) */
export const ButterflyGlyph: React.FC<{
  primaryColor: string;
  secondaryColor?: string;
  size?: number;
  flapDuration?: string;
  flapDelay?: string;
  className?: string;
}> = ({
  primaryColor,
  secondaryColor = '#F7E7C6',
  size = 30,
  flapDuration = '0.46s',
  flapDelay = '0s',
  className = '',
}) => {
  const height = Math.round(size * (40 / 48));
  return (
    <svg
      width={size}
      height={height}
      viewBox="0 0 48 40"
      fill="none"
      className={className}
      aria-hidden="true"
    >
      {/* Left wings */}
      <g
        className="butterfly-wing-left"
        style={{ animationDuration: flapDuration, animationDelay: flapDelay }}
      >
        <path
          d="M23.5 18C18.5 7.5 6.5 3.5 3.5 10.5C1.5 15.2 6.5 21.5 16 21.8C19.5 21.9 22 20.5 23.5 19.2Z"
          fill={primaryColor}
          fillOpacity="0.82"
          stroke={secondaryColor}
          strokeOpacity="0.85"
          strokeWidth="0.9"
        />
        <path
          d="M23 20.5C17 20.8 8.5 24 8.2 30.2C8 34.4 13.8 36 18.8 31.8C21.5 29.5 22.8 25.4 23.5 21.6Z"
          fill={secondaryColor}
          fillOpacity="0.8"
          stroke={primaryColor}
          strokeOpacity="0.65"
          strokeWidth="0.85"
        />
        <circle cx="11.5" cy="12.5" r="2.1" fill={secondaryColor} fillOpacity="0.72" />
        <circle cx="14.5" cy="29" r="1.4" fill={primaryColor} fillOpacity="0.55" />
      </g>

      {/* Right wings */}
      <g
        className="butterfly-wing-right"
        style={{ animationDuration: flapDuration, animationDelay: flapDelay }}
      >
        <path
          d="M24.5 18C29.5 7.5 41.5 3.5 44.5 10.5C46.5 15.2 41.5 21.5 32 21.8C28.5 21.9 26 20.5 24.5 19.2Z"
          fill={primaryColor}
          fillOpacity="0.82"
          stroke={secondaryColor}
          strokeOpacity="0.85"
          strokeWidth="0.9"
        />
        <path
          d="M25 20.5C31 20.8 39.5 24 39.8 30.2C40 34.4 34.2 36 29.2 31.8C26.5 29.5 25.2 25.4 24.5 21.6Z"
          fill={secondaryColor}
          fillOpacity="0.8"
          stroke={primaryColor}
          strokeOpacity="0.65"
          strokeWidth="0.85"
        />
        <circle cx="36.5" cy="12.5" r="2.1" fill={secondaryColor} fillOpacity="0.72" />
        <circle cx="33.5" cy="29" r="1.4" fill={primaryColor} fillOpacity="0.55" />
      </g>

      {/* Body & antennae */}
      <ellipse cx="24" cy="20.5" rx="1.45" ry="7.2" fill={primaryColor} />
      <circle cx="24" cy="12.5" r="1.65" fill={primaryColor} />
      <path
        d="M23.2 11.4C21.8 8.2 20.2 6.8 18.6 6.2M24.8 11.4C26.2 8.2 27.8 6.8 29.4 6.2"
        stroke={primaryColor}
        strokeWidth="0.9"
        strokeLinecap="round"
      />
    </svg>
  );
};

/** Ambient layer of animated fluttering butterflies and gentle floating petals for garden-butterfly themes */
export const ButterflyGardenOverlay: React.FC<{
  color: string;
  secondaryColor?: string;
  compact?: boolean;
}> = ({ color, secondaryColor = '#F7E7C6', compact = false }) => {
  const butterflies = compact
    ? [
        {
          left: '8%',
          top: '18%',
          size: 20,
          pathClass: 'animate-butterfly-a',
          delay: '-2s',
          duration: '14s',
          flapDuration: '0.42s',
          flapDelay: '0s',
          tint: color,
          wing: secondaryColor,
        },
        {
          left: '72%',
          top: '28%',
          size: 17,
          pathClass: 'animate-butterfly-b',
          delay: '-5s',
          duration: '16s',
          flapDuration: '0.48s',
          flapDelay: '-0.2s',
          tint: secondaryColor,
          wing: color,
        },
        {
          left: '58%',
          top: '68%',
          size: 15,
          pathClass: 'animate-butterfly-c',
          delay: '-1.4s',
          duration: '8.5s',
          flapDuration: '0.39s',
          flapDelay: '-0.12s',
          tint: color,
          wing: secondaryColor,
        },
      ]
    : [
        {
          left: '6%',
          top: '22%',
          size: 32,
          pathClass: 'animate-butterfly-a',
          delay: '-1s',
          duration: '15.5s',
          flapDuration: '0.44s',
          flapDelay: '0s',
          tint: color,
          wing: secondaryColor,
        },
        {
          left: '76%',
          top: '18%',
          size: 26,
          pathClass: 'animate-butterfly-b',
          delay: '-6s',
          duration: '18.5s',
          flapDuration: '0.5s',
          flapDelay: '-0.24s',
          tint: secondaryColor,
          wing: color,
        },
        {
          left: '16%',
          top: '66%',
          size: 24,
          pathClass: 'animate-butterfly-c',
          delay: '-3.2s',
          duration: '9.5s',
          flapDuration: '0.4s',
          flapDelay: '-0.15s',
          tint: color,
          wing: secondaryColor,
        },
        {
          left: '68%',
          top: '62%',
          size: 28,
          pathClass: 'animate-butterfly-a',
          delay: '-8.5s',
          duration: '17s',
          flapDuration: '0.46s',
          flapDelay: '-0.3s',
          tint: color,
          wing: '#FFF7E8',
        },
        {
          left: '44%',
          top: '14%',
          size: 20,
          pathClass: 'animate-butterfly-b',
          delay: '-11s',
          duration: '20s',
          flapDuration: '0.42s',
          flapDelay: '-0.1s',
          tint: secondaryColor,
          wing: color,
        },
      ];

  const petals = compact
    ? [
        { left: '24%', top: '12%', delay: '0.5s', duration: '9s', size: 7 },
        { left: '80%', top: '54%', delay: '2.4s', duration: '10.5s', size: 6 },
      ]
    : [
        { left: '14%', top: '8%', delay: '0s', duration: '10s', size: 10 },
        { left: '42%', top: '6%', delay: '2.2s', duration: '11.5s', size: 9 },
        { left: '78%', top: '12%', delay: '1.1s', duration: '10.8s', size: 11 },
        { left: '88%', top: '42%', delay: '3.4s', duration: '12s', size: 8 },
        { left: '28%', top: '46%', delay: '4.1s', duration: '9.8s', size: 9 },
      ];

  return (
    <div className="pointer-events-none absolute inset-0 overflow-hidden z-[3]" aria-hidden="true">
      {petals.map((p, idx) => (
        <svg
          key={`petal-${idx}`}
          className="absolute animate-petal-fall"
          style={{
            left: p.left,
            top: p.top,
            width: p.size + 2,
            height: p.size + 2,
            color: idx % 2 === 0 ? color : secondaryColor,
            animationDelay: p.delay,
            animationDuration: p.duration,
          }}
          viewBox="0 0 20 20"
          fill="none"
        >
          <path
            d="M10 2C14.5 5 16 11 10 18C4 11 5.5 5 10 2Z"
            fill="currentColor"
            fillOpacity="0.3"
            stroke="currentColor"
            strokeOpacity="0.48"
            strokeWidth="0.9"
          />
        </svg>
      ))}
      {butterflies.map((b, idx) => (
        <div
          key={`bfly-${idx}`}
          className={`absolute ${b.pathClass} drop-shadow-[0_4px_8px_rgba(30,20,10,0.16)]`}
          style={{
            left: b.left,
            top: b.top,
            animationDelay: b.delay,
            animationDuration: b.duration,
          }}
        >
          <ButterflyGlyph
            primaryColor={b.tint}
            secondaryColor={b.wing}
            size={b.size}
            flapDuration={b.flapDuration}
            flapDelay={b.flapDelay}
          />
        </div>
      ))}
    </div>
  );
};

interface RoamingButterflyState {
  x: number;
  y: number;
  angle: number;
  targetAngle: number;
  speed: number;
  targetSpeed: number;
  turnTimer: number;
  speedTimer: number;
  flutterPhase: number;
  flutterFreq: number;
  flutterAmp: number;
}

function findScrollAncestor(el: HTMLElement | null): HTMLElement | null {
  let curr = el?.parentElement || null;
  while (curr && curr !== document.body && curr !== document.documentElement) {
    const oy = window.getComputedStyle(curr).overflowY;
    if (oy === 'auto' || oy === 'scroll') return curr;
    curr = curr.parentElement;
  }
  return null;
}

function normalizeAngle(rad: number): number {
  let a = rad;
  while (a > Math.PI) a -= Math.PI * 2;
  while (a < -Math.PI) a += Math.PI * 2;
  return a;
}

function buildButterflySegment(
  startX: number,
  startY: number,
  startAngle: number,
  boundsW: number,
  boundsH: number,
  halfSize: number,
  steps = 20
): {
  keyframes: Keyframe[];
  durationMs: number;
  endX: number;
  endY: number;
  endAngle: number;
  endDeg: number;
} {
  const pad = Math.min(46, Math.max(24, Math.min(boundsW, boundsH) * 0.08));
  const durationSec = 8.5 + Math.random() * 5.0; // 8.5s - 13.5s per organic wandering segment
  const stepDt = durationSec / steps;

  let x = startX;
  let y = startY;
  let angle = startAngle;
  let targetAngle = angle + (Math.random() - 0.5) * 2.2;
  let speed = 44 + Math.random() * 34;
  let targetSpeed = 40 + Math.random() * 44;
  let turnSteps = Math.max(2, Math.round(1.5 + Math.random() * 3.5));
  let flutterPhase = Math.random() * Math.PI * 2;
  const flutterFreq = 3.2 + Math.random() * 1.8;
  const flutterAmp = 0.24 + Math.random() * 0.18;

  // Keep degrees unwrapped so CSS/WAAPI never spins 350deg backward
  let prevVisualDeg = (angle * 180) / Math.PI + 90;
  const keyframes: Keyframe[] = [];

  for (let i = 0; i <= steps; i++) {
    const visualAngle = angle + Math.sin(flutterPhase) * flutterAmp;
    const rawDeg = (visualAngle * 180) / Math.PI + 90;
    const deltaDeg = normalizeAngle(((rawDeg - prevVisualDeg) * Math.PI) / 180) * (180 / Math.PI);
    const visualDeg = prevVisualDeg + deltaDeg;
    prevVisualDeg = visualDeg;

    const bankScale = 0.93 + Math.sin(flutterPhase * 1.15) * 0.07;
    keyframes.push({
      transform: `translate3d(${(x - halfSize).toFixed(1)}px, ${(y - halfSize).toFixed(1)}px, 0) rotate(${visualDeg.toFixed(1)}deg) scale(${bankScale.toFixed(3)})`,
      offset: i / steps,
    });

    if (i === steps) break;

    turnSteps -= 1;
    if (turnSteps <= 0) {
      targetAngle = angle + (Math.random() - 0.5) * 2.5;
      targetSpeed = 36 + Math.random() * 52;
      turnSteps = Math.max(2, Math.round(2 + Math.random() * 4));
    }

    const nearLeft = x < pad;
    const nearRight = x > boundsW - pad;
    const nearTop = y < pad;
    const nearBottom = y > boundsH - pad;
    if (nearLeft || nearRight || nearTop || nearBottom) {
      const cx = boundsW * 0.5 + (Math.random() - 0.5) * boundsW * 0.3;
      const cy = boundsH * 0.5 + (Math.random() - 0.5) * boundsH * 0.3;
      targetAngle = Math.atan2(cy - y, cx - x);
    }

    const diff = normalizeAngle(targetAngle - angle);
    const maxTurn = (nearLeft || nearRight || nearTop || nearBottom ? 3.2 : 2.1) * stepDt;
    angle = normalizeAngle(angle + Math.max(-maxTurn, Math.min(maxTurn, diff * 2.2 * stepDt)));
    speed += (targetSpeed - speed) * Math.min(1, stepDt * 2.2);
    flutterPhase += stepDt * flutterFreq;

    const moveAngle = angle + Math.sin(flutterPhase) * flutterAmp;
    x = Math.max(pad * 0.35, Math.min(boundsW - pad * 0.35, x + Math.cos(moveAngle) * speed * stepDt));
    y = Math.max(pad * 0.35, Math.min(boundsH - pad * 0.35, y + Math.sin(moveAngle) * speed * stepDt));
  }

  return {
    keyframes,
    durationMs: Math.round(durationSec * 1000),
    endX: x,
    endY: y,
    endAngle: angle,
    endDeg: prevVisualDeg,
  };
}

/**
 * Sticky / Fixed roaming butterfly swarm that stays visible over every section as the guest scrolls.
 * Runs 100% on the GPU compositor thread via chained Web Animations API (element.animate) paths so
 * butterflies NEVER pause, freeze, or stutter during fast touch/momentum scrolling on mobile.
 */
export const RoamingButterfliesOverlay: React.FC<{
  color: string;
  secondaryColor?: string;
  mode?: 'fixed' | 'sticky' | 'absolute';
  count?: number;
}> = ({ color, secondaryColor = '#F7E7C6', mode = 'fixed', count = 6 }) => {
  const layerRef = useRef<HTMLDivElement | null>(null);
  const butterflyRefs = useRef<Array<HTMLDivElement | null>>([]);
  const boundsRef = useRef<{ w: number; h: number }>({ w: 390, h: 720 });
  const [stickyHeight, setStickyHeight] = useState<number>(600);

  const specs = useMemo(() => {
    const sizes = [28, 22, 25, 19, 30, 23, 21, 26];
    const flapDurations = ['0.38s', '0.44s', '0.41s', '0.49s', '0.46s', '0.36s', '0.43s', '0.48s'];
    const palette = [
      { tint: color, wing: secondaryColor },
      { tint: secondaryColor, wing: color },
      { tint: color, wing: '#FFF7E8' },
      { tint: '#FFF5E0', wing: color },
      { tint: secondaryColor, wing: '#FFF9F0' },
    ];
    return Array.from({ length: count }, (_, idx) => {
      const p = palette[idx % palette.length];
      return {
        id: idx,
        size: sizes[idx % sizes.length],
        flapDuration: flapDurations[idx % flapDurations.length],
        flapDelay: `-${((idx * 0.13) % 0.45).toFixed(2)}s`,
        tint: p.tint,
        wing: p.wing,
      };
    });
  }, [color, secondaryColor, count]);

  useEffect(() => {
    const node = layerRef.current;
    if (!node) return;
    const scrollParent = mode === 'sticky' ? findScrollAncestor(node) : null;

    const updateBounds = () => {
      if (mode === 'fixed') {
        boundsRef.current = {
          w: Math.max(240, window.innerWidth),
          h: Math.max(320, window.innerHeight),
        };
      } else if (mode === 'sticky') {
        const h = Math.max(320, scrollParent ? scrollParent.clientHeight : window.innerHeight);
        const w = Math.max(240, node.clientWidth || (scrollParent ? scrollParent.clientWidth : window.innerWidth));
        boundsRef.current = { w, h };
        setStickyHeight(h);
      } else {
        boundsRef.current = {
          w: Math.max(240, node.clientWidth || window.innerWidth),
          h: Math.max(320, node.clientHeight || window.innerHeight),
        };
      }
    };

    updateBounds();

    const ro = new ResizeObserver(updateBounds);
    ro.observe(scrollParent || node);
    window.addEventListener('resize', updateBounds, { passive: true });
    return () => {
      ro.disconnect();
      window.removeEventListener('resize', updateBounds);
    };
  }, [mode]);

  useEffect(() => {
    const layer = layerRef.current;
    if (!layer) return;

    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

    const { w: initW, h: initH } = boundsRef.current;
    let cancelled = false;
    const activeAnims: Array<Animation | null> = specs.map(() => null);
    let fallbackRafId = 0;

    const states: RoamingButterflyState[] = specs.map((_, idx) => {
      const angle = (idx / Math.max(1, specs.length)) * Math.PI * 2 + (Math.random() - 0.5) * 0.9;
      return {
        x: Math.max(36, Math.random() * Math.max(120, initW - 72)),
        y: Math.max(36, Math.random() * Math.max(180, initH - 72)),
        angle,
        targetAngle: angle + (Math.random() - 0.5) * 1.6,
        speed: 44 + Math.random() * 34,
        targetSpeed: 40 + Math.random() * 44,
        turnTimer: 0.7 + Math.random() * 1.9,
        speedTimer: 1.0 + Math.random() * 1.8,
        flutterPhase: Math.random() * Math.PI * 2,
        flutterFreq: 3.4 + Math.random() * 2.2,
        flutterAmp: 0.28 + Math.random() * 0.24,
      };
    });

    const placeStatic = (idx: number, s: RoamingButterflyState) => {
      const el = butterflyRefs.current[idx];
      if (!el) return;
      const half = specs[idx].size * 0.5;
      const deg = (s.angle * 180) / Math.PI + 90;
      el.style.transform = `translate3d(${(s.x - half).toFixed(1)}px, ${(s.y - half).toFixed(1)}px, 0) rotate(${deg.toFixed(1)}deg)`;
    };

    states.forEach((s, idx) => placeStatic(idx, s));
    if (prefersReduced) return;

    const supportsWaapi =
      typeof Element !== 'undefined' && typeof Element.prototype.animate === 'function';

    if (supportsWaapi) {
      // GPU-compositor Web Animations API: runs uninterrupted even during momentum scroll on iOS/Android
      const launchSegment = (idx: number) => {
        if (cancelled) return;
        const el = butterflyRefs.current[idx];
        if (!el) return;
        const s = states[idx];
        const { w, h } = boundsRef.current;
        const seg = buildButterflySegment(s.x, s.y, s.angle, w, h, specs[idx].size * 0.5, 22);

        const anim = el.animate(seg.keyframes, {
          duration: seg.durationMs,
          easing: 'linear',
          fill: 'forwards',
        });
        activeAnims[idx] = anim;

        anim.onfinish = () => {
          if (cancelled) return;
          s.x = seg.endX;
          s.y = seg.endY;
          s.angle = seg.endAngle;
          const lastTransform = seg.keyframes[seg.keyframes.length - 1]?.transform;
          if (typeof lastTransform === 'string') {
            el.style.transform = lastTransform;
          }
          anim.cancel();
          launchSegment(idx);
        };
      };

      specs.forEach((_, idx) => launchSegment(idx));

      return () => {
        cancelled = true;
        activeAnims.forEach((a) => a?.cancel());
      };
    }

    // Minimal rAF fallback for very old browsers without WAAPI
    let lastTime = performance.now();
    const tick = (now: number) => {
      if (cancelled) return;
      const dt = Math.min(0.05, Math.max(0.004, (now - lastTime) / 1000));
      lastTime = now;
      const { w, h } = boundsRef.current;
      const pad = 42;
      for (let i = 0; i < states.length; i++) {
        const s = states[i];
        s.turnTimer -= dt;
        if (s.turnTimer <= 0) {
          s.targetAngle = s.angle + (Math.random() - 0.5) * 2.4;
          s.turnTimer = 0.8 + Math.random() * 2.1;
        }
        if (s.x < pad || s.x > w - pad || s.y < pad || s.y > h - pad) {
          s.targetAngle = Math.atan2(h * 0.5 - s.y, w * 0.5 - s.x);
        }
        const diff = normalizeAngle(s.targetAngle - s.angle);
        s.angle = normalizeAngle(s.angle + Math.max(-2.6 * dt, Math.min(2.6 * dt, diff * 2.2 * dt)));
        s.flutterPhase += dt * s.flutterFreq;
        const moveAngle = s.angle + Math.sin(s.flutterPhase) * s.flutterAmp;
        s.x += Math.cos(moveAngle) * s.speed * dt;
        s.y += Math.sin(moveAngle) * s.speed * dt;
        placeStatic(i, s);
      }
      fallbackRafId = requestAnimationFrame(tick);
    };
    fallbackRafId = requestAnimationFrame(tick);
    return () => {
      cancelled = true;
      cancelAnimationFrame(fallbackRafId);
    };
  }, [specs]);

  const butterflyNodes = specs.map((spec, idx) => (
    <div
      key={spec.id}
      ref={(el) => {
        butterflyRefs.current[idx] = el;
      }}
      className="absolute top-0 left-0 will-change-transform"
      style={{
        opacity: 0.92,
        backfaceVisibility: 'hidden',
        WebkitBackfaceVisibility: 'hidden',
      }}
    >
      <ButterflyGlyph
        primaryColor={spec.tint}
        secondaryColor={spec.wing}
        size={spec.size}
        flapDuration={spec.flapDuration}
        flapDelay={spec.flapDelay}
      />
    </div>
  ));

  if (mode === 'sticky') {
    return (
      <div
        className="sticky top-0 left-0 w-full h-0 pointer-events-none z-[25] overflow-visible"
        aria-hidden="true"
      >
        <div
          ref={layerRef}
          className="relative w-full overflow-hidden pointer-events-none"
          style={{
            height: `${stickyHeight}px`,
            contain: 'layout style size',
            transform: 'translateZ(0)',
          }}
        >
          {butterflyNodes}
        </div>
      </div>
    );
  }

  if (mode === 'absolute') {
    return (
      <div
        ref={layerRef}
        className="absolute inset-0 pointer-events-none overflow-hidden z-[25]"
        style={{ contain: 'layout style size', transform: 'translateZ(0)' }}
        aria-hidden="true"
      >
        {butterflyNodes}
      </div>
    );
  }

  const fixedLayer = (
    <div
      ref={layerRef}
      className="fixed inset-0 pointer-events-none overflow-hidden z-[25]"
      style={{
        contain: 'layout style size',
        transform: 'translateZ(0)',
        backfaceVisibility: 'hidden',
        WebkitBackfaceVisibility: 'hidden',
      }}
      aria-hidden="true"
    >
      {butterflyNodes}
    </div>
  );

  if (typeof document !== 'undefined') {
    return createPortal(fixedLayer, document.body);
  }

  return fixedLayer;
};

/** Delicate translucent SVG flower petal with natural vein highlight (3 botanical shapes) */
export const PetalGlyph: React.FC<{
  primaryColor: string;
  secondaryColor?: string;
  size?: number;
  variant?: 0 | 1 | 2;
}> = ({ primaryColor, secondaryColor = '#FFF8F2', size = 16, variant = 0 }) => {
  if (variant === 1) {
    // Elongated magnolia / jasmine petal
    return (
      <svg width={size} height={Math.round(size * 1.25)} viewBox="0 0 20 25" fill="none" aria-hidden="true">
        <path
          d="M10 1.5C15.5 5 18 11.5 14.5 19C12.8 22.6 10.6 24 9.5 23.5C6.2 21.8 2.5 14.5 4.2 8.2C5.2 4.6 7.5 2.4 10 1.5Z"
          fill={primaryColor}
          fillOpacity="0.72"
          stroke={secondaryColor}
          strokeOpacity="0.82"
          strokeWidth="0.75"
        />
        <path
          d="M10 4.5C11.2 10 11 16 9.8 21"
          stroke={secondaryColor}
          strokeOpacity="0.65"
          strokeWidth="0.7"
          strokeLinecap="round"
        />
      </svg>
    );
  }
  if (variant === 2) {
    // Soft olive / botanical leaf-petal
    return (
      <svg width={size} height={Math.round(size * 1.15)} viewBox="0 0 20 23" fill="none" aria-hidden="true">
        <path
          d="M10 1.2C14.8 4.2 17.5 10.8 14.2 17.5C12.4 20.8 10.2 22 10 22C9.8 22 7.6 20.8 5.8 17.5C2.5 10.8 5.2 4.2 10 1.2Z"
          fill={secondaryColor}
          fillOpacity="0.74"
          stroke={primaryColor}
          strokeOpacity="0.6"
          strokeWidth="0.75"
        />
        <path
          d="M10 3.5V19.5"
          stroke={primaryColor}
          strokeOpacity="0.45"
          strokeWidth="0.65"
          strokeLinecap="round"
        />
      </svg>
    );
  }
  // Rounded peony / camellia petal
  return (
    <svg width={size} height={size} viewBox="0 0 22 22" fill="none" aria-hidden="true">
      <path
        d="M11 2C15.8 2.2 19.6 6.8 18.8 12.2C18.1 17 13.8 20.4 10.6 20C6.5 19.5 2.4 15.2 3.2 10.2C3.9 5.5 7 1.8 11 2Z"
        fill={primaryColor}
        fillOpacity="0.78"
        stroke={secondaryColor}
        strokeOpacity="0.85"
        strokeWidth="0.75"
      />
      <path
        d="M11.2 4.8C10.8 9.2 10.2 14 10.6 18"
        stroke={secondaryColor}
        strokeOpacity="0.58"
        strokeWidth="0.7"
        strokeLinecap="round"
      />
    </svg>
  );
};

/** Compact CSS-only falling petals preview for phone thumbnails in Dashboard & Gallery */
export const FallingPetalsThumbOverlay: React.FC<{
  color: string;
  secondaryColor?: string;
}> = ({ color, secondaryColor = '#FFF5EA' }) => {
  const petals = [
    { left: '8%', top: '2%', delay: '-1.2s', duration: '7.5s', size: 11, variant: 0 as const },
    { left: '24%', top: '14%', delay: '-4.1s', duration: '9.2s', size: 9, variant: 1 as const },
    { left: '44%', top: '0%', delay: '-2.6s', duration: '8.4s', size: 10, variant: 2 as const },
    { left: '66%', top: '10%', delay: '-5.8s', duration: '9.8s', size: 12, variant: 0 as const },
    { left: '84%', top: '4%', delay: '-0.8s', duration: '8.0s', size: 9, variant: 1 as const },
    { left: '16%', top: '32%', delay: '-6.2s', duration: '10.2s', size: 10, variant: 2 as const },
    { left: '74%', top: '28%', delay: '-3.4s', duration: '8.6s', size: 10, variant: 0 as const },
  ];

  return (
    <div className="pointer-events-none absolute inset-0 overflow-hidden z-[3]" aria-hidden="true">
      {petals.map((p, idx) => (
        <div
          key={`thumb-petal-${idx}`}
          className="absolute animate-petal-fall"
          style={{
            left: p.left,
            top: p.top,
            animationDelay: p.delay,
            animationDuration: p.duration,
          }}
        >
          <PetalGlyph
            primaryColor={idx % 2 === 0 ? color : secondaryColor}
            secondaryColor={idx % 2 === 0 ? secondaryColor : color}
            size={p.size}
            variant={p.variant}
          />
        </div>
      ))}
    </div>
  );
};

/**
 * Sticky / Fixed falling flower petals overlay across every section as the guest scrolls.
 * Driven 100% on the GPU compositor thread via Web Animations API (element.animate) so petals
 * keep drifting, swaying, and tumbling smoothly even during fast touch scrolling on mobile.
 */
export const FallingPetalsOverlay: React.FC<{
  color: string;
  secondaryColor?: string;
  mode?: 'fixed' | 'sticky' | 'absolute';
  count?: number;
}> = ({ color, secondaryColor = '#FFF4E8', mode = 'fixed', count = 18 }) => {
  const layerRef = useRef<HTMLDivElement | null>(null);
  const petalRefs = useRef<Array<HTMLDivElement | null>>([]);
  const boundsRef = useRef<{ w: number; h: number }>({ w: 390, h: 720 });
  const [stickyHeight, setStickyHeight] = useState<number>(600);

  const specs = useMemo(() => {
    const sizes = [14, 11, 16, 12, 18, 13, 15, 10, 17];
    const palette = [
      { primary: color, secondary: secondaryColor },
      { primary: secondaryColor, secondary: color },
      { primary: color, secondary: '#FFFDF9' },
      { primary: '#FFF7EE', secondary: color },
      { primary: secondaryColor, secondary: '#FFF8F0' },
    ];
    return Array.from({ length: count }, (_, idx) => {
      const p = palette[idx % palette.length];
      return {
        id: idx,
        size: sizes[idx % sizes.length],
        variant: (idx % 3) as 0 | 1 | 2,
        primary: p.primary,
        secondary: p.secondary,
        opacity: 0.58 + (idx % 4) * 0.1,
      };
    });
  }, [color, secondaryColor, count]);

  useEffect(() => {
    const node = layerRef.current;
    if (!node) return;
    const scrollParent = mode === 'sticky' ? findScrollAncestor(node) : null;

    const updateBounds = () => {
      if (mode === 'fixed') {
        boundsRef.current = {
          w: Math.max(240, window.innerWidth),
          h: Math.max(320, window.innerHeight),
        };
      } else if (mode === 'sticky') {
        const h = Math.max(320, scrollParent ? scrollParent.clientHeight : window.innerHeight);
        const w = Math.max(240, node.clientWidth || (scrollParent ? scrollParent.clientWidth : window.innerWidth));
        boundsRef.current = { w, h };
        setStickyHeight(h);
      } else {
        boundsRef.current = {
          w: Math.max(240, node.clientWidth || window.innerWidth),
          h: Math.max(320, node.clientHeight || window.innerHeight),
        };
      }
    };

    updateBounds();
    const ro = new ResizeObserver(updateBounds);
    ro.observe(scrollParent || node);
    window.addEventListener('resize', updateBounds, { passive: true });
    return () => {
      ro.disconnect();
      window.removeEventListener('resize', updateBounds);
    };
  }, [mode]);

  useEffect(() => {
    const layer = layerRef.current;
    if (!layer) return;

    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

    const { w: initW, h: initH } = boundsRef.current;
    const activeAnims: Array<Animation | null> = specs.map(() => null);

    specs.forEach((spec, idx) => {
      const el = petalRefs.current[idx];
      if (!el) return;
      const startX = Math.random() * initW;
      if (prefersReduced) {
        el.style.transform = `translate3d(${startX.toFixed(1)}px, ${(Math.random() * initH).toFixed(1)}px, 0) rotate(${Math.round(Math.random() * 360)}deg)`;
        return;
      }

      if (typeof Element !== 'undefined' && typeof Element.prototype.animate === 'function') {
        const durationMs = 7500 + Math.random() * 6800; // 7.5s - 14.3s gentle fall
        const negativeDelay = -Math.random() * durationMs; // immediately populate whole screen
        const driftX = (Math.random() - 0.5) * Math.min(180, initW * 0.42);
        const swayAmp = 22 + Math.random() * 36;
        const swaySign = Math.random() > 0.5 ? 1 : -1;
        const spinDir = Math.random() > 0.5 ? 1 : -1;
        const spinTotal = spinDir * (220 + Math.random() * 280);
        const startRot = Math.random() * 360;
        const steps = 6;
        const keyframes: Keyframe[] = [];

        for (let i = 0; i <= steps; i++) {
          const t = i / steps;
          const x = startX + driftX * t + Math.sin(t * Math.PI * 2.2) * swayAmp * swaySign;
          const y = -36 + (initH + 90) * t;
          const rotZ = startRot + spinTotal * t;
          const tiltScale = 0.72 + Math.abs(Math.cos(t * Math.PI * 2.5)) * 0.28;
          const opacity = t < 0.08 ? t / 0.08 : t > 0.88 ? (1 - t) / 0.12 : 1;
          keyframes.push({
            transform: `translate3d(${x.toFixed(1)}px, ${y.toFixed(1)}px, 0) rotate(${rotZ.toFixed(1)}deg) scaleX(${tiltScale.toFixed(3)})`,
            opacity: Number((opacity * spec.opacity).toFixed(3)),
            offset: t,
          });
        }

        const anim = el.animate(keyframes, {
          duration: Math.round(durationMs),
          delay: Math.round(negativeDelay),
          iterations: Infinity,
          easing: 'linear',
        });
        activeAnims[idx] = anim;
      }
    });

    return () => {
      activeAnims.forEach((a) => a?.cancel());
    };
  }, [specs]);

  const petalNodes = specs.map((spec, idx) => (
    <div
      key={spec.id}
      ref={(el) => {
        petalRefs.current[idx] = el;
      }}
      className="absolute top-0 left-0 will-change-transform"
      style={{
        opacity: spec.opacity,
        backfaceVisibility: 'hidden',
        WebkitBackfaceVisibility: 'hidden',
      }}
    >
      <PetalGlyph
        primaryColor={spec.primary}
        secondaryColor={spec.secondary}
        size={spec.size}
        variant={spec.variant}
      />
    </div>
  ));

  if (mode === 'sticky') {
    return (
      <div
        className="sticky top-0 left-0 w-full h-0 pointer-events-none z-[24] overflow-visible"
        aria-hidden="true"
      >
        <div
          ref={layerRef}
          className="relative w-full overflow-hidden pointer-events-none"
          style={{
            height: `${stickyHeight}px`,
            contain: 'layout style size',
            transform: 'translateZ(0)',
          }}
        >
          {petalNodes}
        </div>
      </div>
    );
  }

  if (mode === 'absolute') {
    return (
      <div
        ref={layerRef}
        className="absolute inset-0 pointer-events-none overflow-hidden z-[24]"
        style={{ contain: 'layout style size', transform: 'translateZ(0)' }}
        aria-hidden="true"
      >
        {petalNodes}
      </div>
    );
  }

  const fixedLayer = (
    <div
      ref={layerRef}
      className="fixed inset-0 pointer-events-none overflow-hidden z-[24]"
      style={{
        contain: 'layout style size',
        transform: 'translateZ(0)',
        backfaceVisibility: 'hidden',
        WebkitBackfaceVisibility: 'hidden',
      }}
      aria-hidden="true"
    >
      {petalNodes}
    </div>
  );

  if (typeof document !== 'undefined') {
    return createPortal(fixedLayer, document.body);
  }

  return fixedLayer;
};

/** Subtle animated floating botanical petals or champagne sparkles overlay */
export const FloatingAmbientParticles: React.FC<{
  color: string;
  accentColor?: string;
  preset: AnimationPreset;
  motif: OrnamentMotif;
  hideButterflies?: boolean;
}> = ({ color, accentColor, preset, motif, hideButterflies = false }) => {
  if (preset === 'minimal-clean' || motif === 'minimal-line') {
    return null;
  }

  if (motif === 'botanical-petals' && hideButterflies) {
    return null;
  }

  if (motif === 'garden-butterfly' && !hideButterflies) {
    return <ButterflyGardenOverlay color={color} secondaryColor={accentColor || '#F7E7C6'} />;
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

interface FloralCornerAsset {
  src: string;
  flipBaseX?: boolean;
}

const FLORAL_CORNER_ASSETS: Partial<Record<OrnamentMotif, FloralCornerAsset>> = {
  'blush-petals': { src: GENERATED_ASSETS.floralBlushPeonyCorner },
  'garden-butterfly': { src: GENERATED_ASSETS.floralWisteriaGardenCorner },
  'olive-botanical': { src: GENERATED_ASSETS.floralOliveBotanicalCorner },
  'botanical-petals': { src: GENERATED_ASSETS.floralOliveBotanicalCorner },
  'rustic-wreath': { src: GENERATED_ASSETS.floralOliveBotanicalCorner },
  // watercolorCornerRose apex sits in the top-right corner naturally, so flip X to normalize to top-left
  'white-roses': { src: GENERATED_ASSETS.watercolorCornerRose, flipBaseX: true },
};

export function isFloralPngMotif(motif: OrnamentMotif): boolean {
  return Boolean(FLORAL_CORNER_ASSETS[motif]);
}

export const CornerOrnament: React.FC<{
  motif: OrnamentMotif;
  color: string;
  position: 'top-left' | 'top-right' | 'bottom-left' | 'bottom-right';
  compact?: boolean;
  subtle?: boolean;
}> = ({ motif, color, position, compact = false, subtle = false }) => {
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

  const floralAsset = FLORAL_CORNER_ASSETS[motif];
  if (floralAsset) {
    const flushPosClass =
      position === 'top-left'
        ? '-top-1 -left-1'
        : position === 'top-right'
          ? '-top-1 -right-1'
          : position === 'bottom-left'
            ? '-bottom-1 -left-1'
            : '-bottom-1 -right-1';
    const sizeClass = compact
      ? 'w-[70px] h-[70px]'
      : subtle
        ? 'w-24 h-24 sm:w-28 sm:h-28 opacity-90'
        : 'w-28 h-28 sm:w-36 sm:h-36';
    return (
      <div
        className={`pointer-events-none select-none absolute ${flushPosClass} ${rotationClass} z-[2]`}
        aria-hidden="true"
      >
        <div className={compact ? '' : swayClass} style={originStyle}>
          <img
            src={floralAsset.src}
            alt=""
            aria-hidden="true"
            referrerPolicy="no-referrer"
            loading={compact ? 'lazy' : 'eager'}
            decoding="async"
            className={`${sizeClass} object-contain object-left-top ${
              compact ? '' : 'drop-shadow-[0_4px_10px_rgba(32,24,18,0.14)]'
            } ${floralAsset.flipBaseX ? 'scale-x-[-1]' : ''}`}
          />
        </div>
      </div>
    );
  }

  // Fallback delicate SVG floral corner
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
