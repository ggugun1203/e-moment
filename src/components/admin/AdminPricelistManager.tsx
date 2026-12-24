import React, { useEffect, useState } from 'react';
import {
  ArrowDown,
  ArrowUp,
  Camera,
  CheckCircle2,
  Copy,
  ExternalLink,
  Layers,
  Plus,
  RotateCcw,
  Save,
  Sparkles,
  Trash2,
} from 'lucide-react';
import {
  PricelistAddonItem,
  PricelistCategory,
  PricelistPackageItem,
  UserProfile,
  VendorPricelistDoc,
} from '../../types';
import { DEFAULT_GIYMIC_PRICELIST, GIYMIC_VENDOR_ID } from '../../data/giymicPricelistData';
import {
  adminCreateSystemLog,
  adminSaveVendorPricelist,
  fetchVendorPricelist,
  makeId,
} from '../../services/firestoreService';
import { ConfirmDialog } from '../ui/ConfirmDialog';

interface AdminPricelistManagerProps {
  actor: UserProfile;
  onOpenPublicPricelist: () => void;
}

type EditorTab = 'brand' | 'pernikahan' | 'lamaran' | 'addons';

function formatIdrShort(val: number): string {
  return `Rp ${Math.max(0, Math.round(val || 0)).toLocaleString('id-ID')}`;
}

export const AdminPricelistManager: React.FC<AdminPricelistManagerProps> = ({
  actor,
  onOpenPublicPricelist,
}) => {
  const [draft, setDraft] = useState<VendorPricelistDoc>(DEFAULT_GIYMIC_PRICELIST);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [tab, setTab] = useState<EditorTab>('pernikahan');
  const [statusBanner, setStatusBanner] = useState<{
    type: 'success' | 'error';
    text: string;
  } | null>(null);
  const [confirmResetOpen, setConfirmResetOpen] = useState(false);
  const [expandedPkgId, setExpandedPkgId] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    fetchVendorPricelist(GIYMIC_VENDOR_ID)
      .then((docData) => {
        if (active) {
          setDraft(docData);
          const firstWedding = docData.packages.find((p) => p.category === 'pernikahan');
          if (firstWedding) setExpandedPkgId(firstWedding.id);
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const showStatus = (type: 'success' | 'error', text: string) => {
    setStatusBanner({ type, text });
    window.setTimeout(() => setStatusBanner(null), 4000);
  };

  const handleSave = async () => {
    setSaving(true);
    try {
      const saved = await adminSaveVendorPricelist(draft);
      setDraft(saved);
      await adminCreateSystemLog({
        actorUid: actor.uid,
        actorEmail: actor.email,
        level: 'info',
        action: 'UPDATE_GIYMIC_PRICELIST',
        details: `Menyimpan pricelist ${saved.brandName} (${saved.packages.length} paket, ${saved.addons.length} plugin).`,
      });
      showStatus(
        'success',
        'Pricelist Giymic Potret berhasil disimpan ke database dan langsung aktif di /giymic/pricelist.'
      );
    } catch (err) {
      showStatus(
        'error',
        err instanceof Error ? err.message : 'Gagal menyimpan pricelist ke Firestore.'
      );
    } finally {
      setSaving(false);
    }
  };

  const handleConfirmReset = async () => {
    setConfirmResetOpen(false);
    const resetDoc: VendorPricelistDoc = {
      ...DEFAULT_GIYMIC_PRICELIST,
      packages: DEFAULT_GIYMIC_PRICELIST.packages.map((p) => ({ ...p, features: [...p.features] })),
      addons: DEFAULT_GIYMIC_PRICELIST.addons.map((a) => ({ ...a })),
    };
    setDraft(resetDoc);
    setSaving(true);
    try {
      const saved = await adminSaveVendorPricelist(resetDoc);
      setDraft(saved);
      showStatus('success', 'Pricelist berhasil dikembalikan ke pengaturan awal Giymic Potret.');
    } catch (err) {
      showStatus(
        'error',
        err instanceof Error ? err.message : 'Gagal mereset pricelist ke database.'
      );
    } finally {
      setSaving(false);
    }
  };

  const updatePackage = (pkgId: string, patch: Partial<PricelistPackageItem>) => {
    setDraft((prev) => ({
      ...prev,
      packages: prev.packages.map((p) => (p.id === pkgId ? { ...p, ...patch } : p)),
    }));
  };

  const addPackage = (category: PricelistCategory) => {
    if (draft.packages.length >= 24) {
      showStatus('error', 'Maksimal 24 paket dapat disimpan dalam satu pricelist.');
      return;
    }
    const existingCount = draft.packages.filter((p) => p.category === category).length;
    const newId = makeId(category === 'pernikahan' ? 'wed' : 'lam');
    const newPkg: PricelistPackageItem = {
      id: newId,
      category,
      categoryPrefix: category === 'pernikahan' ? 'Pernikahan' : 'Lamaran',
      name: `Paket Baru ${existingCount + 1}`,
      badgeLabel: '',
      subtitle: 'Deskripsi singkat keunggulan paket dokumentasi.',
      originalPriceIdr: 0,
      priceIdr: category === 'pernikahan' ? 1500000 : 750000,
      unitLabel: '/ paket',
      idealForNote: 'Cocok untuk acara pernikahan atau lamaran Anda.',
      features: [
        'All File Original Google Drive',
        '100+ Foto Editan Pilihan Tone Estetik',
      ],
      highlighted: false,
      sortOrder: existingCount + 1,
      isActive: true,
    };
    setDraft((prev) => ({
      ...prev,
      packages: [...prev.packages, newPkg],
    }));
    setExpandedPkgId(newId);
  };

  const duplicatePackage = (pkg: PricelistPackageItem) => {
    if (draft.packages.length >= 24) {
      showStatus('error', 'Maksimal 24 paket dapat disimpan dalam satu pricelist.');
      return;
    }
    const newId = makeId(pkg.category === 'pernikahan' ? 'wed' : 'lam');
    const copyPkg: PricelistPackageItem = {
      ...pkg,
      id: newId,
      name: `${pkg.name} (Salinan)`,
      features: [...pkg.features],
      sortOrder: draft.packages.filter((p) => p.category === pkg.category).length + 1,
    };
    setDraft((prev) => ({
      ...prev,
      packages: [...prev.packages, copyPkg],
    }));
    setExpandedPkgId(newId);
  };

  const deletePackage = (pkgId: string) => {
    setDraft((prev) => ({
      ...prev,
      packages: prev.packages.filter((p) => p.id !== pkgId),
    }));
    if (expandedPkgId === pkgId) setExpandedPkgId(null);
  };

  const movePackage = (category: PricelistCategory, pkgId: string, dir: -1 | 1) => {
    const catList = draft.packages
      .filter((p) => p.category === category)
      .sort((a, b) => (a.sortOrder || 0) - (b.sortOrder || 0));
    const idx = catList.findIndex((p) => p.id === pkgId);
    const targetIdx = idx + dir;
    if (idx < 0 || targetIdx < 0 || targetIdx >= catList.length) return;
    const swapped = [...catList];
    const [moved] = swapped.splice(idx, 1);
    swapped.splice(targetIdx, 0, moved);
    const orderMap = new Map<string, number>();
    swapped.forEach((item, i) => orderMap.set(item.id, i + 1));

    setDraft((prev) => ({
      ...prev,
      packages: prev.packages.map((p) =>
        orderMap.has(p.id) ? { ...p, sortOrder: orderMap.get(p.id)! } : p
      ),
    }));
  };

  const updateAddon = (addonId: string, patch: Partial<PricelistAddonItem>) => {
    setDraft((prev) => ({
      ...prev,
      addons: prev.addons.map((a) => (a.id === addonId ? { ...a, ...patch } : a)),
    }));
  };

  const addAddon = () => {
    if (draft.addons.length >= 20) {
      showStatus('error', 'Maksimal 20 plugin tambahan dapat disimpan.');
      return;
    }
    const newAddon: PricelistAddonItem = {
      id: makeId('addon'),
      name: 'Plugin Tambahan Baru',
      tag: 'Add-on',
      priceIdr: 250000,
      unitLabel: '/ acara',
      description: 'Deskripsi layanan tambahan atau cetak/video ekstra.',
      isActive: true,
      sortOrder: draft.addons.length + 1,
    };
    setDraft((prev) => ({
      ...prev,
      addons: [...prev.addons, newAddon],
    }));
  };

  const deleteAddon = (addonId: string) => {
    setDraft((prev) => ({
      ...prev,
      addons: prev.addons.filter((a) => a.id !== addonId),
    }));
  };

  const moveAddon = (addonId: string, dir: -1 | 1) => {
    const sorted = [...draft.addons].sort((a, b) => (a.sortOrder || 0) - (b.sortOrder || 0));
    const idx = sorted.findIndex((a) => a.id === addonId);
    const target = idx + dir;
    if (idx < 0 || target < 0 || target >= sorted.length) return;
    const [moved] = sorted.splice(idx, 1);
    sorted.splice(target, 0, moved);
    setDraft((prev) => ({
      ...prev,
      addons: sorted.map((item, i) => ({ ...item, sortOrder: i + 1 })),
    }));
  };

  const weddingPackages = draft.packages
    .filter((p) => p.category === 'pernikahan')
    .sort((a, b) => (a.sortOrder || 0) - (b.sortOrder || 0));
  const lamaranPackages = draft.packages
    .filter((p) => p.category === 'lamaran')
    .sort((a, b) => (a.sortOrder || 0) - (b.sortOrder || 0));
  const sortedAddons = [...draft.addons].sort((a, b) => (a.sortOrder || 0) - (b.sortOrder || 0));

  if (loading) {
    return (
      <div className="p-8 rounded-2xl bg-[#FFFDF9] border border-[#EAE1D3] text-center text-sm text-[#756B61]">
        Memuat konfigurasi pricelist Giymic Potret...
      </div>
    );
  }

  const renderPackageEditorList = (category: PricelistCategory, items: PricelistPackageItem[]) => (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h3 className="font-serif text-lg font-semibold text-[#1E1B18]">
            {category === 'pernikahan' ? 'Daftar Paket Pernikahan' : 'Daftar Paket Lamaran'}
          </h3>
          <p className="text-xs text-[#756B61]">
            Atur nama paket, harga coret, harga promo, badge unggulan, dan daftar fasilitas.
          </p>
        </div>
        <button
          type="button"
          onClick={() => addPackage(category)}
          className="px-4 py-2 rounded-xl bg-[#1E1B18] hover:bg-[#312B25] text-[#DFBA74] text-xs font-semibold flex items-center gap-1.5"
        >
          <Plus className="w-4 h-4" />
          <span>Tambah Paket {category === 'pernikahan' ? 'Pernikahan' : 'Lamaran'}</span>
        </button>
      </div>

      {items.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-[#D8CBB8] bg-[#FAF7F2] p-8 text-center text-xs text-[#756B61]">
          Belum ada paket di kategori ini. Klik tombol Tambah Paket di atas.
        </div>
      ) : (
        <div className="space-y-3">
          {items.map((pkg, idx) => {
            const expanded = expandedPkgId === pkg.id;
            return (
              <div
                key={pkg.id}
                className={`rounded-2xl border bg-[#FFFDF9] overflow-hidden transition-colors ${
                  pkg.highlighted ? 'border-[#B8894A]/70' : 'border-[#E6DCCB]'
                }`}
              >
                {/* Collapsed Header Row */}
                <div className="px-4 sm:px-5 py-3.5 flex flex-wrap items-center justify-between gap-3 bg-[#FAF7F2]/70">
                  <button
                    type="button"
                    onClick={() => setExpandedPkgId(expanded ? null : pkg.id)}
                    className="flex items-center gap-3 text-left min-w-0 flex-1"
                  >
                    <span className="w-7 h-7 rounded-lg bg-[#EFE7DA] text-[#595047] text-xs font-bold flex items-center justify-center shrink-0 tabular-nums">
                      {idx + 1}
                    </span>
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <p className="font-serif text-base font-semibold text-[#1E1B18] truncate">
                          {pkg.categoryPrefix} • {pkg.name}
                        </p>
                        {pkg.badgeLabel && (
                          <span className="text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded bg-[#F3E7D1] text-[#8E652B]">
                            {pkg.badgeLabel}
                          </span>
                        )}
                        {!pkg.isActive && (
                          <span className="text-[10px] font-semibold px-2 py-0.5 rounded bg-neutral-200 text-neutral-700">
                            Nonaktif
                          </span>
                        )}
                      </div>
                      <p className="text-xs text-[#665C52] tabular-nums">
                        {formatIdrShort(pkg.priceIdr)} {pkg.unitLabel}
                        {pkg.originalPriceIdr && pkg.originalPriceIdr > pkg.priceIdr
                          ? ` (coret ${formatIdrShort(pkg.originalPriceIdr)})`
                          : ''}
                        {' • '}
                        {pkg.features.length} poin fitur
                      </p>
                    </div>
                  </button>

                  <div className="flex items-center gap-1.5 shrink-0">
                    <button
                      type="button"
                      onClick={() => movePackage(category, pkg.id, -1)}
                      disabled={idx === 0}
                      title="Geser naik"
                      className="p-2 rounded-lg border border-[#E6DCCB] bg-white disabled:opacity-40 hover:bg-[#F3ECE1]"
                    >
                      <ArrowUp className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => movePackage(category, pkg.id, 1)}
                      disabled={idx === items.length - 1}
                      title="Geser turun"
                      className="p-2 rounded-lg border border-[#E6DCCB] bg-white disabled:opacity-40 hover:bg-[#F3ECE1]"
                    >
                      <ArrowDown className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => duplicatePackage(pkg)}
                      title="Duplikasi paket"
                      className="p-2 rounded-lg border border-[#E6DCCB] bg-white hover:bg-[#F3ECE1]"
                    >
                      <Copy className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => deletePackage(pkg.id)}
                      title="Hapus paket"
                      className="p-2 rounded-lg border border-red-200 bg-red-50 text-red-700 hover:bg-red-100"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => setExpandedPkgId(expanded ? null : pkg.id)}
                      className="px-3 py-1.5 rounded-lg bg-[#1E1B18] text-white text-xs font-medium ml-1"
                    >
                      {expanded ? 'Tutup' : 'Edit'}
                    </button>
                  </div>
                </div>

                {/* Expanded Edit Form */}
                {expanded && (
                  <div className="p-5 border-t border-[#EFE7DA] grid grid-cols-1 md:grid-cols-2 gap-4">
                    <label className="space-y-1">
                      <span className="text-xs font-medium text-[#4A4138]">
                        Prefix Kategori (Contoh: Pernikahan / Lamaran)
                      </span>
                      <input
                        type="text"
                        value={pkg.categoryPrefix}
                        onChange={(e) => updatePackage(pkg.id, { categoryPrefix: e.target.value })}
                        className="w-full px-3 py-2 rounded-xl border border-[#DFD3C1] bg-white text-xs"
                      />
                    </label>

                    <label className="space-y-1">
                      <span className="text-xs font-medium text-[#4A4138]">
                        Nama Tier Paket (Contoh: Only File, Basic, Standard, Ultimate)
                      </span>
                      <input
                        type="text"
                        value={pkg.name}
                        onChange={(e) => updatePackage(pkg.id, { name: e.target.value })}
                        className="w-full px-3 py-2 rounded-xl border border-[#DFD3C1] bg-white text-xs"
                      />
                    </label>

                    <label className="space-y-1">
                      <span className="text-xs font-medium text-[#4A4138]">
                        Label Badge Opsional (Contoh: FAVORIT LAMARAN / LENGKAP SPESIAL)
                      </span>
                      <input
                        type="text"
                        value={pkg.badgeLabel || ''}
                        onChange={(e) => updatePackage(pkg.id, { badgeLabel: e.target.value })}
                        placeholder="Kosongkan jika tidak perlu badge"
                        className="w-full px-3 py-2 rounded-xl border border-[#DFD3C1] bg-white text-xs"
                      />
                    </label>

                    <div className="grid grid-cols-3 gap-2.5">
                      <label className="space-y-1">
                        <span className="text-xs font-medium text-[#4A4138]">Harga Coret (Rp)</span>
                        <input
                          type="number"
                          min={0}
                          step={50000}
                          value={pkg.originalPriceIdr || 0}
                          onChange={(e) =>
                            updatePackage(pkg.id, {
                              originalPriceIdr: Math.max(0, Number(e.target.value) || 0),
                            })
                          }
                          className="w-full px-3 py-2 rounded-xl border border-[#DFD3C1] bg-white text-xs tabular-nums"
                        />
                      </label>

                      <label className="space-y-1">
                        <span className="text-xs font-medium text-[#4A4138]">Harga Paket (Rp)</span>
                        <input
                          type="number"
                          min={0}
                          step={50000}
                          value={pkg.priceIdr}
                          onChange={(e) =>
                            updatePackage(pkg.id, {
                              priceIdr: Math.max(0, Number(e.target.value) || 0),
                            })
                          }
                          className="w-full px-3 py-2 rounded-xl border border-[#DFD3C1] bg-white text-xs font-semibold tabular-nums"
                        />
                      </label>

                      <label className="space-y-1">
                        <span className="text-xs font-medium text-[#4A4138]">Satuan</span>
                        <input
                          type="text"
                          value={pkg.unitLabel}
                          onChange={(e) => updatePackage(pkg.id, { unitLabel: e.target.value })}
                          className="w-full px-3 py-2 rounded-xl border border-[#DFD3C1] bg-white text-xs"
                        />
                      </label>
                    </div>

                    <label className="space-y-1 md:col-span-2">
                      <span className="text-xs font-medium text-[#4A4138]">Deskripsi Singkat Paket</span>
                      <textarea
                        rows={2}
                        value={pkg.subtitle}
                        onChange={(e) => updatePackage(pkg.id, { subtitle: e.target.value })}
                        className="w-full px-3 py-2 rounded-xl border border-[#DFD3C1] bg-white text-xs"
                      />
                    </label>

                    <label className="space-y-1 md:col-span-2">
                      <span className="text-xs font-medium text-[#4A4138]">
                        Catatan Rekomendasi (&ldquo;Cocok untuk...&rdquo;)
                      </span>
                      <input
                        type="text"
                        value={pkg.idealForNote || ''}
                        onChange={(e) => updatePackage(pkg.id, { idealForNote: e.target.value })}
                        className="w-full px-3 py-2 rounded-xl border border-[#DFD3C1] bg-white text-xs"
                      />
                    </label>

                    <label className="space-y-1 md:col-span-2">
                      <span className="text-xs font-medium text-[#4A4138]">
                        Daftar Fasilitas / Poin Centang (1 baris per poin)
                      </span>
                      <textarea
                        rows={6}
                        value={(pkg.features || []).join('\n')}
                        onChange={(e) =>
                          updatePackage(pkg.id, {
                            features: e.target.value.split('\n'),
                          })
                        }
                        className="w-full px-3 py-2 rounded-xl border border-[#DFD3C1] bg-white text-xs leading-relaxed font-mono"
                      />
                    </label>

                    <div className="md:col-span-2 flex flex-wrap items-center gap-6 pt-1">
                      <label className="inline-flex items-center gap-2 text-xs font-medium text-[#24201C] cursor-pointer">
                        <input
                          type="checkbox"
                          checked={Boolean(pkg.highlighted)}
                          onChange={(e) => updatePackage(pkg.id, { highlighted: e.target.checked })}
                          className="w-4 h-4 accent-[#B8894A]"
                        />
                        <span>Sorot Kartu dengan Bingkai Emas Unggulan</span>
                      </label>

                      <label className="inline-flex items-center gap-2 text-xs font-medium text-[#24201C] cursor-pointer">
                        <input
                          type="checkbox"
                          checked={pkg.isActive !== false}
                          onChange={(e) => updatePackage(pkg.id, { isActive: e.target.checked })}
                          className="w-4 h-4 accent-[#B8894A]"
                        />
                        <span>Tampilkan di Halaman Publik</span>
                      </label>
                    </div>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );

  return (
    <div className="space-y-6">
      {/* Top Action Card */}
      <div className="rounded-2xl bg-[#FFFDF9] border border-[#E6DCCB] p-5 sm:p-6 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div className="flex items-start gap-3.5">
          <div className="w-11 h-11 rounded-2xl bg-[#1E1B18] text-[#DFBA74] flex items-center justify-center shrink-0">
            <Camera className="w-5 h-5" />
          </div>
          <div>
            <h2 className="font-serif text-xl sm:text-2xl font-semibold text-[#1E1B18]">
              Kustomisasi Pricelist {draft.brandName}
            </h2>
            <p className="text-xs sm:text-sm text-[#665C52] mt-0.5">
              Kelola paket pernikahan, paket lamaran, nomor WhatsApp booking, serta plugin tambahan (WCC, Cinematik, Flashdisk) untuk halaman{' '}
              <strong className="text-[#1E1B18]">/giymic/pricelist</strong>.
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 shrink-0">
          <button
            type="button"
            onClick={onOpenPublicPricelist}
            className="px-4 py-2.5 rounded-xl border border-[#DFD3C1] bg-white hover:bg-[#F3ECE1] text-xs font-semibold text-[#24201C] flex items-center gap-1.5"
          >
            <ExternalLink className="w-3.5 h-3.5 text-[#B8894A]" />
            <span>Lihat /giymic/pricelist</span>
          </button>

          <button
            type="button"
            onClick={() => setConfirmResetOpen(true)}
            className="px-3.5 py-2.5 rounded-xl border border-[#DFD3C1] bg-white hover:bg-[#F3ECE1] text-xs font-medium text-[#595047] flex items-center gap-1.5"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>Reset Bawaan</span>
          </button>

          <button
            type="button"
            onClick={handleSave}
            disabled={saving}
            className="px-5 py-2.5 rounded-xl bg-[#B8894A] hover:bg-[#9E7339] disabled:opacity-60 text-white text-xs font-semibold flex items-center gap-1.5 shadow-xs"
          >
            <Save className="w-4 h-4" />
            <span>{saving ? 'Menyimpan...' : 'Simpan Pricelist'}</span>
          </button>
        </div>
      </div>

      {/* Inline Status Feedback */}
      {statusBanner && (
        <div
          className={`px-4 py-3 rounded-xl border text-xs font-medium flex items-center gap-2 ${
            statusBanner.type === 'success'
              ? 'bg-emerald-50 border-emerald-200 text-emerald-900'
              : 'bg-red-50 border-red-200 text-red-900'
          }`}
        >
          <CheckCircle2 className="w-4 h-4 shrink-0" />
          <span>{statusBanner.text}</span>
        </div>
      )}

      {/* Sub-Tabs */}
      <div className="flex flex-wrap gap-2">
        {[
          {
            id: 'pernikahan' as const,
            label: `Paket Pernikahan (${weddingPackages.length})`,
            icon: Layers,
          },
          {
            id: 'lamaran' as const,
            label: `Paket Lamaran (${lamaranPackages.length})`,
            icon: Layers,
          },
          {
            id: 'addons' as const,
            label: `Plugin & Tambahan (${sortedAddons.length})`,
            icon: Sparkles,
          },
          {
            id: 'brand' as const,
            label: 'Profil Studio & WhatsApp',
            icon: Camera,
          },
        ].map((item) => {
          const Icon = item.icon;
          const active = tab === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => setTab(item.id)}
              className={`px-4 py-2.5 rounded-xl text-xs font-semibold flex items-center gap-2 border transition-colors ${
                active
                  ? 'bg-[#1E1B18] border-[#1E1B18] text-[#DFBA74]'
                  : 'bg-[#FFFDF9] border-[#E6DCCB] text-[#595047] hover:bg-[#F3ECE1]'
              }`}
            >
              <Icon className="w-3.5 h-3.5" />
              <span>{item.label}</span>
            </button>
          );
        })}
      </div>

      {/* Tab Content */}
      {tab === 'pernikahan' && renderPackageEditorList('pernikahan', weddingPackages)}

      {tab === 'lamaran' && renderPackageEditorList('lamaran', lamaranPackages)}

      {tab === 'addons' && (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h3 className="font-serif text-lg font-semibold text-[#1E1B18]">
                Tambahan Plugin (Video WCC, Cinematik &amp; Flashdisk)
              </h3>
              <p className="text-xs text-[#756B61]">
                Pengunjung bisa memilih tambahan ini untuk otomatis dihitung bersama paket pilihan.
              </p>
            </div>
            <button
              type="button"
              onClick={addAddon}
              className="px-4 py-2 rounded-xl bg-[#1E1B18] hover:bg-[#312B25] text-[#DFBA74] text-xs font-semibold flex items-center gap-1.5"
            >
              <Plus className="w-4 h-4" />
              <span>Tambah Plugin</span>
            </button>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            {sortedAddons.map((addon, idx) => (
              <div
                key={addon.id}
                className="rounded-2xl bg-[#FFFDF9] border border-[#E6DCCB] p-5 space-y-3.5"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-bold text-[#8E652B]">Plugin #{idx + 1}</span>
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => moveAddon(addon.id, -1)}
                      disabled={idx === 0}
                      className="p-1.5 rounded-lg border border-[#E6DCCB] bg-white disabled:opacity-40"
                    >
                      <ArrowUp className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => moveAddon(addon.id, 1)}
                      disabled={idx === sortedAddons.length - 1}
                      className="p-1.5 rounded-lg border border-[#E6DCCB] bg-white disabled:opacity-40"
                    >
                      <ArrowDown className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => deleteAddon(addon.id)}
                      className="p-1.5 rounded-lg border border-red-200 bg-red-50 text-red-700"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <label className="space-y-1">
                    <span className="text-[11px] font-medium text-[#595047]">Nama Plugin</span>
                    <input
                      type="text"
                      value={addon.name}
                      onChange={(e) => updateAddon(addon.id, { name: e.target.value })}
                      className="w-full px-3 py-2 rounded-xl border border-[#DFD3C1] bg-white text-xs font-medium"
                    />
                  </label>

                  <label className="space-y-1">
                    <span className="text-[11px] font-medium text-[#595047]">Kategori / Label</span>
                    <input
                      type="text"
                      value={addon.tag || ''}
                      onChange={(e) => updateAddon(addon.id, { tag: e.target.value })}
                      className="w-full px-3 py-2 rounded-xl border border-[#DFD3C1] bg-white text-xs"
                    />
                  </label>

                  <label className="space-y-1">
                    <span className="text-[11px] font-medium text-[#595047]">Harga Tambahan (Rp)</span>
                    <input
                      type="number"
                      min={0}
                      step={50000}
                      value={addon.priceIdr}
                      onChange={(e) =>
                        updateAddon(addon.id, {
                          priceIdr: Math.max(0, Number(e.target.value) || 0),
                        })
                      }
                      className="w-full px-3 py-2 rounded-xl border border-[#DFD3C1] bg-white text-xs font-semibold tabular-nums"
                    />
                  </label>

                  <label className="space-y-1">
                    <span className="text-[11px] font-medium text-[#595047]">Satuan</span>
                    <input
                      type="text"
                      value={addon.unitLabel}
                      onChange={(e) => updateAddon(addon.id, { unitLabel: e.target.value })}
                      className="w-full px-3 py-2 rounded-xl border border-[#DFD3C1] bg-white text-xs"
                    />
                  </label>

                  <label className="space-y-1 sm:col-span-2">
                    <span className="text-[11px] font-medium text-[#595047]">Deskripsi Plugin</span>
                    <textarea
                      rows={2}
                      value={addon.description}
                      onChange={(e) => updateAddon(addon.id, { description: e.target.value })}
                      className="w-full px-3 py-2 rounded-xl border border-[#DFD3C1] bg-white text-xs"
                    />
                  </label>
                </div>

                <label className="inline-flex items-center gap-2 text-xs font-medium text-[#24201C] cursor-pointer">
                  <input
                    type="checkbox"
                    checked={addon.isActive !== false}
                    onChange={(e) => updateAddon(addon.id, { isActive: e.target.checked })}
                    className="w-4 h-4 accent-[#B8894A]"
                  />
                  <span>Tampilkan plugin ini di halaman publik</span>
                </label>
              </div>
            ))}
          </div>
        </div>
      )}

      {tab === 'brand' && (
        <div className="rounded-2xl bg-[#FFFDF9] border border-[#E6DCCB] p-6 grid grid-cols-1 md:grid-cols-2 gap-4">
          <label className="space-y-1">
            <span className="text-xs font-medium text-[#4A4138]">Nama Brand Studio</span>
            <input
              type="text"
              value={draft.brandName}
              onChange={(e) => setDraft((prev) => ({ ...prev, brandName: e.target.value }))}
              className="w-full px-3 py-2.5 rounded-xl border border-[#DFD3C1] bg-white text-xs font-semibold"
            />
          </label>

          <label className="space-y-1">
            <span className="text-xs font-medium text-[#4A4138]">
              Nomor WhatsApp Booking (awali 62...)
            </span>
            <input
              type="text"
              value={draft.whatsappNumber}
              onChange={(e) => setDraft((prev) => ({ ...prev, whatsappNumber: e.target.value }))}
              placeholder="6281234567890"
              className="w-full px-3 py-2.5 rounded-xl border border-[#DFD3C1] bg-white text-xs tabular-nums"
            />
          </label>

          <label className="space-y-1">
            <span className="text-xs font-medium text-[#4A4138]">Tagline Kicker</span>
            <input
              type="text"
              value={draft.tagline}
              onChange={(e) => setDraft((prev) => ({ ...prev, tagline: e.target.value }))}
              className="w-full px-3 py-2.5 rounded-xl border border-[#DFD3C1] bg-white text-xs"
            />
          </label>

          <label className="space-y-1">
            <span className="text-xs font-medium text-[#4A4138]">Handle Instagram</span>
            <input
              type="text"
              value={draft.instagramHandle || ''}
              onChange={(e) => setDraft((prev) => ({ ...prev, instagramHandle: e.target.value }))}
              placeholder="@giymicpotret"
              className="w-full px-3 py-2.5 rounded-xl border border-[#DFD3C1] bg-white text-xs"
            />
          </label>

          <label className="space-y-1 md:col-span-2">
            <span className="text-xs font-medium text-[#4A4138]">Judul Utama Halaman (Headline)</span>
            <input
              type="text"
              value={draft.headline}
              onChange={(e) => setDraft((prev) => ({ ...prev, headline: e.target.value }))}
              className="w-full px-3 py-2.5 rounded-xl border border-[#DFD3C1] bg-white text-xs font-medium"
            />
          </label>

          <label className="space-y-1 md:col-span-2">
            <span className="text-xs font-medium text-[#4A4138]">Subjudul Hero</span>
            <textarea
              rows={2}
              value={draft.subtitle}
              onChange={(e) => setDraft((prev) => ({ ...prev, subtitle: e.target.value }))}
              className="w-full px-3 py-2.5 rounded-xl border border-[#DFD3C1] bg-white text-xs"
            />
          </label>

          <label className="space-y-1">
            <span className="text-xs font-medium text-[#4A4138]">Area Layanan</span>
            <input
              type="text"
              value={draft.locationLabel || ''}
              onChange={(e) => setDraft((prev) => ({ ...prev, locationLabel: e.target.value }))}
              className="w-full px-3 py-2.5 rounded-xl border border-[#DFD3C1] bg-white text-xs"
            />
          </label>

          <label className="space-y-1">
            <span className="text-xs font-medium text-[#4A4138]">Catatan Footer / DP</span>
            <input
              type="text"
              value={draft.footerNote || ''}
              onChange={(e) => setDraft((prev) => ({ ...prev, footerNote: e.target.value }))}
              className="w-full px-3 py-2.5 rounded-xl border border-[#DFD3C1] bg-white text-xs"
            />
          </label>
        </div>
      )}

      <ConfirmDialog
        open={confirmResetOpen}
        title="Kembalikan Pricelist Bawaan Giymic?"
        description="Seluruh kustomisasi paket pernikahan, paket lamaran, dan plugin akan diganti dengan daftar bawaan Giymic Potret dan langsung tersimpan."
        confirmLabel="Ya, Reset Sekarang"
        tone="warning"
        onConfirm={handleConfirmReset}
        onCancel={() => setConfirmResetOpen(false)}
      />
    </div>
  );
};
