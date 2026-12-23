import React, { useEffect, useState } from 'react';
import Papa from 'papaparse';
import {
  Check,
  Download,
  Landmark,
  Plus,
  RotateCcw,
  Save,
  Settings,
  Shield,
  Trash2,
} from 'lucide-react';
import {
  CouponDoc,
  MediaAssetDoc,
  PaymentDoc,
  PlatformSettingDoc,
  SubscriptionPlanDoc,
  SupportTicketDoc,
  SystemLogDoc,
  UserProfile,
} from '../../types';
import { formatIdr } from '../../services/apiClient';
import {
  adminCancelCommissionForPayment,
  adminCreateSystemLog,
  adminDeleteCoupon,
  adminGrantAdminRole,
  adminRecordCommissionForVerifiedPayment,
  adminReplyTicket,
  adminRestoreDefaultSubscriptionPlans,
  adminRevokeAdminRole,
  adminSaveCoupon,
  adminSavePlatformSettings,
  adminSaveSubscriptionPlan,
  adminUpdatePaymentStatus,
  adminUpdateUser,
  deleteMediaAsset,
  makeId,
  mergeSubscriptionPlansWithDefaults,
} from '../../services/firestoreService';
import { DEFAULT_SUBSCRIPTION_PLANS } from '../../data/defaultData';
import { SafeImage } from '../invitation/TemplateOrnaments';

// ==================== 7 & 8. SUBSCRIPTIONS & PAYMENTS ====================

const ADMIN_STATUS_LABEL_ID: Record<string, string> = {
  active: 'Aktif',
  trial: 'Uji Coba',
  expired: 'Kedaluwarsa',
  suspended: 'Ditangguhkan',
  pending: 'Menunggu',
  verified: 'Terverifikasi',
  rejected: 'Ditolak',
  refunded: 'Dikembalikan',
  open: 'Terbuka',
  in_progress: 'Diproses',
  resolved: 'Selesai',
};

const ADMIN_METHOD_LABEL_ID: Record<string, string> = {
  bank_transfer: 'Transfer Bank',
  qris: 'QRIS',
  gateway: 'Payment Gateway',
};

export const AdminPaymentsAndSubs: React.FC<{
  mode: 'subscriptions' | 'payments' | 'transactions';
  actor: UserProfile;
  users: UserProfile[];
  payments: PaymentDoc[];
  plans?: SubscriptionPlanDoc[];
  platformSettings?: PlatformSettingDoc;
  onEditPaymentInfo?: () => void;
  onRefresh: () => Promise<void>;
}> = ({ mode, actor, users, payments, plans, platformSettings, onEditPaymentInfo, onRefresh }) => {
  const [busyId, setBusyId] = useState<string | null>(null);

  const getTierDurationDays = (tier: PaymentDoc['targetTier']) => {
    const found = plans?.find((pl) => pl.tier === tier);
    if (found && found.durationDays > 0) return found.durationDays;
    return tier === 'enterprise' ? 365 : tier === 'premium' ? 180 : 30;
  };

  const handleVerifyPayment = async (p: PaymentDoc, nextStatus: PaymentDoc['status']) => {
    setBusyId(p.id);
    try {
      await adminUpdatePaymentStatus(p.id, nextStatus);
      let commDetail = '';
      if (nextStatus === 'verified') {
        const exp = new Date();
        exp.setDate(exp.getDate() + getTierDurationDays(p.targetTier));
        await adminUpdateUser(p.userId, {
          subscriptionTier: p.targetTier,
          subscriptionStatus: 'active',
          subscriptionExpiresAt: exp.toISOString().slice(0, 10),
        });
        const comm = await adminRecordCommissionForVerifiedPayment(p);
        if (comm) {
          commDetail = ` · Komisi afiliasi ${comm.commissionRatePercent}% (${formatIdr(comm.commissionAmountIdr)}) dicatat untuk ${comm.affiliateCode}`;
        }
      } else if (nextStatus === 'rejected' || nextStatus === 'refunded') {
        await adminCancelCommissionForPayment(p.id);
      }
      await adminCreateSystemLog({
        actorUid: actor.uid,
        actorEmail: actor.email,
        level: 'info',
        action: `PAYMENT_${nextStatus.toUpperCase()}`,
        details: `Pembayaran ${p.id} (${formatIdr(p.amountIdr)}) ditandai ${ADMIN_STATUS_LABEL_ID[nextStatus] || nextStatus}${commDetail}`,
      });
      await onRefresh();
    } finally {
      setBusyId(null);
    }
  };

  const exportTransactionsCsv = () => {
    const csv = Papa.unparse(
      payments.map((p) => ({
        id: p.id,
        email_pengguna: p.userEmail || p.userId,
        paket: p.targetTier,
        metode: p.method,
        nominal_idr: p.amountIdr,
        kupon: p.couponCode || '',
        status: p.status,
        catatan: p.referenceNote || '',
      }))
    );
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'e-moment-transaksi.csv';
    a.click();
    URL.revokeObjectURL(url);
  };

  if (mode === 'subscriptions') {
    return (
      <div className="space-y-5">
        <div>
          <h1 className="font-serif text-2xl font-semibold text-[#24201C]">Manajemen Langganan</h1>
          <p className="text-sm text-[#756B61]">Perpanjang, tingkatkan, atau tangguhkan langganan aktif pelanggan.</p>
        </div>
        <div className="bg-[#FFFDF9] border border-[#EAE1D3] rounded-2xl overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="bg-[#FAF7F2] text-[#756B61] border-b border-[#EFE7DA]">
                <th className="py-3 px-4 font-medium">Pelanggan</th>
                <th className="py-3 px-4 font-medium">Paket</th>
                <th className="py-3 px-4 font-medium">Status</th>
                <th className="py-3 px-4 font-medium">Berakhir</th>
                <th className="py-3 px-4 font-medium text-right">Aksi</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#F0E8DC]">
              {users.map((u) => (
                <tr key={u.uid}>
                  <td className="py-3 px-4">
                    <p className="font-medium text-[#24201C]">{u.displayName}</p>
                    <p className="text-[11px] text-[#8C8073]">{u.email}</p>
                  </td>
                  <td className="py-3 px-4 uppercase font-semibold text-[#A67C3D]">{u.subscriptionTier}</td>
                  <td className="py-3 px-4">{ADMIN_STATUS_LABEL_ID[u.subscriptionStatus] || u.subscriptionStatus}</td>
                  <td className="py-3 px-4 font-mono">{u.subscriptionExpiresAt || '—'}</td>
                  <td className="py-3 px-4 text-right whitespace-nowrap space-x-1.5">
                    <button
                      type="button"
                      onClick={async () => {
                        const d = new Date();
                        d.setDate(d.getDate() + getTierDurationDays('premium'));
                        await adminUpdateUser(u.uid, {
                          subscriptionTier: 'premium',
                          subscriptionStatus: 'active',
                          subscriptionExpiresAt: d.toISOString().slice(0, 10),
                        });
                        await onRefresh();
                      }}
                      className="px-2.5 py-1 rounded-lg bg-[#B8894A] text-white text-[11px]"
                    >
                      Premium +{getTierDurationDays('premium')}h
                    </button>
                    <button
                      type="button"
                      onClick={async () => {
                        const d = new Date();
                        d.setDate(d.getDate() + getTierDurationDays('enterprise'));
                        await adminUpdateUser(u.uid, {
                          subscriptionTier: 'enterprise',
                          subscriptionStatus: 'active',
                          subscriptionExpiresAt: d.toISOString().slice(0, 10),
                        });
                        await onRefresh();
                      }}
                      className="px-2.5 py-1 rounded-lg bg-[#1E1B18] text-white text-[11px]"
                    >
                      Enterprise +{getTierDurationDays('enterprise')}h
                    </button>
                    <button
                      type="button"
                      onClick={async () => {
                        await adminUpdateUser(u.uid, {
                          subscriptionTier: 'free',
                          subscriptionStatus: 'active',
                          subscriptionExpiresAt: '',
                        });
                        await onRefresh();
                      }}
                      className="px-2.5 py-1 rounded-lg border border-[#E4D9C7] text-[#595047] text-[11px]"
                    >
                      Gratis
                    </button>
                    <button
                      type="button"
                      onClick={async () => {
                        await adminUpdateUser(u.uid, {
                          subscriptionStatus:
                            u.subscriptionStatus === 'suspended' ? 'active' : 'suspended',
                        });
                        await onRefresh();
                      }}
                      className={`px-2.5 py-1 rounded-lg border text-[11px] ${
                        u.subscriptionStatus === 'suspended'
                          ? 'border-emerald-200 text-emerald-700'
                          : 'border-red-200 text-red-700'
                      }`}
                    >
                      {u.subscriptionStatus === 'suspended' ? 'Aktifkan' : 'Tangguhkan'}
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    );
  }

  const verifiedTotal = payments.filter((p) => p.status === 'verified').reduce((s, p) => s + p.amountIdr, 0);
  const pendingTotal = payments.filter((p) => p.status === 'pending').reduce((s, p) => s + p.amountIdr, 0);

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="font-serif text-2xl font-semibold text-[#24201C]">
            {mode === 'transactions' ? 'Laporan Transaksi' : 'Manajemen Verifikasi Pembayaran'}
          </h1>
          <p className="text-sm text-[#756B61]">
            Verifikasi transfer bank manual, QRIS, dan gateway. Verifikasi akan mengaktifkan paket pengguna secara otomatis.
          </p>
        </div>
        <button
          type="button"
          onClick={exportTransactionsCsv}
          className="px-4 py-2 rounded-xl border border-[#E4D9C7] bg-[#FFFDF9] text-xs font-medium inline-flex items-center gap-1.5"
        >
          <Download className="w-3.5 h-3.5" /> Ekspor Laporan CSV
        </button>
      </div>

      {mode === 'payments' && onEditPaymentInfo && (
        <div className="bg-[#FFFDF9] border border-[#E4D9C7] rounded-2xl p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-start gap-3 min-w-0">
            <div className="w-9 h-9 rounded-xl bg-[#FAF4E8] border border-[#E6D6BC] flex items-center justify-center shrink-0 text-[#9A7136]">
              <Landmark className="w-4 h-4" />
            </div>
            <div className="min-w-0">
              <p className="text-xs font-semibold text-[#24201C]">
                Info Rekening Transfer / QRIS yang Tampil ke Pelanggan
              </p>
              <p className="text-xs text-[#6B6156] mt-0.5 break-words">
                {platformSettings?.bankTransferInfo || 'Belum diatur. Klik tombol di samping untuk mengisi rekening resmi.'}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onEditPaymentInfo}
            className="px-4 py-2 rounded-xl bg-[#1E1B18] hover:bg-[#322D28] text-white text-xs font-semibold inline-flex items-center justify-center gap-1.5 shrink-0 transition-colors"
          >
            <Settings className="w-3.5 h-3.5 text-[#DFBA74]" />
            <span>Ubah Info Pembayaran</span>
          </button>
        </div>
      )}

      <div className="grid grid-cols-2 lg:grid-cols-3 gap-4">
        <div className="bg-[#FFFDF9] border border-[#EAE1D3] rounded-2xl p-4">
          <p className="text-xs text-[#756B61]">Pendapatan Terverifikasi</p>
          <p className="text-2xl font-semibold tabular-nums text-[#1F7A4D] mt-1">{formatIdr(verifiedTotal)}</p>
        </div>
        <div className="bg-[#FFFDF9] border border-[#EAE1D3] rounded-2xl p-4">
          <p className="text-xs text-[#756B61]">Menunggu Verifikasi</p>
          <p className="text-2xl font-semibold tabular-nums text-[#B47818] mt-1">{formatIdr(pendingTotal)}</p>
        </div>
        <div className="bg-[#FFFDF9] border border-[#EAE1D3] rounded-2xl p-4">
          <p className="text-xs text-[#756B61]">Total Transaksi</p>
          <p className="text-2xl font-semibold tabular-nums mt-1">{payments.length}</p>
        </div>
      </div>

      <div className="bg-[#FFFDF9] border border-[#EAE1D3] rounded-2xl overflow-x-auto">
        <table className="w-full text-left border-collapse text-xs">
          <thead>
            <tr className="bg-[#FAF7F2] text-[#756B61] border-b border-[#EFE7DA]">
              <th className="py-3 px-4 font-medium">Pelanggan &amp; Referensi</th>
              <th className="py-3 px-4 font-medium">Paket &amp; Metode</th>
              <th className="py-3 px-4 font-medium text-right">Nominal</th>
              <th className="py-3 px-4 font-medium">Status</th>
              <th className="py-3 px-4 font-medium text-right">Verifikasi</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#F0E8DC]">
            {payments.length === 0 ? (
              <tr>
                <td colSpan={5} className="py-8 text-center text-[#756B61]">Belum ada pembayaran yang tercatat.</td>
              </tr>
            ) : (
              payments.map((p) => (
                <tr key={p.id} className={busyId === p.id ? 'opacity-60' : ''}>
                  <td className="py-3 px-4">
                    <p className="font-medium text-[#24201C]">{p.userEmail || p.userId}</p>
                    <p className="text-[11px] text-[#8C8073]">{p.referenceNote || p.id}</p>
                    {p.referralCode && (
                      <p className="text-[11px] text-[#1F7A4D] font-medium mt-0.5">
                        Referral: {p.referralCode} · Komisi 30% ({formatIdr(Math.round(p.amountIdr * 0.3))})
                      </p>
                    )}
                  </td>
                  <td className="py-3 px-4 uppercase">
                    {p.targetTier} · {ADMIN_METHOD_LABEL_ID[p.method] || p.method.replace('_', ' ')}
                  </td>
                  <td className="py-3 px-4 text-right font-mono font-semibold tabular-nums">
                    {formatIdr(p.amountIdr)}
                  </td>
                  <td className="py-3 px-4 font-medium">{ADMIN_STATUS_LABEL_ID[p.status] || p.status}</td>
                  <td className="py-3 px-4 text-right space-x-1.5">
                    <button
                      type="button"
                      onClick={() => handleVerifyPayment(p, 'verified')}
                      className="px-2.5 py-1 rounded-lg bg-[#2F7D57] text-white text-[11px]"
                    >
                      Verifikasi
                    </button>
                    <button
                      type="button"
                      onClick={() => handleVerifyPayment(p, 'rejected')}
                      className="px-2.5 py-1 rounded-lg border border-red-200 text-red-700 text-[11px]"
                    >
                      Tolak
                    </button>
                    <button
                      type="button"
                      onClick={() => handleVerifyPayment(p, 'refunded')}
                      className="px-2.5 py-1 rounded-lg border border-[#E4D9C7] text-[#595047] text-[11px]"
                    >
                      Refund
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

// ==================== 9. PRICING & PACKAGES ====================

export const AdminPricingPackages: React.FC<{
  actor: UserProfile;
  plans: SubscriptionPlanDoc[];
  onRefresh: () => Promise<void>;
}> = ({ actor, plans, onRefresh }) => {
  const [drafts, setDrafts] = useState<SubscriptionPlanDoc[]>(() =>
    mergeSubscriptionPlansWithDefaults(plans)
  );
  const [savingId, setSavingId] = useState<string | null>(null);
  const [savedId, setSavedId] = useState<string | null>(null);
  const [restoringAll, setRestoringAll] = useState(false);
  const [confirmRestoreAll, setConfirmRestoreAll] = useState(false);
  const [notice, setNotice] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);

  useEffect(() => {
    setDrafts(mergeSubscriptionPlansWithDefaults(plans));
  }, [plans]);

  const updateDraft = (idx: number, patch: Partial<SubscriptionPlanDoc>) => {
    setDrafts((prev) => prev.map((item, i) => (i === idx ? { ...item, ...patch } : item)));
  };

  const handleSaveSingle = async (plan: SubscriptionPlanDoc) => {
    setNotice(null);
    if (!plan.name.trim()) {
      setNotice({ type: 'err', text: `Nama paket (${plan.tier.toUpperCase()}) tidak boleh kosong.` });
      return;
    }
    setSavingId(plan.id);
    try {
      await adminSaveSubscriptionPlan(plan);
      await adminCreateSystemLog({
        actorUid: actor.uid,
        actorEmail: actor.email,
        level: 'info',
        action: 'UPDATE_PLAN',
        details: `Memperbarui ${plan.name} menjadi ${formatIdr(plan.priceIdr)}`,
      }).catch(() => {});
      await onRefresh();
      setSavedId(plan.id);
      setNotice({ type: 'ok', text: `Paket "${plan.name.trim()}" berhasil disimpan ke database.` });
      window.setTimeout(() => setSavedId(null), 1800);
    } catch (err) {
      setNotice({
        type: 'err',
        text: err instanceof Error ? err.message : 'Gagal menyimpan perubahan paket.',
      });
    } finally {
      setSavingId(null);
    }
  };

  const handleResetSingle = async (idx: number, tier: SubscriptionPlanDoc['tier']) => {
    const def = DEFAULT_SUBSCRIPTION_PLANS.find((p) => p.tier === tier);
    if (!def) return;
    updateDraft(idx, def);
    await handleSaveSingle(def);
  };

  const handleRestoreAllDefaults = async (onlyMissing: boolean) => {
    setNotice(null);
    setRestoringAll(true);
    try {
      const count = await adminRestoreDefaultSubscriptionPlans({ onlyMissing });
      await adminCreateSystemLog({
        actorUid: actor.uid,
        actorEmail: actor.email,
        level: 'info',
        action: 'RESTORE_PLANS',
        details: onlyMissing
          ? `Memulihkan ${count} paket yang hilang di Firestore`
          : 'Memulihkan seluruh 3 paket standar (Free, Premium, Enterprise)',
      }).catch(() => {});
      await onRefresh();
      setConfirmRestoreAll(false);
      setNotice({
        type: 'ok',
        text:
          onlyMissing && count === 0
            ? 'Semua 3 paket (Free, Premium, Enterprise) sudah lengkap di database.'
            : `${onlyMissing ? count : 3} paket berhasil dipulihkan ke database.`,
      });
    } catch (err) {
      setNotice({
        type: 'err',
        text: err instanceof Error ? err.message : 'Gagal memulihkan paket bawaan.',
      });
    } finally {
      setRestoringAll(false);
    }
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h1 className="font-serif text-2xl font-semibold text-[#24201C]">Harga &amp; Paket</h1>
          <p className="text-sm text-[#756B61]">
            Atur harga, durasi aktif, daftar fitur, dan batas kuota untuk paket Free, Premium, dan Enterprise.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            disabled={restoringAll}
            onClick={() => handleRestoreAllDefaults(true)}
            className="px-3.5 py-2 rounded-xl border border-[#D8CBB7] bg-[#FFFDF9] hover:bg-[#FAF7F2] text-xs font-medium text-[#24201C] inline-flex items-center gap-1.5 disabled:opacity-60"
          >
            <RotateCcw className="w-3.5 h-3.5 text-[#A67C3D]" />
            <span>{restoringAll ? 'Memulihkan...' : 'Pulihkan Paket Hilang'}</span>
          </button>
          {confirmRestoreAll ? (
            <div className="inline-flex items-center gap-1.5 rounded-xl border border-amber-200 bg-amber-50 px-2.5 py-1.5 text-xs">
              <span className="text-amber-900">Reset semua 3 paket?</span>
              <button
                type="button"
                disabled={restoringAll}
                onClick={() => handleRestoreAllDefaults(false)}
                className="px-2.5 py-1 rounded-lg bg-[#1E1B18] text-white font-semibold"
              >
                Ya
              </button>
              <button
                type="button"
                onClick={() => setConfirmRestoreAll(false)}
                className="px-2 py-1 text-[#756B61] hover:text-[#24201C]"
              >
                Batal
              </button>
            </div>
          ) : (
            <button
              type="button"
              disabled={restoringAll}
              onClick={() => setConfirmRestoreAll(true)}
              className="px-3.5 py-2 rounded-xl border border-[#E4D9C7] bg-[#FAF7F2] hover:border-[#B8894A] text-xs font-medium text-[#595047]"
            >
              Reset Semua ke Bawaan
            </button>
          )}
        </div>
      </div>

      {notice && (
        <div
          className={`px-4 py-3 rounded-xl border text-xs ${
            notice.type === 'err'
              ? 'bg-red-50 border-red-200 text-red-800'
              : 'bg-emerald-50 border-emerald-200 text-emerald-800'
          }`}
        >
          {notice.text}
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
        {drafts.map((plan, idx) => (
          <div key={plan.id} className="bg-[#FFFDF9] border border-[#EAE1D3] rounded-2xl p-5 space-y-3 text-xs">
            <div className="flex items-center justify-between gap-2">
              <p className="uppercase font-semibold text-[#A67C3D]">{plan.tier}</p>
              <button
                type="button"
                disabled={savingId === plan.id}
                onClick={() => handleResetSingle(idx, plan.tier)}
                title="Kembalikan paket ini ke bawaan awal"
                className="text-[11px] text-[#756B61] hover:text-[#24201C] inline-flex items-center gap-1"
              >
                <RotateCcw className="w-3 h-3" />
                Reset Bawaan
              </button>
            </div>
            <div>
              <label className="text-[#756B61]">Nama Paket</label>
              <input
                type="text"
                maxLength={80}
                value={plan.name}
                onChange={(e) => updateDraft(idx, { name: e.target.value })}
                className="mt-1 w-full px-3 py-2 rounded-xl border border-[#E4D9C7] bg-white"
              />
            </div>
            <div>
              <label className="text-[#756B61]">Deskripsi Singkat (Subjudul)</label>
              <input
                type="text"
                maxLength={160}
                value={plan.tagline}
                onChange={(e) => updateDraft(idx, { tagline: e.target.value })}
                className="mt-1 w-full px-3 py-2 rounded-xl border border-[#E4D9C7] bg-white"
              />
            </div>
            <div className="grid grid-cols-2 gap-2">
              <div>
                <label className="text-[#756B61]">Harga (IDR)</label>
                <input
                  type="number"
                  min={0}
                  value={plan.priceIdr}
                  onChange={(e) => updateDraft(idx, { priceIdr: Math.max(0, Number(e.target.value) || 0) })}
                  className="mt-1 w-full px-3 py-2 rounded-xl border border-[#E4D9C7] bg-white tabular-nums"
                />
              </div>
              <div>
                <label className="text-[#756B61]">Durasi (Hari)</label>
                <input
                  type="number"
                  min={1}
                  value={plan.durationDays}
                  onChange={(e) => updateDraft(idx, { durationDays: Math.max(1, Number(e.target.value) || 1) })}
                  className="mt-1 w-full px-3 py-2 rounded-xl border border-[#E4D9C7] bg-white tabular-nums"
                />
              </div>
              <div>
                <label className="text-[#756B61]">Maks. Undangan</label>
                <input
                  type="number"
                  min={1}
                  value={plan.maxInvitations}
                  onChange={(e) => updateDraft(idx, { maxInvitations: Math.max(1, Number(e.target.value) || 1) })}
                  className="mt-1 w-full px-3 py-2 rounded-xl border border-[#E4D9C7] bg-white tabular-nums"
                />
              </div>
              <div>
                <label className="text-[#756B61]">Maks. Tamu</label>
                <input
                  type="number"
                  min={1}
                  value={plan.maxGuestsPerInvitation}
                  onChange={(e) =>
                    updateDraft(idx, { maxGuestsPerInvitation: Math.max(1, Number(e.target.value) || 1) })
                  }
                  className="mt-1 w-full px-3 py-2 rounded-xl border border-[#E4D9C7] bg-white tabular-nums"
                />
              </div>
            </div>
            <div>
              <label className="text-[#756B61]">Daftar Poin Fitur (1 baris per fitur)</label>
              <textarea
                rows={4}
                value={(plan.features || []).join('\n')}
                onChange={(e) =>
                  updateDraft(idx, {
                    features: e.target.value.split('\n'),
                  })
                }
                className="mt-1 w-full px-3 py-2 rounded-xl border border-[#E4D9C7] bg-white leading-relaxed"
              />
            </div>
            <div className="space-y-1.5 pt-1">
              <label className="flex items-center gap-2">
                <input
                  type="checkbox"
                  checked={plan.allowPremiumTemplates}
                  onChange={(e) => updateDraft(idx, { allowPremiumTemplates: e.target.checked })}
                />
                <span>Buka Akses Template Premium</span>
              </label>
              <label className="flex items-center gap-2">
                <input
                  type="checkbox"
                  checked={plan.allowAiStudio !== false}
                  onChange={(e) => updateDraft(idx, { allowAiStudio: e.target.checked })}
                />
                <span>Aktifkan AI Desain Studio</span>
              </label>
              <label className="flex items-center gap-2">
                <input
                  type="checkbox"
                  checked={Boolean(plan.allowResellerMode)}
                  onChange={(e) => updateDraft(idx, { allowResellerMode: e.target.checked })}
                />
                <span>White-Label &amp; Mode Reseller / SEO Kustom</span>
              </label>
            </div>
            <button
              type="button"
              disabled={savingId === plan.id}
              onClick={() => handleSaveSingle(plan)}
              className="w-full py-2 rounded-xl bg-[#1E1B18] hover:bg-[#322D28] text-white font-semibold inline-flex items-center justify-center gap-1.5 disabled:opacity-60"
            >
              {savedId === plan.id ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Save className="w-3.5 h-3.5" />}
              <span>
                {savingId === plan.id
                  ? 'Menyimpan...'
                  : savedId === plan.id
                    ? 'Tersimpan'
                    : 'Simpan Paket'}
              </span>
            </button>
          </div>
        ))}
      </div>
    </div>
  );
};

// ==================== 10. COUPONS & PROMOTIONS ====================

export const AdminCouponsView: React.FC<{
  coupons: CouponDoc[];
  onRefresh: () => Promise<void>;
}> = ({ coupons, onRefresh }) => {
  const [code, setCode] = useState('');
  const [discountPercent, setDiscountPercent] = useState(20);
  const [maxUses, setMaxUses] = useState(100);
  const [expiresAt, setExpiresAt] = useState('2027-12-31');

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!code.trim()) return;
    await adminSaveCoupon(
      {
        id: makeId('cpn'),
        code: code.trim().toUpperCase(),
        discountPercent,
        isActive: true,
        maxUses,
        usedCount: 0,
        expiresAt,
      },
      true
    );
    setCode('');
    await onRefresh();
  };

  return (
    <div className="space-y-5">
      <div>
        <h1 className="font-serif text-2xl font-semibold text-[#24201C]">Kupon &amp; Promosi</h1>
        <p className="text-sm text-[#756B61]">Buat kode diskon promo yang dapat digunakan pelanggan saat upgrade paket.</p>
      </div>

      <form onSubmit={handleCreate} className="bg-[#FFFDF9] border border-[#EAE1D3] rounded-2xl p-5 grid grid-cols-1 sm:grid-cols-5 gap-3 text-xs">
        <input
          type="text"
          required
          value={code}
          onChange={(e) => setCode(e.target.value.toUpperCase())}
          placeholder="Kode (cth. NIKAH20)"
          className="px-3 py-2 rounded-xl border border-[#E4D9C7] bg-white font-mono"
        />
        <input
          type="number"
          min={1}
          max={100}
          value={discountPercent}
          onChange={(e) => setDiscountPercent(Number(e.target.value))}
          placeholder="% Diskon"
          className="px-3 py-2 rounded-xl border border-[#E4D9C7] bg-white tabular-nums"
        />
        <input
          type="number"
          min={1}
          value={maxUses}
          onChange={(e) => setMaxUses(Number(e.target.value))}
          placeholder="Maks. Pemakaian"
          className="px-3 py-2 rounded-xl border border-[#E4D9C7] bg-white tabular-nums"
        />
        <input
          type="date"
          value={expiresAt}
          onChange={(e) => setExpiresAt(e.target.value)}
          className="px-3 py-2 rounded-xl border border-[#E4D9C7] bg-white"
        />
        <button type="submit" className="px-4 py-2 rounded-xl bg-[#B8894A] text-white font-semibold inline-flex items-center justify-center gap-1">
          <Plus className="w-3.5 h-3.5" /> Buat Kupon
        </button>
      </form>

      <div className="bg-[#FFFDF9] border border-[#EAE1D3] rounded-2xl divide-y divide-[#F0E8DC] text-xs">
        {coupons.length === 0 ? (
          <div className="p-8 text-center text-[#756B61]">Belum ada kupon promo yang dibuat.</div>
        ) : (
          coupons.map((c) => (
            <div key={c.id} className="p-4 flex items-center justify-between gap-4">
              <div>
                <p className="font-mono font-semibold text-sm text-[#24201C]">{c.code}</p>
                <p className="text-[#756B61]">
                  Diskon {c.discountPercent}% · Dipakai {c.usedCount}/{c.maxUses} · Berlaku s.d. {c.expiresAt || 'Selamanya'}
                </p>
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={async () => {
                    await adminSaveCoupon({ ...c, isActive: !c.isActive }, false);
                    await onRefresh();
                  }}
                  className="px-3 py-1 rounded-lg border border-[#E4D9C7]"
                >
                  {c.isActive ? 'Aktif' : 'Nonaktif'}
                </button>
                <button
                  type="button"
                  onClick={async () => {
                    await adminDeleteCoupon(c.id);
                    await onRefresh();
                  }}
                  className="p-1.5 rounded-lg border border-[#E4D9C7] text-red-600"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  );
};

// ==================== 12 & 13. WEBSITE & SEO SETTINGS ====================

export const AdminWebsiteAndSeo: React.FC<{
  mode: 'website' | 'seo';
  settings: PlatformSettingDoc;
  onRefresh: () => Promise<void>;
}> = ({ mode, settings, onRefresh }) => {
  const [form, setForm] = useState<PlatformSettingDoc>(settings);
  const [saved, setSaved] = useState(false);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    await adminSavePlatformSettings(form);
    await onRefresh();
    setSaved(true);
    window.setTimeout(() => setSaved(false), 1800);
  };

  return (
    <form onSubmit={handleSave} className="max-w-2xl space-y-5">
      <div>
        <h1 className="font-serif text-2xl font-semibold text-[#24201C]">
          {mode === 'seo' ? 'Manajemen SEO & OpenGraph Global' : 'Pengaturan Situs'}
        </h1>
        <p className="text-sm text-[#756B61]">
          Perubahan diterapkan pada dasbor pelanggan dan seluruh situs undangan pernikahan publik.
        </p>
      </div>

      <div className="bg-[#FFFDF9] border border-[#EAE1D3] rounded-2xl p-6 space-y-4 text-xs">
        {mode === 'website' ? (
          <>
            <div>
              <label className="block font-medium text-[#595047] mb-1">Nama Situs Platform</label>
              <input
                type="text"
                value={form.siteName}
                onChange={(e) => setForm({ ...form, siteName: e.target.value })}
                className="w-full px-3.5 py-2.5 rounded-xl border border-[#E4D9C7] bg-white text-sm"
              />
            </div>
            <div>
              <label className="block font-medium text-[#595047] mb-1">Domain Dasar Undangan Publik</label>
              <input
                type="text"
                value={form.baseDomain}
                onChange={(e) => setForm({ ...form, baseDomain: e.target.value })}
                className="w-full px-3.5 py-2.5 rounded-xl border border-[#E4D9C7] bg-white text-sm font-mono"
              />
            </div>
            <div>
              <label className="block font-medium text-[#595047] mb-1">WhatsApp Layanan Pelanggan</label>
              <input
                type="text"
                value={form.supportWhatsapp || ''}
                onChange={(e) => setForm({ ...form, supportWhatsapp: e.target.value })}
                className="w-full px-3.5 py-2.5 rounded-xl border border-[#E4D9C7] bg-white text-sm"
              />
            </div>
            <div>
              <label className="block font-medium text-[#595047] mb-1">Detail Transfer Bank / QRIS Resmi</label>
              <textarea
                rows={3}
                value={form.bankTransferInfo || ''}
                onChange={(e) => setForm({ ...form, bankTransferInfo: e.target.value })}
                className="w-full px-3.5 py-2.5 rounded-xl border border-[#E4D9C7] bg-white text-sm"
              />
            </div>
          </>
        ) : (
          <>
            <div>
              <label className="block font-medium text-[#595047] mb-1">Judul Meta SEO Bawaan</label>
              <input
                type="text"
                value={form.seoTitle}
                onChange={(e) => setForm({ ...form, seoTitle: e.target.value })}
                className="w-full px-3.5 py-2.5 rounded-xl border border-[#E4D9C7] bg-white text-sm"
              />
            </div>
            <div>
              <label className="block font-medium text-[#595047] mb-1">Deskripsi Meta / OpenGraph Bawaan</label>
              <textarea
                rows={4}
                value={form.seoDescription}
                onChange={(e) => setForm({ ...form, seoDescription: e.target.value })}
                className="w-full px-3.5 py-2.5 rounded-xl border border-[#E4D9C7] bg-white text-sm"
              />
            </div>
          </>
        )}

        <button
          type="submit"
          className="px-5 py-2.5 rounded-xl bg-[#1E1B18] text-white font-semibold inline-flex items-center gap-2"
        >
          {saved ? <Check className="w-4 h-4 text-emerald-400" /> : <Save className="w-4 h-4" />}
          <span>{saved ? 'Pengaturan Tersimpan' : 'Simpan Pengaturan'}</span>
        </button>
      </div>
    </form>
  );
};

// ==================== 14, 15, 16, 17. MEDIA, SUPPORT, LOGS, ADMIN ROLES ====================

export const AdminOpsModules: React.FC<{
  mode: 'media' | 'support' | 'logs' | 'roles';
  mediaItems: MediaAssetDoc[];
  tickets: SupportTicketDoc[];
  logs: SystemLogDoc[];
  adminRoles: Array<{ uid: string; email: string; role: 'admin' | 'super_admin'; permissions?: string[] }>;
  users: UserProfile[];
  onRefresh: () => Promise<void>;
}> = ({ mode, mediaItems, tickets, logs, adminRoles, users, onRefresh }) => {
  const [replies, setReplies] = useState<Record<string, string>>({});
  const [selectedUserId, setSelectedUserId] = useState('');
  const [grantRole, setGrantRole] = useState<'admin' | 'super_admin'>('admin');

  if (mode === 'media') {
    return (
      <div className="space-y-5">
        <h1 className="font-serif text-2xl font-semibold text-[#24201C]">Pustaka Media Platform</h1>
        {mediaItems.length === 0 ? (
          <div className="bg-[#FFFDF9] border border-[#EAE1D3] rounded-2xl p-10 text-center text-sm text-[#756B61]">
            Belum ada aset media yang diunggah pelanggan.
          </div>
        ) : (
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-4">
            {mediaItems.map((m) => (
              <div key={m.id} className="bg-[#FFFDF9] border border-[#EAE1D3] rounded-2xl overflow-hidden text-xs">
                <div className="aspect-[4/3]">
                  <SafeImage src={m.url} alt={m.title} className="w-full h-full object-cover" />
                </div>
                <div className="p-3 flex items-center justify-between gap-2">
                  <span className="truncate font-medium">{m.title}</span>
                  <button
                    type="button"
                    onClick={async () => {
                      await deleteMediaAsset(m.id);
                      await onRefresh();
                    }}
                    className="text-red-600"
                    title="Hapus Media"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    );
  }

  if (mode === 'support') {
    return (
      <div className="space-y-5">
        <h1 className="font-serif text-2xl font-semibold text-[#24201C]">Bantuan &amp; Keluhan</h1>
        <div className="space-y-4">
          {tickets.length === 0 ? (
            <div className="bg-[#FFFDF9] border border-[#EAE1D3] rounded-2xl p-10 text-center text-sm text-[#756B61]">
              Semua aman — tidak ada tiket bantuan yang terbuka.
            </div>
          ) : (
            tickets.map((t) => (
              <div key={t.id} className="bg-[#FFFDF9] border border-[#EAE1D3] rounded-2xl p-5 space-y-3 text-xs">
                <div className="flex items-center justify-between">
                  <div>
                    <h3 className="font-semibold text-sm text-[#24201C]">{t.subject}</h3>
                    <p className="text-[#8C8073]">{t.userEmail || t.userId}</p>
                  </div>
                  <span className="font-medium text-[#A67C3D]">{ADMIN_STATUS_LABEL_ID[t.status] || t.status}</span>
                </div>
                <p className="text-[#4C443C]">{t.message}</p>
                <div className="flex gap-2">
                  <input
                    type="text"
                    value={replies[t.id] ?? t.adminReply ?? ''}
                    onChange={(e) => setReplies({ ...replies, [t.id]: e.target.value })}
                    placeholder="Tulis balasan resmi untuk pelanggan..."
                    className="flex-1 px-3 py-2 rounded-xl border border-[#E4D9C7] bg-white"
                  />
                  <button
                    type="button"
                    onClick={async () => {
                      await adminReplyTicket(t.id, 'resolved', replies[t.id] ?? t.adminReply ?? 'Selesai ditangani');
                      await onRefresh();
                    }}
                    className="px-4 py-2 rounded-xl bg-[#1E1B18] text-white font-semibold"
                  >
                    Balas &amp; Selesaikan
                  </button>
                </div>
              </div>
            ))
          )}
        </div>
      </div>
    );
  }

  if (mode === 'logs') {
    return (
      <div className="space-y-5">
        <h1 className="font-serif text-2xl font-semibold text-[#24201C]">Log Sistem &amp; Audit</h1>
        <div className="bg-[#FFFDF9] border border-[#EAE1D3] rounded-2xl divide-y divide-[#F0E8DC] text-xs">
          {logs.length === 0 ? (
            <div className="p-8 text-center text-[#756B61]">Belum ada catatan audit sistem.</div>
          ) : (
            logs.map((l) => (
              <div key={l.id} className="p-4 flex items-start justify-between gap-4">
                <div>
                  <p className="font-mono font-semibold text-[#24201C]">{l.action}</p>
                  <p className="text-[#595047] mt-0.5">{l.details}</p>
                  <p className="text-[11px] text-[#8C8073] mt-0.5">Aktor: {l.actorEmail || l.actorUid}</p>
                </div>
                <span className="uppercase text-[11px] font-medium text-[#A67C3D]">{l.level}</span>
              </div>
            ))
          )}
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-5">
      <div>
        <h1 className="font-serif text-2xl font-semibold text-[#24201C]">Peran &amp; Hak Akses Admin (RBAC)</h1>
        <p className="text-sm text-[#756B61]">
          Berikan atau cabut akses administrator terpercaya yang ditegakkan langsung oleh aturan keamanan Firestore.
        </p>
      </div>

      <div className="bg-[#FFFDF9] border border-[#EAE1D3] rounded-2xl p-5 flex flex-wrap items-center gap-3 text-xs">
        <select
          value={selectedUserId}
          onChange={(e) => setSelectedUserId(e.target.value)}
          className="flex-1 min-w-[200px] px-3 py-2 rounded-xl border border-[#E4D9C7] bg-white"
        >
          <option value="">Pilih pengguna terdaftar...</option>
          {users.map((u) => (
            <option key={u.uid} value={u.uid}>
              {u.displayName} ({u.email})
            </option>
          ))}
        </select>
        <select
          value={grantRole}
          onChange={(e) => setGrantRole(e.target.value as 'admin' | 'super_admin')}
          className="px-3 py-2 rounded-xl border border-[#E4D9C7] bg-white"
        >
          <option value="admin">Admin</option>
          <option value="super_admin">Super Admin</option>
        </select>
        <button
          type="button"
          disabled={!selectedUserId}
          onClick={async () => {
            const target = users.find((u) => u.uid === selectedUserId);
            if (!target) return;
            await adminGrantAdminRole({
              uid: target.uid,
              email: target.email,
              role: grantRole,
              permissions: ['templates', 'users', 'payments', 'support', 'ai_providers'],
            });
            await adminUpdateUser(target.uid, { role: grantRole });
            await onRefresh();
            setSelectedUserId('');
          }}
          className="px-4 py-2 rounded-xl bg-[#1E1B18] text-white font-semibold inline-flex items-center gap-1.5 disabled:opacity-50"
        >
          <Shield className="w-3.5 h-3.5 text-[#DFBA74]" /> Berikan Peran
        </button>
      </div>

      <div className="bg-[#FFFDF9] border border-[#EAE1D3] rounded-2xl divide-y divide-[#F0E8DC] text-xs">
        {adminRoles.length === 0 ? (
          <div className="p-6 text-[#756B61]">
            Super Admin utama aktif. Admin tambahan yang ditambahkan di sini akan tercatat di koleksi <span className="font-mono">/admins</span>.
          </div>
        ) : (
          adminRoles.map((a) => (
            <div key={a.uid} className="p-4 flex items-center justify-between gap-3">
              <div>
                <p className="font-medium text-[#24201C]">{a.email}</p>
                <p className="text-[11px] text-[#8C8073] uppercase">
                  {a.role === 'super_admin' ? 'Super Admin' : 'Admin'}
                </p>
              </div>
              <button
                type="button"
                onClick={async () => {
                  await adminRevokeAdminRole(a.uid);
                  await adminUpdateUser(a.uid, { role: 'customer' });
                  await onRefresh();
                }}
                className="px-3 py-1 rounded-lg border border-red-200 text-red-700"
              >
                Cabut Akses
              </button>
            </div>
          ))
        )}
      </div>
    </div>
  );
};
