import React, { useState } from 'react';
import Papa from 'papaparse';
import { Download, Handshake, Landmark, TrendingUp, Users } from 'lucide-react';
import {
  AffiliateCodeDoc,
  AffiliateCommissionDoc,
  AffiliatePayoutDoc,
  AffiliateProfileDoc,
  PlatformSettingDoc,
  UserProfile,
} from '../../types';
import { ADMIN_AFFILIATE_AD_KITS, AFFILIATE_PROMO_KITS } from '../../lib/promoBannerKits';
import { PromoBannerKitGallery } from '../affiliate/PromoBannerKitGallery';
import { formatIdr } from '../../services/apiClient';
import {
  adminCreateSystemLog,
  adminUpdateAffiliate,
  adminUpdateCommissionStatus,
  adminUpdatePayoutStatus,
} from '../../services/firestoreService';

const PAYOUT_STATUS_LABEL: Record<AffiliatePayoutDoc['status'], string> = {
  pending: 'Menunggu Review',
  processing: 'Diproses',
  paid: 'Sudah Dibayar',
  rejected: 'Ditolak',
};

const COMM_STATUS_LABEL: Record<AffiliateCommissionDoc['status'], string> = {
  approved: 'Disetujui',
  paid: 'Dibayarkan',
  cancelled: 'Dibatalkan',
};

export const AdminAffiliateModule: React.FC<{
  actor: UserProfile;
  affiliates: AffiliateProfileDoc[];
  affiliateCodes: AffiliateCodeDoc[];
  commissions: AffiliateCommissionDoc[];
  payouts: AffiliatePayoutDoc[];
  platformSettings?: PlatformSettingDoc;
  onRefresh: () => Promise<void>;
}> = ({ actor, affiliates, affiliateCodes, commissions, payouts, platformSettings, onRefresh }) => {
  const [tab, setTab] = useState<'payouts' | 'commissions' | 'partners' | 'banners'>('payouts');
  const [bannerSet, setBannerSet] = useState<'admin' | 'affiliate'>('admin');
  const siteHost = (platformSettings?.baseDomain || 'e-moment.web.id')
    .replace(/^https?:\/\//i, '')
    .replace(/\/+$/, '');
  const [busyId, setBusyId] = useState<string | null>(null);
  const [noteById, setNoteById] = useState<Record<string, string>>({});
  const [rateDrafts, setRateDrafts] = useState<Record<string, string>>({});

  const codeMap = new Map(affiliateCodes.map((c) => [c.code, c]));

  const activePartners = affiliates.filter((a) => a.status === 'active').length;
  const totalCommApproved = commissions
    .filter((c) => c.status !== 'cancelled')
    .reduce((s, c) => s + c.commissionAmountIdr, 0);
  const pendingPayoutTotal = payouts
    .filter((p) => p.status === 'pending' || p.status === 'processing')
    .reduce((s, p) => s + p.amountIdr, 0);
  const paidPayoutTotal = payouts
    .filter((p) => p.status === 'paid')
    .reduce((s, p) => s + p.amountIdr, 0);

  const handlePayoutAction = async (
    p: AffiliatePayoutDoc,
    nextStatus: AffiliatePayoutDoc['status']
  ) => {
    setBusyId(p.id);
    try {
      const note = (noteById[p.id] || '').trim();
      await adminUpdatePayoutStatus(
        p.id,
        nextStatus,
        nextStatus === 'rejected' ? note || 'Ditolak oleh admin' : p.adminNote,
        nextStatus === 'paid' ? note || `Transfer ${new Date().toISOString().slice(0, 10)}` : p.proofReference
      );
      await adminCreateSystemLog({
        actorUid: actor.uid,
        actorEmail: actor.email,
        level: 'info',
        action: `AFFILIATE_PAYOUT_${nextStatus.toUpperCase()}`,
        details: `Penarikan ${p.id} (${p.affiliateCode}, ${formatIdr(p.amountIdr)}) ditandai ${PAYOUT_STATUS_LABEL[nextStatus]}`,
      });
      await onRefresh();
    } finally {
      setBusyId(null);
    }
  };

  const handleCommissionStatus = async (
    c: AffiliateCommissionDoc,
    nextStatus: AffiliateCommissionDoc['status']
  ) => {
    setBusyId(c.id);
    try {
      await adminUpdateCommissionStatus(c.id, nextStatus);
      await adminCreateSystemLog({
        actorUid: actor.uid,
        actorEmail: actor.email,
        level: 'info',
        action: `AFFILIATE_COMM_${nextStatus.toUpperCase()}`,
        details: `Komisi ${c.id} (${c.affiliateCode}, ${formatIdr(c.commissionAmountIdr)}) ditandai ${COMM_STATUS_LABEL[nextStatus]}`,
      });
      await onRefresh();
    } finally {
      setBusyId(null);
    }
  };

  const handleToggleAffiliate = async (aff: AffiliateProfileDoc) => {
    setBusyId(aff.uid);
    try {
      const nextStatus = aff.status === 'active' ? 'suspended' : 'active';
      await adminUpdateAffiliate(aff.uid, aff.referralCode, { status: nextStatus });
      await onRefresh();
    } finally {
      setBusyId(null);
    }
  };

  const handleSaveRate = async (aff: AffiliateProfileDoc) => {
    const val = Math.round(Number(rateDrafts[aff.uid] ?? aff.commissionRatePercent) || 30);
    const clamped = Math.max(1, Math.min(70, val));
    setBusyId(aff.uid);
    try {
      await adminUpdateAffiliate(aff.uid, aff.referralCode, { commissionRatePercent: clamped });
      await onRefresh();
    } finally {
      setBusyId(null);
    }
  };

  const exportCommissionsCsv = () => {
    const csv = Papa.unparse(
      commissions.map((c) => ({
        id: c.id,
        kode_referral: c.affiliateCode,
        pembeli: c.buyerLabel,
        paket: c.planTier,
        transaksi_idr: c.grossAmountIdr,
        persen_komisi: c.commissionRatePercent,
        komisi_idr: c.commissionAmountIdr,
        status: c.status,
      }))
    );
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'e-moment-komisi-afiliasi.csv';
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="font-serif text-2xl font-semibold text-[#24201C]">
            Program Afiliasi &amp; Komisi (30%)
          </h1>
          <p className="text-sm text-[#756B61]">
            Kelola mitra afiliasi, audit komisi 30% otomatis dari verifikasi pembayaran, dan proses pencairan dana.
          </p>
        </div>
        <button
          type="button"
          onClick={exportCommissionsCsv}
          className="px-4 py-2 rounded-xl border border-[#E4D9C7] bg-[#FFFDF9] text-xs font-medium inline-flex items-center gap-1.5"
        >
          <Download className="w-3.5 h-3.5" /> Ekspor Komisi CSV
        </button>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-[#FFFDF9] border border-[#EAE1D3] rounded-2xl p-4">
          <div className="flex items-center justify-between text-[#756B61] text-xs">
            <span>Mitra Aktif</span>
            <Users className="w-4 h-4 text-[#A67C3D]" />
          </div>
          <p className="text-2xl font-semibold tabular-nums mt-1">{activePartners}</p>
        </div>
        <div className="bg-[#FFFDF9] border border-[#EAE1D3] rounded-2xl p-4">
          <div className="flex items-center justify-between text-[#756B61] text-xs">
            <span>Total Komisi Terbentuk</span>
            <TrendingUp className="w-4 h-4 text-[#1F7A4D]" />
          </div>
          <p className="text-2xl font-semibold tabular-nums text-[#1F7A4D] mt-1">
            {formatIdr(totalCommApproved)}
          </p>
        </div>
        <div className="bg-[#FFFDF9] border border-[#EAE1D3] rounded-2xl p-4">
          <div className="flex items-center justify-between text-[#756B61] text-xs">
            <span>Penarikan Menunggu</span>
            <Handshake className="w-4 h-4 text-[#B47818]" />
          </div>
          <p className="text-2xl font-semibold tabular-nums text-[#B47818] mt-1">
            {formatIdr(pendingPayoutTotal)}
          </p>
        </div>
        <div className="bg-[#FFFDF9] border border-[#EAE1D3] rounded-2xl p-4">
          <div className="flex items-center justify-between text-[#756B61] text-xs">
            <span>Total Sudah Dibayar</span>
            <Landmark className="w-4 h-4 text-[#595047]" />
          </div>
          <p className="text-2xl font-semibold tabular-nums mt-1">{formatIdr(paidPayoutTotal)}</p>
        </div>
      </div>

      {/* Tabs */}
      <div className="flex flex-wrap gap-2 border-b border-[#EAE1D3] pb-3">
        {(
          [
            { id: 'payouts', label: `Pengajuan Penarikan (${payouts.length})` },
            { id: 'commissions', label: `Riwayat Komisi (${commissions.length})` },
            { id: 'partners', label: `Daftar Mitra (${affiliates.length})` },
            { id: 'banners', label: 'Kit Banner Iklan (5+5)' },
          ] as const
        ).map((t) => (
          <button
            key={t.id}
            type="button"
            onClick={() => setTab(t.id)}
            className={`px-4 py-2 rounded-xl text-xs font-semibold transition-colors ${
              tab === t.id
                ? 'bg-[#1E1B18] text-[#DFBA74]'
                : 'bg-[#FFFDF9] border border-[#E4D9C7] text-[#595047] hover:bg-[#FAF3E6]'
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      {/* Payouts Tab */}
      {tab === 'payouts' && (
        <div className="bg-[#FFFDF9] border border-[#EAE1D3] rounded-2xl overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="bg-[#FAF7F2] text-[#756B61] border-b border-[#EFE7DA]">
                <th className="py-3 px-4 font-medium">Mitra &amp; Kode</th>
                <th className="py-3 px-4 font-medium">Rekening Tujuan</th>
                <th className="py-3 px-4 font-medium text-right">Nominal</th>
                <th className="py-3 px-4 font-medium">Status</th>
                <th className="py-3 px-4 font-medium">Ref Transfer / Catatan</th>
                <th className="py-3 px-4 font-medium text-right">Aksi</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#F0E8DC]">
              {payouts.length === 0 ? (
                <tr>
                  <td colSpan={6} className="py-8 text-center text-[#756B61]">
                    Belum ada pengajuan penarikan dana afiliasi.
                  </td>
                </tr>
              ) : (
                payouts.map((p) => (
                  <tr key={p.id} className={busyId === p.id ? 'opacity-60' : ''}>
                    <td className="py-3 px-4">
                      <p className="font-medium text-[#24201C]">{p.affiliateName}</p>
                      <p className="text-[11px] font-mono text-[#A67C3D]">{p.affiliateCode}</p>
                    </td>
                    <td className="py-3 px-4">
                      <p className="font-medium text-[#24201C]">{p.bankName} · {p.bankAccountNumber}</p>
                      <p className="text-[11px] text-[#8C8073]">a.n. {p.bankAccountHolder}</p>
                    </td>
                    <td className="py-3 px-4 text-right font-mono font-semibold tabular-nums">
                      {formatIdr(p.amountIdr)}
                    </td>
                    <td className="py-3 px-4 font-medium">{PAYOUT_STATUS_LABEL[p.status]}</td>
                    <td className="py-3 px-4">
                      <input
                        type="text"
                        value={noteById[p.id] ?? p.proofReference ?? p.adminNote ?? ''}
                        onChange={(e) => setNoteById((prev) => ({ ...prev, [p.id]: e.target.value }))}
                        placeholder="No. ref transfer / alasan"
                        className="w-44 px-2.5 py-1.5 rounded-lg border border-[#E4D9C7] bg-white text-[11px]"
                      />
                    </td>
                    <td className="py-3 px-4 text-right space-x-1 whitespace-nowrap">
                      <button
                        type="button"
                        onClick={() => handlePayoutAction(p, 'processing')}
                        className="px-2 py-1 rounded-lg border border-[#E4D9C7] text-[11px]"
                      >
                        Proses
                      </button>
                      <button
                        type="button"
                        onClick={() => handlePayoutAction(p, 'paid')}
                        className="px-2 py-1 rounded-lg bg-[#2F7D57] text-white text-[11px]"
                      >
                        Dibayar
                      </button>
                      <button
                        type="button"
                        onClick={() => handlePayoutAction(p, 'rejected')}
                        className="px-2 py-1 rounded-lg border border-red-200 text-red-700 text-[11px]"
                      >
                        Tolak
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      )}

      {/* Commissions Tab */}
      {tab === 'commissions' && (
        <div className="bg-[#FFFDF9] border border-[#EAE1D3] rounded-2xl overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="bg-[#FAF7F2] text-[#756B61] border-b border-[#EFE7DA]">
                <th className="py-3 px-4 font-medium">Kode Mitra</th>
                <th className="py-3 px-4 font-medium">Pembeli &amp; Paket</th>
                <th className="py-3 px-4 font-medium text-right">Transaksi</th>
                <th className="py-3 px-4 font-medium text-right">Komisi</th>
                <th className="py-3 px-4 font-medium">Status</th>
                <th className="py-3 px-4 font-medium text-right">Aksi</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#F0E8DC]">
              {commissions.length === 0 ? (
                <tr>
                  <td colSpan={6} className="py-8 text-center text-[#756B61]">
                    Belum ada komisi afiliasi yang terbentuk.
                  </td>
                </tr>
              ) : (
                commissions.map((c) => (
                  <tr key={c.id} className={busyId === c.id ? 'opacity-60' : ''}>
                    <td className="py-3 px-4 font-mono font-semibold text-[#A67C3D]">
                      {c.affiliateCode}
                    </td>
                    <td className="py-3 px-4">
                      <p className="font-medium text-[#24201C]">{c.buyerLabel}</p>
                      <p className="text-[11px] text-[#8C8073] uppercase">{c.planTier} · {c.paymentId}</p>
                    </td>
                    <td className="py-3 px-4 text-right font-mono tabular-nums">{formatIdr(c.grossAmountIdr)}</td>
                    <td className="py-3 px-4 text-right font-mono font-semibold text-[#1F7A4D] tabular-nums">
                      {formatIdr(c.commissionAmountIdr)} ({c.commissionRatePercent}%)
                    </td>
                    <td className="py-3 px-4 font-medium">{COMM_STATUS_LABEL[c.status]}</td>
                    <td className="py-3 px-4 text-right space-x-1 whitespace-nowrap">
                      <button
                        type="button"
                        onClick={() => handleCommissionStatus(c, 'paid')}
                        className="px-2 py-1 rounded-lg bg-[#2F7D57] text-white text-[11px]"
                      >
                        Lunas
                      </button>
                      <button
                        type="button"
                        onClick={() => handleCommissionStatus(c, 'cancelled')}
                        className="px-2 py-1 rounded-lg border border-red-200 text-red-700 text-[11px]"
                      >
                        Batalkan
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      )}

      {/* Partners Tab */}
      {tab === 'partners' && (
        <div className="bg-[#FFFDF9] border border-[#EAE1D3] rounded-2xl overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="bg-[#FAF7F2] text-[#756B61] border-b border-[#EFE7DA]">
                <th className="py-3 px-4 font-medium">Mitra &amp; Kontak</th>
                <th className="py-3 px-4 font-medium">Kode Referral</th>
                <th className="py-3 px-4 font-medium text-right">Klik</th>
                <th className="py-3 px-4 font-medium">Rekening</th>
                <th className="py-3 px-4 font-medium">Komisi %</th>
                <th className="py-3 px-4 font-medium text-right">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#F0E8DC]">
              {affiliates.length === 0 ? (
                <tr>
                  <td colSpan={6} className="py-8 text-center text-[#756B61]">
                    Belum ada mitra afiliasi yang terdaftar.
                  </td>
                </tr>
              ) : (
                affiliates.map((aff) => {
                  const codeInfo = codeMap.get(aff.referralCode);
                  return (
                    <tr key={aff.uid} className={busyId === aff.uid ? 'opacity-60' : ''}>
                      <td className="py-3 px-4">
                        <p className="font-medium text-[#24201C]">{aff.displayName}</p>
                        <p className="text-[11px] text-[#8C8073]">{aff.email}{aff.whatsapp ? ` · ${aff.whatsapp}` : ''}</p>
                      </td>
                      <td className="py-3 px-4 font-mono font-semibold text-[#A67C3D]">
                        {aff.referralCode}
                      </td>
                      <td className="py-3 px-4 text-right font-mono tabular-nums">
                        {codeInfo?.clicksCount || 0}
                      </td>
                      <td className="py-3 px-4 text-[#595047]">
                        {aff.bankName && aff.bankAccountNumber
                          ? `${aff.bankName} ${aff.bankAccountNumber}`
                          : 'Belum diisi'}
                      </td>
                      <td className="py-3 px-4">
                        <div className="flex items-center gap-1">
                          <input
                            type="number"
                            min={1}
                            max={70}
                            value={rateDrafts[aff.uid] ?? String(aff.commissionRatePercent)}
                            onChange={(e) =>
                              setRateDrafts((prev) => ({ ...prev, [aff.uid]: e.target.value }))
                            }
                            className="w-14 px-2 py-1 rounded-lg border border-[#E4D9C7] bg-white font-mono text-[11px]"
                          />
                          <button
                            type="button"
                            onClick={() => handleSaveRate(aff)}
                            className="px-2 py-1 rounded-lg bg-[#1E1B18] text-white text-[11px]"
                          >
                            Simpan
                          </button>
                        </div>
                      </td>
                      <td className="py-3 px-4 text-right">
                        <button
                          type="button"
                          onClick={() => handleToggleAffiliate(aff)}
                          className={`px-2.5 py-1 rounded-lg text-[11px] font-medium ${
                            aff.status === 'active'
                              ? 'bg-emerald-50 text-[#1F7A4D] border border-emerald-200'
                              : 'bg-red-50 text-red-700 border border-red-200'
                          }`}
                        >
                          {aff.status === 'active' ? 'Aktif (Tangguhkan)' : 'Ditangguhkan (Aktifkan)'}
                        </button>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      )}

      {/* Ad Banner Kits Tab */}
      {tab === 'banners' && (
        <div className="space-y-4">
          <div className="inline-flex items-center p-1 rounded-xl bg-[#F4ECE0] border border-[#E6DAC8]">
            <button
              type="button"
              onClick={() => setBannerSet('admin')}
              className={`px-4 py-2 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap ${
                bannerSet === 'admin'
                  ? 'bg-[#1E1B18] text-[#DFBA74]'
                  : 'text-[#595047] hover:text-[#24201C]'
              }`}
            >
              5 Kit Iklan Program Afiliasi (Admin)
            </button>
            <button
              type="button"
              onClick={() => setBannerSet('affiliate')}
              className={`px-4 py-2 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap ${
                bannerSet === 'affiliate'
                  ? 'bg-[#1E1B18] text-[#DFBA74]'
                  : 'text-[#595047] hover:text-[#24201C]'
              }`}
            >
              5 Kit Promosi Undangan (Mitra)
            </button>
          </div>

          {bannerSet === 'admin' ? (
            <PromoBannerKitGallery
              title="5 Kit Banner Rekrutmen Program Afiliasi (30%)"
              subtitle="Materi siap pasang untuk mempromosikan program bagi hasil 30% e-Moment ke calon mitra WO, MUA, kreator konten, dan freelancer."
              kits={ADMIN_AFFILIATE_AD_KITS}
              host={siteHost}
            />
          ) : (
            <PromoBannerKitGallery
              title="5 Kit Banner Promosi Undangan untuk Mitra"
              subtitle="Kit yang sama dengan dasbor mitra afiliasi. Masukkan kode referral tertentu jika ingin membantu membuatkan banner khusus bagi mitra."
              kits={AFFILIATE_PROMO_KITS}
              host={siteHost}
              allowCodeOverride
            />
          )}
        </div>
      )}
    </div>
  );
};
