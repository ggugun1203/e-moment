import React, { useMemo, useState } from 'react';
import {
  ArrowRight,
  Calendar,
  Check,
  Copy,
  Crown,
  ExternalLink,
  Heart,
  Image as ImageIcon,
  Link2,
  MapPin,
  MessageSquare,
  Plus,
  QrCode,
  Share2,
  Sparkles,
  Users,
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
import { GENERATED_ASSETS } from '../../lib/assets';
import {
  CustomerNavSection,
  GuestDoc,
  InvitationDoc,
  RsvpDoc,
  TemplateConfig,
  UserProfile,
} from '../../types';
import {
  buildDisplayDomainUrl,
  buildInvitationUrl,
  buildWhatsAppShareUrl,
} from '../../services/apiClient';
import { resolveTemplateById, TEMPLATE_CATEGORY_LABELS } from '../../data/templateRegistry';
import { InvitationRenderer } from '../invitation/InvitationRenderer';
import { SafeImage } from '../invitation/TemplateOrnaments';

interface DashboardOverviewProps {
  user: UserProfile;
  invitations: InvitationDoc[];
  activeInvitation: InvitationDoc | null;
  templates: TemplateConfig[];
  guests: GuestDoc[];
  rsvps: RsvpDoc[];
  baseDomain: string;
  onSelectInvitation: (inv: InvitationDoc) => void;
  onQuickSwitchTemplate: (templateId: string) => Promise<void>;
  onToggleSectionQuick: (sectionId: 'rsvp' | 'wishes') => Promise<void>;
  onNavigate: (section: CustomerNavSection) => void;
  onOpenAiWithPrompt: (prompt: string) => void;
  onOpenPublicSlug: (slug: string) => void;
}

export const DashboardOverview: React.FC<DashboardOverviewProps> = ({
  user,
  invitations,
  activeInvitation,
  templates,
  guests,
  rsvps,
  baseDomain,
  onSelectInvitation,
  onQuickSwitchTemplate,
  onToggleSectionQuick,
  onNavigate,
  onOpenAiWithPrompt,
  onOpenPublicSlug,
}) => {
  const [aiQuickPrompt, setAiQuickPrompt] = useState('');
  const [templateTab, setTemplateTab] = useState<'all' | 'favorites'>('all');
  const [rsvpFilter, setRsvpFilter] = useState<'all' | 'attending' | 'not_attending' | 'pending'>('all');
  const [copiedLink, setCopiedLink] = useState(false);

  const activeTemplate = useMemo(
    () =>
      activeInvitation
        ? resolveTemplateById(templates, activeInvitation.templateId)
        : templates[0],
    [activeInvitation, templates]
  );

  const totalViews = useMemo(
    () => invitations.reduce((sum, inv) => sum + (inv.viewCount || 0), 0),
    [invitations]
  );
  const activeCount = useMemo(
    () => invitations.filter((i) => i.isPublished).length,
    [invitations]
  );

  const combinedStats = useMemo(() => {
    const attending =
      guests.filter((g) => g.rsvpStatus === 'attending').length +
      rsvps.filter((r) => r.status === 'attending').length;
    const notAttending =
      guests.filter((g) => g.rsvpStatus === 'not_attending').length +
      rsvps.filter((r) => r.status === 'not_attending').length;
    const pending =
      guests.filter((g) => g.rsvpStatus === 'pending').length +
      rsvps.filter((r) => r.status === 'pending').length;
    return {
      totalGuests: guests.length + rsvps.length,
      attending,
      notAttending,
      pending,
    };
  }, [guests, rsvps]);

  const chartData = useMemo(() => {
    const baseViews = Math.max(120, totalViews);
    const baseRsvps = Math.max(18, combinedStats.attending);
    return [
      { day: 'Minggu 1', views: Math.round(baseViews * 0.16), rsvp: Math.round(baseRsvps * 0.14) },
      { day: 'Minggu 2', views: Math.round(baseViews * 0.32), rsvp: Math.round(baseRsvps * 0.29) },
      { day: 'Minggu 3', views: Math.round(baseViews * 0.54), rsvp: Math.round(baseRsvps * 0.48) },
      { day: 'Minggu 4', views: Math.round(baseViews * 0.78), rsvp: Math.round(baseRsvps * 0.72) },
      { day: 'Sekarang', views: baseViews, rsvp: baseRsvps },
    ];
  }, [totalViews, combinedStats.attending]);

  const quickTemplates = useMemo(() => {
    if (templateTab === 'favorites') {
      const favs = new Set(user.favoriteTemplates || []);
      const filtered = templates.filter((t) => favs.has(t.id));
      return filtered.length > 0 ? filtered.slice(0, 6) : templates.slice(0, 6);
    }
    return templates.slice(0, 6);
  }, [templateTab, templates, user.favoriteTemplates]);

  const mergedGuestFeed = useMemo(() => {
    const fromRsvps = rsvps.map((r) => ({
      id: r.id,
      name: r.guestName,
      status: r.status,
      sub: `${r.attendeesCount} tamu · ${r.session || 'Kiriman RSVP'}`,
    }));
    const fromGuests = guests.map((g) => ({
      id: g.id,
      name: g.name,
      status: g.rsvpStatus,
      sub: `${g.category} · ${g.attendeesCount} tamu`,
    }));
    const all = [...fromRsvps, ...fromGuests];
    if (rsvpFilter === 'all') return all.slice(0, 5);
    return all.filter((item) => item.status === rsvpFilter).slice(0, 5);
  }, [guests, rsvps, rsvpFilter]);

  const rsvpEnabled = activeInvitation?.sections.find((s) => s.id === 'rsvp')?.enabled ?? true;
  const wishesEnabled = activeInvitation?.sections.find((s) => s.id === 'wishes')?.enabled ?? true;

  const handleCopyUrl = () => {
    if (!activeInvitation) return;
    navigator.clipboard?.writeText(buildInvitationUrl(activeInvitation.slug)).catch(() => {});
    setCopiedLink(true);
    window.setTimeout(() => setCopiedLink(false), 1800);
  };

  return (
    <div className="space-y-6 min-w-0 overflow-x-clip">
      {/* Top Welcome & Quick Action Strip */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="font-serif text-2xl sm:text-3xl font-semibold text-[#24201C]">
            Selamat datang, {user.displayName.split(' ')[0]}!
          </h1>
          <p className="text-sm text-[#756B61] mt-1">
            Buat, sesuaikan, dan publikasikan undangan pernikahan impian Anda dengan mudah dan istimewa.
          </p>
        </div>
        <div className="flex items-center gap-2.5 shrink-0">
          {activeInvitation && (
            <button
              type="button"
              onClick={() => onOpenPublicSlug(activeInvitation.slug)}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#FFFDF9] border border-[#E6DCCB] text-xs font-medium text-[#24201C] hover:border-[#C69C5D] transition-colors whitespace-nowrap"
            >
              <span>Lihat Website</span>
              <ExternalLink className="w-3.5 h-3.5 text-[#A67C3D]" />
            </button>
          )}
          <button
            type="button"
            onClick={() => onNavigate('create-invitation')}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#1E1B18] text-white text-xs font-medium hover:bg-[#322D28] transition-colors whitespace-nowrap"
          >
            <Plus className="w-4 h-4 text-[#DFBA74]" />
            <span>Buat Undangan</span>
          </button>
        </div>
      </div>

      {/* AI Design Studio Promotional Hero Banner (Reference Direction) */}
      <section className="relative overflow-hidden rounded-2xl border border-[#E6DCCB] bg-[#FFFDF9]">
        <div className="absolute inset-0 pointer-events-none opacity-40">
          <SafeImage
            src={GENERATED_ASSETS.floralIvoryHero}
            alt="Latar bunga botani undangan"
            className="w-full h-full object-cover"
          />
          <div className="absolute inset-0 bg-gradient-to-r from-[#FFFDF9] via-[#FFFDF9]/90 to-[#FFFDF9]/55" />
        </div>
        <div className="relative z-10 p-6 sm:p-7 flex flex-col lg:flex-row lg:items-center justify-between gap-6">
          <div className="max-w-2xl">
            <div className="flex items-center gap-2 text-xs font-medium text-[#A67C3D] mb-2">
              <Sparkles className="w-4 h-4" />
              <span>AI Desain Undangan</span>
              <span aria-hidden="true">·</span>
              <span className="text-[#756B61]">Palet warna, kata-kata &amp; tata letak personal</span>
            </div>
            <h2 className="font-serif text-xl sm:text-2xl font-semibold text-[#24201C]">
              Ceritakan konsep pernikahan impian Anda, biarkan AI merancang desainnya
            </h2>
            <p className="text-sm text-[#6B6156] mt-1.5">
              Hasilkan palet warna serasi, rekomendasi tipografi, ornamen bunga, dan susunan kata puitis — bebas diedit manual tanpa pernah mengubah data pernikahan Anda tanpa izin.
            </p>
            <form
              onSubmit={(e) => {
                e.preventDefault();
                onOpenAiWithPrompt(
                  aiQuickPrompt.trim() ||
                    'Buat undangan pernikahan elegan dengan bunga mawar putih, ornamen emas sampanye, latar putih gading, tipografi mewah dan suasana romantis.'
                );
              }}
              className="mt-4 flex flex-col sm:flex-row gap-2.5"
            >
              <input
                type="text"
                value={aiQuickPrompt}
                onChange={(e) => setAiQuickPrompt(e.target.value)}
                placeholder="Contoh: elegan dengan bunga mawar putih dan sentuhan emas sampanye..."
                className="flex-1 px-4 py-2.5 rounded-xl bg-white border border-[#E2D6C3] text-sm text-[#24201C] placeholder:text-[#9A8F83] focus:outline-none focus:border-[#C69C5D]"
              />
              <button
                type="submit"
                className="inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl bg-[#B8894A] hover:bg-[#A1753A] text-white text-sm font-medium transition-colors whitespace-nowrap shrink-0"
              >
                <Sparkles className="w-4 h-4" />
                <span>Buat Desain</span>
              </button>
            </form>
          </div>
          <div className="hidden lg:flex flex-col gap-2 text-xs text-[#595047] shrink-0 bg-[#FFFDF9]/90 border border-[#EAE0CF] rounded-xl p-4">
            <div className="flex items-center gap-2">
              <Check className="w-4 h-4 text-[#2F7D57]" />
              <span>Desain unik &amp; personal</span>
            </div>
            <div className="flex items-center gap-2">
              <Check className="w-4 h-4 text-[#2F7D57]" />
              <span>Cocok dengan 10+ template modular</span>
            </div>
            <div className="flex items-center gap-2">
              <Check className="w-4 h-4 text-[#2F7D57]" />
              <span>Bisa diedit sesuka Anda di editor visual</span>
            </div>
          </div>
        </div>
      </section>

      {/* Primary KPI Strip */}
      <section className="grid grid-cols-2 lg:grid-cols-5 gap-4">
        {[
          { label: 'Total Undangan', value: invitations.length, sub: `${activeCount} dipublikasikan` },
          { label: 'Undangan Aktif', value: activeCount, sub: 'Situs publik aktif' },
          { label: 'Total Pengunjung', value: totalViews.toLocaleString('id-ID'), sub: 'Kunjungan kumulatif' },
          { label: 'Total Tamu', value: combinedStats.totalGuests, sub: `${combinedStats.pending} belum RSVP` },
          {
            label: 'Konfirmasi Hadir',
            value: combinedStats.attending,
            sub: `${combinedStats.notAttending} tidak hadir`,
          },
        ].map((kpi) => (
          <div
            key={kpi.label}
            className="bg-[#FFFDF9] border border-[#EAE1D3] rounded-2xl p-4"
          >
            <p className="text-xs text-[#756B61]">{kpi.label}</p>
            <p className="text-2xl font-semibold text-[#24201C] tabular-nums mt-1.5">
              {kpi.value}
            </p>
            <p className="text-xs text-[#8C8073] mt-1">{kpi.sub}</p>
          </div>
        ))}
      </section>

      {/* 3-Column Studio Workbench (Template Picker | Live Phone Preview | Digital Invitation Controls) */}
      <section className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
        {/* Left: Quick Template Switcher */}
        <div className="xl:col-span-4 bg-[#FFFDF9] border border-[#EAE1D3] rounded-2xl p-5">
          <div className="flex items-center justify-between gap-2 mb-4">
            <h3 className="font-serif text-lg font-semibold text-[#24201C]">
              Pilih Template
            </h3>
            <button
              type="button"
              onClick={() => onNavigate('templates')}
              className="text-xs font-medium text-[#A67C3D] hover:underline whitespace-nowrap"
            >
              Lihat Semua ({templates.length})
            </button>
          </div>

          <div className="flex items-center gap-1 p-1 bg-[#F4EFE6] rounded-xl mb-4">
            <button
              type="button"
              onClick={() => setTemplateTab('all')}
              className={`flex-1 py-1.5 px-3 text-xs font-medium rounded-lg transition-colors ${
                templateTab === 'all' ? 'bg-white text-[#24201C] shadow-sm' : 'text-[#756B61]'
              }`}
            >
              Unggulan
            </button>
            <button
              type="button"
              onClick={() => setTemplateTab('favorites')}
              className={`flex-1 py-1.5 px-3 text-xs font-medium rounded-lg transition-colors inline-flex items-center justify-center gap-1 ${
                templateTab === 'favorites' ? 'bg-white text-[#24201C] shadow-sm' : 'text-[#756B61]'
              }`}
            >
              <Heart className="w-3.5 h-3.5" />
              <span>Favorit</span>
            </button>
          </div>

          <div className="grid grid-cols-2 gap-3">
            {quickTemplates.map((tpl) => {
              const selected = activeInvitation?.templateId === tpl.id;
              return (
                <button
                  key={tpl.id}
                  type="button"
                  onClick={() => onQuickSwitchTemplate(tpl.id)}
                  className={`group text-left rounded-xl overflow-hidden border transition-all ${
                    selected
                      ? 'border-[#B8894A] ring-2 ring-[#B8894A]/20'
                      : 'border-[#EAE1D3] hover:border-[#C69C5D]'
                  }`}
                >
                  <div
                    className="aspect-[3/4] relative overflow-hidden"
                    style={{ backgroundColor: tpl.theme.background }}
                  >
                    <SafeImage
                      src={tpl.thumbnail}
                      alt={tpl.name}
                      className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105"
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-black/70 via-black/10 to-transparent pointer-events-none" />
                    <div className="absolute inset-x-0 bottom-0 p-2.5 text-left text-white pointer-events-none">
                      <span
                        className="block text-sm leading-tight drop-shadow-sm"
                        style={{ fontFamily: tpl.typography.displayFont }}
                      >
                        {activeInvitation?.content.groomName || 'Rizky'} &amp;{' '}
                        {activeInvitation?.content.brideName || 'Sinta'}
                      </span>
                    </div>
                    {selected && (
                      <span className="absolute top-2 right-2 w-5 h-5 rounded-full bg-[#B8894A] text-white flex items-center justify-center shadow">
                        <Check className="w-3 h-3" />
                      </span>
                    )}
                  </div>
                  <div className="px-2.5 py-2 bg-white border-t border-[#F0E8DC]">
                    <p className="text-xs font-medium text-[#24201C] truncate">{tpl.name}</p>
                    <p className="text-[11px] text-[#8C8073]">
                      {TEMPLATE_CATEGORY_LABELS[tpl.category] || tpl.category} · {tpl.isPremium ? 'Premium' : 'Gratis'}
                    </p>
                  </div>
                </button>
              );
            })}
          </div>
        </div>

        {/* Center: Live Mobile Phone Frame Preview */}
        <div className="xl:col-span-4 flex flex-col items-center">
          <div className="w-full max-w-[340px] bg-[#1E1B18] rounded-[42px] p-3 shadow-xl border-4 border-[#332E28]">
            <div className="w-24 h-5 bg-[#1E1B18] rounded-b-2xl mx-auto mb-1 flex items-center justify-center">
              <div className="w-12 h-1 rounded-full bg-[#3A342E]" />
            </div>
            <div className="rounded-[30px] overflow-y-auto h-[580px] bg-[#FAF7F2]">
              {activeInvitation ? (
                <InvitationRenderer
                  invitation={activeInvitation}
                  template={activeTemplate}
                  guestName="Ahmad Fauzi"
                  mode="preview"
                />
              ) : (
                <div className="h-full flex flex-col items-center justify-center p-6 text-center">
                  <p className="font-serif text-lg text-[#24201C] mb-2">Belum Ada Undangan Aktif</p>
                  <button
                    type="button"
                    onClick={() => onNavigate('create-invitation')}
                    className="px-4 py-2 rounded-xl bg-[#B8894A] text-white text-xs font-medium"
                  >
                    Buat Undangan Pertama Anda
                  </button>
                </div>
              )}
            </div>
          </div>
          {invitations.length > 1 && (
            <div className="mt-3 flex items-center gap-2 flex-wrap justify-center">
              {invitations.slice(0, 4).map((inv) => (
                <button
                  key={inv.id}
                  type="button"
                  onClick={() => onSelectInvitation(inv)}
                  className={`px-3 py-1 rounded-lg text-xs font-medium transition-colors ${
                    activeInvitation?.id === inv.id
                      ? 'bg-[#1E1B18] text-white'
                      : 'bg-[#FFFDF9] border border-[#EAE1D3] text-[#756B61]'
                  }`}
                >
                  {inv.title}
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Right: Digital Invitation Quick Controls (Reference Direction) */}
        <div className="xl:col-span-4 bg-[#FFFDF9] border border-[#EAE1D3] rounded-2xl p-5 space-y-4">
          <div className="flex items-center justify-between gap-2">
            <div>
              <h3 className="font-serif text-lg font-semibold text-[#24201C]">
                Undangan Digital
              </h3>
              <p className="text-xs text-[#756B61] mt-0.5">
                {activeInvitation?.isPublished ? 'Aktif · Situs publik dapat diakses' : 'Draf · Belum dipublikasikan'}
              </p>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('digital-invitation')}
              className="text-xs font-medium text-[#A67C3D] hover:underline whitespace-nowrap"
            >
              Buka Editor
            </button>
          </div>

          {activeInvitation ? (
            <>
              {/* Invitation URL */}
              <div className="p-3 rounded-xl bg-[#FAF7F2] border border-[#EAE1D3] flex items-center justify-between gap-2">
                <div className="min-w-0">
                  <p className="text-[11px] text-[#756B61] flex items-center gap-1.5">
                    <Link2 className="w-3.5 h-3.5 text-[#A67C3D]" /> Tautan Undangan
                  </p>
                  <p className="text-xs font-mono text-[#24201C] truncate mt-0.5">
                    {buildDisplayDomainUrl(activeInvitation.slug, baseDomain)}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={handleCopyUrl}
                  className="p-2 rounded-lg bg-white border border-[#E2D6C3] text-[#24201C] hover:border-[#C69C5D] shrink-0"
                  title="Salin Tautan Undangan"
                >
                  {copiedLink ? <Check className="w-4 h-4 text-emerald-600" /> : <Copy className="w-4 h-4" />}
                </button>
              </div>

              {/* Action Rows */}
              <div className="divide-y divide-[#F0E8DC]">
                <button
                  type="button"
                  onClick={() => onNavigate('my-invitations')}
                  className="w-full py-2.5 flex items-center justify-between text-left hover:bg-[#FAF7F2]/60 px-2 rounded-lg transition-colors"
                >
                  <div className="flex items-center gap-3">
                    <QrCode className="w-4 h-4 text-[#756B61]" />
                    <div>
                      <p className="text-xs font-medium text-[#24201C]">QR Code</p>
                      <p className="text-[11px] text-[#8C8073]">Unduh QR untuk dibagikan &amp; dicetak</p>
                    </div>
                  </div>
                  <ArrowRight className="w-3.5 h-3.5 text-[#9A8F83]" />
                </button>

                <a
                  href={buildWhatsAppShareUrl({
                    coupleTitle: activeInvitation.title,
                    invitationUrl: buildInvitationUrl(activeInvitation.slug),
                  })}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="w-full py-2.5 flex items-center justify-between text-left hover:bg-[#FAF7F2]/60 px-2 rounded-lg transition-colors"
                >
                  <div className="flex items-center gap-3">
                    <Share2 className="w-4 h-4 text-[#1F7A4D]" />
                    <div>
                      <p className="text-xs font-medium text-[#24201C]">Undangan WhatsApp</p>
                      <p className="text-[11px] text-[#8C8073]">Kirim tautan langsung ke tamu</p>
                    </div>
                  </div>
                  <ArrowRight className="w-3.5 h-3.5 text-[#9A8F83]" />
                </a>

                <button
                  type="button"
                  onClick={() => onNavigate('digital-invitation')}
                  className="w-full py-2.5 flex items-center justify-between text-left hover:bg-[#FAF7F2]/60 px-2 rounded-lg transition-colors"
                >
                  <div className="flex items-center gap-3">
                    <Calendar className="w-4 h-4 text-[#756B61]" />
                    <div>
                      <p className="text-xs font-medium text-[#24201C]">Hitung Mundur &amp; Jadwal</p>
                      <p className="text-[11px] text-[#8C8073]">{activeInvitation.content.ceremonyDate}</p>
                    </div>
                  </div>
                  <ArrowRight className="w-3.5 h-3.5 text-[#9A8F83]" />
                </button>

                <button
                  type="button"
                  onClick={() => onNavigate('digital-invitation')}
                  className="w-full py-2.5 flex items-center justify-between text-left hover:bg-[#FAF7F2]/60 px-2 rounded-lg transition-colors"
                >
                  <div className="flex items-center gap-3">
                    <MapPin className="w-4 h-4 text-[#756B61]" />
                    <div>
                      <p className="text-xs font-medium text-[#24201C]">Peta Lokasi</p>
                      <p className="text-[11px] text-[#8C8073] truncate max-w-[180px]">
                        {activeInvitation.content.ceremonyVenue}
                      </p>
                    </div>
                  </div>
                  <ArrowRight className="w-3.5 h-3.5 text-[#9A8F83]" />
                </button>

                <button
                  type="button"
                  onClick={() => onNavigate('gallery')}
                  className="w-full py-2.5 flex items-center justify-between text-left hover:bg-[#FAF7F2]/60 px-2 rounded-lg transition-colors"
                >
                  <div className="flex items-center gap-3">
                    <ImageIcon className="w-4 h-4 text-[#756B61]" />
                    <div>
                      <p className="text-xs font-medium text-[#24201C]">Galeri Foto</p>
                      <p className="text-[11px] text-[#8C8073]">
                        {activeInvitation.content.galleryPhotos?.length || 0} momen pilihan
                      </p>
                    </div>
                  </div>
                  <ArrowRight className="w-3.5 h-3.5 text-[#9A8F83]" />
                </button>

                <div className="py-2.5 px-2 flex items-center justify-between gap-2">
                  <div className="flex items-center gap-3">
                    <Users className="w-4 h-4 text-[#756B61]" />
                    <div>
                      <p className="text-xs font-medium text-[#24201C]">Form RSVP Online</p>
                      <p className="text-[11px] text-[#8C8073]">Kumpulkan konfirmasi kehadiran</p>
                    </div>
                  </div>
                  <button
                    type="button"
                    role="switch"
                    aria-checked={rsvpEnabled}
                    onClick={() => onToggleSectionQuick('rsvp')}
                    className={`w-10 h-5 rounded-full transition-colors p-0.5 ${
                      rsvpEnabled ? 'bg-[#B8894A]' : 'bg-[#D8CFC0]'
                    }`}
                  >
                    <span
                      className={`block w-4 h-4 rounded-full bg-white transition-transform ${
                        rsvpEnabled ? 'translate-x-5' : 'translate-x-0'
                      }`}
                    />
                  </button>
                </div>

                <div className="py-2.5 px-2 flex items-center justify-between gap-2">
                  <div className="flex items-center gap-3">
                    <MessageSquare className="w-4 h-4 text-[#756B61]" />
                    <div>
                      <p className="text-xs font-medium text-[#24201C]">Ucapan Digital</p>
                      <p className="text-[11px] text-[#8C8073]">Tamu dapat mengirim doa &amp; ucapan</p>
                    </div>
                  </div>
                  <button
                    type="button"
                    role="switch"
                    aria-checked={wishesEnabled}
                    onClick={() => onToggleSectionQuick('wishes')}
                    className={`w-10 h-5 rounded-full transition-colors p-0.5 ${
                      wishesEnabled ? 'bg-[#B8894A]' : 'bg-[#D8CFC0]'
                    }`}
                  >
                    <span
                      className={`block w-4 h-4 rounded-full bg-white transition-transform ${
                        wishesEnabled ? 'translate-x-5' : 'translate-x-0'
                      }`}
                    />
                  </button>
                </div>
              </div>

              <button
                type="button"
                onClick={() => onOpenPublicSlug(activeInvitation.slug)}
                className="w-full py-2.5 px-4 rounded-xl border border-[#C69C5D] text-[#A67C3D] hover:bg-[#FAF3E6] text-xs font-semibold inline-flex items-center justify-center gap-2 transition-colors"
              >
                <span>Lihat Pratinjau Tautan Publik</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            </>
          ) : (
            <p className="text-sm text-[#756B61]">Buat proyek undangan untuk mengatur tautan berbagi.</p>
          )}
        </div>
      </section>

      {/* Analytics Chart & Recent Guests / RSVP Split */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-7 bg-[#FFFDF9] border border-[#EAE1D3] rounded-2xl p-5">
          <div className="flex items-center justify-between gap-3 mb-4">
            <div>
              <h3 className="font-serif text-lg font-semibold text-[#24201C]">
                Statistik Kunjungan &amp; Tren RSVP
              </h3>
              <p className="text-xs text-[#756B61]">Perbandingan kunjungan undangan dan konfirmasi kehadiran</p>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('analytics')}
              className="text-xs font-medium text-[#A67C3D] hover:underline whitespace-nowrap"
            >
              Analitik Lengkap
            </button>
          </div>
          <div className="h-60 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={chartData} margin={{ top: 8, right: 12, left: -12, bottom: 0 }}>
                <defs>
                  <linearGradient id="viewsGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#B8894A" stopOpacity={0.28} />
                    <stop offset="95%" stopColor="#B8894A" stopOpacity={0.02} />
                  </linearGradient>
                  <linearGradient id="rsvpGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#4A634D" stopOpacity={0.28} />
                    <stop offset="95%" stopColor="#4A634D" stopOpacity={0.02} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="#EFE7DA" />
                <XAxis dataKey="day" tick={{ fontSize: 11, fill: '#756B61' }} axisLine={false} tickLine={false} />
                <YAxis tick={{ fontSize: 11, fill: '#756B61' }} axisLine={false} tickLine={false} />
                <Tooltip
                  contentStyle={{
                    backgroundColor: '#FFFDF9',
                    borderColor: '#E6DCCB',
                    borderRadius: '12px',
                    fontSize: '12px',
                  }}
                />
                <Area type="monotone" dataKey="views" name="Kunjungan" stroke="#B8894A" strokeWidth={2} fill="url(#viewsGrad)" />
                <Area type="monotone" dataKey="rsvp" name="Konfirmasi Hadir" stroke="#4A634D" strokeWidth={2} fill="url(#rsvpGrad)" />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="lg:col-span-5 bg-[#FFFDF9] border border-[#EAE1D3] rounded-2xl p-5 flex flex-col">
          <div className="flex items-center justify-between gap-2 mb-3">
            <h3 className="font-serif text-lg font-semibold text-[#24201C]">
              Daftar Tamu &amp; RSVP
            </h3>
            <button
              type="button"
              onClick={() => onNavigate('guests')}
              className="text-xs font-medium text-[#A67C3D] hover:underline whitespace-nowrap"
            >
              Lihat Semua
            </button>
          </div>

          <div className="flex items-center gap-1 p-1 bg-[#F4EFE6] rounded-xl mb-4">
            {(
              [
                { id: 'all', label: 'Semua' },
                { id: 'attending', label: 'Hadir' },
                { id: 'not_attending', label: 'Tidak Hadir' },
                { id: 'pending', label: 'Belum RSVP' },
              ] as const
            ).map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setRsvpFilter(tab.id)}
                className={`flex-1 py-1.5 px-2 text-xs font-medium rounded-lg transition-colors whitespace-nowrap ${
                  rsvpFilter === tab.id ? 'bg-white text-[#24201C] shadow-sm' : 'text-[#756B61]'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>

          <div className="divide-y divide-[#F0E8DC] flex-1">
            {mergedGuestFeed.length === 0 ? (
              <div className="py-10 text-center">
                <p className="text-sm text-[#756B61] mb-3">Belum ada data tamu pada filter ini.</p>
                <button
                  type="button"
                  onClick={() => onNavigate('guests')}
                  className="px-4 py-2 rounded-xl bg-[#1E1B18] text-white text-xs font-medium"
                >
                  Tambah Tamu Pertama
                </button>
              </div>
            ) : (
              mergedGuestFeed.map((row) => (
                <div key={row.id} className="py-3 flex items-center justify-between gap-3">
                  <div className="min-w-0">
                    <p className="text-sm font-medium text-[#24201C] truncate">{row.name}</p>
                    <p className="text-xs text-[#8C8073] truncate">{row.sub}</p>
                  </div>
                  <span
                    className={`text-xs font-medium shrink-0 ${
                      row.status === 'attending'
                        ? 'text-[#1F7A4D]'
                        : row.status === 'not_attending'
                          ? 'text-[#B9382C]'
                          : 'text-[#B47818]'
                    }`}
                  >
                    {row.status === 'attending'
                      ? 'Hadir'
                      : row.status === 'not_attending'
                        ? 'Tidak Hadir'
                        : 'Belum RSVP'}
                  </span>
                </div>
              ))
            )}
          </div>
        </div>
      </section>

      {/* Subscription Status Callout */}
      <section className="rounded-2xl border border-[#E6DCCB] bg-gradient-to-r from-[#FFFDF9] via-[#FAF3E5] to-[#FFFDF9] p-5 sm:p-6 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div className="flex items-start gap-3.5">
          <div className="w-10 h-10 rounded-xl bg-[#1E1B18] text-[#DFBA74] flex items-center justify-center shrink-0">
            <Crown className="w-5 h-5" />
          </div>
          <div>
            <p className="text-xs text-[#A67C3D] font-medium">
              Paket Saat Ini · {user.subscriptionTier === 'free' ? 'GRATIS' : user.subscriptionTier.toUpperCase()} ({user.subscriptionStatus === 'active' ? 'Aktif' : user.subscriptionStatus})
            </p>
            <h3 className="font-serif text-lg font-semibold text-[#24201C]">
              {user.subscriptionTier === 'free'
                ? 'Buka semua 10+ template mewah, 500 tamu & fitur RSVP lanjutan'
                : 'Ruang kerja pernikahan premium Anda aktif dan siap digunakan'}
            </h3>
          </div>
        </div>
        <button
          type="button"
          onClick={() => onNavigate('billing')}
          className="px-5 py-2.5 rounded-xl bg-[#B8894A] hover:bg-[#A1753A] text-white text-xs font-semibold transition-colors whitespace-nowrap shrink-0"
        >
          {user.subscriptionTier === 'free' ? 'Mulai Sekarang' : 'Kelola Langganan'}
        </button>
      </section>
    </div>
  );
};
