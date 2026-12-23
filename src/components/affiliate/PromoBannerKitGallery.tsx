import React, { useEffect, useRef, useState } from 'react';
import { Check, Copy, Download, Image as ImageIcon } from 'lucide-react';
import {
  BANNER_DIMENSIONS,
  BannerAspect,
  PromoBannerKit,
  downloadPromoBannerPng,
  renderPromoBannerToCanvas,
} from '../../lib/promoBannerKits';

const BannerCanvasPreview: React.FC<{
  kit: PromoBannerKit;
  aspect: BannerAspect;
  host: string;
  referralCode?: string;
}> = ({ kit, aspect, host, referralCode }) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [rendering, setRendering] = useState(true);

  useEffect(() => {
    let active = true;
    const canvas = canvasRef.current;
    if (!canvas) return;
    setRendering(true);
    renderPromoBannerToCanvas(canvas, kit, aspect, { host, referralCode })
      .catch(() => {})
      .finally(() => {
        if (active) setRendering(false);
      });
    return () => {
      active = false;
    };
  }, [kit, aspect, host, referralCode]);

  const aspectClass =
    aspect === '9:16'
      ? 'aspect-[9/16]'
      : aspect === '16:9'
        ? 'aspect-[16/9]'
        : 'aspect-square';

  return (
    <div
      className={`relative w-full ${aspectClass} overflow-hidden rounded-xl border border-[#E4D9C7]`}
      style={{ backgroundColor: kit.bgBase }}
    >
      <canvas
        ref={canvasRef}
        className={`w-full h-full object-contain block transition-opacity duration-200 ${
          rendering ? 'opacity-65' : 'opacity-100'
        }`}
      />
    </div>
  );
};

interface PromoBannerKitGalleryProps {
  title: string;
  subtitle: string;
  kits: PromoBannerKit[];
  host: string;
  referralCode?: string;
  allowCodeOverride?: boolean;
}

export const PromoBannerKitGallery: React.FC<PromoBannerKitGalleryProps> = ({
  title,
  subtitle,
  kits,
  host,
  referralCode,
  allowCodeOverride = false,
}) => {
  const [aspect, setAspect] = useState<BannerAspect>('1:1');
  const [customCode, setCustomCode] = useState(referralCode || '');
  const [downloadingId, setDownloadingId] = useState<string | null>(null);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  useEffect(() => {
    if (referralCode && !allowCodeOverride) {
      setCustomCode(referralCode);
    }
  }, [referralCode, allowCodeOverride]);

  const effectiveCode = (allowCodeOverride ? customCode : referralCode)?.trim().toUpperCase() || '';
  const cleanHost = (host || 'e-moment.web.id').replace(/^https?:\/\//i, '').replace(/\/+$/, '');
  const shareLink = effectiveCode ? `https://${cleanHost}/?ref=${effectiveCode}` : `https://${cleanHost}`;

  const handleDownload = async (kit: PromoBannerKit) => {
    setDownloadingId(kit.id);
    setNotice(null);
    try {
      await downloadPromoBannerPng(kit, aspect, {
        host: cleanHost,
        referralCode: effectiveCode || undefined,
      });
      setNotice(`Banner "${kit.name}" (${BANNER_DIMENSIONS[aspect].shortLabel}) berhasil diunduh.`);
    } catch {
      setNotice('Gagal membuat file banner PNG. Silakan coba kembali.');
    } finally {
      setDownloadingId(null);
    }
  };

  const handleCopyCaption = async (kit: PromoBannerKit) => {
    try {
      const caption = kit.captionTemplate({
        host: cleanHost,
        referralCode: effectiveCode || undefined,
        shareLink,
      });
      await navigator.clipboard.writeText(caption);
      setCopiedId(kit.id);
      window.setTimeout(() => setCopiedId((prev) => (prev === kit.id ? null : prev)), 2000);
    } catch {
      setNotice('Gagal menyalin caption secara otomatis.');
    }
  };

  const gridColsClass =
    aspect === '16:9'
      ? 'grid-cols-1 lg:grid-cols-2'
      : 'grid-cols-1 sm:grid-cols-2 xl:grid-cols-3';

  return (
    <section className="bg-[#FFFDF9] border border-[#EAE1D3] rounded-2xl p-5 sm:p-6 space-y-5">
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4">
        <div className="space-y-1">
          <h2 className="font-serif text-xl font-semibold text-[#24201C] flex items-center gap-2">
            <ImageIcon className="w-5 h-5 text-[#A67C3D] shrink-0" />
            <span>{title}</span>
          </h2>
          <p className="text-xs text-[#6B6156] leading-relaxed max-w-2xl">{subtitle}</p>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          {allowCodeOverride && (
            <input
              type="text"
              value={customCode}
              onChange={(e) => setCustomCode(e.target.value.toUpperCase().replace(/[^A-Z0-9_-]/g, ''))}
              placeholder="Kode referral opsional"
              maxLength={24}
              className="px-3 py-1.5 rounded-xl border border-[#E4D9C7] bg-white font-mono text-xs w-44"
            />
          )}
          <div className="inline-flex items-center p-1 rounded-xl bg-[#F4ECE0] border border-[#E6DAC8]">
            {(['1:1', '9:16', '16:9'] as BannerAspect[]).map((fmt) => (
              <button
                key={fmt}
                type="button"
                onClick={() => setAspect(fmt)}
                className={`px-3 py-1.5 rounded-lg text-[11px] font-semibold whitespace-nowrap transition-colors ${
                  aspect === fmt
                    ? 'bg-[#1E1B18] text-[#DFBA74]'
                    : 'text-[#595047] hover:text-[#24201C]'
                }`}
              >
                {BANNER_DIMENSIONS[fmt].shortLabel}
              </button>
            ))}
          </div>
        </div>
      </div>

      {notice && (
        <div className="px-4 py-2.5 rounded-xl bg-[#FAF4E8] border border-[#E6D6BC] text-xs text-[#594A33]">
          {notice}
        </div>
      )}

      <div className={`grid ${gridColsClass} gap-5`}>
        {kits.map((kit) => {
          const isDownloading = downloadingId === kit.id;
          const isCopied = copiedId === kit.id;
          return (
            <article
              key={kit.id}
              className="bg-white border border-[#EAE1D3] rounded-2xl p-3.5 flex flex-col gap-3"
            >
              <BannerCanvasPreview
                kit={kit}
                aspect={aspect}
                host={cleanHost}
                referralCode={effectiveCode || undefined}
              />

              <div className="space-y-0.5 px-0.5">
                <p className="text-[11px] text-[#8C7A63]">
                  {kit.indexLabel} · {kit.angle}
                </p>
                <h3 className="font-serif text-base font-semibold text-[#24201C] truncate">
                  {kit.name}
                </h3>
                <p className="text-[11px] text-[#756B61] truncate">
                  Resolusi unduh: {BANNER_DIMENSIONS[aspect].label}
                </p>
              </div>

              <div className="flex items-center gap-2 mt-auto pt-1">
                <button
                  type="button"
                  onClick={() => handleDownload(kit)}
                  disabled={isDownloading}
                  className="flex-1 py-2 px-3 rounded-xl bg-[#1E1B18] hover:bg-[#322C27] disabled:opacity-60 text-[#DFBA74] text-xs font-semibold inline-flex items-center justify-center gap-1.5 whitespace-nowrap transition-colors"
                >
                  <Download className="w-3.5 h-3.5 shrink-0" />
                  <span>{isDownloading ? 'Membuat...' : 'Unduh PNG'}</span>
                </button>
                <button
                  type="button"
                  onClick={() => handleCopyCaption(kit)}
                  className="py-2 px-3 rounded-xl border border-[#E4D9C7] hover:border-[#B8894A] bg-[#FFFDF9] text-[#24201C] text-xs font-semibold inline-flex items-center justify-center gap-1.5 whitespace-nowrap transition-colors"
                >
                  {isCopied ? (
                    <Check className="w-3.5 h-3.5 text-[#1F7A4D] shrink-0" />
                  ) : (
                    <Copy className="w-3.5 h-3.5 text-[#A67C3D] shrink-0" />
                  )}
                  <span>{isCopied ? 'Tersalin' : 'Caption'}</span>
                </button>
              </div>
            </article>
          );
        })}
      </div>
    </section>
  );
};
