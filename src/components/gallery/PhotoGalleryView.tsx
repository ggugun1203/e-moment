import React, { useState } from 'react';
import { Check, Plus, Trash2, Upload } from 'lucide-react';
import { GENERATED_ASSETS } from '../../lib/assets';
import { compressImageFile, formatFileSize } from '../../lib/imageCompressor';
import { InvitationDoc, MediaAssetDoc, UserProfile } from '../../types';
import { addMediaAsset, deleteMediaAsset } from '../../services/firestoreService';
import { SafeImage } from '../invitation/TemplateOrnaments';

interface PhotoGalleryViewProps {
  user: UserProfile;
  activeInvitation: InvitationDoc | null;
  mediaItems: MediaAssetDoc[];
  onRefreshMedia: () => Promise<void>;
  onAttachPhotoToInvitation: (photoUrl: string) => Promise<void>;
  onRemovePhotoFromInvitation: (photoUrl: string) => Promise<void>;
}

const CURATED_PRESETS = [
  { title: 'Potret Pasangan Konservatori', category: 'Pre-Wedding', url: GENERATED_ASSETS.weddingCoupleHero },
  { title: 'Ballroom Resepsi Botani', category: 'Lokasi', url: GENERATED_ASSETS.weddingCeremonyVenue },
  { title: 'Cincin Pernikahan Emas Sampanye', category: 'Detail', url: GENERATED_ASSETS.weddingRingDetail },
  { title: 'Komposisi Mawar Taman Ivory', category: 'Ornamen', url: GENERATED_ASSETS.floralIvoryHero },
  { title: 'Filigree Zamrud & Emas', category: 'Ornamen', url: GENERATED_ASSETS.floralEmeraldGold },
];

export const PhotoGalleryView: React.FC<PhotoGalleryViewProps> = ({
  user,
  activeInvitation,
  mediaItems,
  onRefreshMedia,
  onAttachPhotoToInvitation,
  onRemovePhotoFromInvitation,
}) => {
  const [title, setTitle] = useState('');
  const [url, setUrl] = useState('');
  const [category, setCategory] = useState('Pre-Wedding');
  const [saving, setSaving] = useState(false);
  const [uploadStatus, setUploadStatus] = useState<string | null>(null);

  const attachedSet = new Set(activeInvitation?.content.galleryPhotos || []);

  const [urlError, setUrlError] = useState<string | null>(null);

  const handleAdd = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim() || !url.trim()) return;
    const trimmedUrl = url.trim();
    if (!/^https?:\/\//i.test(trimmedUrl)) {
      setUrlError('Mohon masukkan URL gambar https:// atau http:// yang valid.');
      return;
    }
    setUrlError(null);
    setSaving(true);
    try {
      await addMediaAsset({
        ownerId: user.uid,
        invitationId: activeInvitation?.id,
        title: title.trim(),
        url: trimmedUrl,
        category,
      });
      setTitle('');
      setUrl('');
      await onRefreshMedia();
    } finally {
      setSaving(false);
    }
  };

  const handleUploadCompressedFile = async (file: File | undefined) => {
    if (!file) return;
    setSaving(true);
    setUrlError(null);
    setUploadStatus(null);
    try {
      const compressed = await compressImageFile(file, {
        maxWidth: 960,
        maxHeight: 1200,
        initialQuality: 0.78,
        maxTargetBytes: 125 * 1024,
      });
      const autoTitle =
        title.trim() || file.name.replace(/\.[^/.]+$/, '').replace(/[_-]+/g, ' ').trim() || 'Foto Pernikahan';
      await addMediaAsset({
        ownerId: user.uid,
        invitationId: activeInvitation?.id,
        title: autoTitle,
        url: compressed.dataUrl,
        category,
      });
      setTitle('');
      setUploadStatus(
        `Foto "${autoTitle}" terkompresi (${compressed.format.toUpperCase()}): ${formatFileSize(compressed.originalBytes)} → ${formatFileSize(compressed.compressedBytes)}`
      );
      await onRefreshMedia();
    } catch {
      setUrlError('Gagal mengompresi foto. Pastikan format gambar JPG, PNG, atau WebP.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-serif text-2xl sm:text-3xl font-semibold text-[#24201C]">
          Galeri Foto &amp; Media
        </h1>
        <p className="text-sm text-[#756B61] mt-1">
          Kelola foto pre-wedding (otomatis terkompresi agar ringan) dan pasangkan langsung ke{' '}
          <strong>{activeInvitation?.title || 'undangan aktif Anda'}</strong>.
        </p>
      </div>

      {/* Add Media Form */}
      <form onSubmit={handleAdd} className="bg-[#FFFDF9] border border-[#EAE1D3] rounded-2xl p-5 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="font-serif text-base font-semibold text-[#24201C]">Tambah Foto ke Pustaka</h2>
          <label className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#B8894A] text-white text-xs font-semibold cursor-pointer hover:opacity-95 transition-opacity">
            <Upload className="w-3.5 h-3.5" />
            <span>{saving ? 'Mengompres...' : 'Unggah Foto (Auto-Kompres)'}</span>
            <input
              type="file"
              accept="image/*"
              className="hidden"
              disabled={saving}
              onChange={(e) => {
                handleUploadCompressedFile(e.target.files?.[0]);
                e.target.value = '';
              }}
            />
          </label>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-4 gap-3 text-xs">
          <input
            type="text"
            required
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="Judul foto (cth. Potret Lamaran)"
            className="px-3 py-2 rounded-xl border border-[#E4D9C7] bg-white text-sm"
          />
          <input
            type="url"
            required
            value={url}
            onChange={(e) => setUrl(e.target.value)}
            placeholder="Atau tempel URL Gambar HTTPS"
            className="md:col-span-2 px-3 py-2 rounded-xl border border-[#E4D9C7] bg-white text-sm"
          />
          <div className="flex gap-2">
            <select
              value={category}
              onChange={(e) => setCategory(e.target.value)}
              className="flex-1 px-3 py-2 rounded-xl border border-[#E4D9C7] bg-white text-sm"
            >
              <option value="Pre-Wedding">Pre-Wedding</option>
              <option value="Lokasi">Lokasi</option>
              <option value="Detail">Detail</option>
              <option value="Keluarga">Keluarga</option>
            </select>
            <button
              type="submit"
              disabled={saving}
              className="px-4 py-2 rounded-xl bg-[#1E1B18] text-white text-xs font-semibold inline-flex items-center gap-1 whitespace-nowrap"
            >
              <Plus className="w-3.5 h-3.5" /> Tambah
            </button>
          </div>
        </div>
        {uploadStatus && <p className="text-xs text-emerald-700 font-medium">{uploadStatus}</p>}
        {urlError && <p className="text-xs text-red-600">{urlError}</p>}
      </form>

      {/* Active Invitation Gallery */}
      {activeInvitation && (
        <section className="space-y-3">
          <h2 className="font-serif text-lg font-semibold text-[#24201C]">
            Galeri Undangan Aktif ({activeInvitation.content.galleryPhotos.length} foto)
          </h2>
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-4">
            {activeInvitation.content.galleryPhotos.map((photo, idx) => (
              <div
                key={`${photo}-${idx}`}
                className="bg-[#FFFDF9] border border-[#EAE1D3] rounded-2xl overflow-hidden group relative"
              >
                <div className="aspect-[4/3]">
                  <SafeImage src={photo} alt={`Foto galeri ${idx + 1}`} className="w-full h-full object-cover" />
                </div>
                <div className="p-2.5 flex items-center justify-between text-xs">
                  <span className="text-[#756B61]">Momen #{idx + 1}</span>
                  <button
                    type="button"
                    onClick={() => onRemovePhotoFromInvitation(photo)}
                    className="text-red-600 hover:underline inline-flex items-center gap-1"
                  >
                    <Trash2 className="w-3 h-3" /> Hapus
                  </button>
                </div>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* User Media + Curated Fine-Art Library */}
      <section className="space-y-3">
        <h2 className="font-serif text-lg font-semibold text-[#24201C]">
          Pustaka Anda &amp; Aset Editorial e-Moment
        </h2>
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-4">
          {[...mediaItems.map((m) => ({ ...m, isCustom: true })), ...CURATED_PRESETS.map((p, i) => ({ id: `preset-${i}`, ...p, isCustom: false }))].map(
            (item) => {
              const attached = attachedSet.has(item.url);
              return (
                <div
                  key={item.id}
                  className="bg-[#FFFDF9] border border-[#EAE1D3] rounded-2xl overflow-hidden flex flex-col"
                >
                  <div className="aspect-[4/3]">
                    <SafeImage src={item.url} alt={item.title} className="w-full h-full object-cover" />
                  </div>
                  <div className="p-3 flex-1 flex flex-col justify-between gap-2 text-xs">
                    <div>
                      <p className="font-medium text-[#24201C] truncate">{item.title}</p>
                      <p className="text-[11px] text-[#8C8073]">{item.category}</p>
                    </div>
                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() =>
                          attached ? onRemovePhotoFromInvitation(item.url) : onAttachPhotoToInvitation(item.url)
                        }
                        className={`flex-1 py-1.5 px-2 rounded-lg text-[11px] font-medium inline-flex items-center justify-center gap-1 ${
                          attached
                            ? 'bg-[#2F7D57] text-white'
                            : 'bg-[#1E1B18] text-white hover:bg-[#322D28]'
                        }`}
                      >
                        {attached ? <Check className="w-3 h-3" /> : <Plus className="w-3 h-3" />}
                        <span>{attached ? 'Di Galeri' : 'Pasang'}</span>
                      </button>
                      {item.isCustom && (
                        <button
                          type="button"
                          onClick={async () => {
                            await deleteMediaAsset(item.id);
                            await onRefreshMedia();
                          }}
                          className="p-1.5 rounded-lg border border-[#E4D9C7] text-red-600"
                          title="Hapus Aset"
                        >
                          <Trash2 className="w-3 h-3" />
                        </button>
                      )}
                    </div>
                  </div>
                </div>
              );
            }
          )}
        </div>
      </section>
    </div>
  );
};
