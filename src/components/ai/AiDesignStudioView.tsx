import React, { useEffect, useState } from 'react';
import {
  AlertCircle,
  Check,
  ChevronDown,
  ChevronUp,
  ImagePlus,
  Layout,
  Loader2,
  Palette,
  Pencil,
  RefreshCw,
  Sliders,
  Sparkles,
  Trash2,
  Type,
  Wand2,
} from 'lucide-react';
import {
  AiCardSurfaceStyle,
  AiCarouselStyle,
  AiCustomThemeSpec,
  AiDesignResult,
  AiHeroComposition,
  AiHeroFrameShape,
  AnimationPreset,
  CountdownBlockStyle,
  EventBlockStyle,
  GalleryBlockStyle,
  InvitationDoc,
  OrnamentMotif,
  ProfileBlockStyle,
  SectionBackgroundConfig,
  StoryBlockStyle,
  SubscriptionPlanDoc,
  TemplateConfig,
  UserProfile,
} from '../../types';
import {
  AiFreshImageResult,
  AiStatusResponse,
  fetchAiProviderStatus,
  requestAiDesign,
  requestAiFreshImage,
} from '../../services/apiClient';
import { logAiUsage } from '../../services/firestoreService';
import { resolveTemplateById } from '../../data/templateRegistry';
import { resolveEffectiveSubscription } from '../../lib/subscription';
import { InvitationRenderer } from '../invitation/InvitationRenderer';
import { ConfirmDialog } from '../ui/ConfirmDialog';

interface AiDesignStudioViewProps {
  user: UserProfile;
  plans?: SubscriptionPlanDoc[];
  initialPrompt?: string;
  activeInvitation: InvitationDoc | null;
  templates: TemplateConfig[];
  onApplyAiStyle: (params: {
    templateId: string;
    styleOverrides: InvitationDoc['styleOverrides'];
    applyWording: boolean;
    wording?: AiDesignResult['wording'];
    coverTagline?: string;
  }) => Promise<void>;
  onUpgradeClick?: () => void;
}

const DISPLAY_FONT_MAP: Record<string, string> = {
  'Playfair Display': '"Playfair Display", Georgia, serif',
  'Cormorant Garamond': '"Cormorant Garamond", Georgia, serif',
  'Great Vibes': '"Great Vibes", cursive',
  'Alex Brush': '"Alex Brush", cursive',
  Cinzel: '"Cinzel", Georgia, serif',
  'Bodoni Moda': '"Bodoni Moda", Georgia, serif',
  'Plus Jakarta Sans': '"Plus Jakarta Sans", sans-serif',
};

const BODY_FONT_MAP: Record<string, string> = {
  'Plus Jakarta Sans': '"Plus Jakarta Sans", sans-serif',
  'Cormorant Garamond': '"Cormorant Garamond", Georgia, serif',
  Lora: '"Lora", Georgia, serif',
  'DM Sans': '"DM Sans", sans-serif',
  Poppins: '"Poppins", sans-serif',
  'Playfair Display': '"Playfair Display", Georgia, serif',
};

const PROMPT_PRESETS = [
  'Buat undangan pernikahan elegan dengan layar foto carousel, ornamen emas sampanye, latar gelap, tipografi mewah dan suasana romantis.',
  'Undangan taman bunga sakura fajar bernuansa pink blush lembut, kaligrafi romantis, kelopak bergoyang halus dan suasana Jepang.',
  'Undangan pegunungan berkabut biru hidrangea yang sejuk dan elegan dengan bingkai oktagon ganda, font Cinzel klasik.',
  'Rancang undangan pernikahan Islami mewah bernuansa hijau zamrud beludru dengan bingkai lengkung mihrab emas dan atmosfer sakral.',
  'Undangan pernikahan adat Jawa keraton warna cokelat sogan hangat dengan ornamen batik sudut dan nuansa anggun berwibawa.',
  'Undangan pernikahan editorial monokrom bergaya majalah Vogue modern dengan font Bodoni Moda tajam dan ruang putih lega.',
];

const HERO_COMPOSITION_LABELS: Record<AiHeroComposition, string> = {
  'carousel-spotlight': 'Spotlight Carousel Layar Penuh',
  'carousel-arch-frame': 'Carousel Bingkai Lengkung Arch',
  'carousel-polaroid-stack': 'Carousel Polaroid Tumpuk',
  'carousel-editorial-cover': 'Carousel Majalah Editorial',
  'royal-crested-stage': 'Panggung Monogram Royal Crest',
  'split-editorial-cover': 'Sampul Editorial Minimalis',
  'floating-glass-portrait': 'Potret Kaca Mengambang',
  'arch-sanctuary': 'Bingkai Lengkung Sakral',
};

export const AiDesignStudioView: React.FC<AiDesignStudioViewProps> = ({
  user,
  plans,
  initialPrompt,
  activeInvitation,
  templates,
  onApplyAiStyle,
  onUpgradeClick,
}) => {
  const entitlement = resolveEffectiveSubscription(user, plans);
  const [prompt, setPrompt] = useState(
    initialPrompt ||
      'Buat undangan pernikahan elegan dengan layar foto carousel, ornamen emas sampanye, latar gelap, tipografi mewah dan suasana romantis.'
  );

  // Optional pre-generation hints (collapsed by default so AI builds everything from prompt)
  const [showPromptHints, setShowPromptHints] = useState(false);
  const [stylePreference, setStylePreference] = useState('');
  const [mainColor, setMainColor] = useState('#D4AF6A');
  const [secondaryColor, setSecondaryColor] = useState('#2B241C');
  const [useCustomColors, setUseCustomColors] = useState(false);
  const [typographyPreference, setTypographyPreference] = useState('');
  const [backgroundPreference, setBackgroundPreference] = useState('');
  const [decorativePreference, setDecorativePreference] = useState('');
  const [layoutPreference, setLayoutPreference] = useState('');
  const [animationPreference, setAnimationPreference] = useState('');

  const [providerStatus, setProviderStatus] = useState<AiStatusResponse | null>(null);
  const [useDemoMode, setUseDemoMode] = useState(false);
  const [freshMode, setFreshMode] = useState(true);
  const [imageOverlayTone, setImageOverlayTone] = useState<'light' | 'dark'>('dark');
  const [freshImage, setFreshImage] = useState<AiFreshImageResult | null>(null);
  const [imageLoading, setImageLoading] = useState(false);
  const [imageError, setImageError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [regenTarget, setRegenTarget] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [result, setResult] = useState<AiDesignResult | null>(null);

  // Post-generation state: preview first, edit button opens editor after theme is generated
  const [previewStage, setPreviewStage] = useState<'cover' | 'full'>('cover');
  const [isEditingResult, setIsEditingResult] = useState(false);
  const [includeWordingOnApply, setIncludeWordingOnApply] = useState(false);
  const [applying, setApplying] = useState(false);
  const [appliedSuccess, setAppliedSuccess] = useState(false);
  const [confirmApplyOpen, setConfirmApplyOpen] = useState(false);

  useEffect(() => {
    if (initialPrompt) setPrompt(initialPrompt);
  }, [initialPrompt]);

  useEffect(() => {
    fetchAiProviderStatus()
      .then((status) => {
        setProviderStatus(status);
        if (!status.primaryProvider.configured) {
          setUseDemoMode(false);
        }
      })
      .catch(() => setProviderStatus(null));
  }, []);

  const inferOverlayTone = (bgHex: string, bgType?: string): 'light' | 'dark' => {
    if (bgType === 'dark-velvet') return 'dark';
    const m = bgHex.match(/^#([0-9a-f]{2})([0-9a-f]{2})([0-9a-f]{2})$/i);
    if (!m) return 'light';
    const r = parseInt(m[1], 16);
    const g = parseInt(m[2], 16);
    const b = parseInt(m[3], 16);
    const luminance = (0.299 * r + 0.587 * g + 0.114 * b) / 255;
    return luminance < 0.48 ? 'dark' : 'light';
  };

  const generateFreshBackdrop = async (opts?: {
    overrideMainColor?: string;
    overrideSecondaryColor?: string;
    overrideTone?: 'light' | 'dark';
  }) => {
    setImageLoading(true);
    setImageError(null);
    setAppliedSuccess(false);
    const tone = opts?.overrideTone || imageOverlayTone;
    try {
      const seed = Math.floor(Math.random() * 1000000) + (Date.now() % 1000);
      const imgRes = await requestAiFreshImage({
        prompt,
        stylePreference: stylePreference || undefined,
        mainColor: opts?.overrideMainColor || result?.palette.primary || (useCustomColors ? mainColor : undefined),
        secondaryColor: opts?.overrideSecondaryColor || result?.palette.secondary || (useCustomColors ? secondaryColor : undefined),
        backgroundPreference: backgroundPreference || undefined,
        decorativePreference: decorativePreference || undefined,
        overlayTone: tone,
        variationSeed: seed,
      });
      setFreshImage(imgRes);
      logAiUsage({
        userId: user.uid,
        providerId: `cloudflare-slot-${imgRes.slotIndex}`,
        model: imgRes.model,
        promptSummary: `[Latar Fresh AI] ${prompt.slice(0, 180)}`,
        mode: 'live_api',
        status: 'success',
        estimatedCostUsd: 0,
      });
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Gagal membuat gambar latar AI.';
      setImageError(msg);
      logAiUsage({
        userId: user.uid,
        providerId: providerStatus?.primaryProvider.id || 'cloudflare-workers-ai',
        model: providerStatus?.imageModel || '@cf/black-forest-labs/flux-1-schnell',
        promptSummary: `[Latar Fresh AI] ${prompt.slice(0, 180)}`,
        mode: 'live_api',
        status: 'error',
        estimatedCostUsd: 0,
      });
    } finally {
      setImageLoading(false);
    }
  };

  const runGeneration = async (
    elementToRegenerate: 'all' | 'palette' | 'typography' | 'wording' | 'layout' | 'cover' = 'all',
    forceDemo = useDemoMode
  ) => {
    setLoading(true);
    setRegenTarget(elementToRegenerate);
    setErrorMsg(null);
    setAppliedSuccess(false);

    try {
      const variationSeed = Math.floor(Math.random() * 100000) + (Date.now() % 1000);
      const data = await requestAiDesign({
        prompt,
        stylePreference: stylePreference || undefined,
        mainColor: useCustomColors ? mainColor : undefined,
        secondaryColor: useCustomColors ? secondaryColor : undefined,
        typographyPreference: typographyPreference || undefined,
        backgroundPreference: backgroundPreference || undefined,
        decorativePreference: decorativePreference || undefined,
        layoutPreference: layoutPreference || undefined,
        animationPreference: animationPreference || undefined,
        elementToRegenerate,
        variationSeed,
        previousConceptTitle: result?.conceptTitle,
        previousTemplateId: result?.recommendedTemplateId,
        demoMode: forceDemo,
      });

      if (elementToRegenerate !== 'all' && result) {
        setResult({
          ...result,
          mode: data.mode,
          provider: data.provider,
          model: data.model,
          ...(elementToRegenerate === 'palette' ? { palette: data.palette } : {}),
          ...(elementToRegenerate === 'typography' ? { typography: data.typography } : {}),
          ...(elementToRegenerate === 'wording' ? { wording: data.wording } : {}),
          ...(elementToRegenerate === 'layout'
            ? { layout: data.layout, customTheme: data.customTheme }
            : {}),
          ...(elementToRegenerate === 'cover'
            ? { coverDesign: data.coverDesign, customTheme: data.customTheme }
            : {}),
        });
      } else {
        setResult(data);
        setIsEditingResult(false);
        setPreviewStage('cover');
        const inferredTone = inferOverlayTone(data.palette.background, data.background.type);
        setImageOverlayTone(inferredTone);

        if (freshMode && !forceDemo && providerStatus?.imageGenerationAvailable) {
          void generateFreshBackdrop({
            overrideMainColor: data.palette.primary,
            overrideSecondaryColor: data.palette.secondary,
            overrideTone: inferredTone,
          });
        }
      }

      const activeProviderId =
        data.mode === 'live_api'
          ? providerStatus?.primaryProvider.id || 'cloudflare-workers-ai'
          : 'local-demo';

      logAiUsage({
        userId: user.uid,
        providerId: activeProviderId,
        model: data.model,
        promptSummary: prompt.slice(0, 220),
        mode: data.mode,
        status: 'success',
        estimatedCostUsd: data.estimatedCostUsd,
      });
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Gagal menghasilkan desain.';
      setErrorMsg(message);
      logAiUsage({
        userId: user.uid,
        providerId: providerStatus?.primaryProvider.id || 'cloudflare-workers-ai',
        model: providerStatus?.primaryProvider.model || '@cf/meta/llama-3.1-8b-instruct',
        promptSummary: prompt.slice(0, 220),
        mode: forceDemo ? 'demo_mode' : 'live_api',
        status: 'error',
        estimatedCostUsd: 0,
      });
    } finally {
      setLoading(false);
      setRegenTarget(null);
    }
  };

  const updateCustomTheme = (patch: Partial<AiCustomThemeSpec>) => {
    setResult((prev) => {
      if (!prev) return prev;
      const base: AiCustomThemeSpec = prev.customTheme || {
        themeId: `ai-custom-${Date.now()}`,
        heroComposition: 'carousel-spotlight',
        usesPhotoCarousel: true,
        carouselStyle: 'luxury-gold-stage',
        heroFrameShape: 'double-gold-rect',
        cardSurfaceStyle: 'gilded-obsidian',
        cardRadius: '18px',
        profileStyle: 'editorial-split',
        countdownStyle: 'royal-grid',
        eventStyle: 'gilded-plaque',
        storyStyle: 'vertical-timeline',
        galleryStyle: 'masonry-showcase',
        ambientEffect: 'gold-dust',
        navStyle: 'floating-pill',
        sectionKickers: {
          heroKicker: 'Perayaan Cinta Abadi',
          quoteKicker: 'Untaian Doa & Harapan',
          coupleKicker: 'Dua Hati Bersatu',
          coupleTitle: 'Mempelai Berbahagia',
          eventsKicker: 'Agenda Hari Istimewa',
          eventsTitle: 'Rangkaian Acara',
          storyKicker: 'Jejak Langkah Kami',
          galleryKicker: 'Galeri Kenangan',
          rsvpKicker: 'Kehadiran & Doa Restu',
          giftKicker: 'Tanda Kasih',
        },
      };
      return {
        ...prev,
        customTheme: {
          ...base,
          ...patch,
          sectionKickers: {
            ...base.sectionKickers,
            ...(patch.sectionKickers || {}),
          },
        },
      };
    });
  };

  const buildFreshSectionBackgrounds = (): InvitationDoc['styleOverrides'] => {
    if (!freshImage) return {};
    const cfg: SectionBackgroundConfig = {
      imageUrl: '$SHARED$',
      overlayTone: imageOverlayTone,
      overlayOpacity: imageOverlayTone === 'dark' ? 0.52 : 0.44,
      blurPx: 0,
    };
    return {
      backgroundImage: freshImage.imageDataUrl,
      sectionBackgrounds: {
        couple_intro: cfg,
        profiles: cfg,
        love_story: cfg,
        closing: cfg,
      },
    };
  };

  const buildStyleOverridesForResult = (
    res: AiDesignResult,
    existingSectionBgs?: InvitationDoc['styleOverrides']
  ): NonNullable<InvitationDoc['styleOverrides']> => ({
    freshAiMode: freshMode,
    aiCustomTheme: freshMode ? res.customTheme : undefined,
    primaryColor: res.palette.primary,
    secondaryColor: res.palette.secondary,
    backgroundColor: res.palette.background,
    surfaceColor: res.palette.surface,
    textColor: res.palette.text,
    displayFont:
      DISPLAY_FONT_MAP[res.typography.displayFont] ||
      res.typography.displayFont ||
      '"Playfair Display", Georgia, serif',
    bodyFont:
      BODY_FONT_MAP[res.typography.bodyFont] ||
      res.typography.bodyFont ||
      '"Plus Jakarta Sans", sans-serif',
    spacing: res.layout.spacing,
    ornamentMotif: res.decorative.ornament,
    animationPreset: res.animation,
    profileStyle: res.customTheme?.profileStyle,
    countdownStyle: res.customTheme?.countdownStyle,
    eventStyle: res.customTheme?.eventStyle,
    storyStyle: res.customTheme?.storyStyle,
    galleryStyle: res.customTheme?.galleryStyle,
    ...(freshImage
      ? buildFreshSectionBackgrounds()
      : freshMode
        ? { backgroundImage: undefined, sectionBackgrounds: {} }
        : existingSectionBgs?.sectionBackgrounds
          ? { sectionBackgrounds: existingSectionBgs.sectionBackgrounds }
          : {}),
  });

  const handleApply = async () => {
    if (!result || !activeInvitation) return;
    setApplying(true);
    try {
      await onApplyAiStyle({
        templateId: result.recommendedTemplateId,
        styleOverrides: buildStyleOverridesForResult(result, activeInvitation.styleOverrides),
        applyWording: includeWordingOnApply,
        wording: result.wording,
        coverTagline: result.coverDesign.tagline,
      });
      setAppliedSuccess(true);
    } finally {
      setApplying(false);
    }
  };

  const previewTemplate = result
    ? resolveTemplateById(templates, result.recommendedTemplateId)
    : templates[0];

  const previewInv: InvitationDoc | null = activeInvitation
    ? {
        ...activeInvitation,
        templateId: previewTemplate.id,
        styleOverrides: result
          ? buildStyleOverridesForResult(result)
          : activeInvitation.styleOverrides,
        content:
          result && includeWordingOnApply
            ? {
                ...activeInvitation.content,
                openingQuote: result.wording.openingQuote,
                invitationHeadline: result.wording.invitationHeadline,
                closingMessage: result.wording.closingNote,
                coverTagline: result.coverDesign.tagline,
              }
            : activeInvitation.content,
      }
    : null;

  if (!entitlement.limits.allowAiStudio) {
    return (
      <div className="max-w-xl mx-auto my-12 bg-[#FFFDF9] border border-[#E4D9C7] rounded-2xl p-8 text-center space-y-4">
        <Sparkles className="w-8 h-8 text-[#B8894A] mx-auto" />
        <h1 className="font-serif text-2xl font-semibold text-[#24201C]">
          AI Desain Studio Memerlukan Upgrade Paket
        </h1>
        <p className="text-sm text-[#756B61] leading-relaxed">
          Fitur AI Desain Studio saat ini tidak aktif untuk paket{' '}
          <strong className="uppercase text-[#24201C]">{entitlement.effectiveTier}</strong> Anda.
          Tingkatkan paket untuk membuka perancangan desain dan tata letak undangan penuh dengan AI.
        </p>
        {onUpgradeClick && (
          <button
            type="button"
            onClick={onUpgradeClick}
            className="px-6 py-2.5 rounded-xl bg-[#B8894A] hover:bg-[#A1753A] text-white text-xs font-semibold"
          >
            Lihat Pilihan Paket Upgrade
          </button>
        )}
      </div>
    );
  }

  return (
    <div className="space-y-6 min-w-0 overflow-x-clip">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div>
          <h1 className="font-serif text-2xl sm:text-3xl font-semibold text-[#24201C]">
            AI Desain Studio
          </h1>
          <p className="text-sm text-[#756B61] mt-1">
            Tuliskan konsep Anda — AI akan menciptakan tata letak penuh, komposisi sampul, gaya kartu tiap bagian, palet warna, dan tipografi dari nol.
          </p>
        </div>

        {/* Provider Connectivity Bar */}
        <div className="flex flex-wrap items-center gap-3 bg-[#FFFDF9] border border-[#EAE1D3] rounded-xl px-4 py-2 text-xs">
          <div>
            <span className="text-[#756B61]">Penyedia: </span>
            <strong className="text-[#24201C]">
              {providerStatus?.primaryProvider.configured
                ? `${providerStatus.primaryProvider.name}${
                    typeof providerStatus.configuredAccountCount === 'number' &&
                    providerStatus.configuredAccountCount > 0 &&
                    (providerStatus.maxAccountSlots || 1) > 1
                      ? ` · ${providerStatus.configuredAccountCount}/${providerStatus.maxAccountSlots} akun`
                      : ''
                  }`
                : 'Belum Ada Kunci API Aktif'}
            </strong>
          </div>
          <span aria-hidden="true" className="text-[#D4C8B4]">|</span>
          <label className="inline-flex items-center gap-1.5 cursor-pointer text-[#595047]">
            <input
              type="checkbox"
              checked={useDemoMode}
              onChange={(e) => setUseDemoMode(e.target.checked)}
            />
            <span>Mode Pratinjau Demo</span>
          </label>
        </div>
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
        {/* Left: Prompt-First Generation Panel */}
        <div className="xl:col-span-5 bg-[#FFFDF9] border border-[#EAE1D3] rounded-2xl p-5 space-y-4">
          <div>
            <label className="block text-xs font-semibold text-[#24201C] mb-1.5">
              Prompt Konsep Desain &amp; Tata Letak Penuh
            </label>
            <textarea
              rows={4}
              value={prompt}
              onChange={(e) => setPrompt(e.target.value)}
              placeholder="Contoh: Buat undangan pernikahan elegan dengan layar foto carousel, ornamen emas sampanye, latar gelap, tipografi mewah dan suasana romantis..."
              className="w-full px-3.5 py-2.5 rounded-xl border border-[#E4D9C7] bg-white text-sm focus:outline-none focus:border-[#B8894A]"
            />
            <div className="mt-2 flex flex-wrap gap-1.5">
              {PROMPT_PRESETS.map((p, idx) => (
                <button
                  key={idx}
                  type="button"
                  onClick={() => setPrompt(p)}
                  className="text-[11px] px-2.5 py-1 rounded-lg bg-[#FAF7F2] border border-[#EAE1D3] text-[#6B6156] hover:border-[#C69C5D] truncate max-w-[205px]"
                >
                  Contoh {idx + 1}: {p.slice(0, 26)}...
                </button>
              ))}
            </div>
          </div>

          {/* Generation Mode */}
          <div className="pt-3 border-t border-[#EFE7DA] space-y-2 text-xs">
            <label className="font-semibold text-[#24201C] block">Mode Pembuatan AI</label>
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => setFreshMode(true)}
                className={`p-2.5 rounded-xl border text-left transition-colors ${
                  freshMode
                    ? 'border-[#B8894A] bg-[#FAF3E6] text-[#24201C]'
                    : 'border-[#E4D9C7] bg-white text-[#6B6156]'
                }`}
              >
                <p className="font-semibold inline-flex items-center gap-1">
                  <Sparkles className="w-3.5 h-3.5 text-[#B8894A]" /> Tema &amp; Layout Penuh
                </p>
                <p className="text-[11px] text-[#756B61] mt-0.5">
                  AI merakit tata letak kustom baru + latar orisinal
                </p>
              </button>
              <button
                type="button"
                onClick={() => setFreshMode(false)}
                className={`p-2.5 rounded-xl border text-left transition-colors ${
                  !freshMode
                    ? 'border-[#B8894A] bg-[#FAF3E6] text-[#24201C]'
                    : 'border-[#E4D9C7] bg-white text-[#6B6156]'
                }`}
              >
                <p className="font-semibold inline-flex items-center gap-1">
                  <Palette className="w-3.5 h-3.5 text-[#B8894A]" /> Ubah Warna Katalog
                </p>
                <p className="text-[11px] text-[#756B61] mt-0.5">
                  Terapkan ke struktur template katalog ada
                </p>
              </button>
            </div>
          </div>

          {/* Optional pre-generation hints accordion (collapsed by default) */}
          <div className="pt-2 border-t border-[#EFE7DA]">
            <button
              type="button"
              onClick={() => setShowPromptHints((v) => !v)}
              className="w-full flex items-center justify-between text-xs font-medium text-[#6B6156] hover:text-[#24201C] py-1"
            >
              <span className="inline-flex items-center gap-1.5">
                <Sliders className="w-3.5 h-3.5 text-[#A67C3D]" />
                Arahan Awal Tambahan (Opsional)
              </span>
              {showPromptHints ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
            </button>

            {showPromptHints && (
              <div className="mt-3 grid grid-cols-2 gap-3 text-xs">
                <div>
                  <label className="text-[11px] text-[#756B61]">Gaya Desain</label>
                  <select
                    value={stylePreference}
                    onChange={(e) => setStylePreference(e.target.value)}
                    className="mt-1 w-full px-2.5 py-2 rounded-xl border border-[#E4D9C7] bg-white"
                  >
                    <option value="">Otomatis Ikut Prompt</option>
                    <option>Mewah Romantis</option>
                    <option>Klasik Elegan</option>
                    <option>Editorial Minimalis</option>
                    <option>Botani Rumah Kaca</option>
                    <option>Islami Zamrud</option>
                    <option>Adat Nusantara</option>
                    <option>Rustic Hangat</option>
                  </select>
                </div>
                <div>
                  <label className="text-[11px] text-[#756B61]">Tipografi</label>
                  <select
                    value={typographyPreference}
                    onChange={(e) => setTypographyPreference(e.target.value)}
                    className="mt-1 w-full px-2.5 py-2 rounded-xl border border-[#E4D9C7] bg-white"
                  >
                    <option value="">Otomatis Ikut Prompt</option>
                    <option>Serif Mewah</option>
                    <option>Kaligrafi Romantis (Great Vibes)</option>
                    <option>Skrip Elegan (Alex Brush)</option>
                    <option>Kerajaan Klasik (Cinzel)</option>
                    <option>Editorial Vogue (Bodoni Moda)</option>
                    <option value="Modern Sans">Sans Modern</option>
                  </select>
                </div>
                <div>
                  <div className="flex items-center justify-between gap-1">
                    <label className="text-[11px] text-[#756B61]">Warna Utama</label>
                    <button
                      type="button"
                      onClick={() => setUseCustomColors((v) => !v)}
                      className="text-[10px] text-[#A67C3D] hover:underline"
                    >
                      {useCustomColors ? 'Ikut Prompt' : 'Kunci Warna'}
                    </button>
                  </div>
                  <div
                    className={`mt-1 flex items-center gap-2 border rounded-xl px-2.5 py-1.5 bg-white ${
                      useCustomColors ? 'border-[#B8894A]' : 'border-[#E4D9C7] opacity-75'
                    }`}
                  >
                    <input
                      type="color"
                      value={mainColor}
                      onChange={(e) => {
                        setUseCustomColors(true);
                        setMainColor(e.target.value);
                      }}
                      className="w-6 h-6 rounded cursor-pointer border-0"
                    />
                    <span className="font-mono text-[11px] truncate">
                      {useCustomColors ? mainColor : 'Otomatis'}
                    </span>
                  </div>
                </div>
                <div>
                  <label className="text-[11px] text-[#756B61]">Warna Sekunder</label>
                  <div
                    className={`mt-1 flex items-center gap-2 border rounded-xl px-2.5 py-1.5 bg-white ${
                      useCustomColors ? 'border-[#B8894A]' : 'border-[#E4D9C7] opacity-75'
                    }`}
                  >
                    <input
                      type="color"
                      value={secondaryColor}
                      onChange={(e) => {
                        setUseCustomColors(true);
                        setSecondaryColor(e.target.value);
                      }}
                      className="w-6 h-6 rounded cursor-pointer border-0"
                    />
                    <span className="font-mono text-[11px] truncate">
                      {useCustomColors ? secondaryColor : 'Otomatis'}
                    </span>
                  </div>
                </div>
                <div>
                  <label className="text-[11px] text-[#756B61]">Latar Belakang</label>
                  <select
                    value={backgroundPreference}
                    onChange={(e) => setBackgroundPreference(e.target.value)}
                    className="mt-1 w-full px-2.5 py-2 rounded-xl border border-[#E4D9C7] bg-white"
                  >
                    <option value="">Otomatis Ikut Prompt</option>
                    <option>Beludru Hitam Mewah</option>
                    <option>Kertas Linen Gading</option>
                    <option>Sapuan Bunga Lembut</option>
                    <option>Kabut Botani Sage</option>
                    <option>Putih Minimalis Bersih</option>
                  </select>
                </div>
                <div>
                  <label className="text-[11px] text-[#756B61]">Ornamen</label>
                  <select
                    value={decorativePreference}
                    onChange={(e) => setDecorativePreference(e.target.value)}
                    className="mt-1 w-full px-2.5 py-2 rounded-xl border border-[#E4D9C7] bg-white"
                  >
                    <option value="">Otomatis Ikut Prompt</option>
                    <option>Filigri Emas Sampanye</option>
                    <option>Mawar Putih &amp; Emas</option>
                    <option>Daun Zaitun &amp; Eucalyptus</option>
                    <option>Geometri Mihrab Islami</option>
                    <option>Bingkai Garis Minimalis</option>
                  </select>
                </div>
                <div>
                  <label className="text-[11px] text-[#756B61]">Fokus Tata Letak</label>
                  <select
                    value={layoutPreference}
                    onChange={(e) => setLayoutPreference(e.target.value)}
                    className="mt-1 w-full px-2.5 py-2 rounded-xl border border-[#E4D9C7] bg-white"
                  >
                    <option value="">Otomatis Ikut Prompt</option>
                    <option>Layar Foto Carousel</option>
                    <option>Bingkai Lengkung</option>
                    <option>Mahkota Royal</option>
                    <option>Split Editorial</option>
                    <option>Monogram Minimalis</option>
                  </select>
                </div>
                <div>
                  <label className="text-[11px] text-[#756B61]">Animasi</label>
                  <select
                    value={animationPreference}
                    onChange={(e) => setAnimationPreference(e.target.value)}
                    className="mt-1 w-full px-2.5 py-2 rounded-xl border border-[#E4D9C7] bg-white"
                  >
                    <option value="">Otomatis Ikut Prompt</option>
                    <option value="curtain-rise">Tirai Anggun</option>
                    <option value="royal-reveal">Transisi Mewah</option>
                    <option value="fade-up">Muncul Perlahan</option>
                    <option value="floral-drift">Aliran Kelopak</option>
                    <option value="zoom-soft">Zoom Sinematik</option>
                    <option value="minimal-clean">Minimalis Bersih</option>
                  </select>
                </div>
              </div>
            )}
          </div>

          <button
            type="button"
            disabled={loading || imageLoading}
            onClick={() => runGeneration('all', useDemoMode)}
            className="w-full py-3 px-5 rounded-xl bg-[#B8894A] hover:bg-[#A1753A] text-white text-sm font-semibold inline-flex items-center justify-center gap-2 transition-colors disabled:opacity-60 shadow-sm"
          >
            {loading && regenTarget === 'all' ? (
              <Loader2 className="w-4 h-4 animate-spin" />
            ) : (
              <Sparkles className="w-4 h-4" />
            )}
            <span>
              {useDemoMode
                ? 'Generate Konsep & Tata Letak Demo'
                : freshMode
                  ? 'Generate Tema & Tata Letak Penuh AI'
                  : 'Generate Warna & Tipografi AI'}
            </span>
          </button>

          {errorMsg && (
            <div className="p-3.5 rounded-xl bg-amber-50 border border-amber-200 text-xs text-amber-900 space-y-2">
              <div className="flex items-start gap-2">
                <AlertCircle className="w-4 h-4 text-amber-700 shrink-0 mt-0.5" />
                <p>{errorMsg}</p>
              </div>
              {!useDemoMode && (
                <button
                  type="button"
                  onClick={() => {
                    setUseDemoMode(true);
                    runGeneration('all', true);
                  }}
                  className="px-3 py-1.5 rounded-lg bg-[#1E1B18] text-white text-xs font-medium"
                >
                  Beralih ke Mode Pratinjau Demo
                </button>
              )}
            </div>
          )}
        </div>

        {/* Right: Generated Full Preview First + Edit After Generated Drawer */}
        <div className="xl:col-span-7 space-y-5">
          {!result ? (
            <div className="bg-[#FFFDF9] border border-[#EAE1D3] rounded-2xl p-10 text-center space-y-3">
              <div className="w-12 h-12 rounded-2xl bg-[#FAF3E6] text-[#B8894A] flex items-center justify-center mx-auto">
                <Wand2 className="w-6 h-6" />
              </div>
              <h3 className="font-serif text-xl font-semibold text-[#24201C]">
                Siap Membangun Tema &amp; Tata Letak Penuh dari Prompt
              </h3>
              <p className="text-sm text-[#756B61] max-w-md mx-auto leading-relaxed">
                Klik tombol Generate di kiri — AI akan langsung merancang komposisi sampul, layar carousel foto, arsitektur kartu acara &amp; profil, ornamen, palet warna, hingga kalimat puitis baru. Tombol edit detail akan muncul setelah tema selesai dibuat.
              </p>
            </div>
          ) : (
            <div className="space-y-5">
              {/* Concept Summary + Action Bar */}
              <div className="bg-[#FFFDF9] border border-[#EAE1D3] rounded-2xl p-5 space-y-4">
                <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3">
                  <div>
                    <p className="text-xs font-medium text-[#A67C3D]">
                      {result.mode === 'live_api' ? `AI Langsung · ${result.provider}` : 'Pratinjau Demo Lokal'}
                    </p>
                    <h3 className="font-serif text-2xl font-semibold text-[#24201C] mt-0.5">
                      {result.conceptTitle}
                    </h3>
                    <p className="text-xs text-[#6B6156] leading-relaxed mt-1">
                      {result.conceptSummary}
                    </p>
                  </div>
                </div>

                {result.customTheme && freshMode && (
                  <div className="flex flex-wrap gap-1.5 text-[11px]">
                    <span className="px-2.5 py-1 rounded-full bg-[#FAF3E6] border border-[#DFC9A4] text-[#5D431E] font-medium">
                      Hero: {HERO_COMPOSITION_LABELS[result.customTheme.heroComposition]}
                    </span>
                    {result.customTheme.usesPhotoCarousel && (
                      <span className="px-2.5 py-1 rounded-full bg-[#FAF3E6] border border-[#DFC9A4] text-[#5D431E] font-medium">
                        Carousel Foto Interaktif ({result.customTheme.carouselStyle})
                      </span>
                    )}
                    <span className="px-2.5 py-1 rounded-full bg-[#FAF7F2] border border-[#E4D9C7] text-[#595047]">
                      Kartu: {result.customTheme.cardSurfaceStyle}
                    </span>
                    <span className="px-2.5 py-1 rounded-full bg-[#FAF7F2] border border-[#E4D9C7] text-[#595047]">
                      Font: {result.typography.displayFont}
                    </span>
                  </div>
                )}

                <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-[#EFE7DA]">
                  <div className="inline-flex rounded-xl bg-[#FAF7F2] p-1 border border-[#EAE1D3]">
                    <button
                      type="button"
                      onClick={() => setPreviewStage('cover')}
                      className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-colors ${
                        previewStage === 'cover'
                          ? 'bg-[#1E1B18] text-white'
                          : 'text-[#6B6156] hover:text-[#24201C]'
                      }`}
                    >
                      Sampul Depan
                    </button>
                    <button
                      type="button"
                      onClick={() => setPreviewStage('full')}
                      className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-colors ${
                        previewStage === 'full'
                          ? 'bg-[#1E1B18] text-white'
                          : 'text-[#6B6156] hover:text-[#24201C]'
                      }`}
                    >
                      Isi Undangan Lengkap
                    </button>
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      onClick={() => setIsEditingResult((v) => !v)}
                      className={`px-4 py-2 rounded-xl text-xs font-semibold border inline-flex items-center gap-1.5 transition-colors ${
                        isEditingResult
                          ? 'bg-[#FAF3E6] border-[#B8894A] text-[#5D431E]'
                          : 'bg-white border-[#D9CCB7] text-[#24201C] hover:border-[#B8894A]'
                      }`}
                    >
                      <Pencil className="w-3.5 h-3.5 text-[#A67C3D]" />
                      <span>{isEditingResult ? 'Tutup Editor Tema' : 'Edit Tema & Tata Letak'}</span>
                    </button>

                    <button
                      type="button"
                      disabled={applying || !activeInvitation}
                      onClick={() => setConfirmApplyOpen(true)}
                      className="px-4 py-2 rounded-xl bg-[#1E1B18] hover:bg-[#322D28] text-white text-xs font-semibold inline-flex items-center gap-1.5 disabled:opacity-50"
                    >
                      {appliedSuccess ? (
                        <Check className="w-3.5 h-3.5 text-emerald-400" />
                      ) : (
                        <Sparkles className="w-3.5 h-3.5 text-[#DFBA74]" />
                      )}
                      <span>
                        {applying
                          ? 'Menerapkan...'
                          : appliedSuccess
                            ? 'Diterapkan!'
                            : 'Terapkan ke Undangan'}
                      </span>
                    </button>
                  </div>
                </div>
              </div>

              {/* Live Phone Preview */}
              <div className="flex justify-center">
                <div className="w-full max-w-[360px] bg-[#1E1B18] rounded-[38px] p-3 border-4 border-[#322D27] shadow-xl">
                  <div className="h-[600px] rounded-[26px] overflow-y-auto bg-[#0D0B09]">
                    {previewInv && (
                      <InvitationRenderer
                        invitation={previewInv}
                        template={previewTemplate}
                        guestName="Ahmad Fauzi"
                        mode="preview"
                        startOpened={previewStage === 'full'}
                        onOpenedChange={(opened) => setPreviewStage(opened ? 'full' : 'cover')}
                      />
                    )}
                  </div>
                </div>
              </div>

              {/* Post-Generation Editor (Only shown when user clicks "Edit Tema & Tata Letak") */}
              {isEditingResult && (
                <div className="bg-[#FFFDF9] border border-[#EAE1D3] rounded-2xl p-5 space-y-5">
                  <div className="flex items-center justify-between border-b border-[#EFE7DA] pb-3">
                    <div>
                      <h4 className="font-serif text-lg font-semibold text-[#24201C]">
                        Editor Tema &amp; Tata Letak Hasil AI
                      </h4>
                      <p className="text-xs text-[#756B61]">
                        Sesuaikan komposisi sampul, arsitektur tiap bagian, warna, tipografi, dan kalimat langsung di pratinjau.
                      </p>
                    </div>
                  </div>

                  {/* Custom AI Architecture Controls */}
                  {freshMode && result.customTheme && (
                    <div className="space-y-3 text-xs">
                      <div className="flex items-center justify-between">
                        <span className="font-semibold text-[#24201C] inline-flex items-center gap-1.5">
                          <Layout className="w-3.5 h-3.5 text-[#A67C3D]" /> Arsitektur &amp; Tata Letak Kustom
                        </span>
                        <button
                          type="button"
                          disabled={loading}
                          onClick={() => runGeneration('layout', useDemoMode)}
                          className="text-[11px] text-[#A67C3D] hover:underline inline-flex items-center gap-1"
                        >
                          <RefreshCw className={`w-3 h-3 ${regenTarget === 'layout' ? 'animate-spin' : ''}`} />
                          Acak Ulang Tata Letak
                        </button>
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                        <div>
                          <label className="block text-[11px] text-[#756B61] mb-1">Komposisi Sampul &amp; Hero</label>
                          <select
                            value={result.customTheme.heroComposition}
                            onChange={(e) =>
                              updateCustomTheme({ heroComposition: e.target.value as AiHeroComposition })
                            }
                            className="w-full px-3 py-2 rounded-xl border border-[#E4D9C7] bg-white"
                          >
                            {Object.entries(HERO_COMPOSITION_LABELS).map(([k, label]) => (
                              <option key={k} value={k}>
                                {label}
                              </option>
                            ))}
                          </select>
                        </div>

                        <div>
                          <label className="block text-[11px] text-[#756B61] mb-1">Gaya Bingkai Sampul</label>
                          <select
                            value={result.customTheme.heroFrameShape}
                            onChange={(e) =>
                              updateCustomTheme({ heroFrameShape: e.target.value as AiHeroFrameShape })
                            }
                            className="w-full px-3 py-2 rounded-xl border border-[#E4D9C7] bg-white"
                          >
                            <option value="double-gold-rect">Garis Ganda Emas Mewah</option>
                            <option value="full-bleed-filigree">Filigri Sudut Penuh</option>
                            <option value="scalloped-arch">Lengkung Kubah Arch</option>
                            <option value="oval-medallion">Medali Oval Klasik</option>
                            <option value="editorial-border">Bingkai Editorial Tipis</option>
                          </select>
                        </div>

                        <div className="sm:col-span-2 flex flex-wrap items-center justify-between gap-3 p-3 rounded-xl bg-[#FAF7F2] border border-[#EAE1D3]">
                          <label className="inline-flex items-center gap-2 cursor-pointer font-medium text-[#24201C]">
                            <input
                              type="checkbox"
                              checked={result.customTheme.usesPhotoCarousel}
                              onChange={(e) =>
                                updateCustomTheme({ usesPhotoCarousel: e.target.checked })
                              }
                            />
                            <span>Aktifkan Layar Foto Carousel Interaktif di Sampul &amp; Hero</span>
                          </label>
                          {result.customTheme.usesPhotoCarousel && (
                            <select
                              value={result.customTheme.carouselStyle}
                              onChange={(e) =>
                                updateCustomTheme({ carouselStyle: e.target.value as AiCarouselStyle })
                              }
                              className="px-2.5 py-1.5 rounded-lg border border-[#E4D9C7] bg-white text-[11px]"
                            >
                              <option value="luxury-gold-stage">Panggung Emas Mewah</option>
                              <option value="arch-atelier">Atelier Lengkung Arch</option>
                              <option value="floating-polaroid">Polaroid Mengambang</option>
                              <option value="editorial-spread">Majalah Editorial</option>
                              <option value="coverflow-3d">Coverflow 3D</option>
                            </select>
                          )}
                        </div>

                        <div>
                          <label className="block text-[11px] text-[#756B61] mb-1">Permukaan Kartu &amp; Panel</label>
                          <select
                            value={result.customTheme.cardSurfaceStyle}
                            onChange={(e) =>
                              updateCustomTheme({ cardSurfaceStyle: e.target.value as AiCardSurfaceStyle })
                            }
                            className="w-full px-3 py-2 rounded-xl border border-[#E4D9C7] bg-white"
                          >
                            <option value="gilded-obsidian">Obsidian Bingkai Emas</option>
                            <option value="smoked-glass">Kaca Gelap Transparan (Glass)</option>
                            <option value="soft-translucent">Kaca Lembut Cerah</option>
                            <option value="alabaster-card">Kartu Linen Solid</option>
                            <option value="editorial-hairline">Garis Editorial Minimalis</option>
                          </select>
                        </div>

                        <div>
                          <label className="block text-[11px] text-[#756B61] mb-1">Gaya Profil Mempelai</label>
                          <select
                            value={result.customTheme.profileStyle}
                            onChange={(e) =>
                              updateCustomTheme({ profileStyle: e.target.value as ProfileBlockStyle })
                            }
                            className="w-full px-3 py-2 rounded-xl border border-[#E4D9C7] bg-white"
                          >
                            <option value="editorial-split">Editorial Split Asimetris</option>
                            <option value="overlap-showcase">Kartu Tumpuk Showcase</option>
                            <option value="full-photo-card">Kartu Foto Penuh</option>
                            <option value="arch-sanctuary">Bingkai Lengkung Arch</option>
                            <option value="diamond-crest">Oktagon / Berlian Crest</option>
                            <option value="classic-circle">Medali Klasik</option>
                          </select>
                        </div>

                        <div>
                          <label className="block text-[11px] text-[#756B61] mb-1">Gaya Hitung Mundur</label>
                          <select
                            value={result.customTheme.countdownStyle}
                            onChange={(e) =>
                              updateCustomTheme({ countdownStyle: e.target.value as CountdownBlockStyle })
                            }
                            className="w-full px-3 py-2 rounded-xl border border-[#E4D9C7] bg-white"
                          >
                            <option value="royal-grid">Grid Kotak Royal</option>
                            <option value="arch-capsule">Kapsul Lengkung Arch</option>
                            <option value="editorial-strip">Strip Editorial</option>
                            <option value="botanical-pill">Pil Lembut</option>
                            <option value="sand-colon-bar">Baris Kolon Minimalis</option>
                          </select>
                        </div>

                        <div>
                          <label className="block text-[11px] text-[#756B61] mb-1">Gaya Kartu Acara</label>
                          <select
                            value={result.customTheme.eventStyle}
                            onChange={(e) =>
                              updateCustomTheme({ eventStyle: e.target.value as EventBlockStyle })
                            }
                            className="w-full px-3 py-2 rounded-xl border border-[#E4D9C7] bg-white"
                          >
                            <option value="gilded-plaque">Plakat Berdampingan Mewah</option>
                            <option value="arched-sanctuary">Kubah Lengkung Sakral</option>
                            <option value="editorial-ledger">Daftar Editorial Kiri</option>
                            <option value="highland-chapel-card">Kartu Kapel Berdampingan</option>
                            <option value="garden-card">Kartu Taman Tengah</option>
                          </select>
                        </div>

                        <div>
                          <label className="block text-[11px] text-[#756B61] mb-1">Gaya Kisah Cinta</label>
                          <select
                            value={result.customTheme.storyStyle}
                            onChange={(e) =>
                              updateCustomTheme({ storyStyle: e.target.value as StoryBlockStyle })
                            }
                            className="w-full px-3 py-2 rounded-xl border border-[#E4D9C7] bg-white"
                          >
                            <option value="vertical-timeline">Linimasa Vertikal</option>
                            <option value="editorial-chapters">Bab Editorial Bergantian</option>
                            <option value="royal-chronicle">Kronik Garis Emas</option>
                            <option value="photo-magazine">Majalah Foto</option>
                            <option value="postcard-notes">Kartu Catatan</option>
                          </select>
                        </div>

                        <div>
                          <label className="block text-[11px] text-[#756B61] mb-1">Gaya Galeri Foto</label>
                          <select
                            value={result.customTheme.galleryStyle}
                            onChange={(e) =>
                              updateCustomTheme({ galleryStyle: e.target.value as GalleryBlockStyle })
                            }
                            className="w-full px-3 py-2 rounded-xl border border-[#E4D9C7] bg-white"
                          >
                            <option value="masonry-showcase">Masonry Spotlight</option>
                            <option value="arched-mosaic">Mosaik Lengkung Arch</option>
                            <option value="gilded-gallery">Galeri Bingkai Emas</option>
                            <option value="editorial-filmstrip">Strip Editorial</option>
                          </select>
                        </div>

                        <div>
                          <label className="block text-[11px] text-[#756B61] mb-1">Efek Partikel Suasana</label>
                          <select
                            value={result.customTheme.ambientEffect}
                            onChange={(e) =>
                              updateCustomTheme({
                                ambientEffect: e.target.value as AiCustomThemeSpec['ambientEffect'],
                              })
                            }
                            className="w-full px-3 py-2 rounded-xl border border-[#E4D9C7] bg-white"
                          >
                            <option value="gold-dust">Debu Emas Berkilau</option>
                            <option value="falling-petals">Kelopak Bunga Jatuh</option>
                            <option value="soft-glow">Cahaya Lembut</option>
                            <option value="minimal">Tanpa Partikel</option>
                          </select>
                        </div>

                        <div>
                          <label className="block text-[11px] text-[#756B61] mb-1">Gaya Navigasi Bawah</label>
                          <select
                            value={result.customTheme.navStyle}
                            onChange={(e) =>
                              updateCustomTheme({
                                navStyle: e.target.value as AiCustomThemeSpec['navStyle'],
                              })
                            }
                            className="w-full px-3 py-2 rounded-xl border border-[#E4D9C7] bg-white"
                          >
                            <option value="floating-pill">Pil Mengambang Lengkap</option>
                            <option value="floating-orb">Menu Ringkas Mengambang</option>
                            <option value="sticky-dock">Dock Bawah Klasik</option>
                          </select>
                        </div>
                      </div>
                    </div>
                  )}

                  {/* Color Palette Editor */}
                  <div className="pt-4 border-t border-[#EFE7DA]">
                    <div className="flex items-center justify-between mb-2">
                      <span className="text-xs font-semibold text-[#24201C] flex items-center gap-1.5">
                        <Palette className="w-3.5 h-3.5 text-[#A67C3D]" /> Palet Warna
                      </span>
                      <button
                        type="button"
                        disabled={loading}
                        onClick={() => runGeneration('palette', useDemoMode)}
                        className="text-[11px] text-[#A67C3D] hover:underline inline-flex items-center gap-1"
                      >
                        <RefreshCw className={`w-3 h-3 ${regenTarget === 'palette' ? 'animate-spin' : ''}`} />
                        Buat Ulang Warna
                      </button>
                    </div>
                    <div className="grid grid-cols-5 gap-2">
                      {(
                        [
                          { k: 'primary', label: 'Utama' },
                          { k: 'secondary', label: 'Sekunder' },
                          { k: 'background', label: 'Latar' },
                          { k: 'surface', label: 'Kartu' },
                          { k: 'text', label: 'Teks' },
                        ] as const
                      ).map(({ k, label }) => (
                        <label key={k} className="flex flex-col items-center gap-1 cursor-pointer">
                          <input
                            type="color"
                            value={result.palette[k]}
                            onChange={(e) =>
                              setResult({
                                ...result,
                                palette: { ...result.palette, [k]: e.target.value },
                              })
                            }
                            className="w-full h-9 rounded-lg border border-[#E4D9C7] cursor-pointer"
                          />
                          <span className="text-[10px] text-[#756B61]">{label}</span>
                        </label>
                      ))}
                    </div>
                  </div>

                  {/* Typography, Ornament & Animation */}
                  <div className="pt-4 border-t border-[#EFE7DA] text-xs space-y-3">
                    <div className="flex items-center justify-between">
                      <span className="font-semibold text-[#24201C] inline-flex items-center gap-1.5">
                        <Type className="w-3.5 h-3.5 text-[#A67C3D]" /> Tipografi, Ornamen &amp; Animasi
                      </span>
                      <button
                        type="button"
                        disabled={loading}
                        onClick={() => runGeneration('typography', useDemoMode)}
                        className="text-[11px] text-[#A67C3D] hover:underline inline-flex items-center gap-1"
                      >
                        <RefreshCw className={`w-3 h-3 ${regenTarget === 'typography' ? 'animate-spin' : ''}`} />
                        Buat Ulang Tipografi
                      </button>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <div>
                        <label className="block text-[11px] text-[#756B61] mb-1">Font Judul Utama</label>
                        <select
                          value={result.typography.displayFont}
                          onChange={(e) =>
                            setResult({
                              ...result,
                              typography: { ...result.typography, displayFont: e.target.value },
                            })
                          }
                          className="w-full px-3 py-2 rounded-xl border border-[#E4D9C7] bg-white"
                        >
                          {Object.keys(DISPLAY_FONT_MAP).map((f) => (
                            <option key={f} value={f}>
                              {f}
                            </option>
                          ))}
                        </select>
                      </div>
                      <div>
                        <label className="block text-[11px] text-[#756B61] mb-1">Font Teks Isi</label>
                        <select
                          value={result.typography.bodyFont}
                          onChange={(e) =>
                            setResult({
                              ...result,
                              typography: { ...result.typography, bodyFont: e.target.value },
                            })
                          }
                          className="w-full px-3 py-2 rounded-xl border border-[#E4D9C7] bg-white"
                        >
                          {Object.keys(BODY_FONT_MAP).map((f) => (
                            <option key={f} value={f}>
                              {f}
                            </option>
                          ))}
                        </select>
                      </div>
                      <div>
                        <label className="block text-[11px] text-[#756B61] mb-1">Ornamen Dekoratif</label>
                        <select
                          value={result.decorative.ornament}
                          onChange={(e) =>
                            setResult({
                              ...result,
                              decorative: {
                                ...result.decorative,
                                ornament: e.target.value as OrnamentMotif,
                              },
                            })
                          }
                          className="w-full px-3 py-2 rounded-xl border border-[#E4D9C7] bg-white"
                        >
                          <option value="gold-filigree">Filigri Emas Sampanye</option>
                          <option value="white-roses">Bunga Mawar Halus</option>
                          <option value="garden-butterfly">Taman Bunga &amp; Kupu-kupu</option>
                          <option value="botanical-petals">Botani &amp; Kelopak Jatuh</option>
                          <option value="minimal-line">Garis Minimalis</option>
                          <option value="blush-petals">Kelopak Sakura Blush</option>
                          <option value="rustic-wreath">Ranting Rustic</option>
                          <option value="olive-botanical">Daun Zaitun Botani</option>
                          <option value="batik-corner">Sudut Batik Keraton</option>
                          <option value="islamic-arch">Lengkung Mihrab Islami</option>
                          <option value="editorial-rule">Garis Editorial Majalah</option>
                          <option value="songket-crest">Medali Songket</option>
                        </select>
                      </div>
                      <div>
                        <label className="block text-[11px] text-[#756B61] mb-1">Animasi Transisi</label>
                        <select
                          value={result.animation}
                          onChange={(e) =>
                            setResult({ ...result, animation: e.target.value as AnimationPreset })
                          }
                          className="w-full px-3 py-2 rounded-xl border border-[#E4D9C7] bg-white"
                        >
                          <option value="curtain-rise">Tirai Anggun</option>
                          <option value="royal-reveal">Transisi Mewah</option>
                          <option value="fade-up">Muncul Perlahan</option>
                          <option value="floral-drift">Aliran Kelopak</option>
                          <option value="zoom-soft">Zoom Sinematik</option>
                          <option value="minimal-clean">Minimalis Bersih</option>
                        </select>
                      </div>
                    </div>

                    {!freshMode && (
                      <div>
                        <label className="block text-[11px] text-[#756B61] mb-1">
                          Template Katalog Dasar
                        </label>
                        <select
                          value={result.recommendedTemplateId}
                          onChange={(e) =>
                            setResult({ ...result, recommendedTemplateId: e.target.value })
                          }
                          className="w-full px-3 py-2 rounded-xl border border-[#E4D9C7] bg-white"
                        >
                          {templates.map((tpl) => (
                            <option key={tpl.id} value={tpl.id}>
                              {tpl.name}
                            </option>
                          ))}
                        </select>
                      </div>
                    )}
                  </div>

                  {/* Fresh AI Backdrop Image */}
                  <div className="pt-4 border-t border-[#EFE7DA] text-xs space-y-2.5">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="font-semibold text-[#24201C] inline-flex items-center gap-1.5">
                        <ImagePlus className="w-3.5 h-3.5 text-[#A67C3D]" /> Latar Gambar Orisinal (Flux AI)
                      </span>
                      <div className="flex items-center gap-2">
                        <select
                          value={imageOverlayTone}
                          onChange={(e) => setImageOverlayTone(e.target.value as 'light' | 'dark')}
                          className="px-2 py-1 rounded-lg border border-[#E4D9C7] bg-white text-[11px]"
                        >
                          <option value="dark">Latar Gelap Mewah</option>
                          <option value="light">Latar Terang Pastel</option>
                        </select>
                        <button
                          type="button"
                          disabled={imageLoading}
                          onClick={() => generateFreshBackdrop()}
                          className="px-2.5 py-1 rounded-lg bg-[#FAF3E6] border border-[#DFC9A4] hover:border-[#B8894A] text-[#5D431E] font-medium inline-flex items-center gap-1 disabled:opacity-50"
                        >
                          {imageLoading ? (
                            <Loader2 className="w-3 h-3 animate-spin" />
                          ) : (
                            <RefreshCw className="w-3 h-3" />
                          )}
                          {freshImage ? 'Buat Ulang Gambar' : 'Buat Gambar Latar'}
                        </button>
                      </div>
                    </div>

                    {imageLoading && (
                      <div className="flex items-center gap-2 p-3 rounded-xl bg-[#FAF7F2] border border-[#EFE7DA] text-[#6B6156]">
                        <Loader2 className="w-4 h-4 animate-spin text-[#B8894A] shrink-0" />
                        <span>Melukis latar undangan orisinal baru dengan Cloudflare Flux...</span>
                      </div>
                    )}
                    {imageError && (
                      <p className="p-2.5 rounded-xl bg-amber-50 border border-amber-200 text-[11px] text-amber-900">
                        {imageError}
                      </p>
                    )}
                    {freshImage && !imageLoading && (
                      <div className="flex items-center gap-3 p-2.5 rounded-xl bg-[#FAF7F2] border border-[#EFE7DA]">
                        <img
                          src={freshImage.imageDataUrl}
                          alt="Latar undangan hasil AI"
                          className="w-14 h-20 object-cover rounded-lg border border-black/10 shrink-0"
                        />
                        <div className="min-w-0 flex-1 space-y-1">
                          <p className="font-medium text-[#24201C]">
                            Latar AI Aktif di Undangan
                          </p>
                          <p className="text-[11px] text-[#756B61] truncate">
                            {freshImage.provider} · {freshImage.model}
                          </p>
                          <button
                            type="button"
                            onClick={() => setFreshImage(null)}
                            className="text-[11px] text-red-700 hover:underline inline-flex items-center gap-1"
                          >
                            <Trash2 className="w-3 h-3" /> Lepas Gambar Latar
                          </button>
                        </div>
                      </div>
                    )}
                  </div>

                  {/* Wording & Section Kickers */}
                  <div className="pt-4 border-t border-[#EFE7DA] text-xs space-y-2.5">
                    <div className="flex items-center justify-between">
                      <span className="font-semibold text-[#24201C]">Kalimat &amp; Label Sampul</span>
                      <button
                        type="button"
                        disabled={loading}
                        onClick={() => runGeneration('wording', useDemoMode)}
                        className="text-[11px] text-[#A67C3D] hover:underline inline-flex items-center gap-1"
                      >
                        <RefreshCw className={`w-3 h-3 ${regenTarget === 'wording' ? 'animate-spin' : ''}`} />
                        Buat Ulang Kalimat
                      </button>
                    </div>
                    {result.customTheme && (
                      <input
                        type="text"
                        value={result.customTheme.sectionKickers.heroKicker}
                        onChange={(e) =>
                          updateCustomTheme({
                            sectionKickers: {
                              ...result.customTheme!.sectionKickers,
                              heroKicker: e.target.value,
                            },
                          })
                        }
                        placeholder="Label atas sampul (misal: Perayaan Cinta Abadi)"
                        className="w-full px-3 py-2 rounded-xl border border-[#E4D9C7] bg-white"
                      />
                    )}
                    <textarea
                      rows={2}
                      value={result.wording.openingQuote}
                      onChange={(e) =>
                        setResult({
                          ...result,
                          wording: { ...result.wording, openingQuote: e.target.value },
                        })
                      }
                      className="w-full px-3 py-2 rounded-xl border border-[#E4D9C7] bg-white"
                    />
                    <input
                      type="text"
                      value={result.wording.invitationHeadline}
                      onChange={(e) =>
                        setResult({
                          ...result,
                          wording: { ...result.wording, invitationHeadline: e.target.value },
                        })
                      }
                      className="w-full px-3 py-2 rounded-xl border border-[#E4D9C7] bg-white"
                    />
                    <label className="flex items-start gap-2 text-xs text-[#595047] cursor-pointer pt-1">
                      <input
                        type="checkbox"
                        checked={includeWordingOnApply}
                        onChange={(e) => setIncludeWordingOnApply(e.target.checked)}
                        className="mt-0.5"
                      />
                      <span>
                        Terapkan juga kutipan pembuka &amp; kata-kata hasil AI (nama mempelai, tanggal, dan lokasi tetap aman).
                      </span>
                    </label>
                  </div>
                </div>
              )}
            </div>
          )}
        </div>
      </div>

      <ConfirmDialog
        open={confirmApplyOpen}
        title="Terapkan Tema & Tata Letak AI?"
        description={`Tata letak kustom, palet warna, tipografi, ornamen, dan animasi dari hasil AI${freshImage ? ' beserta gambar latar orisinal baru' : ''} akan diterapkan ke undangan "${activeInvitation?.title || 'Undangan Aktif'}"${includeWordingOnApply ? ' termasuk kutipan pembuka' : ''}.`}
        confirmLabel="Ya, Terapkan"
        tone="default"
        busy={applying}
        onConfirm={async () => {
          await handleApply();
          setConfirmApplyOpen(false);
        }}
        onCancel={() => {
          if (!applying) setConfirmApplyOpen(false);
        }}
      />
    </div>
  );
};
