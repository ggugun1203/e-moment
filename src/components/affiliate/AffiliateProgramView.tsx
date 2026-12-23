import React, { useEffect, useMemo, useState } from 'react';
import {
  Check,
  Copy,
  Handshake,
  Landmark,
  Link2,
  MousePointerClick,
  Share2,
  TrendingUp,
  Wallet,
} from 'lucide-react';
import {
  AffiliateCodeDoc,
  AffiliateCommissionDoc,
  AffiliatePayoutDoc,
  AffiliateProfileDoc,
  PlatformSettingDoc,
  UserProfile,
} from '../../types';
import { formatIdr } from '../../services/apiClient';
import {
  fetchMyAffiliateCode,
  fetchMyAffiliateCommissions,
  fetchMyAffiliatePayouts,
  fetchMyAffiliateProfile,
  registerAsAffiliate,
  requestAffiliatePayout,
  updateMyAffiliateProfile,
} from '../../services/firestoreService';
import {
  AFFILIATE_DEFAULT_RATE,
  AFFILIATE_MIN_PAYOUT_IDR,
  computeAffiliateBalances,
  normalizeReferralCode,
  suggestReferralCode,
} from '../../lib/affiliate';
import { AFFILIATE_PROMO_KITS } from '../../lib/promoBannerKits';
import { PromoBannerKitGallery } from './PromoBannerKitGallery';

const COMM_STATUS_LABEL: Record<AffiliateCommissionDoc['status'], string> = {
  approved: 'Disetujui (Siap Tarik)',
  paid: 'Sudah Dibayarkan',
  cancelled: 'Dibatalkan',
};

const PAYOUT_STATUS_LABEL: Record<AffiliatePayoutDoc['status'], string> = {
  pending: 'Menunggu Review',
  processing: 'Sedang Diproses',
  paid: 'Sudah Ditransfer',
  rejected: 'Ditolak',
};

function formatDateValue(raw: unknown): string {
  if (!raw) return '—';
  if (typeof raw === 'object' && raw !== null && 'toDate' in raw && typeof (raw as { toDate: () => Date }).toDate === 'function') {
    return (raw as { toDate: () => Date }).toDate().toLocaleDateString('id-ID', {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
    });
  }
  if (typeof raw === 'string') {
    const d = new Date(raw);
    if (!Number.isNaN(d.getTime())) {
      return d.toLocaleDateString('id-ID', { day: '2-digit', month: 'short', year: 'numeric' });
    }
  }
  return '—';
}

export const AffiliateProgramView: React.FC<{
  user: UserProfile;
  platformSettings: PlatformSettingDoc;
}> = ({ user, platformSettings }) => {
  const [loading, setLoading] = useState(true);
  const [profile, setProfile] = useState<AffiliateProfileDoc | null>(null);
  const [codeDoc, setCodeDoc] = useState<AffiliateCodeDoc | null>(null);
  const [commissions, setCommissions] = useState<AffiliateCommissionDoc[]>([]);
  const [payouts, setPayouts] = useState<AffiliatePayoutDoc[]>([]);
  const [notice, setNotice] = useState<{ type: 'success' | 'error'; text: string } | null>(null);
  const [copied, setCopied] = useState(false);

  // Onboarding form
  const [regCode, setRegCode] = useState(() => suggestReferralCode(user.displayName, user.uid));
  const [regName, setRegName] = useState(user.displayName);
  const [regWa, setRegWa] = useState('');
  const [regBank, setRegBank] = useState('');
  const [regAccNum, setRegAccNum] = useState('');
  const [regAccHolder, setRegAccHolder] = useState(user.displayName);
  const [regBusy, setRegBusy] = useState(false);

  // Bank edit form
  const [editName, setEditName] = useState('');
  const [editWa, setEditWa] = useState('');
  const [editBank, setEditBank] = useState('');
  const [editAccNum, setEditAccNum] = useState('');
  const [editAccHolder, setEditAccHolder] = useState('');
  const [savingBank, setSavingBank] = useState(false);

  // Payout form
  const [payoutAmount, setPayoutAmount] = useState('');
  const [requestingPayout, setRequestingPayout] = useState(false);

  const loadData = async () => {
    setLoading(true);
    try {
      const prof = await fetchMyAffiliateProfile(user.uid);
      setProfile(prof);
      if (prof) {
        setEditName(prof.displayName);
        setEditWa(prof.whatsapp || '');
        setEditBank(prof.bankName || '');
        setEditAccNum(prof.bankAccountNumber || '');
        setEditAccHolder(prof.bankAccountHolder || prof.displayName);
        const [cd, comm, payo] = await Promise.all([
          fetchMyAffiliateCode(prof.referralCode),
          fetchMyAffiliateCommissions(user.uid),
          fetchMyAffiliatePayouts(user.uid),
        ]);
        setCodeDoc(cd);
        setCommissions(comm);
        setPayouts(payo);
      }
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData().catch(() => {});
  }, [user.uid]);

  const baseHost = (platformSettings.baseDomain || 'e-moment.web.id')
    .replace(/^https?:\/\//i, '')
    .replace(/\/+$/, '');
  const shareLink = profile ? `https://${baseHost}/?ref=${profile.referralCode}` : '';

  const balances = useMemo(
    () => computeAffiliateBalances(commissions, payouts),
    [commissions, payouts]
  );

  const successfulReferrals = commissions.filter((c) => c.status !== 'cancelled').length;

  const handleRegister = async (e: React.FormEvent) => {
    e.preventDefault();
    setRegBusy(true);
    setNotice(null);
    try {
      await registerAsAffiliate({
        uid: user.uid,
        email: user.email,
        displayName: regName.trim() || user.displayName,
        referralCode: regCode,
        whatsapp: regWa,
        bankName: regBank,
        bankAccountNumber: regAccNum,
        bankAccountHolder: regAccHolder,
      });
      await loadData();
      setNotice({
        type: 'success',
        text: `Selamat! Akun mitra afiliasi Anda aktif dengan bagi hasil ${AFFILIATE_DEFAULT_RATE}%. Bagikan link referral Anda untuk mulai mendapatkan komisi.`,
      });
    } catch (err) {
      setNotice({
        type: 'error',
        text: err instanceof Error ? err.message : 'Gagal mendaftarkan akun afiliasi.',
      });
    } finally {
      setRegBusy(false);
    }
  };

  const handleCopyLink = async () => {
    if (!shareLink) return;
    try {
      await navigator.clipboard.writeText(shareLink);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      setNotice({ type: 'error', text: 'Gagal menyalin link otomatis. Silakan salin manual dari kolom URL.' });
    }
  };

  const handleShareWhatsapp = () => {
    if (!shareLink) return;
    const text = `Buat undangan pernikahan digital elegan & instan di e-Moment! Daftar lewat link berikut: ${shareLink}`;
    const anchor = document.createElement('a');
    anchor.href = `https://wa.me/?text=${encodeURIComponent(text)}`;
    anchor.target = '_blank';
    anchor.rel = 'noopener noreferrer';
    anchor.click();
  };

  const handleSaveBank = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!profile) return;
    setSavingBank(true);
    setNotice(null);
    try {
      await updateMyAffiliateProfile(user.uid, profile.referralCode, {
        displayName: editName,
        whatsapp: editWa,
        bankName: editBank,
        bankAccountNumber: editAccNum,
        bankAccountHolder: editAccHolder,
      });
      await loadData();
      setNotice({ type: 'success', text: 'Informasi profil mitra & rekening pencairan berhasil disimpan.' });
    } catch (err) {
      setNotice({ type: 'error', text: err instanceof Error ? err.message : 'Gagal menyimpan perubahan.' });
    } finally {
      setSavingBank(false);
    }
  };

  const handleRequestPayout = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!profile) return;
    setNotice(null);
    const amount = Math.round(Number(payoutAmount) || 0);
    if (amount < AFFILIATE_MIN_PAYOUT_IDR) {
      setNotice({
        type: 'error',
        text: `Minimal penarikan dana adalah ${formatIdr(AFFILIATE_MIN_PAYOUT_IDR)}.`,
      });
      return;
    }
    if (amount > balances.availableBalance) {
      setNotice({
        type: 'error',
        text: `Saldo siap tarik Anda saat ini ${formatIdr(balances.availableBalance)}. Masukkan nominal sesuai saldo.`,
      });
      return;
    }
    setRequestingPayout(true);
    try {
      await requestAffiliatePayout({
        affiliate: profile,
        amountIdr: amount,
        bankName: editBank,
        bankAccountNumber: editAccNum,
        bankAccountHolder: editAccHolder,
      });
      setPayoutAmount('');
      await loadData();
      setNotice({
        type: 'success',
        text: `Pengajuan penarikan ${formatIdr(amount)} berhasil dikirim dan sedang menunggu review admin.`,
      });
    } catch (err) {
      setNotice({ type: 'error', text: err instanceof Error ? err.message : 'Gagal mengajukan penarikan dana.' });
    } finally {
      setRequestingPayout(false);
    }
  };

  if (loading) {
    return (
      <div className="py-20 text-center text-sm text-[#756B61]">
        Memuat data program afiliasi Anda...
      </div>
    );
  }

  // ==================== ONBOARDING ====================
  if (!profile) {
    return (
      <div className="space-y-6 max-w-4xl">
        <div>
          <h1 className="font-serif text-2xl sm:text-3xl font-semibold text-[#24201C]">
            Program Afiliasi Bagi Hasil {AFFILIATE_DEFAULT_RATE}%
          </h1>
          <p className="text-sm text-[#756B61] mt-1">
            Ajak calon pengantin, WO, atau rekan menggunakan e-Moment dan nikmati komisi {AFFILIATE_DEFAULT_RATE}% dari setiap pembayaran langganan yang terverifikasi.
          </p>
        </div>

        {notice && (
          <div
            className={`px-4 py-3 rounded-xl text-xs border ${
              notice.type === 'error'
                ? 'bg-red-50 border-red-200 text-red-800'
                : 'bg-emerald-50 border-emerald-200 text-emerald-800'
            }`}
          >
            {notice.text}
          </div>
        )}

        {/* 3 Step Explainer */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {[
            {
              step: '01',
              icon: Link2,
              title: 'Daftar & Ambil Link',
              desc: 'Aktifkan akun mitra gratis dan pilih kode referral unik milik Anda sendiri.',
            },
            {
              step: '02',
              icon: Share2,
              title: 'Bagikan ke Calon Klien',
              desc: 'Sebarkan tautan via WhatsApp, Instagram, TikTok, atau langsung ke klien WO Anda.',
            },
            {
              step: '03',
              icon: Wallet,
              title: `Terima Komisi ${AFFILIATE_DEFAULT_RATE}%`,
              desc: `Setiap upgrade terverifikasi otomatis masuk ke saldo komisi Anda (minimal tarik ${formatIdr(AFFILIATE_MIN_PAYOUT_IDR)}).`,
            },
          ].map((item) => {
            const Icon = item.icon;
            return (
              <div
                key={item.step}
                className="bg-[#FFFDF9] border border-[#EAE1D3] rounded-2xl p-5 space-y-2.5"
              >
                <div className="flex items-center justify-between">
                  <div className="w-9 h-9 rounded-xl bg-[#FAF3E6] border border-[#E6D6BC] flex items-center justify-center text-[#A67C3D]">
                    <Icon className="w-4 h-4" />
                  </div>
                  <span className="font-mono text-xs text-[#A67C3D] font-semibold">{item.step}</span>
                </div>
                <h2 className="font-serif text-base font-semibold text-[#24201C]">{item.title}</h2>
                <p className="text-xs text-[#6B6156] leading-relaxed">{item.desc}</p>
              </div>
            );
          })}
        </div>

        {/* Registration Form */}
        <form
          onSubmit={handleRegister}
          className="bg-[#FFFDF9] border border-[#DFC9A4] rounded-2xl p-6 space-y-5"
        >
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-[#1E1B18] text-[#DFBA74] flex items-center justify-center shrink-0">
              <Handshake className="w-5 h-5" />
            </div>
            <div>
              <h2 className="font-serif text-lg font-semibold text-[#24201C]">
                Aktifkan Akun Mitra Afiliasi
              </h2>
              <p className="text-xs text-[#756B61]">
                Gratis tanpa biaya pendaftaran · Komisi otomatis tercatat {AFFILIATE_DEFAULT_RATE}%
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
            <div>
              <label className="block font-medium text-[#595047] mb-1">
                Kode Referral Unik *
              </label>
              <input
                type="text"
                required
                minLength={4}
                maxLength={24}
                value={regCode}
                onChange={(e) => setRegCode(normalizeReferralCode(e.target.value))}
                placeholder="cth. RIZKYWO"
                className="w-full px-3.5 py-2.5 rounded-xl border border-[#E4D9C7] bg-white font-mono uppercase"
              />
              <p className="text-[11px] text-[#8C8073] mt-1">
                Link Anda: <span className="font-mono">https://{baseHost}/?ref={regCode || 'KODE'}</span>
              </p>
            </div>
            <div>
              <label className="block font-medium text-[#595047] mb-1">
                Nama Mitra / Brand WO *
              </label>
              <input
                type="text"
                required
                maxLength={120}
                value={regName}
                onChange={(e) => setRegName(e.target.value)}
                placeholder="cth. Rizky Wedding Organizer"
                className="w-full px-3.5 py-2.5 rounded-xl border border-[#E4D9C7] bg-white"
              />
            </div>
            <div>
              <label className="block font-medium text-[#595047] mb-1">Nomor WhatsApp</label>
              <input
                type="text"
                maxLength={30}
                value={regWa}
                onChange={(e) => setRegWa(e.target.value)}
                placeholder="cth. 081234567890"
                className="w-full px-3.5 py-2.5 rounded-xl border border-[#E4D9C7] bg-white"
              />
            </div>
            <div>
              <label className="block font-medium text-[#595047] mb-1">Nama Bank / E-Wallet</label>
              <input
                type="text"
                maxLength={60}
                value={regBank}
                onChange={(e) => setRegBank(e.target.value)}
                placeholder="cth. BCA / Mandiri / DANA"
                className="w-full px-3.5 py-2.5 rounded-xl border border-[#E4D9C7] bg-white"
              />
            </div>
            <div>
              <label className="block font-medium text-[#595047] mb-1">Nomor Rekening</label>
              <input
                type="text"
                maxLength={50}
                value={regAccNum}
                onChange={(e) => setRegAccNum(e.target.value)}
                placeholder="Opsional, bisa diisi nanti"
                className="w-full px-3.5 py-2.5 rounded-xl border border-[#E4D9C7] bg-white"
              />
            </div>
            <div>
              <label className="block font-medium text-[#595047] mb-1">Nama Pemilik Rekening</label>
              <input
                type="text"
                maxLength={120}
                value={regAccHolder}
                onChange={(e) => setRegAccHolder(e.target.value)}
                placeholder="Sesuai buku tabungan / akun"
                className="w-full px-3.5 py-2.5 rounded-xl border border-[#E4D9C7] bg-white"
              />
            </div>
          </div>

          <button
            type="submit"
            disabled={regBusy}
            className="px-6 py-2.5 rounded-xl bg-[#B8894A] hover:bg-[#A1753A] text-white text-xs font-semibold transition-colors"
          >
            {regBusy ? 'Mengaktifkan Akun...' : `Aktifkan Akun Afiliasi (${AFFILIATE_DEFAULT_RATE}%)`}
          </button>
        </form>
      </div>
    );
  }

  // ==================== ACTIVE DASHBOARD ====================
  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="font-serif text-2xl sm:text-3xl font-semibold text-[#24201C]">
            Dasbor Afiliasi
          </h1>
          <p className="text-sm text-[#756B61] mt-1">
            Skema bagi hasil aktif:{' '}
            <strong className="text-[#A67C3D]">{profile.commissionRatePercent}% per transaksi terverifikasi</strong> · Status:{' '}
            <strong className={profile.status === 'active' ? 'text-[#1F7A4D]' : 'text-red-700'}>
              {profile.status === 'active' ? 'Aktif' : 'Ditangguhkan'}
            </strong>
          </p>
        </div>
      </div>

      {notice && (
        <div
          className={`px-4 py-3 rounded-xl text-xs border ${
            notice.type === 'error'
              ? 'bg-red-50 border-red-200 text-red-800'
              : 'bg-emerald-50 border-emerald-200 text-emerald-800'
          }`}
        >
          {notice.text}
        </div>
      )}

      {/* Referral Link Box */}
      <div className="bg-[#1E1B18] text-[#EAE2D6] rounded-2xl p-5 sm:p-6 border border-[#3E352B] flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div className="min-w-0 space-y-1">
          <p className="text-[11px] uppercase tracking-wider text-[#DFBA74] font-semibold">
            Link Referral Unik Anda · Kode {profile.referralCode}
          </p>
          <p className="font-mono text-sm sm:text-base text-white break-all">{shareLink}</p>
          <p className="text-xs text-[#A89E92]">
            Setiap pengunjung yang mendaftar &amp; melakukan upgrade paket lewat tautan ini otomatis tercatat untuk Anda.
          </p>
        </div>
        <div className="flex flex-wrap gap-2.5 shrink-0">
          <button
            type="button"
            onClick={handleCopyLink}
            className="px-4 py-2.5 rounded-xl bg-[#DFBA74] hover:bg-[#CFA75E] text-[#1E1B18] text-xs font-semibold inline-flex items-center gap-1.5 transition-colors"
          >
            {copied ? <Check className="w-4 h-4" /> : <Copy className="w-4 h-4" />}
            <span>{copied ? 'Tersalin!' : 'Salin Link'}</span>
          </button>
          <button
            type="button"
            onClick={handleShareWhatsapp}
            className="px-4 py-2.5 rounded-xl bg-[#2D2721] hover:bg-[#3A322A] border border-[#493E32] text-[#F7EFE2] text-xs font-semibold inline-flex items-center gap-1.5 transition-colors"
          >
            <Share2 className="w-4 h-4 text-[#DFBA74]" />
            <span>Bagikan WhatsApp</span>
          </button>
        </div>
      </div>

      {/* KPI Strip */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-[#FFFDF9] border border-[#EAE1D3] rounded-2xl p-4 space-y-1">
          <div className="flex items-center justify-between text-[#756B61]">
            <span className="text-xs">Total Klik Link</span>
            <MousePointerClick className="w-4 h-4 text-[#A67C3D]" />
          </div>
          <p className="text-2xl font-semibold tabular-nums text-[#24201C]">
            {(codeDoc?.clicksCount || 0).toLocaleString('id-ID')}
          </p>
        </div>
        <div className="bg-[#FFFDF9] border border-[#EAE1D3] rounded-2xl p-4 space-y-1">
          <div className="flex items-center justify-between text-[#756B61]">
            <span className="text-xs">Transaksi Berhasil</span>
            <TrendingUp className="w-4 h-4 text-[#1F7A4D]" />
          </div>
          <p className="text-2xl font-semibold tabular-nums text-[#24201C]">{successfulReferrals}</p>
        </div>
        <div className="bg-[#FFFDF9] border border-[#DFC9A4] rounded-2xl p-4 space-y-1">
          <div className="flex items-center justify-between text-[#756B61]">
            <span className="text-xs">Saldo Siap Tarik</span>
            <Wallet className="w-4 h-4 text-[#A67C3D]" />
          </div>
          <p className="text-2xl font-semibold tabular-nums text-[#1F7A4D]">
            {formatIdr(balances.availableBalance)}
          </p>
        </div>
        <div className="bg-[#FFFDF9] border border-[#EAE1D3] rounded-2xl p-4 space-y-1">
          <div className="flex items-center justify-between text-[#756B61]">
            <span className="text-xs">Total Sudah Dibayar</span>
            <Landmark className="w-4 h-4 text-[#595047]" />
          </div>
          <p className="text-2xl font-semibold tabular-nums text-[#24201C]">
            {formatIdr(balances.paidPayout)}
          </p>
          {balances.pendingPayout > 0 && (
            <p className="text-[11px] text-[#B47818]">
              Diproses: {formatIdr(balances.pendingPayout)}
            </p>
          )}
        </div>
      </div>

      {/* 5 Ready-to-Post Promo Banner Kits (Personalized with Referral Code) */}
      <PromoBannerKitGallery
        title="Kit Banner Iklan Promosi (5 Kit)"
        subtitle="Pilih ukuran 1:1 Feed, 9:16 Story, atau 16:9 Wide. Kode referral pribadi Anda otomatis terpasang pada banner PNG dan caption siap salin."
        kits={AFFILIATE_PROMO_KITS}
        host={baseHost}
        referralCode={profile.referralCode}
      />

      {/* Payout Request + Bank Settings */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        <form
          onSubmit={handleRequestPayout}
          className="lg:col-span-5 bg-[#FFFDF9] border border-[#EAE1D3] rounded-2xl p-5 space-y-4 text-xs"
        >
          <div>
            <h2 className="font-serif text-lg font-semibold text-[#24201C]">Ajukan Penarikan Dana</h2>
            <p className="text-[#756B61] mt-0.5">
              Minimal penarikan {formatIdr(AFFILIATE_MIN_PAYOUT_IDR)}. Saldo tersedia:{' '}
              <strong className="text-[#1F7A4D]">{formatIdr(balances.availableBalance)}</strong>
            </p>
          </div>
          <div>
            <label className="block font-medium text-[#595047] mb-1">Nominal Penarikan (IDR)</label>
            <input
              type="number"
              min={AFFILIATE_MIN_PAYOUT_IDR}
              step={1000}
              required
              value={payoutAmount}
              onChange={(e) => setPayoutAmount(e.target.value)}
              placeholder={`Min. ${AFFILIATE_MIN_PAYOUT_IDR}`}
              className="w-full px-3.5 py-2.5 rounded-xl border border-[#E4D9C7] bg-white font-mono"
            />
          </div>
          <div className="p-3 rounded-xl bg-[#FAF7F2] border border-[#EFE7DA] space-y-0.5">
            <p className="font-medium text-[#24201C]">Tujuan Transfer:</p>
            <p className="text-[#595047]">
              {editBank && editAccNum
                ? `${editBank} · ${editAccNum} a.n. ${editAccHolder || editName}`
                : 'Belum dilengkapi — silakan isi formulir rekening di samping.'}
            </p>
          </div>
          <button
            type="submit"
            disabled={requestingPayout || profile.status !== 'active' || balances.availableBalance < AFFILIATE_MIN_PAYOUT_IDR}
            className="w-full py-2.5 rounded-xl bg-[#B8894A] hover:bg-[#A1753A] disabled:opacity-50 text-white font-semibold transition-colors"
          >
            {requestingPayout ? 'Mengirim Pengajuan...' : 'Ajukan Penarikan Komisi'}
          </button>
        </form>

        <form
          onSubmit={handleSaveBank}
          className="lg:col-span-7 bg-[#FFFDF9] border border-[#EAE1D3] rounded-2xl p-5 space-y-4 text-xs"
        >
          <div>
            <h2 className="font-serif text-lg font-semibold text-[#24201C]">Profil Mitra &amp; Rekening Pencairan</h2>
            <p className="text-[#756B61] mt-0.5">
              Data rekening bersifat pribadi dan hanya dapat dilihat oleh Anda dan Super Admin untuk keperluan transfer komisi.
            </p>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            <div>
              <label className="block font-medium text-[#595047] mb-1">Nama Mitra / Brand</label>
              <input
                type="text"
                required
                maxLength={120}
                value={editName}
                onChange={(e) => setEditName(e.target.value)}
                className="w-full px-3 py-2 rounded-xl border border-[#E4D9C7] bg-white"
              />
            </div>
            <div>
              <label className="block font-medium text-[#595047] mb-1">Nomor WhatsApp</label>
              <input
                type="text"
                maxLength={30}
                value={editWa}
                onChange={(e) => setEditWa(e.target.value)}
                placeholder="0812xxxxxxxx"
                className="w-full px-3 py-2 rounded-xl border border-[#E4D9C7] bg-white"
              />
            </div>
            <div>
              <label className="block font-medium text-[#595047] mb-1">Nama Bank / E-Wallet</label>
              <input
                type="text"
                maxLength={60}
                value={editBank}
                onChange={(e) => setEditBank(e.target.value)}
                placeholder="BCA / Mandiri / BRI / DANA"
                className="w-full px-3 py-2 rounded-xl border border-[#E4D9C7] bg-white"
              />
            </div>
            <div>
              <label className="block font-medium text-[#595047] mb-1">Nomor Rekening</label>
              <input
                type="text"
                maxLength={50}
                value={editAccNum}
                onChange={(e) => setEditAccNum(e.target.value)}
                className="w-full px-3 py-2 rounded-xl border border-[#E4D9C7] bg-white font-mono"
              />
            </div>
            <div className="sm:col-span-2">
              <label className="block font-medium text-[#595047] mb-1">Nama Pemilik Rekening</label>
              <input
                type="text"
                maxLength={120}
                value={editAccHolder}
                onChange={(e) => setEditAccHolder(e.target.value)}
                className="w-full px-3 py-2 rounded-xl border border-[#E4D9C7] bg-white"
              />
            </div>
          </div>
          <button
            type="submit"
            disabled={savingBank}
            className="px-5 py-2 rounded-xl bg-[#1E1B18] hover:bg-[#322D28] text-white font-semibold transition-colors"
          >
            {savingBank ? 'Menyimpan...' : 'Simpan Data Rekening'}
          </button>
        </form>
      </div>

      {/* Commission History */}
      <div className="bg-[#FFFDF9] border border-[#EAE1D3] rounded-2xl overflow-hidden">
        <div className="px-5 py-4 border-b border-[#EFE7DA] flex items-center justify-between gap-2">
          <h3 className="font-serif text-base font-semibold text-[#24201C]">
            Riwayat Komisi ({profile.commissionRatePercent}%)
          </h3>
          <span className="text-xs text-[#756B61]">
            Total tercatat: <strong className="text-[#24201C]">{formatIdr(balances.totalEarned)}</strong>
          </span>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="bg-[#FAF7F2] text-[#756B61] border-b border-[#EFE7DA]">
                <th className="py-3 px-4 font-medium">Tanggal</th>
                <th className="py-3 px-4 font-medium">Pelanggan &amp; Paket</th>
                <th className="py-3 px-4 font-medium text-right">Nilai Transaksi</th>
                <th className="py-3 px-4 font-medium text-right">Komisi Anda</th>
                <th className="py-3 px-4 font-medium">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#F0E8DC]">
              {commissions.length === 0 ? (
                <tr>
                  <td colSpan={5} className="py-8 text-center text-[#756B61]">
                    Belum ada komisi tercatat. Bagikan link referral Anda untuk mulai menghasilkan komisi {profile.commissionRatePercent}%.
                  </td>
                </tr>
              ) : (
                commissions.map((c) => (
                  <tr key={c.id}>
                    <td className="py-3 px-4 text-[#756B61] whitespace-nowrap">{formatDateValue(c.createdAt)}</td>
                    <td className="py-3 px-4">
                      <p className="font-medium text-[#24201C]">{c.buyerLabel}</p>
                      <p className="text-[11px] uppercase text-[#8C8073]">Paket {c.planTier}</p>
                    </td>
                    <td className="py-3 px-4 text-right font-mono tabular-nums">{formatIdr(c.grossAmountIdr)}</td>
                    <td className="py-3 px-4 text-right font-mono font-semibold text-[#1F7A4D] tabular-nums">
                      {formatIdr(c.commissionAmountIdr)} ({c.commissionRatePercent}%)
                    </td>
                    <td className="py-3 px-4">
                      <span
                        className={`font-medium ${
                          c.status === 'cancelled'
                            ? 'text-red-700'
                            : c.status === 'paid'
                              ? 'text-[#1F7A4D]'
                              : 'text-[#A67C3D]'
                        }`}
                      >
                        {COMM_STATUS_LABEL[c.status]}
                      </span>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Payout History */}
      <div className="bg-[#FFFDF9] border border-[#EAE1D3] rounded-2xl overflow-hidden">
        <div className="px-5 py-4 border-b border-[#EFE7DA]">
          <h3 className="font-serif text-base font-semibold text-[#24201C]">Riwayat Penarikan Dana</h3>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="bg-[#FAF7F2] text-[#756B61] border-b border-[#EFE7DA]">
                <th className="py-3 px-4 font-medium">Tanggal</th>
                <th className="py-3 px-4 font-medium">Rekening Tujuan</th>
                <th className="py-3 px-4 font-medium text-right">Nominal</th>
                <th className="py-3 px-4 font-medium">Status</th>
                <th className="py-3 px-4 font-medium">Catatan / Referensi</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#F0E8DC]">
              {payouts.length === 0 ? (
                <tr>
                  <td colSpan={5} className="py-8 text-center text-[#756B61]">
                    Belum ada riwayat pengajuan penarikan dana.
                  </td>
                </tr>
              ) : (
                payouts.map((p) => (
                  <tr key={p.id}>
                    <td className="py-3 px-4 text-[#756B61] whitespace-nowrap">{formatDateValue(p.createdAt)}</td>
                    <td className="py-3 px-4">
                      <p className="font-medium text-[#24201C]">{p.bankName} · {p.bankAccountNumber}</p>
                      <p className="text-[11px] text-[#8C8073]">a.n. {p.bankAccountHolder}</p>
                    </td>
                    <td className="py-3 px-4 text-right font-mono font-semibold tabular-nums">{formatIdr(p.amountIdr)}</td>
                    <td className="py-3 px-4">
                      <span
                        className={`font-medium ${
                          p.status === 'paid'
                            ? 'text-[#1F7A4D]'
                            : p.status === 'rejected'
                              ? 'text-red-700'
                              : 'text-[#B47818]'
                        }`}
                      >
                        {PAYOUT_STATUS_LABEL[p.status]}
                      </span>
                    </td>
                    <td className="py-3 px-4 text-[#6B6156]">
                      {p.proofReference || p.adminNote || '—'}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};
