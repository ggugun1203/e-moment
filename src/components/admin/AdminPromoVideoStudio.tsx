import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowDown,
  ArrowUp,
  Check,
  Copy,
  Download,
  Film,
  Maximize2,
  Minimize2,
  Pause,
  Play,
  RotateCcw,
  Search,
  ShoppingBag,
  Square,
  Video,
  X,
} from 'lucide-react';
import { InvitationDoc, PlatformSettingDoc, TemplateConfig } from '../../types';
import { DEFAULT_INVITATION_SECTIONS, createDefaultInvitationContent } from '../../data/defaultData';
import { TEMPLATE_CATEGORY_LABELS } from '../../data/templateRegistry';
import { InvitationRenderer } from '../invitation/InvitationRenderer';
import { CAROUSEL_TEMPLATE_IDS } from '../../lib/carouselThemes';
import { AdminMarketplaceKitModule } from './AdminMarketplaceKitModule';

type StageAspect = '9:16' | '4:5' | '16:9';
type BackdropPresetId = 'obsidian' | 'ivory' | 'sage' | 'blush';
type ShowcasePhase = 'idle' | 'cover' | 'scroll' | 'hold' | 'done';
type StudioModeTab = 'video' | 'marketplace_kit';

const BACKDROPS: Record<
  BackdropPresetId,
  {
    label: string;
    bg: string;
    text: string;
    muted: string;
    accent: string;
    frameBorder: string;
    chipBg: string;
  }
> = {
  obsidian: {
    label: 'Obsidian Gold',
    bg: 'radial-gradient(circle at 50% 18%, rgba(198,156,93,0.22) 0%, #171412 58%, #0E0C0A 100%)',
    text: '#FAF5EC',
    muted: '#C2B7A8',
    accent: '#DFBA74',
    frameBorder: '#2D2722',
    chipBg: 'rgba(255,255,255,0.08)',
  },
  ivory: {
    label: 'Ivory Linen',
    bg: 'radial-gradient(circle at 50% 16%, #FFFDF9 0%, #F4ECE0 62%, #E8DDCC 100%)',
    text: '#1E1B18',
    muted: '#6B6156',
    accent: '#9A7136',
    frameBorder: '#1E1B18',
    chipBg: 'rgba(30,27,24,0.06)',
  },
  sage: {
    label: 'Sage Mist',
    bg: 'radial-gradient(circle at 50% 20%, #EDF2EB 0%, #D9E4D6 58%, #C4D2BF 100%)',
    text: '#1E2A20',
    muted: '#4E5D50',
    accent: '#4F6D52',
    frameBorder: '#233025',
    chipBg: 'rgba(30,42,32,0.08)',
  },
  blush: {
    label: 'Blush Rose',
    bg: 'radial-gradient(circle at 50% 20%, #FDF4F2 0%, #F4DFDC 60%, #E7C8C4 100%)',
    text: '#382224',
    muted: '#735356',
    accent: '#A15B62',
    frameBorder: '#3B2326',
    chipBg: 'rgba(56,34,36,0.07)',
  },
};

const NEW_REF_IDS = [
  'tpl-heritage-batak-crimson',
  'tpl-botanical-sage-watercolor',
  'tpl-luxury-noir-aysha',
  'tpl-islamic-golden-lantern',
  'tpl-cultural-phinisi-blush',
];

const MISTY_IDS = [
  'tpl-misty-sage-highland',
  'tpl-sakura-mist-garden',
  'tpl-azure-hydrangea-mist',
  'tpl-lavender-valley-mist',
];

const MISTY_NEW_IDS = [
  'tpl-amber-autumn-highland',
  'tpl-terracotta-oasis-mist',
  'tpl-emerald-tea-terrace',
  'tpl-glacier-mint-fjord',
  'tpl-twilight-plum-alpine',
];

const STAGE_SIZE_CLASSES: Record<StageAspect, string> = {
  '9:16': 'w-[340px] sm:w-[360px] aspect-[9/16]',
  '4:5': 'w-[360px] sm:w-[400px] aspect-[4/5]',
  '16:9': 'w-full max-w-[820px] aspect-[16/9]',
};

const FULLSCREEN_STAGE_CLASSES: Record<StageAspect, string> = {
  '9:16': 'h-[96vh] max-h-[920px] aspect-[9/16] max-w-[94vw]',
  '4:5': 'h-[92vh] max-h-[880px] aspect-[4/5] max-w-[94vw]',
  '16:9': 'w-[94vw] max-w-[1280px] aspect-[16/9] max-h-[92vh]',
};

function supportsDisplayCapture(): boolean {
  return (
    typeof window !== 'undefined' &&
    typeof navigator !== 'undefined' &&
    Boolean(navigator.mediaDevices && navigator.mediaDevices.getDisplayMedia) &&
    typeof MediaRecorder !== 'undefined'
  );
}

interface CropTargetApi {
  fromElement?: (el: Element) => Promise<unknown>;
}

export const AdminPromoVideoStudio: React.FC<{
  templates: TemplateConfig[];
  platformSettings: PlatformSettingDoc;
}> = ({ templates, platformSettings }) => {
  const [studioMode, setStudioMode] = useState<StudioModeTab>('video');
  const defaultSelected = useMemo(() => {
    const found = NEW_REF_IDS.filter((id) => templates.some((t) => t.id === id));
    return found.length >= 2 ? found.slice(0, 3) : templates.slice(0, 3).map((t) => t.id);
  }, [templates]);

  const [selectedIds, setSelectedIds] = useState<string[]>(defaultSelected);
  const [search, setSearch] = useState('');
  const [groomName, setGroomName] = useState('Rizky');
  const [brideName, setBrideName] = useState('Sinta');
  const [guestLabel, setGuestLabel] = useState('Keluarga & Sahabat');
  const [promoHeadline, setPromoHeadline] = useState('Koleksi Tema Undangan Digital');
  const [ctaText, setCtaText] = useState('Buat gratis sekarang di');
  const [aspect, setAspect] = useState<StageAspect>('9:16');
  const [backdrop, setBackdrop] = useState<BackdropPresetId>('obsidian');
  const [coverSec, setCoverSec] = useState(3);
  const [scrollSec, setScrollSec] = useState(15);
  const [holdSec, setHoldSec] = useState(2);
  const [showOverlayLabels, setShowOverlayLabels] = useState(true);
  const [showCtaBar, setShowCtaBar] = useState(true);
  const [loopPlayback, setLoopPlayback] = useState(false);

  // Playback state
  const [isPlaying, setIsPlaying] = useState(false);
  const [isFullscreenStage, setIsFullscreenStage] = useState(false);
  const [activeIdx, setActiveIdx] = useState(0);
  const [phase, setPhase] = useState<ShowcasePhase>('idle');
  const [scrollProgress, setScrollProgress] = useState(0);
  const [runToken, setRunToken] = useState(0);

  // Recording state
  const [isRecording, setIsRecording] = useState(false);
  const [recordingUrl, setRecordingUrl] = useState<string | null>(null);
  const [recordingExt, setRecordingExt] = useState<'webm' | 'mp4'>('webm');
  const [notice, setNotice] = useState<{ type: 'info' | 'success' | 'error'; text: string } | null>(null);
  const [copiedCaption, setCopiedCaption] = useState(false);

  const stageRef = useRef<HTMLDivElement | null>(null);
  const scrollContainerRef = useRef<HTMLDivElement | null>(null);
  const recorderRef = useRef<MediaRecorder | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const chunksRef = useRef<Blob[]>([]);
  const rafRef = useRef<number | null>(null);
  const timerRef = useRef<number | null>(null);

  const selectedTemplates = useMemo(
    () =>
      selectedIds
        .map((id) => templates.find((t) => t.id === id))
        .filter((t): t is TemplateConfig => Boolean(t)),
    [selectedIds, templates]
  );

  const filteredTemplates = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return templates;
    return templates.filter(
      (t) =>
        t.name.toLowerCase().includes(q) ||
        t.category.toLowerCase().includes(q) ||
        (TEMPLATE_CATEGORY_LABELS[t.category] || '').toLowerCase().includes(q)
    );
  }, [templates, search]);

  const currentTemplate = selectedTemplates[activeIdx] || selectedTemplates[0] || templates[0];
  const palette = BACKDROPS[backdrop];
  const siteDomain = (platformSettings.baseDomain || 'e-moment.web.id')
    .replace(/^https?:\/\//i, '')
    .replace(/\/+$/, '');

  const demoInvitation: InvitationDoc = useMemo(
    () => ({
      id: 'admin-promo-studio',
      ownerId: 'admin',
      slug: 'rizky-sinta',
      title: `${groomName || 'Rizky'} & ${brideName || 'Sinta'}`,
      templateId: currentTemplate?.id || 'tpl-classic-ivory',
      isPublished: true,
      content: createDefaultInvitationContent(
        groomName.trim() || 'Rizky',
        brideName.trim() || 'Sinta'
      ),
      styleOverrides: {},
      sections: DEFAULT_INVITATION_SECTIONS,
      music: {
        enabled: false,
        trackTitle: 'Clair de Lune',
        artist: 'e-Moment',
        autoplayOnOpen: false,
      },
      viewCount: 0,
    }),
    [groomName, brideName, currentTemplate?.id]
  );

  const clearTimers = useCallback(() => {
    if (rafRef.current !== null) {
      window.cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
    }
    if (timerRef.current !== null) {
      window.clearTimeout(timerRef.current);
      timerRef.current = null;
    }
  }, []);

  const stopRecording = useCallback(() => {
    if (recorderRef.current && recorderRef.current.state !== 'inactive') {
      recorderRef.current.stop();
    }
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((tr) => tr.stop());
      streamRef.current = null;
    }
    setIsRecording(false);
  }, []);

  useEffect(() => {
    return () => {
      clearTimers();
      stopRecording();
    };
  }, [clearTimers, stopRecording]);

  useEffect(() => {
    return () => {
      if (recordingUrl) URL.revokeObjectURL(recordingUrl);
    };
  }, [recordingUrl]);

  // Auto-showcase state machine
  useEffect(() => {
    if (!isPlaying || selectedTemplates.length === 0) return;

    clearTimers();

    if (phase === 'cover') {
      if (scrollContainerRef.current) {
        scrollContainerRef.current.scrollTop = 0;
      }
      setScrollProgress(0);
      timerRef.current = window.setTimeout(() => {
        setPhase('scroll');
      }, Math.max(800, coverSec * 1000));
      return clearTimers;
    }

    if (phase === 'scroll') {
      const container = scrollContainerRef.current;
      const resumeProgress = scrollProgress > 0 && scrollProgress < 1 ? scrollProgress : 0;
      if (container && resumeProgress === 0) {
        container.scrollTop = 0;
      }

      // Small delay so newly opened invitation content mounts & measures full scrollHeight
      timerRef.current = window.setTimeout(() => {
        const el = scrollContainerRef.current;
        if (!el) {
          setPhase('hold');
          return;
        }
        const totalMs = Math.max(2500, scrollSec * 1000);
        const startTime = performance.now() - resumeProgress * totalMs;

        // Cinematic smooth-in, steady cruise, smooth-out easing (better for 30s–60s reading pace)
        const smoothCruiseEase = (t: number) => {
          const ramp = 0.14;
          if (t < ramp) {
            return (t * t) / (2 * ramp * (1 - ramp));
          }
          if (t <= 1 - ramp) {
            return (t - ramp / 2) / (1 - ramp);
          }
          const u = 1 - t;
          return 1 - (u * u) / (2 * ramp * (1 - ramp));
        };

        const step = (now: number) => {
          const elapsed = now - startTime;
          const rawT = Math.min(1, elapsed / totalMs);
          const eased = smoothCruiseEase(rawT);
          const maxScroll = Math.max(0, el.scrollHeight - el.clientHeight);
          el.scrollTop = eased * maxScroll;
          setScrollProgress(rawT);

          if (rawT < 1) {
            rafRef.current = window.requestAnimationFrame(step);
          } else {
            setPhase('hold');
          }
        };
        rafRef.current = window.requestAnimationFrame(step);
      }, resumeProgress > 0 ? 60 : 380);
      return clearTimers;
    }

    if (phase === 'hold') {
      timerRef.current = window.setTimeout(() => {
        const nextIdx = activeIdx + 1;
        if (nextIdx < selectedTemplates.length) {
          setActiveIdx(nextIdx);
          setPhase('cover');
        } else if (loopPlayback) {
          setActiveIdx(0);
          setRunToken((n) => n + 1);
          setPhase('cover');
        } else {
          setIsPlaying(false);
          setPhase('done');
          if (isRecording) {
            window.setTimeout(() => stopRecording(), 350);
          }
        }
      }, Math.max(600, holdSec * 1000));
      return clearTimers;
    }

    return clearTimers;
  }, [
    isPlaying,
    phase,
    activeIdx,
    selectedTemplates.length,
    coverSec,
    scrollSec,
    holdSec,
    loopPlayback,
    isRecording,
    clearTimers,
    stopRecording,
  ]);

  const handleStartShowcase = (openFullscreen = false, restart = true) => {
    if (selectedTemplates.length === 0) {
      setNotice({ type: 'error', text: 'Pilih minimal 1 template terlebih dahulu.' });
      return;
    }
    setNotice(null);
    if (restart || phase === 'idle' || phase === 'done') {
      setActiveIdx(0);
      setScrollProgress(0);
      setRunToken((n) => n + 1);
      setPhase('cover');
    }
    setIsPlaying(true);
    if (openFullscreen) {
      setIsFullscreenStage(true);
    }
  };

  const applyTargetTotalDuration = (targetTotalSec: number) => {
    const count = Math.max(1, selectedTemplates.length);
    const perTemplate = targetTotalSec / count;
    const nextCover = Math.min(8, Math.max(1.5, Math.round(perTemplate * 0.16 * 2) / 2));
    const nextHold = Math.min(5, Math.max(1, Math.round(perTemplate * 0.1 * 2) / 2));
    const nextScroll = Math.min(60, Math.max(4, Math.round((perTemplate - nextCover - nextHold) * 2) / 2));
    setCoverSec(nextCover);
    setHoldSec(nextHold);
    setScrollSec(nextScroll);
  };

  const handleStopShowcase = () => {
    clearTimers();
    setIsPlaying(false);
    setPhase('idle');
    setScrollProgress(0);
    if (scrollContainerRef.current) {
      scrollContainerRef.current.scrollTop = 0;
    }
  };

  const handleStartRecording = async () => {
    if (selectedTemplates.length === 0) {
      setNotice({ type: 'error', text: 'Pilih minimal 1 template terlebih dahulu.' });
      return;
    }
    if (!supportsDisplayCapture()) {
      setNotice({
        type: 'info',
        text: 'Browser ini belum mendukung perekaman layar langsung. Gunakan tombol "Panggung Layar Penuh" lalu rekam dengan perekam layar HP/laptop Anda.',
      });
      return;
    }

    try {
      setNotice(null);
      if (recordingUrl) {
        URL.revokeObjectURL(recordingUrl);
        setRecordingUrl(null);
      }

      setIsFullscreenStage(true);
      await new Promise((r) => window.setTimeout(r, 180));

      const stream = await navigator.mediaDevices.getDisplayMedia({
        video: { frameRate: { ideal: 30, max: 60 } },
        audio: false,
      });
      streamRef.current = stream;

      // Attempt Chromium Region Capture to crop neatly to the 9:16/4:5/16:9 stage
      const videoTrack = stream.getVideoTracks()[0];
      const cropApi = (window as unknown as { CropTarget?: CropTargetApi }).CropTarget;
      if (
        stageRef.current &&
        cropApi?.fromElement &&
        videoTrack &&
        'cropTo' in videoTrack &&
        typeof (videoTrack as unknown as { cropTo: (t: unknown) => Promise<void> }).cropTo === 'function'
      ) {
        try {
          const target = await cropApi.fromElement(stageRef.current);
          await (videoTrack as unknown as { cropTo: (t: unknown) => Promise<void> }).cropTo(target);
        } catch {
          // Proceed with full selected tab capture if cropping is unsupported
        }
      }

      const preferredTypes = [
        { mime: 'video/mp4;codecs=avc1', ext: 'mp4' as const },
        { mime: 'video/webm;codecs=vp9', ext: 'webm' as const },
        { mime: 'video/webm;codecs=vp8', ext: 'webm' as const },
        { mime: 'video/webm', ext: 'webm' as const },
      ];
      const chosen = preferredTypes.find((t) => MediaRecorder.isTypeSupported(t.mime));
      const recorder = chosen
        ? new MediaRecorder(stream, { mimeType: chosen.mime, videoBitsPerSecond: 4_500_000 })
        : new MediaRecorder(stream);

      setRecordingExt(chosen?.ext || 'webm');
      chunksRef.current = [];
      recorder.ondataavailable = (ev) => {
        if (ev.data && ev.data.size > 0) chunksRef.current.push(ev.data);
      };
      recorder.onstop = () => {
        const blob = new Blob(chunksRef.current, { type: chosen?.mime || 'video/webm' });
        const url = URL.createObjectURL(blob);
        setRecordingUrl(url);
        setIsRecording(false);
        setNotice({
          type: 'success',
          text: 'Rekaman selesai! Klik tombol "Unduh Video" untuk menyimpan file dan mengeditnya di CapCut atau langsung diunggah.',
        });
      };

      videoTrack.onended = () => {
        stopRecording();
        handleStopShowcase();
      };

      recorderRef.current = recorder;
      recorder.start(500);
      setIsRecording(true);
      handleStartShowcase(true, true);
    } catch {
      stopRecording();
      setIsFullscreenStage(false);
      setNotice({
        type: 'info',
        text: 'Perekaman dibatalkan. Anda tetap bisa menekan "Panggung Layar Penuh" dan merekam layar secara manual.',
      });
    }
  };

  const toggleTemplate = (id: string) => {
    setSelectedIds((prev) => {
      if (prev.includes(id)) return prev.filter((item) => item !== id);
      if (prev.length >= 8) {
        setNotice({ type: 'info', text: 'Maksimal 8 template dalam satu video showcase.' });
        return prev;
      }
      return [...prev, id];
    });
  };

  const moveTemplate = (idx: number, dir: -1 | 1) => {
    setSelectedIds((prev) => {
      const target = idx + dir;
      if (target < 0 || target >= prev.length) return prev;
      const copy = [...prev];
      const [item] = copy.splice(idx, 1);
      copy.splice(target, 0, item);
      return copy;
    });
  };

  const handleDownloadRecording = () => {
    if (!recordingUrl) return;
    const a = document.createElement('a');
    a.href = recordingUrl;
    a.download = `emoment-promo-${selectedTemplates.length}-tema.${recordingExt}`;
    a.click();
  };

  const handleCopyCaption = async () => {
    const names = selectedTemplates.map((t, i) => `${i + 1}. ${t.name}`).join('\n');
    const caption = `✨ ${promoHeadline} — ${siteDomain}\n\nLihat ${selectedTemplates.length} inspirasi tema undangan pernikahan digital elegan:\n${names}\n\n✅ Gratis coba langsung & edit dari HP\n✅ RSVP real-time & link nama tamu otomatis\n✅ Musik latar + animasi halus\n\nBuat undanganmu sekarang di https://${siteDomain}\n#undangandigital #undanganpernikahan #emoment #weddinginvitation`;
    try {
      await navigator.clipboard.writeText(caption);
      setCopiedCaption(true);
      window.setTimeout(() => setCopiedCaption(false), 2200);
    } catch {
      setNotice({ type: 'error', text: 'Gagal menyalin caption secara otomatis.' });
    }
  };

  const isOpenedView = phase === 'scroll' || phase === 'hold';
  const perTemplateSec = coverSec + scrollSec + holdSec;
  const totalDurationSec = Math.round(selectedTemplates.length * perTemplateSec);
  const formattedTotalDuration =
    totalDurationSec >= 60
      ? `${Math.floor(totalDurationSec / 60)} menit${totalDurationSec % 60 > 0 ? ` ${totalDurationSec % 60} detik` : ''}`
      : `${totalDurationSec} detik`;

  const renderShowcaseStage = (fullscreen: boolean) => (
    <div
      ref={stageRef}
      className={`relative overflow-hidden flex flex-col items-center justify-between transition-all ${
        fullscreen
          ? `${FULLSCREEN_STAGE_CLASSES[aspect]} rounded-2xl shadow-2xl`
          : `${STAGE_SIZE_CLASSES[aspect]} rounded-3xl border border-[#DFC9A4]/60 shadow-xl`
      }`}
      style={{
        background: palette.bg,
        padding: aspect === '16:9' ? '18px 24px' : '16px 14px',
      }}
    >
      {/* Top Overlay Header */}
      {showOverlayLabels && (
        <div className="w-full flex items-center justify-between gap-2 shrink-0 z-20">
          <div className="min-w-0">
            <p
              className="text-[10px] font-semibold uppercase tracking-[0.2em] truncate"
              style={{ color: palette.accent }}
            >
              {promoHeadline || 'Review Tema e-Moment'}
            </p>
            <p
              className="font-serif text-sm sm:text-base font-semibold truncate leading-tight"
              style={{ color: palette.text }}
            >
              {currentTemplate?.name}
            </p>
          </div>
          <div
            className="px-2.5 py-1 rounded-lg text-[10px] font-mono font-semibold shrink-0 tabular-nums"
            style={{ backgroundColor: palette.chipBg, color: palette.text }}
          >
            {String(activeIdx + 1).padStart(2, '0')} / {String(selectedTemplates.length).padStart(2, '0')}
          </div>
        </div>
      )}

      {/* Real Live Invitation Frame */}
      <div
        className={`relative flex-1 min-h-0 w-full flex items-center justify-center ${
          showOverlayLabels || showCtaBar ? 'my-2.5' : ''
        }`}
      >
        <div
          className={`relative h-full bg-white shadow-2xl overflow-hidden flex flex-col ${
            aspect === '16:9'
              ? 'w-full max-w-[300px] sm:max-w-[320px] rounded-[24px] border-[5px]'
              : 'w-full max-w-full rounded-[26px] border-[5px]'
          }`}
          style={{ borderColor: palette.frameBorder }}
        >
          <div
            ref={scrollContainerRef}
            className="flex-1 min-h-0 w-full overflow-y-auto overflow-x-hidden scrollbar-none"
          >
            {currentTemplate && (
              <InvitationRenderer
                key={`${currentTemplate.id}-${runToken}-${isOpenedView ? 'open' : 'cover'}`}
                invitation={demoInvitation}
                template={currentTemplate}
                guestName={guestLabel || 'Keluarga & Sahabat'}
                mode="preview"
                startOpened={isOpenedView}
              />
            )}
          </div>
        </div>
      </div>

      {/* Bottom CTA Bar */}
      {showCtaBar && (
        <div className="w-full shrink-0 z-20 flex flex-col items-center gap-1 text-center">
          <p className="text-[10px] tracking-wide" style={{ color: palette.muted }}>
            {ctaText} <strong style={{ color: palette.accent }}>{siteDomain}</strong>
          </p>
          {currentTemplate && (
            <p className="text-[9px] uppercase tracking-[0.18em]" style={{ color: palette.muted }}>
              {TEMPLATE_CATEGORY_LABELS[currentTemplate.category] || currentTemplate.category} ·{' '}
              {currentTemplate.isPremium ? 'Tema Premium' : 'Tema Gratis'}
            </p>
          )}
        </div>
      )}

      {/* Subtle Bottom Progress Line while playing inline (hidden when recording clean fullscreen) */}
      {!fullscreen && isPlaying && (
        <div className="absolute inset-x-0 bottom-0 h-1 bg-black/20">
          <div
            className="h-full transition-all duration-100"
            style={{
              backgroundColor: palette.accent,
              width: `${
                phase === 'cover'
                  ? 12
                  : phase === 'scroll'
                    ? 12 + scrollProgress * 82
                    : 100
              }%`,
            }}
          />
        </div>
      )}
    </div>
  );

  const handleSwitchStudioMode = (nextMode: StudioModeTab) => {
    if (nextMode === studioMode) return;
    if (nextMode !== 'video') {
      if (isRecording) stopRecording();
      handleStopShowcase();
      setIsFullscreenStage(false);
    }
    setStudioMode(nextMode);
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="font-serif text-2xl font-semibold text-[#24201C] flex items-center gap-2">
            <Film className="w-6 h-6 text-[#A67C3D]" /> Studio Iklan &amp; Kit Pemasaran
          </h1>
          <p className="text-sm text-[#756B61] mt-0.5">
            Rekam video Reels/TikTok otomatis atau siapkan paket file iklan &amp; foto produk Shopee/Tokopedia per template.
          </p>
        </div>
        {studioMode === 'video' && (
          <button
            type="button"
            onClick={handleCopyCaption}
            disabled={selectedTemplates.length === 0}
            className="px-4 py-2 rounded-xl border border-[#E4D9C7] bg-[#FFFDF9] hover:border-[#B8894A] text-xs font-semibold text-[#24201C] inline-flex items-center gap-1.5 disabled:opacity-50"
          >
            {copiedCaption ? <Check className="w-3.5 h-3.5 text-[#1F7A4D]" /> : <Copy className="w-3.5 h-3.5 text-[#A67C3D]" />}
            <span>{copiedCaption ? 'Caption Tersalin!' : 'Salin Caption Promo'}</span>
          </button>
        )}
      </div>

      {/* Mode Switcher */}
      <div className="flex flex-wrap gap-2 p-1.5 rounded-2xl bg-[#F2ECE2] border border-[#E4D9C7] w-fit">
        <button
          type="button"
          onClick={() => handleSwitchStudioMode('video')}
          className={`px-4 py-2 rounded-xl text-xs font-semibold inline-flex items-center gap-2 transition-colors ${
            studioMode === 'video'
              ? 'bg-[#1E1B18] text-[#DFBA74] shadow-xs'
              : 'text-[#595047] hover:text-[#24201C]'
          }`}
        >
          <Film className="w-3.5 h-3.5" />
          <span>Video Promo (Reels / TikTok)</span>
        </button>
        <button
          type="button"
          onClick={() => handleSwitchStudioMode('marketplace_kit')}
          className={`px-4 py-2 rounded-xl text-xs font-semibold inline-flex items-center gap-2 transition-colors ${
            studioMode === 'marketplace_kit'
              ? 'bg-[#1E1B18] text-[#DFBA74] shadow-xs'
              : 'text-[#595047] hover:text-[#24201C]'
          }`}
        >
          <ShoppingBag className="w-3.5 h-3.5" />
          <span>Kit Shopee &amp; Tokopedia</span>
        </button>
      </div>

      {studioMode === 'marketplace_kit' ? (
        <AdminMarketplaceKitModule
          templates={templates}
          platformSettings={platformSettings}
        />
      ) : (
        <>
          {notice && (
        <div
          className={`px-4 py-3 rounded-xl text-xs border ${
            notice.type === 'error'
              ? 'bg-red-50 border-red-200 text-red-800'
              : notice.type === 'success'
                ? 'bg-emerald-50 border-emerald-200 text-emerald-800'
                : 'bg-[#FAF4E8] border-[#E6D6BC] text-[#594A33]'
          }`}
        >
          {notice.text}
        </div>
      )}

      {recordingUrl && (
        <div className="bg-[#1E1B18] text-[#FAF7F2] border border-[#3E352B] rounded-2xl p-4 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-9 h-9 rounded-xl bg-[#DFBA74]/15 text-[#DFBA74] flex items-center justify-center shrink-0">
              <Video className="w-4 h-4" />
            </div>
            <div className="min-w-0">
              <p className="text-xs font-semibold text-white">Video Rekaman Siap Diunduh</p>
              <p className="text-[11px] text-[#A89E92]">
                Format .{recordingExt.toUpperCase()} · {selectedTemplates.length} template showcase
              </p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={handleDownloadRecording}
              className="px-4 py-2 rounded-xl bg-[#DFBA74] hover:bg-[#CFA75E] text-[#1E1B18] text-xs font-semibold inline-flex items-center gap-1.5"
            >
              <Download className="w-3.5 h-3.5" /> Unduh Video
            </button>
            <button
              type="button"
              onClick={() => {
                URL.revokeObjectURL(recordingUrl);
                setRecordingUrl(null);
              }}
              className="p-2 rounded-xl border border-white/15 text-[#C8BEB2] hover:text-white"
              aria-label="Hapus hasil rekaman"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>
      )}

      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
        {/* LEFT CONTROLS */}
        <div className="xl:col-span-6 space-y-5">
          {/* Template Picker */}
          <div className="bg-[#FFFDF9] border border-[#EAE1D3] rounded-2xl p-5 space-y-3.5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="font-serif text-base font-semibold text-[#24201C]">
                1. Pilih Template ({selectedTemplates.length}/8)
              </h2>
              <div className="flex flex-wrap gap-1.5 text-[11px]">
                <button
                  type="button"
                  onClick={() =>
                    setSelectedIds(NEW_REF_IDS.filter((id) => templates.some((t) => t.id === id)))
                  }
                  className="px-2.5 py-1 rounded-lg bg-[#FAF3E6] border border-[#E6D6BC] text-[#8E652B] font-medium"
                >
                  5 Tema Baru
                </button>
                <button
                  type="button"
                  onClick={() =>
                    setSelectedIds(CAROUSEL_TEMPLATE_IDS.filter((id) => templates.some((t) => t.id === id)))
                  }
                  className="px-2.5 py-1 rounded-lg bg-[#FAF3E6] border border-[#E6D6BC] text-[#8E652B] font-medium"
                >
                  5 Carousel Baru
                </button>
                <button
                  type="button"
                  onClick={() =>
                    setSelectedIds(MISTY_NEW_IDS.filter((id) => templates.some((t) => t.id === id)))
                  }
                  className="px-2.5 py-1 rounded-lg bg-[#FAF3E6] border border-[#E6D6BC] text-[#8E652B] font-medium"
                >
                  5 Misty Baru
                </button>
                <button
                  type="button"
                  onClick={() =>
                    setSelectedIds(MISTY_IDS.filter((id) => templates.some((t) => t.id === id)))
                  }
                  className="px-2.5 py-1 rounded-lg bg-[#FAF3E6] border border-[#E6D6BC] text-[#8E652B] font-medium"
                >
                  Seri Botani
                </button>
                <button
                  type="button"
                  onClick={() => setSelectedIds([])}
                  className="px-2.5 py-1 rounded-lg border border-[#E4D9C7] text-[#6B6156]"
                >
                  Bersihkan
                </button>
              </div>
            </div>

            <div className="relative">
              <Search className="w-3.5 h-3.5 text-[#8C8073] absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Cari nama atau kategori tema..."
                className="w-full pl-9 pr-3 py-2 rounded-xl border border-[#E4D9C7] bg-white text-xs"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5 max-h-52 overflow-y-auto pr-1">
              {filteredTemplates.map((tpl) => {
                const isSelected = selectedIds.includes(tpl.id);
                const orderIdx = selectedIds.indexOf(tpl.id);
                return (
                  <button
                    key={tpl.id}
                    type="button"
                    onClick={() => toggleTemplate(tpl.id)}
                    className={`px-3 py-2 rounded-xl border text-left text-xs flex items-center justify-between gap-2 transition-colors ${
                      isSelected
                        ? 'bg-[#1E1B18] border-[#1E1B18] text-white'
                        : 'bg-white border-[#EAE1D3] text-[#24201C] hover:border-[#C69C5D]'
                    }`}
                  >
                    <div className="flex items-center gap-2 min-w-0">
                      <span
                        className="w-3 h-3 rounded-full shrink-0 border border-black/15"
                        style={{ backgroundColor: tpl.theme.primary }}
                      />
                      <span className="truncate font-medium">{tpl.name}</span>
                    </div>
                    {isSelected && (
                      <span className="text-[10px] font-mono text-[#DFBA74] shrink-0">
                        #{orderIdx + 1}
                      </span>
                    )}
                  </button>
                );
              })}
            </div>

            {/* Selected Queue Reorder */}
            {selectedTemplates.length > 0 && (
              <div className="pt-2 border-t border-[#EFE7DA] space-y-1.5">
                <p className="text-[11px] font-medium text-[#756B61]">
                  Urutan Tayang (Total ~{formattedTotalDuration}):
                </p>
                <div className="space-y-1 max-h-36 overflow-y-auto">
                  {selectedTemplates.map((tpl, idx) => (
                    <div
                      key={tpl.id}
                      className={`px-2.5 py-1.5 rounded-lg border text-xs flex items-center justify-between gap-2 ${
                        idx === activeIdx
                          ? 'bg-[#FAF3E6] border-[#DFC9A4]'
                          : 'bg-white border-[#EFE7DA]'
                      }`}
                    >
                      <button
                        type="button"
                        onClick={() => {
                          setActiveIdx(idx);
                          setPhase('idle');
                          setIsPlaying(false);
                        }}
                        className="flex items-center gap-2 min-w-0 flex-1 text-left"
                      >
                        <span className="font-mono text-[10px] text-[#A67C3D]">0{idx + 1}</span>
                        <span className="truncate font-medium text-[#24201C]">{tpl.name}</span>
                      </button>
                      <div className="flex items-center gap-1 shrink-0">
                        <button
                          type="button"
                          onClick={() => moveTemplate(idx, -1)}
                          disabled={idx === 0}
                          className="p-1 text-[#756B61] disabled:opacity-30"
                          aria-label="Geser ke atas"
                        >
                          <ArrowUp className="w-3 h-3" />
                        </button>
                        <button
                          type="button"
                          onClick={() => moveTemplate(idx, 1)}
                          disabled={idx === selectedTemplates.length - 1}
                          className="p-1 text-[#756B61] disabled:opacity-30"
                          aria-label="Geser ke bawah"
                        >
                          <ArrowDown className="w-3 h-3" />
                        </button>
                        <button
                          type="button"
                          onClick={() => toggleTemplate(tpl.id)}
                          className="p-1 text-red-600"
                          aria-label="Hapus dari daftar"
                        >
                          <X className="w-3 h-3" />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>

          {/* Demo Data & Overlay Text */}
          <div className="bg-[#FFFDF9] border border-[#EAE1D3] rounded-2xl p-5 space-y-3.5 text-xs">
            <h2 className="font-serif text-base font-semibold text-[#24201C]">
              2. Data Contoh &amp; Teks Promo
            </h2>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div>
                <label className="block font-medium text-[#595047] mb-1">Mempelai Pria</label>
                <input
                  type="text"
                  value={groomName}
                  onChange={(e) => setGroomName(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl border border-[#E4D9C7] bg-white"
                />
              </div>
              <div>
                <label className="block font-medium text-[#595047] mb-1">Mempelai Wanita</label>
                <input
                  type="text"
                  value={brideName}
                  onChange={(e) => setBrideName(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl border border-[#E4D9C7] bg-white"
                />
              </div>
              <div>
                <label className="block font-medium text-[#595047] mb-1">Sapaan Tamu</label>
                <input
                  type="text"
                  value={guestLabel}
                  onChange={(e) => setGuestLabel(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl border border-[#E4D9C7] bg-white"
                />
              </div>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block font-medium text-[#595047] mb-1">Judul Hook Atas</label>
                <input
                  type="text"
                  value={promoHeadline}
                  onChange={(e) => setPromoHeadline(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl border border-[#E4D9C7] bg-white"
                />
              </div>
              <div>
                <label className="block font-medium text-[#595047] mb-1">Teks Ajakan Bawah</label>
                <input
                  type="text"
                  value={ctaText}
                  onChange={(e) => setCtaText(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl border border-[#E4D9C7] bg-white"
                />
              </div>
            </div>
          </div>

          {/* Timing, Format & Backdrop */}
          <div className="bg-[#FFFDF9] border border-[#EAE1D3] rounded-2xl p-5 space-y-4 text-xs">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="font-serif text-base font-semibold text-[#24201C]">
                3. Format Video &amp; Durasi
              </h2>
              <span
                className={`text-[11px] font-semibold tabular-nums ${
                  totalDurationSec > 60 ? 'text-amber-700' : 'text-[#8E652B]'
                }`}
              >
                Total: {formattedTotalDuration}
              </span>
            </div>

            <div className="grid grid-cols-3 gap-2">
              {(['9:16', '4:5', '16:9'] as StageAspect[]).map((fmt) => (
                <button
                  key={fmt}
                  type="button"
                  onClick={() => setAspect(fmt)}
                  className={`py-2 px-3 rounded-xl border font-semibold transition-colors ${
                    aspect === fmt
                      ? 'bg-[#1E1B18] border-[#1E1B18] text-[#DFBA74]'
                      : 'bg-white border-[#E4D9C7] text-[#595047]'
                  }`}
                >
                  {fmt === '9:16' ? '9:16 Reels' : fmt === '4:5' ? '4:5 Feed' : '16:9 Wide'}
                </button>
              ))}
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
              {(Object.keys(BACKDROPS) as BackdropPresetId[]).map((id) => (
                <button
                  key={id}
                  type="button"
                  onClick={() => setBackdrop(id)}
                  className={`py-2 px-2.5 rounded-xl border text-[11px] font-medium transition-colors ${
                    backdrop === id
                      ? 'border-[#B8894A] bg-[#FAF3E6] text-[#24201C]'
                      : 'border-[#E4D9C7] bg-white text-[#6B6156]'
                  }`}
                >
                  {BACKDROPS[id].label}
                </button>
              ))}
            </div>

            {/* Quick Total Duration Presets (up to 1 minute max) */}
            <div className="rounded-xl border border-[#EFE7DA] bg-[#FAF7F2] p-3 space-y-2">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="text-[11px] font-medium text-[#595047]">
                  Preset Durasi Total ({selectedTemplates.length || 1} tema)
                </span>
                <span className="text-[11px] text-[#756B61] tabular-nums">
                  {perTemplateSec}d per tema
                </span>
              </div>
              <div className="grid grid-cols-4 gap-1.5">
                {[
                  { label: '20 Detik', sec: 20 },
                  { label: '30 Detik', sec: 30 },
                  { label: '45 Detik', sec: 45 },
                  { label: '1 Menit (Max)', sec: 60 },
                ].map((preset) => {
                  const isActivePreset = Math.abs(totalDurationSec - preset.sec) <= 1;
                  return (
                    <button
                      key={preset.sec}
                      type="button"
                      onClick={() => applyTargetTotalDuration(preset.sec)}
                      className={`py-1.5 px-2 rounded-lg border text-[11px] font-semibold transition-colors ${
                        isActivePreset
                          ? 'bg-[#1E1B18] border-[#1E1B18] text-[#DFBA74]'
                          : 'bg-white border-[#E4D9C7] text-[#595047] hover:border-[#B8894A]'
                      }`}
                    >
                      {preset.label}
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="grid grid-cols-3 gap-3">
              <div>
                <label className="block text-[#595047] font-medium mb-1">
                  Sampul ({coverSec}d)
                </label>
                <input
                  type="range"
                  min={1}
                  max={10}
                  step={0.5}
                  value={coverSec}
                  onChange={(e) => setCoverSec(Number(e.target.value))}
                  className="w-full accent-[#B8894A]"
                />
              </div>
              <div>
                <label className="block text-[#595047] font-medium mb-1">
                  Scroll ({scrollSec}d)
                </label>
                <input
                  type="range"
                  min={4}
                  max={60}
                  step={0.5}
                  value={scrollSec}
                  onChange={(e) => setScrollSec(Number(e.target.value))}
                  className="w-full accent-[#B8894A]"
                />
              </div>
              <div>
                <label className="block text-[#595047] font-medium mb-1">
                  Jeda Akhir ({holdSec}d)
                </label>
                <input
                  type="range"
                  min={0.5}
                  max={8}
                  step={0.5}
                  value={holdSec}
                  onChange={(e) => setHoldSec(Number(e.target.value))}
                  className="w-full accent-[#B8894A]"
                />
              </div>
            </div>

            {totalDurationSec > 60 && (
              <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-amber-200 bg-amber-50 px-3 py-2 text-[11px] text-amber-900">
                <span>Total durasi saat ini {formattedTotalDuration} (di atas batas 1 menit).</span>
                <button
                  type="button"
                  onClick={() => applyTargetTotalDuration(60)}
                  className="font-semibold underline hover:text-amber-950"
                >
                  Sesuaikan ke 1 Menit
                </button>
              </div>
            )}

            <div className="flex flex-wrap gap-4 pt-1 text-[#4C443C]">
              <label className="inline-flex items-center gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={showOverlayLabels}
                  onChange={(e) => setShowOverlayLabels(e.target.checked)}
                  className="accent-[#B8894A]"
                />
                <span>Label Judul Tema</span>
              </label>
              <label className="inline-flex items-center gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={showCtaBar}
                  onChange={(e) => setShowCtaBar(e.target.checked)}
                  className="accent-[#B8894A]"
                />
                <span>CTA Domain Bawah</span>
              </label>
              <label className="inline-flex items-center gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={loopPlayback}
                  onChange={(e) => setLoopPlayback(e.target.checked)}
                  className="accent-[#B8894A]"
                />
                <span>Putar Ulang Otomatis</span>
              </label>
            </div>
          </div>
        </div>

        {/* RIGHT LIVE STAGE & ACTIONS */}
        <div className="xl:col-span-6 flex flex-col items-center gap-4">
          <div className="w-full bg-[#FFFDF9] border border-[#EAE1D3] rounded-2xl p-4 flex flex-wrap items-center justify-between gap-2.5">
            <div className="flex flex-wrap items-center gap-2">
              {!isPlaying ? (
                <button
                  type="button"
                  onClick={() => handleStartShowcase(false, phase === 'idle' || phase === 'done')}
                  className="px-4 py-2 rounded-xl bg-[#1E1B18] hover:bg-[#322C27] text-white text-xs font-semibold inline-flex items-center gap-1.5"
                >
                  <Play className="w-3.5 h-3.5 text-[#DFBA74]" />
                  <span>{phase !== 'idle' && phase !== 'done' ? 'Lanjutkan' : 'Putar Preview'}</span>
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() => setIsPlaying(false)}
                  className="px-4 py-2 rounded-xl bg-[#B8894A] text-white text-xs font-semibold inline-flex items-center gap-1.5"
                >
                  <Pause className="w-3.5 h-3.5" /> Jeda
                </button>
              )}
              <button
                type="button"
                onClick={handleStopShowcase}
                className="px-3 py-2 rounded-xl border border-[#E4D9C7] text-xs font-medium text-[#595047] inline-flex items-center gap-1"
              >
                <RotateCcw className="w-3.5 h-3.5" /> Reset
              </button>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => handleStartShowcase(true, true)}
                className="px-3.5 py-2 rounded-xl border border-[#E4D9C7] bg-white hover:border-[#B8894A] text-xs font-semibold text-[#24201C] inline-flex items-center gap-1.5"
              >
                <Maximize2 className="w-3.5 h-3.5 text-[#A67C3D]" /> Panggung Penuh
              </button>
              <button
                type="button"
                onClick={isRecording ? stopRecording : handleStartRecording}
                className={`px-4 py-2 rounded-xl text-xs font-semibold inline-flex items-center gap-1.5 transition-colors ${
                  isRecording
                    ? 'bg-red-600 hover:bg-red-700 text-white'
                    : 'bg-[#B8894A] hover:bg-[#A1753A] text-white'
                }`}
              >
                {isRecording ? <Square className="w-3.5 h-3.5" /> : <Video className="w-3.5 h-3.5" />}
                <span>{isRecording ? 'Stop Rekam' : 'Rekam & Unduh'}</span>
              </button>
            </div>
          </div>

          <div className="w-full flex flex-col items-center justify-center py-2">
            {!isFullscreenStage && renderShowcaseStage(false)}
          </div>

          <p className="text-[11px] text-[#756B61] text-center max-w-md leading-relaxed">
            Tips: Di laptop/Chrome, klik <strong>Rekam &amp; Unduh</strong> lalu pilih tab ini untuk hasil otomatis. Di HP, klik <strong>Panggung Penuh</strong> lalu nyalakan Screen Recorder bawaan HP untuk hasil paling tajam.
          </p>
        </div>
      </div>

      {/* CLEAN FULLSCREEN RECORDING STAGE */}
      {isFullscreenStage && (
        <div className="fixed inset-0 z-[100] bg-[#0B0A09] flex items-center justify-center p-2">
          {renderShowcaseStage(true)}

          {/* Subtle corner control bar for stopping/exiting fullscreen recording */}
          <div className="fixed bottom-4 right-4 z-[110] flex items-center gap-2 opacity-80 hover:opacity-100 transition-opacity">
            {isRecording && (
              <button
                type="button"
                onClick={stopRecording}
                className="px-3.5 py-2 rounded-xl bg-red-600 text-white text-xs font-semibold inline-flex items-center gap-1.5 shadow-lg"
              >
                <Square className="w-3.5 h-3.5" /> Stop Rekam
              </button>
            )}
            <button
              type="button"
              onClick={() => {
                if (isRecording) stopRecording();
                handleStopShowcase();
                setIsFullscreenStage(false);
              }}
              className="px-3.5 py-2 rounded-xl bg-black/75 border border-white/20 text-white text-xs font-medium inline-flex items-center gap-1.5 backdrop-blur-xs shadow-lg"
            >
              <Minimize2 className="w-3.5 h-3.5" /> Keluar
            </button>
          </div>
        </div>
      )}
        </>
      )}
    </div>
  );
};
