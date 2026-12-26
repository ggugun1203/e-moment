import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Archive,
  Camera,
  Check,
  Copy,
  Download,
  ExternalLink,
  FileText,
  Image as ImageIcon,
  Link2,
  Maximize2,
  Plus,
  RefreshCw,
  RotateCcw,
  Save,
  Search,
  ShoppingBag,
  Sparkles,
  Trash2,
  Upload,
  Video,
  X,
} from 'lucide-react';
import { domToPng } from 'modern-screenshot';
import {
  InvitationDoc,
  MarketplaceKitCustomFile,
  MarketplaceKitDoc,
  MarketplacePlatform,
  PlatformSettingDoc,
  TemplateConfig,
} from '../../types';
import { TEMPLATE_CATEGORY_LABELS } from '../../data/templateRegistry';
import {
  DEFAULT_INVITATION_SECTIONS,
  createDefaultInvitationContent,
} from '../../data/defaultData';
import { InvitationRenderer } from '../invitation/InvitationRenderer';
import {
  adminFetchMarketplaceKits,
  adminSaveMarketplaceKit,
  makeId,
} from '../../services/firestoreService';
import {
  MARKETPLACE_SLIDE_SPECS,
  MarketplaceSlideKind,
  buildDefaultMarketplaceKit,
  buildZipArchive,
  compressImageFileToDataUrl,
  customFileToZipEntry,
  formatRupiah,
  generateMarketplaceCopywriting,
  renderMarketplaceSlideBlob,
  slugifyTemplateName,
} from '../../lib/marketplaceKitGenerator';

const CAPTURE_WIDTH = 390;
const CAPTURE_HEIGHT = 760;
const SIGNATURE_COVER_VARIANTS = new Set([
  'riviera-editorial',
  'fullbleed-modern',
  'korean-romance',
]);
const MOCKUP_SCREENSHOT_FILENAME = 'screenshot-mockup-utama.jpg';
const MOCKUP_SCREENSHOT_DESC = 'Screenshot mockup utama (otomatis dipasang di banner)';

interface AdminMarketplaceKitModuleProps {
  templates: TemplateConfig[];
  platformSettings: PlatformSettingDoc;
}

type AddFileMode = 'image' | 'video_link' | 'asset_link' | 'text_note';

export const AdminMarketplaceKitModule: React.FC<AdminMarketplaceKitModuleProps> = ({
  templates,
  platformSettings,
}) => {
  const siteDomain = (platformSettings.baseDomain || 'e-moment.web.id')
    .replace(/^https?:\/\//i, '')
    .replace(/\/+$/, '');

  const [savedKitsMap, setSavedKitsMap] = useState<Record<string, MarketplaceKitDoc>>({});
  const [selectedTemplateId, setSelectedTemplateId] = useState<string>(
    () => templates[0]?.id || ''
  );
  const [search, setSearch] = useState('');
  const [platform, setPlatform] = useState<MarketplacePlatform>('shopee');

  const [draft, setDraft] = useState<MarketplaceKitDoc>(() =>
    buildDefaultMarketplaceKit(templates[0], siteDomain)
  );
  const [loadingKits, setLoadingKits] = useState(true);
  const [saving, setSaving] = useState(false);
  const [zipping, setZipping] = useState(false);
  const [notice, setNotice] = useState<{ type: 'success' | 'error' | 'info'; text: string } | null>(
    null
  );

  // Slide preview data URLs (regenerated cleanly when template/kit/platform changes)
  const [slidePreviews, setSlidePreviews] = useState<Partial<Record<MarketplaceSlideKind, string>>>(
    {}
  );
  const [renderingSlides, setRenderingSlides] = useState(false);
  const [zoomedSlide, setZoomedSlide] = useState<{
    kind: MarketplaceSlideKind;
    title: string;
    url: string;
  } | null>(null);

  // Copy states
  const [copiedKey, setCopiedKey] = useState<string | null>(null);

  // Add custom file drawer state
  const [showAddModal, setShowAddModal] = useState(false);
  const [newFileMode, setNewFileMode] = useState<AddFileMode>('image');
  const [newFileName, setNewFileName] = useState('');
  const [newFileChannel, setNewFileChannel] = useState<'both' | MarketplacePlatform>('both');
  const [newFileDesc, setNewFileDesc] = useState('');
  const [newFileUrlOrContent, setNewFileUrlOrContent] = useState('');
  const [processingUpload, setProcessingUpload] = useState(false);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  // Real template screenshot capture state
  const [captureView, setCaptureView] = useState<'cover' | 'opened'>('cover');
  const [autoCaptureUrl, setAutoCaptureUrl] = useState<string | null>(null);
  const [capturingScreen, setCapturingScreen] = useState(false);
  const [captureError, setCaptureError] = useState<string | null>(null);
  const [captureNonce, setCaptureNonce] = useState(0);
  const captureNodeRef = useRef<HTMLDivElement | null>(null);
  const captureCacheRef = useRef<Map<string, string>>(new Map());
  const manualScreenInputRef = useRef<HTMLInputElement | null>(null);
  const [uploadingManualScreen, setUploadingManualScreen] = useState(false);

  const selectedTemplate = useMemo(
    () => templates.find((t) => t.id === selectedTemplateId) || templates[0],
    [templates, selectedTemplateId]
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

  const showToast = useCallback((type: 'success' | 'error' | 'info', text: string) => {
    setNotice({ type, text });
    window.setTimeout(() => setNotice(null), 4200);
  }, []);

  // Load saved kits from Firestore on mount
  useEffect(() => {
    let active = true;
    adminFetchMarketplaceKits()
      .then((list) => {
        if (!active) return;
        const map: Record<string, MarketplaceKitDoc> = {};
        for (const item of list) {
          map[item.templateId] = item;
        }
        setSavedKitsMap(map);
      })
      .catch(() => {
        // Non-blocking fallback to defaults
      })
      .finally(() => {
        if (active) setLoadingKits(false);
      });
    return () => {
      active = false;
    };
  }, []);

  // Sync draft when switching selected template or after loading saved kits
  useEffect(() => {
    if (!selectedTemplate) return;
    const saved = savedKitsMap[selectedTemplate.id];
    if (saved) {
      setDraft(saved);
    } else {
      setDraft(buildDefaultMarketplaceKit(selectedTemplate, siteDomain));
    }
  }, [selectedTemplate?.id, savedKitsMap, siteDomain]);

  // Manual uploaded screenshot override stored cleanly inside draft.customFiles (no schema changes)
  const manualScreenshotFile = useMemo(
    () =>
      (draft.customFiles || []).find(
        (cf) =>
          cf.fileType === 'image' &&
          cf.urlOrContent.startsWith('data:image/') &&
          (cf.description === MOCKUP_SCREENSHOT_DESC ||
            cf.fileName === MOCKUP_SCREENSHOT_FILENAME)
      ) || null,
    [draft.customFiles]
  );
  const manualScreenshotUrl = manualScreenshotFile?.urlOrContent || null;
  const activeScreenshotUrl = manualScreenshotUrl || autoCaptureUrl || null;

  // Build authentic preview invitation matching TemplateGalleryView (signature templates use their curated cover photo)
  const captureInvitation: InvitationDoc = useMemo(() => {
    const baseContent = createDefaultInvitationContent('Rizky', 'Sinta');
    const usesSignatureCover = selectedTemplate
      ? SIGNATURE_COVER_VARIANTS.has(selectedTemplate.layout.heroVariant)
      : false;
    return {
      id: 'marketplace-kit-capture',
      ownerId: 'admin',
      slug: 'rizky-sinta',
      title: 'Rizky & Sinta',
      templateId: selectedTemplate?.id || 'tpl-classic-ivory',
      isPublished: true,
      content: usesSignatureCover
        ? {
            ...baseContent,
            coverPhoto: '',
            groomPhoto: '',
            bridePhoto: '',
          }
        : baseContent,
      styleOverrides: {},
      sections: DEFAULT_INVITATION_SECTIONS,
      music: {
        enabled: false,
        trackTitle: 'Clair de Lune',
        artist: 'e-Moment',
        autoplayOnOpen: false,
      },
      viewCount: 0,
    };
  }, [selectedTemplate]);

  // Automatically capture a pixel-exact screenshot of the REAL rendered React invitation template
  useEffect(() => {
    if (!selectedTemplate) return;
    if (manualScreenshotUrl) {
      setCapturingScreen(false);
      setCaptureError(null);
      return;
    }

    const cacheKey = `${selectedTemplate.id}:${captureView}`;
    if (captureNonce === 0) {
      const cached = captureCacheRef.current.get(cacheKey);
      if (cached) {
        setAutoCaptureUrl(cached);
        setCapturingScreen(false);
        setCaptureError(null);
        return;
      }
    }

    let cancelled = false;
    setAutoCaptureUrl(null);
    setCapturingScreen(true);
    setCaptureError(null);

    const runCapture = async () => {
      try {
        // Wait for DOM mount & initial React paint
        await new Promise<void>((r) => window.setTimeout(r, 260));
        if (cancelled) return;
        const node = captureNodeRef.current;
        if (!node) return;

        // Wait for Google Fonts (max 2s)
        if (document.fonts?.ready) {
          await Promise.race([
            document.fonts.ready,
            new Promise<void>((r) => window.setTimeout(r, 2000)),
          ]);
        }
        if (cancelled) return;

        // Wait for all <img> inside the rendered template to finish decoding (max 4s)
        const imgs = Array.from(node.querySelectorAll('img'));
        await Promise.all(
          imgs.map(
            (img) =>
              new Promise<void>((resolve) => {
                if (img.complete) {
                  resolve();
                  return;
                }
                const done = () => {
                  window.clearTimeout(to);
                  img.removeEventListener('load', done);
                  img.removeEventListener('error', done);
                  resolve();
                };
                const to = window.setTimeout(done, 4000);
                img.addEventListener('load', done);
                img.addEventListener('error', done);
              })
          )
        );
        if (cancelled) return;

        // Settle layout after images/fonts decode
        await new Promise<void>((r) =>
          requestAnimationFrame(() => requestAnimationFrame(() => window.setTimeout(r, 140)))
        );
        if (cancelled) return;

        const pngDataUrl = await domToPng(node, {
          width: CAPTURE_WIDTH,
          height: CAPTURE_HEIGHT,
          scale: 2,
          backgroundColor: selectedTemplate.theme.background || '#FFFFFF',
          features: { removeControlCharacter: true },
        });
        if (cancelled) return;

        captureCacheRef.current.set(cacheKey, pngDataUrl);
        setAutoCaptureUrl(pngDataUrl);
      } catch {
        if (!cancelled) {
          setCaptureError(
            'Screenshot otomatis gagal dirender di browser ini. Anda bisa memakai tombol Upload Screenshot Sendiri.'
          );
          setAutoCaptureUrl(null);
        }
      } finally {
        if (!cancelled) setCapturingScreen(false);
      }
    };

    void runCapture();
    return () => {
      cancelled = true;
    };
  }, [selectedTemplate?.id, captureView, captureNonce, manualScreenshotUrl]);

  // Debounced preview generator for the 7 canvas slides (1080x1080 PNG previews)
  useEffect(() => {
    if (!selectedTemplate) return;
    let cancelled = false;
    const objectUrls: string[] = [];

    const timer = window.setTimeout(async () => {
      setRenderingSlides(true);
      try {
        const nextPreviews: Partial<Record<MarketplaceSlideKind, string>> = {};
        for (const spec of MARKETPLACE_SLIDE_SPECS) {
          if (cancelled) return;
          const blob = await renderMarketplaceSlideBlob({
            template: selectedTemplate,
            kit: draft,
            kind: spec.kind,
            platform,
            siteDomain,
            screenCaptureSrc: activeScreenshotUrl,
          });
          const objUrl = URL.createObjectURL(blob);
          objectUrls.push(objUrl);
          nextPreviews[spec.kind] = objUrl;
        }
        if (!cancelled) {
          setSlidePreviews((prev) => {
            Object.values(prev).forEach((u) => {
              if (u) URL.revokeObjectURL(u);
            });
            return nextPreviews;
          });
        }
      } catch {
        // Ignore transient canvas failure
      } finally {
        if (!cancelled) setRenderingSlides(false);
      }
    }, 240);

    return () => {
      cancelled = true;
      window.clearTimeout(timer);
      objectUrls.forEach((u) => URL.revokeObjectURL(u));
    };
  }, [
    selectedTemplate,
    platform,
    siteDomain,
    activeScreenshotUrl,
    draft.storeName,
    draft.promoPriceIdr,
    draft.originalPriceIdr,
    draft.badgeText,
    draft.headlineOverride,
    draft.packageTiersNote,
  ]);

  const copywritingShopee = useMemo(
    () =>
      selectedTemplate
        ? generateMarketplaceCopywriting(selectedTemplate, draft, 'shopee', siteDomain)
        : null,
    [selectedTemplate, draft, siteDomain]
  );

  const copywritingTokopedia = useMemo(
    () =>
      selectedTemplate
        ? generateMarketplaceCopywriting(selectedTemplate, draft, 'tokopedia', siteDomain)
        : null,
    [selectedTemplate, draft, siteDomain]
  );

  const activeCopywriting = platform === 'shopee' ? copywritingShopee : copywritingTokopedia;

  const handleSaveKit = async (overrideDraft?: MarketplaceKitDoc) => {
    const target = overrideDraft || draft;
    if (!target.templateId) return;
    setSaving(true);
    try {
      const saved = await adminSaveMarketplaceKit(target);
      setSavedKitsMap((prev) => ({ ...prev, [saved.templateId]: saved }));
      setDraft(saved);
      showToast(
        'success',
        `Kit pemasaran "${selectedTemplate?.name}" berhasil disimpan (${saved.customFiles.length} file kustom).`
      );
    } catch (err) {
      showToast(
        'error',
        err instanceof Error ? err.message : 'Gagal menyimpan kit pemasaran ke database.'
      );
    } finally {
      setSaving(false);
    }
  };

  const handleResetKitDefaults = () => {
    if (!selectedTemplate) return;
    const def = buildDefaultMarketplaceKit(selectedTemplate, siteDomain);
    setDraft((prev) => ({
      ...def,
      customFiles: prev.customFiles || [],
    }));
    showToast('info', 'Teks & harga dikembalikan ke standar (file tambahan Anda tetap terjaga).');
  };

  const handleDownloadSingleSlide = async (kind: MarketplaceSlideKind, fileName: string) => {
    if (!selectedTemplate) return;
    try {
      const blob = await renderMarketplaceSlideBlob({
        template: selectedTemplate,
        kit: draft,
        kind,
        platform,
        siteDomain,
        screenCaptureSrc: activeScreenshotUrl,
      });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `${platform}-${slugifyTemplateName(selectedTemplate.name)}-${fileName}`;
      a.click();
      window.setTimeout(() => URL.revokeObjectURL(url), 1500);
    } catch (err) {
      showToast('error', err instanceof Error ? err.message : 'Gagal mengunduh slide PNG.');
    }
  };

  const handleDownloadRawScreenshot = () => {
    if (!selectedTemplate || !activeScreenshotUrl) return;
    const a = document.createElement('a');
    a.href = activeScreenshotUrl;
    const ext = activeScreenshotUrl.startsWith('data:image/jpeg') ? 'jpg' : 'png';
    a.download = `screenshot-asli-${slugifyTemplateName(selectedTemplate.name)}-${captureView}.${ext}`;
    a.click();
  };

  const handleUploadManualScreenshot = async (ev: React.ChangeEvent<HTMLInputElement>) => {
    const file = ev.target.files?.[0];
    if (!file || !selectedTemplate) return;
    if (!file.type.startsWith('image/')) {
      showToast('error', 'Pilih file screenshot gambar PNG, JPG, atau WebP.');
      ev.target.value = '';
      return;
    }
    setUploadingManualScreen(true);
    try {
      const compressed = await compressImageFileToDataUrl(file, 900, 98000);
      const existingOthers = (draft.customFiles || []).filter(
        (cf) =>
          cf.description !== MOCKUP_SCREENSHOT_DESC &&
          cf.fileName !== MOCKUP_SCREENSHOT_FILENAME
      );
      if (existingOthers.length >= 8) {
        showToast(
          'error',
          'Slot file tambahan penuh (8/8). Hapus 1 file tambahan dulu untuk menyimpan screenshot kustom.'
        );
        return;
      }
      const nextItem: MarketplaceKitCustomFile = {
        id: manualScreenshotFile?.id || makeId('kitf'),
        fileName: MOCKUP_SCREENSHOT_FILENAME,
        fileType: 'image',
        channel: 'both',
        description: MOCKUP_SCREENSHOT_DESC,
        urlOrContent: compressed,
        mimeType: 'image/jpeg',
        createdAtIso: new Date().toISOString(),
      };
      const nextDraft: MarketplaceKitDoc = {
        ...draft,
        customFiles: [nextItem, ...existingOthers],
      };
      setDraft(nextDraft);
      await handleSaveKit(nextDraft);
    } catch (err) {
      showToast(
        'error',
        err instanceof Error ? err.message : 'Gagal memproses file screenshot unggahan.'
      );
    } finally {
      setUploadingManualScreen(false);
      ev.target.value = '';
    }
  };

  const handleClearManualScreenshot = async () => {
    const remaining = (draft.customFiles || []).filter(
      (cf) =>
        cf.description !== MOCKUP_SCREENSHOT_DESC &&
        cf.fileName !== MOCKUP_SCREENSHOT_FILENAME
    );
    const nextDraft: MarketplaceKitDoc = { ...draft, customFiles: remaining };
    setDraft(nextDraft);
    setCaptureNonce((n) => n + 1);
    await handleSaveKit(nextDraft);
  };

  const handleDownloadCopyFile = (targetPlatform: MarketplacePlatform) => {
    if (!selectedTemplate) return;
    const copyObj = targetPlatform === 'shopee' ? copywritingShopee : copywritingTokopedia;
    if (!copyObj) return;
    const blob = new Blob([copyObj.fullTextFile], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `copywriting-${targetPlatform}-${slugifyTemplateName(selectedTemplate.name)}.txt`;
    a.click();
    window.setTimeout(() => URL.revokeObjectURL(url), 1500);
  };

  const handleDownloadFullZip = async () => {
    if (!selectedTemplate) return;
    setZipping(true);
    try {
      const entries: Array<{ name: string; data: Uint8Array }> = [];
      const encoder = new TextEncoder();

      // 1. Add 7 PNG slides for the selected marketplace
      for (const spec of MARKETPLACE_SLIDE_SPECS) {
        const blob = await renderMarketplaceSlideBlob({
          template: selectedTemplate,
          kit: draft,
          kind: spec.kind,
          platform,
          siteDomain,
          screenCaptureSrc: activeScreenshotUrl,
        });
        const buf = new Uint8Array(await blob.arrayBuffer());
        entries.push({
          name: `${platform}-${spec.fileName}`,
          data: buf,
        });
      }

      // 2. Add both Shopee & Tokopedia SEO copywriting .txt files
      if (copywritingShopee) {
        entries.push({
          name: '05-copywriting-shopee.txt',
          data: encoder.encode(copywritingShopee.fullTextFile),
        });
      }
      if (copywritingTokopedia) {
        entries.push({
          name: '06-copywriting-tokopedia.txt',
          data: encoder.encode(copywritingTokopedia.fullTextFile),
        });
      }

      // 3. Add all custom files attached to this template
      (draft.customFiles || []).forEach((cf, idx) => {
        const zEntry = customFileToZipEntry(cf, idx);
        if (zEntry) entries.push(zEntry);
      });

      const zipBlob = buildZipArchive(entries);
      const url = URL.createObjectURL(zipBlob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `kit-pemasaran-${platform}-${slugifyTemplateName(selectedTemplate.name)}.zip`;
      a.click();
      window.setTimeout(() => URL.revokeObjectURL(url), 2000);
      showToast(
        'success',
        `Paket .ZIP lengkap (${entries.length} file) untuk ${selectedTemplate.name} berhasil diunduh!`
      );
    } catch (err) {
      showToast('error', err instanceof Error ? err.message : 'Gagal membuat arsip ZIP.');
    } finally {
      setZipping(false);
    }
  };

  const handleCopyText = async (key: string, text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedKey(key);
      window.setTimeout(() => setCopiedKey(null), 2000);
    } catch {
      showToast('error', 'Gagal menyalin teks ke clipboard.');
    }
  };

  const handleUploadLocalImage = async (ev: React.ChangeEvent<HTMLInputElement>) => {
    const file = ev.target.files?.[0];
    if (!file) return;
    if (!file.type.startsWith('image/')) {
      showToast('error', 'Pilih file gambar PNG, JPG, atau WebP.');
      return;
    }
    setProcessingUpload(true);
    try {
      const compressed = await compressImageFileToDataUrl(file);
      setNewFileUrlOrContent(compressed);
      if (!newFileName.trim()) {
        setNewFileName(file.name.replace(/\.[^.]+$/, '') + '.jpg');
      }
    } catch (err) {
      showToast(
        'error',
        err instanceof Error ? err.message : 'Gagal memproses gambar unggahan.'
      );
    } finally {
      setProcessingUpload(false);
      ev.target.value = '';
    }
  };

  const handleAddCustomFileSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newFileName.trim() || !newFileUrlOrContent.trim()) {
      showToast('error', 'Isi nama file dan konten/gambar/tautan terlebih dahulu.');
      return;
    }
    if ((draft.customFiles || []).length >= 8) {
      showToast('error', 'Maksimal 8 file tambahan per template.');
      return;
    }

    const newItem: MarketplaceKitCustomFile = {
      id: makeId('kitf'),
      fileName: newFileName.trim().slice(0, 120),
      fileType: newFileMode,
      channel: newFileChannel,
      description: newFileDesc.trim().slice(0, 240),
      urlOrContent: newFileUrlOrContent.trim(),
      mimeType: newFileMode === 'image' ? 'image/jpeg' : 'text/plain',
      createdAtIso: new Date().toISOString(),
    };

    const nextDraft: MarketplaceKitDoc = {
      ...draft,
      customFiles: [...(draft.customFiles || []), newItem],
    };

    setDraft(nextDraft);
    setShowAddModal(false);
    setNewFileName('');
    setNewFileDesc('');
    setNewFileUrlOrContent('');
    await handleSaveKit(nextDraft);
  };

  const handleDeleteCustomFile = async (fileId: string) => {
    const nextDraft: MarketplaceKitDoc = {
      ...draft,
      customFiles: (draft.customFiles || []).filter((f) => f.id !== fileId),
    };
    setDraft(nextDraft);
    await handleSaveKit(nextDraft);
  };

  const handleDownloadCustomFile = (cf: MarketplaceKitCustomFile) => {
    if (cf.fileType === 'image' && cf.urlOrContent.startsWith('data:image/')) {
      const a = document.createElement('a');
      a.href = cf.urlOrContent;
      a.download = cf.fileName.endsWith('.jpg') || cf.fileName.endsWith('.png') ? cf.fileName : `${cf.fileName}.jpg`;
      a.click();
      return;
    }
    if (cf.fileType === 'text_note') {
      const blob = new Blob([cf.urlOrContent], { type: 'text/plain;charset=utf-8' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = cf.fileName.endsWith('.txt') ? cf.fileName : `${cf.fileName}.txt`;
      a.click();
      window.setTimeout(() => URL.revokeObjectURL(url), 1500);
      return;
    }
    // External link -> open cleanly in new tab anchor
    const a = document.createElement('a');
    a.href = cf.urlOrContent;
    a.target = '_blank';
    a.rel = 'noopener noreferrer';
    a.click();
  };

  const savedKitCount = Object.keys(savedKitsMap).length;

  return (
    <div className="space-y-5">
      {/* Header Banner */}
      <div className="rounded-2xl bg-[#FFFDF9] border border-[#E6DCCB] p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div>
          <p className="text-[11px] font-bold uppercase tracking-[0.18em] text-[#9E7339] flex items-center gap-1.5">
            <ShoppingBag className="w-3.5 h-3.5" />
            <span>Kit Pemasaran Marketplace Multi-File per Template</span>
          </p>
          <h2 className="font-serif text-xl sm:text-2xl font-semibold text-[#1E1B18] mt-1">
            Konten Upload Produk Shopee &amp; Tokopedia
          </h2>
          <p className="text-xs sm:text-sm text-[#665C52] mt-0.5">
            Siapkan <strong>7 slide foto produk</strong> (termasuk slot Peningkatan Galeri Foto Shopee: Fokus Fitur, Background Polos Putih &amp; Poin Penjualan) + deskripsi SEO aman tanpa tautan luar dalam 1 arsip <strong>.ZIP</strong>.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <div className="inline-flex p-1 rounded-xl bg-[#EFE9DE] border border-[#DFD3C1]">
            <button
              type="button"
              onClick={() => setPlatform('shopee')}
              className={`px-3.5 py-2 rounded-lg text-xs font-bold transition-all ${
                platform === 'shopee'
                  ? 'bg-[#EE4D2D] text-white shadow-xs'
                  : 'text-[#595047] hover:text-[#1E1B18]'
              }`}
            >
              Shopee
            </button>
            <button
              type="button"
              onClick={() => setPlatform('tokopedia')}
              className={`px-3.5 py-2 rounded-lg text-xs font-bold transition-all ${
                platform === 'tokopedia'
                  ? 'bg-[#03AC0E] text-white shadow-xs'
                  : 'text-[#595047] hover:text-[#1E1B18]'
              }`}
            >
              Tokopedia
            </button>
          </div>

          <button
            type="button"
            onClick={() => handleSaveKit()}
            disabled={saving}
            className="px-4 py-2.5 rounded-xl border border-[#DFD3C1] bg-white hover:bg-[#F3ECE1] text-xs font-semibold text-[#1E1B18] inline-flex items-center gap-1.5"
          >
            <Save className="w-3.5 h-3.5 text-[#B8894A]" />
            <span>{saving ? 'Menyimpan...' : 'Simpan Kit'}</span>
          </button>

          <button
            type="button"
            onClick={handleDownloadFullZip}
            disabled={zipping || !selectedTemplate}
            className="px-4 py-2.5 rounded-xl bg-[#1E1B18] hover:bg-[#322C27] disabled:opacity-60 text-[#DFBA74] text-xs font-semibold inline-flex items-center gap-1.5 shadow-xs"
          >
            <Archive className="w-4 h-4" />
            <span>
              {zipping
                ? 'Mengemas ZIP...'
                : `Unduh Semua File (.ZIP · ${MARKETPLACE_SLIDE_SPECS.length + 2 + (draft.customFiles?.length || 0)} File)`}
            </span>
          </button>
        </div>
      </div>

      {notice && (
        <div
          className={`px-4 py-3 rounded-xl text-xs font-medium border ${
            notice.type === 'error'
              ? 'bg-red-50 border-red-200 text-red-900'
              : notice.type === 'success'
                ? 'bg-emerald-50 border-emerald-200 text-emerald-900'
                : 'bg-[#FAF4E8] border-[#E6D6BC] text-[#594A33]'
          }`}
        >
          {notice.text}
        </div>
      )}

      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
        {/* LEFT COLUMN: TEMPLATE LIST */}
        <aside className="xl:col-span-4 bg-[#FFFDF9] border border-[#EAE1D3] rounded-2xl p-4 space-y-3">
          <div className="flex items-center justify-between gap-2">
            <h3 className="font-serif text-base font-semibold text-[#24201C]">
              Pilih Template ({templates.length})
            </h3>
            <span className="text-[11px] font-medium text-[#8E652B]">
              {loadingKits ? 'Memuat...' : `${savedKitCount} Kit Tersimpan`}
            </span>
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

          <div className="space-y-1.5 max-h-[640px] overflow-y-auto pr-1">
            {filteredTemplates.map((tpl) => {
              const active = tpl.id === selectedTemplate?.id;
              const saved = savedKitsMap[tpl.id];
              const extraCount = saved?.customFiles?.length || 0;
              return (
                <button
                  key={tpl.id}
                  type="button"
                  onClick={() => setSelectedTemplateId(tpl.id)}
                  className={`w-full p-2.5 rounded-xl border text-left transition-all flex items-center justify-between gap-2.5 ${
                    active
                      ? 'bg-[#1E1B18] border-[#1E1B18] text-white'
                      : 'bg-white border-[#EAE1D3] text-[#24201C] hover:border-[#C69C5D]'
                  }`}
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    <span
                      className="w-4 h-4 rounded-full shrink-0 border border-black/15"
                      style={{ backgroundColor: tpl.theme.primary }}
                    />
                    <div className="min-w-0">
                      <p className="text-xs font-semibold truncate">{tpl.name}</p>
                      <p
                        className={`text-[10px] truncate ${
                          active ? 'text-[#C8BEB2]' : 'text-[#756B61]'
                        }`}
                      >
                        {TEMPLATE_CATEGORY_LABELS[tpl.category] || tpl.category}
                      </p>
                    </div>
                  </div>

                  {saved && (
                    <span
                      className={`text-[10px] font-semibold px-2 py-0.5 rounded shrink-0 ${
                        active
                          ? 'bg-[#DFBA74]/20 text-[#DFBA74]'
                          : 'bg-[#FAF3E6] text-[#8E652B] border border-[#E6D6BC]'
                      }`}
                    >
                      {extraCount > 0 ? `+${extraCount} file` : 'Tersimpan'}
                    </span>
                  )}
                </button>
              );
            })}
          </div>
        </aside>

        {/* RIGHT WORKSPACE: MULTI-FILE KIT PER TEMPLATE */}
        <div className="xl:col-span-8 space-y-5">
          {/* 1. Settings & Pricing Form */}
          <section className="bg-[#FFFDF9] border border-[#EAE1D3] rounded-2xl p-5 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h3 className="font-serif text-lg font-semibold text-[#1E1B18]">
                  1. Pengaturan Toko &amp; Promo — {selectedTemplate?.name}
                </h3>
                <p className="text-xs text-[#756B61]">
                  Ubah harga, nama toko, atau varian checkout sebelum mengunduh gambar &amp; teks kit.
                </p>
              </div>
              <button
                type="button"
                onClick={handleResetKitDefaults}
                className="px-3 py-1.5 rounded-lg border border-[#E4D9C7] bg-white hover:bg-[#F3ECE1] text-[11px] font-medium text-[#595047] inline-flex items-center gap-1"
              >
                <RotateCcw className="w-3 h-3" /> Reset Standar
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 text-xs">
              <label className="space-y-1">
                <span className="font-medium text-[#4A4138]">Nama Toko Marketplace</span>
                <input
                  type="text"
                  value={draft.storeName}
                  onChange={(e) => setDraft((p) => ({ ...p, storeName: e.target.value }))}
                  className="w-full px-3 py-2 rounded-xl border border-[#DFD3C1] bg-white"
                />
              </label>

              <label className="space-y-1">
                <span className="font-medium text-[#4A4138]">Harga Promo (Rp)</span>
                <input
                  type="number"
                  min={0}
                  step={5000}
                  value={draft.promoPriceIdr}
                  onChange={(e) =>
                    setDraft((p) => ({
                      ...p,
                      promoPriceIdr: Math.max(0, Number(e.target.value) || 0),
                    }))
                  }
                  className="w-full px-3 py-2 rounded-xl border border-[#DFD3C1] bg-white font-semibold tabular-nums"
                />
              </label>

              <label className="space-y-1">
                <span className="font-medium text-[#4A4138]">Harga Coret (Rp)</span>
                <input
                  type="number"
                  min={0}
                  step={5000}
                  value={draft.originalPriceIdr}
                  onChange={(e) =>
                    setDraft((p) => ({
                      ...p,
                      originalPriceIdr: Math.max(0, Number(e.target.value) || 0),
                    }))
                  }
                  className="w-full px-3 py-2 rounded-xl border border-[#DFD3C1] bg-white tabular-nums"
                />
              </label>

              <label className="space-y-1">
                <span className="font-medium text-[#4A4138]">Label Badge / Tagline</span>
                <input
                  type="text"
                  value={draft.badgeText}
                  onChange={(e) => setDraft((p) => ({ ...p, badgeText: e.target.value }))}
                  className="w-full px-3 py-2 rounded-xl border border-[#DFD3C1] bg-white"
                />
              </label>

              <label className="space-y-1 sm:col-span-2">
                <span className="font-medium text-[#4A4138]">
                  Judul Tampilan Sampul (Kosongkan = Nama Template)
                </span>
                <input
                  type="text"
                  value={draft.headlineOverride || ''}
                  onChange={(e) => setDraft((p) => ({ ...p, headlineOverride: e.target.value }))}
                  placeholder={selectedTemplate?.name}
                  className="w-full px-3 py-2 rounded-xl border border-[#DFD3C1] bg-white"
                />
              </label>

              <label className="space-y-1 sm:col-span-2">
                <span className="font-medium text-[#4A4138]">Catatan Pembeli (Aman Tanpa Link Luar)</span>
                <input
                  type="text"
                  value={draft.whatsappOrderNote || ''}
                  onChange={(e) => setDraft((p) => ({ ...p, whatsappOrderNote: e.target.value }))}
                  placeholder="Contoh: Chat admin toko untuk lihat preview tema"
                  className="w-full px-3 py-2 rounded-xl border border-[#DFD3C1] bg-white"
                />
              </label>

              <label className="space-y-1 sm:col-span-2 lg:col-span-4">
                <span className="font-medium text-[#4A4138]">
                  Varian Paket Produk (1 baris per varian untuk Slide 4 &amp; Deskripsi)
                </span>
                <textarea
                  rows={2}
                  value={draft.packageTiersNote || ''}
                  onChange={(e) => setDraft((p) => ({ ...p, packageTiersNote: e.target.value }))}
                  className="w-full px-3 py-2 rounded-xl border border-[#DFD3C1] bg-white leading-relaxed"
                />
              </label>
            </div>
          </section>

          {/* 2. 7 Auto-Generated Marketplace Slides (1080x1080) */}
          <section className="bg-[#FFFDF9] border border-[#EAE1D3] rounded-2xl p-5 space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h3 className="font-serif text-lg font-semibold text-[#1E1B18]">
                  2. Slide Foto Produk &amp; Peningkatan Galeri ({platform === 'shopee' ? 'Shopee' : 'Tokopedia'} · 1080×1080 PNG)
                </h3>
                <p className="text-xs text-[#756B61]">
                  Mockup HP diambil langsung dari <strong>screenshot asli tampilan tema {selectedTemplate?.name}</strong> agar persis dengan hasil undangan sebenarnya.
                </p>
              </div>
              {(renderingSlides || capturingScreen) && (
                <span className="text-[11px] font-medium text-[#9E7339]">
                  {capturingScreen ? 'Mengambil screenshot tema...' : 'Merender preview...'}
                </span>
              )}
            </div>

            {/* Real Template Screenshot Source Bar */}
            <div className="rounded-xl border border-[#DFD3C1] bg-[#FAF7F2] p-3.5 flex flex-col md:flex-row md:items-center justify-between gap-3">
              <div className="flex items-center gap-3 min-w-0">
                <div className="w-11 h-[76px] rounded-lg border border-[#D3C4AD] bg-white overflow-hidden shrink-0 flex items-center justify-center">
                  {activeScreenshotUrl ? (
                    <img
                      src={activeScreenshotUrl}
                      alt={`Screenshot ${selectedTemplate?.name}`}
                      className="w-full h-full object-cover object-top"
                    />
                  ) : (
                    <Camera className="w-4 h-4 text-[#9E7339]" />
                  )}
                </div>
                <div className="min-w-0 space-y-0.5">
                  <p className="text-xs font-semibold text-[#1E1B18] flex items-center gap-1.5">
                    <Camera className="w-3.5 h-3.5 text-[#9E7339] shrink-0" />
                    <span className="truncate">
                      Sumber Gambar Mockup:{' '}
                      {manualScreenshotUrl
                        ? 'Screenshot Upload Sendiri'
                        : `Screenshot Asli Tema (${captureView === 'cover' ? 'Sampul' : 'Isi'})`}
                    </span>
                  </p>
                  <p className="text-[11px] text-[#665C52]">
                    {captureError
                      ? captureError
                      : capturingScreen
                        ? 'Sedang menangkap tampilan asli undangan (390×760 Retina)...'
                        : manualScreenshotUrl
                          ? 'Gambar screenshot kustom tersimpan di kit dan dipasang otomatis ke semua banner.'
                          : 'Tangkapan layar asli otomatis dipasang ke semua slide HP. Anda juga bisa menggantinya dengan screenshot HP sendiri.'}
                  </p>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-2 shrink-0">
                <input
                  ref={manualScreenInputRef}
                  type="file"
                  accept="image/*"
                  onChange={handleUploadManualScreenshot}
                  className="hidden"
                />
                {!manualScreenshotUrl && (
                  <div className="inline-flex rounded-lg border border-[#DFD3C1] bg-white p-0.5 text-[11px] font-semibold">
                    <button
                      type="button"
                      onClick={() => setCaptureView('cover')}
                      className={`px-2.5 py-1 rounded-md transition-colors ${
                        captureView === 'cover'
                          ? 'bg-[#1E1B18] text-[#DFBA74]'
                          : 'text-[#595047] hover:text-[#1E1B18]'
                      }`}
                    >
                      Sampul
                    </button>
                    <button
                      type="button"
                      onClick={() => setCaptureView('opened')}
                      className={`px-2.5 py-1 rounded-md transition-colors ${
                        captureView === 'opened'
                          ? 'bg-[#1E1B18] text-[#DFBA74]'
                          : 'text-[#595047] hover:text-[#1E1B18]'
                      }`}
                    >
                      Isi
                    </button>
                  </div>
                )}

                {!manualScreenshotUrl ? (
                  <button
                    type="button"
                    onClick={() => setCaptureNonce((n) => n + 1)}
                    disabled={capturingScreen}
                    className="px-2.5 py-1.5 rounded-lg border border-[#DFD3C1] bg-white hover:bg-[#F3ECE1] text-[11px] font-semibold text-[#1E1B18] inline-flex items-center gap-1"
                  >
                    <RefreshCw className={`w-3 h-3 text-[#B8894A] ${capturingScreen ? 'animate-spin' : ''}`} />
                    <span>Ambil Ulang</span>
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={handleClearManualScreenshot}
                    className="px-2.5 py-1.5 rounded-lg border border-[#DFD3C1] bg-white hover:bg-[#F3ECE1] text-[11px] font-semibold text-[#1E1B18] inline-flex items-center gap-1"
                  >
                    <RotateCcw className="w-3 h-3 text-[#B8894A]" />
                    <span>Pakai Otomatis</span>
                  </button>
                )}

                <button
                  type="button"
                  onClick={() => manualScreenInputRef.current?.click()}
                  disabled={uploadingManualScreen}
                  className="px-2.5 py-1.5 rounded-lg bg-[#B8894A] hover:bg-[#9E7339] disabled:opacity-60 text-white text-[11px] font-semibold inline-flex items-center gap-1"
                >
                  <Upload className="w-3 h-3" />
                  <span>{uploadingManualScreen ? 'Mengunggah...' : 'Upload Screenshot'}</span>
                </button>

                {activeScreenshotUrl && (
                  <button
                    type="button"
                    onClick={handleDownloadRawScreenshot}
                    title="Unduh file screenshot mentah"
                    className="p-1.5 rounded-lg border border-[#DFD3C1] bg-white hover:bg-[#F3ECE1] text-[#1E1B18]"
                  >
                    <Download className="w-3.5 h-3.5 text-[#8E652B]" />
                  </button>
                )}
              </div>
            </div>

            {/* A. Shopee Peningkatan Galeri Foto Slots */}
            <div className="space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#EFE7DA] pb-2">
                <p className="text-xs font-bold uppercase tracking-wider text-[#EE4D2D]">
                  A. Slot Peningkatan Galeri Foto Shopee (Disarankan)
                </p>
                <span className="text-[10.5px] text-[#756B61]">
                  Slot &ldquo;Coba Virtual&rdquo; khusus produk fashion — lewati untuk undangan digital
                </span>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5">
                {MARKETPLACE_SLIDE_SPECS.filter((s) => s.group === 'enhancement').map((spec) => {
                  const previewUrl = slidePreviews[spec.kind];
                  return (
                    <div
                      key={spec.kind}
                      className="rounded-xl border border-[#EE4D2D]/30 bg-[#FFFBF8] overflow-hidden flex flex-col justify-between"
                    >
                      <div className="relative aspect-square bg-white overflow-hidden border-b border-[#EFE7DA]">
                        {previewUrl ? (
                          <img
                            src={previewUrl}
                            alt={spec.label}
                            className="w-full h-full object-contain"
                          />
                        ) : (
                          <div className="w-full h-full flex items-center justify-center text-[11px] text-[#756B61]">
                            Memuat slide...
                          </div>
                        )}
                        {previewUrl && (
                          <button
                            type="button"
                            onClick={() =>
                              setZoomedSlide({
                                kind: spec.kind,
                                title: `${spec.label} — ${selectedTemplate?.name}`,
                                url: previewUrl,
                              })
                            }
                            className="absolute top-2 right-2 p-2 rounded-lg bg-black/65 text-white opacity-90 hover:opacity-100 transition-opacity"
                            title="Perbesar Preview"
                          >
                            <Maximize2 className="w-3.5 h-3.5" />
                          </button>
                        )}
                      </div>

                      <div className="p-3 space-y-2">
                        <div>
                          <span className="inline-block text-[10px] font-bold text-[#C7391D] bg-[#EE4D2D]/10 px-2 py-0.5 rounded mb-1">
                            Upload ke: {spec.shopeeSlot}
                          </span>
                          <p className="text-xs font-semibold text-[#1E1B18] leading-snug">
                            {spec.label}
                          </p>
                          <p className="text-[10.5px] text-[#756B61] leading-snug mt-0.5">
                            {spec.subtitle}
                          </p>
                        </div>
                        <button
                          type="button"
                          onClick={() => handleDownloadSingleSlide(spec.kind, spec.fileName)}
                          className="w-full py-1.5 px-2.5 rounded-lg bg-[#EE4D2D] hover:bg-[#D63F20] text-white text-[11px] font-semibold inline-flex items-center justify-center gap-1.5"
                        >
                          <Download className="w-3 h-3" />
                          <span>Unduh PNG</span>
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* B. Standard Cover & Gallery Slides */}
            <div className="space-y-3 pt-1">
              <p className="text-xs font-bold uppercase tracking-wider text-[#8E652B] border-b border-[#EFE7DA] pb-2">
                B. Cover Produk &amp; Slot &ldquo;Foto Lainnya&rdquo;
              </p>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
                {MARKETPLACE_SLIDE_SPECS.filter((s) => s.group === 'gallery').map((spec) => {
                  const previewUrl = slidePreviews[spec.kind];
                  return (
                    <div
                      key={spec.kind}
                      className="rounded-xl border border-[#E6DCCB] bg-[#FAF7F2] overflow-hidden flex flex-col justify-between"
                    >
                      <div className="relative aspect-square bg-[#EFE7DA] overflow-hidden group">
                        {previewUrl ? (
                          <img
                            src={previewUrl}
                            alt={spec.label}
                            className="w-full h-full object-cover"
                          />
                        ) : (
                          <div className="w-full h-full flex items-center justify-center text-[11px] text-[#756B61]">
                            Memuat slide...
                          </div>
                        )}
                        {previewUrl && (
                          <button
                            type="button"
                            onClick={() =>
                              setZoomedSlide({
                                kind: spec.kind,
                                title: `${spec.label} — ${selectedTemplate?.name}`,
                                url: previewUrl,
                              })
                            }
                            className="absolute top-2 right-2 p-2 rounded-lg bg-black/65 text-white opacity-90 hover:opacity-100 transition-opacity"
                            title="Perbesar Preview"
                          >
                            <Maximize2 className="w-3.5 h-3.5" />
                          </button>
                        )}
                      </div>

                      <div className="p-3 space-y-2">
                        <div>
                          <p className="text-xs font-semibold text-[#1E1B18] leading-snug">
                            {spec.label}
                          </p>
                          <p className="text-[10.5px] text-[#756B61] leading-snug mt-0.5">
                            {spec.subtitle}
                          </p>
                        </div>
                        <button
                          type="button"
                          onClick={() => handleDownloadSingleSlide(spec.kind, spec.fileName)}
                          className="w-full py-1.5 px-2.5 rounded-lg bg-[#1E1B18] hover:bg-[#322C27] text-white text-[11px] font-semibold inline-flex items-center justify-center gap-1.5"
                        >
                          <Download className="w-3 h-3 text-[#DFBA74]" />
                          <span>Unduh PNG</span>
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Quick Prefilled Buyer Order Form Link */}
            {selectedTemplate && (
              <div className="rounded-xl border border-[#DFC9A4] bg-[#FAF4E8] p-3.5 flex flex-wrap items-center justify-between gap-3">
                <div className="min-w-0">
                  <p className="text-[11px] font-bold text-[#8E652B] uppercase tracking-wider">
                    Link Form Order Pembeli ({platform === 'shopee' ? 'Shopee' : 'Tokopedia'}) — Kirim via Chat Setelah Checkout
                  </p>
                  <p className="text-xs text-[#24201C] font-mono break-all mt-0.5">
                    {`https://${siteDomain}/form-order?template=${encodeURIComponent(selectedTemplate.id)}&channel=${platform}`}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() =>
                    handleCopyText(
                      'order_link',
                      `https://${siteDomain}/form-order?template=${encodeURIComponent(selectedTemplate.id)}&channel=${platform}`
                    )
                  }
                  className="px-3.5 py-2 rounded-lg bg-[#1E1B18] hover:bg-[#322C27] text-[#DFBA74] text-xs font-semibold inline-flex items-center gap-1.5 shrink-0"
                >
                  {copiedKey === 'order_link' ? (
                    <>
                      <Check className="w-3.5 h-3.5" /> Tersalin
                    </>
                  ) : (
                    <>
                      <Copy className="w-3.5 h-3.5" /> Salin Link Form
                    </>
                  )}
                </button>
              </div>
            )}
          </section>

          {/* 3. Custom Extra Files per Template */}
          <section className="bg-[#FFFDF9] border border-[#EAE1D3] rounded-2xl p-5 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h3 className="font-serif text-lg font-semibold text-[#1E1B18] flex items-center gap-2">
                  <Sparkles className="w-4 h-4 text-[#B8894A]" />
                  <span>
                    3. File Tambahan Kustom untuk {selectedTemplate?.name} ({draft.customFiles?.length || 0}/8)
                  </span>
                </h3>
                <p className="text-xs text-[#756B61] mt-0.5">
                  Lampirkan file ekstra per template (foto testimoni, banner voucher toko, link video MP4 Shopee/Tokped, file Canva/Drive, atau template balasan chat).
                </p>
              </div>
              <button
                type="button"
                onClick={() => setShowAddModal(true)}
                disabled={(draft.customFiles?.length || 0) >= 8}
                className="px-4 py-2 rounded-xl bg-[#B8894A] hover:bg-[#9E7339] disabled:opacity-50 text-white text-xs font-semibold inline-flex items-center gap-1.5"
              >
                <Plus className="w-4 h-4" />
                <span>Tambah File Kit</span>
              </button>
            </div>

            {(draft.customFiles || []).length === 0 ? (
              <div className="rounded-xl border border-dashed border-[#D8CBB8] bg-[#FAF7F2] p-6 text-center space-y-2">
                <p className="text-xs font-medium text-[#4A4138]">
                  Belum ada file tambahan khusus yang dilampirkan untuk tema{' '}
                  <strong>{selectedTemplate?.name}</strong>.
                </p>
                <p className="text-[11px] text-[#756B61]">
                  Klik <strong>Tambah File Kit</strong> untuk mengunggah banner tambahan, tautan video Shopee/Tokopedia, atau file catatan promo khusus tema ini.
                </p>
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                {(draft.customFiles || []).map((cf) => {
                  const Icon =
                    cf.fileType === 'image'
                      ? ImageIcon
                      : cf.fileType === 'video_link'
                        ? Video
                        : cf.fileType === 'text_note'
                          ? FileText
                          : Link2;
                  const channelLabel =
                    cf.channel === 'both'
                      ? 'Shopee & Tokopedia'
                      : cf.channel === 'shopee'
                        ? 'Khusus Shopee'
                        : 'Khusus Tokopedia';

                  return (
                    <div
                      key={cf.id}
                      className="rounded-xl border border-[#E6DCCB] bg-[#FAF7F2] p-3.5 flex items-start justify-between gap-3"
                    >
                      <div className="flex items-start gap-3 min-w-0">
                        {cf.fileType === 'image' && cf.urlOrContent.startsWith('data:image/') ? (
                          <img
                            src={cf.urlOrContent}
                            alt={cf.fileName}
                            className="w-12 h-12 rounded-lg object-cover border border-[#DFD3C1] shrink-0"
                          />
                        ) : (
                          <div className="w-10 h-10 rounded-lg bg-[#1E1B18] text-[#DFBA74] flex items-center justify-center shrink-0">
                            <Icon className="w-4 h-4" />
                          </div>
                        )}
                        <div className="min-w-0">
                          <p className="text-xs font-semibold text-[#1E1B18] truncate">
                            {cf.fileName}
                          </p>
                          <p className="text-[10.5px] font-medium text-[#8E652B]">
                            {channelLabel}
                          </p>
                          {cf.description && (
                            <p className="text-[11px] text-[#665C52] line-clamp-2 mt-0.5">
                              {cf.description}
                            </p>
                          )}
                        </div>
                      </div>

                      <div className="flex items-center gap-1 shrink-0">
                        <button
                          type="button"
                          onClick={() => handleDownloadCustomFile(cf)}
                          title={
                            cf.fileType === 'video_link' || cf.fileType === 'asset_link'
                              ? 'Buka Tautan'
                              : 'Unduh File'
                          }
                          className="p-2 rounded-lg border border-[#E4D9C7] bg-white hover:bg-[#F3ECE1] text-[#1E1B18]"
                        >
                          {cf.fileType === 'video_link' || cf.fileType === 'asset_link' ? (
                            <ExternalLink className="w-3.5 h-3.5" />
                          ) : (
                            <Download className="w-3.5 h-3.5" />
                          )}
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDeleteCustomFile(cf.id)}
                          title="Hapus File"
                          className="p-2 rounded-lg border border-red-200 bg-red-50 hover:bg-red-100 text-red-700"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </section>

          {/* 4. SEO Product Copywriting (.TXT Shopee & Tokopedia) */}
          {activeCopywriting && (
            <section className="bg-[#FFFDF9] border border-[#EAE1D3] rounded-2xl p-5 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h3 className="font-serif text-lg font-semibold text-[#1E1B18]">
                    4. Judul SEO &amp; Deskripsi Siap Upload ({platform === 'shopee' ? 'Shopee' : 'Tokopedia'})
                  </h3>
                  <p className="text-xs text-[#756B61]">
                    Teks aman tanpa tautan luar, siap langsung ditempel saat upload produk di {platform === 'shopee' ? 'Shopee Seller Centre' : 'Tokopedia Seller'} (harga saat ini {formatRupiah(draft.promoPriceIdr)}).
                  </p>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={() => handleDownloadCopyFile('shopee')}
                    className="px-3 py-1.5 rounded-lg border border-[#EE4D2D]/35 bg-[#EE4D2D]/10 text-[#C7391D] text-xs font-semibold inline-flex items-center gap-1"
                  >
                    <Download className="w-3.5 h-3.5" /> .TXT Shopee
                  </button>
                  <button
                    type="button"
                    onClick={() => handleDownloadCopyFile('tokopedia')}
                    className="px-3 py-1.5 rounded-lg border border-[#03AC0E]/35 bg-[#03AC0E]/10 text-[#02870B] text-xs font-semibold inline-flex items-center gap-1"
                  >
                    <Download className="w-3.5 h-3.5" /> .TXT Tokopedia
                  </button>
                </div>
              </div>

              <div className="space-y-3 text-xs">
                <div className="rounded-xl border border-[#E6DCCB] bg-[#FAF7F2] p-3.5 space-y-2">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-semibold text-[#4A4138]">
                      Judul Produk SEO ({activeCopywriting.title.length} karakter)
                    </span>
                    <button
                      type="button"
                      onClick={() => handleCopyText('title', activeCopywriting.title)}
                      className="px-2.5 py-1 rounded-lg bg-white border border-[#DFD3C1] text-[11px] font-semibold inline-flex items-center gap-1"
                    >
                      {copiedKey === 'title' ? (
                        <>
                          <Check className="w-3 h-3 text-emerald-700" /> Tersalin
                        </>
                      ) : (
                        <>
                          <Copy className="w-3 h-3 text-[#B8894A]" /> Salin Judul
                        </>
                      )}
                    </button>
                  </div>
                  <p className="font-medium text-[#1E1B18] select-all">
                    {activeCopywriting.title}
                  </p>
                </div>

                <div className="rounded-xl border border-[#E6DCCB] bg-[#FAF7F2] p-3.5 space-y-2">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-semibold text-[#4A4138]">Deskripsi Lengkap Produk</span>
                    <button
                      type="button"
                      onClick={() => handleCopyText('desc', activeCopywriting.description)}
                      className="px-2.5 py-1 rounded-lg bg-white border border-[#DFD3C1] text-[11px] font-semibold inline-flex items-center gap-1"
                    >
                      {copiedKey === 'desc' ? (
                        <>
                          <Check className="w-3 h-3 text-emerald-700" /> Tersalin
                        </>
                      ) : (
                        <>
                          <Copy className="w-3 h-3 text-[#B8894A]" /> Salin Deskripsi
                        </>
                      )}
                    </button>
                  </div>
                  <pre className="whitespace-pre-wrap font-sans text-[11.5px] text-[#3B332C] leading-relaxed max-h-56 overflow-y-auto bg-white p-3 rounded-lg border border-[#EAE1D3]">
                    {activeCopywriting.description}
                  </pre>
                </div>

                <div className="rounded-xl border border-[#E6DCCB] bg-[#FAF7F2] p-3.5 flex flex-wrap items-center justify-between gap-2">
                  <p className="text-[11px] text-[#595047]">
                    <strong>Kata Kunci / Hashtag:</strong> {activeCopywriting.hashtags.join(' ')}
                  </p>
                  <button
                    type="button"
                    onClick={() => handleCopyText('tags', activeCopywriting.hashtags.join(' '))}
                    className="px-2.5 py-1 rounded-lg bg-white border border-[#DFD3C1] text-[11px] font-semibold inline-flex items-center gap-1 shrink-0"
                  >
                    {copiedKey === 'tags' ? (
                      <>
                        <Check className="w-3 h-3 text-emerald-700" /> Tersalin
                      </>
                    ) : (
                      <>
                        <Copy className="w-3 h-3 text-[#B8894A]" /> Salin Hashtag
                      </>
                    )}
                  </button>
                </div>
              </div>
            </section>
          )}
        </div>
      </div>

      {/* Add Custom File Modal */}
      {showAddModal && (
        <div
          className="fixed inset-0 z-50 bg-black/55 backdrop-blur-xs flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
        >
          <form
            onSubmit={handleAddCustomFileSubmit}
            className="w-full max-w-lg rounded-2xl bg-[#FFFDF9] border border-[#E6DCCB] shadow-2xl overflow-hidden"
          >
            <div className="px-5 py-4 border-b border-[#EFE7DA] flex items-center justify-between bg-[#FAF7F2]">
              <div>
                <p className="text-[10px] font-bold uppercase tracking-wider text-[#9E7339]">
                  Kit Pemasaran · {selectedTemplate?.name}
                </p>
                <h4 className="font-serif text-lg font-semibold text-[#1E1B18]">
                  Tambah File Kit Shopee / Tokopedia
                </h4>
              </div>
              <button
                type="button"
                onClick={() => setShowAddModal(false)}
                className="p-2 rounded-lg border border-[#E4D9C7] bg-white text-[#595047]"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-5 space-y-4 text-xs">
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                {[
                  { id: 'image' as const, label: 'Gambar Banner', icon: ImageIcon },
                  { id: 'video_link' as const, label: 'Link Video', icon: Video },
                  { id: 'asset_link' as const, label: 'Link Drive/Canva', icon: Link2 },
                  { id: 'text_note' as const, label: 'Catatan / Script', icon: FileText },
                ].map((opt) => {
                  const Icon = opt.icon;
                  const active = newFileMode === opt.id;
                  return (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => {
                        setNewFileMode(opt.id);
                        setNewFileUrlOrContent('');
                      }}
                      className={`p-2.5 rounded-xl border font-semibold flex flex-col items-center gap-1.5 text-center transition-colors ${
                        active
                          ? 'bg-[#1E1B18] border-[#1E1B18] text-[#DFBA74]'
                          : 'bg-white border-[#DFD3C1] text-[#595047]'
                      }`}
                    >
                      <Icon className="w-4 h-4" />
                      <span className="text-[11px]">{opt.label}</span>
                    </button>
                  );
                })}
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <label className="space-y-1">
                  <span className="font-medium text-[#4A4138]">Nama File</span>
                  <input
                    type="text"
                    required
                    value={newFileName}
                    onChange={(e) => setNewFileName(e.target.value)}
                    placeholder={
                      newFileMode === 'image'
                        ? 'Contoh: banner-diskon-shopee.jpg'
                        : newFileMode === 'video_link'
                          ? 'Contoh: video-reels-promo-30d'
                          : 'Contoh: balasan-chat-pembeli.txt'
                    }
                    className="w-full px-3 py-2 rounded-xl border border-[#DFD3C1] bg-white"
                  />
                </label>

                <label className="space-y-1">
                  <span className="font-medium text-[#4A4138]">Target Marketplace</span>
                  <select
                    value={newFileChannel}
                    onChange={(e) =>
                      setNewFileChannel(e.target.value as 'both' | MarketplacePlatform)
                    }
                    className="w-full px-3 py-2 rounded-xl border border-[#DFD3C1] bg-white"
                  >
                    <option value="both">Shopee &amp; Tokopedia</option>
                    <option value="shopee">Khusus Shopee</option>
                    <option value="tokopedia">Khusus Tokopedia</option>
                  </select>
                </label>
              </div>

              {newFileMode === 'image' ? (
                <div className="space-y-2">
                  <span className="block font-medium text-[#4A4138]">
                    Unggah File Gambar (Otomatis dikompres rapi untuk kit &amp; ZIP)
                  </span>
                  <input
                    ref={fileInputRef}
                    type="file"
                    accept="image/*"
                    onChange={handleUploadLocalImage}
                    className="hidden"
                  />
                  <div className="flex flex-wrap items-center gap-3">
                    <button
                      type="button"
                      onClick={() => fileInputRef.current?.click()}
                      disabled={processingUpload}
                      className="px-4 py-2.5 rounded-xl bg-[#FAF4E8] border border-[#DFC9A4] text-[#8E652B] font-semibold inline-flex items-center gap-1.5"
                    >
                      <Upload className="w-4 h-4" />
                      <span>{processingUpload ? 'Mengompres...' : 'Pilih Gambar dari Perangkat'}</span>
                    </button>
                    {newFileUrlOrContent.startsWith('data:image/') && (
                      <img
                        src={newFileUrlOrContent}
                        alt="Preview unggahan"
                        className="w-12 h-12 rounded-lg object-cover border border-[#DFD3C1]"
                      />
                    )}
                  </div>
                </div>
              ) : newFileMode === 'text_note' ? (
                <label className="block space-y-1">
                  <span className="font-medium text-[#4A4138]">
                    Isi Catatan / Template Balasan Chat Pembeli (.TXT)
                  </span>
                  <textarea
                    rows={4}
                    required
                    value={newFileUrlOrContent}
                    onChange={(e) => setNewFileUrlOrContent(e.target.value)}
                    placeholder="Halo Kak! Terima kasih sudah checkout tema ini di Shopee/Tokopedia. Silakan isi data mempelai melalui link berikut..."
                    className="w-full px-3 py-2 rounded-xl border border-[#DFD3C1] bg-white"
                  />
                </label>
              ) : (
                <label className="block space-y-1">
                  <span className="font-medium text-[#4A4138]">
                    URL Tautan File (Google Drive / Cloudflare R2 / Canva / Video)
                  </span>
                  <input
                    type="url"
                    required
                    value={newFileUrlOrContent}
                    onChange={(e) => setNewFileUrlOrContent(e.target.value)}
                    placeholder="https://..."
                    className="w-full px-3 py-2 rounded-xl border border-[#DFD3C1] bg-white"
                  />
                </label>
              )}

              <label className="block space-y-1">
                <span className="font-medium text-[#4A4138]">Catatan Penggunaan (Opsional)</span>
                <input
                  type="text"
                  value={newFileDesc}
                  onChange={(e) => setNewFileDesc(e.target.value)}
                  placeholder="Contoh: Pasang di slot foto ke-5 Shopee atau kirim ke chat pembeli"
                  className="w-full px-3 py-2 rounded-xl border border-[#DFD3C1] bg-white"
                />
              </label>
            </div>

            <div className="px-5 py-3.5 border-t border-[#EFE7DA] bg-[#FAF7F2] flex items-center justify-end gap-2">
              <button
                type="button"
                onClick={() => setShowAddModal(false)}
                className="px-4 py-2 rounded-xl border border-[#DFD3C1] bg-white text-xs font-medium text-[#595047]"
              >
                Batal
              </button>
              <button
                type="submit"
                disabled={saving || processingUpload}
                className="px-5 py-2 rounded-xl bg-[#B8894A] hover:bg-[#9E7339] text-white text-xs font-semibold"
              >
                {saving ? 'Menyimpan...' : 'Tambahkan & Simpan ke Kit'}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Slide Zoom Lightbox */}
      {zoomedSlide && (
        <div
          className="fixed inset-0 z-50 bg-black/80 backdrop-blur-xs flex items-center justify-center p-4"
          onClick={() => setZoomedSlide(null)}
        >
          <div
            className="max-w-xl w-full bg-[#1E1B18] border border-[#3E352B] rounded-2xl overflow-hidden shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="px-4 py-3 flex items-center justify-between border-b border-[#342D26] text-xs text-white">
              <span className="font-semibold">{zoomedSlide.title}</span>
              <button
                type="button"
                onClick={() => setZoomedSlide(null)}
                className="p-1.5 rounded-lg bg-white/10 hover:bg-white/20"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <img src={zoomedSlide.url} alt={zoomedSlide.title} className="w-full h-auto" />
          </div>
        </div>
      )}
      {/* Hidden Off-Screen Real Template Capture Stage (390x760 mobile viewport) */}
      {selectedTemplate && !manualScreenshotUrl && (
        <div
          aria-hidden="true"
          className="fixed -left-[9999px] top-0 pointer-events-none select-none overflow-hidden"
          style={{ width: `${CAPTURE_WIDTH}px`, height: `${CAPTURE_HEIGHT}px` }}
        >
          <div
            ref={captureNodeRef}
            className="em-capture-freeze w-full h-full overflow-hidden bg-white"
            style={{ width: `${CAPTURE_WIDTH}px`, height: `${CAPTURE_HEIGHT}px` }}
          >
            <InvitationRenderer
              key={`kit-cap-${selectedTemplate.id}-${captureView}-${captureNonce}`}
              invitation={captureInvitation}
              template={selectedTemplate}
              guestName="Nama Tamu"
              mode="preview"
              startOpened={captureView === 'opened'}
            />
          </div>
        </div>
      )}
    </div>
  );
};
