import React, { useEffect, useRef, useState } from 'react';
import {
  ArrowDown,
  ArrowUp,
  BookOpen,
  CalendarDays,
  Check,
  Copy,
  Crown,
  ExternalLink,
  Eye,
  EyeOff,
  Gift,
  Globe,
  Heart,
  Image as ImageIcon,
  Layers,
  Loader2,
  Lock,
  MapPin,
  MessageSquareHeart,
  Monitor,
  Music,
  Palette,
  Pause,
  Play,
  Plus,
  Redo2,
  RefreshCw,
  RotateCcw,
  Save,
  Smartphone,
  Sparkles,
  Trash2,
  Type,
  Undo2,
  Upload,
  Users,
  Volume2,
} from 'lucide-react';
import {
  AnimationPreset,
  CountdownBlockStyle,
  EventBlockStyle,
  FontWeightPreset,
  GalleryBlockStyle,
  GiftAccount,
  InvitationContent,
  InvitationDoc,
  LoveStoryItem,
  MusicTrackCategory,
  MusicTrackDoc,
  OrnamentMotif,
  ProfileBlockStyle,
  SectionBackgroundConfig,
  SectionType,
  StoryBlockStyle,
  StoryPhotoMode,
  TemplateConfig,
} from '../../types';
import { auth, BOOTSTRAPPED_SUPER_ADMIN_EMAIL } from '../../lib/firebase';
import { fetchMusicLibraryTracks, saveMusicTrackDoc } from '../../services/firestoreService';
import { fetchR2Status, R2StatusResponse, uploadAudioToR2, uploadImageToR2 } from '../../services/r2Client';
import { GENERATED_ASSETS, ORNAMENT_BACKDROP_PRESETS } from '../../lib/assets';
import { resolveCouplePortraits } from '../../lib/couplePortraits';
import { compressImageFile, formatFileSize, ImageCompressionOptions } from '../../lib/imageCompressor';
import {
  WEDDING_MUSIC_LIBRARY,
  WeddingAudioController,
} from '../../lib/musicLibrary';
import { BODY_FONT_OPTIONS, DISPLAY_FONT_OPTIONS } from '../../data/fontCatalog';
import { resolveTemplateById, TEMPLATE_CATEGORY_LABELS } from '../../data/templateRegistry';
import { InvitationRenderer } from '../invitation/InvitationRenderer';
import {
  COUNTDOWN_STYLE_OPTIONS,
  EVENT_STYLE_OPTIONS,
  GALLERY_STYLE_OPTIONS,
  PROFILE_STYLE_OPTIONS,
  resolveTemplateBlockDesign,
  STORY_STYLE_OPTIONS,
} from '../invitation/TemplateBlockStyles';
import { ConfirmDialog } from '../ui/ConfirmDialog';

const BACKDROP_SUPPORTED_SECTIONS: SectionType[] = [
  'couple_intro',
  'profiles',
  'parents',
  'wedding_date',
  'countdown',
  'ceremony',
  'reception',
  'love_story',
  'gallery',
  'rsvp',
  'guestbook',
  'gift',
  'closing',
];

interface InvitationEditorViewProps {
  invitation: InvitationDoc | null;
  templates: TemplateConfig[];
  canUseWhiteLabel?: boolean;
  onSaveInvitation: (updated: InvitationDoc) => Promise<void>;
  onOpenPublicSlug: (slug: string) => void;
  onCreateNew: () => void;
}

type LeftTab = 'content' | 'sections' | 'media' | 'music' | 'seo';
type ContentGroup = 'cover' | 'couple' | 'events' | 'story' | 'gift' | 'closing';

const MEDIA_PRESETS = [
  { label: 'Potret Pasangan', url: GENERATED_ASSETS.weddingCoupleHero },
  { label: 'Mawar Ivory', url: GENERATED_ASSETS.floralIvoryHero },
  { label: 'Gedung Resepsi', url: GENERATED_ASSETS.weddingCeremonyVenue },
  { label: 'Detail Cincin', url: GENERATED_ASSETS.weddingRingDetail },
  { label: 'Zamrud & Emas', url: GENERATED_ASSETS.floralEmeraldGold },
];

function isValidMediaUrl(value: string): boolean {
  const trimmed = value.trim();
  if (!trimmed) return false;
  if (trimmed.startsWith('/src/assets/')) return true;
  try {
    const parsed = new URL(trimmed);
    return parsed.protocol === 'https:' || parsed.protocol === 'http:';
  } catch {
    return false;
  }
}

function isValidExternalHttpUrl(value: string): boolean {
  const trimmed = value.trim();
  if (!trimmed) return true; // allow empty optional URL
  try {
    const parsed = new URL(trimmed);
    return parsed.protocol === 'https:' || parsed.protocol === 'http:';
  } catch {
    return false;
  }
}

function makeItemId(prefix: string): string {
  return `${prefix}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`;
}

export const InvitationEditorView: React.FC<InvitationEditorViewProps> = ({
  invitation,
  templates,
  canUseWhiteLabel = false,
  onSaveInvitation,
  onOpenPublicSlug,
  onCreateNew,
}) => {
  const [draft, setDraft] = useState<InvitationDoc | null>(invitation);
  const [history, setHistory] = useState<InvitationDoc[]>([]);
  const [future, setFuture] = useState<InvitationDoc[]>([]);
  const [leftTab, setLeftTab] = useState<LeftTab>('content');
  const [contentGroup, setContentGroup] = useState<ContentGroup>('cover');
  const [device, setDevice] = useState<'mobile' | 'desktop'>('mobile');
  const [previewOpened, setPreviewOpened] = useState(true);
  const [savingState, setSavingState] = useState<'idle' | 'saving' | 'saved' | 'error'>('idle');
  const [newPhotoUrl, setNewPhotoUrl] = useState('');
  const [photoError, setPhotoError] = useState<string | null>(null);
  const [mapsUrlError, setMapsUrlError] = useState<string | null>(null);
  const [copiedSyncNotice, setCopiedSyncNotice] = useState(false);
  const [expandedBackdropSection, setExpandedBackdropSection] = useState<SectionType | null>(null);
  const [uploadNotice, setUploadNotice] = useState<string | null>(null);
  const [compressingPhoto, setCompressingPhoto] = useState(false);
  const [musicNotice, setMusicNotice] = useState<{ type: 'success' | 'error'; text: string } | null>(null);
  const [previewPlayingKey, setPreviewPlayingKey] = useState<string | null>(null);
  const [r2Status, setR2Status] = useState<R2StatusResponse | null>(null);
  const [checkingR2Status, setCheckingR2Status] = useState(false);
  const [r2Tracks, setR2Tracks] = useState<MusicTrackDoc[]>([]);
  const [loadingR2Tracks, setLoadingR2Tracks] = useState(false);
  const [uploadingAudioR2, setUploadingAudioR2] = useState(false);
  const [uploadAudioTitle, setUploadAudioTitle] = useState('');
  const [uploadAudioArtist, setUploadAudioArtist] = useState('');
  const [uploadAudioCategory, setUploadAudioCategory] = useState<MusicTrackCategory>('Romantic');
  const [uploadAsPublicLib, setUploadAsPublicLib] = useState(false);
  const [musicPanelTab, setMusicPanelTab] = useState<'library' | 'upload'>(() =>
    invitation?.music?.sourceType === 'upload' ||
    (invitation?.music?.sourceType === 'url' && !invitation?.music?.trackId)
      ? 'upload'
      : 'library'
  );
  const [hasUnsavedChanges, setHasUnsavedChanges] = useState(false);
  const [confirmAction, setConfirmAction] = useState<{
    title: string;
    description: string;
    confirmLabel: string;
    tone?: 'default' | 'danger' | 'warning' | 'success';
    onConfirm: () => void | Promise<void>;
  } | null>(null);
  const [confirmBusy, setConfirmBusy] = useState(false);
  const editorAudioRef = useRef<WeddingAudioController | null>(null);
  const lastSavedRef = useRef<string>('');
  const previewScrollRef = useRef<HTMLDivElement | null>(null);

  const requestConfirm = (opts: {
    title: string;
    description: string;
    confirmLabel: string;
    tone?: 'default' | 'danger' | 'warning' | 'success';
    onConfirm: () => void | Promise<void>;
  }) => {
    setConfirmAction(opts);
  };

  const runConfirmedAction = async () => {
    if (!confirmAction) return;
    setConfirmBusy(true);
    try {
      await confirmAction.onConfirm();
    } finally {
      setConfirmBusy(false);
      setConfirmAction(null);
    }
  };

  useEffect(() => {
    editorAudioRef.current = new WeddingAudioController(
      (playing) => {
        if (!playing) setPreviewPlayingKey(null);
      },
      (errMessage) => {
        setPreviewPlayingKey(null);
        setMusicNotice({ type: 'error', text: errMessage });
      }
    );
    return () => {
      editorAudioRef.current?.stop();
    };
  }, []);

  const refreshR2MusicLibrary = async () => {
    setCheckingR2Status(true);
    setLoadingR2Tracks(true);
    try {
      const uid = auth.currentUser?.uid || invitation?.ownerId;
      const [status, tracks] = await Promise.all([
        fetchR2Status(),
        fetchMusicLibraryTracks(uid),
      ]);
      setR2Status(status);
      setR2Tracks(tracks);
    } finally {
      setCheckingR2Status(false);
      setLoadingR2Tracks(false);
    }
  };

  useEffect(() => {
    let active = true;
    fetchR2Status().then((st) => {
      if (active) setR2Status(st);
    });
    const uid = auth.currentUser?.uid || invitation?.ownerId;
    setLoadingR2Tracks(true);
    fetchMusicLibraryTracks(uid)
      .then((tracks) => {
        if (active) setR2Tracks(tracks);
      })
      .finally(() => {
        if (active) setLoadingR2Tracks(false);
      });
    return () => {
      active = false;
    };
  }, [invitation?.ownerId]);

  const toggleEditorAudioPreview = (
    key: string,
    opts: { trackId?: string; trackTitle?: string; sourceType?: 'library' | 'upload' | 'url'; audioUrl?: string }
  ) => {
    const ctrl = editorAudioRef.current;
    if (!ctrl) return;
    setMusicNotice(null);
    if (previewPlayingKey === key && ctrl.isPlaying()) {
      ctrl.stop();
      setPreviewPlayingKey(null);
      return;
    }
    setPreviewPlayingKey(key);
    ctrl.start(opts);
  };

  const scrollPreviewToSection = (targetId: string) => {
    if (!previewOpened) {
      setPreviewOpened(true);
    }
    window.setTimeout(() => {
      const container = previewScrollRef.current;
      if (!container) return;
      if (targetId === 'top') {
        container.scrollTo({ top: 0, behavior: 'smooth' });
        return;
      }
      const el = container.querySelector(`[data-section-id="${targetId}"]`) as HTMLElement | null;
      if (el) {
        const containerRect = container.getBoundingClientRect();
        const elRect = el.getBoundingClientRect();
        const nextTop = container.scrollTop + (elRect.top - containerRect.top) - 8;
        container.scrollTo({ top: Math.max(0, nextTop), behavior: 'smooth' });
      }
    }, 60);
  };

  useEffect(() => {
    setDraft(invitation);
    setHistory([]);
    setFuture([]);
    setPhotoError(null);
    setMapsUrlError(null);
    if (invitation) {
      lastSavedRef.current = JSON.stringify({
        content: invitation.content,
        styleOverrides: invitation.styleOverrides,
        sections: invitation.sections,
        templateId: invitation.templateId,
        isPublished: invitation.isPublished,
        slug: invitation.slug,
        title: invitation.title,
        music: invitation.music,
        seo: invitation.seo,
      });
    }
  }, [invitation?.id]);

  // Track dirty state only — changes are saved only after explicit user confirmation
  useEffect(() => {
    if (!draft) {
      setHasUnsavedChanges(false);
      return;
    }
    const serialized = JSON.stringify({
      content: draft.content,
      styleOverrides: draft.styleOverrides,
      sections: draft.sections,
      templateId: draft.templateId,
      isPublished: draft.isPublished,
      slug: draft.slug,
      title: draft.title,
      music: draft.music,
      seo: draft.seo,
    });
    const dirty = Boolean(lastSavedRef.current) && serialized !== lastSavedRef.current;
    setHasUnsavedChanges(dirty);
    if (dirty && savingState === 'saved') {
      setSavingState('idle');
    }
  }, [draft, savingState]);

  const manualSaveRef = useRef<() => void>(() => {});
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 's') {
        e.preventDefault();
        manualSaveRef.current();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  if (!draft) {
    return (
      <div className="bg-[#FFFDF9] border border-[#EAE1D3] rounded-2xl p-12 text-center">
        <h2 className="font-serif text-xl font-semibold text-[#24201C] mb-2">
          Pilih atau Buat Undangan untuk Diedit
        </h2>
        <p className="text-sm text-[#756B61] mb-5">
          Setiap undangan memisahkan konten acara dari template desain sehingga Anda bebas melakukan kustomisasi.
        </p>
        <button
          type="button"
          onClick={onCreateNew}
          className="px-5 py-2.5 rounded-xl bg-[#1E1B18] text-white text-xs font-medium"
        >
          Buat Undangan Baru
        </button>
      </div>
    );
  }

  const template = resolveTemplateById(templates, draft.templateId);

  const commitChange = (updater: (prev: InvitationDoc) => InvitationDoc) => {
    setDraft((prev) => {
      if (!prev) return prev;
      setHistory((h) => [...h.slice(-25), prev]);
      setFuture([]);
      return updater(prev);
    });
  };

  const updateContent = (patch: Partial<InvitationContent>) => {
    commitChange((prev) => {
      const setsCustomMedia =
        (typeof patch.coverPhoto === 'string' && patch.coverPhoto.trim().length > 0) ||
        (typeof patch.groomPhoto === 'string' && patch.groomPhoto.trim().length > 0) ||
        (typeof patch.bridePhoto === 'string' && patch.bridePhoto.trim().length > 0) ||
        (Array.isArray(patch.galleryPhotos) && patch.galleryPhotos.length > 0);
      return {
        ...prev,
        content: {
          ...prev.content,
          ...patch,
          ...(setsCustomMedia && patch.hidePhotos === undefined ? { hidePhotos: false } : {}),
        },
      };
    });
  };

  const handleUndo = () => {
    if (history.length === 0) return;
    const previous = history[history.length - 1];
    setHistory((h) => h.slice(0, -1));
    setFuture((f) => [draft, ...f]);
    setDraft(previous);
  };

  const handleRedo = () => {
    if (future.length === 0) return;
    const next = future[0];
    setFuture((f) => f.slice(1));
    setHistory((h) => [...h, draft]);
    setDraft(next);
  };

  const handleManualSave = async (publishState?: boolean) => {
    const target = publishState !== undefined ? { ...draft, isPublished: publishState } : draft;
    setDraft(target);
    setSavingState('saving');
    try {
      await onSaveInvitation(target);
      lastSavedRef.current = JSON.stringify({
        content: target.content,
        styleOverrides: target.styleOverrides,
        sections: target.sections,
        templateId: target.templateId,
        isPublished: target.isPublished,
        slug: target.slug,
        title: target.title,
        music: target.music,
        seo: target.seo,
      });
      setHasUnsavedChanges(false);
      setSavingState('saved');
    } catch {
      setSavingState('error');
    }
  };
  manualSaveRef.current = () => {
    void handleManualSave();
  };

  const toggleSection = (id: string) => {
    commitChange((prev) => ({
      ...prev,
      sections: prev.sections.map((s) => (s.id === id ? { ...s, enabled: !s.enabled } : s)),
    }));
  };

  const moveSection = (index: number, direction: -1 | 1) => {
    commitChange((prev) => {
      const sorted = [...prev.sections].sort((a, b) => a.order - b.order);
      const targetIndex = index + direction;
      if (targetIndex < 0 || targetIndex >= sorted.length) return prev;
      const copy = [...sorted];
      const temp = copy[index];
      copy[index] = copy[targetIndex];
      copy[targetIndex] = temp;
      return {
        ...prev,
        sections: copy.map((s, idx) => ({ ...s, order: idx })),
      };
    });
  };

  // Love Story CRUD helpers
  const addLoveStoryItem = () => {
    const nextItem: LoveStoryItem = {
      id: makeItemId('story'),
      year: String(new Date().getFullYear()),
      title: 'Momen Spesial Kami',
      description: 'Ceritakan kisah singkat perjalanan cinta kalian di momen ini.',
    };
    commitChange((prev) => ({
      ...prev,
      content: {
        ...prev.content,
        loveStory: [...(prev.content.loveStory || []), nextItem],
      },
    }));
  };

  const updateLoveStoryItem = (id: string, patch: Partial<LoveStoryItem>) => {
    commitChange((prev) => ({
      ...prev,
      content: {
        ...prev.content,
        loveStory: (prev.content.loveStory || []).map((item) =>
          item.id === id ? { ...item, ...patch } : item
        ),
      },
    }));
  };

  const moveLoveStoryItem = (index: number, direction: -1 | 1) => {
    commitChange((prev) => {
      const list = [...(prev.content.loveStory || [])];
      const target = index + direction;
      if (target < 0 || target >= list.length) return prev;
      const temp = list[index];
      list[index] = list[target];
      list[target] = temp;
      return {
        ...prev,
        content: { ...prev.content, loveStory: list },
      };
    });
  };

  const removeLoveStoryItem = (id: string) => {
    commitChange((prev) => ({
      ...prev,
      content: {
        ...prev.content,
        loveStory: (prev.content.loveStory || []).filter((item) => item.id !== id),
      },
    }));
  };

  /** Smart WebP/JPEG client-side image compressor keeping photos crisp, fast, and Firestore-safe */
  const handleLocalImageUpload = async (
    file: File | undefined,
    onDone: (imageUrl: string) => void,
    options?: ImageCompressionOptions & { uploadToR2?: boolean }
  ) => {
    if (!file) return;
    const { uploadToR2, ...compressionOptions } = options || {};
    setCompressingPhoto(true);
    setPhotoError(null);
    try {
      const result = await compressImageFile(file, {
        maxWidth: 960,
        maxHeight: 1200,
        initialQuality: 0.8,
        maxTargetBytes: 135 * 1024,
        ...compressionOptions,
      });
      const savedPct = Math.max(
        0,
        Math.round((1 - result.compressedBytes / Math.max(1, result.originalBytes)) * 100)
      );

      let finalUrl = result.dataUrl;
      let uploadedPublic = false;
      if (uploadToR2) {
        try {
          const uploaded = await uploadImageToR2(result.dataUrl, {
            filename: file.name.replace(/\.[^/.]+$/, '') + (result.format === 'jpeg' ? '.jpg' : '.webp'),
          });
          finalUrl = uploaded.imageUrl;
          uploadedPublic = true;
        } catch {
          // Graceful fallback to local compressed data URL so user uploads never break
        }
      }

      setUploadNotice(
        uploadedPublic
          ? `Foto diunggah ke cloud (${result.format.toUpperCase()}): ${formatFileSize(result.originalBytes)} → ${formatFileSize(result.compressedBytes)} — siap tampil di share link WhatsApp!`
          : `Foto terkompresi (${result.format.toUpperCase()}): ${formatFileSize(result.originalBytes)} → ${formatFileSize(result.compressedBytes)}${savedPct > 0 ? ` (-${savedPct}%)` : ''}`
      );
      window.setTimeout(() => setUploadNotice(null), 4500);
      onDone(finalUrl);
    } catch {
      setPhotoError('Gagal memproses gambar. Pastikan file berupa JPG, PNG, atau WebP.');
    } finally {
      setCompressingPhoto(false);
    }
  };

  /** Upload multiple local gallery photos with automatic compression */
  const handleGalleryFilesUpload = async (files: FileList | null) => {
    if (!files || files.length === 0) return;
    setCompressingPhoto(true);
    setPhotoError(null);
    const compressedUrls: string[] = [];
    let totalOrig = 0;
    let totalComp = 0;

    try {
      const slice = Array.from(files).slice(0, 6);
      for (const file of slice) {
        const res = await compressImageFile(file, {
          maxWidth: 880,
          maxHeight: 1080,
          initialQuality: 0.78,
          maxTargetBytes: 110 * 1024,
        });
        compressedUrls.push(res.dataUrl);
        totalOrig += res.originalBytes;
        totalComp += res.compressedBytes;
      }
      if (compressedUrls.length > 0) {
        commitChange((prev) => ({
          ...prev,
          content: {
            ...prev.content,
            hidePhotos: false,
            galleryPhotos: [...(prev.content.galleryPhotos || []), ...compressedUrls],
          },
          sections: prev.sections.map((s) => (s.id === 'gallery' ? { ...s, enabled: true } : s)),
        }));
        setUploadNotice(
          `${compressedUrls.length} foto galeri terkompresi: ${formatFileSize(totalOrig)} → ${formatFileSize(totalComp)}`
        );
        window.setTimeout(() => setUploadNotice(null), 4500);
      }
    } catch {
      setPhotoError('Sebagian foto gagal dikompresi. Coba format JPG/PNG/WebP.');
    } finally {
      setCompressingPhoto(false);
    }
  };

  /** Upload audio directly to Cloudflare R2 and save to Firestore musicTracks library */
  const handleR2AudioUpload = async (file: File | undefined) => {
    if (!file) return;
    setMusicNotice(null);
    const maxBytes = r2Status?.maxAudioBytes || 10 * 1024 * 1024;
    if (file.size > maxBytes) {
      setMusicNotice({
        type: 'error',
        text: `Ukuran file ${formatFileSize(file.size)} melebihi batas maksimal ${formatFileSize(maxBytes)}.`,
      });
      return;
    }

    const user = auth.currentUser;
    if (!user) {
      setMusicNotice({
        type: 'error',
        text: 'Silakan masuk ke akun Anda terlebih dahulu untuk mengunggah musik ke Cloudflare R2.',
      });
      return;
    }

    const isSuperAdminEmail =
      (user.email || '').trim().toLowerCase() === BOOTSTRAPPED_SUPER_ADMIN_EMAIL;
    const cleanFallbackTitle = file.name.replace(/\.[^/.]+$/, '').replace(/[_-]+/g, ' ').trim();
    const finalTitle = uploadAudioTitle.trim() || cleanFallbackTitle || 'Musik Undangan';
    const finalArtist = uploadAudioArtist.trim() || (isSuperAdminEmail ? 'e-Moment Library' : 'Audio Unggahan');

    setUploadingAudioR2(true);
    try {
      const uploaded = await uploadAudioToR2(file, { title: finalTitle });
      const savedTrack = await saveMusicTrackDoc({
        title: uploaded.suggestedTitle || finalTitle,
        artist: finalArtist,
        category: uploadAudioCategory,
        mood: 'Cloudflare R2',
        audioUrl: uploaded.audioUrl,
        r2Key: uploaded.r2Key,
        fileSizeBytes: uploaded.fileSizeBytes,
        mimeType: uploaded.mimeType,
        isPublicLibrary: isSuperAdminEmail && uploadAsPublicLib,
        uploadedBy: user.uid,
        uploadedByEmail: user.email || '',
      });

      commitChange((p) => ({
        ...p,
        music: {
          enabled: true,
          autoplayOnOpen: p.music?.autoplayOnOpen ?? true,
          sourceType: 'url',
          audioUrl: savedTrack.audioUrl,
          trackId: savedTrack.id,
          trackTitle: savedTrack.title,
          artist: savedTrack.artist,
        },
      }));

      setUploadAudioTitle('');
      setUploadAudioArtist('');
      await refreshR2MusicLibrary();
      setMusicNotice({
        type: 'success',
        text: `Lagu "${savedTrack.title}" (${formatFileSize(savedTrack.fileSizeBytes)}) tersimpan di Cloudflare R2 & masuk ke Perpustakaan Musik! Jangan lupa klik Simpan pada undangan.`,
      });
    } catch (err) {
      setMusicNotice({
        type: 'error',
        text: err instanceof Error ? err.message : 'Gagal mengunggah file musik ke Cloudflare R2.',
      });
    } finally {
      setUploadingAudioR2(false);
    }
  };

  /** Handle local MP3/M4A/OGG audio upload with Firestore payload safety check (fallback if R2 not configured) */
  const handleLocalAudioUpload = (file: File | undefined) => {
    if (!file) return;
    setMusicNotice(null);
    const maxAudioBytes = 520 * 1024; // 520 KB so base64 stays safely under Firestore 1 MiB doc limit
    if (file.size > maxAudioBytes) {
      setMusicNotice({
        type: 'error',
        text: `Ukuran file ${formatFileSize(file.size)} melebihi batas unggah langsung 500 KB. Aktifkan Cloudflare R2 (hingga 10 MB) atau pilih lagu dari Perpustakaan.`,
      });
      return;
    }

    const ext = file.name.toLowerCase().split('.').pop() || '';
    const mimeByExt: Record<string, string> = {
      mp3: 'audio/mpeg',
      m4a: 'audio/mp4',
      ogg: 'audio/ogg',
      wav: 'audio/wav',
      aac: 'audio/aac',
      webm: 'audio/webm',
    };
    const isAudioType = file.type.startsWith('audio/') || Boolean(mimeByExt[ext]);
    if (!isAudioType) {
      setMusicNotice({
        type: 'error',
        text: 'Format file audio tidak dikenali. Gunakan file MP3, M4A, OGG, WAV, atau AAC.',
      });
      return;
    }

    const reader = new FileReader();
    reader.onload = () => {
      let dataUrl = typeof reader.result === 'string' ? reader.result : '';
      if (!dataUrl) {
        setMusicNotice({ type: 'error', text: 'File audio gagal dibaca oleh browser.' });
        return;
      }
      // Normalize Android Chrome empty / application/octet-stream Data URL MIME for valid audio extensions
      if (!dataUrl.startsWith('data:audio/') && mimeByExt[ext]) {
        const commaIdx = dataUrl.indexOf(',');
        if (commaIdx > -1) {
          dataUrl = `data:${mimeByExt[ext]};base64,${dataUrl.slice(commaIdx + 1)}`;
        }
      }
      if (!dataUrl.startsWith('data:audio/')) {
        setMusicNotice({
          type: 'error',
          text: 'Format file audio tidak dikenali. Gunakan file MP3, M4A, OGG, atau WAV.',
        });
        return;
      }
      const cleanName = file.name.replace(/\.[^/.]+$/, '').replace(/[_-]+/g, ' ').trim();
      commitChange((p) => ({
        ...p,
        music: {
          enabled: true,
          autoplayOnOpen: p.music?.autoplayOnOpen ?? true,
          sourceType: 'upload',
          audioUrl: dataUrl,
          trackId: undefined,
          trackTitle: cleanName || 'Musik Kustom Undangan',
          artist: 'Audio Unggahan',
        },
      }));
      setMusicNotice({
        type: 'success',
        text: `Audio "${cleanName || file.name}" (${formatFileSize(file.size)}) berhasil diunggah dan siap diputar! Jangan lupa tekan Simpan.`,
      });
    };
    reader.onerror = () => {
      setMusicNotice({ type: 'error', text: 'Gagal membaca file audio.' });
    };
    reader.readAsDataURL(file);
  };

  // Gift Account CRUD helpers
  const addGiftAccount = () => {
    const nextAcc: GiftAccount = {
      id: makeItemId('gift'),
      bankName: 'Bank BCA',
      accountNumber: '',
      accountHolder: `${draft.content.groomName} / ${draft.content.brideName}`,
    };
    commitChange((prev) => ({
      ...prev,
      content: {
        ...prev.content,
        giftAccounts: [...(prev.content.giftAccounts || []), nextAcc],
      },
    }));
  };

  const updateGiftAccount = (id: string, patch: Partial<GiftAccount>) => {
    commitChange((prev) => ({
      ...prev,
      content: {
        ...prev.content,
        giftAccounts: (prev.content.giftAccounts || []).map((acc) =>
          acc.id === id ? { ...acc, ...patch } : acc
        ),
      },
    }));
  };

  const removeGiftAccount = (id: string) => {
    commitChange((prev) => ({
      ...prev,
      content: {
        ...prev.content,
        giftAccounts: (prev.content.giftAccounts || []).filter((acc) => acc.id !== id),
      },
    }));
  };

  // Gallery Photo helpers
  const handleAddGalleryPhoto = () => {
    const trimmed = newPhotoUrl.trim();
    if (!trimmed) return;
    if (!isValidMediaUrl(trimmed)) {
      setPhotoError('Gunakan tautan foto valid yang diawali https:// atau http://');
      return;
    }
    setPhotoError(null);
    commitChange((prev) => ({
      ...prev,
      content: {
        ...prev.content,
        galleryPhotos: [...(prev.content.galleryPhotos || []), trimmed],
      },
    }));
    setNewPhotoUrl('');
  };

  const moveGalleryPhoto = (index: number, direction: -1 | 1) => {
    commitChange((prev) => {
      const list = [...(prev.content.galleryPhotos || [])];
      const target = index + direction;
      if (target < 0 || target >= list.length) return prev;
      const temp = list[index];
      list[index] = list[target];
      list[target] = temp;
      return {
        ...prev,
        content: { ...prev.content, galleryPhotos: list },
      };
    });
  };

  const removeGalleryPhoto = (index: number) => {
    commitChange((prev) => ({
      ...prev,
      content: {
        ...prev.content,
        galleryPhotos: (prev.content.galleryPhotos || []).filter((_, i) => i !== index),
      },
    }));
  };

  const syncReceptionWithCeremony = () => {
    updateContent({
      receptionDate: draft.content.ceremonyDate,
      receptionVenue: draft.content.ceremonyVenue,
      receptionAddress: draft.content.ceremonyAddress,
    });
    setCopiedSyncNotice(true);
    window.setTimeout(() => setCopiedSyncNotice(false), 1800);
  };

  const updateSectionBackdrop = (
    sectionId: SectionType,
    patch: Partial<SectionBackgroundConfig> | null
  ) => {
    commitChange((prev) => {
      const currentMap = { ...(prev.styleOverrides?.sectionBackgrounds || {}) };
      if (patch === null) {
        // Explicit empty imageUrl clears even template-provided defaults
        currentMap[sectionId] = {
          imageUrl: '',
          overlayTone: 'dark',
          overlayOpacity: 0.68,
          blurPx: 0,
        };
      } else {
        const existing = currentMap[sectionId] || {
          imageUrl: prev.content.coverPhoto || GENERATED_ASSETS.weddingCoupleHero,
          overlayTone: 'dark' as const,
          overlayOpacity: 0.68,
          blurPx: 1,
        };
        currentMap[sectionId] = { ...existing, ...patch };
      }
      return {
        ...prev,
        styleOverrides: {
          ...(prev.styleOverrides || {}),
          sectionBackgrounds: currentMap,
        },
      };
    });
  };

  const sortedSections = [...draft.sections].sort((a, b) => a.order - b.order);
  const overrides = draft.styleOverrides || {};
  const activeBlockDesign = resolveTemplateBlockDesign(template.layout.heroVariant, overrides);
  const resolvedEditorPortraits = resolveCouplePortraits(draft.content, {
    heroVariant: template.layout.heroVariant,
    isDark: template.theme.isDark,
    profileStyle: activeBlockDesign.profileStyle,
  });
  const quickBackdropPhotos = [
    ...(draft.content.coverPhoto || !draft.content.hidePhotos
      ? [{ label: 'Foto Sampul', url: draft.content.coverPhoto || GENERATED_ASSETS.weddingCoupleHero }]
      : []),
    { label: 'Foto Pria', url: resolvedEditorPortraits.groomPhoto },
    { label: 'Foto Wanita', url: resolvedEditorPortraits.bridePhoto },
    ...(draft.content.galleryPhotos || []).map((url, i) => ({
      label: `Galeri ${i + 1}`,
      url,
    })),
    ...MEDIA_PRESETS,
  ].filter(
    (item, index, arr) =>
      Boolean(item.url) && arr.findIndex((other) => other.url === item.url) === index
  );
  const resolvedStoryPhotoMode: StoryPhotoMode =
    draft.content.storyPhotoMode ||
    (activeBlockDesign.storyStyle === 'sand-story-spray' ||
    activeBlockDesign.storyStyle === 'highland-dome-story'
      ? 'single-cover'
      : activeBlockDesign.storyStyle === 'photo-magazine' ||
          (draft.content.loveStory || []).some((it) => Boolean(it.photoUrl?.trim()))
        ? 'per-story'
        : 'none');
  const inputCls =
    'mt-1 w-full px-2.5 py-1.5 rounded-lg border border-[#E4D9C7] bg-white text-xs text-[#24201C] focus:outline-none focus:border-[#B8894A]';

  return (
    <div className="space-y-4 min-w-0 overflow-x-clip pb-20 xl:pb-4">
      {/* Studio Top Bar — calm, hairline horizontal layout, sticky on desktop only */}
      <div className="xl:sticky xl:top-14 xl:z-20 bg-[#FAF7F2]/95 xl:backdrop-blur-sm border-b border-[#E3DACE] px-1 py-2.5 sm:py-3 flex flex-wrap items-center justify-between gap-3">
        {/* Left: Active invitation identity + quiet status */}
        <div className="flex items-center gap-2.5 min-w-0">
          <div className="min-w-0">
            <div className="flex items-center gap-2 min-w-0">
              <h1 className="font-serif text-lg sm:text-xl font-medium text-[#1E1B18] leading-tight truncate">
                {draft.title || 'Tanpa Judul'}
              </h1>
              {hasUnsavedChanges ? (
                <span className="text-[11px] font-medium text-[#9A6E2F] whitespace-nowrap shrink-0">
                  · Belum disimpan
                </span>
              ) : savingState === 'saved' ? (
                <span className="text-[11px] font-medium text-[#2F7D57] whitespace-nowrap shrink-0">
                  · Tersimpan
                </span>
              ) : savingState === 'error' ? (
                <span className="text-[11px] font-medium text-rose-700 whitespace-nowrap shrink-0">
                  · Gagal menyimpan
                </span>
              ) : null}
            </div>
            <p className="text-[11px] text-[#857A6E] truncate mt-0.5">
              e-moment.web.id/i/{draft.slug}
            </p>
          </div>
        </div>

        {/* Right: Quiet grouped controls + single clear Save action */}
        <div className="flex flex-wrap items-center gap-1.5 sm:gap-2">
          <div className="flex items-center">
            <button
              type="button"
              disabled={history.length === 0}
              onClick={handleUndo}
              title="Urungkan (Ctrl+Z)"
              aria-label="Urungkan"
              className="p-1.5 rounded-lg text-[#4A423A] disabled:opacity-30 hover:bg-[#EDE6DA] transition-colors"
            >
              <Undo2 className="w-4 h-4" />
            </button>
            <button
              type="button"
              disabled={future.length === 0}
              onClick={handleRedo}
              title="Ulangi"
              aria-label="Ulangi"
              className="p-1.5 rounded-lg text-[#4A423A] disabled:opacity-30 hover:bg-[#EDE6DA] transition-colors"
            >
              <Redo2 className="w-4 h-4" />
            </button>
          </div>

          <span className="hidden sm:block h-4 w-px bg-[#DDD3C4]" />

          <div className="flex items-center gap-0.5 bg-[#EFE9DF] rounded-lg p-0.5">
            <button
              type="button"
              onClick={() => setDevice('mobile')}
              aria-label="Pratinjau ponsel"
              className={`px-2 py-1 rounded-md text-[11px] font-medium inline-flex items-center gap-1 transition-colors ${
                device === 'mobile'
                  ? 'bg-white text-[#1E1B18] shadow-xs'
                  : 'text-[#756B61] hover:text-[#1E1B18]'
              }`}
            >
              <Smartphone className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Ponsel</span>
            </button>
            <button
              type="button"
              onClick={() => setDevice('desktop')}
              aria-label="Pratinjau desktop"
              className={`px-2 py-1 rounded-md text-[11px] font-medium inline-flex items-center gap-1 transition-colors ${
                device === 'desktop'
                  ? 'bg-white text-[#1E1B18] shadow-xs'
                  : 'text-[#756B61] hover:text-[#1E1B18]'
              }`}
            >
              <Monitor className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Desktop</span>
            </button>
          </div>

          <span className="hidden sm:block h-4 w-px bg-[#DDD3C4]" />

          <button
            type="button"
            onClick={() => setPreviewOpened((v) => !v)}
            className="px-2 py-1.5 text-[11px] font-medium text-[#544B42] hover:text-[#1E1B18] transition-colors whitespace-nowrap"
          >
            {previewOpened ? 'Sampul' : 'Isi'}
          </button>

          <button
            type="button"
            onClick={() => onOpenPublicSlug(draft.slug)}
            className="px-2 py-1.5 text-[11px] font-medium text-[#544B42] hover:text-[#1E1B18] inline-flex items-center gap-1 transition-colors whitespace-nowrap"
          >
            <ExternalLink className="w-3.5 h-3.5" />
            <span>Buka</span>
          </button>

          <button
            type="button"
            onClick={() => {
              const nextPublish = !draft.isPublished;
              requestConfirm({
                title: nextPublish ? 'Terbitkan Undangan?' : 'Pindahkan ke Draf?',
                description: nextPublish
                  ? `Undangan "${draft.title}" akan disimpan dan dapat diakses oleh semua tamu melalui tautan /i/${draft.slug}.`
                  : `Undangan "${draft.title}" tidak lagi tampil publik sementara dan akan disimpan sebagai draf.`,
                confirmLabel: nextPublish ? 'Ya, Terbitkan' : 'Ya, Jadikan Draf',
                tone: nextPublish ? 'success' : 'warning',
                onConfirm: () => handleManualSave(nextPublish),
              });
            }}
            className={`px-2.5 py-1.5 rounded-lg text-[11px] font-medium inline-flex items-center gap-1.5 transition-colors whitespace-nowrap ${
              draft.isPublished
                ? 'text-[#246346] hover:bg-[#E7F3EC]'
                : 'text-[#6D5229] hover:bg-[#F3E9D8]'
            }`}
          >
            <span
              className={`w-1.5 h-1.5 rounded-full ${
                draft.isPublished ? 'bg-[#2F7D57]' : 'bg-[#B8894A]'
              }`}
            />
            <span>{draft.isPublished ? 'Terbit' : 'Terbitkan'}</span>
          </button>

          <button
            type="button"
            disabled={savingState === 'saving'}
            onClick={() => void handleManualSave()}
            className={`ml-0.5 px-3.5 py-1.5 rounded-lg text-xs font-medium inline-flex items-center gap-1.5 whitespace-nowrap transition-colors disabled:opacity-60 ${
              hasUnsavedChanges
                ? 'bg-[#8F6732] hover:bg-[#7A5728] text-white'
                : 'bg-[#1E1B18] hover:bg-[#332E29] text-white'
            }`}
          >
            {savingState === 'saving' ? (
              <>
                <Loader2 className="w-3.5 h-3.5 animate-spin" />
                <span>Menyimpan</span>
              </>
            ) : (
              <>
                {savingState === 'saved' && !hasUnsavedChanges ? (
                  <Check className="w-3.5 h-3.5" />
                ) : (
                  <Save className="w-3.5 h-3.5" />
                )}
                <span>Simpan</span>
              </>
            )}
          </button>
        </div>
      </div>

      {/* Three-Panel Editor Workbench (Natural full-page scroll on mobile, viewport-fitted on xl desktop) */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-4 items-start">
        {/* LEFT PANEL: Complete Content, Sections, Media, Music, SEO */}
        <aside className="xl:col-span-4 bg-[#FFFDF9] border border-[#E6DDD0] rounded-xl overflow-hidden flex flex-col h-auto xl:h-[calc(100dvh-160px)] xl:min-h-[520px] xl:max-h-[840px]">
          {/* Clean underline tabs — zero icon-box clutter */}
          <div className="flex items-center border-b border-[#EAE1D3] px-2 bg-[#FFFDF9] shrink-0 overflow-x-auto">
            {(
              [
                { id: 'content', label: 'Data' },
                { id: 'sections', label: 'Bagian' },
                { id: 'media', label: 'Media' },
                { id: 'music', label: 'Musik' },
                { id: 'seo', label: 'Tautan' },
              ] as const
            ).map((tab) => {
              const active = leftTab === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setLeftTab(tab.id)}
                  className={`flex-1 min-w-[56px] py-3 px-2 text-xs transition-colors border-b-2 -mb-px whitespace-nowrap ${
                    active
                      ? 'border-[#1E1B18] text-[#1E1B18] font-semibold'
                      : 'border-transparent text-[#857A6E] hover:text-[#1E1B18] font-medium'
                  }`}
                >
                  {tab.label}
                </button>
              );
            })}
          </div>

          <div className="xl:flex-1 xl:min-h-0 p-4 xl:overflow-y-auto space-y-4 text-xs">
            {leftTab === 'content' && (
              <>
                {/* Quiet horizontal typographic sub-nav */}
                <div className="flex items-center gap-3.5 pb-2.5 border-b border-[#EFE7DA] overflow-x-auto">
                  {(
                    [
                      { id: 'cover', label: 'Sampul' },
                      { id: 'couple', label: 'Mempelai' },
                      { id: 'events', label: 'Acara' },
                      { id: 'story', label: 'Kisah' },
                      { id: 'gift', label: 'Hadiah' },
                      { id: 'closing', label: 'Penutup' },
                    ] as const
                  ).map((group) => {
                    const active = contentGroup === group.id;
                    return (
                      <button
                        key={group.id}
                        type="button"
                        onClick={() => setContentGroup(group.id)}
                        className={`text-[11px] pb-1 whitespace-nowrap shrink-0 transition-colors border-b ${
                          active
                            ? 'text-[#1E1B18] font-semibold border-[#B8894A]'
                            : 'text-[#857A6E] hover:text-[#1E1B18] font-medium border-transparent'
                        }`}
                      >
                        {group.label}
                      </button>
                    );
                  })}
                </div>

                {/* 1. SAMPUL & PEMBUKA */}
                {contentGroup === 'cover' && (
                  <div className="space-y-3">
                    <div className="flex items-center justify-between">
                      <h4 className="font-semibold text-[#24201C]">Sampul &amp; Kalimat Pembuka</h4>
                      <span className="text-[10px] text-[#8C8073]">Tampil di halaman awal</span>
                    </div>

                    <div>
                      <label className="text-[11px] text-[#756B61]">Judul Proyek Undangan</label>
                      <input
                        type="text"
                        value={draft.title}
                        onChange={(e) => commitChange((p) => ({ ...p, title: e.target.value }))}
                        placeholder="Contoh: Rizky & Sinta"
                        className={inputCls}
                      />
                    </div>

                    <div>
                      <label className="text-[11px] text-[#756B61]">Label Sampul (Tagline)</label>
                      <input
                        type="text"
                        value={draft.content.coverTagline || ''}
                        onChange={(e) => updateContent({ coverTagline: e.target.value })}
                        placeholder="UNDANGAN PERNIKAHAN"
                        className={inputCls}
                      />
                    </div>

                    <div>
                      <label className="text-[11px] text-[#756B61]">Kalimat Pengantar Undangan</label>
                      <textarea
                        rows={3}
                        value={draft.content.invitationHeadline || ''}
                        onChange={(e) => updateContent({ invitationHeadline: e.target.value })}
                        placeholder="Dengan memohon rahmat dan ridho Tuhan Yang Maha Esa, kami mengundang Bapak/Ibu/Saudara/i..."
                        className={inputCls}
                      />
                    </div>

                    <div>
                      <label className="text-[11px] text-[#756B61]">Kutipan / Ayat Pembuka</label>
                      <textarea
                        rows={3}
                        value={draft.content.openingQuote || ''}
                        onChange={(e) => updateContent({ openingQuote: e.target.value })}
                        placeholder="Dan di antara tanda-tanda kekuasaan-Nya..."
                        className={inputCls}
                      />
                    </div>

                    <div>
                      <label className="text-[11px] text-[#756B61]">Sumber Kutipan</label>
                      <input
                        type="text"
                        value={draft.content.openingQuoteSource || ''}
                        onChange={(e) => updateContent({ openingQuoteSource: e.target.value })}
                        placeholder="Contoh: QS. Ar-Rum : 21"
                        className={inputCls}
                      />
                    </div>
                  </div>
                )}

                {/* 2. MEMPELAI & ORANG TUA */}
                {contentGroup === 'couple' && (
                  <div className="space-y-4">
                    {uploadNotice && (
                      <div className="px-3 py-2 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-[11px] font-medium">
                        {uploadNotice}
                      </div>
                    )}
                    {photoError && (
                      <div className="px-3 py-2 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-[11px]">
                        {photoError}
                      </div>
                    )}

                    {/* Groom Card */}
                    <div className="p-3 rounded-xl border border-[#EAE1D3] bg-[#FAF7F2]/60 space-y-2.5">
                      <h4 className="font-semibold text-[#24201C] flex items-center gap-1.5">
                        <Heart className="w-3.5 h-3.5 text-[#B8894A]" /> Mempelai Pria
                      </h4>

                      {/* Groom Photo Upload + Link URL */}
                      <div className="p-2.5 rounded-xl bg-white border border-[#E4D9C7] space-y-2">
                        <div className="flex items-center gap-2.5">
                          {resolvedEditorPortraits.groomPhoto ? (
                            <img
                              src={resolvedEditorPortraits.groomPhoto}
                              alt={draft.content.groomName}
                              className="w-12 h-12 rounded-xl object-cover object-top border border-[#DDD3C3] shrink-0"
                            />
                          ) : (
                            <div className="w-12 h-12 rounded-xl border border-[#DDD3C3] bg-[#FAF7F2] text-[#756B61] font-serif text-lg flex items-center justify-center shrink-0">
                              {(draft.content.groomName || 'P')[0]}
                            </div>
                          )}
                          <div className="flex-1 min-w-0">
                            <p className="text-[11px] font-medium text-[#24201C]">
                              Foto Mempelai Pria
                              {draft.content.hidePhotos && !draft.content.groomPhoto ? (
                                <span className="ml-1.5 text-[10px] font-normal text-[#8C8073]">
                                  (Mode tanpa foto)
                                </span>
                              ) : !draft.content.groomPhoto ? (
                                <span className="ml-1.5 text-[10px] font-normal text-[#8C8073]">
                                  (Avatar bawaan)
                                </span>
                              ) : null}
                            </p>
                            <p className="text-[10px] text-[#8C8073]">
                              {draft.content.hidePhotos
                                ? 'Mengunggah foto otomatis keluar dari Mode Tanpa Foto'
                                : 'Jika kosong otomatis memakai avatar pria ilustrasi'}
                            </p>
                            <div className="flex flex-wrap items-center gap-1.5 mt-1.5">
                              <label className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-[#1E1B18] text-white text-[10px] font-medium cursor-pointer hover:bg-[#322D28]">
                                <Upload className="w-3 h-3" />
                                <span>{compressingPhoto ? 'Mengompres...' : 'Unggah Foto'}</span>
                                <input
                                  type="file"
                                  accept="image/*"
                                  className="hidden"
                                  onChange={(e) => {
                                    handleLocalImageUpload(
                                      e.target.files?.[0],
                                      (dataUrl) => updateContent({ groomPhoto: dataUrl }),
                                      { maxWidth: 800, maxHeight: 1000, maxTargetBytes: 120 * 1024 }
                                    );
                                    e.target.value = '';
                                  }}
                                />
                              </label>
                              {draft.content.groomPhoto && (
                                <button
                                  type="button"
                                  onClick={() =>
                                    requestConfirm({
                                      title: 'Gunakan Avatar Pria Bawaan?',
                                      description:
                                        'Foto kustom mempelai pria akan dihapus dan diganti kembali dengan avatar ilustrasi bawaan.',
                                      confirmLabel: 'Ya, Pakai Avatar',
                                      tone: 'warning',
                                      onConfirm: () => updateContent({ groomPhoto: '' }),
                                    })
                                  }
                                  className="px-2 py-1 rounded-lg border border-[#E4D9C7] text-[10px] text-rose-600 hover:bg-rose-50"
                                >
                                  Pakai Avatar
                                </button>
                              )}
                            </div>
                          </div>
                        </div>
                        <input
                          type="url"
                          value={
                            draft.content.groomPhoto?.startsWith('data:')
                              ? ''
                              : draft.content.groomPhoto || ''
                          }
                          onChange={(e) => updateContent({ groomPhoto: e.target.value })}
                          placeholder={
                            draft.content.groomPhoto?.startsWith('data:')
                              ? 'Foto lokal terunggah (tempel URL jika ingin ganti)'
                              : 'Atau tempel link URL foto https://...'
                          }
                          className={inputCls}
                        />
                      </div>

                      <div className="grid grid-cols-2 gap-2">
                        <div>
                          <label className="text-[11px] text-[#756B61]">Nama Panggilan</label>
                          <input
                            type="text"
                            value={draft.content.groomName}
                            onChange={(e) =>
                              commitChange((p) => ({
                                ...p,
                                title: `${e.target.value} & ${p.content.brideName}`,
                                content: { ...p.content, groomName: e.target.value },
                              }))
                            }
                            placeholder="Rizky"
                            className={inputCls}
                          />
                        </div>
                        <div>
                          <label className="text-[11px] text-[#756B61]">Instagram</label>
                          <input
                            type="text"
                            value={draft.content.groomInstagram || ''}
                            onChange={(e) => updateContent({ groomInstagram: e.target.value })}
                            placeholder="@rizkypratama"
                            className={inputCls}
                          />
                        </div>
                      </div>

                      <div>
                        <label className="text-[11px] text-[#756B61]">Nama Lengkap &amp; Gelar</label>
                        <input
                          type="text"
                          value={draft.content.groomFullName}
                          onChange={(e) => updateContent({ groomFullName: e.target.value })}
                          placeholder="Rizky Pratama, S.T."
                          className={inputCls}
                        />
                      </div>

                      <div>
                        <label className="text-[11px] text-[#756B61]">Bio / Keterangan Singkat</label>
                        <textarea
                          rows={2}
                          value={draft.content.groomBio || ''}
                          onChange={(e) => updateContent({ groomBio: e.target.value })}
                          placeholder="Putra pertama dari keluarga..."
                          className={inputCls}
                        />
                      </div>

                      <div className="grid grid-cols-2 gap-2 pt-1">
                        <div>
                          <label className="text-[11px] text-[#756B61]">Nama Ayah</label>
                          <input
                            type="text"
                            value={draft.content.groomFather || ''}
                            onChange={(e) => updateContent({ groomFather: e.target.value })}
                            placeholder="Bpk. Hendra Wijaya"
                            className={inputCls}
                          />
                        </div>
                        <div>
                          <label className="text-[11px] text-[#756B61]">Nama Ibu</label>
                          <input
                            type="text"
                            value={draft.content.groomMother || ''}
                            onChange={(e) => updateContent({ groomMother: e.target.value })}
                            placeholder="Ibu Dewi Kartika"
                            className={inputCls}
                          />
                        </div>
                      </div>
                    </div>

                    {/* Bride Card */}
                    <div className="p-3 rounded-xl border border-[#EAE1D3] bg-[#FAF7F2]/60 space-y-2.5">
                      <h4 className="font-semibold text-[#24201C] flex items-center gap-1.5">
                        <Heart className="w-3.5 h-3.5 text-[#B8894A]" /> Mempelai Wanita
                      </h4>

                      {/* Bride Photo Upload + Link URL */}
                      <div className="p-2.5 rounded-xl bg-white border border-[#E4D9C7] space-y-2">
                        <div className="flex items-center gap-2.5">
                          {resolvedEditorPortraits.bridePhoto ? (
                            <img
                              src={resolvedEditorPortraits.bridePhoto}
                              alt={draft.content.brideName}
                              className="w-12 h-12 rounded-xl object-cover object-top border border-[#DDD3C3] shrink-0"
                            />
                          ) : (
                            <div className="w-12 h-12 rounded-xl border border-[#DDD3C3] bg-[#FAF7F2] text-[#756B61] font-serif text-lg flex items-center justify-center shrink-0">
                              {(draft.content.brideName || 'W')[0]}
                            </div>
                          )}
                          <div className="flex-1 min-w-0">
                            <p className="text-[11px] font-medium text-[#24201C]">
                              Foto Mempelai Wanita
                              {draft.content.hidePhotos && !draft.content.bridePhoto ? (
                                <span className="ml-1.5 text-[10px] font-normal text-[#8C8073]">
                                  (Mode tanpa foto)
                                </span>
                              ) : !draft.content.bridePhoto ? (
                                <span className="ml-1.5 text-[10px] font-normal text-[#8C8073]">
                                  (Avatar bawaan)
                                </span>
                              ) : null}
                            </p>
                            <p className="text-[10px] text-[#8C8073]">
                              {draft.content.hidePhotos
                                ? 'Mengunggah foto otomatis keluar dari Mode Tanpa Foto'
                                : 'Jika kosong otomatis memakai avatar wanita ilustrasi'}
                            </p>
                            <div className="flex flex-wrap items-center gap-1.5 mt-1.5">
                              <label className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-[#1E1B18] text-white text-[10px] font-medium cursor-pointer hover:bg-[#322D28]">
                                <Upload className="w-3 h-3" />
                                <span>{compressingPhoto ? 'Mengompres...' : 'Unggah Foto'}</span>
                                <input
                                  type="file"
                                  accept="image/*"
                                  className="hidden"
                                  onChange={(e) => {
                                    handleLocalImageUpload(
                                      e.target.files?.[0],
                                      (dataUrl) => updateContent({ bridePhoto: dataUrl }),
                                      { maxWidth: 800, maxHeight: 1000, maxTargetBytes: 120 * 1024 }
                                    );
                                    e.target.value = '';
                                  }}
                                />
                              </label>
                              {draft.content.bridePhoto && (
                                <button
                                  type="button"
                                  onClick={() =>
                                    requestConfirm({
                                      title: 'Gunakan Avatar Wanita Bawaan?',
                                      description:
                                        'Foto kustom mempelai wanita akan dihapus dan diganti kembali dengan avatar ilustrasi bawaan.',
                                      confirmLabel: 'Ya, Pakai Avatar',
                                      tone: 'warning',
                                      onConfirm: () => updateContent({ bridePhoto: '' }),
                                    })
                                  }
                                  className="px-2 py-1 rounded-lg border border-[#E4D9C7] text-[10px] text-rose-600 hover:bg-rose-50"
                                >
                                  Pakai Avatar
                                </button>
                              )}
                            </div>
                          </div>
                        </div>
                        <input
                          type="url"
                          value={
                            draft.content.bridePhoto?.startsWith('data:')
                              ? ''
                              : draft.content.bridePhoto || ''
                          }
                          onChange={(e) => updateContent({ bridePhoto: e.target.value })}
                          placeholder={
                            draft.content.bridePhoto?.startsWith('data:')
                              ? 'Foto lokal terunggah (tempel URL jika ingin ganti)'
                              : 'Atau tempel link URL foto https://...'
                          }
                          className={inputCls}
                        />
                      </div>

                      <div className="grid grid-cols-2 gap-2">
                        <div>
                          <label className="text-[11px] text-[#756B61]">Nama Panggilan</label>
                          <input
                            type="text"
                            value={draft.content.brideName}
                            onChange={(e) =>
                              commitChange((p) => ({
                                ...p,
                                title: `${p.content.groomName} & ${e.target.value}`,
                                content: { ...p.content, brideName: e.target.value },
                              }))
                            }
                            placeholder="Sinta"
                            className={inputCls}
                          />
                        </div>
                        <div>
                          <label className="text-[11px] text-[#756B61]">Instagram</label>
                          <input
                            type="text"
                            value={draft.content.brideInstagram || ''}
                            onChange={(e) => updateContent({ brideInstagram: e.target.value })}
                            placeholder="@sintamaharani"
                            className={inputCls}
                          />
                        </div>
                      </div>

                      <div>
                        <label className="text-[11px] text-[#756B61]">Nama Lengkap &amp; Gelar</label>
                        <input
                          type="text"
                          value={draft.content.brideFullName}
                          onChange={(e) => updateContent({ brideFullName: e.target.value })}
                          placeholder="Sinta Maharani, S.Ds."
                          className={inputCls}
                        />
                      </div>

                      <div>
                        <label className="text-[11px] text-[#756B61]">Bio / Keterangan Singkat</label>
                        <textarea
                          rows={2}
                          value={draft.content.brideBio || ''}
                          onChange={(e) => updateContent({ brideBio: e.target.value })}
                          placeholder="Putri kedua dari keluarga..."
                          className={inputCls}
                        />
                      </div>

                      <div className="grid grid-cols-2 gap-2 pt-1">
                        <div>
                          <label className="text-[11px] text-[#756B61]">Nama Ayah</label>
                          <input
                            type="text"
                            value={draft.content.brideFather || ''}
                            onChange={(e) => updateContent({ brideFather: e.target.value })}
                            placeholder="Bpk. Agus Santoso"
                            className={inputCls}
                          />
                        </div>
                        <div>
                          <label className="text-[11px] text-[#756B61]">Nama Ibu</label>
                          <input
                            type="text"
                            value={draft.content.brideMother || ''}
                            onChange={(e) => updateContent({ brideMother: e.target.value })}
                            placeholder="Ibu Ratna Sari"
                            className={inputCls}
                          />
                        </div>
                      </div>
                    </div>
                  </div>
                )}

                {/* 3. JADWAL ACARA & GOOGLE MAPS */}
                {contentGroup === 'events' && (
                  <div className="space-y-4">
                    <div>
                      <label className="text-[11px] font-medium text-[#756B61]">
                        Tanggal &amp; Jam Target Hitung Mundur
                      </label>
                      <input
                        type="datetime-local"
                        value={draft.content.weddingDateIso || ''}
                        onChange={(e) => updateContent({ weddingDateIso: e.target.value })}
                        className={inputCls}
                      />
                    </div>

                    {/* Ceremony */}
                    <div className="p-3 rounded-xl border border-[#EAE1D3] bg-[#FAF7F2]/60 space-y-2.5">
                      <h4 className="font-semibold text-[#24201C]">Acara 1 (Akad / Pemberkatan)</h4>
                      <div>
                        <label className="text-[11px] text-[#756B61]">Judul Acara</label>
                        <input
                          type="text"
                          value={draft.content.ceremonyTitle || ''}
                          onChange={(e) => updateContent({ ceremonyTitle: e.target.value })}
                          placeholder="Akad Nikah"
                          className={inputCls}
                        />
                      </div>
                      <div className="grid grid-cols-2 gap-2">
                        <div>
                          <label className="text-[11px] text-[#756B61]">Tanggal</label>
                          <input
                            type="text"
                            value={draft.content.ceremonyDate || ''}
                            onChange={(e) => updateContent({ ceremonyDate: e.target.value })}
                            placeholder="Minggu, 25 Januari 2026"
                            className={inputCls}
                          />
                        </div>
                        <div>
                          <label className="text-[11px] text-[#756B61]">Waktu</label>
                          <input
                            type="text"
                            value={draft.content.ceremonyTime || ''}
                            onChange={(e) => updateContent({ ceremonyTime: e.target.value })}
                            placeholder="08.00 – 10.00 WIB"
                            className={inputCls}
                          />
                        </div>
                      </div>
                      <div>
                        <label className="text-[11px] text-[#756B61]">Nama Gedung / Tempat</label>
                        <input
                          type="text"
                          value={draft.content.ceremonyVenue || ''}
                          onChange={(e) => updateContent({ ceremonyVenue: e.target.value })}
                          placeholder="Masjid / Gedung Sukma Indah"
                          className={inputCls}
                        />
                      </div>
                      <div>
                        <label className="text-[11px] text-[#756B61]">Alamat Lengkap</label>
                        <textarea
                          rows={2}
                          value={draft.content.ceremonyAddress || ''}
                          onChange={(e) => updateContent({ ceremonyAddress: e.target.value })}
                          placeholder="Jl. Melati No. 12, Bandung"
                          className={inputCls}
                        />
                      </div>
                    </div>

                    {/* Reception */}
                    <div className="p-3 rounded-xl border border-[#EAE1D3] bg-[#FAF7F2]/60 space-y-2.5">
                      <div className="flex items-center justify-between gap-2">
                        <h4 className="font-semibold text-[#24201C]">Acara 2 (Resepsi)</h4>
                        <button
                          type="button"
                          onClick={syncReceptionWithCeremony}
                          className="text-[10px] font-medium text-[#A67C3D] hover:underline inline-flex items-center gap-1"
                        >
                          {copiedSyncNotice ? (
                            <>
                              <Check className="w-3 h-3" /> Disamakan
                            </>
                          ) : (
                            <>
                              <Copy className="w-3 h-3" /> Samakan Lokasi Akad
                            </>
                          )}
                        </button>
                      </div>
                      <div>
                        <label className="text-[11px] text-[#756B61]">Judul Acara</label>
                        <input
                          type="text"
                          value={draft.content.receptionTitle || ''}
                          onChange={(e) => updateContent({ receptionTitle: e.target.value })}
                          placeholder="Resepsi Pernikahan"
                          className={inputCls}
                        />
                      </div>
                      <div className="grid grid-cols-2 gap-2">
                        <div>
                          <label className="text-[11px] text-[#756B61]">Tanggal</label>
                          <input
                            type="text"
                            value={draft.content.receptionDate || ''}
                            onChange={(e) => updateContent({ receptionDate: e.target.value })}
                            placeholder="Minggu, 25 Januari 2026"
                            className={inputCls}
                          />
                        </div>
                        <div>
                          <label className="text-[11px] text-[#756B61]">Waktu</label>
                          <input
                            type="text"
                            value={draft.content.receptionTime || ''}
                            onChange={(e) => updateContent({ receptionTime: e.target.value })}
                            placeholder="11.00 – 15.00 WIB"
                            className={inputCls}
                          />
                        </div>
                      </div>
                      <div>
                        <label className="text-[11px] text-[#756B61]">Nama Gedung / Tempat</label>
                        <input
                          type="text"
                          value={draft.content.receptionVenue || ''}
                          onChange={(e) => updateContent({ receptionVenue: e.target.value })}
                          placeholder="Ballroom Hotel / Gedung Resepsi"
                          className={inputCls}
                        />
                      </div>
                      <div>
                        <label className="text-[11px] text-[#756B61]">Alamat Lengkap</label>
                        <textarea
                          rows={2}
                          value={draft.content.receptionAddress || ''}
                          onChange={(e) => updateContent({ receptionAddress: e.target.value })}
                          placeholder="Jl. Melati No. 12, Bandung"
                          className={inputCls}
                        />
                      </div>
                    </div>

                    {/* Google Maps */}
                    <div className="p-3 rounded-xl border border-[#EAE1D3] bg-[#FAF7F2]/60 space-y-2.5">
                      <h4 className="font-semibold text-[#24201C] flex items-center gap-1.5">
                        <MapPin className="w-3.5 h-3.5 text-[#B8894A]" /> Peta Lokasi (Google Maps)
                      </h4>
                      <div>
                        <label className="text-[11px] text-[#756B61]">Kata Kunci Peta Embed</label>
                        <input
                          type="text"
                          value={draft.content.mapsQuery || ''}
                          onChange={(e) => updateContent({ mapsQuery: e.target.value })}
                          placeholder="Gedung Sukma Indah Bandung"
                          className={inputCls}
                        />
                      </div>
                      <div>
                        <label className="text-[11px] text-[#756B61]">Tautan Tombol Google Maps</label>
                        <input
                          type="url"
                          value={draft.content.mapsUrl || ''}
                          onChange={(e) => {
                            const val = e.target.value;
                            if (!isValidExternalHttpUrl(val)) {
                              setMapsUrlError('Tautan harus diawali https:// atau http://');
                            } else {
                              setMapsUrlError(null);
                            }
                            updateContent({ mapsUrl: val });
                          }}
                          placeholder="https://maps.google.com/?q=..."
                          className={inputCls}
                        />
                        {mapsUrlError && (
                          <p className="mt-1 text-[11px] text-rose-600">{mapsUrlError}</p>
                        )}
                      </div>
                    </div>
                  </div>
                )}

                {/* 4. KISAH CINTA */}
                {contentGroup === 'story' && (
                  <div className="space-y-3">
                    <div className="flex items-center justify-between gap-2">
                      <div>
                        <h4 className="font-semibold text-[#24201C]">Perjalanan Kisah Cinta</h4>
                        <p className="text-[11px] text-[#756B61]">
                          Tambahkan momen penting pertemuan hingga hari pernikahan beserta fotonya.
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={addLoveStoryItem}
                        className="px-2.5 py-1.5 rounded-lg bg-[#1E1B18] text-white text-[11px] font-medium inline-flex items-center gap-1 shrink-0 hover:opacity-90"
                      >
                        <Plus className="w-3.5 h-3.5" /> Tambah
                      </button>
                    </div>

                    {/* Mode Foto Section Cerita */}
                    <div className="p-3 rounded-xl border border-[#EAE1D3] bg-[#FAF7F2]/80 space-y-2.5">
                      <div>
                        <span className="text-[11px] font-semibold text-[#24201C] block">
                          Tampilan Foto Kisah Cinta
                        </span>
                        <span className="text-[10px] text-[#756B61]">
                          Pilih tampilkan 1 foto cover untuk seluruh cerita, foto di setiap momen, atau tanpa foto.
                        </span>
                      </div>
                      <div className="grid grid-cols-3 gap-1.5">
                        {(
                          [
                            { id: 'single-cover', label: '1 Foto Cover' },
                            { id: 'per-story', label: 'Per Cerita' },
                            { id: 'none', label: 'Tanpa Foto' },
                          ] as { id: StoryPhotoMode; label: string }[]
                        ).map((opt) => (
                          <button
                            key={opt.id}
                            type="button"
                            onClick={() => updateContent({ storyPhotoMode: opt.id })}
                            className={`py-1.5 px-2 rounded-lg border text-[11px] font-medium transition-colors ${
                              resolvedStoryPhotoMode === opt.id
                                ? 'bg-[#1E1B18] text-white border-[#1E1B18]'
                                : 'bg-white border-[#E4D9C7] text-[#595047] hover:border-[#B8894A]'
                            }`}
                          >
                            {opt.label}
                          </button>
                        ))}
                      </div>

                      {resolvedStoryPhotoMode === 'single-cover' && (
                        <div className="pt-2 border-t border-[#EAE1D3] space-y-2">
                          <div className="flex items-center gap-2.5">
                            <img
                              src={
                                draft.content.storyCoverPhoto ||
                                draft.content.galleryPhotos?.[0] ||
                                draft.content.coverPhoto ||
                                GENERATED_ASSETS.weddingCoupleHero
                              }
                              alt="Foto Cover Kisah Cinta"
                              className="w-16 h-11 rounded-lg object-cover border border-[#DDD3C3] shrink-0"
                            />
                            <div className="min-w-0 flex-1 space-y-1">
                              <div className="flex items-center justify-between gap-1">
                                <label className="text-[10px] font-medium text-[#756B61]">
                                  Foto Cover Keseluruhan Cerita
                                </label>
                                <label className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-white border border-[#E4D9C7] text-[10px] font-medium text-[#24201C] hover:border-[#B8894A] cursor-pointer">
                                  <Upload className="w-3 h-3 text-[#A67C3D]" />
                                  <span>Unggah</span>
                                  <input
                                    type="file"
                                    accept="image/*"
                                    className="hidden"
                                    onChange={(e) => {
                                      handleLocalImageUpload(e.target.files?.[0], (dataUrl) =>
                                        updateContent({
                                          storyPhotoMode: 'single-cover',
                                          storyCoverPhoto: dataUrl,
                                        })
                                      );
                                      e.target.value = '';
                                    }}
                                  />
                                </label>
                              </div>
                              <input
                                type="url"
                                value={draft.content.storyCoverPhoto || ''}
                                onChange={(e) =>
                                  updateContent({
                                    storyPhotoMode: 'single-cover',
                                    storyCoverPhoto: e.target.value,
                                  })
                                }
                                placeholder="https://... (kosongkan untuk pakai foto galeri pertama)"
                                className={inputCls}
                              />
                            </div>
                          </div>
                          <div className="flex flex-wrap gap-1">
                            {quickBackdropPhotos.slice(0, 6).map((p) => (
                              <button
                                key={p.label}
                                type="button"
                                onClick={() =>
                                  updateContent({
                                    storyPhotoMode: 'single-cover',
                                    storyCoverPhoto: p.url,
                                  })
                                }
                                className={`px-2 py-0.5 rounded-md border text-[10px] transition-colors ${
                                  draft.content.storyCoverPhoto === p.url
                                    ? 'bg-[#B8894A] text-white border-[#B8894A]'
                                    : 'bg-white border-[#E4D9C7] text-[#595047] hover:border-[#B8894A]'
                                }`}
                              >
                                {p.label}
                              </button>
                            ))}
                          </div>
                        </div>
                      )}
                    </div>

                    {(draft.content.loveStory || []).length === 0 ? (
                      <div className="p-4 rounded-xl border border-dashed border-[#DDD3C3] text-center text-[#756B61]">
                        Belum ada kisah cinta. Klik <strong>Tambah</strong> untuk membuat momen pertama.
                      </div>
                    ) : (
                      <div className="space-y-2.5">
                        {(draft.content.loveStory || []).map((item, idx) => (
                          <div
                            key={item.id}
                            className="p-3 rounded-xl border border-[#EAE1D3] bg-[#FAF7F2]/60 space-y-2"
                          >
                            <div className="flex items-center justify-between gap-2">
                              <span className="text-[11px] font-semibold text-[#A67C3D]">
                                Momen #{idx + 1}
                              </span>
                              <div className="flex items-center gap-1">
                                <button
                                  type="button"
                                  onClick={() => moveLoveStoryItem(idx, -1)}
                                  disabled={idx === 0}
                                  title="Pindah ke atas"
                                  className="p-1 rounded hover:bg-white disabled:opacity-30"
                                >
                                  <ArrowUp className="w-3 h-3" />
                                </button>
                                <button
                                  type="button"
                                  onClick={() => moveLoveStoryItem(idx, 1)}
                                  disabled={idx === (draft.content.loveStory || []).length - 1}
                                  title="Pindah ke bawah"
                                  className="p-1 rounded hover:bg-white disabled:opacity-30"
                                >
                                  <ArrowDown className="w-3 h-3" />
                                </button>
                                <button
                                  type="button"
                                  onClick={() =>
                                    requestConfirm({
                                      title: 'Hapus Momen Kisah Cinta?',
                                      description: `Momen "${item.title || `#${idx + 1}`}" akan dihapus dari alur kisah cinta Anda.`,
                                      confirmLabel: 'Ya, Hapus',
                                      tone: 'danger',
                                      onConfirm: () => removeLoveStoryItem(item.id),
                                    })
                                  }
                                  title="Hapus momen"
                                  className="p-1 rounded text-rose-600 hover:bg-rose-50"
                                >
                                  <Trash2 className="w-3.5 h-3.5" />
                                </button>
                              </div>
                            </div>

                            <div className="grid grid-cols-3 gap-2">
                              <div>
                                <label className="text-[11px] text-[#756B61]">Tahun</label>
                                <input
                                  type="text"
                                  value={item.year}
                                  onChange={(e) =>
                                    updateLoveStoryItem(item.id, { year: e.target.value })
                                  }
                                  placeholder="2022"
                                  className={inputCls}
                                />
                              </div>
                              <div className="col-span-2">
                                <label className="text-[11px] text-[#756B61]">Judul Momen</label>
                                <input
                                  type="text"
                                  value={item.title}
                                  onChange={(e) =>
                                    updateLoveStoryItem(item.id, { title: e.target.value })
                                  }
                                  placeholder="Pertemuan Pertama"
                                  className={inputCls}
                                />
                              </div>
                            </div>

                            <div>
                              <label className="text-[11px] text-[#756B61]">Cerita Singkat</label>
                              <textarea
                                rows={2}
                                value={item.description}
                                onChange={(e) =>
                                  updateLoveStoryItem(item.id, { description: e.target.value })
                                }
                                placeholder="Tuliskan kenangan manis di momen ini..."
                                className={inputCls}
                              />
                            </div>

                            {resolvedStoryPhotoMode === 'per-story' && (
                              <div className="pt-2 border-t border-[#EAE1D3] space-y-1.5">
                                <div className="flex items-center gap-2">
                                  {item.photoUrl ? (
                                    <img
                                      src={item.photoUrl}
                                      alt={item.title}
                                      className="w-12 h-9 rounded-lg object-cover border border-[#DDD3C3] shrink-0"
                                    />
                                  ) : (
                                    <div className="w-12 h-9 rounded-lg border border-dashed border-[#D8CBB7] bg-white flex items-center justify-center text-[#9A8F82] shrink-0">
                                      <ImageIcon className="w-3.5 h-3.5" />
                                    </div>
                                  )}
                                  <div className="min-w-0 flex-1">
                                    <div className="flex items-center justify-between gap-1">
                                      <label className="text-[10px] font-medium text-[#756B61]">
                                        Foto Momen #{idx + 1}
                                      </label>
                                      <div className="flex items-center gap-1">
                                        <label className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-white border border-[#E4D9C7] text-[10px] font-medium text-[#24201C] hover:border-[#B8894A] cursor-pointer">
                                          <Upload className="w-3 h-3 text-[#A67C3D]" />
                                          <span>Unggah</span>
                                          <input
                                            type="file"
                                            accept="image/*"
                                            className="hidden"
                                            onChange={(e) => {
                                              handleLocalImageUpload(
                                                e.target.files?.[0],
                                                (dataUrl) =>
                                                  updateLoveStoryItem(item.id, { photoUrl: dataUrl })
                                              );
                                              e.target.value = '';
                                            }}
                                          />
                                        </label>
                                        {item.photoUrl && (
                                          <button
                                            type="button"
                                            onClick={() =>
                                              requestConfirm({
                                                title: 'Hapus Foto Momen?',
                                                description: `Foto untuk momen "${item.title || `#${idx + 1}`}" akan dilepas dari kisah cinta ini.`,
                                                confirmLabel: 'Ya, Hapus',
                                                tone: 'danger',
                                                onConfirm: () =>
                                                  updateLoveStoryItem(item.id, { photoUrl: '' }),
                                              })
                                            }
                                            className="text-[10px] text-rose-600 hover:underline px-1"
                                          >
                                            Hapus
                                          </button>
                                        )}
                                      </div>
                                    </div>
                                    <input
                                      type="url"
                                      value={item.photoUrl || ''}
                                      onChange={(e) =>
                                        updateLoveStoryItem(item.id, { photoUrl: e.target.value })
                                      }
                                      placeholder="Tempel URL foto atau unggah di atas..."
                                      className={inputCls}
                                    />
                                  </div>
                                </div>
                                <div className="flex flex-wrap gap-1">
                                  {quickBackdropPhotos.slice(0, 5).map((p) => (
                                    <button
                                      key={p.label}
                                      type="button"
                                      onClick={() =>
                                        updateLoveStoryItem(item.id, { photoUrl: p.url })
                                      }
                                      className={`px-1.5 py-0.5 rounded-md border text-[10px] transition-colors ${
                                        item.photoUrl === p.url
                                          ? 'bg-[#B8894A] text-white border-[#B8894A]'
                                          : 'bg-white border-[#E4D9C7] text-[#595047] hover:border-[#B8894A]'
                                      }`}
                                    >
                                      {p.label}
                                    </button>
                                  ))}
                                </div>
                              </div>
                            )}
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                )}

                {/* 5. AMPLOP & HADIAH DIGITAL */}
                {contentGroup === 'gift' && (
                  <div className="space-y-3">
                    <div>
                      <h4 className="font-semibold text-[#24201C] mb-1">Hadiah &amp; Amplop Digital</h4>
                      <label className="text-[11px] text-[#756B61]">Catatan Pengantar Hadiah</label>
                      <textarea
                        rows={3}
                        value={draft.content.giftNote || ''}
                        onChange={(e) => updateContent({ giftNote: e.target.value })}
                        placeholder="Doa restu Anda merupakan karunia terindah bagi kami..."
                        className={inputCls}
                      />
                    </div>

                    <div className="flex items-center justify-between pt-2 border-t border-[#EFE7DA]">
                      <h5 className="font-semibold text-[#24201C]">Daftar Rekening / E-Wallet</h5>
                      <button
                        type="button"
                        onClick={addGiftAccount}
                        className="px-2.5 py-1.5 rounded-lg bg-[#1E1B18] text-white text-[11px] font-medium inline-flex items-center gap-1 hover:opacity-90"
                      >
                        <Plus className="w-3.5 h-3.5" /> Tambah Rekening
                      </button>
                    </div>

                    {(draft.content.giftAccounts || []).length === 0 ? (
                      <div className="p-4 rounded-xl border border-dashed border-[#DDD3C3] text-center text-[#756B61]">
                        Belum ada rekening hadiah digital.
                      </div>
                    ) : (
                      <div className="space-y-2.5">
                        {(draft.content.giftAccounts || []).map((acc, idx) => (
                          <div
                            key={acc.id}
                            className="p-3 rounded-xl border border-[#EAE1D3] bg-[#FAF7F2]/60 space-y-2"
                          >
                            <div className="flex items-center justify-between">
                              <span className="text-[11px] font-semibold text-[#A67C3D]">
                                Rekening #{idx + 1}
                              </span>
                              <button
                                type="button"
                                onClick={() =>
                                  requestConfirm({
                                    title: 'Hapus Rekening Hadiah?',
                                    description: `Rekening ${acc.bankName || `#${idx + 1}`} akan dihapus dari bagian hadiah digital.`,
                                    confirmLabel: 'Ya, Hapus',
                                    tone: 'danger',
                                    onConfirm: () => removeGiftAccount(acc.id),
                                  })
                                }
                                title="Hapus rekening"
                                className="p-1 rounded text-rose-600 hover:bg-rose-50"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            </div>
                            <div>
                              <label className="text-[11px] text-[#756B61]">Nama Bank / E-Wallet</label>
                              <input
                                type="text"
                                value={acc.bankName}
                                onChange={(e) =>
                                  updateGiftAccount(acc.id, { bankName: e.target.value })
                                }
                                placeholder="Bank BCA / Mandiri / GoPay / OVO"
                                className={inputCls}
                              />
                            </div>
                            <div>
                              <label className="text-[11px] text-[#756B61]">Nomor Rekening / HP</label>
                              <input
                                type="text"
                                value={acc.accountNumber}
                                onChange={(e) =>
                                  updateGiftAccount(acc.id, { accountNumber: e.target.value })
                                }
                                placeholder="1234 5678 90"
                                className={`${inputCls} font-mono`}
                              />
                            </div>
                            <div>
                              <label className="text-[11px] text-[#756B61]">Atas Nama Pemilik</label>
                              <input
                                type="text"
                                value={acc.accountHolder}
                                onChange={(e) =>
                                  updateGiftAccount(acc.id, { accountHolder: e.target.value })
                                }
                                placeholder="Rizky Pratama"
                                className={inputCls}
                              />
                            </div>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                )}

                {/* 6. PENUTUP */}
                {contentGroup === 'closing' && (
                  <div className="space-y-3">
                    <h4 className="font-semibold text-[#24201C]">Pesan Penutup &amp; Terima Kasih</h4>
                    <div>
                      <label className="text-[11px] text-[#756B61]">Kalimat Penutup</label>
                      <textarea
                        rows={4}
                        value={draft.content.closingMessage || ''}
                        onChange={(e) => updateContent({ closingMessage: e.target.value })}
                        placeholder="Merupakan suatu kehormatan dan kebahagiaan bagi kami apabila Bapak/Ibu/Saudara/i berkenan hadir..."
                        className={inputCls}
                      />
                    </div>
                    <div>
                      <label className="text-[11px] text-[#756B61]">Nama / Tanda Tangan Penutup</label>
                      <input
                        type="text"
                        value={draft.content.closingSignature || ''}
                        onChange={(e) => updateContent({ closingSignature: e.target.value })}
                        placeholder={`${draft.content.groomName} & ${draft.content.brideName}`}
                        className={inputCls}
                      />
                    </div>
                  </div>
                )}
              </>
            )}

            {/* SECTIONS TAB — Visibilitas, Urutan & Foto Latar per Bagian */}
            {leftTab === 'sections' && (
              <div className="space-y-2">
                <div className="flex items-center justify-between mb-1">
                  <p className="text-[11px] text-[#756B61]">
                    Atur urutan, visibilitas, atau pasang foto sebagai latar belakang tiap bagian.
                  </p>
                  <span className="text-[11px] font-medium text-[#A67C3D] shrink-0 ml-2">
                    {sortedSections.filter((s) => s.enabled).length} aktif
                  </span>
                </div>
                {sortedSections.map((sec, idx) => {
                  const supportsBackdrop = BACKDROP_SUPPORTED_SECTIONS.includes(sec.id);
                  const customBg = overrides.sectionBackgrounds?.[sec.id];
                  const defaultBg = activeBlockDesign.defaultSectionBackgrounds?.[sec.id];
                  const effectiveBg =
                    overrides.sectionBackgrounds && sec.id in overrides.sectionBackgrounds
                      ? customBg?.imageUrl?.trim()
                        ? customBg
                        : undefined
                      : defaultBg?.imageUrl?.trim()
                        ? defaultBg
                        : undefined;
                  const isExpanded = expandedBackdropSection === sec.id;

                  return (
                    <div
                      key={sec.id}
                      className="rounded-xl border border-[#EFE7DA] bg-white overflow-hidden"
                    >
                      <div className="flex items-center justify-between gap-2 p-2">
                        <button
                          type="button"
                          onClick={() => toggleSection(sec.id)}
                          className="flex items-center gap-2 text-left min-w-0 flex-1"
                        >
                          {sec.enabled ? (
                            <Eye className="w-3.5 h-3.5 text-[#2F7D57] shrink-0" />
                          ) : (
                            <EyeOff className="w-3.5 h-3.5 text-[#A79E93] shrink-0" />
                          )}
                          <span
                            className={`truncate ${
                              sec.enabled ? 'text-[#24201C] font-medium' : 'text-[#9A8F83] line-through'
                            }`}
                          >
                            {sec.label}
                          </span>
                        </button>
                        <div className="flex items-center gap-1 shrink-0">
                          {supportsBackdrop && (
                            <button
                              type="button"
                              onClick={() => {
                                setExpandedBackdropSection(isExpanded ? null : sec.id);
                                if (!isExpanded) scrollPreviewToSection(sec.id);
                              }}
                              title="Atur foto sebagai latar bagian ini"
                              className={`px-2 py-1 rounded-lg border text-[10px] font-medium inline-flex items-center gap-1 transition-colors ${
                                effectiveBg
                                  ? 'bg-[#F8F1E4] border-[#C89D58] text-[#8F6526]'
                                  : isExpanded
                                    ? 'bg-[#1E1B18] border-[#1E1B18] text-white'
                                    : 'bg-[#FAF7F2] border-[#E6DCCB] text-[#6B6156] hover:border-[#B8894A]'
                              }`}
                            >
                              <ImageIcon className="w-3 h-3" />
                              <span>{effectiveBg ? 'Berfoto' : 'Latar'}</span>
                            </button>
                          )}
                          <button
                            type="button"
                            onClick={() => moveSection(idx, -1)}
                            disabled={idx === 0}
                            className="p-1 rounded hover:bg-[#FAF7F2] disabled:opacity-30"
                            title="Pindah ke atas"
                          >
                            <ArrowUp className="w-3 h-3" />
                          </button>
                          <button
                            type="button"
                            onClick={() => moveSection(idx, 1)}
                            disabled={idx === sortedSections.length - 1}
                            className="p-1 rounded hover:bg-[#FAF7F2] disabled:opacity-30"
                            title="Pindah ke bawah"
                          >
                            <ArrowDown className="w-3 h-3" />
                          </button>
                        </div>
                      </div>

                      {supportsBackdrop && isExpanded && (
                        <div className="p-3 border-t border-[#EFE7DA] bg-[#FAF7F2]/80 space-y-2.5">
                          <div className="flex items-center justify-between">
                            <span className="text-[11px] font-semibold text-[#24201C]">
                              Foto Latar · {sec.label}
                            </span>
                            {effectiveBg && (
                              <button
                                type="button"
                                onClick={() =>
                                  requestConfirm({
                                    title: 'Hapus Foto Latar Bagian?',
                                    description: `Foto latar pada bagian "${sec.label}" akan dihapus dan dikembalikan ke warna/latar standar template.`,
                                    confirmLabel: 'Ya, Hapus',
                                    tone: 'warning',
                                    onConfirm: () => updateSectionBackdrop(sec.id, null),
                                  })
                                }
                                className="text-[10px] font-medium text-rose-600 hover:underline"
                              >
                                Hapus Foto Latar
                              </button>
                            )}
                          </div>

                          <div className="grid grid-cols-4 gap-1.5">
                            {quickBackdropPhotos.slice(0, 8).map((preset) => {
                              const active = effectiveBg?.imageUrl === preset.url;
                              return (
                                <button
                                  key={`${sec.id}-${preset.label}`}
                                  type="button"
                                  onClick={() => {
                                    updateSectionBackdrop(sec.id, {
                                      imageUrl: preset.url,
                                      overlayTone: effectiveBg?.overlayTone || 'dark',
                                      overlayOpacity: effectiveBg?.overlayOpacity ?? 0.68,
                                      blurPx: effectiveBg?.blurPx ?? 1,
                                    });
                                    scrollPreviewToSection(sec.id);
                                  }}
                                  className={`rounded-lg overflow-hidden border text-left transition-colors ${
                                    active
                                      ? 'border-[#B8894A] ring-1 ring-[#B8894A]'
                                      : 'border-[#E4D9C7] hover:border-[#B8894A]'
                                  }`}
                                >
                                  <img
                                    src={preset.url}
                                    alt={preset.label}
                                    className="w-full h-10 object-cover"
                                  />
                                  <span className="block px-1 py-0.5 text-[9px] bg-white truncate">
                                    {preset.label}
                                  </span>
                                </button>
                              );
                            })}
                          </div>

                          <div>
                            <label className="text-[10px] text-[#756B61]">Atau Tempel URL Foto Sendiri</label>
                            <input
                              type="url"
                              value={effectiveBg?.imageUrl || ''}
                              onChange={(e) =>
                                updateSectionBackdrop(sec.id, {
                                  imageUrl: e.target.value,
                                  overlayTone: effectiveBg?.overlayTone || 'dark',
                                  overlayOpacity: effectiveBg?.overlayOpacity ?? 0.68,
                                  blurPx: effectiveBg?.blurPx ?? 1,
                                })
                              }
                              placeholder="https://..."
                              className={inputCls}
                            />
                          </div>

                          {effectiveBg && (
                            <div className="space-y-2 pt-1">
                              <div>
                                <label className="text-[10px] text-[#756B61]">Nuansa Lapisan Teks</label>
                                <div className="grid grid-cols-3 gap-1 mt-1">
                                  {(
                                    [
                                      { id: 'dark', label: 'Gelap' },
                                      { id: 'light', label: 'Terang' },
                                      { id: 'theme', label: 'Warna Tema' },
                                    ] as const
                                  ).map((tone) => (
                                    <button
                                      key={tone.id}
                                      type="button"
                                      onClick={() =>
                                        updateSectionBackdrop(sec.id, { overlayTone: tone.id })
                                      }
                                      className={`py-1 rounded-lg border text-[10px] font-medium ${
                                        effectiveBg.overlayTone === tone.id
                                          ? 'bg-[#1E1B18] text-white border-[#1E1B18]'
                                          : 'bg-white border-[#E4D9C7] text-[#595047]'
                                      }`}
                                    >
                                      {tone.label}
                                    </button>
                                  ))}
                                </div>
                              </div>

                              <div className="grid grid-cols-2 gap-2">
                                <div>
                                  <div className="flex justify-between text-[10px] text-[#756B61]">
                                    <span>Kepekatan</span>
                                    <span className="font-mono tabular-nums">
                                      {Math.round((effectiveBg.overlayOpacity ?? 0.68) * 100)}%
                                    </span>
                                  </div>
                                  <input
                                    type="range"
                                    min={15}
                                    max={88}
                                    value={Math.round((effectiveBg.overlayOpacity ?? 0.55) * 100)}
                                    onChange={(e) =>
                                      updateSectionBackdrop(sec.id, {
                                        overlayOpacity: Number(e.target.value) / 100,
                                      })
                                    }
                                    className="w-full accent-[#B8894A] mt-1"
                                  />
                                </div>
                                <div>
                                  <div className="flex justify-between text-[10px] text-[#756B61]">
                                    <span>Efek Blur</span>
                                    <span className="font-mono tabular-nums">
                                      {effectiveBg.blurPx ?? 0}px
                                    </span>
                                  </div>
                                  <input
                                    type="range"
                                    min={0}
                                    max={6}
                                    value={effectiveBg.blurPx ?? 0}
                                    onChange={(e) =>
                                      updateSectionBackdrop(sec.id, {
                                        blurPx: Number(e.target.value),
                                      })
                                    }
                                    className="w-full accent-[#B8894A] mt-1"
                                  />
                                </div>
                              </div>
                            </div>
                          )}
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            )}

            {/* MEDIA & GALLERY TAB */}
            {leftTab === 'media' && (
              <div className="space-y-4">
                {uploadNotice && (
                  <div className="px-3 py-2 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-[11px] font-medium">
                    {uploadNotice}
                  </div>
                )}

                {/* Photo-Free / Typographic Monogram Mode */}
                <div className="p-3 rounded-xl border border-[#E4D9C7] bg-[#FAF7F2]/80 space-y-2">
                  <div className="flex items-center justify-between gap-2">
                    <div>
                      <p className="font-semibold text-[#24201C] text-xs">
                        Mode Tanpa Foto (Tipografi &amp; Monogram)
                      </p>
                      <p className="text-[10px] text-[#8C8073] mt-0.5 leading-relaxed">
                        Aktifkan bila mempelai tidak ingin menampilkan foto di sampul, profil, maupun galeri.
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        const nextHide = !Boolean(draft.content.hidePhotos);
                        commitChange((prev) => ({
                          ...prev,
                          content: {
                            ...prev.content,
                            hidePhotos: nextHide,
                            ...(nextHide
                              ? {
                                  coverPhoto: '',
                                  groomPhoto: '',
                                  bridePhoto: '',
                                  galleryPhotos: [],
                                }
                              : {}),
                          },
                          sections: nextHide
                            ? prev.sections.map((s) =>
                                s.id === 'gallery' ? { ...s, enabled: false } : s
                              )
                            : prev.sections,
                        }));
                      }}
                      className={`shrink-0 px-3 py-1.5 rounded-lg text-[10px] font-semibold border transition-colors ${
                        draft.content.hidePhotos
                          ? 'bg-[#1E1B18] text-white border-[#1E1B18]'
                          : 'bg-white text-[#24201C] border-[#DDD3C3] hover:bg-[#F5EFE6]'
                      }`}
                    >
                      {draft.content.hidePhotos ? 'Aktif (Tanpa Foto)' : 'Nonaktif'}
                    </button>
                  </div>
                </div>

                {/* Cover Photo */}
                <div className="space-y-2">
                  <div className="flex items-center justify-between">
                    <h4 className="font-semibold text-[#24201C]">Foto Sampul Utama</h4>
                    <label className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-[#1E1B18] text-white text-[10px] font-medium cursor-pointer hover:bg-[#322D28]">
                      <Upload className="w-3 h-3" />
                      <span>{compressingPhoto ? 'Mengompres...' : 'Unggah Foto'}</span>
                      <input
                        type="file"
                        accept="image/*"
                        className="hidden"
                        onChange={(e) => {
                          handleLocalImageUpload(
                            e.target.files?.[0],
                            (imageUrl) => updateContent({ coverPhoto: imageUrl }),
                            {
                              maxWidth: 1080,
                              maxHeight: 1350,
                              maxTargetBytes: 220 * 1024,
                              preferJpeg: true,
                              uploadToR2: true,
                            }
                          );
                          e.target.value = '';
                        }}
                      />
                    </label>
                  </div>
                  <div>
                    <label className="text-[11px] text-[#756B61]">Atau URL Foto Sampul</label>
                    <input
                      type="url"
                      value={
                        draft.content.coverPhoto?.startsWith('data:')
                          ? ''
                          : draft.content.coverPhoto || ''
                      }
                      onChange={(e) => updateContent({ coverPhoto: e.target.value })}
                      placeholder={
                        draft.content.coverPhoto?.startsWith('data:')
                          ? 'Foto lokal terunggah (tempel URL jika ingin ganti)'
                          : 'https://...'
                      }
                      className={inputCls}
                    />
                  </div>
                  <div className="grid grid-cols-3 gap-2 pt-1">
                    {MEDIA_PRESETS.map((preset) => (
                      <button
                        key={preset.label}
                        type="button"
                        onClick={() => updateContent({ coverPhoto: preset.url })}
                        className={`rounded-xl overflow-hidden border text-left transition-colors ${
                          draft.content.coverPhoto === preset.url
                            ? 'border-[#B8894A] ring-1 ring-[#B8894A]'
                            : 'border-[#E4D9C7] hover:border-[#B8894A]'
                        }`}
                      >
                        <img
                          src={preset.url}
                          alt={preset.label}
                          className="w-full h-12 object-cover"
                        />
                        <span className="block px-1.5 py-1 text-[10px] bg-white truncate">
                          {preset.label}
                        </span>
                      </button>
                    ))}
                  </div>
                </div>

                {/* Aesthetic Ornament Backdrops */}
                <div className="pt-3 border-t border-[#EFE7DA] space-y-2">
                  <div className="flex items-center justify-between">
                    <h4 className="font-semibold text-[#24201C]">Aset Latar &amp; Ornamen</h4>
                    {overrides.backgroundImage && (
                      <button
                        type="button"
                        onClick={() =>
                          requestConfirm({
                            title: 'Reset Latar Kertas Bawaan?',
                            description:
                              'Tekstur latar kustom akan dihapus dan dikembalikan ke latar standar template aktif.',
                            confirmLabel: 'Ya, Reset',
                            tone: 'warning',
                            onConfirm: () =>
                              commitChange((p) => {
                                const nextStyle = { ...(p.styleOverrides || {}) };
                                delete nextStyle.backgroundImage;
                                return { ...p, styleOverrides: nextStyle };
                              }),
                          })
                        }
                        className="text-[10px] text-[#8C8073] hover:text-[#24201C] underline"
                      >
                        Reset Bawaan
                      </button>
                    )}
                  </div>
                  <div className="grid grid-cols-3 gap-2">
                    {ORNAMENT_BACKDROP_PRESETS.map((bg) => (
                      <button
                        key={bg.label}
                        type="button"
                        onClick={() =>
                          commitChange((p) => ({
                            ...p,
                            styleOverrides: { ...(p.styleOverrides || {}), backgroundImage: bg.url },
                          }))
                        }
                        className={`rounded-xl overflow-hidden border text-left transition-colors ${
                          overrides.backgroundImage === bg.url
                            ? 'border-[#B8894A] ring-1 ring-[#B8894A]'
                            : 'border-[#E4D9C7] hover:border-[#B8894A]'
                        }`}
                      >
                        <img src={bg.url} alt={bg.label} className="w-full h-14 object-cover" />
                        <span className="block px-1.5 py-1 text-[10px] bg-white truncate">
                          {bg.label}
                        </span>
                      </button>
                    ))}
                  </div>
                </div>

                {/* Couple Portraits */}
                <div className="pt-3 border-t border-[#EFE7DA] space-y-2.5">
                  <h4 className="font-semibold text-[#24201C]">Foto Profil Mempelai</h4>
                  <div className="p-2.5 rounded-xl border border-[#EAE1D3] bg-[#FAF7F2]/60 space-y-2">
                    <div className="flex items-center gap-2.5">
                      {resolvedEditorPortraits.groomPhoto ? (
                        <img
                          src={resolvedEditorPortraits.groomPhoto}
                          alt={draft.content.groomName}
                          className="w-11 h-11 rounded-full object-cover object-top border border-[#DDD3C3] shrink-0"
                        />
                      ) : (
                        <div className="w-11 h-11 rounded-full border border-[#DDD3C3] bg-white text-[#756B61] font-serif text-base flex items-center justify-center shrink-0">
                          {(draft.content.groomName || 'P')[0]}
                        </div>
                      )}
                      <div className="min-w-0 flex-1">
                        <p className="text-[11px] font-medium text-[#24201C]">
                          Mempelai Pria ({draft.content.groomName})
                        </p>
                        <div className="flex flex-wrap items-center gap-1.5 mt-1">
                          <label className="inline-flex items-center gap-1 px-2 py-1 rounded-lg bg-[#1E1B18] text-white text-[10px] font-medium cursor-pointer hover:bg-[#322D28]">
                            <Upload className="w-3 h-3" />
                            <span>Unggah Foto</span>
                            <input
                              type="file"
                              accept="image/*"
                              className="hidden"
                              onChange={(e) => {
                                handleLocalImageUpload(
                                  e.target.files?.[0],
                                  (dataUrl) => updateContent({ groomPhoto: dataUrl }),
                                  { maxWidth: 800, maxHeight: 1000, maxTargetBytes: 120 * 1024 }
                                );
                                e.target.value = '';
                              }}
                            />
                          </label>
                          {draft.content.groomPhoto ? (
                            <button
                              type="button"
                              onClick={() =>
                                requestConfirm({
                                  title: 'Gunakan Avatar Pria Bawaan?',
                                  description:
                                    'Foto kustom mempelai pria akan dihapus dan diganti dengan avatar bawaan.',
                                  confirmLabel: 'Ya, Pakai Avatar',
                                  tone: 'warning',
                                  onConfirm: () => updateContent({ groomPhoto: '' }),
                                })
                              }
                              className="text-[10px] text-rose-600 hover:underline"
                            >
                              Pakai Avatar
                            </button>
                          ) : (
                            <span className="text-[10px] text-[#8C8073]">Avatar bawaan aktif</span>
                          )}
                        </div>
                      </div>
                    </div>
                    <input
                      type="url"
                      value={
                        draft.content.groomPhoto?.startsWith('data:')
                          ? ''
                          : draft.content.groomPhoto || ''
                      }
                      onChange={(e) => updateContent({ groomPhoto: e.target.value })}
                      placeholder={
                        draft.content.groomPhoto?.startsWith('data:')
                          ? 'Foto lokal tersimpan (tempel URL untuk ganti)'
                          : 'https://...'
                      }
                      className={inputCls}
                    />
                  </div>
                  <div className="p-2.5 rounded-xl border border-[#EAE1D3] bg-[#FAF7F2]/60 space-y-2">
                    <div className="flex items-center gap-2.5">
                      {resolvedEditorPortraits.bridePhoto ? (
                        <img
                          src={resolvedEditorPortraits.bridePhoto}
                          alt={draft.content.brideName}
                          className="w-11 h-11 rounded-full object-cover object-top border border-[#DDD3C3] shrink-0"
                        />
                      ) : (
                        <div className="w-11 h-11 rounded-full border border-[#DDD3C3] bg-white text-[#756B61] font-serif text-base flex items-center justify-center shrink-0">
                          {(draft.content.brideName || 'W')[0]}
                        </div>
                      )}
                      <div className="min-w-0 flex-1">
                        <p className="text-[11px] font-medium text-[#24201C]">
                          Mempelai Wanita ({draft.content.brideName})
                        </p>
                        <div className="flex flex-wrap items-center gap-1.5 mt-1">
                          <label className="inline-flex items-center gap-1 px-2 py-1 rounded-lg bg-[#1E1B18] text-white text-[10px] font-medium cursor-pointer hover:bg-[#322D28]">
                            <Upload className="w-3 h-3" />
                            <span>Unggah Foto</span>
                            <input
                              type="file"
                              accept="image/*"
                              className="hidden"
                              onChange={(e) => {
                                handleLocalImageUpload(
                                  e.target.files?.[0],
                                  (dataUrl) => updateContent({ bridePhoto: dataUrl }),
                                  { maxWidth: 800, maxHeight: 1000, maxTargetBytes: 120 * 1024 }
                                );
                                e.target.value = '';
                              }}
                            />
                          </label>
                          {draft.content.bridePhoto ? (
                            <button
                              type="button"
                              onClick={() =>
                                requestConfirm({
                                  title: 'Gunakan Avatar Wanita Bawaan?',
                                  description:
                                    'Foto kustom mempelai wanita akan dihapus dan diganti dengan avatar bawaan.',
                                  confirmLabel: 'Ya, Pakai Avatar',
                                  tone: 'warning',
                                  onConfirm: () => updateContent({ bridePhoto: '' }),
                                })
                              }
                              className="text-[10px] text-rose-600 hover:underline"
                            >
                              Pakai Avatar
                            </button>
                          ) : (
                            <span className="text-[10px] text-[#8C8073]">Avatar bawaan aktif</span>
                          )}
                        </div>
                      </div>
                    </div>
                    <input
                      type="url"
                      value={
                        draft.content.bridePhoto?.startsWith('data:')
                          ? ''
                          : draft.content.bridePhoto || ''
                      }
                      onChange={(e) => updateContent({ bridePhoto: e.target.value })}
                      placeholder={
                        draft.content.bridePhoto?.startsWith('data:')
                          ? 'Foto lokal tersimpan (tempel URL untuk ganti)'
                          : 'https://...'
                      }
                      className={inputCls}
                    />
                  </div>
                </div>

                {/* Gallery Photos */}
                <div className="pt-3 border-t border-[#EFE7DA] space-y-2.5">
                  <div className="flex items-center justify-between">
                    <h4 className="font-semibold text-[#24201C]">
                      Galeri Foto ({(draft.content.galleryPhotos || []).length})
                    </h4>
                    <label className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-[#1E1B18] text-white text-[10px] font-medium cursor-pointer hover:bg-[#322D28]">
                      <Upload className="w-3 h-3" />
                      <span>{compressingPhoto ? 'Mengompres...' : 'Unggah Foto'}</span>
                      <input
                        type="file"
                        accept="image/*"
                        multiple
                        className="hidden"
                        onChange={(e) => {
                          handleGalleryFilesUpload(e.target.files);
                          e.target.value = '';
                        }}
                      />
                    </label>
                  </div>

                  <div className="flex gap-1.5">
                    <input
                      type="url"
                      value={newPhotoUrl}
                      onChange={(e) => {
                        setNewPhotoUrl(e.target.value);
                        if (photoError) setPhotoError(null);
                      }}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter') {
                          e.preventDefault();
                          handleAddGalleryPhoto();
                        }
                      }}
                      placeholder="Atau tempel URL foto https://..."
                      className="flex-1 px-2.5 py-1.5 rounded-lg border border-[#E4D9C7] bg-white text-xs focus:outline-none focus:border-[#B8894A]"
                    />
                    <button
                      type="button"
                      onClick={handleAddGalleryPhoto}
                      className="px-3 py-1.5 rounded-lg bg-[#1E1B18] text-white font-medium shrink-0"
                    >
                      Tambah
                    </button>
                  </div>
                  {photoError && <p className="text-[11px] text-rose-600">{photoError}</p>}

                  {(draft.content.galleryPhotos || []).length === 0 ? (
                    <div className="p-4 rounded-xl border border-dashed border-[#DDD3C3] text-center text-[#756B61]">
                      Belum ada foto di galeri undangan.
                    </div>
                  ) : (
                    <div className="space-y-2">
                      {(draft.content.galleryPhotos || []).map((photoUrl, idx) => (
                        <div
                          key={`${photoUrl.slice(0, 48)}-${idx}`}
                          className="flex items-center gap-2 p-2 rounded-xl border border-[#EAE1D3] bg-white"
                        >
                          <img
                            src={photoUrl}
                            alt={`Galeri ${idx + 1}`}
                            className="w-12 h-12 rounded-lg object-cover border border-[#EFE7DA] shrink-0"
                          />
                          <div className="min-w-0 flex-1">
                            <p className="text-[11px] font-medium text-[#24201C]">
                              Foto Galeri #{idx + 1}
                            </p>
                            <p className="text-[10px] text-[#8C8073] truncate">
                              {photoUrl.startsWith('data:') ? 'Foto lokal terkompresi' : photoUrl}
                            </p>
                          </div>
                          <div className="flex items-center gap-0.5 shrink-0">
                            <button
                              type="button"
                              onClick={() => moveGalleryPhoto(idx, -1)}
                              disabled={idx === 0}
                              title="Geser ke atas"
                              className="p-1 rounded hover:bg-[#FAF7F2] disabled:opacity-30"
                            >
                              <ArrowUp className="w-3 h-3" />
                            </button>
                            <button
                              type="button"
                              onClick={() => moveGalleryPhoto(idx, 1)}
                              disabled={idx === (draft.content.galleryPhotos || []).length - 1}
                              title="Geser ke bawah"
                              className="p-1 rounded hover:bg-[#FAF7F2] disabled:opacity-30"
                            >
                              <ArrowDown className="w-3 h-3" />
                            </button>
                            <button
                              type="button"
                              onClick={() =>
                                requestConfirm({
                                  title: 'Hapus Foto dari Galeri?',
                                  description: `Foto #${idx + 1} akan dihapus dari daftar galeri undangan ini.`,
                                  confirmLabel: 'Ya, Hapus',
                                  tone: 'danger',
                                  onConfirm: () => removeGalleryPhoto(idx),
                                })
                              }
                              title="Hapus foto"
                              className="p-1 rounded text-rose-600 hover:bg-rose-50"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            )}

            {/* MUSIC TAB */}
            {leftTab === 'music' && (
              <div className="space-y-3.5">
                <h4 className="font-semibold text-[#24201C]">Musik Latar Undangan</h4>
                <label className="flex items-center justify-between p-3 rounded-xl border border-[#EAE1D3] bg-white cursor-pointer">
                  <span>Aktifkan Musik Romantis</span>
                  <input
                    type="checkbox"
                    checked={draft.music?.enabled ?? true}
                    onChange={(e) =>
                      commitChange((p) => ({
                        ...p,
                        music: {
                          trackId: p.music?.trackId || WEDDING_MUSIC_LIBRARY[0].id,
                          trackTitle: p.music?.trackTitle || WEDDING_MUSIC_LIBRARY[0].title,
                          artist: p.music?.artist || WEDDING_MUSIC_LIBRARY[0].artist,
                          autoplayOnOpen: p.music?.autoplayOnOpen ?? true,
                          sourceType: p.music?.sourceType || 'library',
                          audioUrl: p.music?.audioUrl,
                          enabled: e.target.checked,
                        },
                      }))
                    }
                  />
                </label>

                <label className="flex items-center justify-between p-3 rounded-xl border border-[#EAE1D3] bg-white cursor-pointer">
                  <span>Putar Otomatis Saat Undangan Dibuka</span>
                  <input
                    type="checkbox"
                    checked={draft.music?.autoplayOnOpen ?? true}
                    onChange={(e) =>
                      commitChange((p) => ({
                        ...p,
                        music: {
                          enabled: p.music?.enabled ?? true,
                          trackId: p.music?.trackId || WEDDING_MUSIC_LIBRARY[0].id,
                          trackTitle: p.music?.trackTitle || WEDDING_MUSIC_LIBRARY[0].title,
                          artist: p.music?.artist || WEDDING_MUSIC_LIBRARY[0].artist,
                          sourceType: p.music?.sourceType || 'library',
                          audioUrl: p.music?.audioUrl,
                          autoplayOnOpen: e.target.checked,
                        },
                      }))
                    }
                  />
                </label>

                {/* Music Source Mode Switcher */}
                <div className="space-y-1.5">
                  <label className="text-[11px] font-medium text-[#756B61]">Sumber Musik Latar</label>
                  <div className="grid grid-cols-2 gap-2">
                    {(
                      [
                        { id: 'library', label: 'Perpustakaan', icon: Music },
                        { id: 'upload', label: 'Unggah MP3', icon: Upload },
                      ] as const
                    ).map((modeOpt) => {
                      const Icon = modeOpt.icon;
                      const active = musicPanelTab === modeOpt.id;
                      return (
                        <button
                          key={modeOpt.id}
                          type="button"
                          onClick={() => {
                            setMusicNotice(null);
                            setMusicPanelTab(modeOpt.id);
                          }}
                          className={`py-2 px-2 rounded-xl border text-[11px] font-medium flex items-center justify-center gap-1.5 transition-colors ${
                            active
                              ? 'bg-[#1E1B18] text-white border-[#1E1B18]'
                              : 'bg-white border-[#E4D9C7] text-[#595047] hover:border-[#B8894A]'
                          }`}
                        >
                          <Icon className="w-3.5 h-3.5" />
                          <span>{modeOpt.label}</span>
                        </button>
                      );
                    })}
                  </div>
                </div>

                {musicNotice && (
                  <div
                    className={`p-2.5 rounded-xl border text-[11px] leading-relaxed ${
                      musicNotice.type === 'success'
                        ? 'bg-emerald-50 border-emerald-200 text-emerald-800'
                        : 'bg-rose-50 border-rose-200 text-rose-700'
                    }`}
                  >
                    {musicNotice.text}
                  </div>
                )}

                {/* LIBRARY MODE */}
                {musicPanelTab === 'library' && (
                  <div className="space-y-3">
                    {/* Cloudflare R2 Music Library */}
                    {(loadingR2Tracks || r2Tracks.length > 0) && (
                      <div className="space-y-1.5">
                        <div className="flex items-center justify-between">
                          <span className="text-[11px] font-semibold text-[#24201C]">
                            Perpustakaan Cloudflare R2 ({r2Tracks.length})
                          </span>
                          <span className="text-[10px] text-[#B8894A] font-medium">MP3 Asli</span>
                        </div>
                        {loadingR2Tracks && r2Tracks.length === 0 ? (
                          <div className="p-3 rounded-xl border border-[#EAE1D3] bg-white text-[11px] text-[#756B61]">
                            Memuat daftar lagu Cloudflare R2...
                          </div>
                        ) : (
                          <div className="space-y-1.5">
                            {r2Tracks.map((track) => {
                              const selected =
                                draft.music?.trackId === track.id ||
                                (Boolean(draft.music?.audioUrl) && draft.music?.audioUrl === track.audioUrl);
                              const isPlayingThis = previewPlayingKey === `r2-${track.id}`;
                              return (
                                <div
                                  key={track.id}
                                  className={`flex items-center gap-2 p-2.5 rounded-xl border transition-colors ${
                                    selected
                                      ? 'bg-[#FBF6EC] border-[#B8894A] ring-1 ring-[#B8894A]/40'
                                      : 'bg-white border-[#EAE1D3] hover:border-[#D4C4AC]'
                                  }`}
                                >
                                  <button
                                    type="button"
                                    onClick={() =>
                                      toggleEditorAudioPreview(`r2-${track.id}`, {
                                        sourceType: 'url',
                                        audioUrl: track.audioUrl,
                                        trackTitle: track.title,
                                      })
                                    }
                                    aria-label={isPlayingThis ? `Jeda ${track.title}` : `Putar ${track.title}`}
                                    className={`w-8 h-8 rounded-full flex items-center justify-center shrink-0 transition-colors ${
                                      isPlayingThis
                                        ? 'bg-[#B8894A] text-white'
                                        : 'bg-[#FAF7F2] text-[#24201C] border border-[#E4D9C7] hover:bg-[#EFE7DA]'
                                    }`}
                                  >
                                    {isPlayingThis ? (
                                      <Pause className="w-3.5 h-3.5" />
                                    ) : (
                                      <Play className="w-3.5 h-3.5 ml-0.5" />
                                    )}
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() =>
                                      commitChange((p) => ({
                                        ...p,
                                        music: {
                                          enabled: true,
                                          autoplayOnOpen: p.music?.autoplayOnOpen ?? true,
                                          sourceType: 'url',
                                          audioUrl: track.audioUrl,
                                          trackId: track.id,
                                          trackTitle: track.title,
                                          artist: track.artist,
                                        },
                                      }))
                                    }
                                    className="min-w-0 flex-1 text-left"
                                  >
                                    <p className="text-[11px] font-semibold text-[#24201C] truncate">
                                      {track.title}
                                    </p>
                                    <p className="text-[10px] text-[#8C8073] truncate">
                                      {track.artist} • {track.isPublicLibrary ? 'Publik' : 'Milik Anda'} • {formatFileSize(track.fileSizeBytes)}
                                    </p>
                                  </button>
                                  {selected && (
                                    <span className="inline-flex items-center gap-0.5 px-2 py-0.5 rounded-full bg-[#1E1B18] text-white text-[9px] font-medium shrink-0">
                                      <Check className="w-2.5 h-2.5" /> Dipilih
                                    </span>
                                  )}
                                </div>
                              );
                            })}
                          </div>
                        )}
                      </div>
                    )}

                    {/* Built-in Instrumental Library */}
                    <div className="space-y-1.5">
                      <div className="flex items-center justify-between">
                        <span className="text-[11px] font-semibold text-[#24201C]">
                          Musik Instrumental Bawaan ({WEDDING_MUSIC_LIBRARY.length} Lagu)
                        </span>
                        <span className="text-[10px] text-[#8C8073]">Klik putar untuk pratinjau</span>
                      </div>
                      <div className="space-y-1.5">
                        {WEDDING_MUSIC_LIBRARY.map((track) => {
                          const selected =
                            (draft.music?.sourceType || 'library') === 'library' &&
                            (draft.music?.trackId || WEDDING_MUSIC_LIBRARY[0].id) === track.id;
                          const isPlayingThis = previewPlayingKey === `lib-${track.id}`;
                          return (
                            <div
                              key={track.id}
                              className={`flex items-center gap-2 p-2.5 rounded-xl border transition-colors ${
                                selected
                                  ? 'bg-[#FBF6EC] border-[#B8894A] ring-1 ring-[#B8894A]/40'
                                  : 'bg-white border-[#EAE1D3] hover:border-[#D4C4AC]'
                              }`}
                            >
                              <button
                                type="button"
                                onClick={() =>
                                  toggleEditorAudioPreview(`lib-${track.id}`, {
                                    sourceType: 'library',
                                    trackId: track.id,
                                    trackTitle: track.title,
                                  })
                                }
                                aria-label={isPlayingThis ? `Jeda ${track.title}` : `Putar ${track.title}`}
                                className={`w-8 h-8 rounded-full flex items-center justify-center shrink-0 transition-colors ${
                                  isPlayingThis
                                    ? 'bg-[#B8894A] text-white'
                                    : 'bg-[#FAF7F2] text-[#24201C] border border-[#E4D9C7] hover:bg-[#EFE7DA]'
                                }`}
                              >
                                {isPlayingThis ? (
                                  <Pause className="w-3.5 h-3.5" />
                                ) : (
                                  <Play className="w-3.5 h-3.5 ml-0.5" />
                                )}
                              </button>
                              <button
                                type="button"
                                onClick={() =>
                                  commitChange((p) => ({
                                    ...p,
                                    music: {
                                      enabled: true,
                                      autoplayOnOpen: p.music?.autoplayOnOpen ?? true,
                                      sourceType: 'library',
                                      audioUrl: undefined,
                                      trackId: track.id,
                                      trackTitle: track.title,
                                      artist: track.artist,
                                    },
                                  }))
                                }
                                className="min-w-0 flex-1 text-left"
                              >
                                <p className="text-[11px] font-semibold text-[#24201C] truncate">
                                  {track.title}
                                </p>
                                <p className="text-[10px] text-[#8C8073] truncate">
                                  {track.category} • {track.mood}
                                </p>
                              </button>
                              {selected && (
                                <span className="inline-flex items-center gap-0.5 px-2 py-0.5 rounded-full bg-[#1E1B18] text-white text-[9px] font-medium shrink-0">
                                  <Check className="w-2.5 h-2.5" /> Dipilih
                                </span>
                              )}
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  </div>
                )}

                {/* UPLOAD AUDIO MODE */}
                {musicPanelTab === 'upload' && (() => {
                  const isR2Ready = Boolean(r2Status?.configured);
                  const missingSet = new Set(r2Status?.missingVars || []);
                  const requiredVars = [
                    'R2_ACCOUNT_ID',
                    'R2_ACCESS_KEY_ID',
                    'R2_SECRET_ACCESS_KEY',
                    'R2_BUCKET_NAME',
                    'R2_PUBLIC_URL',
                  ];
                  const isSuperAdminEmail =
                    (auth.currentUser?.email || '').trim().toLowerCase() ===
                    BOOTSTRAPPED_SUPER_ADMIN_EMAIL;
                  return (
                    <div className="p-3 rounded-xl border border-[#EAE1D3] bg-[#FAF7F2]/70 space-y-2.5">
                      <div className="flex items-center justify-between gap-2">
                        <p className="text-[11px] font-semibold text-[#24201C]">
                          Unggah File Musik (MP3 / M4A / OGG / WAV)
                        </p>
                        <div className="flex items-center gap-1.5">
                          {isR2Ready && (
                            <span className="text-[9px] font-semibold px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200">
                              Cloudflare R2 Aktif
                            </span>
                          )}
                          <button
                            type="button"
                            onClick={() => void refreshR2MusicLibrary()}
                            disabled={checkingR2Status}
                            className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full border border-[#DFD4C2] bg-white text-[9px] font-medium text-[#4D443B] hover:border-[#B8894A] disabled:opacity-50"
                          >
                            <RefreshCw className={`w-2.5 h-2.5 ${checkingR2Status ? 'animate-spin' : ''}`} />
                            Cek Status
                          </button>
                        </div>
                      </div>

                      {isR2Ready ? (
                        <>
                          <p className="text-[10px] text-[#756B61] leading-relaxed">
                            File langsung tersimpan ke <strong>Cloudflare R2 ({r2Status?.bucketName})</strong> hingga <strong>10 MB</strong> dan otomatis masuk ke <strong>Perpustakaan Musik</strong>.
                          </p>
                          <div className="space-y-2">
                            <div>
                              <label className="text-[10px] text-[#756B61]">Judul Lagu (Opsional)</label>
                              <input
                                type="text"
                                value={uploadAudioTitle}
                                onChange={(e) => setUploadAudioTitle(e.target.value)}
                                placeholder="Contoh: A Thousand Years (Piano)"
                                className={inputCls}
                              />
                            </div>
                            <div className="grid grid-cols-2 gap-2">
                              <div>
                                <label className="text-[10px] text-[#756B61]">Artis / Penyanyi</label>
                                <input
                                  type="text"
                                  value={uploadAudioArtist}
                                  onChange={(e) => setUploadAudioArtist(e.target.value)}
                                  placeholder="Christina Perri"
                                  className={inputCls}
                                />
                              </div>
                              <div>
                                <label className="text-[10px] text-[#756B61]">Kategori</label>
                                <select
                                  value={uploadAudioCategory}
                                  onChange={(e) =>
                                    setUploadAudioCategory(e.target.value as MusicTrackCategory)
                                  }
                                  className={inputCls}
                                >
                                  <option value="Romantic">Romantic</option>
                                  <option value="Piano">Piano</option>
                                  <option value="Acoustic">Acoustic</option>
                                  <option value="Classic">Classic</option>
                                  <option value="Islamic">Islamic</option>
                                  <option value="Traditional">Traditional</option>
                                </select>
                              </div>
                            </div>
                            {isSuperAdminEmail && (
                              <label className="flex items-center gap-2 text-[10px] text-[#4D443B] cursor-pointer pt-0.5">
                                <input
                                  type="checkbox"
                                  checked={uploadAsPublicLib}
                                  onChange={(e) => setUploadAsPublicLib(e.target.checked)}
                                />
                                <span>Tambahkan ke Perpustakaan Musik Publik (semua pengguna)</span>
                              </label>
                            )}
                          </div>
                          <label
                            className={`w-full py-2.5 px-3 rounded-xl border border-dashed border-[#B8894A] bg-white text-[#24201C] font-medium text-xs flex items-center justify-center gap-2 transition-colors ${
                              uploadingAudioR2 ? 'opacity-60 pointer-events-none' : 'cursor-pointer hover:bg-[#FBF6EC]'
                            }`}
                          >
                            <Upload className="w-3.5 h-3.5 text-[#B8894A]" />
                            <span>
                              {uploadingAudioR2
                                ? 'Mengunggah ke Cloudflare R2...'
                                : 'Pilih & Unggah MP3 ke Cloudflare R2'}
                            </span>
                            <input
                              type="file"
                              accept=".mp3,.m4a,.ogg,.wav,.aac,.webm,audio/*"
                              className="hidden"
                              disabled={uploadingAudioR2}
                              onChange={(e) => {
                                void handleR2AudioUpload(e.target.files?.[0]);
                                e.target.value = '';
                              }}
                            />
                          </label>
                        </>
                      ) : (
                        <>
                          <div className="p-2.5 rounded-lg bg-amber-50 border border-amber-200 text-[10px] text-amber-900 leading-relaxed space-y-1.5">
                            <p className="font-semibold">
                              Upload ke Cloudflare R2 (maks. 10 MB) belum aktif di server.
                            </p>
                            <p>
                              Untuk domain live, isi ke-5 variabel berikut di{' '}
                              <strong>Cloudflare Dashboard → Workers &amp; Pages → Worker e-moment → Settings → Variables and Secrets</strong>{' '}
                              (tanpa awalan <code>VITE_</code>), lalu klik Deploy &amp; tekan tombol <strong>Cek Status</strong> di atas:
                            </p>
                            <div className="flex flex-wrap gap-1 pt-0.5">
                              {requiredVars.map((envName) => {
                                const isMissing = r2Status ? missingSet.has(envName) : true;
                                const urlBad = envName === 'R2_PUBLIC_URL' && r2Status?.invalidPublicUrl;
                                return (
                                  <span
                                    key={envName}
                                    className={`inline-flex items-center gap-1 px-1.5 py-0.5 rounded border text-[9px] font-medium ${
                                      !r2Status || isMissing
                                        ? 'bg-white border-amber-300 text-amber-900'
                                        : 'bg-emerald-50 border-emerald-300 text-emerald-800'
                                    }`}
                                  >
                                    <code>{envName}</code>
                                    <span>
                                      {!r2Status
                                        ? ''
                                        : urlBad
                                          ? '(Kurang https://)'
                                          : isMissing
                                            ? '(Kosong)'
                                            : '✓'}
                                    </span>
                                  </span>
                                );
                              })}
                            </div>
                            {r2Status?.invalidPublicUrl && (
                              <p className="text-[10px] font-medium text-rose-700">
                                Catatan: <code>R2_PUBLIC_URL</code> harus diawali <code>https://</code> (contoh: <code>https://pub-xxxx.r2.dev</code>).
                              </p>
                            )}
                          </div>
                          <p className="text-[10px] text-[#756B61] leading-relaxed">
                            Sebagai alternatif instan, Anda tetap bisa mengunggah file musik langsung hingga <strong>500 KB</strong> di bawah ini, atau pilih lagu dari tab <strong>Perpustakaan</strong>.
                          </p>
                          <label className="w-full py-2.5 px-3 rounded-xl border border-dashed border-[#B8894A] bg-white text-[#24201C] font-medium text-xs flex items-center justify-center gap-2 cursor-pointer hover:bg-[#FBF6EC]">
                            <Upload className="w-3.5 h-3.5 text-[#B8894A]" />
                            <span>Pilih File Audio (Maks. 500 KB)</span>
                            <input
                              type="file"
                              accept=".mp3,.m4a,.ogg,.wav,.aac,.webm,audio/*"
                              className="hidden"
                              onChange={(e) => {
                                handleLocalAudioUpload(e.target.files?.[0]);
                                e.target.value = '';
                              }}
                            />
                          </label>
                        </>
                      )}

                      {draft.music?.audioUrl && (
                        <div className="flex items-center justify-between gap-2 p-2.5 rounded-xl bg-white border border-[#E4D9C7]">
                          <div className="min-w-0 flex-1">
                            <p className="text-[11px] font-semibold text-[#24201C] truncate">
                              {draft.music.trackTitle}
                            </p>
                            <p className="text-[10px] text-emerald-700">
                              {draft.music.audioUrl.startsWith('data:audio/')
                                ? 'Audio unggahan aktif'
                                : 'Audio Cloudflare R2 aktif'}
                            </p>
                          </div>
                          <button
                            type="button"
                            onClick={() =>
                              toggleEditorAudioPreview('custom-upload', {
                                sourceType: draft.music?.audioUrl?.startsWith('data:audio/')
                                  ? 'upload'
                                  : 'url',
                                audioUrl: draft.music?.audioUrl,
                              })
                            }
                            className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-[#1E1B18] text-white text-[10px] font-medium"
                          >
                            {previewPlayingKey === 'custom-upload' ? (
                              <>
                                <Pause className="w-3 h-3" /> Jeda
                              </>
                            ) : (
                              <>
                                <Volume2 className="w-3 h-3" /> Tes Putar
                              </>
                            )}
                          </button>
                        </div>
                      )}
                    </div>
                  );
                })()}

                {/* Track Title & Artist Display Metadata */}
                <div className="pt-2 border-t border-[#EFE7DA] space-y-2">
                  <div>
                    <label className="text-[11px] text-[#756B61]">Judul Lagu Tampil</label>
                    <input
                      type="text"
                      value={draft.music?.trackTitle || ''}
                      onChange={(e) =>
                        commitChange((p) => ({
                          ...p,
                          music: {
                            enabled: p.music?.enabled ?? true,
                            trackId: p.music?.trackId,
                            artist: p.music?.artist || 'e-Moment Ensemble',
                            autoplayOnOpen: p.music?.autoplayOnOpen ?? true,
                            sourceType: p.music?.sourceType || 'library',
                            audioUrl: p.music?.audioUrl,
                            trackTitle: e.target.value,
                          },
                        }))
                      }
                      placeholder="Clair de Lune (Piano Romantis)"
                      className={inputCls}
                    />
                  </div>

                  <div>
                    <label className="text-[11px] text-[#756B61]">Artis / Penyanyi</label>
                    <input
                      type="text"
                      value={draft.music?.artist || ''}
                      onChange={(e) =>
                        commitChange((p) => ({
                          ...p,
                          music: {
                            enabled: p.music?.enabled ?? true,
                            trackId: p.music?.trackId,
                            trackTitle: p.music?.trackTitle || 'Clair de Lune (Piano Romantis)',
                            autoplayOnOpen: p.music?.autoplayOnOpen ?? true,
                            sourceType: p.music?.sourceType || 'library',
                            audioUrl: p.music?.audioUrl,
                            artist: e.target.value,
                          },
                        }))
                      }
                      placeholder="e-Moment Ensemble"
                      className={inputCls}
                    />
                  </div>
                </div>
              </div>
            )}

            {/* SEO & LINK TAB */}
            {leftTab === 'seo' && (
              <div className="space-y-3">
                <h4 className="font-semibold text-[#24201C]">Link Kustom &amp; Pratinjau Sosial</h4>
                <div>
                  <label className="text-[11px] text-[#756B61]">Judul Proyek Undangan</label>
                  <input
                    type="text"
                    value={draft.title}
                    onChange={(e) => commitChange((p) => ({ ...p, title: e.target.value }))}
                    className={inputCls}
                  />
                </div>
                <div>
                  <label className="text-[11px] text-[#756B61]">Slug URL Undangan</label>
                  <div className="mt-1 flex items-center rounded-lg border border-[#E4D9C7] bg-white overflow-hidden">
                    <span className="px-2 py-1.5 bg-[#FAF7F2] text-[#8C8073] border-r border-[#EAE1D3]">
                      /i/
                    </span>
                    <input
                      type="text"
                      value={draft.slug}
                      onChange={(e) =>
                        commitChange((p) => ({
                          ...p,
                          slug: e.target.value.toLowerCase().replace(/[^a-z0-9-]/g, ''),
                        }))
                      }
                      className="flex-1 px-2 py-1.5 focus:outline-none"
                    />
                  </div>
                </div>
                <div>
                  <label className="text-[11px] text-[#756B61]">Judul Pratinjau Bagikan (OG Title)</label>
                  <input
                    type="text"
                    value={draft.seo?.metaTitle || ''}
                    onChange={(e) =>
                      commitChange((p) => ({
                        ...p,
                        seo: {
                          ...(p.seo || {}),
                          metaDescription: p.seo?.metaDescription || '',
                          metaTitle: e.target.value,
                        },
                      }))
                    }
                    placeholder={`Undangan Pernikahan ${draft.content.groomName} & ${draft.content.brideName}`}
                    className={inputCls}
                  />
                </div>
                <div>
                  <label className="text-[11px] text-[#756B61]">Deskripsi Pratinjau Bagikan</label>
                  <textarea
                    rows={3}
                    value={draft.seo?.metaDescription || ''}
                    onChange={(e) =>
                      commitChange((p) => ({
                        ...p,
                        seo: {
                          ...(p.seo || {}),
                          metaTitle: p.seo?.metaTitle || p.title,
                          metaDescription: e.target.value,
                        },
                      }))
                    }
                    placeholder="Kami mengundang Anda untuk hadir dan memberikan doa restu pada hari bahagia kami."
                    className={inputCls}
                  />
                </div>
                <div>
                  <div className="flex items-center justify-between gap-2 mb-1">
                    <label className="text-[11px] text-[#756B61]">
                      URL Foto Thumbnail Share (OG Image)
                    </label>
                    <label className="inline-flex items-center gap-1 px-2 py-0.5 rounded-lg bg-[#1E1B18] text-white text-[10px] font-medium cursor-pointer hover:bg-[#322D28]">
                      <Upload className="w-2.5 h-2.5" />
                      <span>{compressingPhoto ? 'Mengunggah...' : 'Unggah Thumbnail'}</span>
                      <input
                        type="file"
                        accept="image/*"
                        className="hidden"
                        onChange={(e) => {
                          handleLocalImageUpload(
                            e.target.files?.[0],
                            (imageUrl) => {
                              if (!isValidExternalHttpUrl(imageUrl)) {
                                setUploadNotice(null);
                                setPhotoError(
                                  'Gagal mengunggah thumbnail ke cloud publik. Pastikan koneksi stabil lalu coba lagi atau tempel URL HTTPS.'
                                );
                                return;
                              }
                              commitChange((p) => ({
                                ...p,
                                seo: {
                                  ...(p.seo || {}),
                                  metaTitle: p.seo?.metaTitle || '',
                                  metaDescription: p.seo?.metaDescription || '',
                                  ogImage: imageUrl,
                                },
                              }));
                            },
                            {
                              maxWidth: 1200,
                              maxHeight: 630,
                              maxTargetBytes: 220 * 1024,
                              preferJpeg: true,
                              uploadToR2: true,
                            }
                          );
                          e.target.value = '';
                        }}
                      />
                    </label>
                  </div>
                  <input
                    type="url"
                    value={draft.seo?.ogImage || ''}
                    onChange={(e) =>
                      commitChange((p) => ({
                        ...p,
                        seo: {
                          ...(p.seo || {}),
                          metaTitle: p.seo?.metaTitle || '',
                          metaDescription: p.seo?.metaDescription || '',
                          ogImage: e.target.value.trim(),
                        },
                      }))
                    }
                    placeholder="https://contoh.com/foto-thumbnail.jpg"
                    className={inputCls}
                  />
                  <p className="mt-1 text-[10px] text-[#8C8073] leading-relaxed">
                    Opsional. Unggah langsung (otomatis disimpan ke URL publik HTTPS) atau tempel tautan gambar. Jika kosong, otomatis memakai foto sampul mempelai.
                  </p>
                  {draft.seo?.ogImage && !isValidExternalHttpUrl(draft.seo.ogImage) && (
                    <p className="mt-1 text-[10px] text-rose-600">
                      Masukkan URL valid yang diawali https:// atau http://
                    </p>
                  )}
                  {uploadNotice && (
                    <p className="mt-1.5 px-2.5 py-1.5 rounded-lg bg-[#EDF7F1] border border-[#CBE7D5] text-[10px] text-[#1F7A4D]">
                      {uploadNotice}
                    </p>
                  )}
                  {photoError && (
                    <p className="mt-1 text-[10px] text-rose-600">{photoError}</p>
                  )}
                </div>

                {/* White-Label & Brand Klien */}
                <div className="pt-2 border-t border-[#EAE1D3] space-y-2.5">
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-1.5">
                      <Crown className="w-3.5 h-3.5 text-[#B8894A]" />
                      <h5 className="font-semibold text-[#24201C] text-xs">
                        White-Label &amp; Brand Klien
                      </h5>
                    </div>
                    {!canUseWhiteLabel && (
                      <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded bg-[#F5EFE4] border border-[#E2D5BE] text-[9px] font-semibold text-[#8C6A35]">
                        <Lock className="w-2.5 h-2.5" />
                        Enterprise
                      </span>
                    )}
                  </div>

                  {!canUseWhiteLabel ? (
                    <div className="p-2.5 rounded-xl bg-[#FAF7F2] border border-[#E4D9C7] text-[11px] text-[#756B61] leading-relaxed">
                      Fitur paket <strong className="text-[#24201C]">Enterprise</strong>. Sembunyikan atau ganti label <span className="font-medium">e-Moment</span> pada link undangan klien dengan nama brand / studio Anda sendiri.
                    </div>
                  ) : (
                    <div className="p-2.5 rounded-xl bg-[#FAF7F2] border border-[#E4D9C7] space-y-2.5">
                      <label className="flex items-center justify-between gap-2 cursor-pointer">
                        <span className="text-[11px] font-medium text-[#24201C]">
                          Aktifkan White-Label
                        </span>
                        <input
                          type="checkbox"
                          checked={draft.seo?.whiteLabelEnabled === true}
                          onChange={(e) =>
                            commitChange((p) => ({
                              ...p,
                              seo: {
                                ...(p.seo || {}),
                                metaTitle: p.seo?.metaTitle || '',
                                metaDescription: p.seo?.metaDescription || '',
                                whiteLabelEnabled: e.target.checked,
                              },
                            }))
                          }
                          className="w-4 h-4 accent-[#B8894A] rounded cursor-pointer"
                        />
                      </label>
                      <p className="text-[10px] text-[#8C8073] leading-relaxed">
                        Menyembunyikan tombol kembali e-Moment di halaman publik serta mengganti nama situs pada judul tab &amp; pratinjau share.
                      </p>

                      {draft.seo?.whiteLabelEnabled && (
                        <div className="space-y-2 pt-1">
                          <div>
                            <label className="text-[11px] text-[#756B61]">
                              Nama Brand / Studio
                            </label>
                            <input
                              type="text"
                              maxLength={80}
                              value={draft.seo?.brandName || ''}
                              onChange={(e) =>
                                commitChange((p) => ({
                                  ...p,
                                  seo: {
                                    ...(p.seo || {}),
                                    metaTitle: p.seo?.metaTitle || '',
                                    metaDescription: p.seo?.metaDescription || '',
                                    brandName: e.target.value,
                                  },
                                }))
                              }
                              placeholder="Contoh: Studio Bahagia"
                              className={inputCls}
                            />
                          </div>
                          <div>
                            <label className="text-[11px] text-[#756B61]">
                              Link Website / Instagram (opsional)
                            </label>
                            <input
                              type="url"
                              value={draft.seo?.brandUrl || ''}
                              onChange={(e) =>
                                commitChange((p) => ({
                                  ...p,
                                  seo: {
                                    ...(p.seo || {}),
                                    metaTitle: p.seo?.metaTitle || '',
                                    metaDescription: p.seo?.metaDescription || '',
                                    brandUrl: e.target.value.trim(),
                                  },
                                }))
                              }
                              placeholder="https://instagram.com/studiobahagia"
                              className={inputCls}
                            />
                            {draft.seo?.brandUrl && !isValidExternalHttpUrl(draft.seo.brandUrl) && (
                              <p className="mt-1 text-[10px] text-rose-600">
                                Gunakan tautan valid yang diawali https:// atau http://
                              </p>
                            )}
                          </div>
                          <label className="flex items-start gap-2 pt-1 cursor-pointer">
                            <input
                              type="checkbox"
                              checked={draft.seo?.hideWatermark === true}
                              onChange={(e) =>
                                commitChange((p) => ({
                                  ...p,
                                  seo: {
                                    ...(p.seo || {}),
                                    metaTitle: p.seo?.metaTitle || '',
                                    metaDescription: p.seo?.metaDescription || '',
                                    hideWatermark: e.target.checked,
                                  },
                                }))
                              }
                              className="mt-0.5 w-3.5 h-3.5 accent-[#B8894A] rounded cursor-pointer"
                            />
                            <span className="text-[11px] text-[#4F473F] leading-snug">
                              Sembunyikan tulisan &ldquo;Dibuat dengan...&rdquo; di bagian penutup
                            </span>
                          </label>
                        </div>
                      )}
                    </div>
                  )}
                </div>
              </div>
            )}
          </div>
        </aside>

        {/* CENTER PANEL: Real-time Live Preview Canvas */}
        <section className="xl:col-span-5 bg-[#EFEAE0] border border-[#E2D8C8] rounded-xl h-[560px] sm:h-[640px] xl:h-[calc(100dvh-160px)] xl:min-h-[520px] xl:max-h-[840px] flex flex-col overflow-hidden">
          <div className="shrink-0 px-3.5 py-2 bg-[#FAF7F2] border-b border-[#E6DDD0] flex items-center gap-3.5 overflow-x-auto">
            {(
              [
                { id: 'top', label: 'Atas' },
                { id: 'profiles', label: 'Mempelai' },
                { id: 'ceremony', label: 'Acara' },
                { id: 'love_story', label: 'Kisah' },
                { id: 'gallery', label: 'Galeri' },
                { id: 'rsvp', label: 'RSVP' },
                { id: 'gift', label: 'Hadiah' },
                { id: 'closing', label: 'Penutup' },
              ] as const
            ).map((jump) => (
              <button
                key={jump.id}
                type="button"
                onClick={() => scrollPreviewToSection(jump.id)}
                className="text-[11px] font-medium text-[#7D7267] hover:text-[#1E1B18] whitespace-nowrap shrink-0 transition-colors"
              >
                {jump.label}
              </button>
            ))}
          </div>

          <div className="flex-1 min-h-0 w-full p-3 sm:p-4 flex justify-center overflow-hidden">
            <div
              ref={previewScrollRef}
              className={`transition-all h-full min-h-0 overflow-y-auto scroll-smooth shadow-xl bg-white ${
                device === 'mobile'
                  ? 'w-[375px] max-w-full rounded-[34px] border-[6px] border-[#1E1B18]'
                  : 'w-full rounded-xl border border-[#DDD3C3]'
              }`}
            >
              <InvitationRenderer
                invitation={draft}
                template={template}
                guestName="Ahmad Fauzi"
                mode="preview"
                startOpened={previewOpened}
                onOpenedChange={(opened) => setPreviewOpened(opened)}
              />
            </div>
          </div>
        </section>

        {/* RIGHT PANEL: Visual Style Inspector */}
        <aside className="xl:col-span-3 bg-[#FFFDF9] border border-[#E6DDD0] rounded-xl p-4 space-y-5 h-auto xl:h-[calc(100dvh-160px)] xl:min-h-[520px] xl:max-h-[840px] xl:overflow-y-auto text-xs">
          <div className="flex items-center justify-between">
            <h3 className="font-serif text-base font-semibold text-[#24201C] flex items-center gap-1.5">
              <Palette className="w-4 h-4 text-[#A67C3D]" /> Pengaturan Gaya
            </h3>
            <button
              type="button"
              onClick={() =>
                requestConfirm({
                  title: 'Reset Seluruh Pengaturan Gaya?',
                  description:
                    'Semua kustomisasi warna, font, ketebalan teks, ornamen, dan animasi akan dikembalikan ke standar template aktif.',
                  confirmLabel: 'Ya, Reset Gaya',
                  tone: 'warning',
                  onConfirm: () => commitChange((p) => ({ ...p, styleOverrides: {} })),
                })
              }
              className="text-[11px] text-[#8C8073] hover:text-[#24201C] inline-flex items-center gap-1"
            >
              <RotateCcw className="w-3 h-3" /> Reset
            </button>
          </div>

          {/* Base Template Switcher */}
          <div>
            <label className="text-[11px] font-medium text-[#756B61]">Template Dasar Aktif</label>
            <select
              value={draft.templateId}
              onChange={(e) => {
                const nextId = e.target.value;
                const nextTpl = templates.find((t) => t.id === nextId);
                if (!nextTpl || nextId === draft.templateId) return;
                requestConfirm({
                  title: `Ganti Template ke "${nextTpl.name}"?`,
                  description:
                    'Desain visual akan berubah mengikuti template pilihan baru. Data mempelai, acara, kisah, dan galeri tetap aman.',
                  confirmLabel: 'Ya, Ganti Template',
                  tone: 'default',
                  onConfirm: () => commitChange((p) => ({ ...p, templateId: nextId })),
                });
              }}
              className="mt-1 w-full px-2.5 py-2 rounded-xl border border-[#E4D9C7] bg-white text-xs"
            >
              {templates.map((t) => (
                <option key={t.id} value={t.id}>
                  {t.name} ({TEMPLATE_CATEGORY_LABELS[t.category] || t.category})
                </option>
              ))}
            </select>
          </div>

          {/* Section Block Styles — Couple Portraits & Architectural Sections */}
          <div className="space-y-3 pt-3 border-t border-[#EFE7DA]">
            <div className="flex items-center justify-between">
              <h4 className="font-semibold text-[#24201C]">Gaya Blok &amp; Foto Mempelai</h4>
              <button
                type="button"
                onClick={() => {
                  setLeftTab('sections');
                  setExpandedBackdropSection('profiles');
                  scrollPreviewToSection('profiles');
                }}
                className="text-[10px] font-medium text-[#A67C3D] hover:underline"
              >
                Foto Latar Bagian →
              </button>
            </div>

            <div>
              <label className="text-[11px] text-[#756B61]">
                Gaya Bingkai Foto Mempelai (8 Model)
              </label>
              <div className="grid grid-cols-2 gap-1.5 mt-1.5">
                {PROFILE_STYLE_OPTIONS.map((opt) => {
                  const active = activeBlockDesign.profileStyle === opt.id;
                  return (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => {
                        commitChange((p) => ({
                          ...p,
                          styleOverrides: {
                            ...(p.styleOverrides || {}),
                            profileStyle: opt.id as ProfileBlockStyle,
                          },
                        }));
                        scrollPreviewToSection('profiles');
                      }}
                      className={`px-2 py-1.5 rounded-lg border text-left transition-colors ${
                        active
                          ? 'bg-[#1E1B18] text-white border-[#1E1B18]'
                          : 'bg-white border-[#E4D9C7] text-[#3B332B] hover:border-[#B8894A]'
                      }`}
                    >
                      <span className="block text-[11px] font-medium truncate">{opt.label}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="grid grid-cols-2 gap-2">
              <div>
                <label className="text-[10px] text-[#756B61]">Blok Acara</label>
                <select
                  value={activeBlockDesign.eventStyle}
                  onChange={(e) => {
                    commitChange((p) => ({
                      ...p,
                      styleOverrides: {
                        ...(p.styleOverrides || {}),
                        eventStyle: e.target.value as EventBlockStyle,
                      },
                    }));
                    scrollPreviewToSection('ceremony');
                  }}
                  className="mt-1 w-full px-2 py-1.5 rounded-lg border border-[#E4D9C7] bg-white text-[11px]"
                >
                  {EVENT_STYLE_OPTIONS.map((opt) => (
                    <option key={opt.id} value={opt.id}>
                      {opt.label}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="text-[10px] text-[#756B61]">Hitung Mundur</label>
                <select
                  value={activeBlockDesign.countdownStyle}
                  onChange={(e) => {
                    commitChange((p) => ({
                      ...p,
                      styleOverrides: {
                        ...(p.styleOverrides || {}),
                        countdownStyle: e.target.value as CountdownBlockStyle,
                      },
                    }));
                    scrollPreviewToSection('countdown');
                  }}
                  className="mt-1 w-full px-2 py-1.5 rounded-lg border border-[#E4D9C7] bg-white text-[11px]"
                >
                  {COUNTDOWN_STYLE_OPTIONS.map((opt) => (
                    <option key={opt.id} value={opt.id}>
                      {opt.label}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="text-[10px] text-[#756B61]">Kisah Cinta</label>
                <select
                  value={activeBlockDesign.storyStyle}
                  onChange={(e) => {
                    commitChange((p) => ({
                      ...p,
                      styleOverrides: {
                        ...(p.styleOverrides || {}),
                        storyStyle: e.target.value as StoryBlockStyle,
                      },
                    }));
                    scrollPreviewToSection('love_story');
                  }}
                  className="mt-1 w-full px-2 py-1.5 rounded-lg border border-[#E4D9C7] bg-white text-[11px]"
                >
                  {STORY_STYLE_OPTIONS.map((opt) => (
                    <option key={opt.id} value={opt.id}>
                      {opt.label}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="text-[10px] text-[#756B61]">Galeri Foto</label>
                <select
                  value={activeBlockDesign.galleryStyle}
                  onChange={(e) => {
                    commitChange((p) => ({
                      ...p,
                      styleOverrides: {
                        ...(p.styleOverrides || {}),
                        galleryStyle: e.target.value as GalleryBlockStyle,
                      },
                    }));
                    scrollPreviewToSection('gallery');
                  }}
                  className="mt-1 w-full px-2 py-1.5 rounded-lg border border-[#E4D9C7] bg-white text-[11px]"
                >
                  {GALLERY_STYLE_OPTIONS.map((opt) => (
                    <option key={opt.id} value={opt.id}>
                      {opt.label}
                    </option>
                  ))}
                </select>
              </div>
            </div>
          </div>

          {/* Color Customization */}
          <div className="space-y-2.5 pt-3 border-t border-[#EFE7DA]">
            <h4 className="font-semibold text-[#24201C]">Palet Warna</h4>
            {(
              [
                { key: 'primaryColor', label: 'Aksen Utama', fallback: template.theme.primary },
                { key: 'secondaryColor', label: 'Warna Sekunder', fallback: template.theme.secondary },
                { key: 'backgroundColor', label: 'Latar Kanvas', fallback: template.theme.background },
                { key: 'surfaceColor', label: 'Permukaan Kartu', fallback: template.theme.surface },
                { key: 'textColor', label: 'Warna Teks', fallback: template.theme.text },
              ] as const
            ).map((item) => {
              const currentVal = overrides[item.key] || item.fallback;
              return (
                <div key={item.key} className="flex items-center justify-between gap-2">
                  <span className="text-[#595047]">{item.label}</span>
                  <div className="flex items-center gap-2">
                    <span className="font-mono text-[11px] text-[#8C8073]">{currentVal}</span>
                    <input
                      type="color"
                      value={currentVal}
                      onChange={(e) =>
                        commitChange((p) => ({
                          ...p,
                          styleOverrides: { ...(p.styleOverrides || {}), [item.key]: e.target.value },
                        }))
                      }
                      className="w-7 h-7 rounded-lg border border-[#E4D9C7] cursor-pointer p-0.5 bg-white"
                    />
                  </div>
                </div>
              );
            })}
          </div>

          {/* Typography — Expanded Google Fonts Catalog */}
          <div className="space-y-3 pt-3 border-t border-[#EFE7DA]">
            <div className="flex items-center justify-between">
              <h4 className="font-semibold text-[#24201C]">Tipografi (Google Fonts)</h4>
              <span className="text-[10px] text-[#8C8073]">
                {DISPLAY_FONT_OPTIONS.length + BODY_FONT_OPTIONS.length} pilihan
              </span>
            </div>

            {/* Live Typography Sample Box */}
            <div
              className="p-3 rounded-xl border border-[#EAE1D3] bg-[#FAF7F2] text-center"
              style={{ color: overrides.textColor || template.theme.text }}
            >
              <p
                className="text-xl leading-snug"
                style={{
                  fontFamily: overrides.displayFont || template.typography.displayFont,
                  color: overrides.primaryColor || template.theme.primary,
                }}
              >
                {draft.content.groomName} &amp; {draft.content.brideName}
              </p>
              <p
                className="text-[11px] text-[#6B6156] mt-1"
                style={{ fontFamily: overrides.bodyFont || template.typography.bodyFont }}
              >
                Pratinjau kombinasi font judul &amp; isi teks
              </p>
            </div>

            <div>
              <label className="text-[11px] text-[#756B61]">Font Judul &amp; Nama Mempelai</label>
              <select
                value={overrides.displayFont || template.typography.displayFont}
                onChange={(e) =>
                  commitChange((p) => ({
                    ...p,
                    styleOverrides: { ...(p.styleOverrides || {}), displayFont: e.target.value },
                  }))
                }
                className="mt-1 w-full px-2.5 py-2 rounded-xl border border-[#E4D9C7] bg-white"
              >
                {(['Kaligrafi', 'Serif Mewah', 'Editorial', 'Sans Modern'] as const).map((group) => (
                  <optgroup key={group} label={group}>
                    {DISPLAY_FONT_OPTIONS.filter((f) => f.category === group).map((f) => (
                      <option key={f.label} value={f.value}>
                        {f.label} — {f.sample}
                      </option>
                    ))}
                  </optgroup>
                ))}
              </select>
              <div className="grid grid-cols-2 gap-1.5 mt-2">
                {DISPLAY_FONT_OPTIONS.slice(0, 6).map((f) => {
                  const active = (overrides.displayFont || template.typography.displayFont) === f.value;
                  return (
                    <button
                      key={f.label}
                      type="button"
                      onClick={() =>
                        commitChange((p) => ({
                          ...p,
                          styleOverrides: { ...(p.styleOverrides || {}), displayFont: f.value },
                        }))
                      }
                      className={`px-2 py-1.5 rounded-lg border text-left truncate transition-colors ${
                        active
                          ? 'bg-[#1E1B18] text-white border-[#1E1B18]'
                          : 'bg-white border-[#E4D9C7] text-[#3B332B] hover:border-[#B8894A]'
                      }`}
                      style={{ fontFamily: f.value }}
                    >
                      <span className="text-[13px]">{f.label}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            <div>
              <label className="text-[11px] text-[#756B61]">Font Isi Teks &amp; Paragraf</label>
              <select
                value={overrides.bodyFont || template.typography.bodyFont}
                onChange={(e) =>
                  commitChange((p) => ({
                    ...p,
                    styleOverrides: { ...(p.styleOverrides || {}), bodyFont: e.target.value },
                  }))
                }
                className="mt-1 w-full px-2.5 py-2 rounded-xl border border-[#E4D9C7] bg-white"
              >
                {BODY_FONT_OPTIONS.map((f) => (
                  <option key={f.label} value={f.value}>
                    {f.label} — {f.sample}
                  </option>
                ))}
              </select>
            </div>

            {/* Heading Font Weight */}
            <div>
              <div className="flex items-center justify-between">
                <label className="text-[11px] text-[#756B61]">Ketebalan Font Judul</label>
                {overrides.headingWeight && (
                  <button
                    type="button"
                    onClick={() =>
                      commitChange((p) => {
                        const next = { ...(p.styleOverrides || {}) };
                        delete next.headingWeight;
                        return { ...p, styleOverrides: next };
                      })
                    }
                    className="text-[10px] text-[#8C8073] hover:text-[#24201C] underline"
                  >
                    Bawaan
                  </button>
                )}
              </div>
              <div className="grid grid-cols-5 gap-1 mt-1">
                {(
                  [
                    { id: 'light', label: 'Tipis' },
                    { id: 'normal', label: 'Normal' },
                    { id: 'medium', label: 'Sedang' },
                    { id: 'semibold', label: 'Semi' },
                    { id: 'bold', label: 'Tebal' },
                  ] as Array<{ id: FontWeightPreset; label: string }>
                ).map((w) => (
                  <button
                    key={w.id}
                    type="button"
                    onClick={() =>
                      commitChange((p) => ({
                        ...p,
                        styleOverrides: { ...(p.styleOverrides || {}), headingWeight: w.id },
                      }))
                    }
                    className={`py-1.5 rounded-lg border text-[10px] transition-colors ${
                      overrides.headingWeight === w.id
                        ? 'bg-[#1E1B18] text-white border-[#1E1B18]'
                        : 'bg-white border-[#E4D9C7] text-[#595047] hover:border-[#B8894A]'
                    }`}
                  >
                    {w.label}
                  </button>
                ))}
              </div>
            </div>

            {/* Body Font Weight */}
            <div>
              <div className="flex items-center justify-between">
                <label className="text-[11px] text-[#756B61]">Ketebalan Font Isi</label>
                {overrides.bodyWeight && (
                  <button
                    type="button"
                    onClick={() =>
                      commitChange((p) => {
                        const next = { ...(p.styleOverrides || {}) };
                        delete next.bodyWeight;
                        return { ...p, styleOverrides: next };
                      })
                    }
                    className="text-[10px] text-[#8C8073] hover:text-[#24201C] underline"
                  >
                    Bawaan
                  </button>
                )}
              </div>
              <div className="grid grid-cols-3 gap-1.5 mt-1">
                {(
                  [
                    { id: 'normal', label: 'Normal' },
                    { id: 'medium', label: 'Sedang' },
                    { id: 'semibold', label: 'Semi-Tebal' },
                  ] as const
                ).map((w) => (
                  <button
                    key={w.id}
                    type="button"
                    onClick={() =>
                      commitChange((p) => ({
                        ...p,
                        styleOverrides: { ...(p.styleOverrides || {}), bodyWeight: w.id },
                      }))
                    }
                    className={`py-1.5 rounded-lg border text-[11px] transition-colors ${
                      overrides.bodyWeight === w.id
                        ? 'bg-[#1E1B18] text-white border-[#1E1B18]'
                        : 'bg-white border-[#E4D9C7] text-[#595047] hover:border-[#B8894A]'
                    }`}
                  >
                    {w.label}
                  </button>
                ))}
              </div>
            </div>
          </div>

          {/* Spacing, Ornaments & Animation */}
          <div className="space-y-3 pt-3 border-t border-[#EFE7DA]">
            <h4 className="font-semibold text-[#24201C]">Tata Letak &amp; Ornamen</h4>
            <div>
              <label className="text-[11px] text-[#756B61]">Jarak Antar Bagian</label>
              <div className="grid grid-cols-3 gap-1.5 mt-1">
                {(
                  [
                    { id: 'compact', label: 'Rapat' },
                    { id: 'balanced', label: 'Seimbang' },
                    { id: 'airy', label: 'Lega' },
                  ] as const
                ).map((sp) => (
                  <button
                    key={sp.id}
                    type="button"
                    onClick={() =>
                      commitChange((p) => ({
                        ...p,
                        styleOverrides: { ...(p.styleOverrides || {}), spacing: sp.id },
                      }))
                    }
                    className={`py-1.5 rounded-lg border ${
                      (overrides.spacing || template.layout.spacing) === sp.id
                        ? 'bg-[#1E1B18] text-white border-[#1E1B18]'
                        : 'bg-white border-[#E4D9C7] text-[#595047]'
                    }`}
                  >
                    {sp.label}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <label className="text-[11px] text-[#756B61]">Motif Dekoratif</label>
              <select
                value={overrides.ornamentMotif || template.decorations.motif}
                onChange={(e) =>
                  commitChange((p) => ({
                    ...p,
                    styleOverrides: {
                      ...(p.styleOverrides || {}),
                      ornamentMotif: e.target.value as OrnamentMotif,
                    },
                  }))
                }
                className="mt-1 w-full px-2.5 py-2 rounded-xl border border-[#E4D9C7] bg-white"
              >
                <option value="white-roses">Botani Mawar Putih</option>
                <option value="garden-butterfly">Taman Bunga &amp; Kupu-kupu</option>
                <option value="botanical-petals">Botani &amp; Kelopak Jatuh</option>
                <option value="gold-filigree">Filigree Emas Sampanye</option>
                <option value="blush-petals">Kelopak Mawar Blush</option>
                <option value="rustic-wreath">Karangan Bunga Rustic</option>
                <option value="olive-botanical">Konservatori Zaitun</option>
                <option value="islamic-arch">Lengkungan Mihrab Islami</option>
                <option value="batik-corner">Sudut Batik Jawa</option>
                <option value="songket-crest">Ornamen Songket Nusantara</option>
                <option value="editorial-rule">Garis Editorial Majalah</option>
                <option value="minimal-line">Garis Arsitektural Minimalis</option>
              </select>
            </div>

            <div>
              <label className="text-[11px] text-[#756B61]">Animasi Transisi</label>
              <select
                value={overrides.animationPreset || template.animation.preset}
                onChange={(e) =>
                  commitChange((p) => ({
                    ...p,
                    styleOverrides: {
                      ...(p.styleOverrides || {}),
                      animationPreset: e.target.value as AnimationPreset,
                    },
                  }))
                }
                className="mt-1 w-full px-2.5 py-2 rounded-xl border border-[#E4D9C7] bg-white"
              >
                <option value="fade-up">Fade Up Lembut</option>
                <option value="floral-drift">Floral Melayang</option>
                <option value="slide-right">Slide Kanan (Slide Right)</option>
                <option value="slide-left">Slide Kiri (Slide Left)</option>
                <option value="zoom-soft">Zoom Halus Sinematik</option>
                <option value="curtain-rise">Tirai Anggun (Curtain Rise)</option>
                <option value="royal-reveal">Royal Reveal</option>
                <option value="minimal-clean">Minimalis Halus</option>
              </select>
            </div>
          </div>
        </aside>
      </div>

      {/* Quiet Single-Row Save Bar — only visible when there are unsaved edits */}
      {hasUnsavedChanges && (
        <div className="sticky bottom-3 z-30 flex justify-center pointer-events-none px-1">
          <div className="pointer-events-auto w-full max-w-sm bg-[#1E1B18] text-white border border-[#342E28] rounded-xl shadow-lg px-3.5 py-2 flex items-center justify-between gap-3">
            <p className="text-xs text-[#EAE2D6] truncate">
              Ada perubahan belum disimpan
            </p>
            <div className="flex items-center gap-1.5 shrink-0">
              {history.length > 0 && (
                <button
                  type="button"
                  disabled={savingState === 'saving'}
                  onClick={handleUndo}
                  title="Urungkan perubahan"
                  aria-label="Urungkan perubahan"
                  className="p-1.5 rounded-lg text-[#C6BCB0] hover:text-white hover:bg-[#2F2A25] disabled:opacity-50"
                >
                  <Undo2 className="w-3.5 h-3.5" />
                </button>
              )}
              <button
                type="button"
                disabled={savingState === 'saving'}
                onClick={() => void handleManualSave()}
                className="px-3 py-1.5 rounded-lg bg-[#A0743A] hover:bg-[#8E6530] text-white text-xs font-medium inline-flex items-center gap-1.5 disabled:opacity-60 whitespace-nowrap"
              >
                {savingState === 'saving' ? (
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                ) : (
                  <Save className="w-3.5 h-3.5" />
                )}
                <span>{savingState === 'saving' ? 'Menyimpan' : 'Simpan'}</span>
              </button>
            </div>
          </div>
        </div>
      )}

      <ConfirmDialog
        open={Boolean(confirmAction)}
        title={confirmAction?.title || ''}
        description={confirmAction?.description || ''}
        confirmLabel={confirmAction?.confirmLabel || 'Ya, Lanjutkan'}
        tone={confirmAction?.tone || 'default'}
        busy={confirmBusy}
        onConfirm={runConfirmedAction}
        onCancel={() => {
          if (!confirmBusy) setConfirmAction(null);
        }}
      />
    </div>
  );
};
