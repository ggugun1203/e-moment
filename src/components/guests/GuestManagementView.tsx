import React, { useMemo, useRef, useState } from 'react';
import Papa from 'papaparse';
import {
  Check,
  Copy,
  Download,
  Plus,
  Search,
  Share2,
  Trash2,
  Upload,
} from 'lucide-react';
import {
  Cell,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
} from 'recharts';
import { GuestDoc, InvitationDoc, SubscriptionPlanDoc, UserProfile } from '../../types';
import {
  buildInvitationUrl,
  buildWhatsAppShareUrl,
  validateSubscriptionAction,
} from '../../services/apiClient';
import {
  createInvitationGuest,
  deleteInvitationGuest,
  updateInvitationGuest,
} from '../../services/firestoreService';
import { resolveEffectiveSubscription } from '../../lib/subscription';

interface GuestManagementViewProps {
  user: UserProfile;
  plans?: SubscriptionPlanDoc[];
  activeInvitation: InvitationDoc | null;
  guests: GuestDoc[];
  onRefreshGuests: () => Promise<void>;
  onUpgradeClick?: () => void;
}

const GUEST_CATEGORIES = [
  'Keluarga VIP',
  'Sahabat Dekat',
  'Rekan Kerja',
  'Tetangga',
  'Keluarga Pria',
  'Keluarga Wanita',
];

export const GuestManagementView: React.FC<GuestManagementViewProps> = ({
  user,
  plans,
  activeInvitation,
  guests,
  onRefreshGuests,
  onUpgradeClick,
}) => {
  const entitlement = useMemo(() => resolveEffectiveSubscription(user, plans), [user, plans]);
  const maxGuests = entitlement.limits.maxGuestsPerInvitation;
  const allowCsvTools = entitlement.limits.allowCsvTools;
  const remainingGuests = Math.max(0, maxGuests - guests.length);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<'all' | 'attending' | 'not_attending' | 'pending'>('all');
  const [categoryFilter, setCategoryFilter] = useState('all');
  const [showAdd, setShowAdd] = useState(false);

  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [category, setCategory] = useState('Keluarga VIP');
  const [attendeesCount, setAttendeesCount] = useState(2);
  const [notes, setNotes] = useState('');
  const [busy, setBusy] = useState(false);
  const [feedback, setFeedback] = useState<{ type: 'error' | 'success'; text: string } | null>(null);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return guests.filter((g) => {
      if (statusFilter !== 'all' && g.rsvpStatus !== statusFilter) return false;
      if (categoryFilter !== 'all' && g.category !== categoryFilter) return false;
      if (q && !`${g.name} ${g.phone || ''} ${g.category}`.toLowerCase().includes(q)) return false;
      return true;
    });
  }, [guests, search, statusFilter, categoryFilter]);

  const stats = useMemo(() => {
    const attending = guests.filter((g) => g.rsvpStatus === 'attending').length;
    const notAttending = guests.filter((g) => g.rsvpStatus === 'not_attending').length;
    const pending = guests.filter((g) => g.rsvpStatus === 'pending').length;
    const headcount = guests
      .filter((g) => g.rsvpStatus === 'attending')
      .reduce((acc, g) => acc + (g.attendeesCount || 1), 0);
    return { total: guests.length, attending, notAttending, pending, headcount };
  }, [guests]);

  const pieData = [
    { name: 'Hadir', value: stats.attending, color: '#2F7D57' },
    { name: 'Tidak Hadir', value: stats.notAttending, color: '#B9382C' },
    { name: 'Belum Konfirmasi', value: stats.pending, color: '#C69C5D' },
  ].filter((d) => d.value > 0);

  if (!activeInvitation) {
    return (
      <div className="bg-[#FFFDF9] border border-[#EAE1D3] rounded-2xl p-10 text-center">
        <p className="font-serif text-lg text-[#24201C]">Pilih undangan terlebih dahulu untuk mengelola daftar tamu.</p>
      </div>
    );
  }

  const handleAddGuest = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;
    setBusy(true);
    setFeedback(null);
    try {
      if (guests.length >= maxGuests) {
        setFeedback({
          type: 'error',
          text: `Kuota tamu paket ${entitlement.effectiveTier.toUpperCase()} telah penuh (${guests.length}/${maxGuests}). Upgrade paket untuk menambah kapasitas.`,
        });
        return;
      }
      const check = await validateSubscriptionAction({
        tier: entitlement.effectiveTier,
        action: 'add_guest',
        currentGuestCount: guests.length,
      }).catch(() => ({ allowed: true, reason: undefined }));
      if (!check.allowed && !entitlement.isAdmin && entitlement.plan.maxGuestsPerInvitation <= guests.length) {
        setFeedback({ type: 'error', text: check.reason || 'Kuota tamu untuk paket Anda telah tercapai.' });
        return;
      }

      await createInvitationGuest(activeInvitation.id, user.uid, {
        name: name.trim(),
        phone: phone.trim(),
        category,
        invitationStatus: 'not_sent',
        rsvpStatus: 'pending',
        attendeesCount,
        notes: notes.trim(),
      });
      setName('');
      setPhone('');
      setNotes('');
      setShowAdd(false);
      await onRefreshGuests();
      setFeedback({ type: 'success', text: 'Tamu berhasil ditambahkan beserta link undangan personal.' });
    } catch (err) {
      setFeedback({ type: 'error', text: err instanceof Error ? err.message : 'Gagal menambahkan tamu.' });
    } finally {
      setBusy(false);
    }
  };

  const handleCsvImport = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setFeedback(null);

    if (!allowCsvTools) {
      setFeedback({
        type: 'error',
        text: 'Fitur impor CSV massal tersedia mulai paket Premium dan Enterprise.',
      });
      if (fileInputRef.current) fileInputRef.current.value = '';
      onUpgradeClick?.();
      return;
    }

    Papa.parse<Record<string, string>>(file, {
      header: true,
      skipEmptyLines: true,
      complete: async (results) => {
        const batchCap = Math.min(200, Math.max(0, remainingGuests));
        if (batchCap === 0) {
          setFeedback({
            type: 'error',
            text: `Kuota tamu paket ${entitlement.effectiveTier.toUpperCase()} sudah penuh (${guests.length}/${maxGuests}).`,
          });
          if (fileInputRef.current) fileInputRef.current.value = '';
          return;
        }
        const totalInFile = results.data.length;
        const rows = results.data.slice(0, batchCap);
        if (rows.length === 0) {
          setFeedback({
            type: 'error',
            text: 'File CSV tidak memiliki baris yang terbaca. Gunakan kolom: nama, telepon, kategori, jumlah.',
          });
          return;
        }
        const truncatedNotice =
          totalInFile > rows.length
            ? ` (diproses ${rows.length} dari ${totalInFile} baris sesuai batas kuota/batch)`
            : '';

        setBusy(true);
        let imported = 0;
        try {
          for (const row of rows) {
            const gName = (row.name || row.Name || row.nama || row.Nama || '').trim();
            if (!gName) continue;
            await createInvitationGuest(activeInvitation.id, user.uid, {
              name: gName,
              phone: (row.phone || row.Phone || row.whatsapp || row.telepon || row.Telepon || '').trim(),
              category: (row.category || row.Category || row.kategori || row.Kategori || 'Keluarga & Sahabat').trim(),
              invitationStatus: 'not_sent',
              rsvpStatus: 'pending',
              attendeesCount: Number(row.attendees || row.Attendees || row.jumlah || row.Jumlah || 2) || 2,
              notes: (row.notes || row.catatan || '').trim(),
            });
            imported += 1;
          }
          await onRefreshGuests();
          setFeedback({
            type: 'success',
            text: `Berhasil mengimpor ${imported} tamu dari file CSV${truncatedNotice}.`,
          });
        } catch (err) {
          setFeedback({ type: 'error', text: err instanceof Error ? err.message : 'Gagal mengimpor file CSV.' });
        } finally {
          setBusy(false);
          if (fileInputRef.current) fileInputRef.current.value = '';
        }
      },
    });
  };

  const handleExportCsv = () => {
    if (!allowCsvTools) {
      setFeedback({
        type: 'error',
        text: 'Fitur ekspor CSV tersedia mulai paket Premium dan Enterprise.',
      });
      onUpgradeClick?.();
      return;
    }
    const csv = Papa.unparse(
      guests.map((g) => ({
        nama: g.name,
        telepon: g.phone || '',
        kategori: g.category,
        status_undangan: g.invitationStatus,
        status_rsvp: g.rsvpStatus,
        jumlah_tamu: g.attendeesCount,
        link_personal: buildInvitationUrl(activeInvitation.slug, g.name),
      }))
    );
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `e-moment-tamu-${activeInvitation.slug}.csv`;
    link.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="font-serif text-2xl sm:text-3xl font-semibold text-[#24201C]">
            Manajemen Tamu
          </h1>
          <p className="text-sm text-[#756B61] mt-1">
            Undangan: <strong>{activeInvitation.title}</strong> · Kuota tamu{' '}
            <strong className="uppercase">{entitlement.effectiveTier}</strong>:{' '}
            <strong className={remainingGuests === 0 ? 'text-amber-700' : 'text-[#24201C]'}>
              {guests.length.toLocaleString('id-ID')} / {maxGuests.toLocaleString('id-ID')}
            </strong>
            .
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <input
            ref={fileInputRef}
            type="file"
            accept=".csv,text/csv"
            onChange={handleCsvImport}
            className="hidden"
          />
          <button
            type="button"
            onClick={() => {
              if (!allowCsvTools) {
                setFeedback({
                  type: 'error',
                  text: 'Impor CSV massal khusus paket Premium & Enterprise. Upgrade paket untuk membuka fitur ini.',
                });
                onUpgradeClick?.();
                return;
              }
              fileInputRef.current?.click();
            }}
            className={`px-3.5 py-2 rounded-xl border text-xs font-medium inline-flex items-center gap-1.5 whitespace-nowrap ${
              allowCsvTools
                ? 'border-[#E4D9C7] bg-[#FFFDF9] text-[#24201C] hover:border-[#C69C5D]'
                : 'border-[#E5D3B3] bg-[#FAF4E8] text-[#8C6A35]'
            }`}
          >
            <Upload className="w-3.5 h-3.5" /> {allowCsvTools ? 'Impor CSV' : 'Impor CSV (Premium)'}
          </button>
          <button
            type="button"
            onClick={handleExportCsv}
            className={`px-3.5 py-2 rounded-xl border text-xs font-medium inline-flex items-center gap-1.5 whitespace-nowrap ${
              allowCsvTools
                ? 'border-[#E4D9C7] bg-[#FFFDF9] text-[#24201C] hover:border-[#C69C5D]'
                : 'border-[#E5D3B3] bg-[#FAF4E8] text-[#8C6A35]'
            }`}
          >
            <Download className="w-3.5 h-3.5" /> {allowCsvTools ? 'Ekspor CSV' : 'Ekspor CSV (Premium)'}
          </button>
          <button
            type="button"
            onClick={() => setShowAdd((v) => !v)}
            className="px-4 py-2 rounded-xl bg-[#1E1B18] text-white text-xs font-semibold hover:bg-[#322D28] inline-flex items-center gap-1.5 whitespace-nowrap"
          >
            <Plus className="w-4 h-4 text-[#DFBA74]" /> Tambah Tamu
          </button>
        </div>
      </div>

      {feedback && (
        <div
          className={`px-4 py-3 rounded-xl text-xs border ${
            feedback.type === 'error'
              ? 'bg-red-50 border-red-200 text-red-800'
              : 'bg-emerald-50 border-emerald-200 text-emerald-800'
          }`}
        >
          {feedback.text}
        </div>
      )}

      {/* Stats + Pie Summary */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        <div className="lg:col-span-8 grid grid-cols-2 sm:grid-cols-4 gap-4">
          {[
            { label: 'Total Tamu', val: stats.total },
            { label: 'Konfirmasi Hadir', val: stats.attending },
            { label: 'Tidak Hadir', val: stats.notAttending },
            { label: 'Estimasi Kursi', val: stats.headcount },
          ].map((s) => (
            <div key={s.label} className="bg-[#FFFDF9] border border-[#EAE1D3] rounded-2xl p-4 flex flex-col justify-center">
              <p className="text-xs text-[#756B61]">{s.label}</p>
              <p className="text-2xl font-semibold text-[#24201C] tabular-nums mt-1">{s.val}</p>
            </div>
          ))}
        </div>
        <div className="lg:col-span-4 bg-[#FFFDF9] border border-[#EAE1D3] rounded-2xl p-4 flex items-center gap-4">
          <div className="w-24 h-24 shrink-0">
            {pieData.length > 0 ? (
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie data={pieData} dataKey="value" innerRadius={26} outerRadius={42} paddingAngle={2}>
                    {pieData.map((entry) => (
                      <Cell key={entry.name} fill={entry.color} />
                    ))}
                  </Pie>
                  <Tooltip />
                </PieChart>
              </ResponsiveContainer>
            ) : (
              <div className="w-full h-full rounded-full border-4 border-[#EFE7DA]" />
            )}
          </div>
          <div className="text-xs space-y-1">
            <p className="font-semibold text-[#24201C]">Ringkasan Kehadiran</p>
            <p className="text-[#2F7D57]">Hadir: {stats.attending}</p>
            <p className="text-[#B47818]">Menunggu: {stats.pending}</p>
            <p className="text-[#B9382C]">Tidak Hadir: {stats.notAttending}</p>
          </div>
        </div>
      </div>

      {/* Add Guest Form */}
      {showAdd && (
        <form onSubmit={handleAddGuest} className="bg-[#FFFDF9] border border-[#DFC9A4] rounded-2xl p-5 space-y-4">
          <h3 className="font-serif text-base font-semibold text-[#24201C]">Tambah Tamu Undangan Baru</h3>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3 text-xs">
            <input
              type="text"
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Nama lengkap tamu *"
              className="px-3 py-2 rounded-xl border border-[#E4D9C7] bg-white text-sm"
            />
            <input
              type="tel"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              placeholder="WhatsApp (+62...)"
              className="px-3 py-2 rounded-xl border border-[#E4D9C7] bg-white text-sm"
            />
            <select
              value={category}
              onChange={(e) => setCategory(e.target.value)}
              className="px-3 py-2 rounded-xl border border-[#E4D9C7] bg-white text-sm"
            >
              {GUEST_CATEGORIES.map((c) => (
                <option key={c} value={c}>{c}</option>
              ))}
            </select>
            <input
              type="number"
              min={1}
              max={10}
              value={attendeesCount}
              onChange={(e) => setAttendeesCount(Number(e.target.value))}
              placeholder="Jumlah kursi"
              className="px-3 py-2 rounded-xl border border-[#E4D9C7] bg-white text-sm tabular-nums"
            />
            <input
              type="text"
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Catatan (opsional)"
              className="px-3 py-2 rounded-xl border border-[#E4D9C7] bg-white text-sm"
            />
          </div>
          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setShowAdd(false)}
              className="px-4 py-2 rounded-xl border border-[#E4D9C7] text-xs"
            >
              Batal
            </button>
            <button
              type="submit"
              disabled={busy}
              className="px-4 py-2 rounded-xl bg-[#B8894A] text-white text-xs font-semibold"
            >
              {busy ? 'Menyimpan...' : 'Simpan Tamu'}
            </button>
          </div>
        </form>
      )}

      {/* Search & Filters */}
      <div className="bg-[#FFFDF9] border border-[#EAE1D3] rounded-2xl overflow-hidden">
        <div className="p-4 border-b border-[#EFE7DA] flex flex-wrap items-center justify-between gap-3">
          <div className="relative">
            <Search className="w-4 h-4 text-[#8C8073] absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Cari nama tamu atau nomor..."
              className="pl-9 pr-3 py-2 rounded-xl border border-[#E4D9C7] bg-white text-xs w-60"
            />
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <select
              value={categoryFilter}
              onChange={(e) => setCategoryFilter(e.target.value)}
              className="px-3 py-2 rounded-xl border border-[#E4D9C7] bg-white text-xs"
            >
              <option value="all">Semua Kategori</option>
              {GUEST_CATEGORIES.map((c) => (
                <option key={c} value={c}>{c}</option>
              ))}
            </select>
            <div className="flex items-center gap-1 p-1 bg-[#F4EFE6] rounded-xl">
              {(['all', 'attending', 'not_attending', 'pending'] as const).map((st) => (
                <button
                  key={st}
                  type="button"
                  onClick={() => setStatusFilter(st)}
                  className={`px-2.5 py-1 text-xs font-medium rounded-lg whitespace-nowrap ${
                    statusFilter === st ? 'bg-white text-[#24201C] shadow-sm' : 'text-[#756B61]'
                  }`}
                >
                  {st === 'all' ? 'Semua' : st === 'attending' ? 'Hadir' : st === 'not_attending' ? 'Tidak Hadir' : 'Belum RSVP'}
                </button>
              ))}
            </div>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="bg-[#FAF7F2] text-[#756B61] border-b border-[#EFE7DA]">
                <th className="py-3 px-4 font-medium">Nama Tamu</th>
                <th className="py-3 px-4 font-medium">Kategori</th>
                <th className="py-3 px-4 font-medium">Status Kirim</th>
                <th className="py-3 px-4 font-medium">Status RSVP</th>
                <th className="py-3 px-4 font-medium text-right">Kursi</th>
                <th className="py-3 px-4 font-medium text-right">Aksi</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#F0E8DC]">
              {filtered.length === 0 ? (
                <tr>
                  <td colSpan={6} className="py-10 text-center text-[#756B61]">
                    Belum ada tamu ditemukan. Tambahkan tamu secara manual atau impor file CSV.
                  </td>
                </tr>
              ) : (
                filtered.map((g) => {
                  const guestLink = buildInvitationUrl(activeInvitation.slug, g.name);
                  return (
                    <tr key={g.id} className="hover:bg-[#FAF7F2]/60">
                      <td className="py-3 px-4">
                        <p className="font-medium text-[#24201C]">{g.name}</p>
                        <p className="text-[11px] text-[#8C8073] font-mono">{g.phone || 'Belum ada nomor'}</p>
                      </td>
                      <td className="py-3 px-4 text-[#595047]">{g.category}</td>
                      <td className="py-3 px-4">
                        <select
                          value={g.invitationStatus}
                          onChange={async (e) => {
                            await updateInvitationGuest(activeInvitation.id, g.id, {
                              invitationStatus: e.target.value as GuestDoc['invitationStatus'],
                            });
                            await onRefreshGuests();
                          }}
                          className="px-2 py-1 rounded-lg border border-[#E4D9C7] bg-white text-[11px]"
                        >
                          <option value="not_sent">Belum Dikirim</option>
                          <option value="sent">Terkirim</option>
                          <option value="opened">Dibuka</option>
                        </select>
                      </td>
                      <td className="py-3 px-4">
                        <select
                          value={g.rsvpStatus}
                          onChange={async (e) => {
                            await updateInvitationGuest(activeInvitation.id, g.id, {
                              rsvpStatus: e.target.value as GuestDoc['rsvpStatus'],
                            });
                            await onRefreshGuests();
                          }}
                          className="px-2 py-1 rounded-lg border border-[#E4D9C7] bg-white text-[11px]"
                        >
                          <option value="pending">Belum Konfirmasi</option>
                          <option value="attending">Hadir</option>
                          <option value="not_attending">Tidak Hadir</option>
                        </select>
                      </td>
                      <td className="py-3 px-4 text-right font-mono tabular-nums">{g.attendeesCount}</td>
                      <td className="py-3 px-4">
                        <div className="flex items-center justify-end gap-1.5">
                          <button
                            type="button"
                            onClick={() => {
                              navigator.clipboard?.writeText(guestLink).catch(() => {});
                              setCopiedId(g.id);
                              window.setTimeout(() => setCopiedId(null), 1500);
                            }}
                            title="Salin Link Personal"
                            className="p-1.5 rounded-lg border border-[#E4D9C7] hover:border-[#C69C5D]"
                          >
                            {copiedId === g.id ? (
                              <Check className="w-3.5 h-3.5 text-emerald-600" />
                            ) : (
                              <Copy className="w-3.5 h-3.5 text-[#595047]" />
                            )}
                          </button>
                          <a
                            href={buildWhatsAppShareUrl({
                              phone: g.phone,
                              guestName: g.name,
                              coupleTitle: activeInvitation.title,
                              invitationUrl: guestLink,
                            })}
                            target="_blank"
                            rel="noopener noreferrer"
                            onClick={async () => {
                              if (g.invitationStatus === 'not_sent') {
                                await updateInvitationGuest(activeInvitation.id, g.id, {
                                  invitationStatus: 'sent',
                                });
                                await onRefreshGuests();
                              }
                            }}
                            title="Kirim lewat WhatsApp"
                            className="p-1.5 rounded-lg bg-[#1F7A4D] text-white hover:opacity-90"
                          >
                            <Share2 className="w-3.5 h-3.5" />
                          </a>
                          <button
                            type="button"
                            onClick={async () => {
                              await deleteInvitationGuest(activeInvitation.id, g.id);
                              await onRefreshGuests();
                            }}
                            title="Hapus Tamu"
                            className="p-1.5 rounded-lg border border-[#E4D9C7] text-red-600 hover:bg-red-50"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};
