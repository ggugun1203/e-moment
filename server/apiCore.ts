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
    'Patuhi preferensi utama di dalam deskripsi pengguna secara ketat — JANGAN kembali ke tema emas-gading terang bila pengguna meminta latar gelap/hitam/noir, layar foto carousel, sakura, biru, ungu lavender, sage, islami, jawa, adat, rustic, atau modern.',
    'Jika pengguna menyebut layar foto carousel / slide foto / crousel / karosel, pilih template carousel: tpl-carousel-cinema-noir (untuk latar gelap, emas sampanye, sinematik romantis), tpl-carousel-3d-coverflow (untuk 3D modern gelap), tpl-carousel-editorial-vogue (untuk majalah Vogue), tpl-carousel-polaroid-story (untuk polaroid rustic), atau tpl-carousel-atelier-arch (untuk kubah terang botani).',
    'Anda juga WAJIB merancang objek customTheme secara kreatif dan unik dari nol (bukan menyalin tata letak template lama): tentukan heroComposition, usesPhotoCarousel (true bila diminta layar foto carousel/slideshow), carouselStyle, heroFrameShape, cardSurfaceStyle, profileStyle, countdownStyle, eventStyle, storyStyle, galleryStyle, ambientEffect, navStyle, serta sectionKickers dalam Bahasa Indonesia yang puitis sesuai konsep prompt.',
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
  const wantsChampagneGold = /emas\s*sampanye|sampanye|champagne|filigri|\bemas\b|\bgold\b/i.test(
    combined
  );
  const wantsLuxuryTypo = /tipografi\s*mewah|font\s*mewah|kaligrafi|romantis|mewah|elegan/i.test(
    combined
  );

  return {
    wantsCarousel,
    wantsDark,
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

  // 1. Honor explicit carousel / layar foto request
  if (intent.wantsCarousel) {
    next.customTheme.usesPhotoCarousel = true;
    if (!next.customTheme.heroComposition.startsWith('carousel-')) {
      next.customTheme.heroComposition = 'carousel-spotlight';
    }
    if (!next.recommendedTemplateId.startsWith('tpl-carousel-')) {
      next.recommendedTemplateId = resolveCarouselTemplateForIntent(intent);
    }
  }

  // 2. Honor explicit dark background request (latar gelap / hitam / noir / obsidian)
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

  // 3. Honor champagne gold ornament & palette request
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

  // 4. Honor luxury serif typography when prompt requests tipografi mewah & user didn't pick Modern Sans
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
  const lighting =
    tone === 'dark'
      ? 'rich dark moody velvet atmosphere, deep elegant shadows, subtle soft golden light rays, high-end luxury evening wedding backdrop'
      : 'soft airy luminous morning light, delicate pastel watercolor wash, gentle misty atmosphere, clean open negative space in center for readable dark typography';
  const cleanPrompt = req.prompt.replace(/[\r\n\t]+/g, ' ').trim().slice(0, 420);
  const colors = [
    isValidHexColor(req.mainColor) ? `primary accent color ${req.mainColor}` : '',
    isValidHexColor(req.secondaryColor) ? `secondary color ${req.secondaryColor}` : '',
  ]
    .filter(Boolean)
    .join(' and ');

  return [
    'Ultra refined vertical luxury digital wedding invitation background artwork, full-bleed seamless texture,',
    cleanPrompt,
    req.stylePreference ? `aesthetic style: ${req.stylePreference.slice(0, 80)},` : '',
    req.backgroundPreference ? `background mood: ${req.backgroundPreference.slice(0, 80)},` : '',
    req.decorativePreference ? `subtle delicate edge botanical or ornamental details inspired by ${req.decorativePreference.slice(0, 80)},` : '',
    colors ? `harmonious color palette featuring ${colors},` : '',
    lighting + ',',
    'painterly editorial fine art illustration, soft depth of field, centered breathing room, symmetrical graceful composition,',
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

      if (base64.length > 750_000) {
        throw new Error('Ukuran gambar hasil AI terlalu besar untuk disimpan langsung ke database. Coba buat ulang dengan prompt lebih sederhana.');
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
