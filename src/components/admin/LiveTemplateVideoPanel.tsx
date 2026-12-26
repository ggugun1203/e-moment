import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  Download,
  Maximize2,
  Minimize2,
  Play,
  RotateCcw,
  Sparkles,
  Square,
  Video,
  X,
} from 'lucide-react';
import { InvitationDoc, MarketplacePlatform, TemplateConfig } from '../../types';
import { InvitationRenderer } from '../invitation/InvitationRenderer';
import { MobileViewportPortal } from './MobileViewportPortal';
import { AutoVideoAspect, AutoVideoBackdrop } from '../../lib/autoVideoRecorder';

interface CropTargetApi {
  fromElement?: (el: Element) => Promise<unknown>;
}

function supportsDisplayCapture(): boolean {
  return (
    typeof window !== 'undefined' &&
    typeof navigator !== 'undefined' &&
    Boolean(navigator.mediaDevices && navigator.mediaDevices.getDisplayMedia) &&
    typeof MediaRecorder !== 'undefined'
  );
}

function smoothCruiseEase(t: number): number {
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

function getLivePalette(template: TemplateConfig, backdrop: AutoVideoBackdrop) {
  if (backdrop === 'obsidian') {
    return {
      bg: 'linear-gradient(180deg, #241F1A 0%, #151311 55%, #0B0A09 100%)',
      text: '#FAF5EC',
      muted: '#C8BEB2',
      accent: '#DFBA74',
      border: 'rgba(223,186,116,0.34)',
      cardBg: 'rgba(255,255,255,0.09)',
      isDark: true,
    };
  }
  if (backdrop === 'ivory') {
    return {
      bg: 'linear-gradient(180deg, #FFFDF9 0%, #F4EDE2 55%, #E7DCCB 100%)',
      text: '#1E1B18',
      muted: '#665C52',
      accent: '#9A7136',
      border: 'rgba(154,113,54,0.28)',
      cardBg: '#FFFFFF',
      isDark: false,
    };
  }
  const isDark = template.theme.isDark;
  return {
    bg: `linear-gradient(180deg, ${template.theme.surface || (isDark ? '#241F1B' : '#FFFFFF')} 0%, ${
      template.theme.background || (isDark ? '#181412' : '#F8F4EC')
    } 58%, ${isDark ? '#0D0B0A' : template.theme.border || '#E7DDD0'} 100%)`,
    text: template.theme.text || (isDark ? '#FAF5EC' : '#1E1B18'),
    muted: template.theme.mutedText || (isDark ? '#C8BEB2' : '#635A51'),
    accent: isDark
      ? template.theme.accent || '#DFBA74'
      : template.theme.primary || '#8E652B',
    border: isDark ? 'rgba(255,255,255,0.2)' : 'rgba(30,27,24,0.14)',
    cardBg: isDark ? 'rgba(255,255,255,0.1)' : 'rgba(255,255,255,0.92)',
    isDark,
  };
}

type LivePhase = 'idle' | 'cover' | 'scroll' | 'hold' | 'done';

interface LiveTemplateVideoPanelProps {
  template: TemplateConfig;
  invitation: InvitationDoc;
  platform: MarketplacePlatform;
  aspect: AutoVideoAspect;
  backdrop: AutoVideoBackdrop;
  durationSec: number;
  showPriceBadge: boolean;
  priceLabel: string;
  storeName: string;
  onNotice: (type: 'success' | 'error' | 'info', text: string) => void;
}

export const LiveTemplateVideoPanel: React.FC<LiveTemplateVideoPanelProps> = ({
  template,
  invitation,
  platform,
  aspect,
  backdrop,
  durationSec,
  showPriceBadge,
  priceLabel,
  storeName,
  onNotice,
}) => {
  const [phase, setPhase] = useState<LivePhase>('idle');
  const [isPlaying, setIsPlaying] = useState(false);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [isRecording, setIsRecording] = useState(false);
  const [progressPct, setProgressPct] = useState(0);
  const [runToken, setRunToken] = useState(0);
  const [recordingUrl, setRecordingUrl] = useState<string | null>(null);
  const [recordingExt, setRecordingExt] = useState<'mp4' | 'webm'>('webm');

  const stageRef = useRef<HTMLDivElement | null>(null);
  const scrollHostRef = useRef<HTMLElement | null>(null);
  const rafRef = useRef<number | null>(null);
  const timerRef = useRef<number | null>(null);
  const recorderRef = useRef<MediaRecorder | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const chunksRef = useRef<Blob[]>([]);

  const clampedDuration = Math.max(10, Math.min(60, durationSec));
  const coverSec = Math.min(5, Math.max(2.5, clampedDuration * 0.16));
  const holdSec = Math.min(3.5, Math.max(1.5, clampedDuration * 0.08));
  const scrollSec = Math.max(4, clampedDuration - coverSec - holdSec);

  const pal = getLivePalette(template, backdrop);
  const marketColor = platform === 'shopee' ? '#EE4D2D' : '#03AC0E';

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
      try {
        recorderRef.current.stop();
      } catch {
        // ignore
      }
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

  // Reset live playback cleanly when switching template
  useEffect(() => {
    clearTimers();
    setIsPlaying(false);
    setPhase('idle');
    setProgressPct(0);
    setRunToken((n) => n + 1);
  }, [template.id, clearTimers]);

  // Live animation playback state machine
  useEffect(() => {
    if (!isPlaying) return;
    clearTimers();

    const coverShare = coverSec / clampedDuration;
    const scrollShare = scrollSec / clampedDuration;

    if (phase === 'cover') {
      if (scrollHostRef.current) scrollHostRef.current.scrollTop = 0;
      setProgressPct(Math.round(coverShare * 50));
      timerRef.current = window.setTimeout(() => {
        setPhase('scroll');
      }, coverSec * 1000);
      return clearTimers;
    }

    if (phase === 'scroll') {
      if (scrollHostRef.current) scrollHostRef.current.scrollTop = 0;
      // Give newly opened invitation a short settle so scrollHeight is accurate and entrance animations play
      timerRef.current = window.setTimeout(() => {
        const el = scrollHostRef.current;
        if (!el) {
          setPhase('hold');
          return;
        }
        const totalMs = scrollSec * 1000;
        const startTime = performance.now();

        const step = (now: number) => {
          const rawT = Math.min(1, (now - startTime) / totalMs);
          const eased = smoothCruiseEase(rawT);
          const maxScroll = Math.max(0, el.scrollHeight - el.clientHeight);
          el.scrollTop = eased * maxScroll;
          setProgressPct(Math.round((coverShare + scrollShare * rawT) * 100));

          if (rawT < 1) {
            rafRef.current = window.requestAnimationFrame(step);
          } else {
            setPhase('hold');
          }
        };
        rafRef.current = window.requestAnimationFrame(step);
      }, 360);
      return clearTimers;
    }

    if (phase === 'hold') {
      setProgressPct(98);
      timerRef.current = window.setTimeout(() => {
        setProgressPct(100);
        setIsPlaying(false);
        setPhase('done');
        if (isRecording) {
          window.setTimeout(() => stopRecording(), 280);
        }
      }, holdSec * 1000);
      return clearTimers;
    }

    return clearTimers;
  }, [isPlaying, phase, coverSec, scrollSec, holdSec, clampedDuration, isRecording, clearTimers, stopRecording]);

  const handleStopPlayback = () => {
    clearTimers();
    setIsPlaying(false);
    setPhase('idle');
    setProgressPct(0);
    if (scrollHostRef.current) scrollHostRef.current.scrollTop = 0;
  };

  const handleStartLivePreview = (fullscreen = false) => {
    setRunToken((n) => n + 1);
    setProgressPct(0);
    setPhase('cover');
    setIsPlaying(true);
    if (fullscreen) setIsFullscreen(true);
  };

  const handleStartLiveRecord = async () => {
    if (!supportsDisplayCapture()) {
      onNotice(
        'info',
        'Browser ini belum mendukung rekam layar langsung. Tekan "Panggung Penuh" lalu rekam dengan perekam layar bawaan HP/laptop.'
      );
      return;
    }

    try {
      if (recordingUrl) {
        URL.revokeObjectURL(recordingUrl);
        setRecordingUrl(null);
      }

      setIsFullscreen(true);
      await new Promise<void>((r) => window.setTimeout(r, 220));

      const stream = await navigator.mediaDevices.getDisplayMedia({
        video: { frameRate: { ideal: 30, max: 60 } },
        audio: false,
        preferCurrentTab: true,
        selfBrowserSurface: 'include',
      } as DisplayMediaStreamOptions);
      streamRef.current = stream;

      const videoTrack = stream.getVideoTracks()[0];
      const cropApi = (window as unknown as { CropTarget?: CropTargetApi }).CropTarget;
      if (
        stageRef.current &&
        cropApi?.fromElement &&
        videoTrack &&
        'cropTo' in videoTrack &&
        typeof (videoTrack as unknown as { cropTo: (t: unknown) => Promise<void> }).cropTo ===
          'function'
      ) {
        try {
          const target = await cropApi.fromElement(stageRef.current);
          await (videoTrack as unknown as { cropTo: (t: unknown) => Promise<void> }).cropTo(target);
        } catch {
          // Continue without region cropping if unsupported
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
        setIsFullscreen(false);
        onNotice(
          'success',
          `Rekaman animasi asli (${clampedDuration} detik) selesai! Klik tombol Unduh untuk menyimpan.`
        );
      };

      videoTrack.onended = () => {
        stopRecording();
        handleStopPlayback();
      };

      recorderRef.current = recorder;
      recorder.start(400);
      setIsRecording(true);
      handleStartLivePreview(true);
    } catch {
      stopRecording();
      setIsFullscreen(false);
      onNotice(
        'info',
        'Perekaman dibatalkan. Anda tetap bisa memakai tombol Panggung Penuh atau mode Otomatis (Tanpa Popup).'
      );
    }
  };

  const handleDownloadRecording = () => {
    if (!recordingUrl) return;
    const a = document.createElement('a');
    a.href = recordingUrl;
    a.download = `emoment-live-${template.id}-${clampedDuration}s.${recordingExt}`;
    a.click();
  };

  const isOpenedView = phase === 'scroll' || phase === 'hold' || phase === 'done';

  const renderStage = (fullscreen: boolean) => {
    const frameClass =
      aspect === '9:16'
        ? fullscreen
          ? 'h-[95vh] max-h-[920px] aspect-[9/16] max-w-[94vw] rounded-2xl'
          : 'w-full max-w-[300px] aspect-[9/16] rounded-2xl'
        : fullscreen
          ? 'h-[92vh] max-h-[820px] aspect-square max-w-[94vw] rounded-2xl'
          : 'w-full max-w-[420px] aspect-square rounded-2xl';

    return (
      <div
        ref={stageRef}
        className={`relative overflow-hidden shadow-2xl border flex ${
          aspect === '9:16'
            ? 'flex-col items-center justify-between px-3.5 py-3.5'
            : 'flex-row items-center justify-between gap-4 p-4'
        } ${frameClass}`}
        style={{ background: pal.bg, borderColor: pal.border }}
      >
        {aspect === '9:16' ? (
          <>
            <div className="w-full text-center shrink-0 space-y-0.5">
              <p
                className="text-[9px] font-bold uppercase tracking-[0.22em]"
                style={{ color: pal.accent }}
              >
                Undangan Pernikahan Digital
              </p>
              <p
                className="font-serif text-sm font-semibold truncate"
                style={{ color: pal.text }}
              >
                {template.name}
              </p>
            </div>

            <div className="relative flex-1 min-h-0 w-full flex items-center justify-center my-2">
              <div className="h-full max-h-full aspect-[390/760] max-w-full rounded-[22px] border-[5px] border-[#181614] bg-white overflow-hidden shadow-xl flex flex-col">
                <div className="flex-1 min-h-0 w-full overflow-hidden">
                  <MobileViewportPortal
                    width={390}
                    height={760}
                    scrollable={true}
                    scrollElRef={scrollHostRef}
                    className="w-full h-full"
                    style={{ width: '100%', height: '100%' }}
                    title={`Live Preview ${template.name}`}
                  >
                    <InvitationRenderer
                      key={`live-single-${template.id}-${runToken}-${isOpenedView ? 'open' : 'cover'}`}
                      invitation={invitation}
                      template={template}
                      guestName="Keluarga & Sahabat"
                      mode="preview"
                      startOpened={isOpenedView}
                    />
                  </MobileViewportPortal>
                </div>
              </div>
            </div>

            <div className="w-full shrink-0 flex flex-col items-center gap-1 text-center">
              {showPriceBadge && (
                <span
                  className="px-4 py-1 rounded-full text-[11px] font-bold text-white shadow-sm"
                  style={{ backgroundColor: marketColor }}
                >
                  Mulai {priceLabel}
                </span>
              )}
              <p className="text-[9.5px] font-medium truncate max-w-full" style={{ color: pal.muted }}>
                {storeName || 'e-Moment Official'} · Siap Sebar Tanpa Ongkir
              </p>
            </div>
          </>
        ) : (
          <>
            {/* 1:1 Left Mobile Screen */}
            <div className="h-full flex-1 min-w-0 flex items-center justify-center">
              <div className="h-full max-h-full aspect-[390/760] max-w-full rounded-[22px] border-[5px] border-[#181614] bg-white overflow-hidden shadow-xl flex flex-col">
                <div className="flex-1 min-h-0 w-full overflow-hidden">
                  <MobileViewportPortal
                    width={390}
                    height={760}
                    scrollable={true}
                    scrollElRef={scrollHostRef}
                    className="w-full h-full"
                    style={{ width: '100%', height: '100%' }}
                    title={`Live Preview ${template.name}`}
                  >
                    <InvitationRenderer
                      key={`live-single-sq-${template.id}-${runToken}-${isOpenedView ? 'open' : 'cover'}`}
                      invitation={invitation}
                      template={template}
                      guestName="Keluarga & Sahabat"
                      mode="preview"
                      startOpened={isOpenedView}
                    />
                  </MobileViewportPortal>
                </div>
              </div>
            </div>

            {/* 1:1 Right Editorial Panel */}
            <div className="w-[44%] shrink-0 space-y-3 pr-1">
              <p
                className="text-[9px] font-bold uppercase tracking-[0.2em]"
                style={{ color: pal.accent }}
              >
                Video Animasi Asli
              </p>
              <p
                className="font-serif text-base sm:text-lg font-semibold leading-tight"
                style={{ color: pal.text }}
              >
                {template.name}
              </p>
              <ul className="space-y-1 text-[10.5px]" style={{ color: pal.muted }}>
                <li>- Animasi &amp; Transisi Asli</li>
                <li>- Musik Auto-Play &amp; RSVP</li>
                <li>- Amplop Digital &amp; Maps</li>
                <li>- Unlimited Nama Tamu</li>
              </ul>
              {showPriceBadge && (
                <div
                  className="rounded-xl border p-2.5"
                  style={{ backgroundColor: pal.cardBg, borderColor: pal.border }}
                >
                  <p className="text-[9px] uppercase tracking-wider" style={{ color: pal.muted }}>
                    Mulai Dari
                  </p>
                  <p className="text-sm font-extrabold" style={{ color: pal.accent }}>
                    {priceLabel}
                  </p>
                </div>
              )}
              <p className="text-[9.5px] font-medium truncate" style={{ color: pal.muted }}>
                {storeName || 'e-Moment Official'}
              </p>
            </div>
          </>
        )}

        {/* Thin progress line when previewing inline (hidden during clean fullscreen capture) */}
        {!fullscreen && isPlaying && (
          <div className="absolute inset-x-0 bottom-0 h-1 bg-black/20">
            <div
              className="h-full transition-all duration-100"
              style={{ width: `${progressPct}%`, backgroundColor: pal.accent }}
            />
          </div>
        )}
      </div>
    );
  };

  return (
    <div className="space-y-3 w-full flex flex-col items-center">
      {/* Live controls toolbar */}
      <div className="w-full flex flex-wrap items-center justify-center gap-2">
        {!isPlaying ? (
          <button
            type="button"
            onClick={() => handleStartLivePreview(false)}
            className="px-3.5 py-2 rounded-xl bg-[#1E1B18] hover:bg-[#322C27] text-white text-xs font-semibold inline-flex items-center gap-1.5"
          >
            <Play className="w-3.5 h-3.5 text-[#DFBA74] fill-current" />
            <span>Preview Live ({clampedDuration}d)</span>
          </button>
        ) : (
          <button
            type="button"
            onClick={handleStopPlayback}
            className="px-3.5 py-2 rounded-xl bg-[#B8894A] hover:bg-[#9E7339] text-white text-xs font-semibold inline-flex items-center gap-1.5"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>Stop ({progressPct}%)</span>
          </button>
        )}

        <button
          type="button"
          onClick={() => handleStartLivePreview(true)}
          className="px-3 py-2 rounded-xl border border-[#DFD3C1] bg-white hover:border-[#B8894A] text-xs font-semibold text-[#1E1B18] inline-flex items-center gap-1.5"
        >
          <Maximize2 className="w-3.5 h-3.5 text-[#A67C3D]" />
          <span>Panggung Penuh</span>
        </button>

        <button
          type="button"
          onClick={isRecording ? stopRecording : handleStartLiveRecord}
          className={`px-3.5 py-2 rounded-xl text-xs font-bold inline-flex items-center gap-1.5 transition-colors ${
            isRecording
              ? 'bg-red-600 hover:bg-red-700 text-white'
              : 'bg-[#EE4D2D] hover:bg-[#D63F20] text-white shadow-xs'
          }`}
        >
          {isRecording ? <Square className="w-3.5 h-3.5 fill-current" /> : <Video className="w-3.5 h-3.5" />}
          <span>{isRecording ? 'Stop Rekam' : `Rekam Animasi Asli (${clampedDuration}d)`}</span>
        </button>
      </div>

      {/* Saved Recording Result Banner */}
      {recordingUrl && (
        <div className="w-full rounded-xl bg-[#1E1B18] text-white border border-[#3E352B] p-3 space-y-2.5">
          <div className="flex items-center justify-between gap-2">
            <p className="text-xs font-semibold inline-flex items-center gap-1.5">
              <Sparkles className="w-3.5 h-3.5 text-[#DFBA74]" />
              <span>Video Animasi Asli Siap (.{recordingExt.toUpperCase()})</span>
            </p>
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={handleDownloadRecording}
                className="px-3 py-1.5 rounded-lg bg-[#DFBA74] hover:bg-[#CFA75E] text-[#1E1B18] text-[11px] font-bold inline-flex items-center gap-1"
              >
                <Download className="w-3.5 h-3.5" />
                <span>Unduh</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  URL.revokeObjectURL(recordingUrl);
                  setRecordingUrl(null);
                }}
                className="p-1.5 rounded-lg border border-white/15 text-[#C8BEB2] hover:text-white"
                aria-label="Hapus rekaman"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
          <video
            src={recordingUrl}
            controls
            playsInline
            loop
            className="w-full max-h-60 rounded-lg bg-black object-contain"
          />
        </div>
      )}

      {/* Inline Live Animated Stage */}
      {!isFullscreen && renderStage(false)}

      <p className="text-[11px] text-[#6B6156] text-center max-w-sm leading-relaxed">
        Khusus Chrome desktop: saat popup muncul, pilih <strong>Tab Ini</strong> (bukan Seluruh Layar) agar otomatis terpotong rapi ke bingkai video. Untuk HP atau tanpa popup, gunakan tab <strong>1-Klik Otomatis</strong>.
      </p>

      {/* Clean Fullscreen Stage for Auto-Cropped or Mobile Screen Recording */}
      {isFullscreen && (
        <div className="fixed inset-0 z-[100] bg-[#0B0A09] flex items-center justify-center p-2">
          {renderStage(true)}
          <div className="fixed bottom-4 right-4 z-[110] flex items-center gap-2 opacity-85 hover:opacity-100 transition-opacity">
            {isRecording && (
              <button
                type="button"
                onClick={stopRecording}
                className="px-3.5 py-2 rounded-xl bg-red-600 text-white text-xs font-semibold inline-flex items-center gap-1.5 shadow-lg"
              >
                <Square className="w-3.5 h-3.5 fill-current" /> Stop Rekam ({progressPct}%)
              </button>
            )}
            <button
              type="button"
              onClick={() => {
                if (isRecording) stopRecording();
                handleStopPlayback();
                setIsFullscreen(false);
              }}
              className="px-3.5 py-2 rounded-xl bg-black/75 border border-white/20 text-white text-xs font-medium inline-flex items-center gap-1.5 backdrop-blur-xs shadow-lg"
            >
              <Minimize2 className="w-3.5 h-3.5" /> Keluar
            </button>
          </div>
        </div>
      )}
    </div>
  );
};
