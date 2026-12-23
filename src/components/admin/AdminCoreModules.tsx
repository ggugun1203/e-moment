import React, { useState } from 'react';
import {
  Activity,
  Check,
  Database,
  Edit3,
  ExternalLink,
  Eye,
  Plus,
  RefreshCw,
  Trash2,
  X,
} from 'lucide-react';
import {
  Area,
  AreaChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import {
  AiProviderDoc,
  AiUsageLogDoc,
  InvitationDoc,
  PaymentDoc,
  TemplateCategory,
  TemplateConfig,
  UserProfile,
} from '../../types';
import {
  INITIAL_TEMPLATES,
  TEMPLATE_CATEGORIES,
  TEMPLATE_CATEGORY_LABELS,
} from '../../data/templateRegistry';
import { DEFAULT_INVITATION_SECTIONS, createDefaultInvitationContent } from '../../data/defaultData';
import { formatIdr, testAdminAiProvider } from '../../services/apiClient';
import {
  adminCreateSystemLog,
  adminDeleteTemplate,
  adminRestoreDefaultAiProviders,
  adminSaveAiProvider,
  adminSaveTemplate,
  adminSeedTemplatesIfEmpty,
  adminUpdateUser,
  deleteInvitationProject,
  makeId,
  updateInvitationProject,
} from '../../services/firestoreService';
import { ConfirmDialog } from '../ui/ConfirmDialog';
import { InvitationRenderer } from '../invitation/InvitationRenderer';

// ==================== 1. ADMIN DASHBOARD ====================

export const AdminDashboardOverview: React.FC<{
  users: UserProfile[];
  invitations: InvitationDoc[];
  payments: PaymentDoc[];
  aiLogs: AiUsageLogDoc[];
}> = ({ users, invitations, payments, aiLogs }) => {
  const activeUsers = users.filter((u) => u.isActive).length;
  const publishedInv = invitations.filter((i) => i.isPublished).length;
  const verifiedPayments = payments.filter((p) => p.status === 'verified');
  const totalRevenue = verifiedPayments.reduce((s, p) => s + (p.amountIdr || 0), 0);
  const activeSubs = users.filter((u) => u.subscriptionStatus === 'active' && u.subscriptionTier !== 'free').length;
  const expiredSubs = users.filter((u) => u.subscriptionStatus === 'expired' || u.subscriptionStatus === 'suspended').length;
  const totalAiCost = aiLogs.reduce((s, l) => s + (l.estimatedCostUsd || 0), 0);
  const mrr = Math.round(totalRevenue / 3);

  const activityData = [
    { period: 'M1', users: Math.max(1, Math.round(users.length * 0.25)), invitations: Math.max(1, Math.round(invitations.length * 0.2)), ai: Math.round(aiLogs.length * 0.2) },
    { period: 'M2', users: Math.max(1, Math.round(users.length * 0.5)), invitations: Math.max(1, Math.round(invitations.length * 0.45)), ai: Math.round(aiLogs.length * 0.45) },
    { period: 'M3', users: Math.max(1, Math.round(users.length * 0.78)), invitations: Math.max(1, Math.round(invitations.length * 0.75)), ai: Math.round(aiLogs.length * 0.75) },
    { period: 'Kini', users: users.length, invitations: invitations.length, ai: aiLogs.length },
  ];

  const paymentStatusLabel = (status: string) =>
    status === 'verified' ? 'Terverifikasi' : status === 'pending' ? 'Menunggu' : status === 'rejected' ? 'Ditolak' : status;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-serif text-2xl sm:text-3xl font-semibold text-[#24201C]">
          Ringkasan Platform Super Admin
        </h1>
        <p className="text-sm text-[#756B61] mt-1">
          Operasional SaaS secara langsung untuk pengguna, undangan terbit, langganan, pendapatan, dan penggunaan AI API.
        </p>
      </div>

      <div className="grid grid-cols-2 md:grid-cols-3 xl:grid-cols-5 gap-4">
        {[
          { label: 'Pengguna Terdaftar', val: users.length, sub: `${activeUsers} akun aktif` },
          { label: 'Undangan Terbit', val: publishedInv, sub: `${invitations.length} total dibuat` },
          { label: 'Total Pendapatan', val: formatIdr(totalRevenue), sub: `Est. MRR ${formatIdr(mrr)}` },
          { label: 'Langganan Berbayar', val: activeSubs, sub: `${expiredSubs} kedaluwarsa / ditangguhkan` },
          { label: 'Permintaan AI', val: aiLogs.length, sub: `Est. biaya API $${totalAiCost.toFixed(4)}` },
        ].map((kpi) => (
          <div key={kpi.label} className="bg-[#FFFDF9] border border-[#EAE1D3] rounded-2xl p-4">
            <p className="text-xs text-[#756B61]">{kpi.label}</p>
            <p className="text-xl font-semibold text-[#24201C] tabular-nums mt-1.5 truncate">{kpi.val}</p>
            <p className="text-[11px] text-[#8C8073] mt-1">{kpi.sub}</p>
          </div>
        ))}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-7 bg-[#FFFDF9] border border-[#EAE1D3] rounded-2xl p-5">
          <h3 className="font-serif text-lg font-semibold text-[#24201C] mb-1">Aktivitas Pertumbuhan Platform</h3>
          <p className="text-xs text-[#756B61] mb-4">Volume pengguna, undangan, dan generasi AI</p>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={activityData}>
                <CartesianGrid strokeDasharray="3 3" stroke="#EFE7DA" />
                <XAxis dataKey="period" tick={{ fontSize: 11, fill: '#756B61' }} />
                <YAxis tick={{ fontSize: 11, fill: '#756B61' }} />
                <Tooltip />
                <Area type="monotone" dataKey="users" name="Pengguna" stroke="#1E1B18" fill="#1E1B18" fillOpacity={0.1} />
                <Area type="monotone" dataKey="invitations" name="Undangan" stroke="#B8894A" fill="#B8894A" fillOpacity={0.18} />
                <Area type="monotone" dataKey="ai" name="Panggilan AI" stroke="#2F7D57" fill="#2F7D57" fillOpacity={0.15} />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="lg:col-span-5 space-y-5">
          <div className="bg-[#FFFDF9] border border-[#EAE1D3] rounded-2xl p-5">
            <h3 className="font-serif text-base font-semibold text-[#24201C] mb-3">Transaksi Terbaru</h3>
            <div className="divide-y divide-[#F0E8DC] text-xs">
              {payments.length === 0 ? (
                <p className="py-4 text-[#756B61]">Belum ada transaksi yang masuk.</p>
              ) : (
                payments.slice(0, 4).map((p) => (
                  <div key={p.id} className="py-2.5 flex items-center justify-between gap-2">
                    <div className="min-w-0">
                      <p className="font-medium text-[#24201C] truncate">{p.userEmail || p.userId}</p>
                      <p className="text-[11px] text-[#8C8073] uppercase">{p.targetTier} · {p.method}</p>
                    </div>
                    <div className="text-right shrink-0">
                      <p className="font-mono font-semibold tabular-nums">{formatIdr(p.amountIdr)}</p>
                      <p className="text-[11px] text-[#A67C3D]">{paymentStatusLabel(p.status)}</p>
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>

          <div className="bg-[#FFFDF9] border border-[#EAE1D3] rounded-2xl p-5">
            <h3 className="font-serif text-base font-semibold text-[#24201C] mb-3">Pendaftaran Pengguna Baru</h3>
            <div className="divide-y divide-[#F0E8DC] text-xs">
              {users.slice(0, 4).map((u) => (
                <div key={u.uid} className="py-2.5 flex items-center justify-between gap-2">
                  <div className="min-w-0">
                    <p className="font-medium text-[#24201C] truncate">{u.displayName}</p>
                    <p className="text-[11px] text-[#8C8073] truncate">{u.email}</p>
                  </div>
                  <span className="text-[11px] uppercase font-medium text-[#A67C3D] shrink-0">
                    {u.subscriptionTier}
                  </span>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

// ==================== 2. USER MANAGEMENT ====================

export const AdminUserManagement: React.FC<{
  actor: UserProfile;
  users: UserProfile[];
  onRefresh: () => Promise<void>;
}> = ({ actor, users, onRefresh }) => {
  const [busyUid, setBusyUid] = useState<string | null>(null);

  const handleUpdate = async (
    uid: string,
    updates: Partial<Pick<UserProfile, 'role' | 'subscriptionTier' | 'subscriptionStatus' | 'isActive'>>
  ) => {
    setBusyUid(uid);
    try {
      await adminUpdateUser(uid, updates);
      await adminCreateSystemLog({
        actorUid: actor.uid,
        actorEmail: actor.email,
        level: 'info',
        action: 'UPDATE_USER',
        details: `Updated user ${uid}: ${JSON.stringify(updates)}`,
      });
      await onRefresh();
    } finally {
      setBusyUid(null);
    }
  };

  return (
    <div className="space-y-5">
      <div>
        <h1 className="font-serif text-2xl font-semibold text-[#24201C]">Manajemen Pengguna</h1>
        <p className="text-sm text-[#756B61]">Kelola akun pelanggan, peran RBAC, status aktif, dan paket langganan.</p>
      </div>
      <div className="bg-[#FFFDF9] border border-[#EAE1D3] rounded-2xl overflow-x-auto">
        <table className="w-full text-left border-collapse text-xs">
          <thead>
            <tr className="bg-[#FAF7F2] text-[#756B61] border-b border-[#EFE7DA]">
              <th className="py-3 px-4 font-medium">Pengguna</th>
              <th className="py-3 px-4 font-medium">Peran</th>
              <th className="py-3 px-4 font-medium">Paket</th>
              <th className="py-3 px-4 font-medium">Status Langganan</th>
              <th className="py-3 px-4 font-medium">Akun</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#F0E8DC]">
            {users.map((u) => (
              <tr key={u.uid} className={busyUid === u.uid ? 'opacity-60' : ''}>
                <td className="py-3 px-4">
                  <p className="font-medium text-[#24201C]">{u.displayName}</p>
                  <p className="text-[11px] text-[#8C8073]">{u.email}</p>
                </td>
                <td className="py-3 px-4">
                  <select
                    value={u.role}
                    onChange={(e) => handleUpdate(u.uid, { role: e.target.value as UserProfile['role'] })}
                    className="px-2 py-1 rounded-lg border border-[#E4D9C7] bg-white"
                  >
                    <option value="customer">Pelanggan</option>
                    <option value="admin">Admin</option>
                    <option value="super_admin">Super Admin</option>
                  </select>
                </td>
                <td className="py-3 px-4">
                  <select
                    value={u.subscriptionTier}
                    onChange={(e) =>
                      handleUpdate(u.uid, { subscriptionTier: e.target.value as UserProfile['subscriptionTier'] })
                    }
                    className="px-2 py-1 rounded-lg border border-[#E4D9C7] bg-white uppercase"
                  >
                    <option value="free">free</option>
                    <option value="premium">premium</option>
                    <option value="enterprise">enterprise</option>
                  </select>
                </td>
                <td className="py-3 px-4">
                  <select
                    value={u.subscriptionStatus}
                    onChange={(e) =>
                      handleUpdate(u.uid, {
                        subscriptionStatus: e.target.value as UserProfile['subscriptionStatus'],
                      })
                    }
                    className="px-2 py-1 rounded-lg border border-[#E4D9C7] bg-white"
                  >
                    <option value="active">Aktif</option>
                    <option value="trial">Uji Coba</option>
                    <option value="expired">Kedaluwarsa</option>
                    <option value="suspended">Ditangguhkan</option>
                  </select>
                </td>
                <td className="py-3 px-4">
                  <button
                    type="button"
                    onClick={() => handleUpdate(u.uid, { isActive: !u.isActive })}
                    className={`px-3 py-1 rounded-lg text-[11px] font-medium ${
                      u.isActive ? 'bg-emerald-50 text-emerald-800 border border-emerald-200' : 'bg-red-50 text-red-700 border border-red-200'
                    }`}
                  >
                    {u.isActive ? 'Aktif' : 'Ditangguhkan'}
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
};

// ==================== 3. INVITATION MANAGEMENT ====================

export const AdminInvitationManagement: React.FC<{
  actor: UserProfile;
  invitations: InvitationDoc[];
  onOpenPublicSlug: (slug: string) => void;
  onRefresh: () => Promise<void>;
}> = ({ actor, invitations, onOpenPublicSlug, onRefresh }) => {
  return (
    <div className="space-y-5">
      <div>
        <h1 className="font-serif text-2xl font-semibold text-[#24201C]">Manajemen Undangan</h1>
        <p className="text-sm text-[#756B61]">Periksa, moderasi, terbitkan, atau hapus undangan digital pelanggan.</p>
      </div>
      <div className="bg-[#FFFDF9] border border-[#EAE1D3] rounded-2xl overflow-x-auto">
        <table className="w-full text-left border-collapse text-xs">
          <thead>
            <tr className="bg-[#FAF7F2] text-[#756B61] border-b border-[#EFE7DA]">
              <th className="py-3 px-4 font-medium">Undangan</th>
              <th className="py-3 px-4 font-medium">Slug URL</th>
              <th className="py-3 px-4 font-medium">Template</th>
              <th className="py-3 px-4 font-medium text-right">Kunjungan</th>
              <th className="py-3 px-4 font-medium">Status</th>
              <th className="py-3 px-4 font-medium text-right">Aksi</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#F0E8DC]">
            {invitations.length === 0 ? (
              <tr>
                <td colSpan={6} className="py-8 text-center text-[#756B61]">Belum ada undangan yang dibuat.</td>
              </tr>
            ) : (
              invitations.map((inv) => (
                <tr key={inv.id}>
                  <td className="py-3 px-4 font-medium text-[#24201C]">{inv.title}</td>
                  <td className="py-3 px-4 font-mono text-[#595047]">/i/{inv.slug}</td>
                  <td className="py-3 px-4 text-[#756B61]">{inv.templateId}</td>
                  <td className="py-3 px-4 text-right font-mono tabular-nums">{inv.viewCount || 0}</td>
                  <td className="py-3 px-4">
                    <button
                      type="button"
                      onClick={async () => {
                        await updateInvitationProject(inv.id, { isPublished: !inv.isPublished });
                        await adminCreateSystemLog({
                          actorUid: actor.uid,
                          actorEmail: actor.email,
                          level: 'info',
                          action: 'TOGGLE_INVITATION_PUBLISH',
                          details: `Set ${inv.slug} published=${!inv.isPublished}`,
                        });
                        await onRefresh();
                      }}
                      className={`px-2.5 py-1 rounded-lg text-[11px] font-medium ${
                        inv.isPublished ? 'bg-emerald-50 text-emerald-800 border border-emerald-200' : 'bg-amber-50 text-amber-800 border border-amber-200'
                      }`}
                    >
                      {inv.isPublished ? 'Terbit' : 'Draf'}
                    </button>
                  </td>
                  <td className="py-3 px-4 text-right space-x-1.5">
                    <button
                      type="button"
                      onClick={() => onOpenPublicSlug(inv.slug)}
                      className="p-1.5 rounded-lg border border-[#E4D9C7] text-[#24201C]"
                      title="Buka Halaman Publik"
                    >
                      <ExternalLink className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={async () => {
                        await deleteInvitationProject(inv.id);
                        await onRefresh();
                      }}
                      className="p-1.5 rounded-lg border border-[#E4D9C7] text-red-600"
                      title="Hapus Undangan"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
};

// ==================== 4. DYNAMIC TEMPLATE MANAGEMENT ====================

export const AdminTemplateManagement: React.FC<{
  actor: UserProfile;
  templates: TemplateConfig[];
  onRefresh: () => Promise<void>;
}> = ({ actor, templates, onRefresh }) => {
  const [editing, setEditing] = useState<TemplateConfig | null>(null);
  const [isNew, setIsNew] = useState(false);
  const [previewing, setPreviewing] = useState<TemplateConfig | null>(null);
  const [saving, setSaving] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);

  const openCreate = () => {
    const base = INITIAL_TEMPLATES[0];
    setEditing({
      ...base,
      id: makeId('tpl'),
      name: 'Template Kustom Baru',
      category: 'Luxury',
      description: 'Template undangan pernikahan kustom yang dikelola melalui database.',
      isPremium: true,
      isPublished: false,
    });
    setIsNew(true);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editing) return;
    setSaving(true);
    try {
      await adminSaveTemplate(editing, isNew);
      await adminCreateSystemLog({
        actorUid: actor.uid,
        actorEmail: actor.email,
        level: 'info',
        action: isNew ? 'CREATE_TEMPLATE' : 'UPDATE_TEMPLATE',
        details: `Menyimpan template ${editing.name} (${editing.id})`,
      });
      await onRefresh();
      setEditing(null);
      setNotice(`Template "${editing.name}" berhasil disimpan ke registri Firestore.`);
    } finally {
      setSaving(false);
    }
  };

  const handleSeed = async () => {
    setSaving(true);
    try {
      const count = await adminSeedTemplatesIfEmpty();
      await onRefresh();
      setNotice(count > 0 ? `Berhasil menyinkronkan ${count} template ke Firestore.` : 'Koleksi template sudah terisi.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="font-serif text-2xl font-semibold text-[#24201C]">Manajemen Template</h1>
          <p className="text-sm text-[#756B61]">
            Buat, konfigurasi, pratinjau, terbitkan, dan kelola template dinamis di Firestore secara langsung.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            disabled={saving}
            onClick={handleSeed}
            className="px-3.5 py-2 rounded-xl border border-[#E4D9C7] bg-[#FFFDF9] text-xs font-medium inline-flex items-center gap-1.5"
          >
            <Database className="w-3.5 h-3.5" /> Sinkronkan 10 Template Dasar
          </button>
          <button
            type="button"
            onClick={openCreate}
            className="px-4 py-2 rounded-xl bg-[#1E1B18] text-white text-xs font-semibold inline-flex items-center gap-1.5"
          >
            <Plus className="w-4 h-4 text-[#DFBA74]" /> Buat Template
          </button>
        </div>
      </div>

      {notice && (
        <div className="px-4 py-3 rounded-xl bg-emerald-50 border border-emerald-200 text-xs text-emerald-800">
          {notice}
        </div>
      )}

      {/* Template Editor Form */}
      {editing && (
        <form onSubmit={handleSave} className="bg-[#FFFDF9] border border-[#DFC9A4] rounded-2xl p-6 space-y-4 text-xs">
          <div className="flex items-center justify-between">
            <h3 className="font-serif text-lg font-semibold text-[#24201C]">
              {isNew ? 'Buat Template Baru' : `Edit Template: ${editing.name}`}
            </h3>
            <button type="button" onClick={() => setEditing(null)} className="text-[#756B61]">
              <X className="w-4 h-4" />
            </button>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div>
              <label className="block text-[#595047] font-medium mb-1">Nama Template</label>
              <input
                type="text"
                required
                value={editing.name}
                onChange={(e) => setEditing({ ...editing, name: e.target.value })}
                className="w-full px-3 py-2 rounded-xl border border-[#E4D9C7] bg-white"
              />
            </div>
            <div>
              <label className="block text-[#595047] font-medium mb-1">Kategori</label>
              <select
                value={editing.category}
                onChange={(e) => setEditing({ ...editing, category: e.target.value as TemplateCategory })}
                className="w-full px-3 py-2 rounded-xl border border-[#E4D9C7] bg-white"
              >
                {TEMPLATE_CATEGORIES.map((c) => (
                  <option key={c} value={c}>{TEMPLATE_CATEGORY_LABELS[c] || c}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-[#595047] font-medium mb-1">Font Judul</label>
              <select
                value={editing.typography.displayFont}
                onChange={(e) =>
                  setEditing({
                    ...editing,
                    typography: { ...editing.typography, displayFont: e.target.value },
                  })
                }
                className="w-full px-3 py-2 rounded-xl border border-[#E4D9C7] bg-white"
              >
                <option value='"Playfair Display", Georgia, serif'>Playfair Display</option>
                <option value='"Cormorant Garamond", Georgia, serif'>Cormorant Garamond</option>
                <option value='"Plus Jakarta Sans", sans-serif'>Plus Jakarta Sans</option>
              </select>
            </div>
            <div className="md:col-span-3">
              <label className="block text-[#595047] font-medium mb-1">Deskripsi</label>
              <input
                type="text"
                required
                value={editing.description}
                onChange={(e) => setEditing({ ...editing, description: e.target.value })}
                className="w-full px-3 py-2 rounded-xl border border-[#E4D9C7] bg-white"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
            {(
              [
                ['primary', 'Utama'],
                ['secondary', 'Sekunder'],
                ['background', 'Latar'],
                ['surface', 'Permukaan'],
                ['text', 'Teks'],
              ] as const
            ).map(([k, label]) => (
              <label key={k} className="flex flex-col gap-1">
                <span className="text-[11px] text-[#756B61]">{label}</span>
                <div className="flex items-center gap-2 border border-[#E4D9C7] rounded-xl px-2 py-1 bg-white">
                  <input
                    type="color"
                    value={editing.theme[k]}
                    onChange={(e) =>
                      setEditing({ ...editing, theme: { ...editing.theme, [k]: e.target.value } })
                    }
                    className="w-6 h-6"
                  />
                  <span className="font-mono text-[10px]">{editing.theme[k]}</span>
                </div>
              </label>
            ))}
          </div>

          <div className="flex flex-wrap items-center justify-between gap-4 pt-2 border-t border-[#EFE7DA]">
            <div className="flex items-center gap-5">
              <label className="inline-flex items-center gap-2">
                <input
                  type="checkbox"
                  checked={editing.isPremium}
                  onChange={(e) => setEditing({ ...editing, isPremium: e.target.checked })}
                />
                <span>Khusus Premium</span>
              </label>
              <label className="inline-flex items-center gap-2">
                <input
                  type="checkbox"
                  checked={editing.isPublished}
                  onChange={(e) => setEditing({ ...editing, isPublished: e.target.checked })}
                />
                <span>Tampilkan di Galeri</span>
              </label>
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setPreviewing(editing)}
                className="px-4 py-2 rounded-xl border border-[#E4D9C7] font-medium inline-flex items-center gap-1.5"
              >
                <Eye className="w-3.5 h-3.5" /> Pratinjau
              </button>
              <button
                type="submit"
                disabled={saving}
                className="px-5 py-2 rounded-xl bg-[#B8894A] text-white font-semibold"
              >
                {saving ? 'Menyimpan...' : 'Simpan Template'}
              </button>
            </div>
          </div>
        </form>
      )}

      {/* Templates Table */}
      <div className="bg-[#FFFDF9] border border-[#EAE1D3] rounded-2xl overflow-x-auto">
        <table className="w-full text-left border-collapse text-xs">
          <thead>
            <tr className="bg-[#FAF7F2] text-[#756B61] border-b border-[#EFE7DA]">
              <th className="py-3 px-4 font-medium">Template</th>
              <th className="py-3 px-4 font-medium">Kategori</th>
              <th className="py-3 px-4 font-medium">Palet</th>
              <th className="py-3 px-4 font-medium">Paket</th>
              <th className="py-3 px-4 font-medium">Status</th>
              <th className="py-3 px-4 font-medium text-right">Aksi</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#F0E8DC]">
            {templates.map((t) => (
              <tr key={t.id}>
                <td className="py-3 px-4">
                  <p className="font-medium text-[#24201C]">{t.name}</p>
                  <p className="text-[11px] text-[#8C8073] font-mono">{t.id}</p>
                </td>
                <td className="py-3 px-4 text-[#595047]">{TEMPLATE_CATEGORY_LABELS[t.category] || t.category}</td>
                <td className="py-3 px-4">
                  <div className="flex items-center gap-1">
                    {[t.theme.background, t.theme.primary, t.theme.secondary].map((c, i) => (
                      <span key={i} className="w-4 h-4 rounded-full border border-black/15" style={{ backgroundColor: c }} />
                    ))}
                  </div>
                </td>
                <td className="py-3 px-4">{t.isPremium ? 'Premium' : 'Gratis'}</td>
                <td className="py-3 px-4">{t.isPublished ? 'Terbit' : 'Draf'}</td>
                <td className="py-3 px-4 text-right space-x-1.5">
                  <button
                    type="button"
                    onClick={() => setPreviewing(t)}
                    className="p-1.5 rounded-lg border border-[#E4D9C7]"
                    title="Pratinjau"
                  >
                    <Eye className="w-3.5 h-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setEditing(t);
                      setIsNew(false);
                    }}
                    className="p-1.5 rounded-lg border border-[#E4D9C7]"
                    title="Edit"
                  >
                    <Edit3 className="w-3.5 h-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={async () => {
                      await adminDeleteTemplate(t.id);
                      await onRefresh();
                    }}
                    className="p-1.5 rounded-lg border border-[#E4D9C7] text-red-600"
                    title="Hapus"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {previewing && (
        <div className="fixed inset-0 z-50 bg-black/60 flex items-center justify-center p-4">
          <div className="bg-[#FAF7F2] rounded-2xl max-w-md w-full h-[85vh] flex flex-col overflow-hidden border border-[#E6DCCB]">
            <div className="px-4 py-3 bg-[#FFFDF9] border-b border-[#EAE1D3] flex items-center justify-between">
              <span className="font-serif font-semibold text-sm">{previewing.name}</span>
              <button type="button" onClick={() => setPreviewing(null)}><X className="w-4 h-4" /></button>
            </div>
            <div className="flex-1 overflow-y-auto">
              <InvitationRenderer
                invitation={{
                  id: 'admin-preview',
                  ownerId: actor.uid,
                  slug: 'preview',
                  title: 'Rizky & Sinta',
                  templateId: previewing.id,
                  isPublished: true,
                  content: createDefaultInvitationContent('Rizky', 'Sinta'),
                  sections: DEFAULT_INVITATION_SECTIONS,
                  viewCount: 0,
                }}
                template={previewing}
                guestName="Tamu Pratinjau"
                mode="preview"
              />
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

// ==================== 5. AI PROVIDER MANAGEMENT ====================

export const AdminAiProviderManagement: React.FC<{
  actor: UserProfile;
  providers: AiProviderDoc[];
  onRefresh: () => Promise<void>;
}> = ({ actor, providers, onRefresh }) => {
  const [healthMap, setHealthMap] = useState<
    Record<
      string,
      {
        status: string;
        checkedAt: string;
        pairedAccountEnv?: string;
        accountIdValid?: boolean;
        configuredAccountCount?: number;
      }
    >
  >({});
  const [checkingAll, setCheckingAll] = useState(false);
  const [activePoolCount, setActivePoolCount] = useState<number | null>(null);
  const [editing, setEditing] = useState<AiProviderDoc | null>(null);
  const [saving, setSaving] = useState(false);
  const [restoring, setRestoring] = useState(false);
  const [confirmRestoreOpen, setConfirmRestoreOpen] = useState(false);

  const getPairedAccountEnv = (secretEnvRef?: string) => {
    switch (secretEnvRef) {
      case 'CLOUDFLARE_API_TOKEN': return 'CLOUDFLARE_ACCOUNT_ID';
      case 'CLOUDFLARE_API_TOKEN_2': return 'CLOUDFLARE_ACCOUNT_ID_2';
      case 'CLOUDFLARE_API_TOKEN_3': return 'CLOUDFLARE_ACCOUNT_ID_3';
      case 'CLOUDFLARE_API_TOKEN_4': return 'CLOUDFLARE_ACCOUNT_ID_4';
      case 'CLOUDFLARE_API_TOKEN_5': return 'CLOUDFLARE_ACCOUNT_ID_5';
      default: return undefined;
    }
  };

  const checkHealth = async (p: AiProviderDoc) => {
    const res = await testAdminAiProvider({
      secretEnvRef: p.secretEnvRef || 'CLOUDFLARE_API_TOKEN',
      providerType: p.providerType,
    });
    if (typeof res.configuredAccountCount === 'number') {
      setActivePoolCount(res.configuredAccountCount);
    }
    setHealthMap((prev) => ({
      ...prev,
      [p.id]: {
        status: res.status,
        checkedAt: res.checkedAt,
        pairedAccountEnv: res.pairedAccountEnv,
        accountIdValid: res.accountIdValid,
        configuredAccountCount: res.configuredAccountCount,
      },
    }));
  };

  const checkAllHealth = async () => {
    setCheckingAll(true);
    try {
      await Promise.all(providers.map((p) => checkHealth(p)));
    } finally {
      setCheckingAll(false);
    }
  };

  const handleRestoreDefaults = async () => {
    setRestoring(true);
    try {
      await adminRestoreDefaultAiProviders();
      await adminCreateSystemLog({
        actorUid: actor.uid,
        actorEmail: actor.email,
        level: 'info',
        action: 'RESTORE_DEFAULT_AI_PROVIDERS',
        details: 'Memulihkan daftar penyedia AI bawaan (5 slot Cloudflare Workers AI + Google Gemini cadangan).',
      });
      await onRefresh();
      setConfirmRestoreOpen(false);
    } finally {
      setRestoring(false);
    }
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editing) return;
    setSaving(true);
    try {
      await adminSaveAiProvider(editing);
      await adminCreateSystemLog({
        actorUid: actor.uid,
        actorEmail: actor.email,
        level: 'info',
        action: 'SAVE_AI_PROVIDER',
        details: `Memperbarui penyedia AI ${editing.name} (${editing.textModel})`,
      });
      await onRefresh();
      setEditing(null);
    } finally {
      setSaving(false);
    }
  };

  const providerStatusLabel = (s: AiProviderDoc['status']) =>
    s === 'active' ? 'Aktif' : s === 'standby' ? 'Siaga' : 'Nonaktif';

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="font-serif text-2xl font-semibold text-[#24201C]">Manajemen Penyedia AI</h1>
          <p className="text-sm text-[#756B61]">
            Atur endpoint penyedia AI, model, prioritas, dan fallback. Kunci rahasia tetap aman di variabel lingkungan server dan tidak pernah terekspos ke browser.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            disabled={checkingAll || providers.length === 0}
            onClick={checkAllHealth}
            className="px-4 py-2 rounded-xl border border-[#E4D9C7] bg-[#FFFDF9] hover:border-[#B8894A] text-[#4D443B] text-xs font-semibold inline-flex items-center gap-1.5 disabled:opacity-50"
          >
            <Activity className={`w-3.5 h-3.5 text-[#B8894A] ${checkingAll ? 'animate-pulse' : ''}`} />
            {checkingAll ? 'Memeriksa...' : 'Cek Semua Slot'}
          </button>
          <button
            type="button"
            onClick={() => setConfirmRestoreOpen(true)}
            className="px-4 py-2 rounded-xl border border-[#DFC9A4] bg-[#FFFDF9] hover:border-[#B8894A] text-[#4D443B] text-xs font-semibold inline-flex items-center gap-1.5"
          >
            <RefreshCw className="w-3.5 h-3.5 text-[#B8894A]" /> Pulihkan 5 Slot Cloudflare
          </button>
          <button
            type="button"
            onClick={() =>
              setEditing({
                id: makeId('provider'),
                name: 'Penyedia Kustom Kompatibel OpenAI',
                providerType: 'openai_compatible',
                endpoint: 'https://api.example.com/v1',
                secretEnvRef: 'CUSTOM_AI_API_KEY',
                textModel: '@cf/meta/llama-3.1-8b-instruct',
                imageModel: '@cf/black-forest-labs/flux-1-schnell',
                status: 'standby',
                dailyLimit: 1000,
                priority: providers.length + 1,
                isFallback: true,
              })
            }
            className="px-4 py-2 rounded-xl bg-[#1E1B18] text-white text-xs font-semibold inline-flex items-center gap-1.5"
          >
            <Plus className="w-4 h-4 text-[#DFBA74]" /> Daftarkan Penyedia
          </button>
        </div>
      </div>

      {/* Multi-Account Cloudflare Guidance Banner */}
      <div className="bg-[#FAF3E6] border border-[#E5D2B2] rounded-2xl p-4 text-xs text-[#4D4031] space-y-1.5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <p className="font-semibold text-[#24201C]">
            Rotasi Otomatis Hingga 5 Akun Cloudflare Workers AI (Failover Aktif)
          </p>
          {activePoolCount !== null && (
            <span className="font-mono font-semibold text-[#8E652D]">
              {activePoolCount} / 5 akun siap di server
            </span>
          )}
        </div>
        <p className="leading-relaxed">
          Demi keamanan, <strong>token API tidak pernah disimpan di database atau browser</strong>. Tambahkan pasangan variabel berikut di <strong>Environment Variables Cloudflare Pages</strong> (atau <strong>Netlify</strong> / <strong>.env</strong> lokal / <strong>Secrets</strong>): Slot #1 memakai <code className="font-mono bg-white/70 px-1 rounded">CLOUDFLARE_ACCOUNT_ID</code> &amp; <code className="font-mono bg-white/70 px-1 rounded">CLOUDFLARE_API_TOKEN</code>, Slot #2–#5 menambahkan akhiran <code className="font-mono bg-white/70 px-1 rounded">_2</code> hingga <code className="font-mono bg-white/70 px-1 rounded">_5</code>. Server otomatis merotasi kuota dan berpindah akun jika salah satu akun mencapai batas.
        </p>
      </div>

      {editing && (
        <form onSubmit={handleSave} className="bg-[#FFFDF9] border border-[#DFC9A4] rounded-2xl p-5 space-y-4 text-xs">
          <h3 className="font-serif text-base font-semibold">Konfigurasi Penyedia AI</h3>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
            <input
              type="text"
              required
              value={editing.name}
              onChange={(e) => setEditing({ ...editing, name: e.target.value })}
              placeholder="Nama Penyedia"
              className="px-3 py-2 rounded-xl border border-[#E4D9C7] bg-white"
            />
            <input
              type="text"
              value={editing.endpoint || ''}
              onChange={(e) => setEditing({ ...editing, endpoint: e.target.value })}
              placeholder="URL Endpoint API"
              className="px-3 py-2 rounded-xl border border-[#E4D9C7] bg-white"
            />
            <input
              type="text"
              value={editing.secretEnvRef || ''}
              onChange={(e) => setEditing({ ...editing, secretEnvRef: e.target.value.toUpperCase().replace(/[^A-Z0-9_]/g, '') })}
              placeholder="Nama Env Secret Server (cth. CLOUDFLARE_API_TOKEN)"
              className="px-3 py-2 rounded-xl border border-[#E4D9C7] bg-white font-mono"
            />
            <input
              type="text"
              required
              value={editing.textModel}
              onChange={(e) => setEditing({ ...editing, textModel: e.target.value })}
              placeholder="Model Generasi Teks"
              className="px-3 py-2 rounded-xl border border-[#E4D9C7] bg-white font-mono"
            />
            <input
              type="text"
              value={editing.imageModel || ''}
              onChange={(e) => setEditing({ ...editing, imageModel: e.target.value })}
              placeholder="Model Generasi Gambar"
              className="px-3 py-2 rounded-xl border border-[#E4D9C7] bg-white font-mono"
            />
            <select
              value={editing.status}
              onChange={(e) => setEditing({ ...editing, status: e.target.value as AiProviderDoc['status'] })}
              className="px-3 py-2 rounded-xl border border-[#E4D9C7] bg-white"
            >
              <option value="active">Aktif</option>
              <option value="standby">Siaga</option>
              <option value="disabled">Nonaktif</option>
            </select>
          </div>
          <div className="flex justify-end gap-2">
            <button type="button" onClick={() => setEditing(null)} className="px-4 py-2 rounded-xl border border-[#E4D9C7]">
              Batal
            </button>
            <button type="submit" disabled={saving} className="px-4 py-2 rounded-xl bg-[#B8894A] text-white font-semibold">
              {saving ? 'Menyimpan...' : 'Simpan Penyedia'}
            </button>
          </div>
        </form>
      )}

      <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
        {providers.map((p) => {
          const h = healthMap[p.id];
          return (
            <div key={p.id} className="bg-[#FFFDF9] border border-[#EAE1D3] rounded-2xl p-5 space-y-3 text-xs">
              <div className="flex items-start justify-between gap-2">
                <div>
                  <h3 className="font-serif text-base font-semibold text-[#24201C]">{p.name}</h3>
                  <p className="text-[11px] text-[#8C8073] font-mono mt-0.5">{p.endpoint}</p>
                </div>
                <span className="font-medium text-[#A67C3D]">
                  Prioritas #{p.priority} · {providerStatusLabel(p.status)}
                </span>
              </div>
              <div className="grid grid-cols-2 gap-2 p-3 rounded-xl bg-[#FAF7F2] border border-[#EFE7DA]">
                <div>
                  <span className="text-[#756B61]">Model Teks</span>
                  <p className="font-mono font-medium text-[#24201C]">{p.textModel}</p>
                </div>
                <div>
                  <span className="text-[#756B61]">Model Gambar</span>
                  <p className="font-mono font-medium text-[#24201C]">{p.imageModel || 'N/A'}</p>
                </div>
                <div>
                  <span className="text-[#756B61]">Ref Env Secret</span>
                  <p className="font-mono font-medium text-[#24201C] break-all">{p.secretEnvRef || 'CLOUDFLARE_API_TOKEN'}</p>
                  {getPairedAccountEnv(p.secretEnvRef) && (
                    <p className="font-mono text-[10px] text-[#756B61] mt-0.5 break-all">
                      + {getPairedAccountEnv(p.secretEnvRef)}
                    </p>
                  )}
                </div>
                <div>
                  <span className="text-[#756B61]">Kuota Harian</span>
                  <p className="font-mono tabular-nums font-medium text-[#24201C]">{p.dailyLimit.toLocaleString('id-ID')}</p>
                </div>
              </div>
              {h && (
                <p className={`text-[11px] font-medium ${h.status === 'healthy' ? 'text-emerald-700' : 'text-amber-700'}`}>
                  Cek Koneksi:{' '}
                  {h.status === 'healthy'
                    ? 'Token & Account ID terkonfigurasi siap digunakan'
                    : h.pairedAccountEnv && h.accountIdValid === false
                      ? `Pasangan ${h.pairedAccountEnv} atau ${p.secretEnvRef} belum valid di server`
                      : 'Secret lingkungan belum tersedia di server'}
                </p>
              )}
              <div className="flex items-center justify-end gap-2 pt-1">
                <button
                  type="button"
                  onClick={() => checkHealth(p)}
                  className="px-3 py-1.5 rounded-xl border border-[#E4D9C7] inline-flex items-center gap-1.5 hover:border-[#C69C5D]"
                >
                  <Activity className="w-3.5 h-3.5" /> Uji Koneksi
                </button>
                <button
                  type="button"
                  onClick={() => setEditing(p)}
                  className="px-3 py-1.5 rounded-xl bg-[#1E1B18] text-white inline-flex items-center gap-1.5"
                >
                  <Edit3 className="w-3.5 h-3.5" /> Konfigurasi
                </button>
              </div>
            </div>
          );
        })}
      </div>

      {providers.length === 0 && (
        <div className="bg-[#FFFDF9] border border-dashed border-[#DFC9A4] rounded-2xl p-8 text-center space-y-3">
          <p className="text-sm font-medium text-[#24201C]">Daftar penyedia AI sedang kosong.</p>
          <p className="text-xs text-[#756B61]">
            Klik tombol di bawah untuk memulihkan Cloudflare Workers AI dan Google Gemini (cadangan).
          </p>
          <button
            type="button"
            onClick={() => setConfirmRestoreOpen(true)}
            className="px-4 py-2 rounded-xl bg-[#B8894A] text-white text-xs font-semibold inline-flex items-center gap-1.5"
          >
            <RefreshCw className="w-3.5 h-3.5" /> Pulihkan Daftar Bawaan
          </button>
        </div>
      )}

      <ConfirmDialog
        open={confirmRestoreOpen}
        title="Pulihkan 5 Slot Cloudflare + Gemini?"
        description="Daftar bawaan berisi 5 slot akun Cloudflare Workers AI (CLOUDFLARE_API_TOKEN s.d. _5) dengan rotasi otomatis serta Google Gemini sebagai cadangan akan disimpan ke Firestore."
        confirmLabel="Ya, Pulihkan"
        cancelLabel="Batal"
        busy={restoring}
        onConfirm={handleRestoreDefaults}
        onCancel={() => setConfirmRestoreOpen(false)}
      />
    </div>
  );
};

// ==================== 6. AI USAGE MONITORING ====================

export const AdminAiUsageMonitoring: React.FC<{
  aiLogs: AiUsageLogDoc[];
  onRefresh: () => Promise<void>;
}> = ({ aiLogs, onRefresh }) => {
  const totalCost = aiLogs.reduce((s, l) => s + (l.estimatedCostUsd || 0), 0);
  const liveCount = aiLogs.filter((l) => l.mode === 'live_api').length;
  const errCount = aiLogs.filter((l) => l.status === 'error').length;

  return (
    <div className="space-y-5">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="font-serif text-2xl font-semibold text-[#24201C]">Pemantauan Penggunaan AI</h1>
          <p className="text-sm text-[#756B61]">Pantau konsumsi API langsung, panggilan mode demo, galat, serta estimasi biaya API.</p>
        </div>
        <button
          type="button"
          onClick={onRefresh}
          className="px-3.5 py-2 rounded-xl border border-[#E4D9C7] bg-[#FFFDF9] text-xs inline-flex items-center gap-1.5"
        >
          <RefreshCw className="w-3.5 h-3.5" /> Muat Ulang
        </button>
      </div>

      <div className="grid grid-cols-3 gap-4">
        <div className="bg-[#FFFDF9] border border-[#EAE1D3] rounded-2xl p-4">
          <p className="text-xs text-[#756B61]">Panggilan API Langsung</p>
          <p className="text-2xl font-semibold tabular-nums mt-1">{liveCount}</p>
        </div>
        <div className="bg-[#FFFDF9] border border-[#EAE1D3] rounded-2xl p-4">
          <p className="text-xs text-[#756B61]">Permintaan Gagal / Galat</p>
          <p className="text-2xl font-semibold tabular-nums mt-1 text-[#B9382C]">{errCount}</p>
        </div>
        <div className="bg-[#FFFDF9] border border-[#EAE1D3] rounded-2xl p-4">
          <p className="text-xs text-[#756B61]">Estimasi Biaya API</p>
          <p className="text-2xl font-semibold tabular-nums mt-1 text-[#A67C3D]">${totalCost.toFixed(4)}</p>
        </div>
      </div>

      <div className="bg-[#FFFDF9] border border-[#EAE1D3] rounded-2xl overflow-x-auto">
        <table className="w-full text-left border-collapse text-xs">
          <thead>
            <tr className="bg-[#FAF7F2] text-[#756B61] border-b border-[#EFE7DA]">
              <th className="py-3 px-4 font-medium">Model</th>
              <th className="py-3 px-4 font-medium">Mode</th>
              <th className="py-3 px-4 font-medium">Ringkasan Prompt</th>
              <th className="py-3 px-4 font-medium">Status</th>
              <th className="py-3 px-4 font-medium text-right">Est. Biaya</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#F0E8DC]">
            {aiLogs.length === 0 ? (
              <tr>
                <td colSpan={5} className="py-8 text-center text-[#756B61]">Belum ada catatan permintaan AI.</td>
              </tr>
            ) : (
              aiLogs.map((l) => (
                <tr key={l.id}>
                  <td className="py-3 px-4 font-mono">{l.model}</td>
                  <td className="py-3 px-4">{l.mode === 'live_api' ? 'API Langsung' : 'Mode Demo'}</td>
                  <td className="py-3 px-4 max-w-xs truncate text-[#595047]">{l.promptSummary}</td>
                  <td className="py-3 px-4">
                    <span className={l.status === 'success' ? 'text-emerald-700 font-medium' : 'text-red-700 font-medium'}>
                      {l.status === 'success' ? <Check className="w-3.5 h-3.5 inline mr-1" /> : null}
                      {l.status === 'success' ? 'Berhasil' : 'Gagal'}
                    </span>
                  </td>
                  <td className="py-3 px-4 text-right font-mono tabular-nums">${(l.estimatedCostUsd || 0).toFixed(4)}</td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
};
