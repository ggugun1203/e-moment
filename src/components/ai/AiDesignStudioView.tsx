import React, { useEffect, useState } from 'react';
import {
  AlertCircle,
  Check,
  ImagePlus,
  Loader2,
  Palette,
  RefreshCw,
  Sliders,
  Sparkles,
  Trash2,
  Wand2,
} from 'lucide-react';
import {
  AiDesignResult,
  InvitationDoc,
  SectionBackgroundConfig,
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
  'Undangan taman bunga sakura fajar bernuansa pink blush lembut, kaligrafi romantis, kelopak bergoyang halus dan suasana Jepang.',
  'Undangan pegunungan berkabut biru hidrangea yang sejuk dan elegan dengan bingkai oktagon ganda, font Cinzel klasik.',
  'Undangan perbukitan lavender ungu Provence yang manis dan hangat dengan aksen sampanye dan bunga chamomile.',
  'Rancang undangan pernikahan Islami mewah bernuansa hijau zamrud beludru dengan bingkai lengkung mihrab emas dan atmosfer sakral.',
  'Undangan pernikahan adat Jawa keraton warna cokelat sogan hangat dengan ornamen batik sudut dan nuansa anggun berwibawa.',
  'Undangan pernikahan editorial monokrom bergaya majalah Vogue modern dengan font Bodoni Moda tajam dan ruang putih lega.',
];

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
      'Buat undangan pernikahan elegan dengan bunga mawar putih, ornamen emas sampanye, latar putih gading, tipografi mewah dan suasana romantis.'
  );
  const [stylePreference, setStylePreference] = useState('Mewah Romantis');
  const [mainColor, setMainColor] = useState('#B8894A');
  const [secondaryColor, setSecondaryColor] = useState('#6B7A63');
  const [typographyPreference, setTypographyPreference] = useState('Serif Mewah');
  const [backgroundPreference, setBackgroundPreference] = useState('Kertas Linen Gading');
  const [decorativePreference, setDecorativePreference] = useState('Mawar Putih & Emas');
  const [layoutPreference, setLayoutPreference] = useState('Bingkai Lengkung');
  const [animationPreference, setAnimationPreference] = useState('fade-up');

  const [providerStatus, setProviderStatus] = useState<AiStatusResponse | null>(null);
  const [useDemoMode, setUseDemoMode] = useState(false);
  const [freshMode, setFreshMode] = useState(true);
  const [imageOverlayTone, setImageOverlayTone] = useState<'light' | 'dark'>('light');
  const [freshImage, setFreshImage] = useState<AiFreshImageResult | null>(null);
  const [imageLoading, setImageLoading] = useState(false);
  const [imageError, setImageError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [regenTarget, setRegenTarget] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [result, setResult] = useState<AiDesignResult | null>(null);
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
          setUseDemoMode(false); // Never silently pretend API is connected
        }
      })
      .catch(() => setProviderStatus(null));
  }, []);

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
        stylePreference,
        mainColor: opts?.overrideMainColor || result?.palette.primary || mainColor,
        secondaryColor: opts?.overrideSecondaryColor || result?.palette.secondary || secondaryColor,
        backgroundPreference,
        decorativePreference,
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

  const runGeneration = async (
    elementToRegenerate: 'all' | 'palette' | 'typography' | 'wording' | 'layout' | 'cover' = 'all',
    forceDemo = useDemoMode
  ) => {
    setLoading(true);
    setRegenTarget(elementToRegenerate);
    setErrorMsg(null);
    setAppliedSuccess(false);

    try {
      const variationSeed = Math.floor(Math.random() * 100000) + Date.now() % 1000;
      const data = await requestAiDesign({
        prompt,
        stylePreference,
        mainColor,
        secondaryColor,
        typographyPreference,
        backgroundPreference,
        decorativePreference,
        layoutPreference,
        animationPreference,
        elementToRegenerate,
        variationSeed,
        previousConceptTitle: result?.conceptTitle,
        previousTemplateId: result?.recommendedTemplateId,
        demoMode: forceDemo,
      });

      if (elementToRegenerate !== 'all' && result) {
        // Selective element regeneration preserving other manual edits
        setResult({
          ...result,
          mode: data.mode,
          provider: data.provider,
          model: data.model,
          ...(elementToRegenerate === 'palette' ? { palette: data.palette } : {}),
          ...(elementToRegenerate === 'typography' ? { typography: data.typography } : {}),
          ...(elementToRegenerate === 'wording' ? { wording: data.wording } : {}),
          ...(elementToRegenerate === 'layout' ? { layout: data.layout } : {}),
          ...(elementToRegenerate === 'cover' ? { coverDesign: data.coverDesign } : {}),
        });
      } else {
        setResult(data);
        const inferredTone = inferOverlayTone(data.palette.background, data.background.type);
        setImageOverlayTone(inferredTone);

        // When Fresh Mode is enabled and Cloudflare image generation is available, also create a brand-new Flux backdrop!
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

  const handleApply = async () => {
    if (!result || !activeInvitation) return;
    setApplying(true);
    try {
      const existingSectionBgs = activeInvitation.styleOverrides?.sectionBackgrounds;
      await onApplyAiStyle({
        templateId: result.recommendedTemplateId,
        styleOverrides: {
          freshAiMode: freshMode,
          primaryColor: result.palette.primary,
          secondaryColor: result.palette.secondary,
          backgroundColor: result.palette.background,
          surfaceColor: result.palette.surface,
          textColor: result.palette.text,
          displayFont: DISPLAY_FONT_MAP[result.typography.displayFont] || '"Playfair Display", Georgia, serif',
          bodyFont: BODY_FONT_MAP[result.typography.bodyFont] || '"Plus Jakarta Sans", sans-serif',
          spacing: result.layout.spacing,
          ornamentMotif: result.decorative.ornament,
          animationPreset: result.animation,
          ...(freshMode
            ? freshImage
              ? buildFreshSectionBackgrounds()
              : { backgroundImage: undefined, sectionBackgrounds: {} }
            : freshImage
              ? buildFreshSectionBackgrounds()
              : existingSectionBgs
                ? { sectionBackgrounds: existingSectionBgs }
                : {}),
        },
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
          ? {
              freshAiMode: freshMode,
              primaryColor: result.palette.primary,
              secondaryColor: result.palette.secondary,
              backgroundColor: result.palette.background,
              surfaceColor: result.palette.surface,
              textColor: result.palette.text,
              displayFont: DISPLAY_FONT_MAP[result.typography.displayFont] || undefined,
              bodyFont: BODY_FONT_MAP[result.typography.bodyFont] || undefined,
              spacing: result.layout.spacing,
              ornamentMotif: result.decorative.ornament,
              animationPreset: result.animation,
              ...(freshImage
                ? buildFreshSectionBackgrounds()
                : freshMode
                  ? { backgroundImage: undefined, sectionBackgrounds: {} }
                  : {}),
            }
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
          Tingkatkan paket untuk membuka perancangan desain undangan otomatis dengan AI.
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
            Hasilkan konsep desain, palet warna, tipografi, dan kata-kata undangan pernikahan lengkap — terpisah dari data pernikahan Anda.
          </p>
        </div>

        {/* Honest Provider Connectivity Bar */}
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
        {/* Left: Prompt & Design Controls */}
        <div className="xl:col-span-5 bg-[#FFFDF9] border border-[#EAE1D3] rounded-2xl p-5 space-y-5">
          <div>
            <label className="block text-xs font-semibold text-[#24201C] mb-1.5">
              Deskripsikan Konsep Undangan Pernikahan Anda
            </label>
            <textarea
              rows={4}
              value={prompt}
              onChange={(e) => setPrompt(e.target.value)}
              placeholder="Ceritakan warna, ornamen bunga, suasana acara, gaya tempat, dan tipografi yang diinginkan..."
              className="w-full px-3.5 py-2.5 rounded-xl border border-[#E4D9C7] bg-white text-sm focus:outline-none focus:border-[#B8894A]"
            />
            <div className="mt-2 flex flex-wrap gap-1.5">
              {PROMPT_PRESETS.map((p, idx) => (
                <button
                  key={idx}
                  type="button"
                  onClick={() => setPrompt(p)}
                  className="text-[11px] px-2.5 py-1 rounded-lg bg-[#FAF7F2] border border-[#EAE1D3] text-[#6B6156] hover:border-[#C69C5D] truncate max-w-[200px]"
                >
                  Contoh {idx + 1}: {p.slice(0, 26)}...
                </button>
              ))}
            </div>
          </div>

          <div className="pt-4 border-t border-[#EFE7DA] space-y-3 text-xs">
            <h3 className="font-semibold text-[#24201C] flex items-center gap-1.5">
              <Sliders className="w-4 h-4 text-[#A67C3D]" /> Kontrol Arah Desain
            </h3>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="text-[11px] text-[#756B61]">Gaya Desain</label>
                <select
                  value={stylePreference}
                  onChange={(e) => setStylePreference(e.target.value)}
                  className="mt-1 w-full px-2.5 py-2 rounded-xl border border-[#E4D9C7] bg-white"
                >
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
                  <option>Serif Mewah</option>
                  <option>Kaligrafi Romantis (Great Vibes)</option>
                  <option>Skrip Elegan (Alex Brush)</option>
                  <option>Kerajaan Klasik (Cinzel)</option>
                  <option>Editorial Vogue (Bodoni Moda)</option>
                  <option>Klasik Editorial</option>
                  <option value="Modern Sans">Sans Modern</option>
                </select>
              </div>

              <div>
                <label className="text-[11px] text-[#756B61]">Warna Utama</label>
                <div className="mt-1 flex items-center gap-2 border border-[#E4D9C7] rounded-xl px-2.5 py-1.5 bg-white">
                  <input
                    type="color"
                    value={mainColor}
                    onChange={(e) => setMainColor(e.target.value)}
                    className="w-6 h-6 rounded cursor-pointer border-0"
                  />
                  <span className="font-mono text-[11px]">{mainColor}</span>
                </div>
              </div>
              <div>
                <label className="text-[11px] text-[#756B61]">Warna Sekunder</label>
                <div className="mt-1 flex items-center gap-2 border border-[#E4D9C7] rounded-xl px-2.5 py-1.5 bg-white">
                  <input
                    type="color"
                    value={secondaryColor}
                    onChange={(e) => setSecondaryColor(e.target.value)}
                    className="w-6 h-6 rounded cursor-pointer border-0"
                  />
                  <span className="font-mono text-[11px]">{secondaryColor}</span>
                </div>
              </div>

              <div>
                <label className="text-[11px] text-[#756B61]">Latar Belakang</label>
                <select
                  value={backgroundPreference}
                  onChange={(e) => setBackgroundPreference(e.target.value)}
                  className="mt-1 w-full px-2.5 py-2 rounded-xl border border-[#E4D9C7] bg-white"
                >
                  <option>Kertas Linen Gading</option>
                  <option>Sapuan Bunga Lembut</option>
                  <option>Beludru Hitam Mewah</option>
                  <option>Kabut Botani Sage</option>
                  <option>Putih Minimalis Bersih</option>
                </select>
              </div>
              <div>
                <label className="text-[11px] text-[#756B61]">Elemen Dekoratif</label>
                <select
                  value={decorativePreference}
                  onChange={(e) => setDecorativePreference(e.target.value)}
                  className="mt-1 w-full px-2.5 py-2 rounded-xl border border-[#E4D9C7] bg-white"
                >
                  <option>Mawar Putih &amp; Emas</option>
                  <option>Filigri Emas Sampanye</option>
                  <option>Daun Zaitun &amp; Eucalyptus</option>
                  <option>Geometri Mihrab Islami</option>
                  <option>Bingkai Garis Minimalis</option>
                </select>
              </div>

              <div>
                <label className="text-[11px] text-[#756B61]">Tata Letak</label>
                <select
                  value={layoutPreference}
                  onChange={(e) => setLayoutPreference(e.target.value)}
                  className="mt-1 w-full px-2.5 py-2 rounded-xl border border-[#E4D9C7] bg-white"
                >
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
                  <option value="fade-up">Muncul Perlahan (Fade Up)</option>
                  <option value="floral-drift">Aliran Kelopak (Floral Drift)</option>
                  <option value="slide-right">Geser ke Kanan (Slide Right)</option>
                  <option value="slide-left">Geser ke Kiri (Slide Left)</option>
                  <option value="zoom-soft">Zoom Halus Sinematik</option>
                  <option value="curtain-rise">Tirai Anggun (Curtain Rise)</option>
                  <option value="royal-reveal">Transisi Mewah (Royal Reveal)</option>
                  <option value="minimal-clean">Minimalis Bersih</option>
                </select>
              </div>
            </div>
          </div>

          {/* Mode Switch: Fresh AI Theme vs Follow Base Template */}
          <div className="pt-4 border-t border-[#EFE7DA] space-y-2 text-xs">
            <label className="font-semibold text-[#24201C] block">Mode Pembuatan Tema</label>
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
                  <ImagePlus className="w-3.5 h-3.5 text-[#B8894A]" /> Tema Baru Fresh
                </p>
                <p className="text-[11px] text-[#756B61] mt-0.5">
                  Buat gambar latar orisinal baru via AI Flux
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
                  <Palette className="w-3.5 h-3.5 text-[#B8894A]" /> Ikuti Template
                </p>
                <p className="text-[11px] text-[#756B61] mt-0.5">
                  Ubah warna, font &amp; teks di template ada
                </p>
              </button>
            </div>
          </div>

          <button
            type="button"
            disabled={loading || imageLoading}
            onClick={() => runGeneration('all', useDemoMode)}
            className="w-full py-3 px-5 rounded-xl bg-[#B8894A] hover:bg-[#A1753A] text-white text-sm font-semibold inline-flex items-center justify-center gap-2 transition-colors disabled:opacity-60"
          >
            {loading && regenTarget === 'all' ? (
              <Loader2 className="w-4 h-4 animate-spin" />
            ) : (
              <Sparkles className="w-4 h-4" />
            )}
            <span>
              {useDemoMode
                ? 'Hasilkan Konsep Demo Lokal'
                : freshMode
                  ? 'Hasilkan Tema Fresh + Latar AI'
                  : 'Hasilkan dengan Penyedia AI'}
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

        {/* Right: Generated Concept Details + Editable Tokens + Live Invitation Preview */}
        <div className="xl:col-span-7 space-y-5">
          {!result ? (
            <div className="bg-[#FFFDF9] border border-[#EAE1D3] rounded-2xl p-10 text-center">
              <div className="w-12 h-12 rounded-2xl bg-[#FAF3E6] text-[#B8894A] flex items-center justify-center mx-auto mb-3">
                <Wand2 className="w-6 h-6" />
              </div>
              <h3 className="font-serif text-xl font-semibold text-[#24201C]">
                Siap Merancang Estetika Pernikahan Anda
              </h3>
              <p className="text-sm text-[#756B61] max-w-md mx-auto mt-1.5">
                Masukkan inspirasi desain di panel kiri lalu klik Hasilkan. Anda akan mendapatkan palet warna yang dapat diedit, rekomendasi tipografi, konsep sampul, kalimat puitis, dan pratinjau langsung.
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
              {/* Editable Generated Spec */}
              <div className="lg:col-span-7 bg-[#FFFDF9] border border-[#EAE1D3] rounded-2xl p-5 space-y-4">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <p className="text-xs font-medium text-[#A67C3D]">
                      {result.mode === 'live_api' ? `AI Langsung · ${result.provider}` : 'Pratinjau Demo Lokal'}
                    </p>
                    <h3 className="font-serif text-xl font-semibold text-[#24201C] mt-0.5">
                      {result.conceptTitle}
                    </h3>
                  </div>
                </div>
                <p className="text-xs text-[#6B6156] leading-relaxed">{result.conceptSummary}</p>

                {/* Palette + Selective Regenerate */}
                <div className="pt-3 border-t border-[#EFE7DA]">
                  <div className="flex items-center justify-between mb-2">
                    <span className="text-xs font-semibold text-[#24201C] flex items-center gap-1.5">
                      <Palette className="w-3.5 h-3.5 text-[#A67C3D]" /> Palet Warna Hasil AI (Dapat Diedit)
                    </span>
                    <button
                      type="button"
                      disabled={loading}
                      onClick={() => runGeneration('palette', useDemoMode)}
                      className="text-[11px] text-[#A67C3D] hover:underline inline-flex items-center gap-1"
                    >
                      <RefreshCw className={`w-3 h-3 ${regenTarget === 'palette' ? 'animate-spin' : ''}`} />
                      Buat Ulang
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

                {/* Typography & Template Recommendation */}
                <div className="pt-3 border-t border-[#EFE7DA] text-xs space-y-1.5">
                  <div className="flex items-center justify-between">
                    <span className="font-semibold text-[#24201C]">Tipografi &amp; Rekomendasi Template</span>
                    <button
                      type="button"
                      disabled={loading}
                      onClick={() => runGeneration('typography', useDemoMode)}
                      className="text-[11px] text-[#A67C3D] hover:underline inline-flex items-center gap-1"
                    >
                      <RefreshCw className={`w-3 h-3 ${regenTarget === 'typography' ? 'animate-spin' : ''}`} />
                      Buat Ulang
                    </button>
                  </div>
                  <div className="space-y-2">
                    {freshMode ? (
                      <>
                        <label className="block text-[11px] text-[#756B61]">
                          Ornamen Vektor Fresh (tanpa aset gambar template lama):
                        </label>
                        <select
                          value={result.decorative.ornament}
                          onChange={(e) =>
                            setResult({
                              ...result,
                              decorative: {
                                ...result.decorative,
                                ornament: e.target.value as AiDesignResult['decorative']['ornament'],
                              },
                            })
                          }
                          className="w-full px-3 py-2 rounded-xl border border-[#E4D9C7] bg-white text-xs font-medium text-[#24201C]"
                        >
                          <option value="white-roses">Bunga Mawar Halus</option>
                          <option value="garden-butterfly">Taman Bunga &amp; Kupu-kupu</option>
                          <option value="botanical-petals">Botani &amp; Kelopak Jatuh</option>
                          <option value="gold-filigree">Filigri Emas Klasik</option>
                          <option value="minimal-line">Garis Minimalis</option>
                          <option value="blush-petals">Kelopak Sakura Blush</option>
                          <option value="rustic-wreath">Ranting Rustic</option>
                          <option value="olive-botanical">Daun Zaitun Botani</option>
                          <option value="batik-corner">Sudut Batik Keraton</option>
                          <option value="islamic-arch">Lengkung Mihrab Islami</option>
                          <option value="editorial-rule">Garis Editorial Majalah</option>
                          <option value="songket-crest">Medali Songket</option>
                        </select>
                      </>
                    ) : (
                      <>
                        <label className="block text-[11px] text-[#756B61]">
                          Template Dasar (bisa diganti bebas untuk melihat variasi):
                        </label>
                        <select
                          value={result.recommendedTemplateId}
                          onChange={(e) =>
                            setResult({
                              ...result,
                              recommendedTemplateId: e.target.value,
                            })
                          }
                          className="w-full px-3 py-2 rounded-xl border border-[#E4D9C7] bg-white text-xs font-medium text-[#24201C]"
                        >
                          {templates.map((tpl) => (
                            <option key={tpl.id} value={tpl.id}>
                              {tpl.name}
                            </option>
                          ))}
                        </select>
                      </>
                    )}
                  </div>
                  <p className="text-[#595047]">
                    Judul: <strong>{result.typography.displayFont}</strong> · Isi:{' '}
                    <strong>{result.typography.bodyFont}</strong> · Animasi:{' '}
                    <strong>{result.animation}</strong>
                  </p>
                  <p className="text-[#756B61]">{result.typography.styleNote}</p>
                </div>

                {/* Fresh AI Custom Backdrop Generator (Cloudflare Flux) */}
                <div className="pt-3 border-t border-[#EFE7DA] text-xs space-y-2.5">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="font-semibold text-[#24201C] inline-flex items-center gap-1.5">
                      <ImagePlus className="w-3.5 h-3.5 text-[#A67C3D]" /> Latar Gambar Orisinal (Fresh AI)
                    </span>
                    <div className="flex items-center gap-2">
                      <select
                        value={imageOverlayTone}
                        onChange={(e) => setImageOverlayTone(e.target.value as 'light' | 'dark')}
                        className="px-2 py-1 rounded-lg border border-[#E4D9C7] bg-white text-[11px]"
                        aria-label="Nuansa kecerahan latar"
                      >
                        <option value="light">Latar Terang Pastel</option>
                        <option value="dark">Latar Gelap Mewah</option>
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
                          Aktif di Sampul, Pembukaan, Profil, Kisah &amp; Penutup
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

                  {!freshImage && !imageLoading && !imageError && (
                    <p className="text-[11px] text-[#756B61]">
                      {providerStatus?.imageGenerationAvailable
                        ? 'Klik “Buat Gambar Latar” untuk melukis ilustrasi latar baru yang benar-benar unik dan bukan berasal dari template lama.'
                        : 'Tambahkan minimal 1 pasang CLOUDFLARE_ACCOUNT_ID dan CLOUDFLARE_API_TOKEN di server agar AI dapat melukis gambar latar baru (Flux).'}
                    </p>
                  )}
                </div>

                {/* Editable Wording */}
                <div className="pt-3 border-t border-[#EFE7DA] text-xs space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="font-semibold text-[#24201C]">Saran Kalimat Undangan (Dapat Diedit)</span>
                    <button
                      type="button"
                      disabled={loading}
                      onClick={() => runGeneration('wording', useDemoMode)}
                      className="text-[11px] text-[#A67C3D] hover:underline inline-flex items-center gap-1"
                    >
                      <RefreshCw className={`w-3 h-3 ${regenTarget === 'wording' ? 'animate-spin' : ''}`} />
                      Buat Ulang
                    </button>
                  </div>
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
                </div>

                {/* Explicit Approval & Apply Controls */}
                <div className="pt-3 border-t border-[#EFE7DA] space-y-3">
                  <label className="flex items-start gap-2 text-xs text-[#595047] cursor-pointer">
                    <input
                      type="checkbox"
                      checked={includeWordingOnApply}
                      onChange={(e) => setIncludeWordingOnApply(e.target.checked)}
                      className="mt-0.5"
                    />
                    <span>
                      Terapkan juga kutipan pembuka &amp; kata-kata hasil AI (nama mempelai, tanggal, dan lokasi tidak akan diubah).
                    </span>
                  </label>

                  <button
                    type="button"
                    disabled={applying || !activeInvitation}
                    onClick={() => setConfirmApplyOpen(true)}
                    className="w-full py-2.5 px-4 rounded-xl bg-[#1E1B18] hover:bg-[#322D28] text-white text-xs font-semibold inline-flex items-center justify-center gap-2 disabled:opacity-50"
                  >
                    {appliedSuccess ? <Check className="w-4 h-4 text-emerald-400" /> : <Sparkles className="w-4 h-4 text-[#DFBA74]" />}
                    <span>
                      {applying
                        ? 'Menerapkan Gaya...'
                        : appliedSuccess
                          ? 'Berhasil Diterapkan ke Undangan Aktif!'
                          : `Terapkan Gaya AI ke "${activeInvitation?.title || 'Undangan'}"`}
                    </span>
                  </button>
                </div>
              </div>

              {/* Live Phone Preview of AI Result */}
              <div className="lg:col-span-5 flex justify-center">
                <div className="w-full max-w-[300px] bg-[#1E1B18] rounded-[34px] p-2.5 border-4 border-[#322D27] shadow-lg">
                  <div className="h-[520px] rounded-[24px] overflow-y-auto bg-[#FAF7F2]">
                    {previewInv && (
                      <InvitationRenderer
                        invitation={previewInv}
                        template={previewTemplate}
                        guestName="Ahmad Fauzi"
                        mode="preview"
                      />
                    )}
                  </div>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>

      <ConfirmDialog
        open={confirmApplyOpen}
        title="Terapkan Gaya Desain AI?"
        description={`Palet warna, tipografi, ornamen, dan animasi dari hasil AI${freshImage ? ' beserta gambar latar orisinal baru' : ''} akan diterapkan ke undangan "${activeInvitation?.title || 'Undangan Aktif'}"${includeWordingOnApply ? ' dan kutipan pembuka' : ''}.`}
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
