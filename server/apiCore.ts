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
    ornament: 'white-roses' | 'gold-filigree' | 'olive-botanical' | 'islamic-arch' | 'rustic-wreath' | 'minimal-line';
    description: string;
  };
  layout: {
    heroStyle: 'framed-arch' | 'editorial-split' | 'minimal-monogram' | 'royal-crest';
    spacing: 'airy' | 'balanced' | 'compact';
    suggestedOrder: string[];
  };
  animation: 'fade-up' | 'floral-drift' | 'royal-reveal' | 'minimal-clean';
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
}

export interface AiProviderAdapter {
  id: string;
  name: string;
  model: string;
  isConfigured: () => boolean;
  generateDesign: (req: AiDesignRequest) => Promise<AiDesignResponse>;
}

const VALID_TEMPLATE_IDS = [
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
];

const VALID_DISPLAY_FONTS = ['Playfair Display', 'Cormorant Garamond', 'Plus Jakarta Sans'] as const;
const VALID_BG_TYPES = ['ivory-linen', 'floral-wash', 'dark-velvet', 'botanical-mist', 'minimal-paper'] as const;
const VALID_ORNAMENTS = ['white-roses', 'gold-filigree', 'olive-botanical', 'islamic-arch', 'rustic-wreath', 'minimal-line'] as const;
const VALID_HERO_STYLES = ['framed-arch', 'editorial-split', 'minimal-monogram', 'royal-crest'] as const;
const VALID_SPACINGS = ['airy', 'balanced', 'compact'] as const;
const VALID_ANIMATIONS = ['fade-up', 'floral-drift', 'royal-reveal', 'minimal-clean'] as const;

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
        bodyFont: { type: 'string', enum: ['Plus Jakarta Sans', 'Cormorant Garamond', 'Playfair Display'] },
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
  ],
};

function buildPromptInstructions(req: AiDesignRequest) {
  const systemInstruction = [
    'Anda adalah Senior Art Director Undangan Pernikahan Digital untuk e-Moment.',
    'Hasilkan spesifikasi desain undangan pernikahan yang elegan dan autentik dalam format JSON ketat TANPA teks tambahan di luar JSON.',
    'Semua teks conceptTitle, conceptSummary, styleNote, description, wording, dan coverDesign WAJIB ditulis dalam Bahasa Indonesia yang puitis dan anggun.',
    'Jangan pernah mengubah atau mengarang nama mempelai, tanggal, atau lokasi—gunakan kata-kata universal yang hangat.',
    'Gunakan kode warna hex 6 digit yang valid dengan kontras yang mudah dibaca (mis. #FAF7F2, #C69C5D, #24201C).',
    `Pilih recommendedTemplateId persis dari daftar berikut: ${VALID_TEMPLATE_IDS.join(', ')}.`,
  ].join(' ');

  const userPrompt = [
    `Design brief: ${req.prompt}`,
    req.stylePreference ? `Style preference: ${req.stylePreference}` : '',
    req.mainColor ? `Preferred main color: ${req.mainColor}` : '',
    req.secondaryColor ? `Preferred secondary color: ${req.secondaryColor}` : '',
    req.typographyPreference ? `Typography direction: ${req.typographyPreference}` : '',
    req.backgroundPreference ? `Background direction: ${req.backgroundPreference}` : '',
    req.decorativePreference ? `Decorative elements: ${req.decorativePreference}` : '',
    req.layoutPreference ? `Layout preference: ${req.layoutPreference}` : '',
    req.animationPreference ? `Animation style: ${req.animationPreference}` : '',
    req.elementToRegenerate && req.elementToRegenerate !== 'all'
      ? `Focus especially on refreshing the ${req.elementToRegenerate} section with a fresh creative variation.`
      : '',
  ]
    .filter(Boolean)
    .join('\n');

  return { systemInstruction, userPrompt };
}

function isValidHexColor(val: unknown): val is string {
  return typeof val === 'string' && /^#[0-9a-fA-F]{6}$/.test(val.trim());
}

function extractJsonObject(raw: unknown): Record<string, unknown> {
  if (raw && typeof raw === 'object' && !Array.isArray(raw)) {
    return raw as Record<string, unknown>;
  }
  if (typeof raw !== 'string') {
    throw new Error('Respons AI tidak mengandung data JSON.');
  }
  const cleaned = raw.trim().replace(/^```(?:json)?\s*/i, '').replace(/\s*```$/i, '').trim();
  try {
    const parsed = JSON.parse(cleaned);
    if (parsed && typeof parsed === 'object' && !Array.isArray(parsed)) {
      return parsed as Record<string, unknown>;
    }
  } catch {
    const start = cleaned.indexOf('{');
    const end = cleaned.lastIndexOf('}');
    if (start !== -1 && end > start) {
      const parsed = JSON.parse(cleaned.slice(start, end + 1));
      if (parsed && typeof parsed === 'object' && !Array.isArray(parsed)) {
        return parsed as Record<string, unknown>;
      }
    }
  }
  throw new Error('Format JSON dari penyedia AI tidak valid.');
}

function normalizeAiDesignPayload(
  raw: Record<string, unknown>,
  req: AiDesignRequest,
  meta: { provider: string; model: string; estimatedCostUsd: number }
): AiDesignResponse {
  const fallback = buildDemoDesign(req);
  const pal = (raw.palette && typeof raw.palette === 'object' ? raw.palette : {}) as Record<string, unknown>;
  const typo = (raw.typography && typeof raw.typography === 'object' ? raw.typography : {}) as Record<string, unknown>;
  const bg = (raw.background && typeof raw.background === 'object' ? raw.background : {}) as Record<string, unknown>;
  const deco = (raw.decorative && typeof raw.decorative === 'object' ? raw.decorative : {}) as Record<string, unknown>;
  const lay = (raw.layout && typeof raw.layout === 'object' ? raw.layout : {}) as Record<string, unknown>;
  const word = (raw.wording && typeof raw.wording === 'object' ? raw.wording : {}) as Record<string, unknown>;
  const cover = (raw.coverDesign && typeof raw.coverDesign === 'object' ? raw.coverDesign : {}) as Record<string, unknown>;

  const str = (v: unknown, fb: string) => (typeof v === 'string' && v.trim() ? v.trim() : fb);

  return {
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
          : fallback.typography.displayFont,
      bodyFont:
        typeof typo.bodyFont === 'string' && (VALID_DISPLAY_FONTS as readonly string[]).includes(typo.bodyFont)
          ? typo.bodyFont
          : fallback.typography.bodyFont,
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
        : fallback.animation,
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
  };
}

const DEFAULT_CLOUDFLARE_MODEL = '@cf/meta/llama-3.1-8b-instruct';

function resolveCloudflareModel(): string {
  const configured = process.env.CLOUDFLARE_AI_MODEL?.trim();
  if (configured && /^@cf\/[a-z0-9._-]+\/[a-z0-9._-]+$/i.test(configured)) {
    return configured;
  }
  return DEFAULT_CLOUDFLARE_MODEL;
}

function isValidCloudflareAccountId(accountId: string | undefined): accountId is string {
  return Boolean(accountId && /^[a-f0-9]{16,64}$/i.test(accountId.trim()));
}

export function createCloudflareProvider(): AiProviderAdapter {
  const model = resolveCloudflareModel();
  return {
    id: 'cloudflare-workers-ai',
    name: 'Cloudflare Workers AI',
    model,
    isConfigured: () =>
      isValidCloudflareAccountId(process.env.CLOUDFLARE_ACCOUNT_ID) &&
      Boolean(
        process.env.CLOUDFLARE_API_TOKEN &&
          process.env.CLOUDFLARE_API_TOKEN.trim().length > 10 &&
          process.env.CLOUDFLARE_API_TOKEN !== 'MY_CLOUDFLARE_API_TOKEN'
      ),
    async generateDesign(req: AiDesignRequest): Promise<AiDesignResponse> {
      const accountId = process.env.CLOUDFLARE_ACCOUNT_ID?.trim();
      const apiToken = process.env.CLOUDFLARE_API_TOKEN?.trim();
      if (!isValidCloudflareAccountId(accountId) || !apiToken) {
        throw new Error('CLOUDFLARE_ACCOUNT_ID atau CLOUDFLARE_API_TOKEN belum dikonfigurasi dengan benar di server.');
      }

      const { systemInstruction, userPrompt } = buildPromptInstructions(req);
      const endpoint = `https://api.cloudflare.com/client/v4/accounts/${accountId}/ai/run/${model}`;

      const response = await fetch(endpoint, {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${apiToken}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          messages: [
            { role: 'system', content: systemInstruction },
            { role: 'user', content: userPrompt },
          ],
          response_format: {
            type: 'json_schema',
            json_schema: DESIGN_RESPONSE_SCHEMA,
          },
          max_tokens: 1200,
          temperature: 0.6,
        }),
      });

      const payload = (await response.json().catch(() => null)) as {
        success?: boolean;
        errors?: Array<{ message?: string }>;
        result?: { response?: unknown };
      } | null;

      if (!response.ok || !payload?.success) {
        const cfError = payload?.errors?.[0]?.message || `HTTP ${response.status}`;
        throw new Error(`Cloudflare Workers AI error: ${cfError}`);
      }

      const parsed = extractJsonObject(payload.result?.response);
      return normalizeAiDesignPayload(parsed, req, {
        provider: 'Cloudflare Workers AI',
        model,
        estimatedCostUsd: 0,
      });
    },
  };
}

export function createGeminiProvider(): AiProviderAdapter {
  const model = 'gemini-helium';
  return {
    id: 'gemini-primary',
    name: 'Google Gemini (Interactions API)',
    model,
    isConfigured: () => Boolean(process.env.GEMINI_API_KEY && process.env.GEMINI_API_KEY !== 'MY_GEMINI_API_KEY'),
    async generateDesign(req: AiDesignRequest): Promise<AiDesignResponse> {
      const apiKey = process.env.GEMINI_API_KEY;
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

export function buildDemoDesign(req: AiDesignRequest): AiDesignResponse {
  const lower = (req.prompt || '').toLowerCase();
  const isDark = lower.includes('luxury') || lower.includes('black') || lower.includes('emerald') || lower.includes('royal') || lower.includes('islamic');
  const isRustic = lower.includes('rustic') || lower.includes('terracotta') || lower.includes('wood') || lower.includes('autumn');
  const isMinimal = lower.includes('minimal') || lower.includes('clean') || lower.includes('modern');

  const recommendedTemplateId = isDark
    ? lower.includes('islamic')
      ? 'tpl-islamic-emerald'
      : 'tpl-luxury-obsidian'
    : isRustic
      ? 'tpl-rustic-terracotta'
      : isMinimal
        ? 'tpl-minimalist-linen'
        : 'tpl-classic-ivory';

  const primary = req.mainColor || (isDark ? '#D4AF6A' : isRustic ? '#A46444' : '#B8894A');
  const secondary = req.secondaryColor || (isDark ? '#142921' : isRustic ? '#6D7B61' : '#8C9B84');
  const background = isDark ? '#141A18' : isRustic ? '#F7F1E8' : '#FAF7F2';
  const surface = isDark ? '#1E2723' : '#FFFDF9';
  const text = isDark ? '#F5EFE6' : '#24201C';

  return {
    mode: 'demo_mode',
    provider: 'Pratinjau Demo Lokal e-Moment',
    model: 'demo-design-heuristics',
    estimatedCostUsd: 0,
    conceptTitle: isDark
      ? 'Zamrud Malam & Emas Sampanye'
      : isRustic
        ? 'Terakota Hangat & Linen Botani'
        : 'Mawar Putih Gading & Emas Klasik',
    conceptSummary:
      'Pratinjau demo dibuat secara lokal tanpa memanggil API AI eksternal. Anda dapat meninjau dan mengedit seluruh warna, font, serta teks secara manual sebelum menerapkannya.',
    recommendedTemplateId,
    palette: {
      primary,
      secondary,
      background,
      surface,
      text,
      accent: primary,
    },
    typography: {
      displayFont: req.typographyPreference === 'Modern Sans' ? 'Plus Jakarta Sans' : 'Playfair Display',
      bodyFont: 'Plus Jakarta Sans',
      styleNote: 'Perpaduan serif elegan untuk nama mempelai dengan sans-serif modern yang bersih untuk jadwal acara di layar ponsel.',
    },
    background: {
      type: isDark ? 'dark-velvet' : isMinimal ? 'minimal-paper' : 'ivory-linen',
      description: isDark
        ? 'Permukaan beludru zamrud gelap dengan bingkai garis tipis emas hangat.'
        : 'Tekstur kertas katun gading dengan sentuhan botani lembut bernuansa hangat.',
    },
    decorative: {
      ornament: isDark ? 'gold-filigree' : isRustic ? 'rustic-wreath' : 'white-roses',
      description: 'Ornamen sudut botani dipadukan dengan garis pembatas berwarna emas sampanye.',
    },
    layout: {
      heroStyle: isDark ? 'royal-crest' : isMinimal ? 'minimal-monogram' : 'framed-arch',
      spacing: 'airy',
      suggestedOrder: ['splash', 'couple', 'profiles', 'countdown', 'events', 'story', 'gallery', 'location', 'rsvp', 'wishes', 'gift', 'closing'],
    },
    animation: (req.animationPreference as AiDesignResponse['animation']) || 'fade-up',
    wording: {
      openingQuote:
        '“Dan di antara tanda-tanda kebesaran-Nya ialah Dia menciptakan pasangan-pasangan untukmu dari jenismu sendiri, agar kamu cenderung dan merasa tenteram kepadanya, dan Dia menjadikan di antaramu rasa kasih dan sayang.”',
      invitationHeadline: 'Dengan memohon rahmat dan ridho Tuhan Yang Maha Esa, kami mengundang Anda untuk menghadiri hari bahagia pernikahan kami',
      ceremonyLead: 'Kehadiran serta doa restu Bapak/Ibu/Saudara/i merupakan kehormatan dan kebahagiaan terdalam bagi kami dalam mengawali babak baru kehidupan.',
      closingNote: 'Atas kehadiran dan doa restu yang diberikan, kami mengucapkan terima kasih yang sebesar-besarnya.',
    },
    coverDesign: {
      monogramStyle: 'Monogram serif terangkai di dalam bingkai lengkung emas sampanye',
      tagline: 'Undangan Pernikahan',
      ctaLabel: 'Buka Undangan',
    },
  };
}

// ==================== BACKEND SUBSCRIPTION ENFORCEMENT ====================

export const SUBSCRIPTION_LIMITS: Record<
  'free' | 'premium' | 'enterprise',
  {
    maxInvitations: number;
    maxGuestsPerInvitation: number;
    allowPremiumTemplates: boolean;
    allowAiStudio: boolean;
    allowResellerMode: boolean;
  }
> = {
  free: {
    maxInvitations: 1,
    maxGuestsPerInvitation: 50,
    allowPremiumTemplates: false,
    allowAiStudio: true,
    allowResellerMode: false,
  },
  premium: {
    maxInvitations: 5,
    maxGuestsPerInvitation: 500,
    allowPremiumTemplates: true,
    allowAiStudio: true,
    allowResellerMode: false,
  },
  enterprise: {
    maxInvitations: 50,
    maxGuestsPerInvitation: 5000,
    allowPremiumTemplates: true,
    allowAiStudio: true,
    allowResellerMode: true,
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
  const cloudflare = createCloudflareProvider();
  const gemini = createGeminiProvider();
  return {
    status: 200,
    body: {
      ok: true,
      timestamp: new Date().toISOString(),
      cloudflareConfigured: cloudflare.isConfigured(),
      geminiConfigured: gemini.isConfigured(),
    },
  };
}

export function handleAiStatus(): ApiResult {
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
        error: 'API Cloudflare Workers AI belum dikonfigurasi di server. Atur CLOUDFLARE_ACCOUNT_ID dan CLOUDFLARE_API_TOKEN di Environment Variables Netlify (atau .env lokal), atau aktifkan Mode Pratinjau Demo.',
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
  const val = process.env[requested];
  let isPresent = Boolean(
    val &&
      val !== 'MY_GEMINI_API_KEY' &&
      val !== 'MY_CLOUDFLARE_API_TOKEN' &&
      val.length > 8
  );
  if (requested === 'CLOUDFLARE_API_TOKEN') {
    isPresent = isPresent && isValidCloudflareAccountId(process.env.CLOUDFLARE_ACCOUNT_ID);
  }
  return {
    status: 200,
    body: {
      envRef: requested,
      providerType: typeof providerType === 'string' && providerType.trim() ? providerType.trim() : 'cloudflare',
      configured: isPresent,
      status: isPresent ? 'healthy' : 'missing_secret',
      checkedAt: new Date().toISOString(),
    },
  };
}
