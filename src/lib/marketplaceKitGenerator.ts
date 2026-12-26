import {
  MarketplaceKitCustomFile,
  MarketplaceKitDoc,
  MarketplacePlatform,
  TemplateConfig,
} from '../types';
import { TEMPLATE_CATEGORY_LABELS } from '../data/templateRegistry';

export type MarketplaceSlideKind =
  | 'cover'
  | 'focus_feature'
  | 'plain_bg'
  | 'selling_points'
  | 'features'
  | 'how_to_order'
  | 'variants';

export interface GeneratedSlideMeta {
  kind: MarketplaceSlideKind;
  fileName: string;
  label: string;
  subtitle: string;
  group: 'enhancement' | 'gallery';
  shopeeSlot: string;
}

export const MARKETPLACE_SLIDE_SPECS: GeneratedSlideMeta[] = [
  {
    kind: 'focus_feature',
    fileName: '01-fokus-fitur-utama.png',
    label: 'Fokus Fitur Utama',
    subtitle: 'Close-up mockup asli tema di latar studio bersih (1080×1080 PNG)',
    group: 'enhancement',
    shopeeSlot: 'Foto yang fokus ke fitur utama produk',
  },
  {
    kind: 'plain_bg',
    fileName: '02-background-polos-putih.png',
    label: 'Background Polos Putih',
    subtitle: 'Mockup HP tema asli di kanvas #FFFFFF murni tanpa teks (1080×1080 PNG)',
    group: 'enhancement',
    shopeeSlot: 'Foto dengan background polos',
  },
  {
    kind: 'selling_points',
    fileName: '03-poin-utama-penjualan.png',
    label: 'Poin Utama Penjualan',
    subtitle: 'Infografis keunggulan produk + preview tema asli (1080×1080 PNG)',
    group: 'enhancement',
    shopeeSlot: 'Foto dengan poin utama penjualan',
  },
  {
    kind: 'cover',
    fileName: '04-sampul-utama-promo.png',
    label: 'Slide 1 · Sampul Utama',
    subtitle: 'Mockup HP tema asli, badge promo & harga (1080×1080 PNG)',
    group: 'gallery',
    shopeeSlot: 'Cover Produk / Foto lainnya',
  },
  {
    kind: 'features',
    fileName: '05-fitur-unggulan-undangan.png',
    label: 'Slide 2 · Fitur Lengkap',
    subtitle: '6 keunggulan undangan digital siap jual (1080×1080 PNG)',
    group: 'gallery',
    shopeeSlot: 'Foto lainnya',
  },
  {
    kind: 'how_to_order',
    fileName: '06-cara-order-marketplace.png',
    label: 'Slide 3 · Alur Pemesanan',
    subtitle: '4 langkah checkout hingga sebar WA (1080×1080 PNG)',
    group: 'gallery',
    shopeeSlot: 'Foto lainnya',
  },
  {
    kind: 'variants',
    fileName: '07-paket-varian-harga.png',
    label: 'Slide 4 · Paket & Varian',
    subtitle: 'Pilihan varian checkout & garansi revisi (1080×1080 PNG)',
    group: 'gallery',
    shopeeSlot: 'Foto lainnya',
  },
];

export function formatRupiah(amount: number): string {
  return `Rp ${Math.max(0, Math.round(amount || 0)).toLocaleString('id-ID')}`;
}

export function slugifyTemplateName(name: string): string {
  return (name || 'template')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '') || 'template';
}

export function buildDefaultMarketplaceKit(
  template: TemplateConfig,
  siteDomain: string
): MarketplaceKitDoc {
  const cleanDomain = (siteDomain || 'e-moment.web.id')
    .replace(/^https?:\/\//i, '')
    .replace(/\/+$/, '');
  const promoPriceIdr = template.isPremium ? 49000 : 29000;
  const originalPriceIdr = template.isPremium ? 129000 : 79000;

  return {
    templateId: template.id,
    storeName: 'e-Moment Official',
    promoPriceIdr,
    originalPriceIdr,
    badgeText: template.isPremium ? 'DESAIN EKSKLUSIF · GRATIS REVISI' : 'BEST SELLER · SIAP PAKAI',
    headlineOverride: '',
    customTitleShopee: '',
    customTitleTokopedia: '',
    customDescription: '',
    whatsappOrderNote: 'Chat admin toko untuk melihat contoh/preview tema ini sebelum checkout.',
    packageTiersNote:
      'Varian Reguler: Link Aktif 6 Bulan + Unlimited Tamu\nVarian Premium: Link Aktif 1 Tahun + Musik + Amplop QR\nVarian Express: Prioritas Pengerjaan < 3 Jam + Free Konsultasi',
    customFiles: [],
  };
}

function stripMarketplaceSymbols(text: string): string {
  return (text || '')
    .replace(/\p{Extended_Pictographic}/gu, '')
    .replace(/[\uFE0E\uFE0F\u200D]/g, '')
    .replace(/[•·●▪▸►✓✔✅✦✨]/g, '-')
    .replace(/[—–]/g, '-')
    .replace(/[“”]/g, '"')
    .replace(/[‘’]/g, "'")
    .replace(/[ \t]{2,}/g, ' ')
    .replace(/^[ \t]+/gm, '')
    .trim();
}

export function generateMarketplaceCopywriting(
  template: TemplateConfig,
  kit: MarketplaceKitDoc,
  platform: MarketplacePlatform,
  siteDomain: string
): {
  title: string;
  description: string;
  hashtags: string[];
  fullTextFile: string;
} {
  const cleanDomain = (siteDomain || 'e-moment.web.id')
    .replace(/^https?:\/\//i, '')
    .replace(/\/+$/, '');
  const catLabel = TEMPLATE_CATEGORY_LABELS[template.category] || template.category;
  const priceLabel = formatRupiah(kit.promoPriceIdr);
  const strikeLabel = formatRupiah(kit.originalPriceIdr);
  const marketName = platform === 'shopee' ? 'Shopee' : 'Tokopedia';
  const marketNameUpper = marketName.toUpperCase();

  const defaultShopeeTitle =
    `Undangan Pernikahan Digital Website Tema ${template.name} Elegan Gratis Revisi Unlimited Tamu`.slice(
      0,
      120
    );
  const defaultTokpedTitle =
    `Undangan Pernikahan Digital Website ${template.name} - ${catLabel} Siap Sebar WA`.slice(0, 100);

  const rawTitle =
    platform === 'shopee'
      ? (kit.customTitleShopee?.trim() || defaultShopeeTitle).slice(0, 120)
      : (kit.customTitleTokopedia?.trim() || defaultTokpedTitle).slice(0, 100);
  const title = stripMarketplaceSymbols(rawTitle);

  const hashtags =
    platform === 'shopee'
      ? [
          '#undangandigital',
          '#undanganpernikahan',
          '#undanganwebsite',
          '#undanganonline',
          '#undanganmurah',
          '#undanganelegan',
          '#undangannikah',
          `#tema${slugifyTemplateName(template.name).replace(/-/g, '')}`,
          '#weddinginvitation',
          '#rsvponline',
        ]
      : [
          'Undangan Digital Website',
          'Undangan Pernikahan Online',
          `Tema ${template.name}`,
          `Konsep ${catLabel}`,
          'Gratis Revisi dan Unlimited Tamu',
        ];

  const defaultDescription = [
    `UNDANGAN PERNIKAHAN DIGITAL WEBSITE - TEMA ${template.name.toUpperCase()} (${catLabel})`,
    stripMarketplaceSymbols(template.description),
    '',
    `HARGA PROMO ${marketNameUpper}: ${priceLabel} (Normal ${strikeLabel})`,
    '',
    'KEUNGGULAN DAN FITUR LENGKAP:',
    '- Bebas Tambah dan Kirim Nama Tamu Unlimited (Nama Tamu Otomatis)',
    '- Desain Responsif Rapi di HP Android, iPhone, dan Desktop',
    '- Musik Latar Romantis Auto-Play (Bisa Request Lagu)',
    '- Hitung Mundur Hari H (Countdown Timer Otomatis)',
    '- Peta Lokasi Google Maps Akurat (Akad dan Resepsi)',
    '- Fitur RSVP Konfirmasi Kehadiran dan Kolom Ucapan Doa Tamu',
    '- Amplop Digital (Nomor Rekening Bank dan E-Wallet)',
    '- Galeri Foto Prewedding dan Kisah Cinta (Love Story)',
    '- Pengerjaan Cepat dan Gratis Revisi Sampai Siap Sebar',
    '',
    'VARIAN PAKET TERSEDIA:',
    ...(kit.packageTiersNote || '')
      .split('\n')
      .map((l) => stripMarketplaceSymbols(l.trim()))
      .filter(Boolean)
      .map((l) => `- ${l.replace(/^-+\s*/, '')}`),
    '',
    `CARA ORDER DI ${marketNameUpper}:`,
    '1. Pilih tema dan varian paket yang diinginkan, lalu klik Checkout.',
    `2. Setelah pembayaran selesai, kirimkan alamat EMAIL aktif Anda melalui chat ${marketName} agar admin dapat mengirimkan formulir undangan.`,
    '3. Isi data mempelai, jadwal acara, foto, dan request lagu pada formulir yang kami kirimkan (produk digital, tanpa ongkir fisik).',
    '4. Admin mengirimkan link preview untuk dicek dan revisi bila perlu, lalu undangan siap disebar ke tamu.',
    '',
    (() => {
      const note = stripMarketplaceSymbols((kit.whatsappOrderNote || '').trim());
      const emailHint = `Setelah checkout, silakan kirimkan alamat email aktif di chat ${marketName} untuk pengiriman formulir undangan.`;
      if (!note) return `Catatan: ${emailHint}`;
      if (note.toLowerCase().includes(cleanDomain.toLowerCase())) {
        return `Catatan: Chat admin toko untuk melihat contoh atau preview tema ini sebelum checkout. ${emailHint}`;
      }
      if (note.toLowerCase().includes('email')) {
        return `Catatan: ${note}`;
      }
      return `Catatan: ${note} ${emailHint}`;
    })(),
  ]
    .filter((line, i, arr) => !(line === '' && arr[i - 1] === ''))
    .join('\n');

  const baseBody = kit.customDescription?.trim()
    ? stripMarketplaceSymbols(kit.customDescription)
    : defaultDescription;

  const fullTextFile = [
    `=== KONTEN UPLOAD PRODUK ${marketNameUpper} ===`,
    `Toko      : ${kit.storeName}`,
    `Template  : ${template.name} (${template.id})`,
    `Kategori  : ${catLabel}`,
    `Harga     : ${priceLabel} (Harga Coret: ${strikeLabel})`,
    `Catatan   : Deskripsi di bawah sudah bersih tanpa emoji, simbol, atau tautan luar untuk diupload ke ${platform === 'shopee' ? 'Shopee Seller Centre' : 'Tokopedia Seller'}.`,
    `Ref Admin : ${cleanDomain} (internal, jangan tempel di deskripsi marketplace)`,
    '',
    '--- JUDUL PRODUK SEO ---',
    title,
    '',
    '--- DESKRIPSI LENGKAP (SIAP TEMPEL) ---',
    baseBody,
    '',
    '--- TAG / KATA KUNCI ---',
    hashtags.join(' '),
    '',
  ].join('\n');

  return {
    title,
    description: baseBody,
    hashtags,
    fullTextFile,
  };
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

function wrapLines(
  ctx: CanvasRenderingContext2D,
  text: string,
  maxWidth: number,
  maxLines: number
): string[] {
  const words = (text || '').trim().split(/\s+/).filter(Boolean);
  if (words.length === 0) return [];
  const lines: string[] = [];
  let current = words[0];

  for (let i = 1; i < words.length; i++) {
    const test = `${current} ${words[i]}`;
    if (ctx.measureText(test).width <= maxWidth) {
      current = test;
    } else if (lines.length < maxLines - 1) {
      lines.push(current);
      current = words[i];
    } else {
      // Truncate cleanly with ellipsis on the final allowed line
      let clipped = `${current} ${words[i]}`;
      while (clipped.length > 1 && ctx.measureText(`${clipped}…`).width > maxWidth) {
        clipped = clipped.slice(0, -1).trimEnd();
      }
      lines.push(`${clipped}…`);
      return lines;
    }
  }
  lines.push(current);
  return lines.slice(0, maxLines);
}

async function loadImageSafe(src: string): Promise<HTMLImageElement | null> {
  if (!src || !src.trim()) return null;
  return new Promise((resolve) => {
    const img = new Image();
    if (/^https?:\/\//i.test(src) && !src.startsWith(window.location.origin)) {
      img.crossOrigin = 'anonymous';
    }
    const timer = window.setTimeout(() => resolve(null), 4500);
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

function hexToRgb(hex: string): { r: number; g: number; b: number } {
  const clean = (hex || '#B8894A').replace('#', '').trim();
  const full =
    clean.length === 3
      ? clean
          .split('')
          .map((c) => c + c)
          .join('')
      : clean.padEnd(6, '0').slice(0, 6);
  return {
    r: parseInt(full.slice(0, 2), 16) || 184,
    g: parseInt(full.slice(2, 4), 16) || 137,
    b: parseInt(full.slice(4, 6), 16) || 74,
  };
}

function hexToRgba(hex: string, alpha: number): string {
  const { r, g, b } = hexToRgb(hex);
  return `rgba(${r}, ${g}, ${b}, ${alpha})`;
}

function getRelativeLuminance(hex: string): number {
  const { r, g, b } = hexToRgb(hex);
  const norm = [r, g, b].map((v) => {
    const s = v / 255;
    return s <= 0.03928 ? s / 12.92 : Math.pow((s + 0.055) / 1.055, 2.4);
  });
  return 0.2126 * norm[0] + 0.7152 * norm[1] + 0.0722 * norm[2];
}

function getContrastRatio(hexA: string, hexB: string): number {
  const l1 = getRelativeLuminance(hexA);
  const l2 = getRelativeLuminance(hexB);
  const bright = Math.max(l1, l2);
  const dark = Math.min(l1, l2);
  return (bright + 0.05) / (dark + 0.05);
}

function pickReadableAccent(
  candidates: string[],
  bgHex: string,
  isDark: boolean,
  minRatio = 4.2
): string {
  for (const hex of candidates) {
    if (hex && getContrastRatio(hex, bgHex) >= minRatio) {
      return hex;
    }
  }
  return isDark ? '#F3DFC1' : '#3E3224';
}

interface PhoneMockupParams {
  ctx: CanvasRenderingContext2D;
  template: TemplateConfig;
  coverImg: HTMLImageElement | null;
  screenImg?: HTMLImageElement | null;
  x: number;
  y: number;
  w: number;
  h: number;
}

function drawObjectCover(
  ctx: CanvasRenderingContext2D,
  img: HTMLImageElement,
  dx: number,
  dy: number,
  dw: number,
  dh: number,
  focusY = 0.42
) {
  const scale = Math.max(dw / img.width, dh / img.height);
  const sw = img.width * scale;
  const sh = img.height * scale;
  const ox = dx + (dw - sw) / 2;
  const oy = dy + (dh - sh) * focusY;
  ctx.drawImage(img, ox, oy, sw, sh);
}

/**
 * Renders a smartphone mockup faithful to the actual selected template's layout,
 * paper/background color, typography contrast, and cover photograph (no universal
 * black scrim slapped over light editorial templates).
 */
function drawTemplatePhoneMockup(params: PhoneMockupParams) {
  const { ctx, template, coverImg, screenImg, x, y, w, h } = params;
  const s = w / 412; // Scale factor relative to standard 412px phone width
  const bezel = Math.round(13 * s);
  const outerR = Math.round(48 * s);
  const innerR = Math.round(37 * s);
  const sx = x + bezel;
  const sy = y + bezel;
  const sw = w - bezel * 2;
  const sh = h - bezel * 2;
  const cx = x + w / 2;

  const isDark = template.theme.isDark;
  const bg = template.theme.background || (isDark ? '#181412' : '#F8F5EF');
  const surface = template.theme.surface || (isDark ? '#241F1B' : '#FFFFFF');
  const primary = template.theme.primary || '#2F4A3C';
  const accent = template.theme.accent || '#A8864C';
  const border = template.theme.border || (isDark ? '#3E352B' : '#DED8CC');
  const textMain = template.theme.text || (isDark ? '#FAF5EC' : '#1E1B18');
  const textMuted = template.theme.mutedText || (isDark ? '#C8BEB2' : '#60655E');
  const variant = template.layout.heroVariant;

  const isRiviera = variant === 'riviera-editorial';
  const isFullBleedDark =
    isDark || variant === 'fullbleed-modern' || variant === 'noir-aysha-spotlight';

  // Soft realistic device shadow + aluminum bezel frame
  ctx.save();
  ctx.shadowColor = isDark ? 'rgba(0,0,0,0.45)' : 'rgba(20,18,15,0.22)';
  ctx.shadowBlur = Math.round(42 * s);
  ctx.shadowOffsetY = Math.round(20 * s);
  ctx.fillStyle = isDark ? '#161412' : '#1E1C1A';
  drawRoundedRectPath(ctx, x, y, w, h, outerR);
  ctx.fill();
  ctx.restore();

  // Subtle metallic outer rim highlight
  ctx.strokeStyle = isDark ? 'rgba(255,255,255,0.16)' : 'rgba(255,255,255,0.26)';
  ctx.lineWidth = Math.max(1, 1.5 * s);
  drawRoundedRectPath(ctx, x + 1, y + 1, w - 2, h - 2, outerR);
  ctx.stroke();

  // Clip inner phone screen
  ctx.save();
  drawRoundedRectPath(ctx, sx, sy, sw, sh, innerR);
  ctx.clip();

  if (screenImg && screenImg.naturalWidth > 0 && screenImg.naturalHeight > 0) {
    // Draw authentic pixel-exact screenshot of the live rendered invitation theme!
    ctx.fillStyle = bg;
    ctx.fillRect(sx, sy, sw, sh);
    drawObjectCover(ctx, screenImg, sx, sy, sw, sh, 0);

    // Subtle glass inner-edge reflection so screenshot feels seated inside the display
    const sheen = ctx.createLinearGradient(sx, sy, sx + sw * 0.65, sy + sh * 0.35);
    sheen.addColorStop(0, 'rgba(255,255,255,0.08)');
    sheen.addColorStop(0.5, 'rgba(255,255,255,0)');
    ctx.fillStyle = sheen;
    ctx.fillRect(sx, sy, sw, sh);

    ctx.restore();

    // Minimalist tiny top speaker pill so top masthead of real screenshots remains readable
    const notchW = Math.round(86 * s);
    const notchH = Math.round(14 * s);
    ctx.fillStyle = 'rgba(15,13,12,0.82)';
    drawRoundedRectPath(ctx, cx - notchW / 2, sy + Math.round(6 * s), notchW, notchH, Math.round(7 * s));
    ctx.fill();
    return;
  }

  if (isRiviera) {
    // Authentic Maison Riviera — Editorial Broadsheet cream front page
    const paperBg = '#F5F2EC';
    const plateBg = '#FCFBF8';
    const ink = '#1D211F';
    const cypress = '#2F4A3C';
    const brass = '#A8864C';
    const rule = '#DED8CC';

    ctx.fillStyle = paperBg;
    ctx.fillRect(sx, sy, sw, sh);

    // Top double-ruled masthead
    const mx = sx + 22 * s;
    const mw = sw - 44 * s;
    const my = sy + 52 * s;
    ctx.strokeStyle = ink;
    ctx.lineWidth = Math.max(1.5, 2 * s);
    ctx.beginPath();
    ctx.moveTo(mx, my);
    ctx.lineTo(mx + mw, my);
    ctx.stroke();
    ctx.lineWidth = Math.max(0.8, 1 * s);
    ctx.beginPath();
    ctx.moveTo(mx, my + 32 * s);
    ctx.lineTo(mx + mw, my + 32 * s);
    ctx.stroke();

    ctx.fillStyle = ink;
    ctx.font = `700 ${Math.round(10 * s)}px system-ui, -apple-system, sans-serif`;
    ctx.textAlign = 'left';
    ctx.fillText('MAISON RIVIERA', mx, my + 20 * s);
    ctx.fillStyle = '#60655E';
    ctx.font = `500 ${Math.round(9.5 * s)}px system-ui, -apple-system, sans-serif`;
    ctx.textAlign = 'right';
    ctx.fillText('NO. 01 · JAN 2027', mx + mw, my + 20 * s);

    // Inner monograph plate card
    const px = sx + 22 * s;
    const py = sy + 102 * s;
    const pw = sw - 44 * s;
    const ph = sh - 128 * s;
    ctx.fillStyle = plateBg;
    ctx.fillRect(px, py, pw, ph);
    ctx.strokeStyle = rule;
    ctx.lineWidth = Math.max(1, 1.2 * s);
    ctx.strokeRect(px, py, pw, ph);

    // Corner registration marks
    const mark = 10 * s;
    ctx.strokeStyle = brass;
    ctx.lineWidth = Math.max(1, 1.2 * s);
    const drawCorner = (ox: number, oy: number, dx: number, dy: number) => {
      ctx.beginPath();
      ctx.moveTo(ox, oy + dy * mark);
      ctx.lineTo(ox, oy);
      ctx.lineTo(ox + dx * mark, oy);
      ctx.stroke();
    };
    drawCorner(px + 9 * s, py + 9 * s, 1, 1);
    drawCorner(px + pw - 9 * s, py + 9 * s, -1, 1);
    drawCorner(px + 9 * s, py + ph - 9 * s, 1, -1);
    drawCorner(px + pw - 9 * s, py + ph - 9 * s, -1, -1);

    // Masthead title above the photo (matching actual RivieraEditorialTemplate)
    ctx.textAlign = 'center';
    ctx.fillStyle = brass;
    ctx.font = `600 ${Math.round(10 * s)}px system-ui, -apple-system, sans-serif`;
    ctx.fillText('THE WEDDING ISSUE', cx, py + 38 * s);

    ctx.fillStyle = ink;
    ctx.font = `600 ${Math.round(32 * s)}px Georgia, serif`;
    ctx.fillText('Rizky', cx - 54 * s, py + 76 * s);
    ctx.fillStyle = brass;
    ctx.font = `italic ${Math.round(28 * s)}px Georgia, serif`;
    ctx.fillText('&', cx, py + 76 * s);
    ctx.fillStyle = ink;
    ctx.font = `600 ${Math.round(32 * s)}px Georgia, serif`;
    ctx.fillText('Sinta', cx + 52 * s, py + 76 * s);

    // Framed clean photograph (NO dark scrim covering faces!)
    const imgX = px + 18 * s;
    const imgY = py + 98 * s;
    const imgW = pw - 36 * s;
    const imgH = Math.round(380 * s);
    ctx.save();
    ctx.beginPath();
    ctx.rect(imgX, imgY, imgW, imgH);
    ctx.clip();
    if (coverImg) {
      drawObjectCover(ctx, coverImg, imgX, imgY, imgW, imgH, 0.55);
    } else {
      ctx.fillStyle = '#E6E0D3';
      ctx.fillRect(imgX, imgY, imgW, imgH);
    }
    ctx.restore();
    ctx.strokeStyle = rule;
    ctx.lineWidth = Math.max(1, 1 * s);
    ctx.strokeRect(imgX, imgY, imgW, imgH);

    // Date & venue line below photo
    ctx.fillStyle = '#60655E';
    ctx.font = `600 ${Math.round(11 * s)}px system-ui, -apple-system, sans-serif`;
    ctx.fillText('SENIN · 25 JANUARI 2027', cx, imgY + imgH + 28 * s);

    // Thin hairline divider
    ctx.strokeStyle = rule;
    ctx.beginPath();
    ctx.moveTo(px + 54 * s, imgY + imgH + 42 * s);
    ctx.lineTo(px + pw - 54 * s, imgY + imgH + 42 * s);
    ctx.stroke();

    // Guest caption + Cypress Green editorial button
    ctx.fillStyle = ink;
    ctx.font = `500 ${Math.round(12 * s)}px Georgia, serif`;
    ctx.fillText('Kepada Yth. Bapak/Ibu/Saudara/i', cx, imgY + imgH + 66 * s);

    const btnW = Math.round(216 * s);
    const btnH = Math.round(42 * s);
    const btnY = py + ph - 62 * s;
    ctx.fillStyle = cypress;
    ctx.fillRect(cx - btnW / 2, btnY, btnW, btnH);
    ctx.fillStyle = '#FCFBF8';
    ctx.font = `600 ${Math.round(12 * s)}px system-ui, -apple-system, sans-serif`;
    ctx.textBaseline = 'middle';
    ctx.fillText('BUKA UNDANGAN', cx, btnY + btnH / 2);
    ctx.textBaseline = 'alphabetic';
  } else if (isFullBleedDark) {
    // Dark / full-bleed modern template style using actual template colors
    ctx.fillStyle = bg;
    ctx.fillRect(sx, sy, sw, sh);

    if (coverImg) {
      drawObjectCover(ctx, coverImg, sx, sy, sw, sh, 0.42);
      const scrim = ctx.createLinearGradient(0, sy, 0, sy + sh);
      scrim.addColorStop(0, hexToRgba(bg, 0.48));
      scrim.addColorStop(0.45, hexToRgba(bg, 0.16));
      scrim.addColorStop(1, hexToRgba(bg, 0.88));
      ctx.fillStyle = scrim;
      ctx.fillRect(sx, sy, sw, sh);
    }

    // Subtle inner frame
    ctx.strokeStyle = hexToRgba(accent, 0.35);
    ctx.lineWidth = Math.max(1, 1.2 * s);
    drawRoundedRectPath(ctx, sx + 18 * s, sy + 52 * s, sw - 36 * s, sh - 80 * s, 20 * s);
    ctx.stroke();

    ctx.textAlign = 'center';
    ctx.fillStyle = accent;
    ctx.font = `600 ${Math.round(12 * s)}px system-ui, -apple-system, sans-serif`;
    ctx.fillText('THE WEDDING OF', cx, sy + 128 * s);

    ctx.fillStyle = '#FFFFFF';
    ctx.font = `700 ${Math.round(44 * s)}px Georgia, serif`;
    ctx.fillText('Rizky', cx, sy + sh - 240 * s);
    ctx.fillStyle = accent;
    ctx.font = `italic ${Math.round(32 * s)}px Georgia, serif`;
    ctx.fillText('&', cx, sy + sh - 196 * s);
    ctx.fillStyle = '#FFFFFF';
    ctx.font = `700 ${Math.round(44 * s)}px Georgia, serif`;
    ctx.fillText('Sinta', cx, sy + sh - 148 * s);

    ctx.fillStyle = 'rgba(255,255,255,0.88)';
    ctx.font = `500 ${Math.round(15 * s)}px system-ui, -apple-system, sans-serif`;
    ctx.fillText('Senin, 25 Januari 2027', cx, sy + sh - 110 * s);

    const btnBg = getRelativeLuminance(accent) > 0.35 ? accent : primary;
    const btnText = getRelativeLuminance(btnBg) > 0.45 ? '#1E1B18' : '#FFFFFF';
    const btnW = Math.round(218 * s);
    const btnH = Math.round(46 * s);
    ctx.fillStyle = btnBg;
    drawRoundedRectPath(ctx, cx - btnW / 2, sy + sh - 82 * s, btnW, btnH, 23 * s);
    ctx.fill();
    ctx.fillStyle = btnText;
    ctx.font = `700 ${Math.round(15 * s)}px system-ui, -apple-system, sans-serif`;
    ctx.textBaseline = 'middle';
    ctx.fillText('Buka Undangan', cx, sy + sh - 59 * s);
    ctx.textBaseline = 'alphabetic';
  } else {
    // Light classic / floral / botanical / minimalist / traditional / islamic template style
    // Clean framed arch/card photo so the template's real paper color & identity show clearly!
    ctx.fillStyle = bg;
    ctx.fillRect(sx, sy, sw, sh);

    // Subtle tinted backdrop wash
    const wash = ctx.createRadialGradient(cx, sy + sh * 0.25, 20 * s, cx, sy + sh * 0.5, sw * 0.9);
    wash.addColorStop(0, hexToRgba(accent, 0.16));
    wash.addColorStop(1, hexToRgba(primary, 0.08));
    ctx.fillStyle = wash;
    ctx.fillRect(sx, sy, sw, sh);

    // Inner editorial card frame
    const cardPad = 18 * s;
    const cx0 = sx + cardPad;
    const cy0 = sy + 48 * s;
    const cw = sw - cardPad * 2;
    const ch = sh - 74 * s;
    ctx.fillStyle = surface;
    drawRoundedRectPath(ctx, cx0, cy0, cw, ch, 22 * s);
    ctx.fill();
    ctx.strokeStyle = border;
    ctx.lineWidth = Math.max(1, 1.4 * s);
    ctx.stroke();

    // Framed arch window for the template's real photo (NO dark muddying overlay!)
    const imgW = cw - 52 * s;
    const imgH = Math.round(330 * s);
    const imgX = cx - imgW / 2;
    const imgY = cy0 + 28 * s;
    const archR = imgW / 2;

    ctx.save();
    ctx.beginPath();
    ctx.moveTo(imgX, imgY + imgH);
    ctx.lineTo(imgX, imgY + archR);
    ctx.arc(cx, imgY + archR, archR, Math.PI, 0, false);
    ctx.lineTo(imgX + imgW, imgY + imgH);
    ctx.closePath();
    ctx.clip();
    if (coverImg) {
      drawObjectCover(ctx, coverImg, imgX, imgY, imgW, imgH, 0.45);
    } else {
      ctx.fillStyle = hexToRgba(primary, 0.16);
      ctx.fillRect(imgX, imgY, imgW, imgH);
    }
    ctx.restore();

    // Delicate double-border arch accent
    ctx.strokeStyle = hexToRgba(primary, 0.55);
    ctx.lineWidth = Math.max(1, 1.8 * s);
    ctx.beginPath();
    ctx.moveTo(imgX - 4 * s, imgY + imgH + 4 * s);
    ctx.lineTo(imgX - 4 * s, imgY + archR);
    ctx.arc(cx, imgY + archR, archR + 4 * s, Math.PI, 0, false);
    ctx.lineTo(imgX + imgW + 4 * s, imgY + imgH + 4 * s);
    ctx.closePath();
    ctx.stroke();

    const textStartY = imgY + imgH + 38 * s;
    const readablePrimary = pickReadableAccent([primary, accent, '#3E3224'], surface, false, 4.0);
    ctx.textAlign = 'center';
    ctx.fillStyle = readablePrimary;
    ctx.font = `700 ${Math.round(11 * s)}px system-ui, -apple-system, sans-serif`;
    ctx.fillText('THE WEDDING OF', cx, textStartY);

    ctx.fillStyle = textMain;
    ctx.font = `700 ${Math.round(38 * s)}px Georgia, serif`;
    ctx.fillText('Rizky & Sinta', cx, textStartY + 46 * s, cw - 30 * s);

    ctx.fillStyle = textMuted;
    ctx.font = `500 ${Math.round(13.5 * s)}px system-ui, -apple-system, sans-serif`;
    ctx.fillText('Senin, 25 Januari 2027', cx, textStartY + 76 * s);

    // Subtle hairline ornament
    ctx.strokeStyle = hexToRgba(readablePrimary, 0.32);
    ctx.lineWidth = Math.max(1, 1 * s);
    ctx.beginPath();
    ctx.moveTo(cx - 50 * s, textStartY + 96 * s);
    ctx.lineTo(cx + 50 * s, textStartY + 96 * s);
    ctx.stroke();

    ctx.fillStyle = textMuted;
    ctx.font = `500 ${Math.round(11.5 * s)}px system-ui, -apple-system, sans-serif`;
    ctx.fillText('Kepada Yth. Nama Tamu', cx, textStartY + 120 * s);

    const btnBg = getRelativeLuminance(primary) > 0.5 ? '#2E2316' : primary;
    const btnText = getRelativeLuminance(btnBg) > 0.5 ? '#1E1B18' : '#FFFFFF';
    const btnW = Math.round(212 * s);
    const btnH = Math.round(44 * s);
    const btnY = cy0 + ch - 68 * s;
    ctx.fillStyle = btnBg;
    drawRoundedRectPath(ctx, cx - btnW / 2, btnY, btnW, btnH, 22 * s);
    ctx.fill();
    ctx.fillStyle = btnText;
    ctx.font = `700 ${Math.round(13.5 * s)}px system-ui, -apple-system, sans-serif`;
    ctx.textBaseline = 'middle';
    ctx.fillText('Buka Undangan', cx, btnY + btnH / 2);
    ctx.textBaseline = 'alphabetic';
  }

  ctx.textAlign = 'left';
  ctx.restore();

  // Subtle dynamic island notch
  const notchW = Math.round(108 * s);
  const notchH = Math.round(22 * s);
  ctx.fillStyle = '#0F0D0C';
  drawRoundedRectPath(ctx, cx - notchW / 2, y + Math.round(24 * s), notchW, notchH, Math.round(11 * s));
  ctx.fill();
}

export async function renderMarketplaceSlideBlob(params: {
  template: TemplateConfig;
  kit: MarketplaceKitDoc;
  kind: MarketplaceSlideKind;
  platform: MarketplacePlatform;
  siteDomain: string;
  screenCaptureSrc?: string | null;
}): Promise<Blob> {
  const { template, kit, kind, platform, screenCaptureSrc } = params;
  const size = 1080;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Canvas 2D tidak didukung browser.');

  const isDark = template.theme.isDark;
  const bgBase = template.theme.background || (isDark ? '#181412' : '#FAF6EE');
  const primary = template.theme.primary || '#9E7339';
  const accent = template.theme.accent || '#DFBA74';
  const textMain = template.theme.text || (isDark ? '#FAF5EC' : '#1E1B18');
  const textMuted = template.theme.mutedText || (isDark ? '#C8BEB2' : '#5F564D');

  const readableAccent = pickReadableAccent(
    isDark
      ? [accent, primary, '#E6C687', '#F3DFC1']
      : [primary, accent, '#6F5123', '#4E3B20'],
    bgBase,
    isDark,
    4.2
  );
  const readablePriceAccent = pickReadableAccent(
    isDark
      ? [accent, primary, '#E6C687', '#F3DFC1']
      : [primary, '#5E441F', '#2E2316'],
    isDark ? '#26211D' : '#FFFFFF',
    isDark,
    4.5
  );

  const marketColor = platform === 'shopee' ? '#EE4D2D' : '#03AC0E';
  const marketLabel = 'PRODUK DIGITAL';
  const catLabel = TEMPLATE_CATEGORY_LABELS[template.category] || template.category;

  // === PURE WHITE BACKGROUND SLOT (Shopee: "Foto dengan background polos") ===
  if (kind === 'plain_bg') {
    const screenImg = screenCaptureSrc ? await loadImageSafe(screenCaptureSrc) : null;
    const imgSrc = template.previewImage || template.thumbnail || template.background?.imageUrl || '';
    const coverImg = screenImg ? null : await loadImageSafe(imgSrc);
    ctx.fillStyle = '#FFFFFF';
    ctx.fillRect(0, 0, size, size);

    // Subtle natural floor contact shadow beneath device
    const phoneW = 472;
    const phoneH = 910;
    const phoneX = Math.round((size - phoneW) / 2);
    const phoneY = Math.round((size - phoneH) / 2);

    ctx.save();
    ctx.fillStyle = 'rgba(0,0,0,0.06)';
    ctx.beginPath();
    ctx.ellipse(size / 2, phoneY + phoneH + 14, phoneW * 0.42, 16, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    drawTemplatePhoneMockup({
      ctx,
      template,
      coverImg,
      screenImg,
      x: phoneX,
      y: phoneY,
      w: phoneW,
      h: phoneH,
    });

    return new Promise((resolve, reject) => {
      canvas.toBlob((blob) => {
        if (!blob) reject(new Error('Gagal menghasilkan PNG background polos.'));
        else resolve(blob);
      }, 'image/png');
    });
  }

  // Background gradient for studio/editorial slides
  const grad = ctx.createRadialGradient(size * 0.72, size * 0.24, 60, size * 0.5, size * 0.5, size * 0.85);
  grad.addColorStop(0, hexToRgba(accent, isDark ? 0.22 : 0.2));
  grad.addColorStop(0.55, bgBase);
  grad.addColorStop(1, isDark ? '#0D0B0A' : hexToRgba(primary, 0.14));
  ctx.fillStyle = bgBase;
  ctx.fillRect(0, 0, size, size);
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, size, size);

  // Outer editorial border frame (respecting marketplace safe zone)
  ctx.strokeStyle = hexToRgba(readableAccent, 0.3);
  ctx.lineWidth = 2;
  drawRoundedRectPath(ctx, 44, 44, size - 88, size - 88, 36);
  ctx.stroke();

  // === FOCUS FEATURE SLOT (Shopee: "Foto yang fokus ke fitur utama produk") ===
  if (kind === 'focus_feature') {
    const screenImg = screenCaptureSrc ? await loadImageSafe(screenCaptureSrc) : null;
    const imgSrc = template.previewImage || template.thumbnail || template.background?.imageUrl || '';
    const coverImg = screenImg ? null : await loadImageSafe(imgSrc);

    // Subtle soft studio circular stage behind device
    ctx.save();
    ctx.fillStyle = isDark ? hexToRgba(accent, 0.12) : '#FFFFFF';
    ctx.beginPath();
    ctx.arc(365, 545, 345, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = hexToRgba(readableAccent, 0.2);
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.restore();

    // Large hero phone mockup displaying the EXACT selected template screenshot
    drawTemplatePhoneMockup({
      ctx,
      template,
      coverImg,
      screenImg,
      x: 138,
      y: 96,
      w: 446,
      h: 860,
    });

    // Clean, minimal right-side design callout (no promo price clutter!)
    const rx = 640;
    const rw = 368;
    ctx.fillStyle = readableAccent;
    ctx.font = '700 18px system-ui, -apple-system, sans-serif';
    ctx.fillText(`DESAIN ASLI · ${catLabel.toUpperCase()}`, rx, 270, rw);

    const headlineText = kit.headlineOverride?.trim() || template.name;
    ctx.fillStyle = textMain;
    ctx.font = '700 46px Georgia, serif';
    const titleLines = wrapLines(ctx, headlineText, rw, 3);
    titleLines.forEach((ln, i) => {
      ctx.fillText(ln, rx, 330 + i * 56, rw);
    });

    const descY = 330 + titleLines.length * 56 + 18;
    ctx.fillStyle = textMuted;
    ctx.font = '400 22px system-ui, -apple-system, sans-serif';
    const descLines = wrapLines(ctx, template.description, rw, 4);
    descLines.forEach((ln, i) => {
      ctx.fillText(ln, rx, descY + i * 31, rw);
    });

    // Color palette swatches of the actual template
    const swatchY = Math.min(735, descY + descLines.length * 31 + 42);
    ctx.fillStyle = textMain;
    ctx.font = '600 16px system-ui, -apple-system, sans-serif';
    ctx.fillText('PALET WARNA TEMA', rx, swatchY);
    const swatches = [
      template.theme.background,
      template.theme.primary,
      template.theme.accent,
      template.theme.text,
    ];
    swatches.forEach((hex, idx) => {
      const swx = rx + idx * 54;
      ctx.fillStyle = hex;
      ctx.beginPath();
      ctx.arc(swx + 18, swatchY + 34, 18, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = isDark ? 'rgba(255,255,255,0.28)' : 'rgba(0,0,0,0.14)';
      ctx.lineWidth = 2;
      ctx.stroke();
    });

    // Subtle quality note pill
    const pillY = Math.min(855, swatchY + 92);
    ctx.fillStyle = isDark ? 'rgba(255,255,255,0.09)' : '#FFFFFF';
    drawRoundedRectPath(ctx, rx, pillY, rw, 78, 20);
    ctx.fill();
    ctx.strokeStyle = hexToRgba(readableAccent, 0.3);
    ctx.lineWidth = 1.5;
    ctx.stroke();
    ctx.fillStyle = readableAccent;
    ctx.font = '700 15px system-ui, -apple-system, sans-serif';
    ctx.fillText('RESPONSIF DI SEMUA HP & DESKTOP', rx + 22, pillY + 32, rw - 44);
    ctx.fillStyle = textMuted;
    ctx.font = '500 16px system-ui, -apple-system, sans-serif';
    ctx.fillText('Tampilan bersih, cepat dibuka tamu', rx + 22, pillY + 57, rw - 44);

    return new Promise((resolve, reject) => {
      canvas.toBlob((blob) => {
        if (!blob) reject(new Error('Gagal menghasilkan PNG fokus fitur utama.'));
        else resolve(blob);
      }, 'image/png');
    });
  }

  // Top-Left Store Strip (auto-sized to store name width)
  const storeText = (kit.storeName || 'e-Moment Official').trim();
  ctx.font = '600 22px system-ui, -apple-system, sans-serif';
  const storePillW = Math.min(480, Math.max(240, Math.ceil(ctx.measureText(storeText).width) + 56));
  ctx.fillStyle = isDark ? 'rgba(255,255,255,0.09)' : 'rgba(30,27,24,0.08)';
  drawRoundedRectPath(ctx, 76, 76, storePillW, 52, 26);
  ctx.fill();
  ctx.fillStyle = textMain;
  ctx.textBaseline = 'middle';
  ctx.fillText(storeText, 104, 102, storePillW - 52);

  // Top-Right Digital Product Badge Pill (marketplace-native & auto-sized)
  ctx.font = '700 19px system-ui, -apple-system, sans-serif';
  const marketPillW = Math.max(220, Math.ceil(ctx.measureText(marketLabel).width) + 56);
  const marketPillX = size - 76 - marketPillW;
  ctx.fillStyle = marketColor;
  drawRoundedRectPath(ctx, marketPillX, 76, marketPillW, 52, 26);
  ctx.fill();
  ctx.fillStyle = '#FFFFFF';
  ctx.textAlign = 'center';
  ctx.fillText(marketLabel, marketPillX + marketPillW / 2, 102);
  ctx.textAlign = 'left';
  ctx.textBaseline = 'alphabetic';

  if (kind === 'selling_points') {
    // Shopee Slot: "Foto dengan poin utama penjualan"
    const screenImg = screenCaptureSrc ? await loadImageSafe(screenCaptureSrc) : null;
    const imgSrc = template.previewImage || template.thumbnail || template.background?.imageUrl || '';
    const coverImg = screenImg ? null : await loadImageSafe(imgSrc);

    ctx.fillStyle = readableAccent;
    ctx.font = '700 20px system-ui, -apple-system, sans-serif';
    ctx.fillText('KEUNGGULAN UTAMA PRODUK', 78, 188);

    ctx.fillStyle = textMain;
    ctx.font = '700 44px Georgia, serif';
    ctx.fillText(`Kenapa Pilih ${template.name}?`, 78, 246, size - 156);

    // Compact authentic phone preview on the left
    drawTemplatePhoneMockup({
      ctx,
      template,
      coverImg,
      screenImg,
      x: 78,
      y: 288,
      w: 332,
      h: 640,
    });

    // 5 high-contrast selling point cards on the right
    const usps = [
      { title: 'Bebas Kirim Tamu Unlimited', desc: 'Tulis nama tamu personal otomatis tanpa batas.' },
      { title: 'RSVP & Doa Tamu Real-Time', desc: 'Pantau kehadiran & ucapan langsung dari HP.' },
      { title: 'Amplop Digital & Peta Maps', desc: 'Salin rekening 1 klik & navigasi lokasi akurat.' },
      { title: 'Musik Auto-Play & Galeri Foto', desc: 'Atmosfer romantis lengkap kisah cinta mempelai.' },
      { title: 'Gratis Revisi & Tanpa Ongkir', desc: 'Cek link preview dulu, aktif cepat siap sebar.' },
    ];

    usps.forEach((usp, idx) => {
      const cy = 288 + idx * 130;
      const cx0 = 446;
      const cw = 556;
      const ch = 112;
      ctx.fillStyle = isDark ? 'rgba(255,255,255,0.08)' : '#FFFFFF';
      drawRoundedRectPath(ctx, cx0, cy, cw, ch, 22);
      ctx.fill();
      ctx.strokeStyle = hexToRgba(readableAccent, 0.34);
      ctx.lineWidth = 2;
      ctx.stroke();

      ctx.fillStyle = marketColor;
      drawRoundedRectPath(ctx, cx0 + 22, cy + 30, 52, 52, 16);
      ctx.fill();
      ctx.fillStyle = '#FFFFFF';
      ctx.font = '800 26px system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('✓', cx0 + 48, cy + 65);
      ctx.textAlign = 'left';

      ctx.fillStyle = textMain;
      ctx.font = '700 24px Georgia, serif';
      ctx.fillText(usp.title, cx0 + 94, cy + 48, cw - 116);

      ctx.fillStyle = textMuted;
      ctx.font = '400 19px system-ui, -apple-system, sans-serif';
      ctx.fillText(usp.desc, cx0 + 94, cy + 80, cw - 116);
    });
  } else if (kind === 'cover') {
    const screenImg = screenCaptureSrc ? await loadImageSafe(screenCaptureSrc) : null;
    const imgSrc = template.previewImage || template.thumbnail || template.background?.imageUrl || '';
    const coverImg = screenImg ? null : await loadImageSafe(imgSrc);

    // Left Column Copy & Price
    ctx.fillStyle = readableAccent;
    ctx.font = '700 21px system-ui, -apple-system, sans-serif';
    ctx.fillText(`UNDANGAN WEBSITE · ${catLabel.toUpperCase()}`, 78, 198, 480);

    const headlineText = kit.headlineOverride?.trim() || template.name;
    ctx.fillStyle = textMain;
    ctx.font = '700 58px Georgia, serif';
    const headlineLines = wrapLines(ctx, headlineText, 480, 3);
    headlineLines.forEach((ln, idx) => {
      ctx.fillText(ln, 78, 266 + idx * 68, 482);
    });

    const afterTitleY = 266 + headlineLines.length * 68 + 12;

    ctx.fillStyle = textMuted;
    ctx.font = '500 23px system-ui, -apple-system, sans-serif';
    const subLines = wrapLines(ctx, kit.badgeText || template.description, 468, 3);
    subLines.forEach((ln, idx) => {
      ctx.fillText(ln, 78, afterTitleY + idx * 33, 470);
    });

    // Feature quick checks
    const checks = [
      'Bebas Tambah Tamu Unlimited',
      'Gratis Revisi & Aktif Cepat',
      'Musik Auto-Play + RSVP + Maps',
    ];
    const checksY = Math.min(585, Math.max(afterTitleY + subLines.length * 33 + 32, 535));
    checks.forEach((chk, i) => {
      const cy = checksY + i * 48;
      ctx.fillStyle = hexToRgba(primary, isDark ? 0.35 : 0.14);
      drawRoundedRectPath(ctx, 78, cy - 26, 36, 36, 18);
      ctx.fill();
      ctx.fillStyle = readableAccent;
      ctx.font = '700 22px system-ui, sans-serif';
      ctx.fillText('✓', 88, cy);

      ctx.fillStyle = textMain;
      ctx.font = '600 23px system-ui, -apple-system, sans-serif';
      ctx.fillText(chk, 128, cy, 430);
    });

    // Price Card Bottom Left
    const priceCardX = 78;
    const priceCardY = 740;
    const priceCardW = 478;
    const priceCardH = 212;
    ctx.fillStyle = isDark ? 'rgba(255,255,255,0.08)' : '#FFFFFF';
    drawRoundedRectPath(ctx, priceCardX, priceCardY, priceCardW, priceCardH, 28);
    ctx.fill();
    ctx.strokeStyle = hexToRgba(readableAccent, 0.38);
    ctx.lineWidth = 2;
    ctx.stroke();

    if (kit.originalPriceIdr > kit.promoPriceIdr) {
      ctx.fillStyle = textMuted;
      ctx.font = '500 24px system-ui, sans-serif';
      const strikeTxt = formatRupiah(kit.originalPriceIdr);
      ctx.fillText(strikeTxt, priceCardX + 30, priceCardY + 52);
      const sw = ctx.measureText(strikeTxt).width;
      ctx.strokeStyle = marketColor;
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(priceCardX + 28, priceCardY + 44);
      ctx.lineTo(priceCardX + 32 + sw, priceCardY + 44);
      ctx.stroke();
    }

    ctx.fillStyle = readablePriceAccent;
    ctx.font = '800 54px system-ui, -apple-system, sans-serif';
    ctx.fillText(formatRupiah(kit.promoPriceIdr), priceCardX + 30, priceCardY + 118, priceCardW - 60);

    const noShipBadge = 'SIAP PAKAI · TANPA ONGKIR';
    ctx.font = '700 18px system-ui, -apple-system, sans-serif';
    const maxPillW = priceCardW - 60;
    const badgeTextW = ctx.measureText(noShipBadge).width;
    const badgePillW = Math.min(maxPillW, Math.ceil(badgeTextW) + 48);
    const badgePillX = priceCardX + 30;
    const badgePillY = priceCardY + 142;
    const badgePillH = 44;
    ctx.fillStyle = marketColor;
    drawRoundedRectPath(ctx, badgePillX, badgePillY, badgePillW, badgePillH, 22);
    ctx.fill();
    ctx.fillStyle = '#FFFFFF';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(noShipBadge, badgePillX + badgePillW / 2, badgePillY + badgePillH / 2, badgePillW - 24);
    ctx.textAlign = 'left';
    ctx.textBaseline = 'alphabetic';

    // Right Column Smartphone Mockup — authentic live screenshot of the selected template!
    drawTemplatePhoneMockup({
      ctx,
      template,
      coverImg,
      screenImg,
      x: 592,
      y: 170,
      w: 412,
      h: 795,
    });
  } else if (kind === 'features') {
    ctx.fillStyle = readableAccent;
    ctx.font = '700 22px system-ui, sans-serif';
    ctx.fillText('FITUR LENGKAP UNDANGAN DIGITAL', 78, 195);

    ctx.fillStyle = textMain;
    ctx.font = '700 46px Georgia, serif';
    ctx.fillText(`Tema ${template.name}`, 78, 256, size - 156);

    const features = [
      {
        num: '01',
        title: 'Link Tamu Unlimited',
        desc: 'Kirim undangan personal dengan nama tamu otomatis (?to=Nama) tanpa batas kuota.',
      },
      {
        num: '02',
        title: 'Musik & Animasi Halus',
        desc: 'Lagu romantis putar otomatis dengan efek animasi kelopak & transisi sinematik.',
      },
      {
        num: '03',
        title: 'RSVP & Buku Tamu Live',
        desc: 'Tamu konfirmasi hadir/tidak hadir beserta doa restu langsung masuk real-time.',
      },
      {
        num: '04',
        title: 'Peta Google Maps Akurat',
        desc: 'Tombol navigasi langsung ke titik lokasi Akad Nikah dan Resepsi acara.',
      },
      {
        num: '05',
        title: 'Amplop Digital & Hadiah',
        desc: 'Tampilkan nomor rekening bank & e-wallet dengan fitur salin nomor 1 klik.',
      },
      {
        num: '06',
        title: 'Galeri & Kisah Cinta',
        desc: 'Tampilkan foto prewedding elegan + timeline perjalanan cinta kedua mempelai.',
      },
    ];

    const cardW = 445;
    const cardH = 195;
    const startX = 78;
    const startY = 305;
    const gapX = 34;
    const gapY = 28;

    features.forEach((feat, i) => {
      const col = i % 2;
      const row = Math.floor(i / 2);
      const x = startX + col * (cardW + gapX);
      const y = startY + row * (cardH + gapY);

      ctx.fillStyle = isDark ? 'rgba(255,255,255,0.07)' : '#FFFFFF';
      drawRoundedRectPath(ctx, x, y, cardW, cardH, 24);
      ctx.fill();
      ctx.strokeStyle = hexToRgba(readableAccent, 0.3);
      ctx.lineWidth = 2;
      ctx.stroke();

      ctx.fillStyle = hexToRgba(primary, isDark ? 0.45 : 0.14);
      drawRoundedRectPath(ctx, x + 24, y + 24, 52, 40, 12);
      ctx.fill();
      ctx.fillStyle = readableAccent;
      ctx.font = '800 20px system-ui, sans-serif';
      ctx.fillText(feat.num, x + 36, y + 51);

      ctx.fillStyle = textMain;
      ctx.font = '700 25px Georgia, serif';
      ctx.fillText(feat.title, x + 92, y + 53, cardW - 114);

      ctx.fillStyle = textMuted;
      ctx.font = '400 20px system-ui, sans-serif';
      const lines = wrapLines(ctx, feat.desc, cardW - 48, 3);
      lines.forEach((ln, li) => {
        ctx.fillText(ln, x + 24, y + 104 + li * 30);
      });
    });
  } else if (kind === 'how_to_order') {
    ctx.fillStyle = readableAccent;
    ctx.font = '700 22px system-ui, sans-serif';
    ctx.fillText(
      `PANDUAN ORDER ${platform === 'shopee' ? 'SHOPEE' : 'TOKOPEDIA'}`,
      78,
      195
    );

    ctx.fillStyle = textMain;
    ctx.font = '700 48px Georgia, serif';
    ctx.fillText('4 Langkah Mudah Siap Sebar', 78, 256, size - 156);

    const steps = [
      {
        num: '1',
        title: `Checkout Tema "${template.name}"`,
        desc: `Pilih varian masa aktif lalu lakukan pembayaran di ${platform === 'shopee' ? 'Shopee' : 'Tokopedia'} (tanpa ongkir fisik).`,
      },
      {
        num: '2',
        title: 'Kirim Data & Foto via Chat Toko',
        desc: 'Admin mengirim formulir data mempelai, jadwal akad/resepsi, titik maps, rekening & foto galeri.',
      },
      {
        num: '3',
        title: 'Cek Preview & Gratis Revisi',
        desc: 'Link preview dikirim ke chat toko. Anda bebas cek teks, foto & detail hingga benar-benar pas.',
      },
      {
        num: '4',
        title: 'Undangan Siap Disebar ke Tamu',
        desc: 'Terima link jadi lengkap dengan fitur nama tamu otomatis untuk dibagikan ke keluarga & sahabat.',
      },
    ];

    steps.forEach((st, idx) => {
      const y = 308 + idx * 155;
      ctx.fillStyle = isDark ? 'rgba(255,255,255,0.07)' : '#FFFFFF';
      drawRoundedRectPath(ctx, 78, y, size - 156, 132, 24);
      ctx.fill();
      ctx.strokeStyle = hexToRgba(readableAccent, 0.3);
      ctx.lineWidth = 2;
      ctx.stroke();

      ctx.fillStyle = marketColor;
      drawRoundedRectPath(ctx, 106, y + 32, 68, 68, 20);
      ctx.fill();
      ctx.fillStyle = '#FFFFFF';
      ctx.font = '800 32px system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(st.num, 140, y + 77);
      ctx.textAlign = 'left';

      ctx.fillStyle = textMain;
      ctx.font = '700 26px Georgia, serif';
      ctx.fillText(st.title, 198, y + 52, size - 304);

      ctx.fillStyle = textMuted;
      ctx.font = '400 21px system-ui, sans-serif';
      const lines = wrapLines(ctx, st.desc, size - 304, 2);
      lines.forEach((ln, li) => {
        ctx.fillText(ln, 198, y + 88 + li * 28);
      });
    });
  } else {
    // variants slide
    ctx.fillStyle = readableAccent;
    ctx.font = '700 22px system-ui, sans-serif';
    ctx.fillText('PILIHAN VARIAN CHECKOUT', 78, 195);

    ctx.fillStyle = textMain;
    ctx.font = '700 46px Georgia, serif';
    ctx.fillText(`Paket Tema ${template.name}`, 78, 254, size - 156);

    const parsedTiers = (kit.packageTiersNote || '')
      .split('\n')
      .map((l) => l.trim())
      .filter(Boolean)
      .slice(0, 3);

    const tiers = [
      {
        tag: 'PAKET HEMAT',
        name: 'Varian Reguler',
        price: formatRupiah(kit.promoPriceIdr),
        desc:
          parsedTiers[0] ||
          'Link aktif 6 bulan, bebas tambah nama tamu unlimited, musik latar & Google Maps.',
        featured: false,
      },
      {
        tag: 'PALING LARIS',
        name: 'Varian Premium',
        price: formatRupiah(Math.round(kit.promoPriceIdr * 1.45)),
        desc:
          parsedTiers[1] ||
          'Link aktif 1 tahun penuh, gratis revisi detail, RSVP real-time & amplop digital QR.',
        featured: true,
      },
      {
        tag: 'PRIORITAS',
        name: 'Varian Express',
        price: formatRupiah(Math.round(kit.promoPriceIdr * 1.9)),
        desc:
          parsedTiers[2] ||
          'Pengerjaan kilat prioritas < 3 jam + bantu input seluruh daftar foto & lagu pilihan.',
        featured: false,
      },
    ];

    tiers.forEach((tier, i) => {
      const y = 308 + i * 198;
      ctx.fillStyle = tier.featured
        ? isDark
          ? 'rgba(223,186,116,0.16)'
          : '#FFF9EE'
        : isDark
          ? 'rgba(255,255,255,0.07)'
          : '#FFFFFF';
      drawRoundedRectPath(ctx, 78, y, size - 156, 174, 26);
      ctx.fill();
      ctx.strokeStyle = tier.featured ? readableAccent : hexToRgba(readableAccent, 0.3);
      ctx.lineWidth = tier.featured ? 3 : 2;
      ctx.stroke();

      ctx.font = '700 16px system-ui, sans-serif';
      const tagPillW = Math.max(150, Math.ceil(ctx.measureText(tier.tag).width) + 36);
      ctx.fillStyle = tier.featured ? marketColor : hexToRgba(primary, isDark ? 0.32 : 0.14);
      drawRoundedRectPath(ctx, 108, y + 26, tagPillW, 34, 12);
      ctx.fill();
      ctx.fillStyle = tier.featured ? '#FFFFFF' : readableAccent;
      ctx.textAlign = 'center';
      ctx.fillText(tier.tag, 108 + tagPillW / 2, y + 49);
      ctx.textAlign = 'left';

      ctx.fillStyle = textMain;
      ctx.font = '700 32px Georgia, serif';
      ctx.fillText(tier.name, 108, y + 100);

      ctx.fillStyle = readableAccent;
      ctx.font = '800 36px system-ui, sans-serif';
      ctx.textAlign = 'right';
      ctx.fillText(tier.price, size - 108, y + 66);
      ctx.textAlign = 'left';

      ctx.fillStyle = textMuted;
      ctx.font = '400 21px system-ui, sans-serif';
      const lines = wrapLines(ctx, tier.desc, size - 390, 2);
      lines.forEach((ln, li) => {
        ctx.fillText(ln, 108, y + 136 + li * 27);
      });
    });
  }

  // Bottom Store Footer Strip (marketplace-safe: no external domain or pixel dimension)
  ctx.fillStyle = textMuted;
  ctx.font = '500 19px system-ui, -apple-system, sans-serif';
  ctx.fillText('Pemesanan & Preview Tema via Chat Toko', 78, size - 68, 520);
  ctx.textAlign = 'right';
  ctx.fillStyle = readableAccent;
  ctx.font = '700 19px system-ui, -apple-system, sans-serif';
  ctx.fillText(`Tema ${template.name}`, size - 78, size - 68, 420);
  ctx.textAlign = 'left';

  return new Promise((resolve, reject) => {
    canvas.toBlob((blob) => {
      if (!blob) reject(new Error('Gagal menghasilkan PNG slide marketplace.'));
      else resolve(blob);
    }, 'image/png');
  });
}

export async function compressImageFileToDataUrl(
  file: File,
  maxDim = 900,
  maxDataUrlChars = 98000
): Promise<string> {
  const objectUrl = URL.createObjectURL(file);
  try {
    const img = await loadImageSafe(objectUrl);
    if (!img) throw new Error('File gambar tidak dapat dibaca.');
    const scale = Math.min(1, maxDim / Math.max(img.width, img.height));
    const w = Math.max(1, Math.round(img.width * scale));
    const h = Math.max(1, Math.round(img.height * scale));
    const canvas = document.createElement('canvas');
    canvas.width = w;
    canvas.height = h;
    const ctx = canvas.getContext('2d');
    if (!ctx) throw new Error('Canvas tidak tersedia.');
    ctx.drawImage(img, 0, 0, w, h);

    for (const quality of [0.82, 0.7, 0.58, 0.45]) {
      const out = canvas.toDataURL('image/jpeg', quality);
      if (out.length <= maxDataUrlChars) return out;
    }
    throw new Error(
      'Ukuran gambar masih terlalu besar setelah kompresi. Gunakan gambar lebih kecil atau masukkan tautan URL.'
    );
  } finally {
    URL.revokeObjectURL(objectUrl);
  }
}

export function dataUrlToUint8Array(dataUrl: string): Uint8Array {
  const base64 = dataUrl.split(',')[1] || '';
  const binary = atob(base64);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) {
    bytes[i] = binary.charCodeAt(i);
  }
  return bytes;
}

// ==================== PURE TS UNCOMPRESSED ZIP (PKZIP STORE) ====================

const CRC32_TABLE = (() => {
  const tbl = new Uint32Array(256);
  for (let n = 0; n < 256; n++) {
    let c = n;
    for (let k = 0; k < 8; k++) {
      c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    }
    tbl[n] = c >>> 0;
  }
  return tbl;
})();

function crc32(bytes: Uint8Array): number {
  let c = 0xffffffff;
  for (let i = 0; i < bytes.length; i++) {
    c = CRC32_TABLE[(c ^ bytes[i]) & 0xff] ^ (c >>> 8);
  }
  return (c ^ 0xffffffff) >>> 0;
}

export function buildZipArchive(entries: Array<{ name: string; data: Uint8Array }>): Blob {
  const encoder = new TextEncoder();
  const localParts: Uint8Array[] = [];
  const centralParts: Uint8Array[] = [];
  let offset = 0;

  const now = new Date();
  const dosTime =
    ((now.getHours() & 0x1f) << 11) |
    ((now.getMinutes() & 0x3f) << 5) |
    ((now.getSeconds() >> 1) & 0x1f);
  const dosDate =
    (((Math.max(1980, now.getFullYear()) - 1980) & 0x7f) << 9) |
    (((now.getMonth() + 1) & 0x0f) << 5) |
    (now.getDate() & 0x1f);

  for (const entry of entries) {
    const cleanName = entry.name.replace(/^\/+/, '');
    const nameBytes = encoder.encode(cleanName);
    const data = entry.data;
    const sum = crc32(data);

    // Local file header (30 bytes + filename)
    const localHeader = new Uint8Array(30 + nameBytes.length);
    const lv = new DataView(localHeader.buffer);
    lv.setUint32(0, 0x04034b50, true);
    lv.setUint16(4, 20, true);
    lv.setUint16(6, 0x0800, true); // UTF-8 filename flag
    lv.setUint16(8, 0, true); // STORE method
    lv.setUint16(10, dosTime, true);
    lv.setUint16(12, dosDate, true);
    lv.setUint32(14, sum, true);
    lv.setUint32(18, data.length, true);
    lv.setUint32(22, data.length, true);
    lv.setUint16(26, nameBytes.length, true);
    lv.setUint16(28, 0, true);
    localHeader.set(nameBytes, 30);

    localParts.push(localHeader, data);

    // Central directory header (46 bytes + filename)
    const centralHeader = new Uint8Array(46 + nameBytes.length);
    const cv = new DataView(centralHeader.buffer);
    cv.setUint32(0, 0x02014b50, true);
    cv.setUint16(4, 20, true);
    cv.setUint16(6, 20, true);
    cv.setUint16(8, 0x0800, true);
    cv.setUint16(10, 0, true);
    cv.setUint16(12, dosTime, true);
    cv.setUint16(14, dosDate, true);
    cv.setUint32(16, sum, true);
    cv.setUint32(20, data.length, true);
    cv.setUint32(24, data.length, true);
    cv.setUint16(28, nameBytes.length, true);
    cv.setUint16(30, 0, true);
    cv.setUint16(32, 0, true);
    cv.setUint16(34, 0, true);
    cv.setUint16(36, 0, true);
    cv.setUint32(38, 0, true);
    cv.setUint32(42, offset, true);
    centralHeader.set(nameBytes, 46);

    centralParts.push(centralHeader);
    offset += localHeader.length + data.length;
  }

  let centralSize = 0;
  for (const part of centralParts) centralSize += part.length;

  const endRecord = new Uint8Array(22);
  const ev = new DataView(endRecord.buffer);
  ev.setUint32(0, 0x06054b50, true);
  ev.setUint16(4, 0, true);
  ev.setUint16(6, 0, true);
  ev.setUint16(8, entries.length, true);
  ev.setUint16(10, entries.length, true);
  ev.setUint32(12, centralSize, true);
  ev.setUint32(16, offset, true);
  ev.setUint16(20, 0, true);

  return new Blob([...(localParts as BlobPart[]), ...(centralParts as BlobPart[]), endRecord as BlobPart], {
    type: 'application/zip',
  });
}

export function customFileToZipEntry(
  customFile: MarketplaceKitCustomFile,
  index: number
): { name: string; data: Uint8Array } | null {
  const safeName = (customFile.fileName || `tambahan-${index + 1}`)
    .replace(/[^a-zA-Z0-9._-]/g, '-')
    .slice(0, 80);
  const encoder = new TextEncoder();

  if (customFile.fileType === 'image' && customFile.urlOrContent.startsWith('data:image/')) {
    return {
      name: `tambahan-${String(index + 1).padStart(2, '0')}-${safeName.endsWith('.jpg') || safeName.endsWith('.png') ? safeName : `${safeName}.jpg`}`,
      data: dataUrlToUint8Array(customFile.urlOrContent),
    };
  }

  if (customFile.fileType === 'text_note') {
    return {
      name: `tambahan-${String(index + 1).padStart(2, '0')}-${safeName.endsWith('.txt') ? safeName : `${safeName}.txt`}`,
      data: encoder.encode(`${customFile.description ? `${customFile.description}\n\n` : ''}${customFile.urlOrContent}`),
    };
  }

  // video_link or asset_link or external URL image
  const linkInfo = [
    `Nama Aset : ${customFile.fileName}`,
    `Kanal     : ${customFile.channel === 'both' ? 'Shopee & Tokopedia' : customFile.channel}`,
    `Tipe      : ${customFile.fileType}`,
    customFile.description ? `Catatan   : ${customFile.description}` : '',
    `Tautan    : ${customFile.urlOrContent}`,
  ]
    .filter(Boolean)
    .join('\n');

  return {
    name: `tambahan-${String(index + 1).padStart(2, '0')}-${safeName}.txt`,
    data: encoder.encode(linkInfo),
  };
}
