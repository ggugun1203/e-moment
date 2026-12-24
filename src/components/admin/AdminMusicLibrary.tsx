import React, { useEffect, useRef, useState } from 'react';
import {
  Check,
  CloudUpload,
  Copy,
  Globe,
  Lock,
  Music,
  Pause,
  Pencil,
  Play,
  RefreshCw,
  Save,
  Trash2,
  X,
} from 'lucide-react';
import { MusicTrackCategory, MusicTrackDoc, UserProfile } from '../../types';
import {
  adminFetchAllMusicTracks,
  deleteMusicTrackDoc,
  saveMusicTrackDoc,
  updateMusicTrackDoc,
} from '../../services/firestoreService';
import {
  deleteAudioFromR2,
  fetchR2Status,
  R2StatusResponse,
  uploadAudioToR2,
} from '../../services/r2Client';
import { WeddingAudioController } from '../../lib/musicLibrary';
import { formatFileSize } from '../../lib/imageCompressor';
import { ConfirmDialog } from '../ui/ConfirmDialog';

interface AdminMusicLibraryProps {
  actor: UserProfile;
}

const CATEGORIES: MusicTrackCategory[] = [
  'Romantic',
  'Piano',
  'Acoustic',
  'Classic',
  'Islamic',
  'Traditional',
];

const inputCls =
  'w-full px-3 py-2 rounded-xl border border-[#E4D9C7] bg-white text-xs text-[#24201C] placeholder:text-[#9E9285] focus:outline-none focus:border-[#B8894A]';

export const AdminMusicLibrary: React.FC<AdminMusicLibraryProps> = ({ actor }) => {
  const [r2Status, setR2Status] = useState<R2StatusResponse | null>(null);
  const [tracks, setTracks] = useState<MusicTrackDoc[]>([]);
  const [loading, setLoading] = useState(true);
  const [uploading, setUploading] = useState(false);
  const [notice, setNotice] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  // Upload form
  const [title, setTitle] = useState('');
  const [artist, setArtist] = useState('');
  const [category, setCategory] = useState<MusicTrackCategory>('Romantic');
  const [mood, setMood] = useState('');
  const [publishPublic, setPublishPublic] = useState(true);

  // Playback
  const audioRef = useRef<WeddingAudioController | null>(null);
  const [playingId, setPlayingId] = useState<string | null>(null);

  // Clipboard feedback
  const [copiedId, setCopiedId] = useState<string | null>(null);

  // Edit inline state
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editTitle, setEditTitle] = useState('');
  const [editArtist, setEditArtist] = useState('');
  const [editCategory, setEditCategory] = useState<MusicTrackCategory>('Romantic');
  const [editMood, setEditMood] = useState('');
  const [savingEdit, setSavingEdit] = useState(false);

  // Delete confirm
  const [pendingDelete, setPendingDelete] = useState<MusicTrackDoc | null>(null);
  const [deleting, setDeleting] = useState(false);

  useEffect(() => {
    audioRef.current = new WeddingAudioController(
      (playing) => {
        if (!playing) setPlayingId(null);
      },
      (errMessage) => {
        setPlayingId(null);
        setNotice({ type: 'error', text: errMessage });
      }
    );
    return () => {
      audioRef.current?.stop();
    };
  }, []);

  const loadAll = async () => {
    setLoading(true);
    try {
      const [status, list] = await Promise.all([
        fetchR2Status(),
        adminFetchAllMusicTracks().catch(() => [] as MusicTrackDoc[]),
      ]);
      setR2Status(status);
      setTracks(list);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadAll().catch(() => {});
  }, []);

  const togglePlay = (track: MusicTrackDoc) => {
    const ctrl = audioRef.current;
    if (!ctrl) return;
    setNotice(null);
    if (playingId === track.id && ctrl.isPlaying()) {
      ctrl.stop();
      setPlayingId(null);
      return;
    }
    setPlayingId(track.id);
    ctrl.start({
      sourceType: 'url',
      audioUrl: track.audioUrl,
      trackTitle: track.title,
    });
  };

  const handleUploadFile = async (file: File | undefined) => {
    if (!file) return;
    setNotice(null);

    const maxBytes = r2Status?.maxAudioBytes || 10 * 1024 * 1024;
    if (file.size > maxBytes) {
      setNotice({
        type: 'error',
        text: `Ukuran file ${formatFileSize(file.size)} melebihi batas maksimal ${formatFileSize(maxBytes)}.`,
      });
      return;
    }

    setUploading(true);
    try {
      const fallbackTitle = file.name.replace(/\.[^/.]+$/, '').replace(/[_-]+/g, ' ').trim();
      const uploaded = await uploadAudioToR2(file, { title: title.trim() || fallbackTitle });
      await saveMusicTrackDoc({
        title: uploaded.suggestedTitle || title.trim() || fallbackTitle || 'Lagu Undangan',
        artist: artist.trim() || 'e-Moment Library',
        category,
        mood: mood.trim(),
        audioUrl: uploaded.audioUrl,
        r2Key: uploaded.r2Key,
        fileSizeBytes: uploaded.fileSizeBytes,
        mimeType: uploaded.mimeType,
        isPublicLibrary: publishPublic,
        uploadedBy: actor.uid,
        uploadedByEmail: actor.email,
      });

      setTitle('');
      setArtist('');
      setMood('');
      await loadAll();
      setNotice({
        type: 'success',
        text: `Lagu "${uploaded.suggestedTitle}" (${formatFileSize(uploaded.fileSizeBytes)}) berhasil diunggah ke Cloudflare R2 dan masuk ke Perpustakaan Musik.`,
      });
    } catch (err) {
      setNotice({
        type: 'error',
        text: err instanceof Error ? err.message : 'Gagal mengunggah file musik ke Cloudflare R2.',
      });
    } finally {
      setUploading(false);
    }
  };

  const startEdit = (track: MusicTrackDoc) => {
    setEditingId(track.id);
    setEditTitle(track.title);
    setEditArtist(track.artist);
    setEditCategory(track.category);
    setEditMood(track.mood || '');
  };

  const saveEdit = async (track: MusicTrackDoc) => {
    if (!editTitle.trim()) {
      setNotice({ type: 'error', text: 'Judul lagu tidak boleh kosong.' });
      return;
    }
    setSavingEdit(true);
    try {
      await updateMusicTrackDoc(track.id, {
        title: editTitle.trim(),
        artist: editArtist.trim() || 'e-Moment Library',
        category: editCategory,
        mood: editMood.trim(),
      });
      setEditingId(null);
      await loadAll();
      setNotice({ type: 'success', text: `Detail lagu "${editTitle.trim()}" diperbarui.` });
    } catch (err) {
      setNotice({
        type: 'error',
        text: err instanceof Error ? err.message : 'Gagal menyimpan perubahan lagu.',
      });
    } finally {
      setSavingEdit(false);
    }
  };

  const togglePublic = async (track: MusicTrackDoc) => {
    try {
      await updateMusicTrackDoc(track.id, { isPublicLibrary: !track.isPublicLibrary });
      await loadAll();
      setNotice({
        type: 'success',
        text: !track.isPublicLibrary
          ? `"${track.title}" kini tampil di Perpustakaan Musik Publik.`
          : `"${track.title}" diubah menjadi privat.`,
      });
    } catch (err) {
      setNotice({
        type: 'error',
        text: err instanceof Error ? err.message : 'Gagal mengubah status visibilitas lagu.',
      });
    }
  };

  const copyUrl = async (track: MusicTrackDoc) => {
    try {
      await navigator.clipboard.writeText(track.audioUrl);
      setCopiedId(track.id);
      window.setTimeout(() => setCopiedId((prev) => (prev === track.id ? null : prev)), 2000);
    } catch {
      setNotice({ type: 'error', text: 'Tidak dapat menyalin tautan ke clipboard.' });
    }
  };

  const confirmDelete = async () => {
    if (!pendingDelete) return;
    setDeleting(true);
    try {
      if (playingId === pendingDelete.id) {
        audioRef.current?.stop();
        setPlayingId(null);
      }
      // Best-effort delete R2 object first, then Firestore metadata
      try {
        await deleteAudioFromR2(pendingDelete.r2Key);
      } catch (r2Err) {
        console.warn('R2 delete warning:', r2Err);
      }
      await deleteMusicTrackDoc(pendingDelete.id);
      await loadAll();
      setNotice({
        type: 'success',
        text: `Lagu "${pendingDelete.title}" telah dihapus dari Cloudflare R2 & Perpustakaan Musik.`,
      });
    } catch (err) {
      setNotice({
        type: 'error',
        text: err instanceof Error ? err.message : 'Gagal menghapus lagu.',
      });
    } finally {
      setDeleting(false);
      setPendingDelete(null);
    }
  };

  const publicCount = tracks.filter((t) => t.isPublicLibrary).length;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h2 className="font-serif text-2xl font-semibold text-[#24201C]">
            Perpustakaan Musik (Cloudflare R2)
          </h2>
          <p className="text-xs text-[#756B61] mt-1">
            Unggah file MP3/M4A/OGG/WAV langsung ke bucket Cloudflare R2 dan kelola daftar lagu bawaan yang dapat dipakai seluruh pengguna di editor.
          </p>
        </div>
        <button
          type="button"
          onClick={() => void loadAll()}
          disabled={loading}
          className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-[#DFD4C2] bg-white text-xs font-medium text-[#4D443B] hover:border-[#B8894A] disabled:opacity-50"
        >
          <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
          Muat Ulang
        </button>
      </div>

      {/* R2 Connection Status */}
      {r2Status && (
        <div
          className={`p-4 rounded-2xl border text-xs leading-relaxed ${
            r2Status.configured
              ? 'bg-emerald-50/70 border-emerald-200 text-emerald-900'
              : 'bg-amber-50/80 border-amber-200 text-amber-900'
          }`}
        >
          {r2Status.configured ? (
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <p className="font-semibold">Cloudflare R2 Terhubung</p>
                <p className="text-[11px] opacity-90 mt-0.5">
                  Bucket: <strong>{r2Status.bucketName}</strong> • Domain Publik:{' '}
                  <strong>{r2Status.publicUrl}</strong> • Maks. {formatFileSize(r2Status.maxAudioBytes)}/lagu
                </p>
              </div>
              <span className="text-[11px] font-semibold px-3 py-1 rounded-full bg-white/80 border border-emerald-200">
                {publicCount} Lagu Publik / {tracks.length} Total
              </span>
            </div>
          ) : (
            <div className="space-y-2">
              <p className="font-semibold">Cloudflare R2 Belum Dikonfigurasi di Server</p>
              <p className="text-[11px]">
                Untuk domain live, buka{' '}
                <strong>Cloudflare Dashboard → Workers &amp; Pages → Worker e-moment → Settings → Variables and Secrets</strong>,
                lalu tambahkan 5 variabel berikut (tanpa awalan <code>VITE_</code>) agar unggahan MP3 otomatis masuk ke bucket R2:
              </p>
              <div className="flex flex-wrap gap-1.5 pt-0.5">
                {['R2_ACCOUNT_ID', 'R2_ACCESS_KEY_ID', 'R2_SECRET_ACCESS_KEY', 'R2_BUCKET_NAME', 'R2_PUBLIC_URL'].map(
                  (envName) => {
                    const missing = (r2Status.missingVars || []).includes(envName);
                    const urlBad = envName === 'R2_PUBLIC_URL' && r2Status.invalidPublicUrl;
                    return (
                      <span
                        key={envName}
                        className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-md border text-[10px] font-semibold ${
                          missing
                            ? 'bg-white border-amber-300 text-amber-900'
                            : 'bg-emerald-50 border-emerald-300 text-emerald-800'
                        }`}
                      >
                        <code>{envName}</code>
                        <span>{urlBad ? '(Kurang https://)' : missing ? '(Kosong)' : '✓'}</span>
                      </span>
                    );
                  }
                )}
              </div>
              <p className="text-[11px] opacity-90">
                Pastikan <code>R2_PUBLIC_URL</code> diawali <code>https://</code> (contoh <code>https://pub-xxxx.r2.dev</code> atau Custom Domain seperti <code>https://media.e-moment.web.id</code>) tanpa garis miring di akhir.
              </p>
            </div>
          )}
        </div>
      )}

      {notice && (
        <div
          className={`p-3 rounded-xl border text-xs ${
            notice.type === 'success'
              ? 'bg-emerald-50 border-emerald-200 text-emerald-800'
              : 'bg-rose-50 border-rose-200 text-rose-700'
          }`}
        >
          {notice.text}
        </div>
      )}

      {/* Upload Form */}
      <div className="bg-[#FFFDF9] border border-[#EAE1D3] rounded-2xl p-5 space-y-4">
        <div className="flex items-center gap-2">
          <CloudUpload className="w-4 h-4 text-[#B8894A]" />
          <h3 className="font-semibold text-sm text-[#24201C]">
            Unggah Lagu Baru ke Cloudflare R2
          </h3>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          <div>
            <label className="text-[11px] text-[#756B61] block mb-1">Judul Lagu</label>
            <input
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="A Thousand Years (Piano)"
              className={inputCls}
            />
          </div>
          <div>
            <label className="text-[11px] text-[#756B61] block mb-1">Artis / Aransemen</label>
            <input
              type="text"
              value={artist}
              onChange={(e) => setArtist(e.target.value)}
              placeholder="e-Moment Library"
              className={inputCls}
            />
          </div>
          <div>
            <label className="text-[11px] text-[#756B61] block mb-1">Kategori</label>
            <select
              value={category}
              onChange={(e) => setCategory(e.target.value as MusicTrackCategory)}
              className={inputCls}
            >
              {CATEGORIES.map((cat) => (
                <option key={cat} value={cat}>
                  {cat}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="text-[11px] text-[#756B61] block mb-1">Suasana / Mood (Opsional)</label>
            <input
              type="text"
              value={mood}
              onChange={(e) => setMood(e.target.value)}
              placeholder="Romantis & Lembut"
              className={inputCls}
            />
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
          <label className="inline-flex items-center gap-2 text-xs text-[#4D443B] cursor-pointer">
            <input
              type="checkbox"
              checked={publishPublic}
              onChange={(e) => setPublishPublic(e.target.checked)}
            />
            <span>Langsung publikasikan ke Perpustakaan Musik semua pengguna</span>
          </label>

          <label
            className={`inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#1E1B18] text-white text-xs font-semibold transition-colors ${
              !r2Status?.configured || uploading
                ? 'opacity-50 pointer-events-none'
                : 'cursor-pointer hover:bg-[#332E29]'
            }`}
          >
            <CloudUpload className="w-4 h-4 text-[#DFBA74]" />
            <span>
              {uploading ? 'Mengunggah ke Cloudflare R2...' : 'Pilih File Audio & Unggah'}
            </span>
            <input
              type="file"
              accept=".mp3,.m4a,.ogg,.wav,.aac,.webm,audio/*"
              className="hidden"
              disabled={!r2Status?.configured || uploading}
              onChange={(e) => {
                void handleUploadFile(e.target.files?.[0]);
                e.target.value = '';
              }}
            />
          </label>
        </div>
      </div>

      {/* Tracks List */}
      <div className="bg-[#FFFDF9] border border-[#EAE1D3] rounded-2xl overflow-hidden">
        <div className="px-5 py-3.5 border-b border-[#EFE7DA] flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Music className="w-4 h-4 text-[#B8894A]" />
            <h3 className="font-semibold text-sm text-[#24201C]">
              Daftar Musik Tersimpan ({tracks.length})
            </h3>
          </div>
        </div>

        {loading ? (
          <div className="p-8 text-center text-xs text-[#756B61]">Memuat pustaka musik...</div>
        ) : tracks.length === 0 ? (
          <div className="p-10 text-center space-y-1.5">
            <p className="text-sm font-medium text-[#24201C]">Belum ada musik di Cloudflare R2</p>
            <p className="text-xs text-[#756B61]">
              Unggah lagu MP3 pertama Anda di formulir di atas untuk mengisi Perpustakaan Musik e-Moment.
            </p>
          </div>
        ) : (
          <div className="divide-y divide-[#F1E9DD]">
            {tracks.map((track) => {
              const isPlaying = playingId === track.id;
              const isEditing = editingId === track.id;
              return (
                <div key={track.id} className="p-4 flex flex-col gap-3">
                  <div className="flex flex-wrap items-center gap-3">
                    <button
                      type="button"
                      onClick={() => togglePlay(track)}
                      aria-label={isPlaying ? `Jeda ${track.title}` : `Putar ${track.title}`}
                      className={`w-9 h-9 rounded-full flex items-center justify-center shrink-0 transition-colors ${
                        isPlaying
                          ? 'bg-[#B8894A] text-white'
                          : 'bg-[#FAF7F2] text-[#24201C] border border-[#E4D9C7] hover:bg-[#EFE7DA]'
                      }`}
                    >
                      {isPlaying ? (
                        <Pause className="w-4 h-4" />
                      ) : (
                        <Play className="w-4 h-4 ml-0.5" />
                      )}
                    </button>

                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <p className="text-sm font-semibold text-[#24201C] truncate">
                          {track.title}
                        </p>
                        <span
                          className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-medium border ${
                            track.isPublicLibrary
                              ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                              : 'bg-stone-100 text-stone-600 border-stone-200'
                          }`}
                        >
                          {track.isPublicLibrary ? (
                            <>
                              <Globe className="w-2.5 h-2.5" /> Publik
                            </>
                          ) : (
                            <>
                              <Lock className="w-2.5 h-2.5" /> Privat
                            </>
                          )}
                        </span>
                      </div>
                      <p className="text-[11px] text-[#756B61] truncate mt-0.5">
                        {track.artist} • {track.category}
                        {track.mood ? ` • ${track.mood}` : ''} • {formatFileSize(track.fileSizeBytes)}
                      </p>
                    </div>

                    <div className="flex items-center gap-1.5 shrink-0">
                      <button
                        type="button"
                        onClick={() => void togglePublic(track)}
                        className="px-2.5 py-1.5 rounded-lg border border-[#E4D9C7] bg-white text-[11px] font-medium text-[#4D443B] hover:border-[#B8894A]"
                      >
                        {track.isPublicLibrary ? 'Jadikan Privat' : 'Publikasikan'}
                      </button>
                      <button
                        type="button"
                        onClick={() => void copyUrl(track)}
                        title="Salin URL Audio"
                        className="p-1.5 rounded-lg border border-[#E4D9C7] bg-white text-[#4D443B] hover:border-[#B8894A]"
                      >
                        {copiedId === track.id ? (
                          <Check className="w-3.5 h-3.5 text-emerald-600" />
                        ) : (
                          <Copy className="w-3.5 h-3.5" />
                        )}
                      </button>
                      <button
                        type="button"
                        onClick={() => (isEditing ? setEditingId(null) : startEdit(track))}
                        title="Edit Detail Lagu"
                        className="p-1.5 rounded-lg border border-[#E4D9C7] bg-white text-[#4D443B] hover:border-[#B8894A]"
                      >
                        {isEditing ? <X className="w-3.5 h-3.5" /> : <Pencil className="w-3.5 h-3.5" />}
                      </button>
                      <button
                        type="button"
                        onClick={() => setPendingDelete(track)}
                        title="Hapus Lagu"
                        className="p-1.5 rounded-lg border border-rose-200 bg-rose-50 text-rose-600 hover:bg-rose-100"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>

                  {isEditing && (
                    <div className="p-3 rounded-xl bg-[#FAF7F2] border border-[#EAE1D3] grid grid-cols-1 sm:grid-cols-4 gap-2 items-end">
                      <div>
                        <label className="text-[10px] text-[#756B61]">Judul</label>
                        <input
                          type="text"
                          value={editTitle}
                          onChange={(e) => setEditTitle(e.target.value)}
                          className={inputCls}
                        />
                      </div>
                      <div>
                        <label className="text-[10px] text-[#756B61]">Artis</label>
                        <input
                          type="text"
                          value={editArtist}
                          onChange={(e) => setEditArtist(e.target.value)}
                          className={inputCls}
                        />
                      </div>
                      <div>
                        <label className="text-[10px] text-[#756B61]">Kategori</label>
                        <select
                          value={editCategory}
                          onChange={(e) => setEditCategory(e.target.value as MusicTrackCategory)}
                          className={inputCls}
                        >
                          {CATEGORIES.map((cat) => (
                            <option key={cat} value={cat}>
                              {cat}
                            </option>
                          ))}
                        </select>
                      </div>
                      <div className="flex gap-1.5">
                        <input
                          type="text"
                          value={editMood}
                          onChange={(e) => setEditMood(e.target.value)}
                          placeholder="Mood"
                          className={inputCls}
                        />
                        <button
                          type="button"
                          disabled={savingEdit}
                          onClick={() => void saveEdit(track)}
                          className="px-3 py-2 rounded-xl bg-[#1E1B18] text-white text-xs font-semibold inline-flex items-center gap-1 shrink-0 disabled:opacity-50"
                        >
                          <Save className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </div>

      <ConfirmDialog
        open={Boolean(pendingDelete)}
        title="Hapus Lagu dari Perpustakaan?"
        description={
          pendingDelete
            ? `File "${pendingDelete.title}" akan dihapus dari penyimpanan Cloudflare R2 dan daftar Perpustakaan Musik. Undangan yang sedang memakai URL ini mungkin tidak lagi memutar audio.`
            : ''
        }
        confirmLabel="Ya, Hapus Lagu"
        tone="danger"
        busy={deleting}
        onConfirm={() => void confirmDelete()}
        onCancel={() => {
          if (!deleting) setPendingDelete(null);
        }}
      />
    </div>
  );
};
