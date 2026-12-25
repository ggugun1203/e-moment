import React, { useMemo, useState } from 'react';
import {
  Check,
  Crown,
  Eye,
  Heart,
  Monitor,
  Search,
  Smartphone,
  Sparkles,
  X,
} from 'lucide-react';
import {
  TEMPLATE_STYLE_GROUPS,
  TemplateStyleGroupId,
  getTemplateStyleGroup,
  getTemplateStyleLabel,
} from '../../data/templateRegistry';
import {
  InvitationDoc,
  SubscriptionPlanDoc,
  TemplateConfig,
  UserProfile,
} from '../../types';
import { InvitationRenderer } from '../invitation/InvitationRenderer';
import { DEFAULT_INVITATION_SECTIONS, createDefaultInvitationContent } from '../../data/defaultData';
import { resolveEffectiveSubscription } from '../../lib/subscription';
import { TemplateSplashThumbnail } from './TemplateSplashThumbnail';
import { ConfirmDialog } from '../ui/ConfirmDialog';

interface TemplateGalleryViewProps {
  templates: TemplateConfig[];
  user: UserProfile;
  plans?: SubscriptionPlanDoc[];
  activeInvitation: InvitationDoc | null;
  onToggleFavorite: (templateId: string) => Promise<void>;
  onSelectTemplate: (template: TemplateConfig) => Promise<void>;
  onUpgradeClick?: () => void;
}

export const TemplateGalleryView: React.FC<TemplateGalleryViewProps> = ({
  templates,
  user,
  plans,
  activeInvitation,
  onToggleFavorite,
  onSelectTemplate,
  onUpgradeClick,
}) => {
  const [search, setSearch] = useState('');
  const [selectedGroup, setSelectedGroup] = useState<TemplateStyleGroupId | 'All' | 'Favorites'>('All');
  const [tierFilter, setTierFilter] = useState<'all' | 'free' | 'premium'>('all');
  const [previewTemplate, setPreviewTemplate] = useState<TemplateConfig | null>(null);
  const [previewDevice, setPreviewDevice] = useState<'mobile' | 'desktop'>('mobile');
  const [applyingId, setApplyingId] = useState<string | null>(null);
  const [confirmTemplate, setConfirmTemplate] = useState<TemplateConfig | null>(null);
  const [notice, setNotice] = useState<{ type: 'error' | 'success'; text: string } | null>(null);
  const [expandedGroups, setExpandedGroups] = useState<Record<string, boolean>>({});

  const favSet = useMemo(() => new Set(user.favoriteTemplates || []), [user.favoriteTemplates]);
  const entitlement = useMemo(() => resolveEffectiveSubscription(user, plans), [user, plans]);
  const canUsePremium = entitlement.limits.allowPremiumTemplates;

  const freeCount = useMemo(() => templates.filter((t) => !t.isPremium).length, [templates]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return templates.filter((t) => {
      if (selectedGroup === 'Favorites' && !favSet.has(t.id)) return false;
      if (selectedGroup !== 'All' && selectedGroup !== 'Favorites' && getTemplateStyleGroup(t) !== selectedGroup) {
        return false;
      }
      if (tierFilter === 'free' && t.isPremium) return false;
      if (tierFilter === 'premium' && !t.isPremium) return false;
      if (q) {
        const hay = `${t.name} ${t.category} ${t.description}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [templates, search, selectedGroup, tierFilter, favSet]);

  const groupedSections = useMemo(() => {
    return TEMPLATE_STYLE_GROUPS.map((meta) => ({
      meta,
      items: filtered.filter((t) => getTemplateStyleGroup(t) === meta.id),
    })).filter((g) => g.items.length > 0);
  }, [filtered]);

  const previewInvitation: InvitationDoc = useMemo(() => {
    if (activeInvitation) return activeInvitation;
    return {
      id: 'preview-sample',
      ownerId: user.uid,
      slug: 'rizky-sinta',
      title: 'Rizky & Sinta',
      templateId: previewTemplate?.id || templates[0]?.id || 'tpl-classic-ivory',
      isPublished: true,
      content: createDefaultInvitationContent('Rizky', 'Sinta'),
      sections: DEFAULT_INVITATION_SECTIONS,
      music: { enabled: true, trackTitle: 'Clair de Lune', artist: 'e-Moment', autoplayOnOpen: false },
      viewCount: 0,
    };
  }, [activeInvitation, previewTemplate, templates, user.uid]);

  const handleUseTemplate = async (tpl: TemplateConfig) => {
    setApplyingId(tpl.id);
    setNotice(null);
    try {
      await onSelectTemplate(tpl);
      setNotice({ type: 'success', text: `Template "${tpl.name}" berhasil diterapkan ke undangan aktif Anda.` });
      setPreviewTemplate(null);
    } catch (err) {
      setNotice({
        type: 'error',
        text: err instanceof Error ? err.message : 'Gagal menerapkan template ini.',
      });
    } finally {
      setApplyingId(null);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div>
          <h1 className="font-serif text-2xl sm:text-3xl font-semibold text-[#24201C]">
            Galeri Template
          </h1>
          <p className="text-sm text-[#756B61] mt-1">
            {templates.length} desain undangan pernikahan modular yang dirender secara dinamis oleh mesin undangan terpadu.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2 w-full md:w-auto">
          <div className="relative flex-1 sm:flex-none min-w-0">
            <Search className="w-4 h-4 text-[#8C8073] absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Cari template..."
              className="pl-9 pr-3.5 py-2 rounded-xl bg-[#FFFDF9] border border-[#E4D9C7] text-sm w-full sm:w-56 focus:outline-none focus:border-[#C69C5D]"
            />
          </div>
          <div className="flex items-center gap-1 p-1 bg-[#F4EFE6] rounded-xl">
            {(
              [
                { id: 'all', label: 'Semua' },
                { id: 'free', label: `Gratis (${freeCount})` },
                { id: 'premium', label: 'Premium' },
              ] as const
            ).map((tier) => (
              <button
                key={tier.id}
                type="button"
                onClick={() => setTierFilter(tier.id)}
                className={`px-3 py-1.5 text-xs font-medium rounded-lg transition-colors whitespace-nowrap ${
                  tierFilter === tier.id ? 'bg-white text-[#24201C] shadow-sm' : 'text-[#756B61]'
                }`}
              >
                {tier.label}
              </button>
            ))}
          </div>
        </div>
      </div>

      {notice && (
        <div
          className={`px-4 py-3 rounded-xl text-sm border ${
            notice.type === 'error'
              ? 'bg-red-50 border-red-200 text-red-800'
              : 'bg-emerald-50 border-emerald-200 text-emerald-800'
          }`}
        >
          {notice.text}
        </div>
      )}

      {/* Style-Group Filter Strip */}
      <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
        <button
          type="button"
          onClick={() => setSelectedGroup('All')}
          className={`px-3.5 py-2 rounded-xl text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
            selectedGroup === 'All'
              ? 'bg-[#1E1B18] text-white'
              : 'bg-[#FFFDF9] border border-[#EAE1D3] text-[#6B6156] hover:border-[#C69C5D]'
          }`}
        >
          Semua Gaya
        </button>
        {TEMPLATE_STYLE_GROUPS.map((group) => (
          <button
            key={group.id}
            type="button"
            onClick={() => setSelectedGroup(group.id)}
            className={`px-3.5 py-2 rounded-xl text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
              selectedGroup === group.id
                ? 'bg-[#1E1B18] text-white'
                : 'bg-[#FFFDF9] border border-[#EAE1D3] text-[#6B6156] hover:border-[#C69C5D]'
            }`}
          >
            {group.shortLabel}
          </button>
        ))}
        <button
          type="button"
          onClick={() => setSelectedGroup('Favorites')}
          className={`px-3.5 py-2 rounded-xl text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
            selectedGroup === 'Favorites'
              ? 'bg-[#1E1B18] text-white'
              : 'bg-[#FFFDF9] border border-[#EAE1D3] text-[#6B6156] hover:border-[#C69C5D]'
          }`}
        >
          Favorit
        </button>
      </div>

      {/* Template Catalog (Grouped by Style) */}
      {filtered.length === 0 ? (
        <div className="bg-[#FFFDF9] border border-[#EAE1D3] rounded-2xl p-12 text-center">
          <p className="font-serif text-lg text-[#24201C]">Tidak ada template yang cocok dengan filter Anda</p>
          <button
            type="button"
            onClick={() => {
              setSearch('');
              setSelectedGroup('All');
              setTierFilter('all');
            }}
            className="mt-4 px-4 py-2 rounded-xl bg-[#1E1B18] text-white text-xs font-medium"
          >
            Atur Ulang Filter
          </button>
        </div>
      ) : (
        <div className="space-y-10">
          {(selectedGroup === 'All' && search.trim() === ''
            ? groupedSections
            : [{ meta: null, items: filtered }]
          ).map((section) => {
            const groupId = section.meta?.id || 'filtered';
            const isExpanded = Boolean(expandedGroups[groupId]);
            const shouldCollapse =
              section.meta !== null &&
              !isExpanded &&
              section.items.length > 4 &&
              section.meta.id !== 'free-simple';
            const visibleItems = shouldCollapse ? section.items.slice(0, 4) : section.items;

            return (
              <section key={groupId} className="space-y-4">
                {section.meta && (
                  <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-2 pb-3 border-b border-[#E5DAC8]">
                    <div>
                      <h2 className="font-serif text-xl sm:text-2xl font-semibold text-[#24201C] flex items-center gap-2">
                        <span>{section.meta.label}</span>
                        <span className="text-xs font-sans font-medium text-[#8C8073] tabular-nums">
                          ({section.items.length})
                        </span>
                      </h2>
                      <p className="text-xs text-[#756B61] mt-0.5">{section.meta.description}</p>
                    </div>
                    {section.items.length > 4 && section.meta.id !== 'free-simple' && (
                      <button
                        type="button"
                        onClick={() =>
                          setExpandedGroups((prev) => ({ ...prev, [groupId]: !prev[groupId] }))
                        }
                        className="text-xs font-semibold text-[#9A7136] hover:text-[#7A5828] whitespace-nowrap self-start sm:self-auto"
                      >
                        {isExpanded ? 'Ringkas' : `Lihat semua (${section.items.length})`}
                      </button>
                    )}
                  </div>
                )}

                <div className="grid grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-3 sm:gap-5">
                  {visibleItems.map((tpl) => {
                    const isFav = favSet.has(tpl.id);
                    const isSelected = activeInvitation?.templateId === tpl.id;
                    const isLocked = tpl.isPremium && !canUsePremium;
                    return (
                      <article
                        key={tpl.id}
                        style={{ contentVisibility: 'auto', containIntrinsicSize: 'auto 380px' }}
                        className={`bg-[#FFFDF9] border rounded-xl sm:rounded-2xl overflow-hidden flex flex-col transition-all ${
                          isSelected
                            ? 'border-[#B8894A] ring-2 ring-[#B8894A]/20'
                            : 'border-[#EAE1D3] hover:border-[#C69C5D]'
                        }`}
                      >
                        {/* Live Mobile Splash-Screen Mockup Thumbnail */}
                        <div
                          onClick={() => setPreviewTemplate(tpl)}
                          role="button"
                          tabIndex={0}
                          onKeyDown={(e) => {
                            if (e.key === 'Enter' || e.key === ' ') {
                              e.preventDefault();
                              setPreviewTemplate(tpl);
                            }
                          }}
                          aria-label={`Lihat pratinjau ${tpl.name}`}
                          className="group relative aspect-[3/4] overflow-hidden cursor-pointer border-b border-[#EFE6D8]"
                          style={{ backgroundColor: tpl.theme.background }}
                        >
                          <div className="w-full h-full transition-transform duration-700 ease-out group-hover:scale-[1.03]">
                            <TemplateSplashThumbnail
                              template={tpl}
                              groomName={activeInvitation?.content.groomName || 'Rizky'}
                              brideName={activeInvitation?.content.brideName || 'Sinta'}
                              coverPhoto={activeInvitation?.content.coverPhoto || undefined}
                              showPhoneFrame
                            />
                          </div>

                          {/* Top-Right Favorite Toggle */}
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              onToggleFavorite(tpl.id);
                            }}
                            aria-label={isFav ? 'Hapus dari favorit' : 'Simpan ke favorit'}
                            className="absolute top-2 right-2 sm:top-3 sm:right-3 z-20 w-7 h-7 sm:w-8 sm:h-8 rounded-full bg-white/92 border border-[#E6DCCB] flex items-center justify-center text-[#24201C] hover:scale-105 transition-transform shadow-sm"
                          >
                            <Heart
                              className={`w-3.5 h-3.5 sm:w-4 sm:h-4 ${
                                isFav ? 'fill-[#C84B5A] text-[#C84B5A]' : 'text-[#756B61]'
                              }`}
                            />
                          </button>
                        </div>

                        {/* Metadata & Actions */}
                        <div className="p-2.5 sm:p-4 flex-1 flex flex-col">
                          <div className="flex items-center justify-between gap-1 text-[10px] sm:text-xs text-[#8C8073] mb-0.5 sm:mb-1">
                            <span className="truncate">
                              {getTemplateStyleLabel(tpl)}
                            </span>
                            <span className="inline-flex items-center gap-0.5 sm:gap-1 font-medium text-[#A67C3D] shrink-0">
                              {tpl.isPremium && <Crown className="w-3 h-3 sm:w-3.5 sm:h-3.5" />}
                              {tpl.isPremium ? 'Premium' : 'Gratis'}
                            </span>
                          </div>
                          <h4 className="font-serif text-xs sm:text-base font-semibold text-[#24201C] truncate">
                            {tpl.name}
                          </h4>

                          {/* Color Swatches (desktop/tablet) */}
                          <div className="hidden sm:flex items-center gap-1.5 mt-3 mb-4">
                            {[
                              tpl.theme.background,
                              tpl.theme.primary,
                              tpl.theme.secondary,
                              tpl.theme.text,
                            ].map((hex, idx) => (
                              <span
                                key={`${tpl.id}-swatch-${idx}`}
                                className="w-4 h-4 rounded-full border border-black/15"
                                style={{ backgroundColor: hex }}
                                title={hex}
                              />
                            ))}
                            <span className="text-[11px] text-[#8C8073] ml-1 truncate">
                              {tpl.typography.displayFont.split(',')[0].replace(/"/g, '')}
                            </span>
                          </div>

                          <div className="grid grid-cols-2 gap-1.5 sm:gap-2 mt-2.5 sm:mt-auto">
                            <button
                              type="button"
                              onClick={() => setPreviewTemplate(tpl)}
                              className="py-1.5 sm:py-2 px-1.5 sm:px-3 rounded-lg sm:rounded-xl border border-[#E4D9C7] text-[11px] sm:text-xs font-medium text-[#24201C] hover:border-[#C69C5D] inline-flex items-center justify-center gap-1 whitespace-nowrap"
                            >
                              <Eye className="w-3 h-3 sm:w-3.5 sm:h-3.5 shrink-0" />
                              <span className="hidden sm:inline">Pratinjau</span>
                              <span className="sm:hidden">Lihat</span>
                            </button>
                            <button
                              type="button"
                              disabled={applyingId === tpl.id}
                              onClick={() => {
                                if (isLocked) {
                                  setNotice({
                                    type: 'error',
                                    text: `Template "${tpl.name}" khusus untuk paket Premium dan Enterprise.`,
                                  });
                                  onUpgradeClick?.();
                                  return;
                                }
                                setConfirmTemplate(tpl);
                              }}
                              className={`py-1.5 sm:py-2 px-1.5 sm:px-3 rounded-lg sm:rounded-xl text-[11px] sm:text-xs font-medium inline-flex items-center justify-center gap-1 whitespace-nowrap transition-colors ${
                                isSelected
                                  ? 'bg-[#2F7D57] text-white'
                                  : isLocked
                                    ? 'bg-[#B8894A] text-white hover:bg-[#A1753A]'
                                    : 'bg-[#1E1B18] text-white hover:bg-[#322D28]'
                              }`}
                            >
                              {isSelected ? (
                                <Check className="w-3 h-3 sm:w-3.5 sm:h-3.5 shrink-0" />
                              ) : isLocked ? (
                                <Crown className="w-3 h-3 sm:w-3.5 sm:h-3.5 shrink-0" />
                              ) : (
                                <Sparkles className="w-3 h-3 sm:w-3.5 sm:h-3.5 shrink-0" />
                              )}
                              <span>
                                {applyingId === tpl.id
                                  ? 'Memproses'
                                  : isSelected
                                    ? 'Aktif'
                                    : isLocked
                                      ? 'Upgrade'
                                      : 'Pakai'}
                              </span>
                            </button>
                          </div>
                        </div>
                      </article>
                    );
                  })}
                </div>
              </section>
            );
          })}
        </div>
      )}

      {/* Full Interactive Preview Modal (Mobile & Desktop) */}
      {previewTemplate && (
        <div className="fixed inset-0 z-50 bg-black/65 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-[#FAF7F2] rounded-2xl border border-[#E6DCCB] w-full max-w-5xl h-[90vh] flex flex-col overflow-hidden shadow-2xl">
            <div className="px-5 py-3.5 bg-[#FFFDF9] border-b border-[#EAE1D3] flex flex-wrap items-center justify-between gap-3">
              <div>
                <h3 className="font-serif text-lg font-semibold text-[#24201C]">
                  {previewTemplate.name}
                </h3>
                <p className="text-xs text-[#756B61]">
                  {getTemplateStyleLabel(previewTemplate)} ·{' '}
                  {previewTemplate.isPremium ? 'Template Premium' : 'Template Gratis'}
                </p>
              </div>
              <div className="flex items-center gap-2">
                <div className="flex items-center gap-1 p-1 bg-[#F4EFE6] rounded-xl">
                  <button
                    type="button"
                    onClick={() => setPreviewDevice('mobile')}
                    className={`px-3 py-1.5 rounded-lg text-xs font-medium inline-flex items-center gap-1.5 ${
                      previewDevice === 'mobile' ? 'bg-white text-[#24201C] shadow-sm' : 'text-[#756B61]'
                    }`}
                  >
                    <Smartphone className="w-3.5 h-3.5" /> Ponsel
                  </button>
                  <button
                    type="button"
                    onClick={() => setPreviewDevice('desktop')}
                    className={`px-3 py-1.5 rounded-lg text-xs font-medium inline-flex items-center gap-1.5 ${
                      previewDevice === 'desktop' ? 'bg-white text-[#24201C] shadow-sm' : 'text-[#756B61]'
                    }`}
                  >
                    <Monitor className="w-3.5 h-3.5" /> Desktop
                  </button>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    if (previewTemplate.isPremium && !canUsePremium) {
                      setPreviewTemplate(null);
                      setNotice({
                        type: 'error',
                        text: `Template "${previewTemplate.name}" khusus paket Premium dan Enterprise. Upgrade untuk menerapkannya.`,
                      });
                      onUpgradeClick?.();
                      return;
                    }
                    setConfirmTemplate(previewTemplate);
                  }}
                  className="px-4 py-2 rounded-xl bg-[#B8894A] hover:bg-[#A1753A] text-white text-xs font-semibold inline-flex items-center gap-1.5"
                >
                  {previewTemplate.isPremium && !canUsePremium && <Crown className="w-3.5 h-3.5" />}
                  <span>
                    {previewTemplate.isPremium && !canUsePremium
                      ? 'Upgrade ke Premium'
                      : 'Pilih & Sesuaikan'}
                  </span>
                </button>
                <button
                  type="button"
                  onClick={() => setPreviewTemplate(null)}
                  className="p-2 rounded-xl border border-[#E6DCCB] text-[#756B61] hover:text-[#24201C]"
                  aria-label="Tutup pratinjau"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>

            <div className="flex-1 min-h-0 overflow-hidden p-6 flex justify-center bg-[#EFEAE0]">
              <div
                className={`transition-all bg-white shadow-xl h-full min-h-0 overflow-y-auto overscroll-contain ${
                  previewDevice === 'mobile'
                    ? 'w-[375px] max-w-full rounded-[32px] border-[6px] border-[#1E1B18]'
                    : 'w-full max-w-3xl rounded-2xl border border-[#DCD2C2]'
                }`}
              >
                <InvitationRenderer
                  invitation={{ ...previewInvitation, styleOverrides: {} }}
                  template={previewTemplate}
                  guestName="Ahmad Fauzi"
                  mode="preview"
                />
              </div>
            </div>
          </div>
        </div>
      )}
      <ConfirmDialog
        open={Boolean(confirmTemplate)}
        title="Konfirmasi Ganti Template"
        description={
          confirmTemplate
            ? `Apakah Anda yakin ingin menerapkan template "${confirmTemplate.name}" ke undangan "${activeInvitation?.title || 'aktif Anda'}"?`
            : ''
        }
        confirmLabel="Ya, Terapkan Template"
        cancelLabel="Batal"
        busy={Boolean(confirmTemplate && applyingId === confirmTemplate.id)}
        onCancel={() => setConfirmTemplate(null)}
        onConfirm={async () => {
          if (!confirmTemplate) return;
          const target = confirmTemplate;
          setConfirmTemplate(null);
          await handleUseTemplate(target);
        }}
      />
    </div>
  );
};
