import React, { useEffect, useState } from 'react';
import {
  Check,
  Copy,
  Download,
  Edit3,
  ExternalLink,
  Globe,
  Plus,
  QrCode,
  Share2,
  Trash2,
} from 'lucide-react';
import { InvitationDoc, SubscriptionPlanDoc, TemplateConfig, UserProfile } from '../../types';
import {
  buildDisplayDomainUrl,
  buildInvitationUrl,
  buildWhatsAppShareUrl,
  generateQrDataUrl,
} from '../../services/apiClient';
import { resolveTemplateById } from '../../data/templateRegistry';
import { resolveEffectiveSubscription } from '../../lib/subscription';

interface MyInvitationsViewProps {
  user: UserProfile;
  plans?: SubscriptionPlanDoc[];
  invitations: InvitationDoc[];
  activeInvitation: InvitationDoc | null;
  templates: TemplateConfig[];
  baseDomain: string;
  initialCreateOpen?: boolean;
  onSelectAndEdit: (inv: InvitationDoc) => void;
  onCreateInvitation: (params: {
    groomName: string;
    brideName: string;
    slug: string;
    templateId: string;
  }) => Promise<void>;
  onDeleteInvitation: (invId: string) => Promise<void>;
  onTogglePublish: (inv: InvitationDoc) => Promise<void>;
  onOpenPublicSlug: (slug: string) => void;
  onUpgradeClick?: () => void;
}

export const MyInvitationsView: React.FC<MyInvitationsViewProps> = ({
  user,
  plans,
  invitations,
  activeInvitation,
  templates,
  baseDomain,
  initialCreateOpen = false,
  onSelectAndEdit,
  onCreateInvitation,
  onDeleteInvitation,
  onTogglePublish,
  onOpenPublicSlug,
  onUpgradeClick,
}) => {
  const entitlement = resolveEffectiveSubscription(user, plans);
  const maxInvitations = entitlement.limits.maxInvitations;
  const allowPremiumTemplates = entitlement.limits.allowPremiumTemplates;
  const quotaReached = invitations.length >= maxInvitations;
  const [showCreate, setShowCreate] = useState(initialCreateOpen);
  const [groomName, setGroomName] = useState('');
  const [brideName, setBrideName] = useState('');
  const [slug, setSlug] = useState('');
  const [templateId, setTemplateId] = useState(templates[0]?.id || 'tpl-classic-ivory');
  const [creating, setCreating] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [copiedId, setCopiedId] = useState<string | null>(null);

  // QR & Personalized Guest Link modal
  const [shareTarget, setShareTarget] = useState<InvitationDoc | null>(null);
  const [customGuestName, setCustomGuestName] = useState('Ahmad Fauzi');
  const [qrUrl, setQrUrl] = useState('');

  useEffect(() => {
    setShowCreate(initialCreateOpen);
  }, [initialCreateOpen]);

  useEffect(() => {
    if (!shareTarget) return;
    const url = buildInvitationUrl(shareTarget.slug, customGuestName);
    generateQrDataUrl(url)
      .then(setQrUrl)
      .catch(() => setQrUrl(''));
  }, [shareTarget, customGuestName]);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!groomName.trim() || !brideName.trim()) return;
    setCreating(true);
    setError(null);
    try {
      await onCreateInvitation({
        groomName: groomName.trim(),
        brideName: brideName.trim(),
        slug: slug.trim() || `${groomName.trim()}-${brideName.trim()}`,
        templateId,
      });
      setGroomName('');
      setBrideName('');
      setSlug('');
      setShowCreate(false);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Gagal membuat undangan.');
    } finally {
      setCreating(false);
    }
  };

  return (
    <div className="space-y-6 min-w-0 overflow-x-clip">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="font-serif text-2xl sm:text-3xl font-semibold text-[#24201C]">
            Undangan Saya
          </h1>
          <p className="text-sm text-[#756B61] mt-1">
            Kelola seluruh proyek undangan pernikahan digital Anda · Kuota paket{' '}
            <strong className="text-[#24201C] uppercase">{entitlement.effectiveTier}</strong>:{' '}
            <strong className={quotaReached ? 'text-amber-700' : 'text-[#24201C]'}>
              {invitations.length} / {maxInvitations} proyek
            </strong>
            .
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2 shrink-0">
          {quotaReached && onUpgradeClick && (
            <button
              type="button"
              onClick={onUpgradeClick}
              className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-[#B8894A] hover:bg-[#A1753A] text-white text-xs font-semibold whitespace-nowrap"
            >
              Upgrade Kuota
            </button>
          )}
          <button
            type="button"
            onClick={() => {
              if (quotaReached) {
                setError(
                  `Kuota proyek paket ${entitlement.effectiveTier.toUpperCase()} telah penuh (${invitations.length}/${maxInvitations}). Upgrade paket untuk membuat lebih banyak undangan.`
                );
                setShowCreate(true);
                return;
              }
              setError(null);
              setShowCreate((v) => !v);
            }}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#1E1B18] text-white text-xs font-semibold hover:bg-[#322D28] whitespace-nowrap"
          >
            <Plus className="w-4 h-4 text-[#DFBA74]" />
            <span>Proyek Undangan Baru</span>
          </button>
        </div>
      </div>

      {/* Create New Invitation Card */}
      {showCreate && (
        <form
          onSubmit={handleCreate}
          className="bg-[#FFFDF9] border border-[#DFC9A4] rounded-2xl p-6 space-y-4"
        >
          <div className="flex items-center justify-between">
            <h2 className="font-serif text-lg font-semibold text-[#24201C]">
              Buat Undangan Pernikahan Digital Baru
            </h2>
            <button
              type="button"
              onClick={() => setShowCreate(false)}
              className="text-xs text-[#756B61] hover:text-[#24201C]"
            >
              Batal
            </button>
          </div>

          {error && (
            <div className="p-3 rounded-xl bg-red-50 border border-red-200 text-xs text-red-800">
              {error}
            </div>
          )}

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 text-xs">
            <div>
              <label className="block text-[#595047] font-medium mb-1">Nama Mempelai Pria</label>
              <input
                type="text"
                required
                value={groomName}
                onChange={(e) => {
                  setGroomName(e.target.value);
                  if (!slug) setSlug(`${e.target.value}-${brideName}`.toLowerCase().replace(/[^a-z0-9-]/g, ''));
                }}
                placeholder="mis. Rizky"
                className="w-full px-3.5 py-2.5 rounded-xl border border-[#E4D9C7] bg-white text-sm"
              />
            </div>
            <div>
              <label className="block text-[#595047] font-medium mb-1">Nama Mempelai Wanita</label>
              <input
                type="text"
                required
                value={brideName}
                onChange={(e) => setBrideName(e.target.value)}
                placeholder="mis. Sinta"
                className="w-full px-3.5 py-2.5 rounded-xl border border-[#E4D9C7] bg-white text-sm"
              />
            </div>
            <div>
              <label className="block text-[#595047] font-medium mb-1">Slug URL Kustom</label>
              <input
                type="text"
                value={slug}
                onChange={(e) => setSlug(e.target.value.toLowerCase().replace(/[^a-z0-9-]/g, ''))}
                placeholder="rizky-sinta"
                className="w-full px-3.5 py-2.5 rounded-xl border border-[#E4D9C7] bg-white text-sm font-mono"
              />
            </div>
            <div>
              <label className="block text-[#595047] font-medium mb-1">Template Awal</label>
              <select
                value={templateId}
                onChange={(e) => setTemplateId(e.target.value)}
                className="w-full px-3 py-2.5 rounded-xl border border-[#E4D9C7] bg-white text-sm"
              >
                {templates.map((t) => {
                  const locked = t.isPremium && !allowPremiumTemplates;
                  return (
                    <option key={t.id} value={t.id} disabled={locked}>
                      {t.name} ({t.isPremium ? (locked ? 'Premium - Perlu Upgrade' : 'Premium') : 'Gratis'})
                    </option>
                  );
                })}
              </select>
            </div>
          </div>

          <div className="flex justify-end">
            <button
              type="submit"
              disabled={creating}
              className="px-5 py-2.5 rounded-xl bg-[#B8894A] hover:bg-[#A1753A] text-white text-xs font-semibold disabled:opacity-60"
            >
              {creating ? 'Membuat Proyek...' : 'Buat & Buka Editor'}
            </button>
          </div>
        </form>
      )}

      {/* Invitations Grid */}
      {invitations.length === 0 ? (
        <div className="bg-[#FFFDF9] border border-[#EAE1D3] rounded-2xl p-12 text-center">
          <h3 className="font-serif text-xl text-[#24201C]">Belum Ada Undangan Pernikahan</h3>
          <p className="text-sm text-[#756B61] mt-1 mb-5">
            Buat undangan digital pertama Anda untuk membuka pratinjau langsung, pelacakan RSVP, dan berbagi QR code.
          </p>
          <button
            type="button"
            onClick={() => setShowCreate(true)}
            className="px-5 py-2.5 rounded-xl bg-[#B8894A] text-white text-xs font-semibold"
          >
            Buat Undangan Pertama
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5">
          {invitations.map((inv) => {
            const tpl = resolveTemplateById(templates, inv.templateId);
            const isSelected = activeInvitation?.id === inv.id;
            const liveUrl = buildInvitationUrl(inv.slug);
            return (
              <div
                key={inv.id}
                className={`bg-[#FFFDF9] border rounded-2xl overflow-hidden flex flex-col ${
                  isSelected ? 'border-[#B8894A] ring-2 ring-[#B8894A]/15' : 'border-[#EAE1D3]'
                }`}
              >
                <div
                  className="p-5 border-b flex items-center justify-between"
                  style={{
                    backgroundColor: tpl.theme.background,
                    borderColor: tpl.theme.border,
                    color: tpl.theme.text,
                  }}
                >
                  <div>
                    <p className="text-[11px] opacity-75">{tpl.name}</p>
                    <h3
                      className="text-2xl font-semibold mt-0.5"
                      style={{ fontFamily: tpl.typography.displayFont, color: tpl.theme.primary }}
                    >
                      {inv.title}
                    </h3>
                    <p className="text-xs opacity-75 mt-1">{inv.content.ceremonyDate}</p>
                  </div>
                  <div className="text-right text-xs">
                    <p className="font-mono font-semibold tabular-nums">{inv.viewCount || 0}</p>
                    <p className="text-[11px] opacity-70">Kunjungan</p>
                  </div>
                </div>

                <div className="p-4 flex-1 flex flex-col justify-between space-y-4">
                  <div className="space-y-2">
                    <div className="flex items-center justify-between text-xs">
                      <span className="text-[#756B61]">Status</span>
                      <span className={`font-medium ${inv.isPublished ? 'text-[#1F7A4D]' : 'text-[#B47818]'}`}>
                        {inv.isPublished ? 'Tayang Publik' : 'Draf'}
                      </span>
                    </div>
                    <div className="p-2.5 rounded-xl bg-[#FAF7F2] border border-[#EAE1D3] flex items-center justify-between gap-2">
                      <span className="text-xs font-mono text-[#24201C] truncate">
                        {buildDisplayDomainUrl(inv.slug, baseDomain)}
                      </span>
                      <button
                        type="button"
                        onClick={() => {
                          navigator.clipboard?.writeText(liveUrl).catch(() => {});
                          setCopiedId(inv.id);
                          window.setTimeout(() => setCopiedId(null), 1600);
                        }}
                        className="p-1.5 rounded-lg bg-white border border-[#E4D9C7] shrink-0"
                        title="Salin Tautan"
                      >
                        {copiedId === inv.id ? (
                          <Check className="w-3.5 h-3.5 text-emerald-600" />
                        ) : (
                          <Copy className="w-3.5 h-3.5 text-[#595047]" />
                        )}
                      </button>
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-2">
                    <button
                      type="button"
                      onClick={() => onSelectAndEdit(inv)}
                      className="py-2 px-3 rounded-xl bg-[#1E1B18] text-white text-xs font-medium inline-flex items-center justify-center gap-1.5 hover:bg-[#322D28]"
                    >
                      <Edit3 className="w-3.5 h-3.5" /> Edit Desain
                    </button>
                    <button
                      type="button"
                      onClick={() => onOpenPublicSlug(inv.slug)}
                      className="py-2 px-3 rounded-xl border border-[#E4D9C7] text-[#24201C] text-xs font-medium inline-flex items-center justify-center gap-1.5 hover:border-[#C69C5D]"
                    >
                      <ExternalLink className="w-3.5 h-3.5" /> Lihat Situs
                    </button>
                    <button
                      type="button"
                      onClick={() => setShareTarget(inv)}
                      className="py-2 px-3 rounded-xl border border-[#E4D9C7] text-[#24201C] text-xs font-medium inline-flex items-center justify-center gap-1.5 hover:border-[#C69C5D]"
                    >
                      <QrCode className="w-3.5 h-3.5" /> QR &amp; Bagikan
                    </button>
                    <div className="flex gap-1.5">
                      <button
                        type="button"
                        onClick={() => onTogglePublish(inv)}
                        className="flex-1 py-2 px-2 rounded-xl border border-[#E4D9C7] text-[#24201C] text-xs font-medium inline-flex items-center justify-center gap-1 hover:border-[#C69C5D]"
                      >
                        <Globe className="w-3.5 h-3.5" /> {inv.isPublished ? 'Jadikan Draf' : 'Publikasi'}
                      </button>
                      <button
                        type="button"
                        onClick={() => onDeleteInvitation(inv.id)}
                        className="p-2 rounded-xl border border-[#E4D9C7] text-red-600 hover:bg-red-50"
                        title="Hapus Proyek"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Personalized Link + QR Code Modal */}
      {shareTarget && (
        <div className="fixed inset-0 z-50 bg-black/60 flex items-center justify-center p-4">
          <div className="bg-[#FFFDF9] border border-[#E6DCCB] rounded-2xl max-w-md w-full p-6 space-y-4 shadow-xl">
            <div className="flex items-center justify-between">
              <h3 className="font-serif text-lg font-semibold text-[#24201C]">
                Bagikan {shareTarget.title}
              </h3>
              <button
                type="button"
                onClick={() => setShareTarget(null)}
                className="text-xs text-[#756B61] hover:text-[#24201C]"
              >
                Tutup
              </button>
            </div>

            <div>
              <label className="block text-xs font-medium text-[#595047] mb-1">
                Personalisasi untuk Nama Tamu (?to=...)
              </label>
              <input
                type="text"
                value={customGuestName}
                onChange={(e) => setCustomGuestName(e.target.value)}
                placeholder="mis. Ahmad Fauzi"
                className="w-full px-3.5 py-2 rounded-xl border border-[#E4D9C7] bg-white text-sm"
              />
            </div>

            <div className="p-3 rounded-xl bg-[#FAF7F2] border border-[#EAE1D3] text-xs font-mono break-all text-[#24201C]">
              {buildInvitationUrl(shareTarget.slug, customGuestName)}
            </div>

            {qrUrl && (
              <div className="flex flex-col items-center py-2">
                <img
                  src={qrUrl}
                  alt="QR Code Personal"
                  className="w-44 h-44 rounded-xl border border-[#EAE1D3] p-2 bg-white"
                />
                <a
                  href={qrUrl}
                  download={`e-moment-${shareTarget.slug}.png`}
                  className="mt-2 inline-flex items-center gap-1.5 text-xs font-medium text-[#A67C3D] hover:underline"
                >
                  <Download className="w-3.5 h-3.5" /> Unduh QR Code Resolusi Tinggi
                </a>
              </div>
            )}

            <div className="grid grid-cols-2 gap-2.5 pt-2">
              <button
                type="button"
                onClick={() => {
                  navigator.clipboard
                    ?.writeText(buildInvitationUrl(shareTarget.slug, customGuestName))
                    .catch(() => {});
                  setCopiedId('modal');
                  window.setTimeout(() => setCopiedId(null), 1600);
                }}
                className="py-2.5 px-4 rounded-xl border border-[#E4D9C7] text-xs font-medium text-[#24201C] inline-flex items-center justify-center gap-1.5"
              >
                {copiedId === 'modal' ? <Check className="w-4 h-4 text-emerald-600" /> : <Copy className="w-4 h-4" />}
                <span>{copiedId === 'modal' ? 'Tersalin' : 'Salin Tautan'}</span>
              </button>
              <a
                href={buildWhatsAppShareUrl({
                  guestName: customGuestName,
                  coupleTitle: shareTarget.title,
                  invitationUrl: buildInvitationUrl(shareTarget.slug, customGuestName),
                })}
                target="_blank"
                rel="noopener noreferrer"
                className="py-2.5 px-4 rounded-xl bg-[#1F7A4D] text-white text-xs font-medium inline-flex items-center justify-center gap-1.5"
              >
                <Share2 className="w-4 h-4" /> Kirim WhatsApp
              </a>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
