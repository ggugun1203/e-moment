import { MarketplacePlatform, TemplateConfig } from '../types';

export type AutoVideoAspect = '9:16' | '1:1';
export type AutoVideoBackdrop = 'theme' | 'obsidian' | 'ivory';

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
  aspect: AutoVideoAspect;
  backdrop: AutoVideoBackdrop;
  durationSec: number;
  storeName: string;
  priceLabel: string;
  showPriceBadge: boolean;
  onProgress?: (pct: number, label: string) => void;
  shouldCancel?: () => boolean;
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

function easeInOutCruise(t: number): number {
  const clamped = Math.max(0, Math.min(1, t));
  const ramp = 0.16;
  if (clamped < ramp) {
    return (clamped * clamped) / (2 * ramp * (1 - ramp));
  }
  if (clamped <= 1 - ramp) {
    return (clamped - ramp / 2) / (1 - ramp);
  }
  const u = 1 - clamped;
  return 1 - (u * u) / (2 * ramp * (1 - ramp));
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
      glow: 'rgba(223, 186, 116, 0.24)',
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
      glow: 'rgba(184, 137, 74, 0.16)',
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
    glow: isDark ? 'rgba(223,186,116,0.18)' : 'rgba(166,124,61,0.14)',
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
 * Renders a smooth, clean promo video directly from captured screenshots of the
 * selected template via Canvas captureStream() + MediaRecorder.
 * No browser screen-share popup required.
 */
export async function renderAutoTemplateVideo(
  params: AutoVideoRenderParams
): Promise<AutoVideoRenderResult> {
  const {
    template,
    platform,
    coverImg,
    scrollImg,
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
      'Browser ini belum mendukung perekaman video otomatis. Silakan gunakan tombol Mode Showcase / Rekam Layar Manual.'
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

  // Compute phone geometry cleanly per aspect ratio
  const phoneW = aspect === '9:16' ? 464 : 446;
  const phoneH = aspect === '9:16' ? 892 : 856;
  const phoneX =
    aspect === '9:16' ? Math.round((width - phoneW) / 2) : 96;
  const phoneY =
    aspect === '9:16' ? 186 : Math.round((height - phoneH) / 2);
  const bezel = aspect === '9:16' ? 14 : 13;
  const outerR = 48;
  const innerR = 36;
  const sx = phoneX + bezel;
  const sy = phoneY + bezel;
  const sw = phoneW - bezel * 2;
  const sh = phoneH - bezel * 2;
  const cx = phoneX + phoneW / 2;

  const drawFrame = (progress01: number) => {
    // 1. Background gradient
    const bgGrad = ctx.createLinearGradient(0, 0, 0, height);
    bgGrad.addColorStop(0, pal.bgTop);
    bgGrad.addColorStop(0.55, pal.bgMid);
    bgGrad.addColorStop(1, pal.bgBottom);
    ctx.fillStyle = bgGrad;
    ctx.fillRect(0, 0, width, height);

    const glow = ctx.createRadialGradient(
      width * 0.5,
      height * 0.36,
      40,
      width * 0.5,
      height * 0.48,
      Math.max(width, height) * 0.65
    );
    glow.addColorStop(0, pal.glow);
    glow.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = glow;
    ctx.fillRect(0, 0, width, height);

    // Subtle decorative frame border
    ctx.strokeStyle = pal.cardBorder;
    ctx.lineWidth = 2;
    drawRoundedRectPath(ctx, 28, 28, width - 56, height - 56, 30);
    ctx.stroke();

    if (aspect === '9:16') {
      // Top header centered
      ctx.textAlign = 'center';
      ctx.fillStyle = pal.accent;
      ctx.font = '700 20px system-ui, -apple-system, sans-serif';
      ctx.fillText('UNDANGAN PERNIKAHAN DIGITAL', width / 2, 92);

      ctx.fillStyle = pal.text;
      ctx.font = '700 42px Georgia, serif';
      ctx.fillText(template.name, width / 2, 144, width - 100);
      ctx.textAlign = 'left';
    } else {
      // 1:1 right-column editorial panel
      const rx = 598;
      const rw = width - rx - 72;

      ctx.fillStyle = pal.accent;
      ctx.font = '700 18px system-ui, -apple-system, sans-serif';
      ctx.fillText('VIDEO PREVIEW TEMA', rx, 240, rw);

      ctx.fillStyle = pal.text;
      ctx.font = '700 48px Georgia, serif';
      ctx.fillText(template.name, rx, 304, rw);

      ctx.fillStyle = pal.muted;
      ctx.font = '500 23px system-ui, -apple-system, sans-serif';
      const lines = [
        'Tampilan Asli Undangan',
        'Musik Auto-Play & RSVP',
        'Amplop Digital & Maps',
        'Unlimited Nama Tamu',
        'Gratis Revisi Siap Sebar',
      ];
      lines.forEach((ln, idx) => {
        ctx.fillStyle = pal.accent;
        ctx.fillText('-', rx, 392 + idx * 52);
        ctx.fillStyle = pal.text;
        ctx.fillText(ln, rx + 24, 392 + idx * 52, rw - 24);
      });

      if (showPriceBadge) {
        ctx.fillStyle = pal.cardBg;
        drawRoundedRectPath(ctx, rx, 690, rw, 134, 24);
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
      }

      ctx.fillStyle = pal.muted;
      ctx.font = '600 20px system-ui, -apple-system, sans-serif';
      ctx.fillText(storeName || 'e-Moment Official', rx, 892, rw);
    }

    // 2. Smartphone metallic shadow & bezel
    ctx.save();
    ctx.shadowColor = pal.isDark ? 'rgba(0,0,0,0.5)' : 'rgba(20,18,15,0.22)';
    ctx.shadowBlur = 42;
    ctx.shadowOffsetY = 20;
    ctx.fillStyle = '#181614';
    drawRoundedRectPath(ctx, phoneX, phoneY, phoneW, phoneH, outerR);
    ctx.fill();
    ctx.restore();

    ctx.strokeStyle = 'rgba(255,255,255,0.2)';
    ctx.lineWidth = 1.5;
    drawRoundedRectPath(ctx, phoneX + 1, phoneY + 1, phoneW - 2, phoneH - 2, outerR);
    ctx.stroke();

    // 3. Phone Screen Content: Cover (0..22%) -> Crossfade (22..30%) -> Smooth Scroll (26..92%) -> Hold (92..100%)
    ctx.save();
    drawRoundedRectPath(ctx, sx, sy, sw, sh, innerR);
    ctx.clip();

    ctx.fillStyle = template.theme.background || '#FFFFFF';
    ctx.fillRect(sx, sy, sw, sh);

    const drawFitTop = (img: HTMLImageElement, alpha = 1, zoom = 1) => {
      ctx.save();
      ctx.globalAlpha = alpha;
      const scale = Math.max(sw / img.width, sh / img.height) * zoom;
      const dw = img.width * scale;
      const dh = img.height * scale;
      const dx = sx + (sw - dw) / 2;
      const dy = sy - (dh - sh) * 0.15;
      ctx.drawImage(img, dx, dy, dw, dh);
      ctx.restore();
    };

    const drawScrollStrip = (img: HTMLImageElement, scrollT: number, alpha = 1, liftPx = 0) => {
      ctx.save();
      ctx.globalAlpha = alpha;
      const scale = sw / img.width;
      const scaledH = img.height * scale;
      if (scaledH <= sh) {
        drawFitTop(img, alpha, 1);
      } else {
        const maxOffset = scaledH - sh;
        const offsetY = Math.max(0, Math.min(maxOffset, maxOffset * scrollT));
        ctx.drawImage(img, sx, sy - offsetY + liftPx, sw, scaledH);
      }
      ctx.restore();
    };

    const activeScroll = scrollImg || coverImg;
    const activeCover = coverImg || scrollImg;

    // Cover intro timing scales smoothly even for 45–60s videos (max ~6s cover)
    const coverEnd = Math.min(0.18, 4.5 / totalSec);
    const fadeEnd = Math.min(0.26, coverEnd + 0.055);
    const scrollEnd = 0.94;

    if (activeCover && activeScroll && activeCover !== activeScroll) {
      if (progress01 < coverEnd) {
        const introT = progress01 / Math.max(0.01, coverEnd);
        const gentleZoom = 1 + 0.045 * easeInOutCruise(introT);
        drawFitTop(activeCover, 1, gentleZoom);
      } else if (progress01 < fadeEnd) {
        const fade = (progress01 - coverEnd) / Math.max(0.01, fadeEnd - coverEnd);
        const easedFade = fade * fade * (3 - 2 * fade);
        drawFitTop(activeCover, 1, 1.045 + 0.02 * easedFade);
        drawScrollStrip(activeScroll, 0, easedFade, Math.round((1 - easedFade) * 32));
      } else {
        const scrollRaw = Math.min(1, Math.max(0, (progress01 - fadeEnd) / (scrollEnd - fadeEnd)));
        const eased = easeInOutCruise(scrollRaw);
        drawScrollStrip(activeScroll, eased, 1, 0);
      }
    } else if (activeScroll) {
      const scrollRaw = Math.min(1, Math.max(0, (progress01 - 0.1) / 0.84));
      drawScrollStrip(activeScroll, easeInOutCruise(scrollRaw), 1, 0);
    }

    // Subtle glass sheen
    const sheen = ctx.createLinearGradient(sx, sy, sx + sw * 0.65, sy + sh * 0.35);
    sheen.addColorStop(0, 'rgba(255,255,255,0.08)');
    sheen.addColorStop(0.5, 'rgba(255,255,255,0)');
    ctx.fillStyle = sheen;
    ctx.fillRect(sx, sy, sw, sh);

    ctx.restore();

    // Slim top speaker pill
    ctx.fillStyle = 'rgba(15,13,12,0.82)';
    drawRoundedRectPath(ctx, cx - 44, sy + 7, 88, 15, 8);
    ctx.fill();

    // 4. Bottom CTA & progress bar for 9:16
    if (aspect === '9:16') {
      ctx.textAlign = 'center';
      if (showPriceBadge) {
        const pillW = 360;
        const pillH = 62;
        const pillX = (width - pillW) / 2;
        const pillY = 1114;
        ctx.fillStyle = marketColor;
        drawRoundedRectPath(ctx, pillX, pillY, pillW, pillH, 31);
        ctx.fill();

        ctx.fillStyle = '#FFFFFF';
        ctx.font = '800 28px system-ui, -apple-system, sans-serif';
        ctx.textBaseline = 'middle';
        ctx.fillText(`Mulai ${priceLabel}`, width / 2, pillY + pillH / 2);
        ctx.textBaseline = 'alphabetic';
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
  drawFrame(0);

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
      const p = Math.min(1, elapsed / totalMs);
      drawFrame(p);
      onProgress?.(
        Math.round(p * 100),
        p < 0.25 ? 'Merekam sampul undangan...' : 'Merekam animasi scroll isi undangan...'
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
