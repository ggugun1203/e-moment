import React, { useEffect, useState } from 'react';
import { ArrowLeft } from 'lucide-react';
import { LuxuryLoader } from '../components/ui/LuxuryLoader';
import { InvitationDoc, TemplateConfig, WishDoc } from '../types';
import {
  fetchPublicInvitationBySlug,
  fetchPublicWishes,
  fetchPublishedTemplates,
  incrementPublicInvitationView,
  submitPublicRsvp,
  submitPublicWish,
} from '../services/firestoreService';
import { INITIAL_TEMPLATES, resolveTemplateById } from '../data/templateRegistry';
import { DEFAULT_INVITATION_SECTIONS, createDefaultInvitationContent } from '../data/defaultData';
import { InvitationRenderer } from '../components/invitation/InvitationRenderer';
import { GENERATED_ASSETS } from '../lib/assets';
import { getMistyVisualPack, isMistyBotanicalVariant } from '../lib/mistyThemes';
import { getCarouselThemePack, isCarouselPhotoVariant } from '../lib/carouselThemes';

interface PublicInvitationPageProps {
  slug: string;
  guestName?: string;
  onBackToApp: () => void;
}

export const PublicInvitationPage: React.FC<PublicInvitationPageProps> = ({
  slug,
  guestName,
  onBackToApp,
}) => {
  const [loading, setLoading] = useState(true);
  const [invitation, setInvitation] = useState<InvitationDoc | null>(null);
  const [template, setTemplate] = useState<TemplateConfig>(INITIAL_TEMPLATES[0]);
  const [wishes, setWishes] = useState<WishDoc[]>([]);
  const [isFallbackShowcase, setIsFallbackShowcase] = useState(false);

  useEffect(() => {
    let active = true;
    async function load() {
      setLoading(true);
      try {
        const [inv, templates] = await Promise.all([
          fetchPublicInvitationBySlug(slug),
          fetchPublishedTemplates(),
        ]);
        if (!active) return;

        if (inv) {
          setInvitation(inv);
          setTemplate(resolveTemplateById(templates, inv.templateId));
          setIsFallbackShowcase(false);
          const isWl = inv.seo?.whiteLabelEnabled === true;
          const customBrand = isWl ? (inv.seo?.brandName || '').trim() : '';
          document.title =
            inv.seo?.metaTitle ||
            (isWl
              ? customBrand
                ? `${inv.title} — ${customBrand}`
                : inv.title
              : `${inv.title} — e-Moment`);
          incrementPublicInvitationView(inv);
          const wishList = await fetchPublicWishes(inv.id);
          if (active) setWishes(wishList);
        } else if (slug === 'rizky-sinta') {
          // Showcase public URL for rizky-sinta even before first publish
          const demoInv: InvitationDoc = {
            id: 'showcase-rizky-sinta',
            ownerId: 'showcase',
            slug: 'rizky-sinta',
            title: 'Rizky & Sinta',
            templateId: 'tpl-classic-ivory',
            isPublished: true,
            content: createDefaultInvitationContent('Rizky', 'Sinta'),
            sections: DEFAULT_INVITATION_SECTIONS,
            music: {
              enabled: true,
              trackTitle: 'Clair de Lune (Piano Romance)',
              artist: 'e-Moment Ensemble',
              autoplayOnOpen: true,
            },
            viewCount: 2540,
          };
          setInvitation(demoInv);
          setTemplate(INITIAL_TEMPLATES[0]);
          setIsFallbackShowcase(true);
          setWishes([
            {
              id: 'w-demo-1',
              invitationId: demoInv.id,
              ownerId: 'showcase',
              isPublic: true,
              authorName: 'Ahmad Fauzi',
              relation: 'Sahabat Kuliah',
              message: 'Semoga Rizky dan Sinta menjadi keluarga yang sakinah, mawaddah, warahmah, serta selalu dipenuhi tawa dan berkah!',
              attendanceBadge: 'attending',
            },
            {
              id: 'w-demo-2',
              invitationId: demoInv.id,
              ownerId: 'showcase',
              isPublic: true,
              authorName: 'Siti Nurhaliza',
              relation: 'Keluarga',
              message: 'Selamat berbahagia untuk pasangan terbaik. Suatu kehormatan bisa hadir merayakan hari istimewa kalian di Bandung.',
              attendanceBadge: 'attending',
            },
          ]);
        } else {
          setInvitation(null);
        }
      } catch {
        if (active) setInvitation(null);
      } finally {
        if (active) setLoading(false);
      }
    }
    load();
    return () => {
      active = false;
    };
  }, [slug]);

  if (loading) {
    return <LuxuryLoader variant="invitation" />;
  }

  if (!invitation) {
    return (
      <div className="min-h-[100dvh] bg-[#FAF7F2] flex flex-col items-center justify-center p-6 text-center">
        <div className="max-w-md bg-[#FFFDF9] border border-[#E7DCC8] rounded-2xl p-8">
          <h1 className="font-serif text-2xl font-semibold text-[#24201C] mb-2">
            Undangan Tidak Ditemukan
          </h1>
          <p className="text-sm text-[#756B61] mb-6">
            Tautan undangan <span className="font-mono">/i/{slug}</span> belum dipublikasikan atau tidak tersedia.
          </p>
          <button
            type="button"
            onClick={onBackToApp}
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#1E1B18] text-white text-sm font-medium hover:bg-[#322D28]"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>Kembali ke Dasbor e-Moment</span>
          </button>
        </div>
      </div>
    );
  }

  const hasAiCodeTheme = Boolean(
    invitation.styleOverrides?.aiGeneratedHtml &&
      invitation.styleOverrides.aiGeneratedHtml.trim().length > 200
  );
  const customAiTheme = invitation.styleOverrides?.aiCustomTheme;
  const isFreshAi = Boolean(invitation.styleOverrides?.freshAiMode || customAiTheme || hasAiCodeTheme);
  const isMistyHighlandSplit = !isFreshAi && isMistyBotanicalVariant(template.layout.heroVariant);
  const mistyPack = getMistyVisualPack(template.layout.heroVariant);
  const isCarouselSplit = !isFreshAi && isCarouselPhotoVariant(template.layout.heroVariant);
  const carouselPack = getCarouselThemePack(template.layout.heroVariant);
  const isKoreanRomanceSplit = !customAiTheme && !hasAiCodeTheme && template.layout.heroVariant === 'korean-romance';
  const isFullBleedModernSplit = !customAiTheme && !hasAiCodeTheme && template.layout.heroVariant === 'fullbleed-modern';
  const isRivieraEditorialSplit = !customAiTheme && !hasAiCodeTheme && template.layout.heroVariant === 'riviera-editorial';
  const isDarkBohoSplit = !customAiTheme && !hasAiCodeTheme && template.layout.heroVariant === 'dark-boho';
  const isVelvetBurgundySplit = !customAiTheme && !hasAiCodeTheme && template.layout.heroVariant === 'velvet-burgundy';
  const isPorcelainCeladonSplit = !customAiTheme && !hasAiCodeTheme && template.layout.heroVariant === 'porcelain-celadon';
  const isTerracottaDesertSplit = !customAiTheme && !hasAiCodeTheme && template.layout.heroVariant === 'terracotta-desert';
  const isMidnightCelestialSplit = !customAiTheme && !hasAiCodeTheme && template.layout.heroVariant === 'midnight-celestial';
  const aiDesktopSlides = customAiTheme
    ? Array.from(
        new Set(
          [
            invitation.styleOverrides?.backgroundImage,
            invitation.content.coverPhoto,
            ...(invitation.content.galleryPhotos || []),
          ].filter((u): u is string => Boolean(u && u.trim()))
        )
      )
    : [];
  const rendererEl = (
    <InvitationRenderer
      invitation={invitation}
      template={template}
      guestName={guestName}
      mode="public"
      wishes={wishes}
      onSubmitRsvp={async (payload) => {
        if (isFallbackShowcase) return;
        await submitPublicRsvp({
          invitationId: invitation.id,
          ownerId: invitation.ownerId,
          ...payload,
        });
      }}
      onSubmitWish={async (payload) => {
        if (isFallbackShowcase) {
          setWishes((prev) => [
            {
              id: `local-${Date.now()}`,
              invitationId: invitation.id,
              ownerId: invitation.ownerId,
              isPublic: true,
              ...payload,
            },
            ...prev,
          ]);
          return;
        }
        const created = await submitPublicWish({
          invitationId: invitation.id,
          ownerId: invitation.ownerId,
          ...payload,
        });
        setWishes((prev) => [created, ...prev]);
      }}
    />
  );

  return (
    <div className="min-h-[100dvh] w-full relative">
      {/* Compact translucent return button for owners testing their public link (hidden in White-Label mode) */}
      {!invitation.seo?.whiteLabelEnabled && (
        <div className="fixed top-3 left-3 z-40">
          <button
            type="button"
            onClick={onBackToApp}
            title="Kembali ke Dasbor e-Moment"
            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-full text-[11px] font-medium bg-[#1E1B18]/65 text-white/95 backdrop-blur-md border border-white/15 hover:bg-[#1E1B18]/90 transition-all shadow-sm"
          >
            <ArrowLeft className="w-3 h-3" />
            <img
              src={GENERATED_ASSETS.brandIcon}
              alt="e-Moment"
              referrerPolicy="no-referrer"
              className="w-4 h-4 rounded-full object-cover border border-[#DFBA74]/50"
            />
            <span className="hidden sm:inline">e-Moment</span>
          </button>
        </div>
      )}

      {hasAiCodeTheme ? (
        rendererEl
      ) : customAiTheme ? (
        <div className="lg:flex lg:min-h-screen">
          <aside
            className="hidden lg:flex lg:w-[56%] xl:w-[58%] lg:sticky lg:top-0 lg:h-screen relative overflow-hidden items-end justify-start p-12"
            style={{ backgroundColor: invitation.styleOverrides?.backgroundColor || '#0D0B09' }}
          >
            {(aiDesktopSlides[0] || invitation.content.coverPhoto) && (
              <img
                src={aiDesktopSlides[0] || invitation.content.coverPhoto}
                alt={`${invitation.content.groomName} & ${invitation.content.brideName}`}
                referrerPolicy="no-referrer"
                className="absolute inset-0 w-full h-full object-cover object-top carousel-ken-burns"
              />
            )}
            <div
              className="absolute inset-0 pointer-events-none"
              style={{
                background:
                  'linear-gradient(180deg, rgba(11,10,9,0.28) 0%, rgba(11,10,9,0.18) 45%, rgba(11,10,9,0.90) 100%)',
              }}
            />
            <div className="relative z-10 max-w-md space-y-2 text-white">
              <p
                className="text-xs font-medium tracking-[0.22em] uppercase"
                style={{ color: invitation.styleOverrides?.primaryColor || '#D4AF6A' }}
              >
                {customAiTheme.sectionKickers.heroKicker}
              </p>
              <h2
                className="text-5xl font-medium leading-tight"
                style={{
                  fontFamily:
                    invitation.styleOverrides?.displayFont || template.typography.displayFont,
                }}
              >
                {invitation.content.groomName} &amp; {invitation.content.brideName}
              </h2>
              <p className="text-sm text-white/80">
                {invitation.content.ceremonyVenue || 'Undangan Pernikahan Digital'}
              </p>
            </div>
          </aside>
          <main className="w-full lg:w-[44%] xl:w-[42%]">{rendererEl}</main>
        </div>
      ) : isVelvetBurgundySplit ? (
        <div className="lg:flex lg:min-h-screen" style={{ backgroundColor: '#240B10' }}>
          <aside className="hidden lg:flex lg:w-[58%] xl:w-[60%] lg:sticky lg:top-0 lg:h-screen relative overflow-hidden items-end justify-start p-12 border-r border-[#C7A15B]/25">
            <img
              src={
                invitation.content.coverPhoto &&
                invitation.content.coverPhoto !== GENERATED_ASSETS.weddingCoupleHero
                  ? invitation.content.coverPhoto
                  : GENERATED_ASSETS.velvetChateauCover
              }
              alt={`${invitation.content.groomName} & ${invitation.content.brideName}`}
              referrerPolicy="no-referrer"
              className="absolute inset-0 w-full h-full object-cover object-top"
            />
            <div
              aria-hidden="true"
              className="absolute inset-0 pointer-events-none"
              style={{
                background:
                  'linear-gradient(180deg, rgba(36,11,16,0.22) 0%, rgba(36,11,16,0.18) 46%, rgba(36,11,16,0.88) 100%)',
              }}
            />
            <div className="relative z-10 max-w-md space-y-2 text-[#F2E7DC]">
              <p className="text-[11px] font-medium tracking-[0.28em] uppercase text-[#C7A15B]">
                Velvet Château · Burgundy &amp; Brass
              </p>
              <h2
                className="text-5xl font-normal leading-tight"
                style={{ fontFamily: template.typography.accentFont || template.typography.displayFont }}
              >
                {invitation.content.groomName} &amp; {invitation.content.brideName}
              </h2>
              <p className="text-sm text-[#F2E7DC]/80">
                {invitation.content.ceremonyVenue || 'Undangan Pernikahan Resmi'}
              </p>
            </div>
          </aside>
          <main className="w-full lg:w-[42%] xl:w-[40%] min-h-screen">{rendererEl}</main>
        </div>
      ) : isPorcelainCeladonSplit ? (
        <div className="lg:flex lg:min-h-screen" style={{ backgroundColor: '#F3F6F5' }}>
          <aside className="hidden lg:flex lg:w-[58%] xl:w-[60%] lg:sticky lg:top-0 lg:h-screen relative overflow-hidden items-end justify-start p-12 border-r border-[#213E68]/20">
            <img
              src={
                invitation.content.coverPhoto &&
                invitation.content.coverPhoto !== GENERATED_ASSETS.weddingCoupleHero
                  ? invitation.content.coverPhoto
                  : GENERATED_ASSETS.celadonPorcelainCover
              }
              alt={`${invitation.content.groomName} & ${invitation.content.brideName}`}
              referrerPolicy="no-referrer"
              className="absolute inset-0 w-full h-full object-cover object-top"
            />
            <div
              aria-hidden="true"
              className="absolute inset-0 pointer-events-none"
              style={{
                background:
                  'linear-gradient(180deg, rgba(27,40,42,0.08) 0%, rgba(27,40,42,0.16) 52%, rgba(33,62,104,0.78) 100%)',
              }}
            />
            <div className="relative z-10 max-w-md space-y-2 text-white">
              <p className="text-[11px] font-medium tracking-[0.26em] uppercase text-[#DCE7E5]">
                Celadon Porcelain · Ivory &amp; Cobalt
              </p>
              <h2
                className="text-5xl font-normal leading-tight"
                style={{ fontFamily: template.typography.displayFont }}
              >
                {invitation.content.groomName} &amp; {invitation.content.brideName}
              </h2>
              <p className="text-sm text-white/85">
                {invitation.content.ceremonyVenue || 'Undangan Pernikahan Resmi'}
              </p>
            </div>
          </aside>
          <main className="w-full lg:w-[42%] xl:w-[40%] min-h-screen">{rendererEl}</main>
        </div>
      ) : isTerracottaDesertSplit ? (
        <div className="lg:flex lg:min-h-screen" style={{ backgroundColor: '#F6EFE6' }}>
          <aside className="hidden lg:flex lg:w-[58%] xl:w-[60%] lg:sticky lg:top-0 lg:h-screen relative overflow-hidden items-end justify-start p-12 border-r border-[#B55E3F]/20">
            <img
              src={
                invitation.content.coverPhoto &&
                invitation.content.coverPhoto !== GENERATED_ASSETS.weddingCoupleHero
                  ? invitation.content.coverPhoto
                  : GENERATED_ASSETS.terracottaVillaCover
              }
              alt={`${invitation.content.groomName} & ${invitation.content.brideName}`}
              referrerPolicy="no-referrer"
              className="absolute inset-0 w-full h-full object-cover object-top"
            />
            <div
              aria-hidden="true"
              className="absolute inset-0 pointer-events-none"
              style={{
                background:
                  'linear-gradient(180deg, rgba(46,38,31,0.08) 0%, rgba(46,38,31,0.16) 52%, rgba(46,53,36,0.8) 100%)',
              }}
            />
            <div className="relative z-10 max-w-md space-y-2 text-[#F6EFE6]">
              <p className="text-[11px] font-medium tracking-[0.26em] uppercase text-[#E7D7C5]">
                Sunlit Clay · Terracotta &amp; Olive
              </p>
              <h2
                className="text-5xl font-normal leading-tight"
                style={{ fontFamily: template.typography.accentFont || template.typography.displayFont }}
              >
                {invitation.content.groomName} &amp; {invitation.content.brideName}
              </h2>
              <p className="text-sm text-[#F6EFE6]/85">
                {invitation.content.ceremonyVenue || 'Undangan Pernikahan Resmi'}
              </p>
            </div>
          </aside>
          <main className="w-full lg:w-[42%] xl:w-[40%] min-h-screen">{rendererEl}</main>
        </div>
      ) : isMidnightCelestialSplit ? (
        <div className="lg:flex lg:min-h-screen" style={{ backgroundColor: '#0D1526' }}>
          <aside className="hidden lg:flex lg:w-[58%] xl:w-[60%] lg:sticky lg:top-0 lg:h-screen relative overflow-hidden items-end justify-start p-12 border-r border-[#C9D4E3]/20">
            <img
              src={
                invitation.content.coverPhoto &&
                invitation.content.coverPhoto !== GENERATED_ASSETS.weddingCoupleHero
                  ? invitation.content.coverPhoto
                  : GENERATED_ASSETS.midnightCelestialCover
              }
              alt={`${invitation.content.groomName} & ${invitation.content.brideName}`}
              referrerPolicy="no-referrer"
              className="absolute inset-0 w-full h-full object-cover object-top"
            />
            <div
              aria-hidden="true"
              className="absolute inset-0 pointer-events-none"
              style={{
                background:
                  'linear-gradient(180deg, rgba(13,21,38,0.2) 0%, rgba(13,21,38,0.18) 48%, rgba(13,21,38,0.88) 100%)',
              }}
            />
            <div className="relative z-10 max-w-md space-y-2 text-[#EDF2F8]">
              <p className="text-[11px] font-medium tracking-[0.28em] uppercase text-[#C9D4E3]">
                Nocturne Starlight · Navy &amp; Silver
              </p>
              <h2
                className="text-5xl font-normal leading-tight"
                style={{ fontFamily: template.typography.accentFont || template.typography.displayFont }}
              >
                {invitation.content.groomName} &amp; {invitation.content.brideName}
              </h2>
              <p className="text-sm text-[#EDF2F8]/80">
                {invitation.content.ceremonyVenue || 'Undangan Pernikahan Resmi'}
              </p>
            </div>
          </aside>
          <main className="w-full lg:w-[42%] xl:w-[40%] min-h-screen">{rendererEl}</main>
        </div>
      ) : isDarkBohoSplit ? (
        <div className="lg:flex lg:min-h-screen" style={{ backgroundColor: '#111210' }}>
          <aside className="hidden lg:flex lg:w-[58%] xl:w-[60%] lg:sticky lg:top-0 lg:h-screen relative overflow-hidden items-end justify-start p-12 border-r border-[#D8C7B1]/20">
            <img
              src={
                invitation.content.coverPhoto &&
                invitation.content.coverPhoto !== GENERATED_ASSETS.weddingCoupleHero
                  ? invitation.content.coverPhoto
                  : GENERATED_ASSETS.carouselCinemaNoir
              }
              alt={`${invitation.content.groomName} & ${invitation.content.brideName}`}
              referrerPolicy="no-referrer"
              className="absolute inset-0 w-full h-full object-cover object-top"
            />
            <div
              aria-hidden="true"
              className="absolute inset-0 pointer-events-none"
              style={{
                background:
                  'linear-gradient(180deg, rgba(17,18,16,0.22) 0%, rgba(17,18,16,0.18) 48%, rgba(17,18,16,0.86) 100%)',
              }}
            />
            <div className="relative z-10 max-w-md space-y-2 text-[#ECE4D6]">
              <p className="text-[11px] font-medium tracking-[0.26em] uppercase text-[#D8C7B1]">
                Dark Boho · Obsidian Sand
              </p>
              <h2
                className="text-5xl font-normal leading-tight tracking-tight"
                style={{
                  fontFamily:
                    template.typography.accentFont ||
                    invitation.styleOverrides?.displayFont ||
                    template.typography.displayFont,
                }}
              >
                {invitation.content.groomName} &amp; {invitation.content.brideName}
              </h2>
              <p className="text-sm text-[#ECE4D6]/80">
                {invitation.content.ceremonyVenue || 'Undangan Pernikahan Digital'}
              </p>
            </div>
          </aside>
          <main className="w-full lg:w-[42%] xl:w-[40%] min-h-screen">{rendererEl}</main>
        </div>
      ) : isRivieraEditorialSplit ? (
        <div className="lg:flex lg:min-h-screen" style={{ backgroundColor: '#F5F2EC' }}>
          <aside className="hidden lg:flex lg:w-[54%] xl:w-[56%] lg:sticky lg:top-0 lg:h-screen relative overflow-hidden items-end justify-start p-12 border-r border-[#D9D2C5]">
            <img
              src={invitation.content.coverPhoto || GENERATED_ASSETS.rivieraEditorialCover}
              alt={`${invitation.content.groomName} & ${invitation.content.brideName}`}
              referrerPolicy="no-referrer"
              className="absolute inset-0 w-full h-full object-cover object-center"
            />
            <div
              aria-hidden="true"
              className="absolute inset-0 pointer-events-none"
              style={{
                background:
                  'linear-gradient(180deg, rgba(22,26,24,0.08) 0%, rgba(22,26,24,0.12) 55%, rgba(22,26,24,0.72) 100%)',
              }}
            />
            <div className="relative z-10 max-w-md space-y-2 text-[#FAF8F4]">
              <p className="text-[11px] font-medium tracking-[0.26em] uppercase text-[#E8D5B2]">
                Maison Riviera · Editorial Issue
              </p>
              <h2
                className="text-5xl font-medium leading-tight tracking-tight"
                style={{
                  fontFamily:
                    invitation.styleOverrides?.displayFont || template.typography.displayFont,
                }}
              >
                {invitation.content.groomName} &amp; {invitation.content.brideName}
              </h2>
              <p className="text-sm text-white/85">
                {invitation.content.ceremonyVenue || 'Undangan Pernikahan Resmi'}
              </p>
            </div>
          </aside>
          <main className="w-full lg:w-[46%] xl:w-[44%] min-h-screen">{rendererEl}</main>
        </div>
      ) : isFullBleedModernSplit ? (
        <div className="lg:flex lg:min-h-screen" style={{ backgroundColor: invitation.styleOverrides?.backgroundColor || template.theme.background }}>
          <aside
            className="hidden lg:flex lg:w-[58%] xl:w-[60%] lg:sticky lg:top-0 lg:h-screen relative overflow-hidden items-end justify-start p-12"
            style={{ backgroundColor: '#0F1013' }}
          >
            <img
              src={invitation.content.coverPhoto || GENERATED_ASSETS.luminaCoverFullbleed}
              alt={`${invitation.content.groomName} & ${invitation.content.brideName}`}
              referrerPolicy="no-referrer"
              className="absolute inset-0 w-full h-full object-cover object-center lm-ken-burns-in"
            />
            <div
              aria-hidden="true"
              className="absolute inset-0 pointer-events-none"
              style={{
                background:
                  'linear-gradient(180deg, rgba(12,13,16,0.14) 0%, rgba(12,13,16,0.18) 54%, rgba(12,13,16,0.78) 100%)',
              }}
            />
            <div className="relative z-10 max-w-md space-y-2 text-[#F7F5F0]">
              <p className="text-[11px] font-medium tracking-[0.22em] text-[#E6C6A0]">
                Lumina · Modern Full-Bleed
              </p>
              <h2
                className="text-5xl font-medium leading-tight tracking-tight"
                style={{
                  fontFamily:
                    invitation.styleOverrides?.displayFont || template.typography.displayFont,
                }}
              >
                {invitation.content.groomName} &amp; {invitation.content.brideName}
              </h2>
              <p className="text-sm text-white/80">
                {invitation.content.ceremonyVenue || 'A Contemporary Wedding Story'}
              </p>
            </div>
          </aside>
          <main className="w-full lg:w-[42%] xl:w-[40%] min-h-screen">{rendererEl}</main>
        </div>
      ) : isKoreanRomanceSplit ? (
        <div className="lg:flex lg:min-h-screen" style={{ backgroundColor: invitation.styleOverrides?.backgroundColor || template.theme.background }}>
          <aside
            className="hidden lg:flex lg:w-[58%] xl:w-[60%] lg:sticky lg:top-0 lg:h-screen relative overflow-hidden items-end justify-start p-12"
            style={{ backgroundColor: '#F3ECE3' }}
          >
            <img
              src={invitation.content.coverPhoto || GENERATED_ASSETS.koreanRomanceCover}
              alt={`${invitation.content.groomName} & ${invitation.content.brideName}`}
              referrerPolicy="no-referrer"
              className="absolute inset-0 w-full h-full object-cover object-center"
            />
            <div
              aria-hidden="true"
              className="absolute inset-0 pointer-events-none"
              style={{
                background:
                  'linear-gradient(180deg, rgba(46,40,38,0.06) 0%, rgba(46,40,38,0.18) 58%, rgba(46,40,38,0.62) 100%)',
              }}
            />
            <div className="relative z-10 max-w-md space-y-2 text-[#FFFEFB]">
              <p className="text-[11px] font-medium tracking-[0.26em] uppercase text-[#F1DADA]">
                청첩장 · Seoul Atelier
              </p>
              <h2
                className="text-5xl font-normal leading-tight tracking-tight"
                style={{
                  fontFamily:
                    invitation.styleOverrides?.displayFont || template.typography.displayFont,
                }}
              >
                {invitation.content.groomName} &amp; {invitation.content.brideName}
              </h2>
              <p className="text-sm text-[#F9F6F1]/85">
                {invitation.content.ceremonyVenue || 'Seoul Romance Digital Invitation'}
              </p>
            </div>
          </aside>
          <main className="w-full lg:w-[42%] xl:w-[40%] min-h-screen">{rendererEl}</main>
        </div>
      ) : isCarouselSplit ? (
        <div className="lg:flex lg:min-h-screen">
          <aside
            className="hidden lg:flex lg:w-[58%] xl:w-[60%] lg:sticky lg:top-0 lg:h-screen relative overflow-hidden items-end justify-start p-12"
            style={{ backgroundColor: carouselPack.desktopAsideBg }}
          >
            <img
              src={invitation.content.coverPhoto || carouselPack.heroPhoto}
              alt={`${invitation.content.groomName} & ${invitation.content.brideName}`}
              referrerPolicy="no-referrer"
              className="absolute inset-0 w-full h-full object-cover object-top carousel-ken-burns"
            />
            <div
              className="absolute inset-0 pointer-events-none"
              style={{ background: carouselPack.scrimGradient }}
            />
            <div className="relative z-10 max-w-md space-y-2 text-white">
              <p className="text-xs font-medium tracking-wide" style={{ color: carouselPack.accent }}>
                {carouselPack.kicker} · {carouselPack.name}
              </p>
              <h2
                className="text-5xl font-medium leading-tight"
                style={{ fontFamily: carouselPack.displayFont }}
              >
                {invitation.content.groomName} &amp; {invitation.content.brideName}
              </h2>
              <p className="text-sm text-white/80">
                {invitation.content.ceremonyVenue || 'Undangan Pernikahan Digital'}
              </p>
            </div>
          </aside>
          <main className="w-full lg:w-[42%] xl:w-[40%]">{rendererEl}</main>
        </div>
      ) : isMistyHighlandSplit ? (
        <div className="lg:flex lg:min-h-screen">
          {/* Desktop fixed full-bleed botanical couple panel matching misty botanical series */}
          <aside
            className="hidden lg:flex lg:w-[58%] xl:w-[60%] lg:sticky lg:top-0 lg:h-screen relative overflow-hidden items-center justify-center"
            style={{ backgroundColor: mistyPack.desktopAsideBg }}
          >
            <img
              src={invitation.content.coverPhoto || GENERATED_ASSETS.weddingCoupleHero}
              alt={`${invitation.content.groomName} & ${invitation.content.brideName}`}
              className="absolute inset-0 w-full h-full object-cover object-top"
            />
            <div
              className="absolute inset-0 pointer-events-none"
              style={{
                background:
                  'radial-gradient(circle at center, rgba(16,24,20,0.18) 0%, rgba(16,24,20,0.48) 100%)',
              }}
            />
            <img
              src={mistyPack.floralSide}
              alt=""
              aria-hidden="true"
              className={`absolute top-0 -left-8 w-52 h-auto pointer-events-none select-none z-10 open-stagger-floral floral-sway-left ${mistyPack.floralShadow}`}
            />
            <img
              src={mistyPack.floralSide}
              alt=""
              aria-hidden="true"
              className={`absolute top-0 -right-8 w-52 h-auto pointer-events-none select-none z-10 open-stagger-floral floral-sway-right ${mistyPack.floralShadow}`}
            />
            <img
              src={mistyPack.floralBottom}
              alt=""
              aria-hidden="true"
              className={`absolute -bottom-3 left-0 right-0 w-full h-auto pointer-events-none select-none z-10 open-stagger-floral floral-sway-bottom ${mistyPack.floralShadow}`}
            />
            <div className="relative z-20 text-center text-white px-8 drop-shadow-[0_4px_16px_rgba(0,0,0,0.45)]">
              <h1
                className="text-5xl xl:text-6xl font-normal leading-tight open-stagger-2"
                style={{ fontFamily: invitation.styleOverrides?.displayFont || template.typography.displayFont }}
              >
                {invitation.content.groomName}
              </h1>
              <p
                className="text-2xl italic my-1 opacity-90 open-stagger-2"
                style={{ fontFamily: invitation.styleOverrides?.displayFont || template.typography.displayFont }}
              >
                &amp;
              </p>
              <h1
                className="text-5xl xl:text-6xl font-normal leading-tight open-stagger-3"
                style={{ fontFamily: invitation.styleOverrides?.displayFont || template.typography.displayFont }}
              >
                {invitation.content.brideName}
              </h1>
            </div>
          </aside>
          <main className="w-full lg:w-[42%] xl:w-[40%] min-h-screen">{rendererEl}</main>
        </div>
      ) : (
        rendererEl
      )}
    </div>
  );
};
