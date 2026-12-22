import React, { useMemo, useState } from 'react';
import Papa from 'papaparse';
import { Download, MessageSquare, Search, Trash2, Users } from 'lucide-react';
import { InvitationDoc, RsvpDoc, WishDoc } from '../../types';
import {
  deleteInvitationRsvp,
  deleteInvitationWish,
} from '../../services/firestoreService';

interface RsvpManagementViewProps {
  activeInvitation: InvitationDoc | null;
  rsvps: RsvpDoc[];
  wishes: WishDoc[];
  onRefresh: () => Promise<void>;
}

export const RsvpManagementView: React.FC<RsvpManagementViewProps> = ({
  activeInvitation,
  rsvps,
  wishes,
  onRefresh,
}) => {
  const [tab, setTab] = useState<'rsvp' | 'wishes'>('rsvp');
  const [statusFilter, setStatusFilter] = useState<'all' | 'attending' | 'not_attending' | 'pending'>('all');
  const [search, setSearch] = useState('');

  const filteredRsvps = useMemo(() => {
    const q = search.trim().toLowerCase();
    return rsvps.filter((r) => {
      if (statusFilter !== 'all' && r.status !== statusFilter) return false;
      if (q && !`${r.guestName} ${r.phone || ''} ${r.message || ''}`.toLowerCase().includes(q)) return false;
      return true;
    });
  }, [rsvps, statusFilter, search]);

  const totalAttendingPax = useMemo(
    () =>
      rsvps
        .filter((r) => r.status === 'attending')
        .reduce((acc, r) => acc + (r.attendeesCount || 1), 0),
    [rsvps]
  );

  if (!activeInvitation) {
    return (
      <div className="bg-[#FFFDF9] border border-[#EAE1D3] rounded-2xl p-10 text-center">
        <p className="font-serif text-lg text-[#24201C]">Pilih undangan untuk melihat data RSVP secara langsung.</p>
      </div>
    );
  }

  const exportRsvpCsv = () => {
    const csv = Papa.unparse(
      rsvps.map((r) => ({
        nama_tamu: r.guestName,
        telepon: r.phone || '',
        status: r.status,
        jumlah_tamu: r.attendeesCount,
        sesi: r.session || '',
        ucapan: r.message || '',
      }))
    );
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `rsvp-${activeInvitation.slug}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="font-serif text-2xl sm:text-3xl font-semibold text-[#24201C]">
            RSVP &amp; Ucapan Pernikahan
          </h1>
          <p className="text-sm text-[#756B61] mt-1">
            Konfirmasi kehadiran langsung dari tamu melalui <span className="font-mono">/i/{activeInvitation.slug}</span>.
          </p>
        </div>
        <button
          type="button"
          onClick={exportRsvpCsv}
          className="px-4 py-2 rounded-xl border border-[#E4D9C7] bg-[#FFFDF9] text-xs font-medium text-[#24201C] inline-flex items-center gap-1.5 hover:border-[#C69C5D] whitespace-nowrap"
        >
          <Download className="w-3.5 h-3.5" /> Ekspor Laporan RSVP
        </button>
      </div>

      {/* Summary KPIs */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-[#FFFDF9] border border-[#EAE1D3] rounded-2xl p-4">
          <p className="text-xs text-[#756B61]">Total Respon RSVP</p>
          <p className="text-2xl font-semibold tabular-nums mt-1">{rsvps.length}</p>
        </div>
        <div className="bg-[#FFFDF9] border border-[#EAE1D3] rounded-2xl p-4">
          <p className="text-xs text-[#756B61]">Tamu Hadir (Kursi)</p>
          <p className="text-2xl font-semibold tabular-nums mt-1 text-[#1F7A4D]">{totalAttendingPax}</p>
        </div>
        <div className="bg-[#FFFDF9] border border-[#EAE1D3] rounded-2xl p-4">
          <p className="text-xs text-[#756B61]">Tidak Dapat Hadir</p>
          <p className="text-2xl font-semibold tabular-nums mt-1 text-[#B9382C]">
            {rsvps.filter((r) => r.status === 'not_attending').length}
          </p>
        </div>
        <div className="bg-[#FFFDF9] border border-[#EAE1D3] rounded-2xl p-4">
          <p className="text-xs text-[#756B61]">Ucapan Digital</p>
          <p className="text-2xl font-semibold tabular-nums mt-1 text-[#A67C3D]">{wishes.length}</p>
        </div>
      </div>

      {/* Switch Tabs */}
      <div className="flex items-center gap-2">
        <button
          type="button"
          onClick={() => setTab('rsvp')}
          className={`px-4 py-2 rounded-xl text-xs font-medium inline-flex items-center gap-2 ${
            tab === 'rsvp' ? 'bg-[#1E1B18] text-white' : 'bg-[#FFFDF9] border border-[#EAE1D3] text-[#595047]'
          }`}
        >
          <Users className="w-3.5 h-3.5" /> Data RSVP ({rsvps.length})
        </button>
        <button
          type="button"
          onClick={() => setTab('wishes')}
          className={`px-4 py-2 rounded-xl text-xs font-medium inline-flex items-center gap-2 ${
            tab === 'wishes' ? 'bg-[#1E1B18] text-white' : 'bg-[#FFFDF9] border border-[#EAE1D3] text-[#595047]'
          }`}
        >
          <MessageSquare className="w-3.5 h-3.5" /> Buku Ucapan ({wishes.length})
        </button>
      </div>

      {tab === 'rsvp' ? (
        <div className="bg-[#FFFDF9] border border-[#EAE1D3] rounded-2xl overflow-hidden">
          <div className="p-4 border-b border-[#EFE7DA] flex flex-wrap items-center justify-between gap-3">
            <div className="relative">
              <Search className="w-4 h-4 text-[#8C8073] absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Cari nama atau pesan..."
                className="pl-9 pr-3 py-2 rounded-xl border border-[#E4D9C7] bg-white text-xs w-60"
              />
            </div>
            <div className="flex items-center gap-1 p-1 bg-[#F4EFE6] rounded-xl">
              {(['all', 'attending', 'not_attending', 'pending'] as const).map((st) => (
                <button
                  key={st}
                  type="button"
                  onClick={() => setStatusFilter(st)}
                  className={`px-3 py-1 text-xs font-medium rounded-lg ${
                    statusFilter === st ? 'bg-white text-[#24201C] shadow-sm' : 'text-[#756B61]'
                  }`}
                >
                  {st === 'all' ? 'Semua' : st === 'attending' ? 'Hadir' : st === 'not_attending' ? 'Tidak Hadir' : 'Ragu-ragu'}
                </button>
              ))}
            </div>
          </div>

          <div className="divide-y divide-[#F0E8DC]">
            {filteredRsvps.length === 0 ? (
              <div className="p-10 text-center text-sm text-[#756B61]">
                Belum ada konfirmasi RSVP yang masuk. Bagikan link undangan Anda untuk mulai menerima RSVP.
              </div>
            ) : (
              filteredRsvps.map((r) => (
                <div key={r.id} className="p-4 flex items-start justify-between gap-4 hover:bg-[#FAF7F2]/50">
                  <div>
                    <div className="flex items-center gap-2 text-sm font-medium text-[#24201C]">
                      <span>{r.guestName}</span>
                      <span aria-hidden="true">·</span>
                      <span
                        className={`text-xs ${
                          r.status === 'attending'
                            ? 'text-[#1F7A4D]'
                            : r.status === 'not_attending'
                              ? 'text-[#B9382C]'
                              : 'text-[#B47818]'
                        }`}
                      >
                        {r.status === 'attending'
                          ? `Hadir (${r.attendeesCount} orang)`
                          : r.status === 'not_attending'
                            ? 'Tidak Hadir'
                            : 'Masih Ragu'}
                      </span>
                    </div>
                    <p className="text-xs text-[#756B61] mt-0.5">
                      {r.session || 'Akad & Resepsi'} {r.phone ? `· ${r.phone}` : ''}
                    </p>
                    {r.message && <p className="text-xs text-[#4C443C] mt-1.5 italic">“{r.message}”</p>}
                  </div>
                  <button
                    type="button"
                    onClick={async () => {
                      await deleteInvitationRsvp(activeInvitation.id, r.id);
                      await onRefresh();
                    }}
                    className="p-1.5 rounded-lg border border-[#E4D9C7] text-red-600 hover:bg-red-50"
                    title="Hapus RSVP"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              ))
            )}
          </div>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {wishes.length === 0 ? (
            <div className="md:col-span-2 bg-[#FFFDF9] border border-[#EAE1D3] rounded-2xl p-10 text-center text-sm text-[#756B61]">
              Belum ada ucapan pernikahan yang dikirimkan.
            </div>
          ) : (
            wishes.map((w) => (
              <div key={w.id} className="bg-[#FFFDF9] border border-[#EAE1D3] rounded-2xl p-5 flex items-start justify-between gap-3">
                <div>
                  <p className="text-sm font-semibold text-[#24201C]">{w.authorName}</p>
                  <p className="text-xs text-[#8C8073]">{w.relation || 'Tamu Undangan'}</p>
                  <p className="text-xs text-[#4C443C] mt-2 leading-relaxed">{w.message}</p>
                </div>
                <button
                  type="button"
                  onClick={async () => {
                    await deleteInvitationWish(activeInvitation.id, w.id);
                    await onRefresh();
                  }}
                  className="p-1.5 rounded-lg border border-[#E4D9C7] text-red-600 hover:bg-red-50 shrink-0"
                  title="Hapus Ucapan"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
            ))
          )}
        </div>
      )}
    </div>
  );
};
