import { MarketplacePlatform, TemplateConfig } from '../types';

export type AutoVideoAspect = '9:16' | '1:1';
export type AutoVideoBackdrop = 'theme' | 'obsidian' | 'ivory';

export type RevealAnimKind = 'up' | 'zoom' | 'left' | 'right';

export interface VideoRevealBand {
  /** Logical Y start measured in the same coordinate space as captureHeight */
  y: number;
  /** Logical height measured in the same coordinate space as captureHeight */
  h: number;
  /** Normalized background color painted cleanly behind the band while it fades in */
  bgColor?: string;
  /** Reveal entrance style */
  kind: RevealAnimKind;
}

export interface AutoVideoRenderResult {
  blob: Blob;
  url: string;
  ext: 'mp4' | 'webm';
  mimeType: string;
  width: number;
  height: number;
  durationSec: number;
}

export interface AutoVideoRenderParams {
  template: TemplateConfig;
  platform: MarketplacePlatform;
  coverImg: HTMLImageElement | null;
  scrollImg: HTMLImageElement | null;
  /** Logical capture width matching revealBands coordinates (default 390) */
  captureLogicalWidth?: number;
  /** Real measured sections from the template DOM to animate in as scroll progresses */
  revealBands?: VideoRevealBand[];
  aspect: AutoVideoAspect;
  backdrop: AutoVideoBackdrop;
  durationSec: number;
  storeName: string;
  priceLabel: string;
  showPriceBadge: boolean;
  onProgress?: (pct: number, label: string) => void;
  shouldCancel?: () => boolean;
}

interface AmbientParticle {
  x: number;
  y: number;
  r: number;
  speedY: number;
  driftAmp: number;
  driftFreq: number;
  phase: number;
  alpha: number;
  kind: 'petal' | 'spark';
  rot: number;
  rotSpeed: number;
}

function drawRoundedRectPath(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number
) {
  const radius = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + radius, y);
  ctx.arcTo(x + w, y, x + w, y + h, radius);
  ctx.arcTo(x + w, y + h, x, y + h, radius);
  ctx.arcTo(x, y + h, x, y, radius);
  ctx.arcTo(x, y, x + w, y, radius);
  ctx.closePath();
}

function easeOutCubic(t: number): number {
  const c = Math.max(0, Math.min(1, t));
  return 1 - Math.pow(1 - c, 3);
}

function easeOutBackSoft(t: number): number {
  const c = Math.max(0, Math.min(1, t));
  const c1 = 1.25;
  const c3 = c1 + 1;
  return 1 + c3 * Math.pow(c - 1, 3) + c1 * Math.pow(c - 1, 2);
}

function easeInOutCruise(t: number): number {
  const clamped = Math.max(0, Math.min(1, t));
  const ramp = 0.14;
  if (clamped < ramp) {
    return (clamped * clamped) / (2 * ramp * (1 - ramp));
  }
  if (clamped <= 1 - ramp) {
    return (clamped - ramp / 2) / (1 - ramp);
  }
  const u = 1 - clamped;
  return 1 - (u * u) / (2 * ramp * (1 - ramp));
}

function seededRand(seed: number): () => number {
  let s = seed % 2147483647;
  if (s <= 0) s += 2147483646;
  return () => {
    s = (s * 16807) % 2147483647;
    return (s - 1) / 2147483646;
  };
}

function createAmbientParticles(count: number, seed: number): AmbientParticle[] {
  const rand = seededRand(seed);
  const items: AmbientParticle[] = [];
  for (let i = 0; i < count; i++) {
    items.push({
      x: rand(),
      y: rand(),
      r: 2.5 + rand() * 5.5,
      speedY: 0.018 + rand() * 0.032,
      driftAmp: 0.012 + rand() * 0.025,
      driftFreq: 0.6 + rand() * 1.4,
      phase: rand() * Math.PI * 2,
      alpha: 0.18 + rand() * 0.34,
      kind: i % 3 === 0 ? 'petal' : 'spark',
      rot: rand() * Math.PI * 2,
      rotSpeed: (rand() - 0.5) * 1.2,
    });
  }
  return items;
}

function pickSupportedRecorderMime(): { mime: string; ext: 'mp4' | 'webm' } {
  const candidates: Array<{ mime: string; ext: 'mp4' | 'webm' }> = [
    { mime: 'video/mp4;codecs=avc1', ext: 'mp4' },
    { mime: 'video/mp4', ext: 'mp4' },
    { mime: 'video/webm;codecs=vp9', ext: 'webm' },
    { mime: 'video/webm;codecs=vp8', ext: 'webm' },
    { mime: 'video/webm', ext: 'webm' },
  ];
  for (const c of candidates) {
    try {
      if (typeof MediaRecorder !== 'undefined' && MediaRecorder.isTypeSupported(c.mime)) {
        return c;
      }
    } catch {
      // Ignore browser codec probe quirks
    }
  }
  return { mime: 'video/webm', ext: 'webm' };
}

export function supportsAutoCanvasVideo(): boolean {
  if (typeof window === 'undefined' || typeof MediaRecorder === 'undefined') return false;
  const testCanvas = document.createElement('canvas');
  return typeof testCanvas.captureStream === 'function';
}

export async function loadHtmlImage(src: string | null | undefined): Promise<HTMLImageElement | null> {
  if (!src) return null;
  return new Promise((resolve) => {
    const img = new Image();
    if (/^https?:\/\//i.test(src) && !src.startsWith(window.location.origin)) {
      img.crossOrigin = 'anonymous';
    }
    const timer = window.setTimeout(() => resolve(null), 5000);
    img.onload = () => {
      window.clearTimeout(timer);
      resolve(img);
    };
    img.onerror = () => {
      window.clearTimeout(timer);
      resolve(null);
    };
    img.src = src;
  });
}

function getBackdropPalette(template: TemplateConfig, backdrop: AutoVideoBackdrop) {
  if (backdrop === 'obsidian') {
    return {
      bgTop: '#241F1A',
      bgMid: '#151311',
      bgBottom: '#0B0A09',
      glow: 'rgba(223, 186, 116, 0.28)',
      particleColor: '#E9CA8A',
      text: '#FAF5EC',
      muted: '#C8BEB2',
      accent: '#DFBA74',
      cardBg: 'rgba(255,255,255,0.09)',
      cardBorder: 'rgba(223,186,116,0.35)',
      isDark: true,
    };
  }
  if (backdrop === 'ivory') {
    return {
      bgTop: '#FFFDF9',
      bgMid: '#F4EDE2',
      bgBottom: '#E7DCCB',
      glow: 'rgba(184, 137, 74, 0.18)',
      particleColor: '#C59A5A',
      text: '#1E1B18',
      muted: '#665C52',
      accent: '#9A7136',
      cardBg: '#FFFFFF',
      cardBorder: 'rgba(154,113,54,0.28)',
      isDark: false,
    };
  }
  const isDark = template.theme.isDark;
  return {
    bgTop: template.theme.surface || (isDark ? '#241F1B' : '#FFFFFF'),
    bgMid: template.theme.background || (isDark ? '#181412' : '#F8F4EC'),
    bgBottom: isDark ? '#0D0B0A' : template.theme.border || '#E7DDD0',
    glow: isDark ? 'rgba(223,186,116,0.22)' : 'rgba(166,124,61,0.16)',
    particleColor: isDark
      ? template.theme.accent || '#DFBA74'
      : template.theme.primary || '#B8894A',
    text: template.theme.text || (isDark ? '#FAF5EC' : '#1E1B18'),
    muted: template.theme.mutedText || (isDark ? '#C8BEB2' : '#635A51'),
    accent: isDark
      ? template.theme.accent || '#DFBA74'
      : template.theme.primary || '#8E652B',
    cardBg: isDark ? 'rgba(255,255,255,0.1)' : 'rgba(255,255,255,0.92)',
    cardBorder: isDark ? 'rgba(255,255,255,0.22)' : 'rgba(30,27,24,0.14)',
    isDark,
  };
}

/**
 * Renders a smooth, animated promo video directly via Canvas captureStream() + MediaRecorder:
 * - Zero browser screen-share popup (works cleanly on mobile & desktop, never captures browser UI).
 * - Preserves true 390px mobile layout screenshots.
 * - Dynamically animates real template section bands (fade/slide/zoom reveal), cover Ken Burns zoom,
 *   animated tap ripple before opening, floating themed particles, light sheen sweep, and smooth CTA shimmer.
 */
export async function renderAutoTemplateVideo(
  params: AutoVideoRenderParams
): Promise<AutoVideoRenderResult> {
  const {
    template,
    platform,
    coverImg,
    scrollImg,
    captureLogicalWidth = 390,
    revealBands = [],
    aspect,
    backdrop,
    durationSec,
    storeName,
    priceLabel,
    showPriceBadge,
    onProgress,
    shouldCancel,
  } = params;

  if (!supportsAutoCanvasVideo()) {
    throw new Error(
      'Browser ini belum mendukung perekaman video otomatis. Gunakan browser Chrome/Edge terbaru.'
    );
  }

  const width = aspect === '9:16' ? 720 : 1080;
  const height = aspect === '9:16' ? 1280 : 1080;
  const fps = 30;
  const totalSec = Math.max(10, Math.min(60, durationSec));
  const totalMs = totalSec * 1000;

  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Canvas 2D tidak tersedia.');

  const pal = getBackdropPalette(template, backdrop);
  const marketColor = platform === 'shopee' ? '#EE4D2D' : '#03AC0E';
  const themeBg = template.theme.background || '#FFFFFF';

  // Deterministic ambient floating particles so studio & screen always feel alive at 30fps
  const seedBase = template.id.split('').reduce((acc, ch) => acc + ch.charCodeAt(0), 17);
  const studioParticles = createAmbientParticles(22, seedBase);
  const screenParticles = createAmbientParticles(14, seedBase + 109);

  // Track when each real section band should begin animating (supports smooth stagger delays)
  const bandStartSec = new Map<number, number>();
  let lastAssignedStartSec = -99;
  const orderedBands = [...revealBands].sort((a, b) => a.y - b.y);

  // Compute phone geometry cleanly per aspect ratio
  const phoneW = aspect === '9:16' ? 464 : 446;
  const phoneH = aspect === '9:16' ? 892 : 856;
  const basePhoneX = aspect === '9:16' ? Math.round((width - phoneW) / 2) : 96;
  const basePhoneY = aspect === '9:16' ? 186 : Math.round((height - phoneH) / 2);
  const bezel = aspect === '9:16' ? 14 : 13;
  const outerR = 48;
  const innerR = 36;

  const drawParticles = (
    particles: AmbientParticle[],
    bx: number,
    by: number,
    bw: number,
    bh: number,
    elapsedSec: number,
    color: string,
    alphaScale = 1,
    direction: 'down' | 'up' = 'up'
  ) => {
    ctx.save();
    for (const p of particles) {
      const travel = p.speedY * elapsedSec;
      const ny =
        direction === 'down' ? (p.y + travel) % 1 : ((p.y - travel) % 1 + 1) % 1;
      const nx =
        p.x + Math.sin(elapsedSec * p.driftFreq + p.phase) * p.driftAmp;
      const px = bx + nx * bw;
      const py = by + ny * bh;
      const twinkle = 0.65 + 0.35 * Math.sin(elapsedSec * 2.2 + p.phase);

      ctx.save();
      ctx.globalAlpha = p.alpha * twinkle * alphaScale;
      ctx.fillStyle = color;
      ctx.translate(px, py);
      if (p.kind === 'petal') {
        ctx.rotate(p.rot + elapsedSec * p.rotSpeed);
        ctx.beginPath();
        ctx.ellipse(0, 0, p.r * 1.3, p.r * 0.65, 0, 0, Math.PI * 2);
        ctx.fill();
      } else {
        ctx.beginPath();
        ctx.arc(0, 0, p.r * 0.55, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }
    ctx.restore();
  };

  const drawFrame = (progress01: number, elapsedSec: number) => {
    // Subtle entrance animation for phone frame & text (0 → 0.9s)
    const enterT = easeOutBackSoft(Math.min(1, elapsedSec / 0.95));
    const floatY = Math.sin(elapsedSec * 0.9) * 3.5;
    const phoneY = basePhoneY + (1 - enterT) * 52 + floatY;
    const phoneX = basePhoneX;
    const sx = phoneX + bezel;
    const sy = phoneY + bezel;
    const sw = phoneW - bezel * 2;
    const sh = phoneH - bezel * 2;
    const cx = phoneX + phoneW / 2;

    // 1. Animated Background gradient + drifting warm ambient glow
    const bgGrad = ctx.createLinearGradient(0, 0, 0, height);
    bgGrad.addColorStop(0, pal.bgTop);
    bgGrad.addColorStop(0.55, pal.bgMid);
    bgGrad.addColorStop(1, pal.bgBottom);
    ctx.fillStyle = bgGrad;
    ctx.fillRect(0, 0, width, height);

    const glowX = width * (0.5 + 0.12 * Math.sin(elapsedSec * 0.45));
    const glowY = height * (0.36 + 0.08 * Math.cos(elapsedSec * 0.38));
    const glow = ctx.createRadialGradient(
      glowX,
      glowY,
      40,
      width * 0.5,
      height * 0.48,
      Math.max(width, height) * 0.7
    );
    glow.addColorStop(0, pal.glow);
    glow.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = glow;
    ctx.fillRect(0, 0, width, height);

    // Floating studio bokeh/petals behind phone bezel
    drawParticles(studioParticles, 28, 28, width - 56, height - 56, elapsedSec, pal.particleColor, 0.9, 'up');

    // Subtle decorative frame border
    ctx.strokeStyle = pal.cardBorder;
    ctx.lineWidth = 2;
    drawRoundedRectPath(ctx, 28, 28, width - 56, height - 56, 30);
    ctx.stroke();

    const headerAlpha = easeOutCubic(Math.min(1, elapsedSec / 0.65));
    const headerLift = (1 - headerAlpha) * 16;

    if (aspect === '9:16') {
      ctx.save();
      ctx.globalAlpha = headerAlpha;
      ctx.textAlign = 'center';
      ctx.fillStyle = pal.accent;
      ctx.font = '700 20px system-ui, -apple-system, sans-serif';
      ctx.fillText('UNDANGAN PERNIKAHAN DIGITAL', width / 2, 92 + headerLift);

      ctx.fillStyle = pal.text;
      ctx.font = '700 42px Georgia, serif';
      ctx.fillText(template.name, width / 2, 144 + headerLift, width - 100);
      ctx.restore();
    } else {
      const rx = 598;
      const rw = width - rx - 72;
      ctx.save();
      ctx.globalAlpha = headerAlpha;

      ctx.fillStyle = pal.accent;
      ctx.font = '700 18px system-ui, -apple-system, sans-serif';
      ctx.fillText('VIDEO PREVIEW TEMA', rx, 240 + headerLift, rw);

      ctx.fillStyle = pal.text;
      ctx.font = '700 48px Georgia, serif';
      ctx.fillText(template.name, rx, 304 + headerLift, rw);

      const lines = [
        'Tampilan Asli Undangan',
        'Animasi Reveal Halus',
        'Musik Auto-Play & RSVP',
        'Amplop Digital & Maps',
        'Unlimited Nama Tamu',
      ];
      ctx.font = '500 23px system-ui, -apple-system, sans-serif';
      lines.forEach((ln, idx) => {
        const lineT = easeOutCubic(Math.min(1, Math.max(0, (elapsedSec - 0.15 - idx * 0.12) / 0.5)));
        ctx.save();
        ctx.globalAlpha = lineT;
        const dx = (1 - lineT) * 18;
        ctx.fillStyle = pal.accent;
        ctx.fillText('-', rx + dx, 392 + idx * 52);
        ctx.fillStyle = pal.text;
        ctx.fillText(ln, rx + 24 + dx, 392 + idx * 52, rw - 24);
        ctx.restore();
      });

      if (showPriceBadge) {
        const pulse = 1 + 0.012 * Math.sin(elapsedSec * 2.6);
        const cardW = rw;
        const cardH = 134;
        const cardCx = rx + cardW / 2;
        const cardCy = 690 + cardH / 2;
        ctx.save();
        ctx.translate(cardCx, cardCy);
        ctx.scale(pulse, pulse);
        ctx.translate(-cardCx, -cardCy);
        ctx.fillStyle = pal.cardBg;
        drawRoundedRectPath(ctx, rx, 690, cardW, cardH, 24);
        ctx.fill();
        ctx.strokeStyle = pal.cardBorder;
        ctx.lineWidth = 2;
        ctx.stroke();

        ctx.fillStyle = pal.muted;
        ctx.font = '600 18px system-ui, -apple-system, sans-serif';
        ctx.fillText('MULAI DARI', rx + 26, 732);

        ctx.fillStyle = pal.accent;
        ctx.font = '800 48px system-ui, -apple-system, sans-serif';
        ctx.fillText(priceLabel, rx + 26, 792, rw - 52);
        ctx.restore();
      }

      ctx.fillStyle = pal.muted;
      ctx.font = '600 20px system-ui, -apple-system, sans-serif';
      ctx.fillText(storeName || 'e-Moment Official', rx, 892, rw);
      ctx.restore();
    }

    // 2. Smartphone metallic shadow & bezel
    ctx.save();
    ctx.shadowColor = pal.isDark ? 'rgba(0,0,0,0.55)' : 'rgba(20,18,15,0.24)';
    ctx.shadowBlur = 44;
    ctx.shadowOffsetY = 22;
    ctx.fillStyle = '#181614';
    drawRoundedRectPath(ctx, phoneX, phoneY, phoneW, phoneH, outerR);
    ctx.fill();
    ctx.restore();

    ctx.strokeStyle = 'rgba(255,255,255,0.22)';
    ctx.lineWidth = 1.5;
    drawRoundedRectPath(ctx, phoneX + 1, phoneY + 1, phoneW - 2, phoneH - 2, outerR);
    ctx.stroke();

    // 3. Phone Screen Content with REAL per-section entrance animations
    ctx.save();
    drawRoundedRectPath(ctx, sx, sy, sw, sh, innerR);
    ctx.clip();

    ctx.fillStyle = themeBg;
    ctx.fillRect(sx, sy, sw, sh);

    const drawFitTop = (img: HTMLImageElement, alpha = 1, zoom = 1) => {
      ctx.save();
      ctx.globalAlpha = alpha;
      const scale = Math.max(sw / img.width, sh / img.height) * zoom;
      const dw = img.width * scale;
      const dh = img.height * scale;
      const dx = sx + (sw - dw) / 2;
      const dy = sy - (dh - sh) * 0.14;
      ctx.drawImage(img, dx, dy, dw, dh);
      ctx.restore();
    };

    const drawAnimatedScrollStrip = (
      img: HTMLImageElement,
      scrollT: number,
      alpha = 1,
      liftPx = 0
    ) => {
      ctx.save();
      ctx.globalAlpha = alpha;

      const screenScale = sw / img.width;
      const scaledH = img.height * screenScale;
      const maxOffset = Math.max(0, scaledH - sh);
      const offsetY = Math.max(0, Math.min(maxOffset, maxOffset * scrollT));

      // Draw base full scroll strip
      if (scaledH <= sh) {
        drawFitTop(img, alpha, 1);
      } else {
        ctx.drawImage(img, sx, sy - offsetY + liftPx, sw, scaledH);
      }

      // Apply live section-by-section entrance animations (fade + slide/zoom) as each band enters the phone viewport
      if (orderedBands.length > 0 && scaledH > sh) {
        const logicalToImgRatio = img.width / Math.max(1, captureLogicalWidth);
        const logicalToScreen = sw / Math.max(1, captureLogicalWidth);

        orderedBands.forEach((band, idx) => {
          const bandTopScreen = band.y * logicalToScreen - offsetY + liftPx;
          const bandHScreen = band.h * logicalToScreen;
          const bandBotScreen = bandTopScreen + bandHScreen;

          // Skip bands completely off-screen
          if (bandBotScreen < -20 || bandTopScreen > sh + 40) return;

          // Trigger slightly inside the lower viewport so the viewer watches the animation enter clearly
          const triggerY = sh * 0.94;
          if (bandTopScreen <= triggerY && !bandStartSec.has(idx)) {
            // Add an intentional stagger beat (0.2s base delay, +0.28s spacing when multiple bands enter together)
            const naturalStart = elapsedSec + 0.18;
            const staggeredStart = Math.max(naturalStart, lastAssignedStartSec + 0.34);
            // Clamp so animations always finish gracefully before the final hold frame
            const maxStart = Math.max(0, totalSec * 0.88 - 1.15);
            const assigned = Math.min(staggeredStart, maxStart);
            bandStartSec.set(idx, assigned);
            lastAssignedStartSec = assigned;
          }

          const startAt = bandStartSec.get(idx);
          const animDuration = 1.3;
          let timeT =
            startAt === undefined ? 0 : Math.max(0, Math.min(1, (elapsedSec - startAt) / animDuration));

          // Safety guarantee: smoothly complete any lingering bands near the end of the video
          if (progress01 >= 0.86) {
            const catchUp = Math.min(1, (progress01 - 0.86) / 0.08);
            timeT = Math.max(timeT, catchUp);
          }

          // Once fully animated in, leave raw pixels untouched for crispest sharpness
          if (timeT >= 1) return;

          // Smooth gentle deceleration curve so entrance feels noticeably unhurried & cinematic
          const eased = 1 - Math.pow(1 - timeT, 2.6);
          const destY = sy + bandTopScreen;

          // Cover the un-animated underlying slot cleanly with the band's real background color
          ctx.save();
          ctx.fillStyle = band.bgColor || themeBg;
          ctx.fillRect(sx, destY, sw, bandHScreen + 1);

          if (eased > 0.01) {
            const srcY = Math.max(0, band.y * logicalToImgRatio);
            const srcH = Math.min(img.height - srcY, band.h * logicalToImgRatio);
            if (srcH > 2) {
              ctx.globalAlpha = alpha * Math.min(1, eased * 1.08);
              let dx = 0;
              let dy = 0;
              let scaleAmt = 1;
              if (band.kind === 'up') {
                dy = (1 - eased) * 54;
              } else if (band.kind === 'left') {
                dx = -(1 - eased) * 46;
                dy = (1 - eased) * 14;
              } else if (band.kind === 'right') {
                dx = (1 - eased) * 46;
                dy = (1 - eased) * 14;
              } else {
                scaleAmt = 0.9 + 0.1 * eased;
                dy = (1 - eased) * 26;
              }

              const bCx = sx + sw / 2 + dx;
              const bCy = destY + bandHScreen / 2 + dy;
              ctx.translate(bCx, bCy);
              ctx.scale(scaleAmt, scaleAmt);
              ctx.drawImage(
                img,
                0,
                srcY,
                img.width,
                srcH,
                -sw / 2,
                -bandHScreen / 2,
                sw,
                bandHScreen
              );
            }
          }
          ctx.restore();
        });
      }

      ctx.restore();
    };

    const activeScroll = scrollImg || coverImg;
    const activeCover = coverImg || scrollImg;

    // Cover intro timing scales smoothly for 10–60s videos with a more unhurried lift transition
    const coverEnd = Math.min(0.24, 4.5 / totalSec);
    const fadeEnd = Math.min(0.35, coverEnd + Math.min(0.11, 1.35 / totalSec));
    const scrollEnd = 0.92;

    if (activeCover && activeScroll && activeCover !== activeScroll) {
      if (progress01 < coverEnd) {
        const introT = progress01 / Math.max(0.01, coverEnd);
        const gentleZoom = 1 + 0.065 * easeInOutCruise(introT);
        drawFitTop(activeCover, 1, gentleZoom);

        // Animated tap ripple ring right before cover opens (simulates clicking "Buka Undangan")
        if (introT > 0.58) {
          const tapT = (introT - 0.58) / 0.42;
          const tapX = cx;
          const tapY = sy + sh * 0.78;
          ctx.save();
          ctx.strokeStyle = pal.accent;
          ctx.lineWidth = 3;
          ctx.globalAlpha = (1 - tapT) * 0.88;
          ctx.beginPath();
          ctx.arc(tapX, tapY, 14 + tapT * 58, 0, Math.PI * 2);
          ctx.stroke();

          ctx.fillStyle = '#FFFFFF';
          ctx.globalAlpha = (1 - tapT) * 0.52;
          ctx.beginPath();
          ctx.arc(tapX, tapY, 10 + tapT * 10, 0, Math.PI * 2);
          ctx.fill();
          ctx.restore();
        }
      } else if (progress01 < fadeEnd) {
        const fade = (progress01 - coverEnd) / Math.max(0.01, fadeEnd - coverEnd);
        const easedFade = easeOutCubic(fade);
        drawFitTop(activeCover, 1 - easedFade * 0.25, 1.065 + 0.035 * easedFade);
        drawAnimatedScrollStrip(activeScroll, 0, easedFade, Math.round((1 - easedFade) * 64));
      } else {
        const scrollRaw = Math.min(1, Math.max(0, (progress01 - fadeEnd) / (scrollEnd - fadeEnd)));
        const eased = easeInOutCruise(scrollRaw);
        drawAnimatedScrollStrip(activeScroll, eased, 1, 0);
      }
    } else if (activeScroll) {
      const scrollRaw = Math.min(1, Math.max(0, (progress01 - 0.08) / 0.84));
      drawAnimatedScrollStrip(activeScroll, easeInOutCruise(scrollRaw), 1, 0);
    }

    // Subtle floating petals / gold motes drifting inside the invitation screen (30fps live feel)
    drawParticles(screenParticles, sx, sy, sw, sh, elapsedSec, pal.particleColor, 0.52, 'down');

    // Moving diagonal glass sheen sweep every ~6.5 seconds
    const sheenCycle = (elapsedSec % 6.5) / 2.2;
    if (sheenCycle >= 0 && sheenCycle <= 1) {
      const sheenX = sx - sw * 0.5 + sheenCycle * sw * 2;
      const sheenGrad = ctx.createLinearGradient(sheenX - 60, sy, sheenX + 90, sy + sh * 0.75);
      sheenGrad.addColorStop(0, 'rgba(255,255,255,0)');
      sheenGrad.addColorStop(0.5, 'rgba(255,255,255,0.11)');
      sheenGrad.addColorStop(1, 'rgba(255,255,255,0)');
      ctx.fillStyle = sheenGrad;
      ctx.fillRect(sx, sy, sw, sh);
    }

    ctx.restore();

    // Slim top speaker pill
    ctx.fillStyle = 'rgba(15,13,12,0.84)';
    drawRoundedRectPath(ctx, cx - 44, sy + 7, 88, 15, 8);
    ctx.fill();

    // 4. Bottom animated CTA pill & label for 9:16
    if (aspect === '9:16') {
      ctx.textAlign = 'center';
      if (showPriceBadge) {
        const pillPulse = 1 + 0.02 * Math.sin(elapsedSec * 2.8);
        const pillW = 360;
        const pillH = 62;
        const pillX = (width - pillW) / 2;
        const pillY = 1114;
        const pillCx = width / 2;
        const pillCy = pillY + pillH / 2;

        ctx.save();
        ctx.translate(pillCx, pillCy);
        ctx.scale(pillPulse, pillPulse);
        ctx.translate(-pillCx, -pillCy);

        ctx.shadowColor = 'rgba(0,0,0,0.22)';
        ctx.shadowBlur = 16;
        ctx.shadowOffsetY = 6;
        ctx.fillStyle = marketColor;
        drawRoundedRectPath(ctx, pillX, pillY, pillW, pillH, 31);
        ctx.fill();
        ctx.shadowColor = 'transparent';

        ctx.fillStyle = '#FFFFFF';
        ctx.font = '800 28px system-ui, -apple-system, sans-serif';
        ctx.textBaseline = 'middle';
        ctx.fillText(`Mulai ${priceLabel}`, width / 2, pillCy);
        ctx.textBaseline = 'alphabetic';
        ctx.restore();
      }

      ctx.fillStyle = pal.muted;
      ctx.font = '600 22px system-ui, -apple-system, sans-serif';
      ctx.fillText(
        `${storeName || 'e-Moment Official'}  ·  Siap Sebar Tanpa Ongkir`,
        width / 2,
        1214,
        width - 100
      );
      ctx.textAlign = 'left';
    }

    // Subtle bottom playback progress hairline inside outer frame
    const barX = 64;
    const barW = width - 128;
    const barY = height - 42;
    ctx.fillStyle = pal.isDark ? 'rgba(255,255,255,0.12)' : 'rgba(0,0,0,0.08)';
    drawRoundedRectPath(ctx, barX, barY, barW, 4, 2);
    ctx.fill();
    ctx.fillStyle = pal.accent;
    drawRoundedRectPath(ctx, barX, barY, Math.max(8, barW * progress01), 4, 2);
    ctx.fill();
  };

  // Paint frame 0 before starting recorder
  drawFrame(0, 0);

  const stream = canvas.captureStream(fps);
  const chosen = pickSupportedRecorderMime();
  let recorder: MediaRecorder;
  try {
    recorder = new MediaRecorder(stream, {
      mimeType: chosen.mime,
      videoBitsPerSecond: aspect === '9:16' ? 3_800_000 : 4_200_000,
    });
  } catch {
    recorder = new MediaRecorder(stream);
  }

  const chunks: Blob[] = [];
  recorder.ondataavailable = (ev) => {
    if (ev.data && ev.data.size > 0) chunks.push(ev.data);
  };

  const stopped = new Promise<Blob>((resolve, reject) => {
    recorder.onstop = () => {
      const mimeType = recorder.mimeType || chosen.mime;
      resolve(new Blob(chunks, { type: mimeType }));
    };
    recorder.onerror = () => {
      reject(new Error('Terjadi kendala saat merekam video otomatis.'));
    };
  });

  recorder.start(250);
  const startTime = performance.now();

  await new Promise<void>((resolve, reject) => {
    const tick = (now: number) => {
      if (shouldCancel?.()) {
        try {
          if (recorder.state !== 'inactive') recorder.stop();
        } catch {
          // ignore
        }
        stream.getTracks().forEach((t) => t.stop());
        reject(new Error('CANCELLED'));
        return;
      }

      const elapsed = now - startTime;
      const elapsedSec = elapsed / 1000;
      const p = Math.min(1, elapsed / totalMs);
      drawFrame(p, elapsedSec);
      onProgress?.(
        Math.round(p * 100),
        p < 0.2 ? 'Merekam animasi sampul & transisi buka...' : 'Merekam animasi scroll & reveal tiap bagian...'
      );

      if (p < 1) {
        window.requestAnimationFrame(tick);
      } else {
        window.setTimeout(() => {
          try {
            if (recorder.state !== 'inactive') recorder.stop();
          } catch {
            // ignore
          }
          stream.getTracks().forEach((t) => t.stop());
          resolve();
        }, 120);
      }
    };
    window.requestAnimationFrame(tick);
  });

  const blob = await stopped;
  const finalMime = blob.type || chosen.mime;
  const ext: 'mp4' | 'webm' = finalMime.toLowerCase().includes('mp4') ? 'mp4' : 'webm';
  const url = URL.createObjectURL(blob);

  return {
    blob,
    url,
    ext,
    mimeType: finalMime,
    width,
    height,
    durationSec: totalSec,
  };
}
