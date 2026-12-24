import { GoogleGenAI } from '@google/genai';

// ==================== AI PROVIDER ABSTRACTION LAYER ====================

export interface AiDesignRequest {
  prompt: string;
  stylePreference?: string;
  mainColor?: string;
  secondaryColor?: string;
  typographyPreference?: string;
  backgroundPreference?: string;
  decorativePreference?: string;
  layoutPreference?: string;
  animationPreference?: string;
  elementToRegenerate?: 'all' | 'palette' | 'typography' | 'wording' | 'layout' | 'cover';
  variationSeed?: number;
  previousConceptTitle?: string;
  previousTemplateId?: string;
  demoMode?: boolean;
  providerId?: string;
}

export interface AiDesignResponse {
  mode: 'live_api' | 'demo_mode';
  provider: string;
  model: string;
  estimatedCostUsd: number;
  conceptTitle: string;
  conceptSummary: string;
  recommendedTemplateId: string;
  palette: {
    primary: string;
    secondary: string;
    background: string;
    surface: string;
    text: string;
    accent: string;
  };
  typography: {
    displayFont: string;
    bodyFont: string;
    styleNote: string;
  };
  background: {
    type: 'ivory-linen' | 'floral-wash' | 'dark-velvet' | 'botanical-mist' | 'minimal-paper';
    description: string;
  };
  decorative: {
    ornament:
      | 'white-roses'
      | 'gold-filigree'
      | 'minimal-line'
      | 'blush-petals'
      | 'botanical-petals'
      | 'garden-butterfly'
      | 'rustic-wreath'
      | 'olive-botanical'
      | 'batik-corner'
      | 'islamic-arch'
      | 'editorial-rule'
      | 'songket-crest';
    description: string;
  };
  layout: {
    heroStyle: 'framed-arch' | 'editorial-split' | 'minimal-monogram' | 'royal-crest';
    spacing: 'airy' | 'balanced' | 'compact';
    suggestedOrder: string[];
  };
  animation:
    | 'fade-up'
    | 'floral-drift'
    | 'royal-reveal'
    | 'slide-right'
    | 'slide-left'
    | 'zoom-soft'
    | 'curtain-rise'
    | 'minimal-clean';
  wording: {
    openingQuote: string;
    invitationHeadline: string;
    ceremonyLead: string;
    closingNote: string;
  };
  coverDesign: {
    monogramStyle: string;
    tagline: string;
    ctaLabel: string;
  };
  customTheme: {
    themeId: string;
    heroComposition:
      | 'carousel-spotlight'
      | 'carousel-arch-frame'
      | 'carousel-polaroid-stack'
      | 'carousel-editorial-cover'
      | 'royal-crested-stage'
      | 'split-editorial-cover'
      | 'floating-glass-portrait'
      | 'arch-sanctuary';
    usesPhotoCarousel: boolean;
    carouselStyle:
      | 'luxury-gold-stage'
      | 'floating-polaroid'
      | 'editorial-spread'
      | 'coverflow-3d'
      | 'arch-atelier';
    heroFrameShape:
      | 'double-gold-rect'
      | 'scalloped-arch'
      | 'oval-medallion'
      | 'full-bleed-filigree'
      | 'editorial-border';
    cardSurfaceStyle:
      | 'smoked-glass'
      | 'gilded-obsidian'
      | 'soft-translucent'
      | 'editorial-hairline'
      | 'alabaster-card';
    cardRadius: string;
    profileStyle:
      | 'ogee-medallion'
      | 'sand-botanical-cards'
      | 'full-photo-card'
      | 'arch-sanctuary'
      | 'editorial-split'
      | 'polaroid-tilt'
      | 'diamond-crest'
      | 'overlap-showcase'
      | 'botanical-oval'
      | 'classic-circle';
    countdownStyle:
      | 'sand-colon-bar'
      | 'arch-capsule'
      | 'royal-grid'
      | 'editorial-strip'
      | 'botanical-pill'
      | 'photo-banner';
    eventStyle:
      | 'highland-chapel-card'
      | 'arched-sanctuary'
      | 'gilded-plaque'
      | 'editorial-ledger'
      | 'garden-card'
      | 'postcard-stamp'
      | 'photo-backdrop-card';
    storyStyle:
      | 'highland-dome-story'
      | 'sand-story-spray'
      | 'vertical-timeline'
      | 'editorial-chapters'
      | 'royal-chronicle'
      | 'postcard-notes'
      | 'photo-magazine';
    galleryStyle:
      | 'sand-journal-grid'
      | 'arched-mosaic'
      | 'editorial-filmstrip'
      | 'polaroid-keepsake'
      | 'gilded-gallery'
      | 'masonry-showcase';
    ambientEffect: 'gold-dust' | 'falling-petals' | 'soft-glow' | 'minimal';
    navStyle: 'floating-pill' | 'sticky-dock' | 'floating-orb' | 'hamburger-drawer';
    sectionKickers: {
      heroKicker: string;
      quoteKicker: string;
      coupleKicker: string;
      coupleTitle: string;
      eventsKicker: string;
      eventsTitle: string;
      storyKicker: string;
      galleryKicker: string;
      rsvpKicker: string;
      giftKicker: string;
    };
  };
}

export interface AiImageRequest {
  prompt: string;
  stylePreference?: string;
  mainColor?: string;
  secondaryColor?: string;
  backgroundPreference?: string;
  decorativePreference?: string;
  overlayTone?: 'dark' | 'light';
  variationSeed?: number;
}

export interface AiImageResponse {
  mode: 'live_api';
  provider: string;
  model: string;
  slotIndex: number;
  imageDataUrl: string;
  overlayTone: 'dark' | 'light';
  promptUsed: string;
}

export interface AiProviderAdapter {
  id: string;
  name: string;
  model: string;
  isConfigured: () => boolean;
  generateDesign: (req: AiDesignRequest) => Promise<AiDesignResponse>;
}

const VALID_TEMPLATE_IDS = [
  'tpl-lumina-fullbleed-modern',
  'tpl-korean-romance-atelier',
  'tpl-carousel-cinema-noir',
  'tpl-carousel-polaroid-story',
  'tpl-carousel-editorial-vogue',
  'tpl-carousel-3d-coverflow',
  'tpl-carousel-atelier-arch',
  'tpl-misty-sage-highland',
  'tpl-sakura-mist-garden',
  'tpl-azure-hydrangea-mist',
  'tpl-lavender-valley-mist',
  'tpl-sand-botanical',
  'tpl-classic-ivory',
  'tpl-luxury-obsidian',
  'tpl-minimalist-linen',
  'tpl-floral-rose',
  'tpl-rustic-terracotta',
  'tpl-botanical-sage',
  'tpl-traditional-javanese',
  'tpl-islamic-emerald',
  'tpl-modern-editorial',
  'tpl-cultural-heritage',
  'tpl-classic-pearl-velvet',
  'tpl-luxury-burgundy-noir',
  'tpl-minimal-nordic-stone',
  'tpl-floral-camellia-dusk',
  'tpl-rustic-pinewood-amber',
  'tpl-botanical-jade-fern',
  'tpl-traditional-sunda-ivory',
  'tpl-islamic-cordoba-sapphire',
  'tpl-modern-champagne-noir',
  'tpl-heritage-minang-gold',
  'tpl-garden-wisteria-dream',
  'tpl-garden-rose-conservatory',
  'tpl-garden-sunflower-meadow',
  'tpl-garden-tulip-aurora',
  'tpl-garden-lotus-pond',
  'tpl-botanical-magnolia-breeze',
  'tpl-botanical-jasmine-courtyard',
  'tpl-botanical-peony-herbarium',
  'tpl-botanical-olive-blossom',
  'tpl-botanical-night-camellia',
  'tpl-heritage-batak-crimson',
  'tpl-botanical-sage-watercolor',
  'tpl-luxury-noir-aysha',
  'tpl-islamic-golden-lantern',
  'tpl-cultural-phinisi-blush',
];

const VALID_DISPLAY_FONTS = [
  'Playfair Display',
  'Cormorant Garamond',
  'Great Vibes',
  'Alex Brush',
  'Cinzel',
  'Bodoni Moda',
  'Plus Jakarta Sans',
] as const;

const VALID_BODY_FONTS = [
  'Plus Jakarta Sans',
  'Cormorant Garamond',
  'Lora',
  'DM Sans',
  'Poppins',
  'Playfair Display',
] as const;

const VALID_BG_TYPES = ['ivory-linen', 'floral-wash', 'dark-velvet', 'botanical-mist', 'minimal-paper'] as const;

const VALID_ORNAMENTS = [
  'white-roses',
  'gold-filigree',
  'minimal-line',
  'blush-petals',
  'rustic-wreath',
  'olive-botanical',
  'batik-corner',
  'islamic-arch',
  'editorial-rule',
  'songket-crest',
] as const;

const VALID_HERO_STYLES = ['framed-arch', 'editorial-split', 'minimal-monogram', 'royal-crest'] as const;
const VALID_SPACINGS = ['airy', 'balanced', 'compact'] as const;

const VALID_ANIMATIONS = [
  'fade-up',
  'floral-drift',
  'royal-reveal',
  'slide-right',
  'slide-left',
  'zoom-soft',
  'curtain-rise',
  'minimal-clean',
] as const;

const VALID_HERO_COMPOSITIONS = [
  'carousel-spotlight',
  'carousel-arch-frame',
  'carousel-polaroid-stack',
  'carousel-editorial-cover',
  'royal-crested-stage',
  'split-editorial-cover',
  'floating-glass-portrait',
  'arch-sanctuary',
] as const;

const VALID_CAROUSEL_STYLES = [
  'luxury-gold-stage',
  'floating-polaroid',
  'editorial-spread',
  'coverflow-3d',
  'arch-atelier',
] as const;

const VALID_HERO_FRAME_SHAPES = [
  'double-gold-rect',
  'scalloped-arch',
  'oval-medallion',
  'full-bleed-filigree',
  'editorial-border',
] as const;

const VALID_CARD_SURFACES = [
  'smoked-glass',
  'gilded-obsidian',
  'soft-translucent',
  'editorial-hairline',
  'alabaster-card',
] as const;

const VALID_PROFILE_STYLES = [
  'full-photo-card',
  'arch-sanctuary',
  'editorial-split',
  'polaroid-tilt',
  'diamond-crest',
  'overlap-showcase',
  'botanical-oval',
  'classic-circle',
] as const;

const VALID_COUNTDOWN_STYLES = [
  'photo-banner',
  'royal-grid',
  'editorial-strip',
  'arch-capsule',
  'sand-colon-bar',
  'botanical-pill',
] as const;

const VALID_EVENT_STYLES = [
  'photo-backdrop-card',
  'gilded-plaque',
  'arched-sanctuary',
  'editorial-ledger',
  'garden-card',
  'postcard-stamp',
] as const;

const VALID_STORY_STYLES = [
  'photo-magazine',
  'editorial-chapters',
  'royal-chronicle',
  'vertical-timeline',
  'postcard-notes',
] as const;

const VALID_GALLERY_STYLES = [
  'masonry-showcase',
  'gilded-gallery',
  'editorial-filmstrip',
  'polaroid-keepsake',
  'arched-mosaic',
  'sand-journal-grid',
] as const;

const VALID_AMBIENT_EFFECTS = ['gold-dust', 'falling-petals', 'soft-glow', 'minimal'] as const;
const VALID_NAV_STYLES = ['floating-pill', 'sticky-dock', 'floating-orb', 'hamburger-drawer'] as const;

const DESIGN_RESPONSE_SCHEMA = {
  type: 'object',
  properties: {
    conceptTitle: { type: 'string' },
    conceptSummary: { type: 'string' },
    recommendedTemplateId: { type: 'string', enum: VALID_TEMPLATE_IDS },
    palette: {
      type: 'object',
      properties: {
        primary: { type: 'string' },
        secondary: { type: 'string' },
        background: { type: 'string' },
        surface: { type: 'string' },
        text: { type: 'string' },
        accent: { type: 'string' },
      },
      required: ['primary', 'secondary', 'background', 'surface', 'text', 'accent'],
    },
    typography: {
      type: 'object',
      properties: {
        displayFont: { type: 'string', enum: [...VALID_DISPLAY_FONTS] },
        bodyFont: { type: 'string', enum: [...VALID_BODY_FONTS] },
        styleNote: { type: 'string' },
      },
      required: ['displayFont', 'bodyFont', 'styleNote'],
    },
    background: {
      type: 'object',
      properties: {
        type: { type: 'string', enum: [...VALID_BG_TYPES] },
        description: { type: 'string' },
      },
      required: ['type', 'description'],
    },
    decorative: {
      type: 'object',
      properties: {
        ornament: { type: 'string', enum: [...VALID_ORNAMENTS] },
        description: { type: 'string' },
      },
      required: ['ornament', 'description'],
    },
    layout: {
      type: 'object',
      properties: {
        heroStyle: { type: 'string', enum: [...VALID_HERO_STYLES] },
        spacing: { type: 'string', enum: [...VALID_SPACINGS] },
        suggestedOrder: { type: 'array', items: { type: 'string' } },
      },
      required: ['heroStyle', 'spacing', 'suggestedOrder'],
    },
    animation: { type: 'string', enum: [...VALID_ANIMATIONS] },
    wording: {
      type: 'object',
      properties: {
        openingQuote: { type: 'string' },
        invitationHeadline: { type: 'string' },
        ceremonyLead: { type: 'string' },
        closingNote: { type: 'string' },
      },
      required: ['openingQuote', 'invitationHeadline', 'ceremonyLead', 'closingNote'],
    },
    coverDesign: {
      type: 'object',
      properties: {
        monogramStyle: { type: 'string' },
        tagline: { type: 'string' },
        ctaLabel: { type: 'string' },
      },
      required: ['monogramStyle', 'tagline', 'ctaLabel'],
    },
    customTheme: {
      type: 'object',
      properties: {
        heroComposition: { type: 'string', enum: [...VALID_HERO_COMPOSITIONS] },
        usesPhotoCarousel: { type: 'boolean' },
        carouselStyle: { type: 'string', enum: [...VALID_CAROUSEL_STYLES] },
        heroFrameShape: { type: 'string', enum: [...VALID_HERO_FRAME_SHAPES] },
        cardSurfaceStyle: { type: 'string', enum: [...VALID_CARD_SURFACES] },
        cardRadius: { type: 'string' },
        profileStyle: { type: 'string', enum: [...VALID_PROFILE_STYLES] },
        countdownStyle: { type: 'string', enum: [...VALID_COUNTDOWN_STYLES] },
        eventStyle: { type: 'string', enum: [...VALID_EVENT_STYLES] },
        storyStyle: { type: 'string', enum: [...VALID_STORY_STYLES] },
        galleryStyle: { type: 'string', enum: [...VALID_GALLERY_STYLES] },
        ambientEffect: { type: 'string', enum: [...VALID_AMBIENT_EFFECTS] },
        navStyle: { type: 'string', enum: [...VALID_NAV_STYLES] },
        sectionKickers: {
          type: 'object',
          properties: {
            heroKicker: { type: 'string' },
            quoteKicker: { type: 'string' },
            coupleKicker: { type: 'string' },
            coupleTitle: { type: 'string' },
            eventsKicker: { type: 'string' },
            eventsTitle: { type: 'string' },
            storyKicker: { type: 'string' },
            galleryKicker: { type: 'string' },
            rsvpKicker: { type: 'string' },
            giftKicker: { type: 'string' },
          },
          required: [
            'heroKicker',
            'quoteKicker',
            'coupleKicker',
            'coupleTitle',
            'eventsKicker',
            'eventsTitle',
            'storyKicker',
            'galleryKicker',
            'rsvpKicker',
            'giftKicker',
          ],
        },
      },
      required: [
        'heroComposition',
        'usesPhotoCarousel',
        'carouselStyle',
        'heroFrameShape',
        'cardSurfaceStyle',
        'profileStyle',
        'countdownStyle',
        'eventStyle',
        'storyStyle',
        'galleryStyle',
        'ambientEffect',
        'navStyle',
        'sectionKickers',
      ],
    },
  },
  required: [
    'conceptTitle',
    'conceptSummary',
    'recommendedTemplateId',
    'palette',
    'typography',
    'background',
    'decorative',
    'layout',
    'animation',
    'wording',
    'coverDesign',
    'customTheme',
  ],
};

function mapTypographyPreference(pref?: string): { displayFont: string; bodyFont: string } | null {
  if (!pref) return null;
  const lower = pref.toLowerCase();
  if (lower.includes('great vibes') || lower.includes('kaligrafi')) {
    return { displayFont: 'Great Vibes', bodyFont: 'Cormorant Garamond' };
  }
  if (lower.includes('alex brush') || lower.includes('skrip')) {
    return { displayFont: 'Alex Brush', bodyFont: 'Plus Jakarta Sans' };
  }
  if (lower.includes('cinzel') || lower.includes('kerajaan')) {
    return { displayFont: 'Cinzel', bodyFont: 'Lora' };
  }
  if (lower.includes('bodoni') || lower.includes('vogue')) {
    return { displayFont: 'Bodoni Moda', bodyFont: 'DM Sans' };
  }
  if (lower.includes('modern sans') || lower.includes('sans modern')) {
    return { displayFont: 'Plus Jakarta Sans', bodyFont: 'Plus Jakarta Sans' };
  }
  if (lower.includes('editorial')) {
    return { displayFont: 'Cormorant Garamond', bodyFont: 'DM Sans' };
  }
  if (lower.includes('serif mewah')) {
    return { displayFont: 'Playfair Display', bodyFont: 'Plus Jakarta Sans' };
  }
  return null;
}

function buildPromptInstructions(req: AiDesignRequest) {
  const mappedTypo = mapTypographyPreference(req.typographyPreference);
  const systemInstruction = [
    'Anda adalah Senior Art Director Undangan Pernikahan Digital untuk e-Moment.',
    'Hasilkan SATU objek JSON valid TANPA markdown, TANPA komentar, TANPA trailing comma, TANPA penjelasan di luar JSON.',
    'Jangan pernah memakai tanda kutip ganda (") di dalam nilai teks string; gunakan tanda kutip tunggal atau tanda kurung tipografi (« »). Jangan gunakan baris baru mentah di dalam string.',
    'Semua teks conceptTitle, conceptSummary, styleNote, description, wording, dan coverDesign WAJIB dalam Bahasa Indonesia yang segar, puitis, dan berbeda di setiap permintaan.',
    'Jangan pernah mengarang nama mempelai, tanggal, atau lokasi.',
    'Gunakan kode warna hex 6 digit yang valid dengan kontras teks-latar yang sangat jelas (teks gelap untuk latar terang, teks terang untuk latar gelap).',
    'Patuhi preferensi utama di dalam deskripsi pengguna secara ketat — JANGAN kembali ke tema gelap/hitam/noir atau emas-gading bila pengguna meminta taman bunga/garden flower/sakura/biru/ungu lavender/sage/pastel/minimalis.',
    'ATURAN CAROUSEL KETAT: Set usesPhotoCarousel=true HANYA jika pengguna secara eksplisit menyebut kata carousel, crousel, karosel, slide, slideshow, atau layar foto. Bila pengguna TIDAK menyebut kata-kata tersebut (misal hanya meminta taman bunga, romantis, mewah, elegan, adat, islami, atau minimalis), WAJIB set usesPhotoCarousel=false dan JANGAN pilih template tpl-carousel-* maupun heroComposition carousel-*.',
    'ATURAN TEMA GARDEN / FLORAL / BUNGA: Bila pengguna meminta garden, taman bunga, flower, floral, sakura, mawar, peony, botani, bermekaran, atau alam romantis TANPA meminta latar gelap/hitam/malam, WAJIB gunakan latar terang hangat/pastel (seperti #FAF6F0, #FBF4F5, atau #F1F6F0), teks gelap kontras tinggi (#2B3329 atau #3A272D), background.type="floral-wash", ornament="botanical-petals" atau "blush-petals", dan ambientEffect="falling-petals".',
    'Anda juga WAJIB merancang objek customTheme secara kreatif dan unik dari nol: tentukan heroComposition, usesPhotoCarousel, carouselStyle, heroFrameShape, cardSurfaceStyle, profileStyle, countdownStyle, eventStyle, storyStyle, galleryStyle, ambientEffect, navStyle, serta sectionKickers dalam Bahasa Indonesia yang puitis sesuai konsep prompt.',
    'Jika pengguna menyebut latar gelap / hitam / malam / beludru hitam, WAJIB gunakan background.type="dark-velvet", background hex sangat gelap (#0B0A09 atau #141210), surface gelap (#161412), text terang (#F7F2E8), serta ambientEffect="gold-dust" atau "soft-glow".',
    `Pilih recommendedTemplateId persis dari: ${VALID_TEMPLATE_IDS.join(', ')}.`,
    `Pilih displayFont persis dari: ${VALID_DISPLAY_FONTS.join(', ')}.`,
    `Pilih bodyFont persis dari: ${VALID_BODY_FONTS.join(', ')}.`,
    `Pilih ornament persis dari: ${VALID_ORNAMENTS.join(', ')}.`,
    `Pilih animation persis dari: ${VALID_ANIMATIONS.join(', ')}.`,
    'Struktur JSON wajib memiliki kunci: conceptTitle, conceptSummary, recommendedTemplateId, palette {primary,secondary,background,surface,text,accent}, typography {displayFont,bodyFont,styleNote}, background {type,description}, decorative {ornament,description}, layout {heroStyle,spacing,suggestedOrder}, animation, wording {openingQuote,invitationHeadline,ceremonyLead,closingNote}, coverDesign {monogramStyle,tagline,ctaLabel}, customTheme {heroComposition,usesPhotoCarousel,carouselStyle,heroFrameShape,cardSurfaceStyle,cardRadius,profileStyle,countdownStyle,eventStyle,storyStyle,galleryStyle,ambientEffect,navStyle,sectionKickers}.',
  ].join(' ');

  const userPrompt = [
    `Deskripsi desain pengguna: ${req.prompt}`,
    req.stylePreference ? `Gaya desain: ${req.stylePreference}` : '',
    req.mainColor ? `Warna utama pilihan pengguna: ${req.mainColor}` : '',
    req.secondaryColor ? `Warna sekunder pilihan pengguna: ${req.secondaryColor}` : '',
    mappedTypo
      ? `Tipografi wajib yang diinginkan: displayFont="${mappedTypo.displayFont}", bodyFont="${mappedTypo.bodyFont}"`
      : req.typographyPreference
        ? `Arah tipografi: ${req.typographyPreference}`
        : '',
    req.backgroundPreference ? `Suasana latar belakang: ${req.backgroundPreference}` : '',
    req.decorativePreference ? `Elemen dekoratif: ${req.decorativePreference}` : '',
    req.layoutPreference ? `Tata letak: ${req.layoutPreference}` : '',
    req.animationPreference ? `Animasi yang dipilih pengguna: ${req.animationPreference}` : '',
    req.previousConceptTitle
      ? `PENTING: Buat konsep yang BERBEDA dan segar dibanding konsep sebelumnya ("${req.previousConceptTitle}").`
      : '',
    req.previousTemplateId && req.elementToRegenerate === 'all'
      ? `Utamakan nuansa visual berbeda dari template "${req.previousTemplateId}" bila sesuai dengan prompt.`
      : '',
    typeof req.variationSeed === 'number' ? `Kode variasi kreatif: #${req.variationSeed}` : '',
    req.elementToRegenerate && req.elementToRegenerate !== 'all'
      ? `Fokus utama: segarkan bagian "${req.elementToRegenerate}" dengan variasi baru yang kreatif.`
      : '',
  ]
    .filter(Boolean)
    .join('\n');

  return { systemInstruction, userPrompt };
}

function isValidHexColor(val: unknown): val is string {
  return typeof val === 'string' && /^#[0-9a-fA-F]{6}$/.test(val.trim());
}

function repairJsonText(input: string): string {
  let text = input
    .replace(/[\u201C\u201D]/g, "'")
    .replace(/[\u2018\u2019]/g, "'")
    .replace(/\/\*[\s\S]*?\*\//g, '')
    .replace(/(^|\s)\/\/.*$/gm, '$1');

  // Escape literal control newlines/tabs inside JSON string literals
  let out = '';
  let inString = false;
  let escaped = false;
  for (let i = 0; i < text.length; i += 1) {
    const ch = text[i];
    if (escaped) {
      out += ch;
      escaped = false;
      continue;
    }
    if (ch === '\\') {
      out += ch;
      escaped = true;
      continue;
    }
    if (ch === '"') {
      inString = !inString;
      out += ch;
      continue;
    }
    if (inString && (ch === '\n' || ch === '\r')) {
      out += ' ';
      continue;
    }
    if (inString && ch === '\t') {
      out += ' ';
      continue;
    }
    out += ch;
  }

  // Remove trailing commas before closing brace/bracket
  out = out.replace(/,\s*([}\]])/g, '$1');
  // Insert missing commas between consecutive property lines
  out = out.replace(/([}\]0-9"e]|true|false|null)\s*\n(\s*"[a-zA-Z0-9_]+"\s*:)/g, '$1,\n$2');
  return out;
}

function recoverFieldsFromBrokenJson(text: string): Record<string, unknown> | null {
  const grab = (key: string): string | undefined => {
    const m = text.match(new RegExp(`"${key}"\\s*:\\s*"([^"\\n]{2,420})"`));
    return m?.[1]?.trim();
  };
  const conceptTitle = grab('conceptTitle');
  const recommendedTemplateId = grab('recommendedTemplateId');
  const primary = grab('primary');
  if (!conceptTitle && !recommendedTemplateId && !primary) return null;

  return {
    conceptTitle,
    conceptSummary: grab('conceptSummary'),
    recommendedTemplateId,
    palette: {
      primary: grab('primary'),
      secondary: grab('secondary'),
      background: grab('background'),
      surface: grab('surface'),
      text: grab('text'),
      accent: grab('accent'),
    },
    typography: {
      displayFont: grab('displayFont'),
      bodyFont: grab('bodyFont'),
      styleNote: grab('styleNote'),
    },
    decorative: {
      ornament: grab('ornament'),
      description: grab('description'),
    },
    layout: {
      heroStyle: grab('heroStyle'),
      spacing: grab('spacing'),
    },
    animation: grab('animation'),
    wording: {
      openingQuote: grab('openingQuote'),
      invitationHeadline: grab('invitationHeadline'),
      ceremonyLead: grab('ceremonyLead'),
      closingNote: grab('closingNote'),
    },
    coverDesign: {
      monogramStyle: grab('monogramStyle'),
      tagline: grab('tagline'),
      ctaLabel: grab('ctaLabel'),
    },
  };
}

function extractJsonObject(raw: unknown): Record<string, unknown> {
  if (raw && typeof raw === 'object' && !Array.isArray(raw)) {
    return raw as Record<string, unknown>;
  }
  if (typeof raw !== 'string') {
    throw new Error('Respons AI tidak mengandung data JSON.');
  }
  const cleaned = raw.trim().replace(/^```(?:json)?\s*/i, '').replace(/\s*```$/i, '').trim();
  const start = cleaned.indexOf('{');
  const end = cleaned.lastIndexOf('}');
  const slice = start !== -1 && end > start ? cleaned.slice(start, end + 1) : cleaned;

  const attempts = [cleaned, slice, repairJsonText(slice)];
  for (const candidate of attempts) {
    try {
      const parsed = JSON.parse(candidate);
      if (parsed && typeof parsed === 'object' && !Array.isArray(parsed)) {
        return parsed as Record<string, unknown>;
      }
    } catch {
      // Try next repair stage
    }
  }

  const recovered = recoverFieldsFromBrokenJson(cleaned);
  if (recovered) {
    return recovered;
  }

  throw new Error('Format JSON dari penyedia AI tidak valid.');
}

function normalizeAiDesignPayload(
  raw: Record<string, unknown>,
  req: AiDesignRequest,
  meta: { provider: string; model: string; estimatedCostUsd: number }
): AiDesignResponse {
  const fallback = buildDemoDesign(req);
  const mappedTypo = mapTypographyPreference(req.typographyPreference);
  const pal = (raw.palette && typeof raw.palette === 'object' ? raw.palette : {}) as Record<string, unknown>;
  const typo = (raw.typography && typeof raw.typography === 'object' ? raw.typography : {}) as Record<string, unknown>;
  const bg = (raw.background && typeof raw.background === 'object' ? raw.background : {}) as Record<string, unknown>;
  const deco = (raw.decorative && typeof raw.decorative === 'object' ? raw.decorative : {}) as Record<string, unknown>;
  const lay = (raw.layout && typeof raw.layout === 'object' ? raw.layout : {}) as Record<string, unknown>;
  const word = (raw.wording && typeof raw.wording === 'object' ? raw.wording : {}) as Record<string, unknown>;
  const cover = (raw.coverDesign && typeof raw.coverDesign === 'object' ? raw.coverDesign : {}) as Record<string, unknown>;

  const str = (v: unknown, fb: string) => (typeof v === 'string' && v.trim() ? v.trim() : fb);
  const requestedAnim =
    req.animationPreference && (VALID_ANIMATIONS as readonly string[]).includes(req.animationPreference)
      ? (req.animationPreference as AiDesignResponse['animation'])
      : null;

  const normalized: AiDesignResponse = {
    mode: 'live_api',
    provider: meta.provider,
    model: meta.model,
    estimatedCostUsd: meta.estimatedCostUsd,
    conceptTitle: str(raw.conceptTitle, fallback.conceptTitle),
    conceptSummary: str(raw.conceptSummary, fallback.conceptSummary),
    recommendedTemplateId:
      typeof raw.recommendedTemplateId === 'string' && VALID_TEMPLATE_IDS.includes(raw.recommendedTemplateId)
        ? raw.recommendedTemplateId
        : fallback.recommendedTemplateId,
    palette: {
      primary: isValidHexColor(pal.primary) ? pal.primary.trim() : fallback.palette.primary,
      secondary: isValidHexColor(pal.secondary) ? pal.secondary.trim() : fallback.palette.secondary,
      background: isValidHexColor(pal.background) ? pal.background.trim() : fallback.palette.background,
      surface: isValidHexColor(pal.surface) ? pal.surface.trim() : fallback.palette.surface,
      text: isValidHexColor(pal.text) ? pal.text.trim() : fallback.palette.text,
      accent: isValidHexColor(pal.accent) ? pal.accent.trim() : fallback.palette.accent,
    },
    typography: {
      displayFont:
        typeof typo.displayFont === 'string' && (VALID_DISPLAY_FONTS as readonly string[]).includes(typo.displayFont)
          ? typo.displayFont
          : mappedTypo?.displayFont || fallback.typography.displayFont,
      bodyFont:
        typeof typo.bodyFont === 'string' && (VALID_BODY_FONTS as readonly string[]).includes(typo.bodyFont)
          ? typo.bodyFont
          : mappedTypo?.bodyFont || fallback.typography.bodyFont,
      styleNote: str(typo.styleNote, fallback.typography.styleNote),
    },
    background: {
      type:
        typeof bg.type === 'string' && (VALID_BG_TYPES as readonly string[]).includes(bg.type)
          ? (bg.type as AiDesignResponse['background']['type'])
          : fallback.background.type,
      description: str(bg.description, fallback.background.description),
    },
    decorative: {
      ornament:
        typeof deco.ornament === 'string' && (VALID_ORNAMENTS as readonly string[]).includes(deco.ornament)
          ? (deco.ornament as AiDesignResponse['decorative']['ornament'])
          : fallback.decorative.ornament,
      description: str(deco.description, fallback.decorative.description),
    },
    layout: {
      heroStyle:
        typeof lay.heroStyle === 'string' && (VALID_HERO_STYLES as readonly string[]).includes(lay.heroStyle)
          ? (lay.heroStyle as AiDesignResponse['layout']['heroStyle'])
          : fallback.layout.heroStyle,
      spacing:
        typeof lay.spacing === 'string' && (VALID_SPACINGS as readonly string[]).includes(lay.spacing)
          ? (lay.spacing as AiDesignResponse['layout']['spacing'])
          : fallback.layout.spacing,
      suggestedOrder:
        Array.isArray(lay.suggestedOrder) && lay.suggestedOrder.every((x) => typeof x === 'string') && lay.suggestedOrder.length > 0
          ? (lay.suggestedOrder as string[])
          : fallback.layout.suggestedOrder,
    },
    animation:
      typeof raw.animation === 'string' && (VALID_ANIMATIONS as readonly string[]).includes(raw.animation)
        ? (raw.animation as AiDesignResponse['animation'])
        : requestedAnim || fallback.animation,
    wording: {
      openingQuote: str(word.openingQuote, fallback.wording.openingQuote),
      invitationHeadline: str(word.invitationHeadline, fallback.wording.invitationHeadline),
      ceremonyLead: str(word.ceremonyLead, fallback.wording.ceremonyLead),
      closingNote: str(word.closingNote, fallback.wording.closingNote),
    },
    coverDesign: {
      monogramStyle: str(cover.monogramStyle, fallback.coverDesign.monogramStyle),
      tagline: str(cover.tagline, fallback.coverDesign.tagline),
      ctaLabel: str(cover.ctaLabel, fallback.coverDesign.ctaLabel),
    },
    customTheme: (() => {
      const ct = (raw.customTheme && typeof raw.customTheme === 'object' ? raw.customTheme : {}) as Record<string, unknown>;
      const sk = (ct.sectionKickers && typeof ct.sectionKickers === 'object' ? ct.sectionKickers : {}) as Record<string, unknown>;
      const pickEnum = <T extends string>(val: unknown, list: readonly T[], fb: T): T =>
        typeof val === 'string' && (list as readonly string[]).includes(val) ? (val as T) : fb;
      return {
        themeId: fallback.customTheme.themeId,
        heroComposition: pickEnum(ct.heroComposition, VALID_HERO_COMPOSITIONS, fallback.customTheme.heroComposition),
        usesPhotoCarousel:
          typeof ct.usesPhotoCarousel === 'boolean'
            ? ct.usesPhotoCarousel
            : fallback.customTheme.usesPhotoCarousel,
        carouselStyle: pickEnum(ct.carouselStyle, VALID_CAROUSEL_STYLES, fallback.customTheme.carouselStyle),
        heroFrameShape: pickEnum(ct.heroFrameShape, VALID_HERO_FRAME_SHAPES, fallback.customTheme.heroFrameShape),
        cardSurfaceStyle: pickEnum(ct.cardSurfaceStyle, VALID_CARD_SURFACES, fallback.customTheme.cardSurfaceStyle),
        cardRadius: str(ct.cardRadius, fallback.customTheme.cardRadius),
        profileStyle: pickEnum(ct.profileStyle, VALID_PROFILE_STYLES, fallback.customTheme.profileStyle),
        countdownStyle: pickEnum(ct.countdownStyle, VALID_COUNTDOWN_STYLES, fallback.customTheme.countdownStyle),
        eventStyle: pickEnum(ct.eventStyle, VALID_EVENT_STYLES, fallback.customTheme.eventStyle),
        storyStyle: pickEnum(ct.storyStyle, VALID_STORY_STYLES, fallback.customTheme.storyStyle),
        galleryStyle: pickEnum(ct.galleryStyle, VALID_GALLERY_STYLES, fallback.customTheme.galleryStyle),
        ambientEffect: pickEnum(ct.ambientEffect, VALID_AMBIENT_EFFECTS, fallback.customTheme.ambientEffect),
        navStyle: pickEnum(ct.navStyle, VALID_NAV_STYLES, fallback.customTheme.navStyle),
        sectionKickers: {
          heroKicker: str(sk.heroKicker, fallback.customTheme.sectionKickers.heroKicker),
          quoteKicker: str(sk.quoteKicker, fallback.customTheme.sectionKickers.quoteKicker),
          coupleKicker: str(sk.coupleKicker, fallback.customTheme.sectionKickers.coupleKicker),
          coupleTitle: str(sk.coupleTitle, fallback.customTheme.sectionKickers.coupleTitle),
          eventsKicker: str(sk.eventsKicker, fallback.customTheme.sectionKickers.eventsKicker),
          eventsTitle: str(sk.eventsTitle, fallback.customTheme.sectionKickers.eventsTitle),
          storyKicker: str(sk.storyKicker, fallback.customTheme.sectionKickers.storyKicker),
          galleryKicker: str(sk.galleryKicker, fallback.customTheme.sectionKickers.galleryKicker),
          rsvpKicker: str(sk.rsvpKicker, fallback.customTheme.sectionKickers.rsvpKicker),
          giftKicker: str(sk.giftKicker, fallback.customTheme.sectionKickers.giftKicker),
        },
      };
    })(),
  };

  return enforcePromptIntent(normalized, req);
}

function hexLuminance(hex: string): number {
  const m = hex.trim().match(/^#([0-9a-f]{2})([0-9a-f]{2})([0-9a-f]{2})$/i);
  if (!m) return 0.9;
  const r = parseInt(m[1], 16);
  const g = parseInt(m[2], 16);
  const b = parseInt(m[3], 16);
  return (0.299 * r + 0.587 * g + 0.114 * b) / 255;
}

function detectPromptIntent(req: AiDesignRequest) {
  const promptText = `${req.prompt || ''}`.toLowerCase();
  const combined = `${req.prompt || ''} ${req.stylePreference || ''} ${req.backgroundPreference || ''} ${req.decorativePreference || ''} ${req.layoutPreference || ''}`.toLowerCase();

  const wantsCarousel =
    /carou?sel|crousel|karosel|krousel|slid(?:e|show)|layar\s*fot[oi]|coverflow|polaroid|filmstrip/i.test(
      combined
    );
  const wantsDark =
    (/latar\s*gelap|tema\s*gelap|background\s*gelap|latar\s*hitam|\bgelap\b|\bhitam\b|obsidian|noir|\bdark\b|beludru\s*hitam|malam\s*(?:mewah|romantis|elegan)/i.test(
      promptText
    ) ||
      /beludru\s*hitam/i.test(req.backgroundPreference || '')) &&
    !/latar\s*(?:putih|gading|terang|cerah)/i.test(promptText);
  const wantsGardenFloral =
    /garden|taman|flower|floral|bunga|bermekar|mekar|blossom|sakura|peon[iy]|hidrangea|hydrangea|botan[ik]|lavender|mawar|rose|spring|musim\s*semi|kelopak|meadow/i.test(
      combined
    );
  const wantsChampagneGold = /emas\s*sampanye|sampanye|champagne|filigri|\bemas\b|\bgold\b/i.test(
    combined
  );
  const wantsLuxuryTypo = /tipografi\s*mewah|font\s*mewah|kaligrafi|romantis|mewah|elegan/i.test(
    combined
  );

  return {
    wantsCarousel,
    wantsDark,
    wantsGardenFloral,
    wantsChampagneGold,
    wantsLuxuryTypo,
    promptText,
    combined,
  };
}

function resolveCarouselTemplateForIntent(
  intent: ReturnType<typeof detectPromptIntent>
): string {
  if (/3d|coverflow|prisma/i.test(intent.combined)) return 'tpl-carousel-3d-coverflow';
  if (/vogue|editorial|majalah/i.test(intent.combined)) return 'tpl-carousel-editorial-vogue';
  if (/polaroid|travel|rustic/i.test(intent.combined)) return 'tpl-carousel-polaroid-story';
  if (intent.wantsDark || intent.wantsChampagneGold || /cinema|film|noir|mewah|romantis/i.test(intent.combined)) {
    return 'tpl-carousel-cinema-noir';
  }
  return 'tpl-carousel-atelier-arch';
}

function buildSeededCustomTheme(
  req: AiDesignRequest,
  intent: ReturnType<typeof detectPromptIntent>,
  recommendedTemplateId: string,
  ornament: AiDesignResponse['decorative']['ornament']
): AiDesignResponse['customTheme'] {
  const seed = Math.abs(Math.floor(Number(req.variationSeed) || Date.now() % 10000));
  const isEditorial = /vogue|editorial|majalah|minimal|monokrom/i.test(intent.combined);
  const isPolaroid = /polaroid|rustic|terakota|boho/i.test(intent.combined);
  const isIslamic = /islam|mihrab|zamrud|syari|masjid/i.test(intent.combined);
  const isHeritage = /jawa|keraton|songket|batak|adat|minang/i.test(intent.combined);
  const isFloral = /sakura|bunga|floral|mawar|taman|botani|lavender|sage/i.test(intent.combined);

  const carouselHeroChoices: AiDesignResponse['customTheme']['heroComposition'][] =
    intent.wantsDark || intent.wantsChampagneGold
      ? ['carousel-spotlight', 'carousel-arch-frame', 'carousel-editorial-cover']
      : isPolaroid
        ? ['carousel-polaroid-stack', 'carousel-spotlight']
        : isEditorial
          ? ['carousel-editorial-cover', 'carousel-spotlight']
          : ['carousel-arch-frame', 'carousel-spotlight', 'carousel-polaroid-stack'];

  const nonCarouselHeroChoices: AiDesignResponse['customTheme']['heroComposition'][] = isEditorial
    ? ['split-editorial-cover', 'floating-glass-portrait']
    : intent.wantsDark || isIslamic || isHeritage
      ? ['royal-crested-stage', 'arch-sanctuary', 'floating-glass-portrait']
      : ['arch-sanctuary', 'floating-glass-portrait', 'royal-crested-stage', 'split-editorial-cover'];

  const heroComposition = intent.wantsCarousel
    ? carouselHeroChoices[seed % carouselHeroChoices.length]
    : nonCarouselHeroChoices[seed % nonCarouselHeroChoices.length];

  const carouselStyle: AiDesignResponse['customTheme']['carouselStyle'] = /3d|coverflow|prisma/i.test(intent.combined)
    ? 'coverflow-3d'
    : isPolaroid
      ? 'floating-polaroid'
      : isEditorial
        ? 'editorial-spread'
        : intent.wantsDark || intent.wantsChampagneGold
          ? 'luxury-gold-stage'
          : 'arch-atelier';

  const heroFrameShape: AiDesignResponse['customTheme']['heroFrameShape'] = intent.wantsChampagneGold
    ? seed % 2 === 0
      ? 'full-bleed-filigree'
      : 'double-gold-rect'
    : isIslamic || heroComposition.includes('arch')
      ? 'scalloped-arch'
      : isEditorial
        ? 'editorial-border'
        : isFloral
          ? 'oval-medallion'
          : 'double-gold-rect';

  const cardSurfaceStyle: AiDesignResponse['customTheme']['cardSurfaceStyle'] = intent.wantsDark
    ? seed % 2 === 0
      ? 'gilded-obsidian'
      : 'smoked-glass'
    : isEditorial
      ? 'editorial-hairline'
      : seed % 2 === 0
        ? 'soft-translucent'
        : 'alabaster-card';

  const profileChoices: AiDesignResponse['customTheme']['profileStyle'][] = isEditorial
    ? ['editorial-split', 'full-photo-card']
    : isPolaroid
      ? ['polaroid-tilt', 'overlap-showcase']
      : isHeritage
        ? ['diamond-crest', 'full-photo-card']
        : intent.wantsDark
          ? ['full-photo-card', 'overlap-showcase', 'arch-sanctuary']
          : ['arch-sanctuary', 'botanical-oval', 'overlap-showcase', 'classic-circle'];

  const countdownChoices: AiDesignResponse['customTheme']['countdownStyle'][] = intent.wantsDark
    ? ['photo-banner', 'royal-grid', 'editorial-strip']
    : isEditorial
      ? ['editorial-strip', 'sand-colon-bar']
      : ['arch-capsule', 'botanical-pill', 'photo-banner'];

  const eventChoices: AiDesignResponse['customTheme']['eventStyle'][] = intent.wantsDark
    ? ['photo-backdrop-card', 'gilded-plaque']
    : isEditorial
      ? ['editorial-ledger', 'photo-backdrop-card']
      : isPolaroid
        ? ['postcard-stamp', 'garden-card']
        : ['arched-sanctuary', 'garden-card', 'gilded-plaque'];

  const storyChoices: AiDesignResponse['customTheme']['storyStyle'][] = intent.wantsDark
    ? ['photo-magazine', 'royal-chronicle', 'editorial-chapters']
    : isPolaroid
      ? ['postcard-notes', 'photo-magazine']
      : ['editorial-chapters', 'vertical-timeline', 'photo-magazine'];

  const galleryChoices: AiDesignResponse['customTheme']['galleryStyle'][] = intent.wantsDark
    ? ['gilded-gallery', 'masonry-showcase', 'editorial-filmstrip']
    : isPolaroid
      ? ['polaroid-keepsake', 'masonry-showcase']
      : ['masonry-showcase', 'arched-mosaic', 'sand-journal-grid'];

  const ambientEffect: AiDesignResponse['customTheme']['ambientEffect'] =
    ornament === 'blush-petals' || ornament === 'botanical-petals' || isFloral
      ? 'falling-petals'
      : intent.wantsDark || intent.wantsChampagneGold
        ? 'gold-dust'
        : isEditorial
          ? 'minimal'
          : 'soft-glow';

  const navStyle: AiDesignResponse['customTheme']['navStyle'] = isEditorial
    ? 'hamburger-drawer'
    : intent.wantsDark || isHeritage || isIslamic
      ? 'floating-orb'
      : seed % 2 === 0
        ? 'floating-pill'
        : 'sticky-dock';

  const kickerSets = intent.wantsDark && intent.wantsChampagneGold
    ? [
        {
          heroKicker: 'Walimatul Urs · Malam Romantis',
          quoteKicker: 'Kalam Cinta',
          coupleKicker: 'Dua Jiwa Bersatu',
          coupleTitle: 'Mempelai Berbahagia',
          eventsKicker: 'Rangkaian Momen Sakral',
          eventsTitle: 'Jadwal Pernikahan',
          storyKicker: 'Jejak Langkah Kami',
          galleryKicker: 'Galeri Sorotan Cinta',
          rsvpKicker: 'Konfirmasi & Doa',
          giftKicker: 'Tanda Kasih',
        },
        {
          heroKicker: 'Undangan Kehormatan · Edisi Malam Emas',
          quoteKicker: 'Untaian Doa',
          coupleKicker: 'Sang Pengantin',
          coupleTitle: 'Perkenalan Mempelai',
          eventsKicker: 'Agenda Hari Bahagia',
          eventsTitle: 'Akad & Resepsi',
          storyKicker: 'Cerita Perjalanan Cinta',
          galleryKicker: 'Layar Kenangan Indah',
          rsvpKicker: 'Buku Tamu & Kehadiran',
          giftKicker: 'Kado Pernikahan',
        },
      ]
    : [
        {
          heroKicker: 'Undangan Pernikahan Eksklusif',
          quoteKicker: 'Ayat & Harapan',
          coupleKicker: 'Mempelai Pilihan',
          coupleTitle: 'Pasangan Berbahagia',
          eventsKicker: 'Waktu & Tempat',
          eventsTitle: 'Rangkaian Acara',
          storyKicker: 'Kisah Pertemuan',
          galleryKicker: 'Potret Momen Bahagia',
          rsvpKicker: 'Konfirmasi Kehadiran',
          giftKicker: 'Hadiah & Doa Restu',
        },
      ];

  return {
    themeId: `ai-${recommendedTemplateId.replace(/^tpl-/, '')}-${seed}`,
    heroComposition,
    usesPhotoCarousel: intent.wantsCarousel,
    carouselStyle,
    heroFrameShape,
    cardSurfaceStyle,
    cardRadius: isEditorial ? '4px' : isHeritage ? '8px' : '18px',
    profileStyle: profileChoices[seed % profileChoices.length],
    countdownStyle: countdownChoices[seed % countdownChoices.length],
    eventStyle: eventChoices[seed % eventChoices.length],
    storyStyle: storyChoices[seed % storyChoices.length],
    galleryStyle: galleryChoices[seed % galleryChoices.length],
    ambientEffect,
    navStyle,
    sectionKickers: kickerSets[seed % kickerSets.length],
  };
}

function enforcePromptIntent(design: AiDesignResponse, req: AiDesignRequest): AiDesignResponse {
  const intent = detectPromptIntent(req);
  const next: AiDesignResponse = {
    ...design,
    palette: { ...design.palette },
    typography: { ...design.typography },
    background: { ...design.background },
    decorative: { ...design.decorative },
    layout: { ...design.layout },
    customTheme: {
      ...design.customTheme,
      sectionKickers: { ...design.customTheme.sectionKickers },
    },
  };

  // 1. STRICT carousel enforcement: ON only if requested, OFF otherwise!
  if (intent.wantsCarousel) {
    next.customTheme.usesPhotoCarousel = true;
    if (!next.customTheme.heroComposition.startsWith('carousel-')) {
      next.customTheme.heroComposition = 'carousel-spotlight';
    }
    if (!next.recommendedTemplateId.startsWith('tpl-carousel-')) {
      next.recommendedTemplateId = resolveCarouselTemplateForIntent(intent);
    }
  } else {
    next.customTheme.usesPhotoCarousel = false;
    if (next.customTheme.heroComposition.startsWith('carousel-')) {
      next.customTheme.heroComposition = intent.wantsGardenFloral
        ? 'arch-sanctuary'
        : intent.wantsDark
          ? 'royal-crested-stage'
          : 'floating-glass-portrait';
    }
    if (next.recommendedTemplateId.startsWith('tpl-carousel-')) {
      next.recommendedTemplateId = intent.wantsGardenFloral
        ? 'tpl-sakura-mist-garden'
        : intent.wantsDark
          ? 'tpl-luxury-obsidian'
          : 'tpl-classic-ivory';
    }
  }

  // 2. Honor bright romantic garden floral intent when dark is NOT requested
  if (intent.wantsGardenFloral && !intent.wantsDark) {
    next.background.type = 'floral-wash';
    next.customTheme.ambientEffect = 'falling-petals';
    if (hexLuminance(next.palette.background) < 0.72) {
      next.palette.background = '#F8F4EE';
      next.palette.surface = '#FFFCF8';
    }
    if (hexLuminance(next.palette.surface) < 0.75) {
      next.palette.surface = '#FFFCF8';
    }
    if (hexLuminance(next.palette.text) > 0.45) {
      next.palette.text = '#2E382C';
    }
    if (!req.mainColor) {
      const primLum = hexLuminance(next.palette.primary);
      const isNeonPink = /^#(ff|fe|f[0-9a-f])([0-7][0-9a-f])([9a-f][0-9a-f])$/i.test(
        next.palette.primary.trim()
      );
      if (primLum > 0.75 || isNeonPink) {
        next.palette.primary = '#9C5C6C';
        next.palette.accent = '#E2BCC6';
      }
    }
    if (
      next.decorative.ornament !== 'botanical-petals' &&
      next.decorative.ornament !== 'blush-petals' &&
      next.decorative.ornament !== 'garden-butterfly' &&
      next.decorative.ornament !== 'olive-botanical'
    ) {
      next.decorative.ornament = 'botanical-petals';
    }
    if (
      next.customTheme.cardSurfaceStyle === 'gilded-obsidian' ||
      next.customTheme.cardSurfaceStyle === 'smoked-glass'
    ) {
      next.customTheme.cardSurfaceStyle = 'soft-translucent';
    }
    if (/malam|noir|gelap|hitam/i.test(next.conceptTitle)) {
      next.conceptTitle = 'Taman Bunga Romantis Bermekaran';
      next.conceptSummary = 'Nuansa taman bunga cerah nan lembut dengan kelopak bermekaran, daun zaitun segar, dan tipografi romantis.';
    }
  }

  // 3. Honor explicit dark background request (latar gelap / hitam / noir / obsidian)
  if (intent.wantsDark) {
    next.background.type = 'dark-velvet';
    if (hexLuminance(next.palette.background) > 0.35) {
      next.palette.background = '#0B0A09';
      next.palette.surface = '#161412';
    }
    if (hexLuminance(next.palette.surface) > 0.38) {
      next.palette.surface = '#161412';
    }
    if (hexLuminance(next.palette.text) < 0.58) {
      next.palette.text = '#F7F2E8';
    }
    if (next.customTheme.cardSurfaceStyle === 'alabaster-card' || next.customTheme.cardSurfaceStyle === 'soft-translucent') {
      next.customTheme.cardSurfaceStyle = 'gilded-obsidian';
    }
    if (next.customTheme.ambientEffect === 'minimal') {
      next.customTheme.ambientEffect = 'gold-dust';
    }
    if (!intent.wantsCarousel && !next.recommendedTemplateId.includes('obsidian') && !next.recommendedTemplateId.includes('noir') && !next.recommendedTemplateId.includes('emerald')) {
      next.recommendedTemplateId = /islam|mihrab|akad|zamrud/i.test(intent.combined)
        ? 'tpl-islamic-emerald'
        : 'tpl-luxury-obsidian';
    }
  }

  // 4. Honor champagne gold ornament & palette request
  if (intent.wantsChampagneGold) {
    if (
      next.decorative.ornament === 'white-roses' ||
      next.decorative.ornament === 'minimal-line' ||
      next.decorative.ornament === 'blush-petals'
    ) {
      next.decorative.ornament = 'gold-filigree';
    }
    if (!req.mainColor) {
      next.palette.primary = '#D4AF6A';
      next.palette.accent = '#DFBA74';
    }
    if (intent.wantsDark && !req.secondaryColor) {
      next.palette.secondary = '#2B241C';
    }
    if (next.customTheme.usesPhotoCarousel && intent.wantsDark) {
      next.customTheme.carouselStyle = 'luxury-gold-stage';
      next.customTheme.heroFrameShape = 'full-bleed-filigree';
    }
  }

  // 5. Honor luxury serif typography when prompt requests tipografi mewah & user didn't pick Modern Sans
  if (
    intent.wantsLuxuryTypo &&
    !req.typographyPreference &&
    next.typography.displayFont === 'Plus Jakarta Sans'
  ) {
    next.typography.displayFont = 'Cormorant Garamond';
  }

  return next;
}

const DEFAULT_CLOUDFLARE_MODEL = '@cf/meta/llama-3.1-8b-instruct';
const DEFAULT_CLOUDFLARE_IMAGE_MODEL = '@cf/black-forest-labs/flux-1-schnell';

const CLOUDFLARE_ACCOUNT_SLOTS = [
  { index: 1, accountIdEnv: 'CLOUDFLARE_ACCOUNT_ID', tokenEnv: 'CLOUDFLARE_API_TOKEN' },
] as const;

interface CloudflareAccountCredentials {
  index: number;
  accountIdEnv: string;
  tokenEnv: string;
  accountId: string;
  apiToken: string;
}

let cfRotationCursor = 0;
let runtimeEnv: Record<string, string | undefined> = {};
let runtimeEnvObj: Record<string, unknown> | undefined;

/**
 * Sync environment bindings from serverless runtimes such as Cloudflare Pages Functions
 * where secrets are passed per-request via `context.env` instead of `process.env`.
 */
export function setRuntimeEnv(env?: Record<string, unknown>): void {
  if (!env || typeof env !== 'object') return;
  runtimeEnvObj = env;
  const next: Record<string, string | undefined> = {};
  for (const [key, value] of Object.entries(env)) {
    if (typeof value === 'string') {
      next[key] = value;
    }
  }
  runtimeEnv = next;
}

export function getEnv(key: string): string | undefined {
  if (Object.prototype.hasOwnProperty.call(runtimeEnv, key)) {
    return runtimeEnv[key];
  }
  if (runtimeEnvObj) {
    const direct = Reflect.get(runtimeEnvObj, key);
    if (typeof direct === 'string') {
      return direct;
    }
  }
  if (typeof process !== 'undefined' && process.env) {
    return process.env[key];
  }
  return undefined;
}

function resolveCloudflareModel(): string {
  const configured = getEnv('CLOUDFLARE_AI_MODEL')?.trim();
  if (configured && /^@cf\/[a-z0-9._-]+\/[a-z0-9._-]+$/i.test(configured)) {
    return configured;
  }
  return DEFAULT_CLOUDFLARE_MODEL;
}

function resolveCloudflareImageModel(): string {
  const configured = getEnv('CLOUDFLARE_IMAGE_MODEL')?.trim();
  if (configured && /^@cf\/[a-z0-9._-]+\/[a-z0-9._-]+$/i.test(configured)) {
    return configured;
  }
  return DEFAULT_CLOUDFLARE_IMAGE_MODEL;
}

function isValidCloudflareAccountId(accountId: string | undefined): accountId is string {
  return Boolean(accountId && /^[a-f0-9]{16,64}$/i.test(accountId.trim()));
}

function isValidCloudflareToken(token: string | undefined): token is string {
  return Boolean(
    token &&
      token.trim().length > 10 &&
      token.trim() !== 'MY_CLOUDFLARE_API_TOKEN'
  );
}

export function getCloudflareAccountPool(): CloudflareAccountCredentials[] {
  const pool: CloudflareAccountCredentials[] = [];
  for (const slot of CLOUDFLARE_ACCOUNT_SLOTS) {
    const accountId = getEnv(slot.accountIdEnv)?.trim();
    const apiToken = getEnv(slot.tokenEnv)?.trim();
    if (isValidCloudflareAccountId(accountId) && isValidCloudflareToken(apiToken)) {
      pool.push({
        index: slot.index,
        accountIdEnv: slot.accountIdEnv,
        tokenEnv: slot.tokenEnv,
        accountId,
        apiToken,
      });
    }
  }
  return pool;
}

function getOrderedCloudflarePool(): CloudflareAccountCredentials[] {
  const pool = getCloudflareAccountPool();
  if (pool.length <= 1) return pool;
  const start = cfRotationCursor % pool.length;
  cfRotationCursor = (cfRotationCursor + 1) % 100000;
  return [...pool.slice(start), ...pool.slice(0, start)];
}

export function createCloudflareProvider(): AiProviderAdapter {
  const model = resolveCloudflareModel();
  return {
    id: 'cloudflare-workers-ai',
    name: 'Cloudflare Workers AI',
    model,
    isConfigured: () => getCloudflareAccountPool().length > 0,
    async generateDesign(req: AiDesignRequest): Promise<AiDesignResponse> {
      const orderedPool = getOrderedCloudflarePool();
      if (orderedPool.length === 0) {
        throw new Error('CLOUDFLARE_ACCOUNT_ID atau CLOUDFLARE_API_TOKEN belum dikonfigurasi dengan benar di server.');
      }

      const { systemInstruction, userPrompt } = buildPromptInstructions(req);
      let lastError = 'Cloudflare Workers AI tidak merespons.';

      for (const account of orderedPool) {
        const endpoint = `https://api.cloudflare.com/client/v4/accounts/${account.accountId}/ai/run/${model}`;

        const callCloudflare = async (useJsonMode: boolean) => {
          const bodyPayload: Record<string, unknown> = {
            messages: [
              { role: 'system', content: systemInstruction },
              { role: 'user', content: userPrompt },
            ],
            max_tokens: 1800,
            temperature: req.elementToRegenerate && req.elementToRegenerate !== 'all' ? 0.85 : 0.72,
          };
          if (useJsonMode) {
            bodyPayload.response_format = { type: 'json_object' };
          }
          const res = await fetch(endpoint, {
            method: 'POST',
            headers: {
              Authorization: `Bearer ${account.apiToken}`,
              'Content-Type': 'application/json',
            },
            body: JSON.stringify(bodyPayload),
          });
          const data = (await res.json().catch(() => null)) as {
            success?: boolean;
            errors?: Array<{ message?: string }>;
            result?: { response?: unknown };
          } | null;
          return { res, data };
        };

        try {
          let { res: response, data: payload } = await callCloudflare(true);
          if (!response.ok || !payload?.success) {
            const errText = payload?.errors?.[0]?.message || '';
            if (/response_format|json_object|schema/i.test(errText)) {
              ({ res: response, data: payload } = await callCloudflare(false));
            }
          }

          if (!response.ok || !payload?.success) {
            const cfError = payload?.errors?.[0]?.message || `HTTP ${response.status}`;
            lastError = `Akun Cloudflare #${account.index}: ${cfError}`;
            continue;
          }

          const parsed = extractJsonObject(payload.result?.response);
          return normalizeAiDesignPayload(parsed, req, {
            provider: orderedPool.length > 1 ? `Cloudflare Workers AI (Akun #${account.index})` : 'Cloudflare Workers AI',
            model,
            estimatedCostUsd: 0,
          });
        } catch (err) {
          const msg = err instanceof Error ? err.message : 'Gagal terhubung ke Cloudflare Workers AI';
          lastError = `Akun Cloudflare #${account.index}: ${msg}`;
        }
      }

      throw new Error(`Cloudflare Workers AI error: ${lastError}`);
    },
  };
}

function buildFreshBackgroundPrompt(req: AiImageRequest): string {
  const tone = req.overlayTone === 'dark' ? 'dark' : 'light';
  const lower = `${req.prompt} ${req.stylePreference || ''} ${req.decorativePreference || ''}`.toLowerCase();
  const isGarden = /garden|taman|flower|floral|bunga|bermekar|mekar|sakura|peon|rose|mawar|botan|lavender|spring/i.test(lower);
  const lighting =
    tone === 'dark'
      ? 'rich dark moody velvet atmosphere, deep elegant shadows, subtle soft golden light rays, high-end luxury evening wedding backdrop'
      : isGarden
        ? 'lush sunlit botanical garden watercolor artwork, delicate blooming roses, peonies, soft wildflowers and eucalyptus framing the outer corners and edges, luminous warm ivory cream open center for readable dark typography, dreamy romantic morning light'
        : 'soft airy luminous morning light, delicate pastel watercolor wash, gentle misty atmosphere, clean open negative space in center for readable dark typography';
  const cleanPrompt = req.prompt.replace(/[\r\n\t]+/g, ' ').trim().slice(0, 420);
  const colors = [
    isValidHexColor(req.mainColor) ? `primary accent color ${req.mainColor}` : '',
    isValidHexColor(req.secondaryColor) ? `secondary color ${req.secondaryColor}` : '',
  ]
    .filter(Boolean)
    .join(' and ');

  return [
    'Ultra refined vertical luxury digital wedding invitation background artwork, full-bleed seamless editorial fine-art illustration,',
    cleanPrompt,
    req.stylePreference ? `aesthetic style: ${req.stylePreference.slice(0, 80)},` : '',
    req.backgroundPreference ? `background mood: ${req.backgroundPreference.slice(0, 80)},` : '',
    req.decorativePreference ? `subtle delicate edge botanical or ornamental details inspired by ${req.decorativePreference.slice(0, 80)},` : '',
    colors ? `harmonious color palette featuring ${colors},` : '',
    lighting + ',',
    'painterly gouache and watercolor texture, soft depth of field, centered breathing room, symmetrical graceful composition,',
    'STRICTLY NO text, NO letters, NO words, NO typography, NO names, NO dates, NO logos, NO watermarks, NO borders, NO frames, NO people, NO faces.',
  ]
    .filter(Boolean)
    .join(' ');
}

function bytesToBase64(bytes: Uint8Array): string {
  let binary = '';
  const chunkSize = 0x8000;
  for (let i = 0; i < bytes.length; i += chunkSize) {
    const slice = bytes.subarray(i, i + chunkSize);
    binary += String.fromCharCode(...slice);
  }
  return btoa(binary);
}

function base64ToBytes(base64: string): Uint8Array {
  const binary = atob(base64);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i += 1) {
    bytes[i] = binary.charCodeAt(i);
  }
  return bytes;
}

function detectImageMimeFromBytes(buf: Uint8Array, fallback = 'image/jpeg'): string {
  if (buf.length >= 8 && buf[0] === 0x89 && buf[1] === 0x50 && buf[2] === 0x4e && buf[3] === 0x47) {
    return 'image/png';
  }
  if (buf.length >= 3 && buf[0] === 0xff && buf[1] === 0xd8 && buf[2] === 0xff) {
    return 'image/jpeg';
  }
  if (
    buf.length >= 12 &&
    buf[0] === 0x52 && buf[1] === 0x49 && buf[2] === 0x46 && buf[3] === 0x46 &&
    buf[8] === 0x57 && buf[9] === 0x45 && buf[10] === 0x42 && buf[11] === 0x50
  ) {
    return 'image/webp';
  }
  return fallback;
}

async function generateFreshImageWithCloudflare(req: AiImageRequest): Promise<AiImageResponse> {
  const orderedPool = getOrderedCloudflarePool();
  if (orderedPool.length === 0) {
    throw new Error('Belum ada akun Cloudflare Workers AI yang dikonfigurasi di server.');
  }

  const imageModel = resolveCloudflareImageModel();
  const overlayTone: 'dark' | 'light' = req.overlayTone === 'dark' ? 'dark' : 'light';
  const promptUsed = buildFreshBackgroundPrompt(req);

  let lastError = 'Layanan gambar Cloudflare Workers AI tidak merespons.';

  for (const account of orderedPool) {
    const endpoint = `https://api.cloudflare.com/client/v4/accounts/${account.accountId}/ai/run/${imageModel}`;
    const bodyPayload: Record<string, unknown> = {
      prompt: promptUsed,
      steps: 4,
    };

    try {
      const response = await fetch(endpoint, {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${account.apiToken}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(bodyPayload),
      });

      const contentType = response.headers.get('content-type') || '';

      if (!response.ok) {
        const errData = (await response.json().catch(() => null)) as {
          errors?: Array<{ message?: string }>;
        } | null;
        const cfError = errData?.errors?.[0]?.message || `HTTP ${response.status}`;
        lastError = `Akun Cloudflare #${account.index}: ${cfError}`;
        continue;
      }

      let base64 = '';
      let mimeType = 'image/jpeg';

      if (contentType.startsWith('image/')) {
        const arrBuf = await response.arrayBuffer();
        const bytes = new Uint8Array(arrBuf);
        if (bytes.length < 1024) {
          lastError = `Akun Cloudflare #${account.index}: Gambar yang dihasilkan terlalu kecil.`;
          continue;
        }
        mimeType = detectImageMimeFromBytes(bytes, contentType.split(';')[0].trim() || 'image/jpeg');
        base64 = bytesToBase64(bytes);
      } else {
        const payload = (await response.json().catch(() => null)) as {
          success?: boolean;
          errors?: Array<{ message?: string }>;
          result?: { image?: string };
        } | null;

        if (!payload?.success || !payload?.result?.image) {
          const cfError = payload?.errors?.[0]?.message || 'Respons gambar tidak valid.';
          lastError = `Akun Cloudflare #${account.index}: ${cfError}`;
          continue;
        }

        const rawBase64 = payload.result.image.replace(/^data:image\/[a-z+]+;base64,/i, '').trim();
        const bytes = base64ToBytes(rawBase64);
        mimeType = detectImageMimeFromBytes(bytes, 'image/jpeg');
        base64 = rawBase64;
      }

      if (base64.length > 1_800_000) {
        throw new Error('Ukuran gambar hasil AI terlalu besar. Coba buat ulang dengan prompt lebih sederhana.');
      }

      return {
        mode: 'live_api',
        provider: orderedPool.length > 1 ? `Cloudflare Workers AI (Akun #${account.index})` : 'Cloudflare Workers AI',
        model: imageModel,
        slotIndex: account.index,
        imageDataUrl: `data:${mimeType};base64,${base64}`,
        overlayTone,
        promptUsed,
      };
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Gagal membuat gambar dengan Cloudflare Flux.';
      if (msg.includes('Ukuran gambar hasil AI terlalu besar')) {
        throw err;
      }
      lastError = `Akun Cloudflare #${account.index}: ${msg}`;
    }
  }

  throw new Error(lastError);
}

export function createGeminiProvider(): AiProviderAdapter {
  const model = 'gemini-helium';
  return {
    id: 'gemini-primary',
    name: 'Google Gemini (Interactions API)',
    model,
    isConfigured: () => {
      const apiKey = getEnv('GEMINI_API_KEY');
      return Boolean(apiKey && apiKey !== 'MY_GEMINI_API_KEY');
    },
    async generateDesign(req: AiDesignRequest): Promise<AiDesignResponse> {
      const apiKey = getEnv('GEMINI_API_KEY');
      if (!apiKey || apiKey === 'MY_GEMINI_API_KEY') {
        throw new Error('GEMINI_API_KEY is not configured on the server.');
      }
      const ai = new GoogleGenAI({
        apiKey,
        httpOptions: { headers: { 'User-Agent': 'aistudio-build' } },
      });

      const { systemInstruction, userPrompt } = buildPromptInstructions(req);

      const interaction = await ai.interactions.create({
        model,
        input: userPrompt,
        system_instruction: systemInstruction,
        generation_config: { thinking_level: 'low' },
        store: false,
        response_format: {
          type: 'text',
          mime_type: 'application/json',
          schema: DESIGN_RESPONSE_SCHEMA,
        },
      });

      const raw = interaction.output_text?.trim();
      if (!raw) {
        throw new Error('Empty response returned from Gemini API.');
      }

      const parsed = extractJsonObject(raw);
      return normalizeAiDesignPayload(parsed, req, {
        provider: 'Google Gemini',
        model,
        estimatedCostUsd: 0.0008,
      });
    },
  };
}

export function resolveActiveAiProvider(): AiProviderAdapter {
  const cloudflare = createCloudflareProvider();
  if (cloudflare.isConfigured()) {
    return cloudflare;
  }
  const gemini = createGeminiProvider();
  if (gemini.isConfigured()) {
    return gemini;
  }
  return cloudflare;
}

// ==================== RICH DEMO DESIGN PRESET CATALOG ====================

interface DemoThemeBlueprint {
  id: string;
  keywords: string[];
  title: string;
  summary: string;
  recommendedTemplateId: string;
  palette: AiDesignResponse['palette'];
  backgroundType: AiDesignResponse['background']['type'];
  backgroundDesc: string;
  ornament: AiDesignResponse['decorative']['ornament'];
  ornamentDesc: string;
  heroStyle: AiDesignResponse['layout']['heroStyle'];
  defaultFont: string;
  defaultBody: string;
  defaultAnim: AiDesignResponse['animation'];
  tagline: string;
  monogramStyle: string;
}

const DEMO_BLUEPRINTS: DemoThemeBlueprint[] = [
  {
    id: 'lumina-fullbleed-modern',
    keywords: [
      'full',
      'fullbleed',
      'full-bleed',
      'foto penuh',
      'latar foto',
      'kekinian',
      'modern',
      'lumina',
      'glass',
      'kaca buram',
    ],
    title: 'Lumina — Modern Full-Bleed',
    summary:
      'Gaya editorial kekinian berlatar foto penuh di seluruh layar dengan kaca buram elegan, tab lokasi interaktif, galeri geser halus, dan animasi scroll sinematik.',
    recommendedTemplateId: 'tpl-lumina-fullbleed-modern',
    palette: {
      primary: '#E6C6A0',
      secondary: '#9CA3AF',
      background: '#0F1013',
      surface: '#17191E',
      text: '#F7F5F0',
      accent: '#D8B088',
    },
    backgroundType: 'dark-velvet',
    backgroundDesc: 'Fotografi penuh dari ujung ke ujung layar dengan gradasi kaca buram halus.',
    ornament: 'editorial-rule',
    ornamentDesc: 'Garis rambut editorial tipis dan tipografi kontemporer bersih.',
    heroStyle: 'editorial-split',
    defaultFont: 'Cormorant Garamond',
    defaultBody: 'Plus Jakarta Sans',
    defaultAnim: 'curtain-rise',
    tagline: 'Together with our families',
    monogramStyle: 'Judul editorial besar di atas fotografi full-bleed',
  },
  {
    id: 'korean-romance-atelier',
    keywords: [
      'korean',
      'korea',
      'seoul',
      'hanji',
      'hangul',
      'cheongcheopjang',
      'kdrama',
      'atelier',
      'rose pucat',
      'dusty rose',
    ],
    title: 'Seoul Atelier — Korean Romance',
    summary:
      'Undangan minimalis romantis ala studio Seoul dengan kertas hanji hangat, aksen rose pucat lembut, kalender tanggal hati, dan tipografi puitis bersih.',
    recommendedTemplateId: 'tpl-korean-romance-atelier',
    palette: {
      primary: '#9E7678',
      secondary: '#7C8471',
      background: '#F9F6F1',
      surface: '#FFFEFB',
      text: '#2E2826',
      accent: '#C9A8AA',
    },
    backgroundType: 'minimal-paper',
    backgroundDesc: 'Kertas kapas hanji hangat dengan cahaya tirai lembut dan tepi bunga tipis.',
    ornament: 'blush-petals',
    ornamentDesc: 'Tangkai bunga cosmos tipis berpadu aksen garis rambut dan segel lilin rose.',
    heroStyle: 'editorial-split',
    defaultFont: 'Cormorant Garamond',
    defaultBody: 'Plus Jakarta Sans',
    defaultAnim: 'zoom-soft',
    tagline: '우리의 계절, 가장 따뜻한 시작',
    monogramStyle: 'Kop surat hanji editorial dengan tanggal vertikal dan segel tipis',
  },
  {
    id: 'carousel-cinema-noir',
    keywords: [
      'carousel',
      'crousel',
      'karosel',
      'krousel',
      'slide',
      'layar foto',
      'cinema',
      'latar gelap',
      'emas sampanye',
      'sampanye',
      'noir',
    ],
    title: 'Cinema Noir Carousel & Emas Sampanye',
    summary:
      'Layar foto carousel full-screen beranimasi sinematik di atas latar gelap beludru dengan ornamen filigri emas sampanye dan tipografi mewah romantis.',
    recommendedTemplateId: 'tpl-carousel-cinema-noir',
    palette: {
      primary: '#D4AF6A',
      secondary: '#2B241C',
      background: '#0B0A09',
      surface: '#161412',
      text: '#F7F2E8',
      accent: '#DFBA74',
    },
    backgroundType: 'dark-velvet',
    backgroundDesc: 'Layar foto carousel gelap dramatis berpadu kilau beludru hitam hangat.',
    ornament: 'gold-filigree',
    ornamentDesc: 'Ornamen filigri emas sampanye mewah membingkai nuansa romantis malam.',
    heroStyle: 'royal-crest',
    defaultFont: 'Cormorant Garamond',
    defaultBody: 'Plus Jakarta Sans',
    defaultAnim: 'curtain-rise',
    tagline: 'Malam Romantis Penuh Cahaya',
    monogramStyle: 'Monogram editorial emas sampanye di atas layar foto carousel gelap',
  },
  {
    id: 'carousel-editorial',
    keywords: ['carousel', 'crousel', 'karosel', 'vogue', 'lookbook', 'majalah', 'editorial'],
    title: 'Lookbook Editorial Carousel',
    summary:
      'Tata letak layar foto carousel ala majalah mode modern dengan tipografi berkarakter tajam dan alur foto bercerita.',
    recommendedTemplateId: 'tpl-carousel-editorial-vogue',
    palette: {
      primary: '#C23B32',
      secondary: '#2C2623',
      background: '#FAFAFA',
      surface: '#FFFFFF',
      text: '#141416',
      accent: '#C23B32',
    },
    backgroundType: 'minimal-paper',
    backgroundDesc: 'Panggung editorial bersih dengan fokus penuh pada carousel foto pasangan.',
    ornament: 'editorial-rule',
    ornamentDesc: 'Garis editorial presisi dan tipografi sampul gaya majalah.',
    heroStyle: 'editorial-split',
    defaultFont: 'Bodoni Moda',
    defaultBody: 'DM Sans',
    defaultAnim: 'slide-right',
    tagline: 'The Wedding Editorial',
    monogramStyle: 'Tipografi masthead tegas dengan bingkai garis editorial',
  },
  {
    id: 'garden-floral',
    keywords: ['garden', 'taman', 'flower', 'floral', 'bunga', 'bermekaran', 'mekar', 'blossom', 'spring', 'musim semi'],
    title: 'Taman Bunga Romantis Bermekaran',
    summary: 'Nuansa taman bunga cerah penuh kelopak mawar, peoni, dan dedaunan botani yang beranimasi bermekaran lembut dengan tipografi romantis.',
    recommendedTemplateId: 'tpl-sakura-mist-garden',
    palette: { primary: '#9C5C6C', secondary: '#5E7858', background: '#FAF6F0', surface: '#FFFCF8', text: '#2F382B', accent: '#E5BCC5' },
    backgroundType: 'floral-wash',
    backgroundDesc: 'Sapuan cat air taman bunga cerah berbingkai kelopak mawar dan daun eukaliptus.',
    ornament: 'botanical-petals',
    ornamentDesc: 'Ornamen bunga botani berlapis dengan animasi kelopak bermekaran halus.',
    heroStyle: 'framed-arch',
    defaultFont: 'Cormorant Garamond',
    defaultBody: 'Lora',
    defaultAnim: 'floral-drift',
    tagline: 'Kisah Cinta di Taman Bunga',
    monogramStyle: 'Monogram kaligrafi lembut berbingkai lengkung taman bunga',
  },
  {
    id: 'sakura',
    keywords: ['sakura', 'pink', 'merah muda', 'blush', 'peoni', 'jepang', 'fajar'],
    title: 'Sakura Fajar & Peoni Merah Muda',
    summary: 'Lembah berkabut fajar dengan bingkai lengkung sakura, gradasi blush lembut, dan sentuhan kelopak bunga yang bergoyang halus.',
    recommendedTemplateId: 'tpl-sakura-mist-garden',
    palette: { primary: '#B56E7E', secondary: '#6B806C', background: '#F9F0F1', surface: '#FFF9FA', text: '#412830', accent: '#E7BEC7' },
    backgroundType: 'floral-wash',
    backgroundDesc: 'Kabut fajar merah muda pucat dengan tekstur bunga sakura lembut.',
    ornament: 'blush-petals',
    ornamentDesc: 'Kelopak sakura dan peoni blush yang membingkai sudut kartu.',
    heroStyle: 'framed-arch',
    defaultFont: 'Great Vibes',
    defaultBody: 'Cormorant Garamond',
    defaultAnim: 'floral-drift',
    tagline: 'Kisah Cinta di Bawah Sakura',
    monogramStyle: 'Monogram kaligrafi halus berbingkai lengkung sakura',
  },
  {
    id: 'azure',
    keywords: ['biru', 'azure', 'hidrangea', 'hydrangea', 'langit', 'laut', 'blue'],
    title: 'Biru Hidrangea & Kabut Pegunungan',
    summary: 'Nuansa biru pucat menenangkan dengan bingkai oktagon bergaris ganda beraksen berlian sudut dan daun eukaliptus perak.',
    recommendedTemplateId: 'tpl-azure-hydrangea-mist',
    palette: { primary: '#567B9E', secondary: '#7C9386', background: '#EAF1F8', surface: '#F7FAFD', text: '#213447', accent: '#B5CDE4' },
    backgroundType: 'botanical-mist',
    backgroundDesc: 'Pegunungan berkabut biru pucat yang sejuk dan elegan.',
    ornament: 'olive-botanical',
    ornamentDesc: 'Rangkaian hidrangea biru, gardenia putih, dan eukaliptus perak.',
    heroStyle: 'framed-arch',
    defaultFont: 'Cinzel',
    defaultBody: 'Lora',
    defaultAnim: 'zoom-soft',
    tagline: 'Janji Suci di Atas Awan',
    monogramStyle: 'Monogram oktagon arsitektural beraksen berlian perak',
  },
  {
    id: 'lavender',
    keywords: ['lavender', 'ungu', 'violet', 'lilac', 'provence', 'purple'],
    title: 'Lembah Lavender Provence',
    summary: 'Perbukitan lavender ungu lembut bermandikan cahaya pagi hangat dengan bingkai oval kartus bertepi titik halus.',
    recommendedTemplateId: 'tpl-lavender-valley-mist',
    palette: { primary: '#7D679B', secondary: '#B99264', background: '#F3EFF8', surface: '#FAF8FD', text: '#352B44', accent: '#CEC0E3' },
    backgroundType: 'floral-wash',
    backgroundDesc: 'Hamparan lavender berkabut dengan nuansa pastel ungu-sampanye.',
    ornament: 'olive-botanical',
    ornamentDesc: 'Bunga lavender, mawar sampanye, dan chamomile yang manis.',
    heroStyle: 'framed-arch',
    defaultFont: 'Alex Brush',
    defaultBody: 'Plus Jakarta Sans',
    defaultAnim: 'floral-drift',
    tagline: 'Harmoni Cinta Provence',
    monogramStyle: 'Monogram oval kartus berbingkai garis titik halus',
  },
  {
    id: 'sage',
    keywords: ['sage', 'hijau', 'botani', 'botanical', 'zaitun', 'eucalyptus', 'pegunungan', 'alam', 'rumah kaca'],
    title: 'Kabut Sage Highland & Zaitun',
    summary: 'Keindahan botani pegunungan hijau sage dengan bingkai kubah ogee putih bersusun dan suasana rumah kaca yang menenangkan.',
    recommendedTemplateId: 'tpl-misty-sage-highland',
    palette: { primary: '#627E6A', secondary: '#8E3B46', background: '#E8F1EC', surface: '#F4F9F6', text: '#2B3B32', accent: '#95AE9B' },
    backgroundType: 'botanical-mist',
    backgroundDesc: 'Kabut lembut hijau sage berpadu tekstur botani pegunungan.',
    ornament: 'olive-botanical',
    ornamentDesc: 'Daun zaitun, pinus segar, dan aksen mawar burgundy-blush.',
    heroStyle: 'framed-arch',
    defaultFont: 'Cormorant Garamond',
    defaultBody: 'Plus Jakarta Sans',
    defaultAnim: 'floral-drift',
    tagline: 'Pertemuan Dua Hati',
    monogramStyle: 'Monogram serif lembut di dalam bingkai kubah ogee',
  },
  {
    id: 'islamic',
    keywords: ['islam', 'islami', 'zamrud', 'emerald', 'mihrab', 'akad', 'syari', 'masjid'],
    title: 'Zamrud Mihrab & Emas Sakral',
    summary: 'Konsep Islami mewah bernuansa hijau zamrud gelap dengan bingkai lengkung mihrab emas dan nuansa sakral yang berwibawa.',
    recommendedTemplateId: 'tpl-islamic-emerald',
    palette: { primary: '#D4AF6A', secondary: '#143328', background: '#0F241D', surface: '#173329', text: '#F5EFE3', accent: '#C8A158' },
    backgroundType: 'dark-velvet',
    backgroundDesc: 'Beludru hijau zamrud tua dengan siluet geometri mihrab tipis.',
    ornament: 'islamic-arch',
    ornamentDesc: 'Bingkai lengkung mihrab Islami berlapis garis emas sampanye.',
    heroStyle: 'royal-crest',
    defaultFont: 'Cinzel',
    defaultBody: 'Cormorant Garamond',
    defaultAnim: 'curtain-rise',
    tagline: 'Walimatul Urs',
    monogramStyle: 'Krest inisial di bawah kubah mihrab emas',
  },
  {
    id: 'obsidian',
    keywords: ['hitam', 'gelap', 'obsidian', 'black', 'luxury', 'royal', 'glamor', 'malam'],
    title: 'Obsidian Malam & Emas Sampanye',
    summary: 'Keanggunan pesta malam penuh kemewahan dengan kontras hitam obsidian pekat, aksen emas hangat, dan animasi sinematik.',
    recommendedTemplateId: 'tpl-luxury-obsidian',
    palette: { primary: '#D8B46E', secondary: '#3A3229', background: '#141210', surface: '#1F1B17', text: '#F6F0E4', accent: '#C69C5D' },
    backgroundType: 'dark-velvet',
    backgroundDesc: 'Permukaan hitam beludru hangat dengan kilau garis tipis emas.',
    ornament: 'gold-filigree',
    ornamentDesc: 'Filigri sudut emas mewah dengan aksen simetris klasik.',
    heroStyle: 'royal-crest',
    defaultFont: 'Bodoni Moda',
    defaultBody: 'DM Sans',
    defaultAnim: 'royal-reveal',
    tagline: 'Gala Pernikahan',
    monogramStyle: 'Monogram editorial tinggi dengan garis bingkai ganda emas',
  },
  {
    id: 'javanese',
    keywords: ['jawa', 'keraton', 'jogja', 'solo', 'batik', 'tradisional', 'adat', 'sunda'],
    title: 'Keraton Jawa & Sogan Emas',
    summary: 'Sentuhan tradisi Nusantara yang hangat dengan warna cokelat sogan, motif sudut batik halus, dan wibawa keluarga besar.',
    recommendedTemplateId: 'tpl-traditional-javanese',
    palette: { primary: '#C19A5B', secondary: '#5E3B28', background: '#2A1D15', surface: '#38271D', text: '#F6EBDC', accent: '#D8B87E' },
    backgroundType: 'dark-velvet',
    backgroundDesc: 'Nuansa kayu jati dan cokelat sogan klasik berhiaskan bayangan batik.',
    ornament: 'batik-corner',
    ornamentDesc: 'Ornamen sudut batik keraton berwarna emas tembaga.',
    heroStyle: 'royal-crest',
    defaultFont: 'Cinzel',
    defaultBody: 'Lora',
    defaultAnim: 'royal-reveal',
    tagline: 'Pahargyan Temanten',
    monogramStyle: 'Gunungan dan monogram emas khas tradisi Jawa',
  },
  {
    id: 'heritage',
    keywords: ['songket', 'maroon', 'merah', 'crimson', 'minang', 'palembang', 'batak', 'melayu'],
    title: 'Songket Crimson & Emas Diraja',
    summary: 'Kemegahan adat Nusantara dengan warna merah marun songket yang berani, aksen emas cerah, dan bingkai medali budaya.',
    recommendedTemplateId: 'tpl-cultural-heritage',
    palette: { primary: '#E0B969', secondary: '#6E1E28', background: '#3F1117', surface: '#521820', text: '#FDF4E7', accent: '#C89B49' },
    backgroundType: 'dark-velvet',
    backgroundDesc: 'Kain songket merah marun dalam berpadu sulaman benang emas.',
    ornament: 'songket-crest',
    ornamentDesc: 'Ornamen medali songket simetris dengan sentuhan keemasan.',
    heroStyle: 'royal-crest',
    defaultFont: 'Cinzel',
    defaultBody: 'Plus Jakarta Sans',
    defaultAnim: 'curtain-rise',
    tagline: 'Perhelatan Adat',
    monogramStyle: 'Medali songket marun-emas berwibawa',
  },
  {
    id: 'rustic',
    keywords: ['rustic', 'terakota', 'terracotta', 'ubud', 'kayu', 'cokelat', 'autumn', 'senja', 'boho'],
    title: 'Terakota Ubud & Linen Senja',
    summary: 'Kehangatan perayaan luar ruang bernuansa terakota, krem pasir lembut, dan ilustrasi dedaunan kering bergaya bohemian.',
    recommendedTemplateId: 'tpl-rustic-terracotta',
    palette: { primary: '#A46444', secondary: '#6D7B61', background: '#F7F1E8', surface: '#FFFBF4', text: '#35261D', accent: '#D8B49B' },
    backgroundType: 'ivory-linen',
    backgroundDesc: 'Kertas katun hangat bertekstur alami seperti senja di Ubud.',
    ornament: 'rustic-wreath',
    ornamentDesc: 'Karangan daun kering dan ranting pampas hangat.',
    heroStyle: 'framed-arch',
    defaultFont: 'Playfair Display',
    defaultBody: 'Lora',
    defaultAnim: 'slide-right',
    tagline: 'Hangat dalam Kebersamaan',
    monogramStyle: 'Rangkaian ranting rustic mengelilingi inisial mempelai',
  },
  {
    id: 'minimal',
    keywords: ['minimal', 'minimalis', 'bersih', 'clean', 'modern', 'editorial', 'majalah', 'vogue', 'monokrom'],
    title: 'Editorial Monokrom & Kertas Linen',
    summary: 'Tata letak majalah modern dengan tipografi berkarakter tajam, ruang bernapas lega, dan garis bingkai minimalis.',
    recommendedTemplateId: 'tpl-modern-editorial',
    palette: { primary: '#2F2A26', secondary: '#8E8275', background: '#FBF9F5', surface: '#FFFFFF', text: '#1C1917', accent: '#C8B9A6' },
    backgroundType: 'minimal-paper',
    backgroundDesc: 'Permukaan kertas putih hangat super bersih tanpa gangguan visual.',
    ornament: 'editorial-rule',
    ornamentDesc: 'Garis editorial presisi dan penomoran bab bergaya majalah.',
    heroStyle: 'editorial-split',
    defaultFont: 'Bodoni Moda',
    defaultBody: 'DM Sans',
    defaultAnim: 'minimal-clean',
    tagline: 'Edisi Hari Bahagia',
    monogramStyle: 'Tipografi editorial tegas berbingkai garis tipis',
  },
  {
    id: 'ivory',
    keywords: ['putih', 'gading', 'ivory', 'mawar', 'emas', 'klasik', 'classic', 'romantis'],
    title: 'Mawar Putih Gading & Emas Klasik',
    summary: 'Keanggunan klasik abadi dengan latar putih gading lembut, aksen emas sampanye halus, dan rangkaian mawar putih romantis.',
    recommendedTemplateId: 'tpl-classic-ivory',
    palette: { primary: '#B8894A', secondary: '#8C9B84', background: '#FAF7F2', surface: '#FFFDF9', text: '#24201C', accent: '#DFC59A' },
    backgroundType: 'ivory-linen',
    backgroundDesc: 'Tekstur kertas linen gading lembut dengan bingkai tipis emas.',
    ornament: 'white-roses',
    ornamentDesc: 'Mawar putih klasik berpadu aksen dedaunan emas sampanye.',
    heroStyle: 'framed-arch',
    defaultFont: 'Playfair Display',
    defaultBody: 'Plus Jakarta Sans',
    defaultAnim: 'fade-up',
    tagline: 'Undangan Pernikahan',
    monogramStyle: 'Monogram serif terangkai di dalam bingkai lengkung emas',
  },
];

const WORDING_VARIATIONS: AiDesignResponse['wording'][] = [
  {
    openingQuote:
      '“Dan di antara tanda-tanda kebesaran-Nya ialah Dia menciptakan pasangan-pasangan untukmu dari jenismu sendiri, agar kamu cenderung dan merasa tenteram kepadanya, dan Dia menjadikan di antaramu rasa kasih dan sayang.”',
    invitationHeadline: 'Dengan memohon rahmat dan ridho Tuhan Yang Maha Esa, kami mengundang Anda untuk menghadiri hari bahagia pernikahan kami',
    ceremonyLead: 'Kehadiran serta doa restu Bapak/Ibu/Saudara/i merupakan kehormatan dan kebahagiaan terdalam bagi kami dalam mengawali babak baru kehidupan.',
    closingNote: 'Atas kehadiran dan doa restu yang diberikan, kami mengucapkan terima kasih yang sebesar-besarnya.',
  },
  {
    openingQuote:
      '“Cinta bukanlah tentang menemukan seseorang yang sempurna, melainkan belajar melihat keutuhan dan keindahan di dalam satu sama lain setiap hari.”',
    invitationHeadline: 'Dengan penuh rasa syukur, kami mengundang Bapak/Ibu/Saudara/i untuk turut merayakan awal perjalanan baru kami bersama',
    ceremonyLead: 'Di hari yang hangat dan penuh makna ini, kehadiran Anda menjadi saksi terindah atas janji suci yang kami ikrarkan.',
    closingNote: 'Merupakan kebahagiaan tak ternilai apabila Anda berkenan hadir dan meninggalkan doa terbaik untuk rumah tangga kami.',
  },
  {
    openingQuote:
      '“Dua jiwa, satu langkah, dan seribu cerita yang akan kita tulis bersama sepanjang musim yang berganti.”',
    invitationHeadline: 'Bersama keluarga kedua belah pihak, kami dengan bahagia mengundang Anda untuk hadir di momen spesial pernikahan kami',
    ceremonyLead: 'Tiada yang lebih berarti selain berkumpul dalam doa dan tawa bersama orang-orang terkasih di hari istimewa ini.',
    closingNote: 'Terima kasih telah menjadi bagian dari kisah kami. Sampai jumpa di hari penuh kebahagiaan ini.',
  },
  {
    openingQuote:
      '“Sebab setiap pertemuan selalu menyimpan alasan, dan di antara begitu banyak kemungkinan, hati kami akhirnya menemukan tempat pulang.”',
    invitationHeadline: 'Dengan segenap kerendahan hati dan suka cita, kami mengundang Anda untuk menyaksikan ikrar pernikahan kami',
    ceremonyLead: 'Semoga setiap langkah menuju pelaminan ini senantiasa dilimpahi berkah, kedamaian, dan kasih sayang yang tak pernah padam.',
    closingNote: 'Salam hangat dan ucapan terima kasih tulus dari kami berdua beserta seluruh keluarga.',
  },
];

export function buildDemoDesign(req: AiDesignRequest): AiDesignResponse {
  const combined = `${req.prompt || ''} ${req.stylePreference || ''} ${req.backgroundPreference || ''} ${req.decorativePreference || ''} ${req.layoutPreference || ''}`.toLowerCase();
  const seed = Math.abs(Math.floor(Number(req.variationSeed) || Date.now() % 10000));

  let bestScore = 0;
  const scored = DEMO_BLUEPRINTS.map((bp) => {
    const score = bp.keywords.reduce((sum, kw) => sum + (combined.includes(kw) ? 1 : 0), 0);
    if (score > bestScore) bestScore = score;
    return { bp, score };
  });

  let candidates = bestScore > 0 ? scored.filter((s) => s.score === bestScore).map((s) => s.bp) : DEMO_BLUEPRINTS;
  if (candidates.length > 1 && req.previousTemplateId) {
    const withoutPrev = candidates.filter((bp) => bp.recommendedTemplateId !== req.previousTemplateId);
    if (withoutPrev.length > 0) candidates = withoutPrev;
  }

  const chosen = candidates[seed % candidates.length];
  const wording = WORDING_VARIATIONS[seed % WORDING_VARIATIONS.length];
  const mappedTypo = mapTypographyPreference(req.typographyPreference);
  const requestedAnim =
    req.animationPreference && (VALID_ANIMATIONS as readonly string[]).includes(req.animationPreference)
      ? (req.animationPreference as AiDesignResponse['animation'])
      : chosen.defaultAnim;

  const altFonts = ['Playfair Display', 'Cormorant Garamond', 'Great Vibes', 'Alex Brush', 'Cinzel', 'Bodoni Moda'];
  const displayFont =
    req.elementToRegenerate === 'typography'
      ? altFonts[seed % altFonts.length]
      : mappedTypo?.displayFont || chosen.defaultFont;
  const bodyFont =
    req.elementToRegenerate === 'typography'
      ? VALID_BODY_FONTS[seed % VALID_BODY_FONTS.length]
      : mappedTypo?.bodyFont || chosen.defaultBody;

  // Respect user-picked colors when explicitly customized away from defaults or on palette refresh
  const primary =
    req.elementToRegenerate === 'palette'
      ? chosen.palette.primary
      : req.mainColor && req.mainColor.toUpperCase() !== '#B8894A' && isValidHexColor(req.mainColor)
        ? req.mainColor
        : chosen.palette.primary;
  const secondary =
    req.elementToRegenerate === 'palette'
      ? chosen.palette.secondary
      : req.secondaryColor && req.secondaryColor.toUpperCase() !== '#6B7A63' && isValidHexColor(req.secondaryColor)
        ? req.secondaryColor
        : chosen.palette.secondary;

  const intent = detectPromptIntent(req);
  const customTheme = buildSeededCustomTheme(req, intent, chosen.recommendedTemplateId, chosen.ornament);

  return enforcePromptIntent({
    mode: 'demo_mode',
    provider: 'Pratinjau Demo Lokal e-Moment',
    model: 'demo-design-presets',
    estimatedCostUsd: 0,
    conceptTitle: chosen.title,
    conceptSummary: `${chosen.summary} (Mode Pratinjau Demo — hubungkan API Cloudflare Workers AI di server untuk variasi AI tanpa batas.)`,
    recommendedTemplateId: chosen.recommendedTemplateId,
    palette: {
      ...chosen.palette,
      primary,
      secondary,
      accent: primary,
    },
    typography: {
      displayFont,
      bodyFont,
      styleNote: `Kombinasi ${displayFont} untuk judul dan ${bodyFont} untuk isi acara agar selaras dengan nuansa ${chosen.title.toLowerCase()}.`,
    },
    background: {
      type: chosen.backgroundType,
      description: chosen.backgroundDesc,
    },
    decorative: {
      ornament: chosen.ornament,
      description: chosen.ornamentDesc,
    },
    layout: {
      heroStyle: chosen.heroStyle,
      spacing: seed % 2 === 0 ? 'airy' : 'balanced',
      suggestedOrder: ['splash', 'couple', 'profiles', 'countdown', 'events', 'story', 'gallery', 'location', 'rsvp', 'wishes', 'gift', 'closing'],
    },
    animation: requestedAnim,
    wording,
    coverDesign: {
      monogramStyle: chosen.monogramStyle,
      tagline: chosen.tagline,
      ctaLabel: 'Buka Undangan',
    },
    customTheme,
  }, req);
}

// ==================== BACKEND SUBSCRIPTION ENFORCEMENT ====================

export const SUBSCRIPTION_LIMITS: Record<
  'free' | 'premium' | 'enterprise',
  {
    maxInvitations: number;
    maxGuestsPerInvitation: number;
    allowPremiumTemplates: boolean;
    allowAiStudio: boolean;
    allowCsvTools: boolean;
    allowResellerMode: boolean;
    allowCustomSeo: boolean;
  }
> = {
  free: {
    maxInvitations: 1,
    maxGuestsPerInvitation: 50,
    allowPremiumTemplates: false,
    allowAiStudio: true,
    allowCsvTools: false,
    allowResellerMode: false,
    allowCustomSeo: false,
  },
  premium: {
    maxInvitations: 5,
    maxGuestsPerInvitation: 500,
    allowPremiumTemplates: true,
    allowAiStudio: true,
    allowCsvTools: true,
    allowResellerMode: false,
    allowCustomSeo: false,
  },
  enterprise: {
    maxInvitations: 50,
    maxGuestsPerInvitation: 5000,
    allowPremiumTemplates: true,
    allowAiStudio: true,
    allowCsvTools: true,
    allowResellerMode: true,
    allowCustomSeo: true,
  },
};

export const ALLOWED_PROVIDER_ENV_REFS = new Set([
  'CLOUDFLARE_API_TOKEN',
  'CLOUDFLARE_ACCOUNT_ID',
  'GEMINI_API_KEY',
  'OPENAI_API_KEY',
  'ANTHROPIC_API_KEY',
  'REPLICATE_API_TOKEN',
  'STABILITY_API_KEY',
]);

export interface ApiResult {
  status: number;
  body: Record<string, unknown>;
}

export function handleHealth(): ApiResult {
  const cfPool = getCloudflareAccountPool();
  const gemini = createGeminiProvider();
  return {
    status: 200,
    body: {
      ok: true,
      timestamp: new Date().toISOString(),
      cloudflareConfigured: cfPool.length > 0,
      cloudflareAccountCount: cfPool.length,
      imageGenerationAvailable: cfPool.length > 0,
      geminiConfigured: gemini.isConfigured(),
    },
  };
}

export function handleAiStatus(): ApiResult {
  const cfPool = getCloudflareAccountPool();
  const active = resolveActiveAiProvider();
  const configured = active.isConfigured();
  return {
    status: 200,
    body: {
      primaryProvider: {
        id: active.id,
        name: active.name,
        model: active.model,
        configured,
        status: configured ? 'connected' : 'not_configured',
      },
      configuredAccountCount: cfPool.length,
      maxAccountSlots: CLOUDFLARE_ACCOUNT_SLOTS.length,
      imageGenerationAvailable: cfPool.length > 0,
      imageModel: resolveCloudflareImageModel(),
      fallbackDemoAvailable: true,
    },
  };
}

export async function handleGenerateDesign(body: AiDesignRequest | null | undefined): Promise<ApiResult> {
  if (!body || typeof body.prompt !== 'string' || body.prompt.trim().length < 4 || body.prompt.length > 1000) {
    return {
      status: 400,
      body: { error: 'Masukkan deskripsi desain antara 4 hingga 1000 karakter.' },
    };
  }

  if (body.demoMode === true) {
    return {
      status: 200,
      body: buildDemoDesign(body) as unknown as Record<string, unknown>,
    };
  }

  const activeProvider = resolveActiveAiProvider();
  if (!activeProvider.isConfigured()) {
    return {
      status: 503,
      body: {
        error: 'API Cloudflare Workers AI belum dikonfigurasi di server. Atur CLOUDFLARE_ACCOUNT_ID dan CLOUDFLARE_API_TOKEN di Variables and Secrets Cloudflare Worker atau AI Studio Secrets, atau aktifkan Mode Pratinjau Demo.',
        code: 'AI_PROVIDER_NOT_CONFIGURED',
      },
    };
  }

  try {
    const result = await activeProvider.generateDesign(body);
    return {
      status: 200,
      body: result as unknown as Record<string, unknown>,
    };
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Pembuatan desain AI gagal.';
    return {
      status: 502,
      body: {
        error: `Permintaan ke penyedia AI gagal: ${message}`,
        code: 'AI_UPSTREAM_ERROR',
      },
    };
  }
}

export async function handleGenerateFreshImage(body: AiImageRequest | null | undefined): Promise<ApiResult> {
  if (!body || typeof body.prompt !== 'string' || body.prompt.trim().length < 4 || body.prompt.length > 1000) {
    return {
      status: 400,
      body: { error: 'Masukkan deskripsi visual antara 4 hingga 1000 karakter.' },
    };
  }

  if (getCloudflareAccountPool().length === 0) {
    return {
      status: 503,
      body: {
        error: 'Pembuatan latar gambar AI (Flux) memerlukan minimal 1 pasang CLOUDFLARE_ACCOUNT_ID dan CLOUDFLARE_API_TOKEN di server.',
        code: 'CF_IMAGE_NOT_CONFIGURED',
      },
    };
  }

  try {
    const result = await generateFreshImageWithCloudflare(body);
    return {
      status: 200,
      body: result as unknown as Record<string, unknown>,
    };
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Pembuatan latar gambar AI gagal.';
    return {
      status: 502,
      body: {
        error: `Gagal membuat gambar latar AI: ${message}`,
        code: 'AI_IMAGE_UPSTREAM_ERROR',
      },
    };
  }
}

export function handleValidateSubscriptionAction(payload: Record<string, unknown> | null | undefined): ApiResult {
  const {
    tier,
    action,
    currentInvitationCount = 0,
    currentGuestCount = 0,
    templateIsPremium = false,
  } = payload || {};

  const validTier: 'free' | 'premium' | 'enterprise' =
    tier === 'enterprise' || tier === 'premium' ? tier : 'free';
  const limits = SUBSCRIPTION_LIMITS[validTier];

  if (action === 'create_invitation') {
    if (Number(currentInvitationCount) >= limits.maxInvitations) {
      return {
        status: 403,
        body: {
          allowed: false,
          reason: `Paket ${validTier.toUpperCase()} Anda mendukung maksimal ${limits.maxInvitations} proyek undangan. Upgrade ke Premium atau Enterprise untuk membuat lebih banyak.`,
          limits,
        },
      };
    }
  }

  if (action === 'use_template' && Boolean(templateIsPremium) && !limits.allowPremiumTemplates) {
    return {
      status: 403,
      body: {
        allowed: false,
        reason: 'Template ini khusus untuk pelanggan paket Premium dan Enterprise.',
        limits,
      },
    };
  }

  if (action === 'add_guest') {
    if (Number(currentGuestCount) >= limits.maxGuestsPerInvitation) {
      return {
        status: 403,
        body: {
          allowed: false,
          reason: `Paket ${validTier.toUpperCase()} Anda mendukung hingga ${limits.maxGuestsPerInvitation} tamu per undangan. Upgrade paket untuk menambah kapasitas tamu.`,
          limits,
        },
      };
    }
  }

  if (action === 'csv_import' && !limits.allowCsvTools) {
    return {
      status: 403,
      body: {
        allowed: false,
        reason: 'Fitur impor dan ekspor CSV massal tersedia mulai paket Premium dan Enterprise.',
        limits,
      },
    };
  }

  if (action === 'use_ai_studio' && !limits.allowAiStudio) {
    return {
      status: 403,
      body: {
        allowed: false,
        reason: 'Akses AI Desain Studio saat ini tidak tersedia pada paket Anda.',
        limits,
      },
    };
  }

  if ((action === 'white_label' || action === 'custom_seo') && !limits.allowResellerMode) {
    return {
      status: 403,
      body: {
        allowed: false,
        reason: 'Fitur White-Label dan SEO kustom khusus untuk paket Enterprise & Wedding Organizer.',
        limits,
      },
    };
  }

  return { status: 200, body: { allowed: true, limits } };
}

export function handleAdminTestProvider(payload: Record<string, unknown> | null | undefined): ApiResult {
  const { secretEnvRef, providerType } = payload || {};
  const requested = typeof secretEnvRef === 'string' ? secretEnvRef.trim() : 'CLOUDFLARE_API_TOKEN';
  if (!ALLOWED_PROVIDER_ENV_REFS.has(requested)) {
    return {
      status: 400,
      body: {
        error: 'Unsupported provider secret reference. Use a standard AI provider key name.',
      },
    };
  }
  const val = getEnv(requested);
  let isPresent = Boolean(
    val &&
      val !== 'MY_GEMINI_API_KEY' &&
      val !== 'MY_CLOUDFLARE_API_TOKEN' &&
      val.trim().length > 8
  );

  const matchingSlot = CLOUDFLARE_ACCOUNT_SLOTS.find((slot) => slot.tokenEnv === requested);
  let pairedAccountEnv: string | undefined;
  let accountIdValid: boolean | undefined;

  if (matchingSlot) {
    pairedAccountEnv = matchingSlot.accountIdEnv;
    accountIdValid = isValidCloudflareAccountId(getEnv(matchingSlot.accountIdEnv));
    isPresent = isPresent && accountIdValid;
  }

  const cfPool = getCloudflareAccountPool();
  return {
    status: 200,
    body: {
      envRef: requested,
      pairedAccountEnv,
      accountIdValid,
      slotIndex: matchingSlot?.index,
      configuredAccountCount: cfPool.length,
      providerType: typeof providerType === 'string' && providerType.trim() ? providerType.trim() : 'cloudflare',
      configured: isPresent,
      status: isPresent ? 'healthy' : 'missing_secret',
      checkedAt: new Date().toISOString(),
    },
  };
}

// ==================== FULL FROM-SCRATCH HTML/CSS AI THEME CODE GENERATOR ====================

export interface AiThemeCodeRequest {
  prompt: string;
  conceptTitle?: string;
  palette?: {
    primary?: string;
    secondary?: string;
    background?: string;
    surface?: string;
    text?: string;
    accent?: string;
  };
  typography?: {
    displayFont?: string;
    bodyFont?: string;
  };
  hasAiArtwork?: boolean;
  demoMode?: boolean;
  variationSeed?: number;
}

export interface AiThemeCodeResponse {
  mode: 'live_api' | 'demo_mode';
  provider: string;
  model: string;
  html: string;
  conceptTitle: string;
  estimatedCostUsd: number;
}

function sanitizeGeneratedThemeHtml(raw: string): string {
  let cleaned = raw
    .trim()
    .replace(/^```(?:html|xml)?\s*/i, '')
    .replace(/\s*```$/i, '')
    .trim();

  // Extract HTML document if surrounded by prose
  const docStart = cleaned.search(/<!doctype\s+html|<html[\s>]/i);
  if (docStart > 0) {
    cleaned = cleaned.slice(docStart);
  }
  const htmlEnd = cleaned.toLowerCase().lastIndexOf('</html>');
  if (htmlEnd !== -1) {
    cleaned = cleaned.slice(0, htmlEnd + 7);
  }

  // Remove dangerous or external-script tags while keeping Google Fonts and inline CSS/JS
  cleaned = cleaned
    .replace(/<base\b[^>]*>/gi, '')
    .replace(/<meta\b[^>]*http-equiv\s*=\s*["']?refresh["']?[^>]*>/gi, '')
    .replace(/<script\b[^>]*\bsrc\s*=\s*["'][^"']*["'][^>]*>[\s\S]*?<\/script>/gi, '')
    .replace(/<iframe\b[\s\S]*?<\/iframe>/gi, '')
    .replace(/<object\b[\s\S]*?<\/object>/gi, '')
    .replace(/<embed\b[^>]*>/gi, '');

  // Keep only Google Fonts stylesheets if external <link rel="stylesheet">
  cleaned = cleaned.replace(/<link\b[^>]*>/gi, (tag) => {
    if (/rel\s*=\s*["']?stylesheet/i.test(tag)) {
      return /fonts\.googleapis\.com/i.test(tag) ? tag : '';
    }
    if (/fonts\.gstatic\.com|fonts\.googleapis\.com/i.test(tag)) {
      return tag;
    }
    return '';
  });

  // Neutralize sandbox-blocked browser APIs inside inline scripts to prevent SecurityError noise
  cleaned = cleaned.replace(
    /<script\b([^>]*)>([\s\S]*?)<\/script>/gi,
    (_m, attrs: string, body: string) => {
      const safeBody = body
        .replace(/\b(window\.)?(localStorage|sessionStorage)\b/g, '({})')
        .replace(/\bdocument\.cookie\b/g, '""')
        .replace(/\bwindow\.alert\s*\(/g, 'void(')
        .replace(/\bwindow\.confirm\s*\(/g, 'Boolean(');
      return `<script${attrs}>${safeBody}</script>`;
    }
  );

  // Close unclosed <style> / <script> tags if model stopped early
  const styleOpens = (cleaned.match(/<style\b/gi) || []).length;
  const styleCloses = (cleaned.match(/<\/style>/gi) || []).length;
  if (styleOpens > styleCloses) {
    cleaned += '\n</style>';
  }
  const scriptOpens = (cleaned.match(/<script\b/gi) || []).length;
  const scriptCloses = (cleaned.match(/<\/script>/gi) || []).length;
  if (scriptOpens > scriptCloses) {
    cleaned += '\n</script>';
  }

  // Trim runaway length so it stays well within Firestore's 1MB document limit
  if (cleaned.length > 90_000) {
    cleaned = cleaned.slice(0, 90_000);
  }
  return cleaned;
}

function isValidGeneratedThemeHtml(html: string): { valid: boolean; reason?: string } {
  if (!html || html.length < 600) {
    return { valid: false, reason: 'kode HTML terlalu pendek atau tidak lengkap.' };
  }
  const styleOpens = (html.match(/<style\b/gi) || []).length;
  const styleCloses = (html.match(/<\/style>/gi) || []).length;
  if (styleOpens !== styleCloses) {
    return { valid: false, reason: 'tag <style> tidak tertutup sempurna.' };
  }
  const scriptOpens = (html.match(/<script\b/gi) || []).length;
  const scriptCloses = (html.match(/<\/script>/gi) || []).length;
  if (scriptOpens !== scriptCloses) {
    return { valid: false, reason: 'tag <script> tidak tertutup sempurna.' };
  }
  const hasCover = /id\s*=\s*["']cover["']/i.test(html);
  const hasInvitation = /id\s*=\s*["']invitation["']/i.test(html);
  if (!hasCover || !hasInvitation) {
    return { valid: false, reason: 'elemen #cover atau #invitation tidak ditemukan.' };
  }
  const visibleOnly = html
    .replace(/<style\b[\s\S]*?<\/style>/gi, '')
    .replace(/<script\b[\s\S]*?<\/script>/gi, '')
    .replace(/<[^>]+>/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
  if (visibleOnly.length < 220) {
    return { valid: false, reason: 'konten teks HTML terlalu sedikit.' };
  }
  return { valid: true };
}

function buildCodeGenerationPrompts(req: AiThemeCodeRequest) {
  const intent = detectPromptIntent({ prompt: req.prompt });
  const bgHint = req.palette?.background || (intent.wantsDark ? '#0E0C0A' : '#FAF6F0');
  const surfaceHint = req.palette?.surface || (intent.wantsDark ? '#181410' : '#FFFCF8');
  const primaryHint = req.palette?.primary || (intent.wantsDark ? '#D4AF6A' : intent.wantsGardenFloral ? '#8E5A68' : '#A67C3D');
  const secondaryHint = req.palette?.secondary || (intent.wantsDark ? '#2B241C' : '#5E7858');
  const textHint = req.palette?.text || (intent.wantsDark ? '#F7F2E8' : '#2C3329');
  const displayFont = req.typography?.displayFont || (intent.wantsGardenFloral ? 'Cormorant Garamond' : 'Playfair Display');
  const bodyFont = req.typography?.bodyFont || 'Plus Jakarta Sans';

  const systemInstruction = [
    'Anda adalah Principal Creative Frontend Engineer & Art Director untuk undangan pernikahan digital mewah.',
    'Tugas Anda: TULIS KODE HTML5 + CSS3 + vanilla JavaScript LENGKAP dari nol (bukan JSON, bukan penjelasan, bukan markdown fence) untuk satu halaman undangan pernikahan digital mobile-first yang BENAR-BENAR UNIK, artistik, puitis, dan sepenuhnya sesuai prompt pengguna.',
    'ATURAN KETAT:',
    '1. Output WAJIB dimulai dengan <!DOCTYPE html> dan diakhiri </html>. JANGAN tulis teks apapun di luar HTML. Tutup semua tag <style>, <script>, <body>, dan </html>.',
    '2. WAJIB merancang tata letak, bentuk kartu, ornamen inline <svg> artistik berlapis (bukan segitiga/kotak sederhana!), tipografi Google Fonts, dan animasi CSS @keyframes dari nol sesuai permintaan pengguna.',
    intent.wantsCarousel
      ? '3. Pengguna meminta carousel foto — bangun galeri slider/carousel foto interaktif dengan tombol navigasi dan transisi halus.'
      : '3. DILARANG membuat carousel foto, thumbnail strip foto di sampul, indikator slide 01/04, atau slider otomatis karena pengguna TIDAK memintanya.',
    intent.wantsGardenFloral && !intent.wantsDark
      ? '4. Pengguna meminta tema TAMAN BUNGA / GARDEN FLOWER / BERMEKARAN: WAJIB pakai latar terang hangat/pastel yang lembut dan romantis (JANGAN gelap/hitam dan JANGAN pink neon!), buat ornamen bunga botani inline SVG yang berlapis kelopak + daun + tangkai melengkung yang BERMEKARAN halus dengan @keyframes scale/rotate + kelopak jatuh melayang lembut.'
      : intent.wantsDark
        ? '4. Pengguna meminta suasana GELAP / MEWAH: gunakan latar gelap kaya beraksen cahaya lembut, garis tipis elegan, dan animasi shimmer/fade halus.'
        : '4. Sesuaikan nuansa warna, cahaya, dan animasi @keyframes secara presisi dengan prompt pengguna.',
    '5. WAJIB sertakan dua elemen TOP-LEVEL BERDAMPINGAN (DILARANG bersarang / nested di dalam satu sama lain!):',
    '   - `<section id="cover">` (min-height: 100vh, opacity: 1 terlihat langsung tanpa menunggu JS) berisi foto sampul/monogram, nama `{{GROOM_NAME}} & {{BRIDE_NAME}}`, tanggal, nama tamu `{{GUEST_NAME}}`, dan tombol `<button type="button" data-emoment-action="open">Buka Undangan</button>`.',
    '   - `<main id="invitation">` (saudara tepat di bawah `</section>` penutup `#cover`, BUKAN di dalam `#cover`!) memuat: Kutipan Pembuka, Profil Kedua Mempelai, Hitung Mundur (`data-countdown-target="{{WEDDING_DATE_ISO}}"` dengan span `[data-cd="days"]`, `[data-cd="hours"]`, `[data-cd="minutes"]`, `[data-cd="seconds"]`), Rangkaian Acara (Akad & Resepsi + link Maps), Kisah Cinta (`{{LOVE_STORY_HTML}}`), Galeri (`{{GALLERY_HTML}}`), Form RSVP (`<form data-emoment-form="rsvp">` dengan input name="guestName", select name="status" value attending/not_attending, input name="attendeesCount", textarea name="message", submit button), Hadiah (`{{GIFT_HTML}}`), Form Ucapan (`<form data-emoment-form="wish">` dengan input name="authorName", input name="relation", textarea name="message", submit button), Daftar Ucapan (`{{WISHES_HTML}}`), dan Penutup.',
    '6. Gunakan token placeholder persis berikut (JANGAN mengarang nama/tanggal): {{GROOM_NAME}}, {{BRIDE_NAME}}, {{GROOM_FULL_NAME}}, {{BRIDE_FULL_NAME}}, {{GROOM_PARENTS}}, {{BRIDE_PARENTS}}, {{GROOM_PHOTO}}, {{BRIDE_PHOTO}}, {{COVER_PHOTO}}, {{AI_BG_IMAGE}}, {{CEREMONY_DATE}}, {{CEREMONY_TIME}}, {{CEREMONY_VENUE}}, {{CEREMONY_ADDRESS}}, {{RECEPTION_DATE}}, {{RECEPTION_TIME}}, {{RECEPTION_VENUE}}, {{RECEPTION_ADDRESS}}, {{OPENING_QUOTE}}, {{OPENING_QUOTE_SOURCE}}, {{HEADLINE}}, {{CLOSING_MESSAGE}}, {{GUEST_NAME}}, {{MAPS_URL}}, {{WEDDING_DATE_ISO}}, {{LOVE_STORY_HTML}}, {{GALLERY_HTML}}, {{GIFT_HTML}}, {{WISHES_HTML}}.',
    '7. Gunakan `url("{{AI_BG_IMAGE}}")` sebagai latar utama `#cover` dengan gradient overlay transparan lembut dan pastikan semua teks/tombol di `#cover` berada pada `position: relative; z-index: 3;` agar TIDAK tertutup overlay!',
    '8. DILARANG memakai `opacity: 0` sebagai kondisi awal elemen penting `#cover`, DILARANG memakai `localStorage`, `sessionStorage`, `document.cookie`, `alert()`, `confirm()`.',
    '9. Semua label teks di UI harus dalam Bahasa Indonesia alami. Responsif dari lebar 340px sampai desktop (kontainer isi max-width: 520px di tengah).',
  ].join('\n');

  const userPrompt = [
    `Buatkan KODE HTML+CSS+JS lengkap dari nol untuk undangan pernikahan digital dengan konsep:`,
    `"${req.prompt}"`,
    req.conceptTitle ? `Judul konsep: ${req.conceptTitle}` : '',
    `Referensi palet: background=${bgHint}, surface=${surfaceHint}, primary=${primaryHint}, secondary=${secondaryHint}, text=${textHint}.`,
    `Referensi font Google Fonts: display="${displayFont}", body="${bodyFont}".`,
    req.hasAiArtwork
      ? 'Artwork latar baru dari AI sudah tersedia pada token {{AI_BG_IMAGE}} — tampilkan secara menonjol dan harmonis!'
      : 'Gunakan {{AI_BG_IMAGE}} (akan otomatis berisi artwork baru atau foto utama) dengan perpaduan SVG ornamen kaya buatanmu sendiri.',
    `Kode variasi kreatif: #${req.variationSeed || Date.now() % 10000}.`,
    'Mulai langsung dengan <!DOCTYPE html>.',
  ]
    .filter(Boolean)
    .join('\n');

  return { systemInstruction, userPrompt };
}

function resolveCloudflareCodeModels(): string[] {
  const envModel = getEnv('CLOUDFLARE_CODE_MODEL')?.trim();
  const candidates = [
    envModel && /^@cf\/[a-z0-9._-]+\/[a-z0-9._-]+$/i.test(envModel) ? envModel : null,
    '@cf/meta/llama-3.3-70b-instruct-fp8-fast',
    '@cf/qwen/qwen2.5-coder-32b-instruct',
    '@cf/meta/llama-3.1-8b-instruct',
  ].filter((m): m is string => Boolean(m));
  return Array.from(new Set(candidates));
}

function buildDemoThemeCode(req: AiThemeCodeRequest): AiThemeCodeResponse {
  const intent = detectPromptIntent({ prompt: req.prompt });
  const isDark = intent.wantsDark;
  const isGarden = intent.wantsGardenFloral && !isDark;

  const bg = req.palette?.background || (isDark ? '#0D0B09' : isGarden ? '#FBF7F2' : '#FAF7F2');
  const surface = req.palette?.surface || (isDark ? '#181410' : '#FFFFFF');
  const primary = req.palette?.primary || (isDark ? '#D4AF6A' : isGarden ? '#9B5B6B' : '#A67C3D');
  const secondary = req.palette?.secondary || (isDark ? '#3A2F22' : '#5F7B58');
  const text = req.palette?.text || (isDark ? '#F6F0E4' : '#2D352B');
  const muted = isDark ? 'rgba(246,240,228,0.75)' : 'rgba(45,53,43,0.72)';
  const displayFont = req.typography?.displayFont || (isGarden ? 'Cormorant Garamond' : 'Playfair Display');
  const bodyFont = req.typography?.bodyFont || 'Plus Jakarta Sans';
  const conceptTitle =
    req.conceptTitle ||
    (isGarden
      ? 'Taman Bunga Romantis Bermekaran'
      : isDark
        ? 'Malam Emas Romantis'
        : 'Harmoni Cinta Abadi');

  const gfDisplay = encodeURIComponent(displayFont).replace(/%20/g, '+');
  const gfBody = encodeURIComponent(bodyFont).replace(/%20/g, '+');

  const floralSvg = isGarden
    ? `
    <svg class="flower flower-tl" viewBox="0 0 220 220" aria-hidden="true">
      <g class="bloom-cluster" transform="translate(46,46)">
        <g class="petal-ring">
          <ellipse cx="0" cy="-26" rx="14" ry="24" fill="${primary}" fill-opacity="0.34" transform="rotate(0)"/>
          <ellipse cx="0" cy="-26" rx="14" ry="24" fill="${primary}" fill-opacity="0.32" transform="rotate(60)"/>
          <ellipse cx="0" cy="-26" rx="14" ry="24" fill="${primary}" fill-opacity="0.34" transform="rotate(120)"/>
          <ellipse cx="0" cy="-26" rx="14" ry="24" fill="${primary}" fill-opacity="0.3" transform="rotate(180)"/>
          <ellipse cx="0" cy="-26" rx="14" ry="24" fill="${primary}" fill-opacity="0.34" transform="rotate(240)"/>
          <ellipse cx="0" cy="-26" rx="14" ry="24" fill="${primary}" fill-opacity="0.3" transform="rotate(300)"/>
        </g>
        <circle cx="0" cy="0" r="9" fill="#E8C99A"/>
      </g>
      <path class="leaf-sway" d="M18,12 C62,48 112,24 150,52" stroke="${secondary}" stroke-width="2.4" fill="none" stroke-linecap="round"/>
      <ellipse class="leaf-sway" cx="98" cy="36" rx="16" ry="7" fill="${secondary}" fill-opacity="0.45" transform="rotate(24 98 36)"/>
      <ellipse class="leaf-sway" cx="128" cy="54" rx="13" ry="6" fill="${secondary}" fill-opacity="0.38" transform="rotate(-18 128 54)"/>
      <g class="bloom-cluster delay-2" transform="translate(112,18) scale(0.65)">
        <circle cx="0" cy="-16" r="11" fill="#F2CDD4" fill-opacity="0.72"/>
        <circle cx="15" cy="-5" r="11" fill="#F2CDD4" fill-opacity="0.72"/>
        <circle cx="9" cy="13" r="11" fill="#F2CDD4" fill-opacity="0.72"/>
        <circle cx="-9" cy="13" r="11" fill="#F2CDD4" fill-opacity="0.72"/>
        <circle cx="-15" cy="-5" r="11" fill="#F2CDD4" fill-opacity="0.72"/>
        <circle cx="0" cy="0" r="6" fill="#E5BA7E"/>
      </g>
      <path class="leaf-sway delay-2" d="M12,20 C36,78 24,132 54,174" stroke="${secondary}" stroke-width="2" fill="none" stroke-linecap="round"/>
      <ellipse class="leaf-sway delay-2" cx="28" cy="108" rx="14" ry="6" fill="${secondary}" fill-opacity="0.4" transform="rotate(-65 28 108)"/>
    </svg>
    <svg class="flower flower-br" viewBox="0 0 220 220" aria-hidden="true">
      <g class="bloom-cluster delay-1" transform="translate(174,174)">
        <g class="petal-ring">
          <ellipse cx="0" cy="-26" rx="14" ry="24" fill="${primary}" fill-opacity="0.32" transform="rotate(0)"/>
          <ellipse cx="0" cy="-26" rx="14" ry="24" fill="${primary}" fill-opacity="0.32" transform="rotate(60)"/>
          <ellipse cx="0" cy="-26" rx="14" ry="24" fill="${primary}" fill-opacity="0.34" transform="rotate(120)"/>
          <ellipse cx="0" cy="-26" rx="14" ry="24" fill="${primary}" fill-opacity="0.3" transform="rotate(180)"/>
          <ellipse cx="0" cy="-26" rx="14" ry="24" fill="${primary}" fill-opacity="0.32" transform="rotate(240)"/>
          <ellipse cx="0" cy="-26" rx="14" ry="24" fill="${primary}" fill-opacity="0.3" transform="rotate(300)"/>
        </g>
        <circle cx="0" cy="0" r="9" fill="#E8C99A"/>
      </g>
      <path class="leaf-sway" d="M202,206 C158,170 108,194 70,166" stroke="${secondary}" stroke-width="2.4" fill="none" stroke-linecap="round"/>
      <ellipse class="leaf-sway" cx="122" cy="182" rx="16" ry="7" fill="${secondary}" fill-opacity="0.44" transform="rotate(22 122 182)"/>
    </svg>
    <div class="petals" aria-hidden="true">
      <span></span><span></span><span></span><span></span><span></span><span></span><span></span><span></span>
    </div>`
    : `<div class="gold-frame" aria-hidden="true"></div>`;

  const html = `<!DOCTYPE html>
<html lang="id">
<head>
<meta charset="utf-8" />
<meta name="viewport" content="width=device-width, initial-scale=1.0" />
<title>{{GROOM_NAME}} &amp; {{BRIDE_NAME}}</title>
<link rel="preconnect" href="https://fonts.googleapis.com" />
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin />
<link href="https://fonts.googleapis.com/css2?family=${gfDisplay}:ital,wght@0,400;0,600;1,400&family=${gfBody}:wght@300;400;500;600&display=swap" rel="stylesheet" />
<style>
  :root {
    --bg: ${bg};
    --surface: ${surface};
    --primary: ${primary};
    --secondary: ${secondary};
    --text: ${text};
    --muted: ${muted};
    --font-display: "${displayFont}", Georgia, serif;
    --font-body: "${bodyFont}", system-ui, sans-serif;
  }
  * { box-sizing: border-box; margin: 0; padding: 0; }
  html, body {
    background: var(--bg);
    color: var(--text);
    font-family: var(--font-body);
    line-height: 1.6;
    overflow-x: hidden;
  }
  .shell {
    max-width: 520px;
    margin: 0 auto;
    min-height: 100vh;
    position: relative;
    background: var(--bg);
    box-shadow: 0 24px 60px rgba(0,0,0,0.08);
    overflow: hidden;
  }
  #cover {
    min-height: 100vh;
    position: relative;
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: center;
    text-align: center;
    padding: 48px 28px;
    background-image:
      linear-gradient(180deg, ${isDark ? 'rgba(13,11,9,0.55)' : 'rgba(251,247,242,0.52)'} 0%, ${isDark ? 'rgba(13,11,9,0.72)' : 'rgba(251,247,242,0.68)'} 55%, ${isDark ? 'rgba(13,11,9,0.92)' : 'rgba(251,247,242,0.9)'} 100%),
      url("{{AI_BG_IMAGE}}");
    background-size: cover;
    background-position: center;
    overflow: hidden;
  }
  .flower {
    position: absolute;
    width: 195px;
    height: 195px;
    pointer-events: none;
    z-index: 2;
  }
  .flower-tl { top: -8px; left: -8px; }
  .flower-br { bottom: -8px; right: -8px; }
  .bloom-cluster {
    transform-origin: center;
    animation: bloomPulse 5.2s ease-in-out infinite;
  }
  .petal-ring {
    transform-origin: center;
    animation: slowSpin 26s linear infinite;
  }
  .leaf-sway {
    transform-origin: left center;
    animation: leafSway 6s ease-in-out infinite alternate;
  }
  .delay-1 { animation-delay: 1.2s; }
  .delay-2 { animation-delay: 2.4s; }
  .gold-frame {
    position: absolute;
    inset: 18px;
    border: 1px solid ${primary}66;
    border-radius: 22px;
    pointer-events: none;
    box-shadow: inset 0 0 0 6px transparent, inset 0 0 0 7px ${primary}33;
  }
  .petals span {
    position: fixed;
    top: -20px;
    width: 12px;
    height: 16px;
    border-radius: 80% 10% 80% 10%;
    background: linear-gradient(135deg, #F6CFD6, ${primary}99);
    opacity: 0.65;
    pointer-events: none;
    z-index: 10;
    animation: petalFall linear infinite;
  }
  .petals span:nth-child(1){ left:8%; animation-duration:9s; animation-delay:0s; }
  .petals span:nth-child(2){ left:22%; animation-duration:12s; animation-delay:1.8s; width:10px; height:14px; }
  .petals span:nth-child(3){ left:38%; animation-duration:10.5s; animation-delay:3.2s; }
  .petals span:nth-child(4){ left:56%; animation-duration:13s; animation-delay:0.9s; width:14px; height:18px; }
  .petals span:nth-child(5){ left:72%; animation-duration:11s; animation-delay:2.5s; }
  .petals span:nth-child(6){ left:86%; animation-duration:9.8s; animation-delay:4s; width:9px; height:13px; }
  .petals span:nth-child(7){ left:48%; animation-duration:14s; animation-delay:5s; }
  .petals span:nth-child(8){ left:15%; animation-duration:11.6s; animation-delay:6s; }
  @keyframes bloomPulse {
    0%,100% { transform: scale(0.92); opacity: 0.88; }
    50% { transform: scale(1.08); opacity: 1; }
  }
  @keyframes slowSpin {
    from { transform: rotate(0deg); }
    to { transform: rotate(360deg); }
  }
  @keyframes leafSway {
    from { transform: rotate(-3deg); }
    to { transform: rotate(4deg); }
  }
  @keyframes petalFall {
    0% { transform: translateY(-20px) translateX(0) rotate(0deg); opacity: 0; }
    12% { opacity: 0.72; }
    88% { opacity: 0.65; }
    100% { transform: translateY(105vh) translateX(36px) rotate(320deg); opacity: 0; }
  }
  @keyframes riseIn {
    from { opacity: 0; transform: translateY(20px) scale(0.97); }
    to { opacity: 1; transform: translateY(0) scale(1); }
  }
  .arch-portrait {
    position: relative;
    z-index: 4;
    width: 196px;
    height: 248px;
    border-radius: 120px 120px 20px 20px;
    padding: 6px;
    border: 1.5px solid var(--primary);
    background: ${isDark ? 'rgba(20,16,12,0.5)' : 'rgba(255,252,248,0.8)'};
    margin-bottom: 22px;
    box-shadow: 0 20px 44px rgba(0,0,0,0.12);
    animation: riseIn 1s ease both;
  }
  .arch-portrait img {
    width: 100%;
    height: 100%;
    object-fit: cover;
    object-position: top;
    border-radius: 112px 112px 14px 14px;
    display: block;
  }
  .kicker {
    position: relative;
    z-index: 4;
    font-size: 11px;
    letter-spacing: 0.24em;
    text-transform: uppercase;
    color: var(--primary);
    font-weight: 600;
    margin-bottom: 8px;
  }
  .couple-title {
    position: relative;
    z-index: 4;
    font-family: var(--font-display);
    font-size: 46px;
    font-weight: 600;
    line-height: 1.05;
    color: var(--text);
    animation: riseIn 1.1s ease 0.15s both;
  }
  .couple-title em {
    color: var(--primary);
    font-style: italic;
    font-weight: 400;
    padding: 0 4px;
  }
  .meta-line {
    position: relative;
    z-index: 4;
    font-size: 13px;
    color: var(--muted);
    margin: 10px 0 22px;
  }
  .guest-box {
    position: relative;
    z-index: 4;
    width: 100%;
    max-width: 280px;
    padding: 12px 18px;
    border-radius: 16px;
    background: ${isDark ? 'rgba(24,20,16,0.72)' : 'rgba(255,253,249,0.86)'};
    border: 1px solid ${primary}44;
    backdrop-filter: blur(8px);
    margin-bottom: 18px;
  }
  .guest-box small { font-size: 11px; color: var(--muted); display: block; }
  .guest-box strong { font-size: 15px; color: var(--text); }
  .open-btn {
    position: relative;
    z-index: 4;
    padding: 13px 34px;
    border-radius: 999px;
    border: none;
    background: var(--primary);
    color: ${isDark ? '#14110E' : '#FFFFFF'};
    font-family: var(--font-body);
    font-size: 13px;
    font-weight: 600;
    letter-spacing: 0.06em;
    cursor: pointer;
    box-shadow: 0 12px 26px ${primary}44;
    transition: transform 0.25s ease;
  }
  .open-btn:hover { transform: translateY(-2px) scale(1.02); }
  .section {
    padding: 56px 26px;
    text-align: center;
    position: relative;
  }
  .card {
    background: var(--surface);
    border: 1px solid ${primary}33;
    border-radius: ${isGarden ? '28px 28px 18px 18px' : '18px'};
    padding: 26px 22px;
    box-shadow: 0 12px 30px rgba(0,0,0,0.04);
  }
  h2 {
    font-family: var(--font-display);
    font-size: 34px;
    font-weight: 600;
    margin-bottom: 14px;
    color: var(--text);
  }
  .quote {
    font-family: var(--font-display);
    font-style: italic;
    font-size: 18px;
    line-height: 1.65;
    color: var(--text);
  }
  .quote-src { margin-top: 12px; font-size: 12px; color: var(--primary); font-weight: 600; }
  .couple-grid { display: grid; gap: 18px; margin-top: 18px; }
  .person img {
    width: 128px;
    height: 162px;
    object-fit: cover;
    object-position: top;
    border-radius: ${isGarden ? '999px 999px 18px 18px' : '999px'};
    border: 2px solid var(--primary);
    padding: 4px;
    background: var(--bg);
    margin: 0 auto 12px;
    display: block;
  }
  .person h3 { font-family: var(--font-display); font-size: 26px; color: var(--primary); }
  .person p { font-size: 13px; color: var(--muted); margin-top: 4px; }
  .cd-grid { display: grid; grid-template-columns: repeat(4, 1fr); gap: 10px; margin-top: 18px; }
  .cd-box {
    padding: 14px 6px;
    border-radius: 16px;
    border: 1px solid ${primary}44;
    background: var(--surface);
  }
  .cd-box span {
    display: block;
    font-family: var(--font-display);
    font-size: 28px;
    font-weight: 600;
    color: var(--primary);
    font-variant-numeric: tabular-nums;
  }
  .cd-box small { font-size: 11px; color: var(--muted); }
  .event-item { margin-top: 14px; }
  .event-item h3 { font-family: var(--font-display); font-size: 25px; color: var(--primary); margin-bottom: 6px; }
  .event-item p { font-size: 13px; color: var(--muted); }
  .map-link {
    display: inline-block;
    margin-top: 16px;
    padding: 11px 24px;
    border-radius: 999px;
    background: var(--primary);
    color: ${isDark ? '#14110E' : '#FFFFFF'};
    text-decoration: none;
    font-size: 12px;
    font-weight: 600;
  }
  form.em-form { display: grid; gap: 10px; text-align: left; }
  form.em-form input, form.em-form select, form.em-form textarea {
    width: 100%;
    padding: 11px 14px;
    border-radius: 12px;
    border: 1px solid ${primary}44;
    background: var(--bg);
    color: var(--text);
    font-family: var(--font-body);
    font-size: 13px;
  }
  form.em-form button {
    padding: 12px 20px;
    border-radius: 999px;
    border: none;
    background: var(--primary);
    color: ${isDark ? '#14110E' : '#FFFFFF'};
    font-size: 13px;
    font-weight: 600;
    cursor: pointer;
  }
  .audio-fab {
    position: fixed;
    right: 16px;
    bottom: 16px;
    z-index: 40;
    width: 44px;
    height: 44px;
    border-radius: 999px;
    border: 1px solid ${primary}66;
    background: ${surface};
    color: var(--primary);
    cursor: pointer;
    box-shadow: 0 8px 24px rgba(0,0,0,0.14);
    font-size: 16px;
  }
  .story-list { text-align: left; display: grid; gap: 12px; margin-top: 14px; }
  .gallery-grid { display: grid; grid-template-columns: repeat(2, 1fr); gap: 10px; margin-top: 14px; }
  .gallery-grid img { width: 100%; aspect-ratio: 3/4; object-fit: cover; border-radius: 16px; display: block; border: 1px solid ${primary}33; }
  .gift-list { display: grid; gap: 12px; margin-top: 14px; }
  .wishes-list { display: grid; gap: 10px; margin-top: 16px; text-align: left; }
</style>
</head>
<body>
<div class="shell">
  <section id="cover">
    ${floralSvg}
    <p class="kicker">${conceptTitle}</p>
    <div class="arch-portrait">
      <img src="{{COVER_PHOTO}}" alt="{{GROOM_NAME}} &amp; {{BRIDE_NAME}}" />
    </div>
    <h1 class="couple-title">{{GROOM_NAME}} <em>&amp;</em> {{BRIDE_NAME}}</h1>
    <p class="meta-line">{{CEREMONY_DATE}} · {{CEREMONY_VENUE}}</p>
    <div class="guest-box">
      <small>Kepada Yth.</small>
      <strong>{{GUEST_NAME}}</strong>
    </div>
    <button type="button" class="open-btn" data-emoment-action="open">Buka Undangan</button>
  </section>

  <main id="invitation">
    <section class="section">
      <div class="card">
        <p class="kicker">Untaian Doa &amp; Harapan</p>
        <p class="quote">“{{OPENING_QUOTE}}”</p>
        <p class="quote-src">{{OPENING_QUOTE_SOURCE}}</p>
        <p style="font-size:13px;color:var(--muted);margin-top:14px;">{{HEADLINE}}</p>
      </div>
    </section>

    <section class="section">
      <p class="kicker">Dua Hati Bersatu</p>
      <h2>Mempelai Berbahagia</h2>
      <div class="couple-grid">
        <div class="card person">
          <img src="{{GROOM_PHOTO}}" alt="{{GROOM_FULL_NAME}}" />
          <h3>{{GROOM_FULL_NAME}}</h3>
          <p>{{GROOM_PARENTS}}</p>
        </div>
        <div class="card person">
          <img src="{{BRIDE_PHOTO}}" alt="{{BRIDE_FULL_NAME}}" />
          <h3>{{BRIDE_FULL_NAME}}</h3>
          <p>{{BRIDE_PARENTS}}</p>
        </div>
      </div>
    </section>

    <section class="section" data-countdown-target="{{WEDDING_DATE_ISO}}">
      <p class="kicker">Menuju Hari Bahagia</p>
      <h2>Hitung Mundur</h2>
      <div class="cd-grid">
        <div class="cd-box"><span data-cd="days">00</span><small>Hari</small></div>
        <div class="cd-box"><span data-cd="hours">00</span><small>Jam</small></div>
        <div class="cd-box"><span data-cd="minutes">00</span><small>Menit</small></div>
        <div class="cd-box"><span data-cd="seconds">00</span><small>Detik</small></div>
      </div>
    </section>

    <section class="section">
      <p class="kicker">Waktu &amp; Tempat</p>
      <h2>Rangkaian Acara</h2>
      <div class="card event-item">
        <h3>Akad Nikah</h3>
        <p>{{CEREMONY_DATE}} · {{CEREMONY_TIME}}</p>
        <p style="font-weight:600;color:var(--text);margin-top:8px;">{{CEREMONY_VENUE}}</p>
        <p>{{CEREMONY_ADDRESS}}</p>
      </div>
      <div class="card event-item">
        <h3>Resepsi Pernikahan</h3>
        <p>{{RECEPTION_DATE}} · {{RECEPTION_TIME}}</p>
        <p style="font-weight:600;color:var(--text);margin-top:8px;">{{RECEPTION_VENUE}}</p>
        <p>{{RECEPTION_ADDRESS}}</p>
      </div>
      <a class="map-link" href="{{MAPS_URL}}" target="_blank" rel="noopener noreferrer">Buka Google Maps</a>
    </section>

    <section class="section">
      <p class="kicker">Perjalanan Cinta</p>
      <h2>Kisah Kami</h2>
      <div class="story-list">{{LOVE_STORY_HTML}}</div>
    </section>

    <section class="section">
      <p class="kicker">Kenangan Indah</p>
      <h2>Galeri Momen</h2>
      <div class="gallery-grid">{{GALLERY_HTML}}</div>
    </section>

    <section class="section">
      <p class="kicker">Konfirmasi Kehadiran</p>
      <h2>RSVP &amp; Ucapan</h2>
      <div class="card">
        <form class="em-form" data-emoment-form="rsvp">
          <input name="guestName" type="text" placeholder="Nama lengkap" required value="{{GUEST_NAME}}" />
          <select name="status">
            <option value="attending">Hadir</option>
            <option value="not_attending">Berhalangan</option>
          </select>
          <input name="attendeesCount" type="number" min="1" max="10" value="2" />
          <textarea name="message" rows="2" placeholder="Catatan kehadiran (opsional)"></textarea>
          <button type="submit">Kirim Konfirmasi</button>
        </form>
      </div>
      <div class="card" style="margin-top:16px;">
        <form class="em-form" data-emoment-form="wish">
          <input name="authorName" type="text" placeholder="Nama Anda" required value="{{GUEST_NAME}}" />
          <input name="relation" type="text" placeholder="Hubungan / Relasi" />
          <textarea name="message" rows="2" placeholder="Tuliskan doa restu..." required></textarea>
          <button type="submit">Kirim Ucapan Doa</button>
        </form>
      </div>
      <div class="wishes-list">{{WISHES_HTML}}</div>
    </section>

    <section class="section">
      <p class="kicker">Tanda Kasih</p>
      <h2>Hadiah Pernikahan</h2>
      <div class="gift-list">{{GIFT_HTML}}</div>
    </section>

    <section class="section" style="padding-bottom:84px;">
      <p style="font-size:13px;color:var(--muted);max-width:340px;margin:0 auto;">{{CLOSING_MESSAGE}}</p>
      <h2 style="margin-top:14px;color:var(--primary);">{{GROOM_NAME}} &amp; {{BRIDE_NAME}}</h2>
    </section>
  </main>

  <button type="button" class="audio-fab" data-emoment-action="toggle-audio" aria-label="Putar atau jeda musik">♪</button>
</div>
</body>
</html>`;

  return {
    mode: 'demo_mode',
    provider: 'Pratinjau Kode Demo Lokal',
    model: 'local-bespoke-html-v1',
    html: sanitizeGeneratedThemeHtml(html),
    conceptTitle,
    estimatedCostUsd: 0,
  };
}

export async function handleGenerateThemeCode(body: AiThemeCodeRequest | null | undefined): Promise<ApiResult> {
  if (!body || typeof body.prompt !== 'string' || body.prompt.trim().length < 4 || body.prompt.length > 1000) {
    return {
      status: 400,
      body: { error: 'Masukkan deskripsi tema antara 4 hingga 1000 karakter.' },
    };
  }

  if (body.demoMode === true) {
    return {
      status: 200,
      body: buildDemoThemeCode(body) as unknown as Record<string, unknown>,
    };
  }

  const { systemInstruction, userPrompt } = buildCodeGenerationPrompts(body);
  const cfPool = getOrderedCloudflarePool();

  if (cfPool.length > 0) {
    const models = resolveCloudflareCodeModels();
    let lastError = 'Cloudflare Workers AI gagal menghasilkan kode tema.';

    for (const account of cfPool) {
      for (const model of models) {
        const endpoint = `https://api.cloudflare.com/client/v4/accounts/${account.accountId}/ai/run/${model}`;
        try {
          const response = await fetch(endpoint, {
            method: 'POST',
            headers: {
              Authorization: `Bearer ${account.apiToken}`,
              'Content-Type': 'application/json',
            },
            body: JSON.stringify({
              messages: [
                { role: 'system', content: systemInstruction },
                { role: 'user', content: userPrompt },
              ],
              max_tokens: 4096,
              temperature: 0.78,
            }),
          });

          const data = (await response.json().catch(() => null)) as {
            success?: boolean;
            errors?: Array<{ message?: string }>;
            result?: { response?: unknown };
          } | null;

          if (!response.ok || !data?.success || typeof data.result?.response !== 'string') {
            const cfErr = data?.errors?.[0]?.message || `HTTP ${response.status}`;
            lastError = `Model ${model}: ${cfErr}`;
            continue;
          }

          const sanitized = sanitizeGeneratedThemeHtml(data.result.response);
          const check = isValidGeneratedThemeHtml(sanitized);
          if (!check.valid) {
            lastError = `Model ${model}: ${check.reason || 'kode HTML tidak lengkap.'}`;
            continue;
          }

          return {
            status: 200,
            body: {
              mode: 'live_api',
              provider: cfPool.length > 1 ? `Cloudflare Workers AI (Akun #${account.index})` : 'Cloudflare Workers AI',
              model,
              html: sanitized,
              conceptTitle: body.conceptTitle || 'Tema Kustom AI',
              estimatedCostUsd: 0,
            } satisfies AiThemeCodeResponse as unknown as Record<string, unknown>,
          };
        } catch (err) {
          lastError = `Model ${model}: ${err instanceof Error ? err.message : 'kesalahan jaringan'}`;
        }
      }
    }

    return {
      status: 502,
      body: {
        error: `Gagal menghasilkan kode tema AI: ${lastError}`,
        code: 'AI_CODE_UPSTREAM_ERROR',
      },
    };
  }

  // Gemini fallback when Cloudflare keys are absent and GEMINI_API_KEY is configured
  const geminiKey = getEnv('GEMINI_API_KEY');
  if (geminiKey && geminiKey !== 'MY_GEMINI_API_KEY') {
    try {
      const ai = new GoogleGenAI({
        apiKey: geminiKey,
        httpOptions: { headers: { 'User-Agent': 'aistudio-build' } },
      });
      const interaction = await ai.interactions.create({
        model: 'gemini-helium',
        input: userPrompt,
        system_instruction: systemInstruction,
        generation_config: { thinking_level: 'low' },
        store: false,
      });
      const raw = interaction.output_text?.trim() || '';
      const sanitized = sanitizeGeneratedThemeHtml(raw);
      const check = isValidGeneratedThemeHtml(sanitized);
      if (!check.valid) {
        return {
          status: 502,
          body: { error: `Kode HTML dari Gemini tidak valid: ${check.reason}`, code: 'AI_CODE_INCOMPLETE' },
        };
      }
      return {
        status: 200,
        body: {
          mode: 'live_api',
          provider: 'Google Gemini',
          model: 'gemini-helium',
          html: sanitized,
          conceptTitle: body.conceptTitle || 'Tema Kustom AI',
          estimatedCostUsd: 0.002,
        } satisfies AiThemeCodeResponse as unknown as Record<string, unknown>,
      };
    } catch (err) {
      return {
        status: 502,
        body: {
          error: `Gagal menghasilkan kode tema via Gemini: ${err instanceof Error ? err.message : 'error'}`,
          code: 'AI_CODE_UPSTREAM_ERROR',
        },
      };
    }
  }

  return {
    status: 503,
    body: {
      error: 'API AI belum dikonfigurasi di server. Atur CLOUDFLARE_ACCOUNT_ID dan CLOUDFLARE_API_TOKEN atau aktifkan Mode Pratinjau Demo.',
      code: 'AI_PROVIDER_NOT_CONFIGURED',
    },
  };
}

