import React, { useMemo } from 'react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { GuestDoc, InvitationDoc, RsvpDoc, WishDoc } from '../../types';

interface AnalyticsViewProps {
  invitations: InvitationDoc[];
  guests: GuestDoc[];
  rsvps: RsvpDoc[];
  wishes: WishDoc[];
}

export const AnalyticsView: React.FC<AnalyticsViewProps> = ({
  invitations,
  guests,
  rsvps,
  wishes,
}) => {
  const totalViews = invitations.reduce((sum, i) => sum + (i.viewCount || 0), 0);
  const confirmedPax =
    guests.filter((g) => g.rsvpStatus === 'attending').reduce((s, g) => s + (g.attendeesCount || 1), 0) +
    rsvps.filter((r) => r.status === 'attending').reduce((s, r) => s + (r.attendeesCount || 1), 0);

  const responseRate =
    guests.length > 0
      ? Math.round((guests.filter((g) => g.rsvpStatus !== 'pending').length / guests.length) * 100)
      : rsvps.length > 0
        ? 100
        : 0;

  const projectComparison = useMemo(
    () =>
      invitations.map((inv) => ({
        name: inv.title.slice(0, 18),
        views: inv.viewCount || 0,
      })),
    [invitations]
  );

  const categoryBreakdown = useMemo(() => {
    const map = new Map<string, { category: string; invited: number; attending: number }>();
    guests.forEach((g) => {
      const curr = map.get(g.category) || { category: g.category, invited: 0, attending: 0 };
      curr.invited += 1;
      if (g.rsvpStatus === 'attending') curr.attending += 1;
      map.set(g.category, curr);
    });
    return Array.from(map.values());
  }, [guests]);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-serif text-2xl sm:text-3xl font-semibold text-[#24201C]">
          Analitik Undangan
        </h1>
        <p className="text-sm text-[#756B61] mt-1">
          Pantau kunjungan tamu, tingkat respon RSVP, serta estimasi kehadiran resepsi pernikahan Anda.
        </p>
      </div>

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-[#FFFDF9] border border-[#EAE1D3] rounded-2xl p-5">
          <p className="text-xs text-[#756B61]">Total Kunjungan</p>
          <p className="text-3xl font-semibold tabular-nums mt-1.5 text-[#24201C]">{totalViews.toLocaleString('id-ID')}</p>
        </div>
        <div className="bg-[#FFFDF9] border border-[#EAE1D3] rounded-2xl p-5">
          <p className="text-xs text-[#756B61]">Estimasi Tamu Hadir</p>
          <p className="text-3xl font-semibold tabular-nums mt-1.5 text-[#1F7A4D]">{confirmedPax}</p>
        </div>
        <div className="bg-[#FFFDF9] border border-[#EAE1D3] rounded-2xl p-5">
          <p className="text-xs text-[#756B61]">Tingkat Respon RSVP</p>
          <p className="text-3xl font-semibold tabular-nums mt-1.5 text-[#A67C3D]">{responseRate}%</p>
        </div>
        <div className="bg-[#FFFDF9] border border-[#EAE1D3] rounded-2xl p-5">
          <p className="text-xs text-[#756B61]">Ucapan Masuk</p>
          <p className="text-3xl font-semibold tabular-nums mt-1.5 text-[#24201C]">{wishes.length}</p>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="bg-[#FFFDF9] border border-[#EAE1D3] rounded-2xl p-5">
          <h3 className="font-serif text-lg font-semibold text-[#24201C] mb-1">
            Kunjungan per Proyek Undangan
          </h3>
          <p className="text-xs text-[#756B61] mb-4">Jumlah pembukaan undangan di seluruh link yang diterbitkan</p>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={projectComparison.length ? projectComparison : [{ name: 'Belum Ada Data', views: 0 }]}>
                <CartesianGrid strokeDasharray="3 3" stroke="#EFE7DA" />
                <XAxis dataKey="name" tick={{ fontSize: 11, fill: '#756B61' }} />
                <YAxis tick={{ fontSize: 11, fill: '#756B61' }} />
                <Tooltip />
                <Bar dataKey="views" name="Kunjungan" fill="#B8894A" radius={[8, 8, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="bg-[#FFFDF9] border border-[#EAE1D3] rounded-2xl p-5">
          <h3 className="font-serif text-lg font-semibold text-[#24201C] mb-1">
            Kehadiran Tamu per Kategori
          </h3>
          <p className="text-xs text-[#756B61] mb-4">Perbandingan tamu diundang dan konfirmasi hadir</p>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart
                data={
                  categoryBreakdown.length
                    ? categoryBreakdown
                    : [{ category: 'Tambah tamu untuk grafik', invited: 0, attending: 0 }]
                }
              >
                <CartesianGrid strokeDasharray="3 3" stroke="#EFE7DA" />
                <XAxis dataKey="category" tick={{ fontSize: 11, fill: '#756B61' }} />
                <YAxis tick={{ fontSize: 11, fill: '#756B61' }} />
                <Tooltip />
                <Bar dataKey="invited" name="Diundang" fill="#D4C2A3" radius={[6, 6, 0, 0]} />
                <Bar dataKey="attending" name="Hadir" fill="#2F7D57" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>
    </div>
  );
};
