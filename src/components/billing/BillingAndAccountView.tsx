import React, { useEffect, useState } from 'react';
import {
  Check,
  CreditCard,
  Crown,
  HelpCircle,
  LogOut,
  Send,
  ShieldCheck,
  Tag,
} from 'lucide-react';
import {
  CouponDoc,
  PaymentDoc,
  PlatformSettingDoc,
  SubscriptionPlanDoc,
  SupportTicketDoc,
  UserProfile,
} from '../../types';
import { formatIdr } from '../../services/apiClient';
import {
  createPendingPayment,
  createSupportTicket,
  fetchActiveCoupons,
  fetchUserPayments,
  fetchUserTickets,
  lookupAffiliateCode,
  updateOwnUserProfile,
} from '../../services/firestoreService';
import { getStoredReferral, normalizeReferralCode } from '../../lib/affiliate';

// ==================== SUBSCRIPTION & BILLING ====================

const STATUS_LABEL_ID: Record<string, string> = {
  active: 'Aktif',
  trial: 'Uji Coba',
  expired: 'Kedaluwarsa',
  suspended: 'Ditangguhkan',
  pending: 'Menunggu Verifikasi',
  verified: 'Terverifikasi',
  rejected: 'Ditolak',
  open: 'Terbuka',
  in_progress: 'Diproses',
  resolved: 'Selesai',
};

const ROLE_LABEL_ID: Record<string, string> = {
  super_admin: 'Super Admin',
  admin: 'Admin',
  customer: 'Pelanggan',
};

const METHOD_LABEL_ID: Record<string, string> = {
  bank_transfer: 'Transfer Bank',
  qris: 'QRIS',
  gateway: 'Payment Gateway',
};

export const SubscriptionBillingView: React.FC<{
  user: UserProfile;
  plans: SubscriptionPlanDoc[];
  platformSettings: PlatformSettingDoc;
}> = ({ user, plans, platformSettings }) => {
  const [selectedPlan, setSelectedPlan] = useState<SubscriptionPlanDoc | null>(null);
  const [method, setMethod] = useState<'bank_transfer' | 'qris' | 'gateway'>('bank_transfer');
  const [couponInput, setCouponInput] = useState('');
  const [appliedCoupon, setAppliedCoupon] = useState<CouponDoc | null>(null);
  const [referralInput, setReferralInput] = useState('');
  const [appliedRef, setAppliedRef] = useState<{
    code: string;
    affiliateUid: string;
    displayName?: string;
  } | null>(null);
  const [refChecking, setRefChecking] = useState(false);
  const [referenceNote, setReferenceNote] = useState('');
  const [coupons, setCoupons] = useState<CouponDoc[]>([]);
  const [payments, setPayments] = useState<PaymentDoc[]>([]);
  const [submitting, setSubmitting] = useState(false);
  const [notice, setNotice] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  const loadBilling = async () => {
    const [p, c] = await Promise.all([fetchUserPayments(user.uid), fetchActiveCoupons()]);
    setPayments(p);
    setCoupons(c);
  };

  useEffect(() => {
    loadBilling().catch(() => {});
  }, [user.uid]);

  useEffect(() => {
    if (user.referredByCode && user.referredByUid && user.referredByUid !== user.uid) {
      setAppliedRef({ code: user.referredByCode, affiliateUid: user.referredByUid });
      setReferralInput(user.referredByCode);
      return;
    }
    const stored = getStoredReferral();
    if (stored && stored.affiliateUid !== user.uid) {
      setAppliedRef({
        code: stored.code,
        affiliateUid: stored.affiliateUid,
        displayName: stored.displayName,
      });
      setReferralInput(stored.code);
    }
  }, [user.uid, user.referredByCode, user.referredByUid]);

  const handleApplyCoupon = () => {
    const code = couponInput.trim().toUpperCase();
    const match = coupons.find((c) => c.code.toUpperCase() === code && c.isActive && c.usedCount < c.maxUses);
    if (!match) {
      setAppliedCoupon(null);
      setNotice({ type: 'error', text: 'Kode kupon tidak valid atau sudah kedaluwarsa.' });
      return;
    }
    setAppliedCoupon(match);
    setNotice({ type: 'success', text: `Kupon ${match.code} berhasil diterapkan (diskon ${match.discountPercent}%).` });
  };

  const handleApplyReferral = async () => {
    const clean = normalizeReferralCode(referralInput);
    if (!clean) {
      setAppliedRef(null);
      return;
    }
    setRefChecking(true);
    setNotice(null);
    try {
      const info = await lookupAffiliateCode(clean);
      if (!info || !info.isActive) {
        setAppliedRef(null);
        setNotice({ type: 'error', text: `Kode referral "${clean}" tidak ditemukan atau tidak aktif.` });
        return;
      }
      if (info.affiliateUid === user.uid) {
        setAppliedRef(null);
        setNotice({ type: 'error', text: 'Anda tidak dapat menggunakan kode referral milik sendiri.' });
        return;
      }
      setAppliedRef({
        code: info.code,
        affiliateUid: info.affiliateUid,
        displayName: info.displayName,
      });
      setNotice({
        type: 'success',
        text: `Kode referral ${info.code} (${info.displayName}) berhasil diterapkan.`,
      });
    } finally {
      setRefChecking(false);
    }
  };

  const finalAmount = selectedPlan
    ? Math.max(
        0,
        Math.round(
          selectedPlan.priceIdr * (1 - (appliedCoupon ? appliedCoupon.discountPercent / 100 : 0))
        )
      )
    : 0;

  const handleCheckoutSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedPlan) return;
    setSubmitting(true);
    setNotice(null);
    try {
      await createPendingPayment({
        userId: user.uid,
        userEmail: user.email,
        planId: selectedPlan.id,
        targetTier: selectedPlan.tier,
        method,
        amountIdr: finalAmount,
        couponCode: appliedCoupon?.code || '',
        referralCode: appliedRef?.code || '',
        referredByUid: appliedRef?.affiliateUid || '',
        referenceNote: referenceNote.trim() || `Dikirim via ${METHOD_LABEL_ID[method] || method}`,
      });
      await loadBilling();
      setSelectedPlan(null);
      setReferenceNote('');
      setAppliedCoupon(null);
      setCouponInput('');
      setNotice({
        type: 'success',
        text: 'Permintaan pembayaran telah dicatat dengan status MENUNGGU VERIFIKASI. Paket Anda akan otomatis aktif setelah diverifikasi oleh administrator.',
      });
    } catch (err) {
      setNotice({ type: 'error', text: err instanceof Error ? err.message : 'Gagal mengirim permintaan pembayaran.' });
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-serif text-2xl sm:text-3xl font-semibold text-[#24201C]">
          Langganan &amp; Tagihan
        </h1>
        <p className="text-sm text-[#756B61] mt-1">
          Paket saat ini: <strong className="uppercase text-[#A67C3D]">{user.subscriptionTier}</strong> · Status:{' '}
          <strong>{STATUS_LABEL_ID[user.subscriptionStatus] || user.subscriptionStatus}</strong>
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

      {/* Plan Cards */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
        {plans.map((plan) => {
          const isCurrent = user.subscriptionTier === plan.tier;
          return (
            <div
              key={plan.id}
              className={`bg-[#FFFDF9] border rounded-2xl p-6 flex flex-col justify-between ${
                plan.tier === 'premium' ? 'border-[#C69C5D] ring-2 ring-[#C69C5D]/15' : 'border-[#EAE1D3]'
              }`}
            >
              <div>
                <div className="flex items-center justify-between gap-2 mb-2">
                  <span className="text-xs font-semibold uppercase text-[#A67C3D]">{plan.tier}</span>
                  {isCurrent && <span className="text-xs font-medium text-[#1F7A4D]">Paket Aktif</span>}
                </div>
                <h2 className="font-serif text-xl font-semibold text-[#24201C]">{plan.name}</h2>
                <p className="text-xs text-[#756B61] mt-1">{plan.tagline}</p>

                <div className="my-5 pb-5 border-b border-[#EFE7DA]">
                  <span className="text-3xl font-semibold text-[#24201C] tabular-nums">
                    {plan.priceIdr === 0 ? 'Gratis' : formatIdr(plan.priceIdr)}
                  </span>
                  {plan.priceIdr > 0 && (
                    <span className="text-xs text-[#8C8073] ml-1.5">/ {plan.durationDays} hari</span>
                  )}
                </div>

                <ul className="space-y-2.5 text-xs text-[#4C443C] mb-6">
                  <li className="flex items-center gap-2">
                    <Check className="w-4 h-4 text-[#2F7D57] shrink-0" />
                    <span>Hingga {plan.maxInvitations} proyek undangan pernikahan</span>
                  </li>
                  <li className="flex items-center gap-2">
                    <Check className="w-4 h-4 text-[#2F7D57] shrink-0" />
                    <span>Hingga {plan.maxGuestsPerInvitation.toLocaleString('id-ID')} tamu per undangan</span>
                  </li>
                  {(plan.features || []).map((f, idx) => (
                    <li key={idx} className="flex items-center gap-2">
                      <Check className="w-4 h-4 text-[#2F7D57] shrink-0" />
                      <span>{f}</span>
                    </li>
                  ))}
                </ul>
              </div>

              <button
                type="button"
                disabled={isCurrent || plan.tier === 'free'}
                onClick={() => setSelectedPlan(plan)}
                className={`w-full py-2.5 px-4 rounded-xl text-xs font-semibold inline-flex items-center justify-center gap-2 transition-colors ${
                  isCurrent
                    ? 'bg-[#F4EFE6] text-[#8C8073] cursor-default'
                    : plan.tier === 'premium'
                      ? 'bg-[#B8894A] hover:bg-[#A1753A] text-white'
                      : 'bg-[#1E1B18] hover:bg-[#322D28] text-white'
                }`}
              >
                <Crown className="w-4 h-4" />
                <span>{isCurrent ? 'Paket Saat Ini' : plan.tier === 'free' ? 'Termasuk' : `Upgrade ke ${plan.name}`}</span>
              </button>
            </div>
          );
        })}
      </div>

      {/* Payment Checkout Drawer / Card */}
      {selectedPlan && (
        <form
          onSubmit={handleCheckoutSubmit}
          className="bg-[#FFFDF9] border border-[#DFC9A4] rounded-2xl p-6 space-y-4"
        >
          <div className="flex items-center justify-between">
            <h3 className="font-serif text-lg font-semibold text-[#24201C] flex items-center gap-2">
              <CreditCard className="w-5 h-5 text-[#A67C3D]" /> Permintaan Upgrade: {selectedPlan.name}
            </h3>
            <button
              type="button"
              onClick={() => setSelectedPlan(null)}
              className="text-xs text-[#756B61] hover:text-[#24201C]"
            >
              Batal
            </button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-3 text-xs">
            {(
              [
                { id: 'bank_transfer', label: 'Transfer Bank Manual', desc: 'Verifikasi transfer BCA / Mandiri' },
                { id: 'qris', label: 'QRIS Indonesia', desc: 'Pindai QRIS & kirim bukti referensi' },
                { id: 'gateway', label: 'Payment Gateway (Siap Integrasi)', desc: 'Integrasi Midtrans / Xendit' },
              ] as const
            ).map((m) => (
              <button
                key={m.id}
                type="button"
                onClick={() => setMethod(m.id)}
                className={`p-3.5 rounded-xl border text-left transition-colors ${
                  method === m.id ? 'border-[#B8894A] bg-[#FAF3E6]' : 'border-[#EAE1D3] bg-white'
                }`}
              >
                <p className="font-semibold text-[#24201C]">{m.label}</p>
                <p className="text-[11px] text-[#756B61] mt-0.5">{m.desc}</p>
              </button>
            ))}
          </div>

          <div className="p-4 rounded-xl bg-[#FAF7F2] border border-[#EAE1D3] text-xs space-y-1">
            <p className="font-semibold text-[#24201C]">Instruksi Pembayaran Resmi</p>
            <p className="text-[#595047]">{platformSettings.bankTransferInfo}</p>
            <p className="text-[#8C8073]">
              Verifikasi pembayaran dilakukan oleh tim kami melalui Panel Super Admin — pesanan berstatus Menunggu Verifikasi hingga disetujui.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-xs">
            <div>
              <label className="block font-medium text-[#595047] mb-1">Kode Promo / Kupon</label>
              <div className="flex gap-2">
                <input
                  type="text"
                  value={couponInput}
                  onChange={(e) => setCouponInput(e.target.value)}
                  placeholder="Masukkan kode kupon"
                  className="flex-1 min-w-0 px-3 py-2 rounded-xl border border-[#E4D9C7] bg-white uppercase"
                />
                <button
                  type="button"
                  onClick={handleApplyCoupon}
                  className="px-3 py-2 rounded-xl border border-[#E4D9C7] bg-white font-medium inline-flex items-center gap-1 shrink-0"
                >
                  <Tag className="w-3.5 h-3.5" /> Pakai
                </button>
              </div>
            </div>
            <div>
              <label className="block font-medium text-[#595047] mb-1">Kode Referral Mitra (Opsional)</label>
              <div className="flex gap-2">
                <input
                  type="text"
                  value={referralInput}
                  onChange={(e) => setReferralInput(e.target.value.toUpperCase())}
                  placeholder="cth. RIZKY8F2A"
                  className="flex-1 min-w-0 px-3 py-2 rounded-xl border border-[#E4D9C7] bg-white uppercase"
                />
                <button
                  type="button"
                  disabled={refChecking}
                  onClick={handleApplyReferral}
                  className="px-3 py-2 rounded-xl border border-[#E4D9C7] bg-white font-medium shrink-0"
                >
                  {refChecking ? '...' : 'Cek'}
                </button>
              </div>
              {appliedRef && (
                <p className="text-[11px] text-[#1F7A4D] mt-1">
                  Direferensikan oleh {appliedRef.displayName || appliedRef.code} ({appliedRef.code})
                </p>
              )}
            </div>
            <div>
              <label className="block font-medium text-[#595047] mb-1">Referensi Transfer / Nama Pengirim</label>
              <input
                type="text"
                required
                value={referenceNote}
                onChange={(e) => setReferenceNote(e.target.value)}
                placeholder="cth. Transfer BCA a.n. Rizky Pratama #8821"
                className="w-full px-3 py-2 rounded-xl border border-[#E4D9C7] bg-white"
              />
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-4 pt-3 border-t border-[#EFE7DA]">
            <div>
              <p className="text-xs text-[#756B61]">Total Pembayaran</p>
              <p className="text-2xl font-semibold text-[#24201C] tabular-nums">{formatIdr(finalAmount)}</p>
            </div>
            <button
              type="submit"
              disabled={submitting}
              className="px-6 py-2.5 rounded-xl bg-[#B8894A] hover:bg-[#A1753A] text-white text-xs font-semibold"
            >
              {submitting ? 'Mengirim Pesanan...' : 'Kirim Pembayaran untuk Verifikasi'}
            </button>
          </div>
        </form>
      )}

      {/* Payment History Table */}
      <div className="bg-[#FFFDF9] border border-[#EAE1D3] rounded-2xl overflow-hidden">
        <div className="px-5 py-4 border-b border-[#EFE7DA]">
          <h3 className="font-serif text-base font-semibold text-[#24201C]">Riwayat Transaksi</h3>
        </div>
        <div className="divide-y divide-[#F0E8DC] text-xs">
          {payments.length === 0 ? (
            <div className="p-8 text-center text-[#756B61]">Belum ada riwayat transaksi tagihan.</div>
          ) : (
            payments.map((p) => (
              <div key={p.id} className="px-5 py-3.5 flex flex-wrap items-center justify-between gap-3">
                <div>
                  <p className="font-medium text-[#24201C]">
                    Upgrade ke {p.targetTier.toUpperCase()} · {METHOD_LABEL_ID[p.method] || p.method.replace('_', ' ')}
                  </p>
                  <p className="text-[11px] text-[#8C8073]">{p.referenceNote || p.id}</p>
                </div>
                <div className="text-right">
                  <p className="font-mono font-semibold tabular-nums">{formatIdr(p.amountIdr)}</p>
                  <p
                    className={`text-[11px] font-medium ${
                      p.status === 'verified'
                        ? 'text-[#1F7A4D]'
                        : p.status === 'pending'
                          ? 'text-[#B47818]'
                          : 'text-[#B9382C]'
                    }`}
                  >
                    {STATUS_LABEL_ID[p.status] || p.status}
                  </p>
                </div>
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
};

// ==================== SETTINGS ====================

export const AccountSettingsView: React.FC<{
  user: UserProfile;
  onProfileUpdated: (name: string) => void;
  onSignOut: () => void;
}> = ({ user, onProfileUpdated, onSignOut }) => {
  const [displayName, setDisplayName] = useState(user.displayName);
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setSaved(false);
    try {
      await updateOwnUserProfile(user.uid, { displayName: displayName.trim() });
      onProfileUpdated(displayName.trim());
      setSaved(true);
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="max-w-2xl space-y-6">
      <div>
        <h1 className="font-serif text-2xl sm:text-3xl font-semibold text-[#24201C]">Pengaturan Akun</h1>
        <p className="text-sm text-[#756B61] mt-1">Kelola identitas profil, status peran, dan sesi akun Anda.</p>
      </div>

      <form onSubmit={handleSave} className="bg-[#FFFDF9] border border-[#EAE1D3] rounded-2xl p-6 space-y-4 text-sm">
        <div>
          <label className="block text-xs font-medium text-[#595047] mb-1">Nama Tampilan</label>
          <input
            type="text"
            required
            value={displayName}
            onChange={(e) => setDisplayName(e.target.value)}
            className="w-full px-3.5 py-2.5 rounded-xl border border-[#E4D9C7] bg-white"
          />
        </div>
        <div>
          <label className="block text-xs font-medium text-[#595047] mb-1">Alamat Email</label>
          <input
            type="email"
            disabled
            value={user.email}
            className="w-full px-3.5 py-2.5 rounded-xl border border-[#EFE7DA] bg-[#FAF7F2] text-[#756B61]"
          />
        </div>
        <div className="grid grid-cols-2 gap-4 text-xs pt-2">
          <div className="p-3 rounded-xl bg-[#FAF7F2] border border-[#EFE7DA]">
            <p className="text-[#756B61]">Peran Akun</p>
            <p className="font-semibold text-[#24201C] mt-0.5">{ROLE_LABEL_ID[user.role] || user.role}</p>
          </div>
          <div className="p-3 rounded-xl bg-[#FAF7F2] border border-[#EFE7DA]">
            <p className="text-[#756B61]">Paket Langganan</p>
            <p className="font-semibold text-[#A67C3D] mt-0.5 uppercase">{user.subscriptionTier}</p>
          </div>
        </div>
        <div className="flex items-center justify-between pt-3">
          <button
            type="submit"
            disabled={saving}
            className="px-5 py-2.5 rounded-xl bg-[#1E1B18] text-white text-xs font-semibold hover:bg-[#322D28]"
          >
            {saving ? 'Menyimpan...' : saved ? 'Perubahan Tersimpan' : 'Simpan Profil'}
          </button>
          <button
            type="button"
            onClick={onSignOut}
            className="inline-flex items-center gap-1.5 text-xs font-medium text-red-700 hover:underline"
          >
            <LogOut className="w-3.5 h-3.5" /> Keluar
          </button>
        </div>
      </form>
    </div>
  );
};

// ==================== HELP CENTER ====================

export const HelpCenterView: React.FC<{ user: UserProfile }> = ({ user }) => {
  const [tickets, setTickets] = useState<SupportTicketDoc[]>([]);
  const [subject, setSubject] = useState('');
  const [message, setMessage] = useState('');
  const [busy, setBusy] = useState(false);

  const loadTickets = async () => {
    const list = await fetchUserTickets(user.uid);
    setTickets(list);
  };

  useEffect(() => {
    loadTickets().catch(() => {});
  }, [user.uid]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!subject.trim() || !message.trim()) return;
    setBusy(true);
    try {
      await createSupportTicket({
        userId: user.uid,
        userEmail: user.email,
        subject: subject.trim(),
        message: message.trim(),
      });
      setSubject('');
      setMessage('');
      await loadTickets();
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-serif text-2xl sm:text-3xl font-semibold text-[#24201C]">Pusat Bantuan &amp; Dukungan</h1>
        <p className="text-sm text-[#756B61] mt-1">Panduan menerbitkan undangan, mengirim link personal, serta bantuan langsung dari tim kami.</p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-6 space-y-3">
          {[
            {
              q: 'Bagaimana cara kerja link tamu personal (?to=...)?',
              a: 'Tambahkan ?to=Nama%20Tamu di akhir URL undangan yang sudah terbit (atau klik Salin / WhatsApp di menu Manajemen Tamu). Sampul pembuka akan otomatis menyapa nama tamu tersebut.',
            },
            {
              q: 'Jika saya mengganti template, apakah data pernikahan saya akan terhapus?',
              a: 'Tidak akan pernah. e-Moment menyimpan profil mempelai, jadwal acara, kisah cinta, galeri foto, dan rekening amplop digital secara terpisah dari konfigurasi template.',
            },
            {
              q: 'Bagaimana cara aktivasi upgrade lewat transfer bank manual atau QRIS?',
              a: 'Kirim pesanan upgrade beserta referensi transfer di menu Langganan & Tagihan. Tim kami akan memverifikasi di Panel Super Admin dan langsung mengaktifkan paket Anda.',
            },
          ].map((faq) => (
            <div key={faq.q} className="bg-[#FFFDF9] border border-[#EAE1D3] rounded-2xl p-5">
              <h3 className="font-medium text-sm text-[#24201C] flex items-center gap-2">
                <HelpCircle className="w-4 h-4 text-[#A67C3D] shrink-0" />
                <span>{faq.q}</span>
              </h3>
              <p className="text-xs text-[#6B6156] mt-2 leading-relaxed">{faq.a}</p>
            </div>
          ))}
        </div>

        <div className="lg:col-span-6 space-y-5">
          <form onSubmit={handleSubmit} className="bg-[#FFFDF9] border border-[#EAE1D3] rounded-2xl p-5 space-y-3.5">
            <h3 className="font-serif text-lg font-semibold text-[#24201C] flex items-center gap-2">
              <ShieldCheck className="w-5 h-5 text-[#A67C3D]" /> Hubungi Tim Bantuan
            </h3>
            <input
              type="text"
              required
              value={subject}
              onChange={(e) => setSubject(e.target.value)}
              placeholder="Subjek (cth. Bantuan pengaturan slug kustom)"
              className="w-full px-3.5 py-2.5 rounded-xl border border-[#E4D9C7] bg-white text-sm"
            />
            <textarea
              rows={4}
              required
              value={message}
              onChange={(e) => setMessage(e.target.value)}
              placeholder="Jelaskan kendala atau hal yang ingin kami bantu..."
              className="w-full px-3.5 py-2.5 rounded-xl border border-[#E4D9C7] bg-white text-sm"
            />
            <button
              type="submit"
              disabled={busy}
              className="px-5 py-2.5 rounded-xl bg-[#1E1B18] text-white text-xs font-semibold inline-flex items-center gap-2"
            >
              <Send className="w-3.5 h-3.5" /> {busy ? 'Mengirim...' : 'Kirim Tiket Bantuan'}
            </button>
          </form>

          {tickets.length > 0 && (
            <div className="bg-[#FFFDF9] border border-[#EAE1D3] rounded-2xl p-5 space-y-3">
              <h4 className="font-semibold text-sm text-[#24201C]">Tiket Terbaru Anda</h4>
              <div className="divide-y divide-[#F0E8DC] text-xs">
                {tickets.map((t) => (
                  <div key={t.id} className="py-3 space-y-1">
                    <div className="flex items-center justify-between">
                      <span className="font-medium text-[#24201C]">{t.subject}</span>
                      <span className="text-[#A67C3D]">{STATUS_LABEL_ID[t.status] || t.status}</span>
                    </div>
                    <p className="text-[#756B61]">{t.message}</p>
                    {t.adminReply && (
                      <p className="p-2.5 rounded-xl bg-[#FAF7F2] text-[#24201C] mt-1.5">
                        <strong>Balasan Admin:</strong> {t.adminReply}
                      </p>
                    )}
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
