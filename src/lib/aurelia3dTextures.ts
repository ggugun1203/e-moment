import * as THREE from 'three';

export type AureliaAtmosphereId = 'obsidian' | 'ivory' | 'rose';

export interface AureliaAtmospherePalette {
  id: AureliaAtmosphereId;
  label: string;
  bgHex: string;
  fogHex: string;
  fogDensity: number;
  hemiSky: string;
  hemiGround: string;
  hemiIntensity: number;
  keyColor: string;
  keyIntensity: number;
  rimColor: string;
  rimIntensity: number;
  fillColor: string;
  fillIntensity: number;
  marbleTint: string;
  metalColor: string;
  petalColors: [string, string, string];
  paperColor: string;
  waxColor: string;
  waterColor: string;
  uiSurface: string;
  uiSurfaceStrong: string;
  uiBorder: string;
  uiText: string;
  uiMuted: string;
  uiAccent: string;
  isDark: boolean;
}

export const AURELIA_ATMOSPHERES: Record<AureliaAtmosphereId, AureliaAtmospherePalette> = {
  obsidian: {
    id: 'obsidian',
    label: 'Obsidian Gold',
    bgHex: '#12100E',
    fogHex: '#161310',
    fogDensity: 0.036,
    hemiSky: '#F4DFB8',
    hemiGround: '#241F1A',
    hemiIntensity: 0.85,
    keyColor: '#FFE8C2',
    keyIntensity: 2.35,
    rimColor: '#98B4D8',
    rimIntensity: 1.35,
    fillColor: '#D6B98C',
    fillIntensity: 0.7,
    marbleTint: '#EAE2D5',
    metalColor: '#D9B675',
    petalColors: ['#F2E6D8', '#E4C2B8', '#DFC085'],
    paperColor: '#F5EFE4',
    waxColor: '#A98143',
    waterColor: '#191714',
    uiSurface: 'rgba(18, 16, 14, 0.80)',
    uiSurfaceStrong: 'rgba(18, 16, 14, 0.93)',
    uiBorder: 'rgba(223, 192, 133, 0.28)',
    uiText: '#F7F3EC',
    uiMuted: '#C5BBAE',
    uiAccent: '#DFC085',
    isDark: true,
  },
  ivory: {
    id: 'ivory',
    label: 'Ivory Dawn',
    bgHex: '#EAE3D6',
    fogHex: '#E8E0D2',
    fogDensity: 0.032,
    hemiSky: '#FFFFFF',
    hemiGround: '#CBBFA9',
    hemiIntensity: 1.15,
    keyColor: '#FFF3DC',
    keyIntensity: 2.25,
    rimColor: '#B8CDE4',
    rimIntensity: 1.1,
    fillColor: '#EBD9C1',
    fillIntensity: 0.65,
    marbleTint: '#F5F0E6',
    metalColor: '#C59D57',
    petalColors: ['#FAF4EA', '#ECD4CE', '#DFC8A0'],
    paperColor: '#FCF8F1',
    waxColor: '#9B7538',
    waterColor: '#8B9A9E',
    uiSurface: 'rgba(252, 249, 243, 0.84)',
    uiSurfaceStrong: 'rgba(252, 249, 243, 0.95)',
    uiBorder: 'rgba(143, 112, 62, 0.26)',
    uiText: '#231F1B',
    uiMuted: '#63594F',
    uiAccent: '#8F6A2E',
    isDark: false,
  },
  rose: {
    id: 'rose',
    label: 'Rose Conservatory',
    bgHex: '#231A1D',
    fogHex: '#281E21',
    fogDensity: 0.035,
    hemiSky: '#F7DCE0',
    hemiGround: '#322528',
    hemiIntensity: 0.9,
    keyColor: '#FFE5DE',
    keyIntensity: 2.2,
    rimColor: '#C7B8E0',
    rimIntensity: 1.3,
    fillColor: '#E6B7BE',
    fillIntensity: 0.72,
    marbleTint: '#F2E5E4',
    metalColor: '#DEB29E',
    petalColors: ['#F6E2E4', '#E5B4BD', '#DFC2B8'],
    paperColor: '#FAF2F1',
    waxColor: '#A96B74',
    waterColor: '#241B1E',
    uiSurface: 'rgba(35, 26, 29, 0.80)',
    uiSurfaceStrong: 'rgba(35, 26, 29, 0.93)',
    uiBorder: 'rgba(222, 178, 158, 0.30)',
    uiText: '#FAF3F2',
    uiMuted: '#D4BEC2',
    uiAccent: '#E7BCAE',
    isDark: true,
  },
};

function mulberry32(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function createMarbleTextures(maxAniso: number): {
  map: THREE.CanvasTexture;
  roughnessMap: THREE.CanvasTexture;
} {
  const size = 512;
  const colorCanvas = document.createElement('canvas');
  colorCanvas.width = size;
  colorCanvas.height = size;
  const ctx = colorCanvas.getContext('2d');

  const roughCanvas = document.createElement('canvas');
  roughCanvas.width = size;
  roughCanvas.height = size;
  const rctx = roughCanvas.getContext('2d');

  const rand = mulberry32(42019);

  if (ctx && rctx) {
    ctx.fillStyle = '#F2EDE4';
    ctx.fillRect(0, 0, size, size);

    rctx.fillStyle = '#6A6A6A';
    rctx.fillRect(0, 0, size, size);

    // Subtle cloudy tonal washes
    for (let i = 0; i < 48; i++) {
      const x = rand() * size;
      const y = rand() * size;
      const radius = 50 + rand() * 140;
      const g = ctx.createRadialGradient(x, y, 0, x, y, radius);
      const tone = rand() > 0.5 ? 'rgba(218,208,192,0.16)' : 'rgba(255,253,249,0.22)';
      g.addColorStop(0, tone);
      g.addColorStop(1, 'rgba(242,237,228,0)');
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, size, size);
    }

    // Fine organic marble veins
    for (let v = 0; v < 18; v++) {
      ctx.beginPath();
      rctx.beginPath();
      let x = rand() * size;
      let y = 0;
      ctx.moveTo(x, y);
      rctx.moveTo(x, y);
      const drift = (rand() - 0.5) * 1.4;
      for (let s = 0; s < 16; s++) {
        x += drift * 22 + (rand() - 0.5) * 28;
        y = ((s + 1) / 16) * size;
        ctx.lineTo(x, y);
        rctx.lineTo(x, y);
      }
      const isGoldVein = v % 5 === 0;
      ctx.strokeStyle = isGoldVein
        ? 'rgba(196, 165, 108, 0.24)'
        : `rgba(130, 122, 112, ${0.08 + rand() * 0.14})`;
      ctx.lineWidth = isGoldVein ? 1.5 : 0.8 + rand() * 2.4;
      ctx.stroke();

      rctx.strokeStyle = 'rgba(145, 145, 145, 0.35)';
      rctx.lineWidth = 1.6;
      rctx.stroke();
    }
  }

  const map = new THREE.CanvasTexture(colorCanvas);
  map.wrapS = THREE.RepeatWrapping;
  map.wrapT = THREE.RepeatWrapping;
  map.repeat.set(2, 2);
  map.colorSpace = THREE.SRGBColorSpace;
  map.anisotropy = maxAniso;

  const roughnessMap = new THREE.CanvasTexture(roughCanvas);
  roughnessMap.wrapS = THREE.RepeatWrapping;
  roughnessMap.wrapT = THREE.RepeatWrapping;
  roughnessMap.repeat.set(2, 2);
  roughnessMap.colorSpace = THREE.NoColorSpace;
  roughnessMap.anisotropy = maxAniso;

  return { map, roughnessMap };
}

export function createBrushedMetalTexture(maxAniso: number): THREE.CanvasTexture {
  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  const rand = mulberry32(8831);
  if (ctx) {
    ctx.fillStyle = '#3A3A3A';
    ctx.fillRect(0, 0, size, size);
    for (let y = 0; y < size; y++) {
      const alpha = 0.04 + rand() * 0.14;
      const val = rand() > 0.5 ? 255 : 0;
      ctx.fillStyle = `rgba(${val},${val},${val},${alpha})`;
      ctx.fillRect(0, y, size, 1);
    }
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(3, 3);
  tex.colorSpace = THREE.NoColorSpace;
  tex.anisotropy = maxAniso;
  return tex;
}

export function createContactShadowTexture(): THREE.CanvasTexture {
  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    const grad = ctx.createRadialGradient(
      size / 2,
      size / 2,
      size * 0.06,
      size / 2,
      size / 2,
      size * 0.48
    );
    grad.addColorStop(0, 'rgba(0,0,0,0.62)');
    grad.addColorStop(0.55, 'rgba(0,0,0,0.22)');
    grad.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, size, size);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function createWaxSealTexture(
  groomName: string,
  brideName: string,
  maxAniso: number
): THREE.CanvasTexture {
  const size = 512;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');

  if (ctx) {
    ctx.fillStyle = '#9C7338';
    ctx.fillRect(0, 0, size, size);

    const g = ctx.createRadialGradient(size * 0.42, size * 0.38, 20, size / 2, size / 2, size * 0.5);
    g.addColorStop(0, 'rgba(255,232,188,0.42)');
    g.addColorStop(0.55, 'rgba(156,115,56,0.08)');
    g.addColorStop(1, 'rgba(56,36,14,0.48)');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, size, size);

    ctx.strokeStyle = 'rgba(255,238,200,0.65)';
    ctx.lineWidth = 10;
    ctx.beginPath();
    ctx.arc(size / 2, size / 2, size * 0.4, 0, Math.PI * 2);
    ctx.stroke();

    ctx.strokeStyle = 'rgba(255,238,200,0.35)';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.arc(size / 2, size / 2, size * 0.34, 0, Math.PI * 2);
    ctx.stroke();

    const gi = (groomName || 'R').trim().charAt(0).toUpperCase();
    const bi = (brideName || 'S').trim().charAt(0).toUpperCase();

    ctx.fillStyle = 'rgba(42,27,10,0.5)';
    ctx.font = '600 132px Georgia, serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(`${gi}&${bi}`, size / 2 + 3, size / 2 + 8);

    ctx.fillStyle = '#F7E7C4';
    ctx.fillText(`${gi}&${bi}`, size / 2, size / 2 + 4);
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAniso;
  return tex;
}

export function createInvitationCardTexture(params: {
  groomName: string;
  brideName: string;
  dateLabel: string;
  venueLabel: string;
  paperColor: string;
  maxAniso: number;
}): THREE.CanvasTexture {
  const { groomName, brideName, dateLabel, venueLabel, paperColor, maxAniso } = params;
  const w = 768;
  const h = 540;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d');

  if (ctx) {
    ctx.fillStyle = paperColor || '#FAF5EC';
    ctx.fillRect(0, 0, w, h);

    // Subtle paper grain
    const rand = mulberry32(9911);
    for (let i = 0; i < 650; i++) {
      const px = rand() * w;
      const py = rand() * h;
      ctx.fillStyle = rand() > 0.5 ? 'rgba(130,115,95,0.035)' : 'rgba(255,255,255,0.18)';
      ctx.fillRect(px, py, 2, 2);
    }

    // Double gold hairline border
    ctx.strokeStyle = '#B8924C';
    ctx.lineWidth = 4;
    ctx.strokeRect(32, 32, w - 64, h - 64);

    ctx.strokeStyle = 'rgba(184,146,76,0.45)';
    ctx.lineWidth = 1.5;
    ctx.strokeRect(46, 46, w - 92, h - 92);

    // Corner filigree ticks
    const tick = 22;
    ctx.strokeStyle = '#9D7736';
    ctx.lineWidth = 2;
    [
      [46, 46, 1, 1],
      [w - 46, 46, -1, 1],
      [46, h - 46, 1, -1],
      [w - 46, h - 46, -1, -1],
    ].forEach(([cx, cy, dx, dy]) => {
      ctx.beginPath();
      ctx.moveTo(cx, cy + dy * tick);
      ctx.lineTo(cx + dx * tick, cy + dy * tick);
      ctx.lineTo(cx + dx * tick, cy);
      ctx.stroke();
    });

    ctx.textAlign = 'center';
    ctx.fillStyle = '#8F6A2E';
    ctx.font = '600 18px system-ui, sans-serif';
    ctx.fillText('T H E   W E D D I N G   O F', w / 2, 134);

    ctx.fillStyle = '#231E19';
    ctx.font = '600 72px Georgia, serif';
    ctx.fillText(groomName || 'Rizky', w / 2, 232, w - 160);

    ctx.fillStyle = '#B8924C';
    ctx.font = 'italic 46px Georgia, serif';
    ctx.fillText('&', w / 2, 286);

    ctx.fillStyle = '#231E19';
    ctx.font = '600 72px Georgia, serif';
    ctx.fillText(brideName || 'Sinta', w / 2, 356, w - 160);

    ctx.strokeStyle = 'rgba(184,146,76,0.55)';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(w / 2 - 90, 392);
    ctx.lineTo(w / 2 + 90, 392);
    ctx.stroke();

    ctx.fillStyle = '#554B41';
    ctx.font = '500 22px system-ui, sans-serif';
    ctx.fillText(dateLabel || 'Sabtu, 18 Oktober 2026', w / 2, 434, w - 140);

    ctx.fillStyle = '#7D7164';
    ctx.font = '400 18px system-ui, sans-serif';
    ctx.fillText(venueLabel || 'Royal Glass Pavilion', w / 2, 468, w - 140);
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAniso;
  return tex;
}

export function createPaperGrainTexture(maxAniso: number): THREE.CanvasTexture {
  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  const rand = mulberry32(1337);
  if (ctx) {
    ctx.fillStyle = '#F7F2E8';
    ctx.fillRect(0, 0, size, size);
    for (let i = 0; i < 1600; i++) {
      const x = rand() * size;
      const y = rand() * size;
      ctx.fillStyle = rand() > 0.5 ? 'rgba(120,104,84,0.04)' : 'rgba(255,255,255,0.22)';
      ctx.fillRect(x, y, 1 + rand() * 2, 1 + rand() * 2);
    }
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(2, 2);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAniso;
  return tex;
}
