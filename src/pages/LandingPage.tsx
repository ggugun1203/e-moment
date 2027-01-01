import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowRight,
  Check,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Crown,
  ExternalLink,
  Eye,
  Menu,
  Monitor,
  Smartphone,
  X,
} from 'lucide-react';
import { PlatformSettingDoc, SubscriptionPlanDoc, TemplateConfig } from '../types';
import {
  TEMPLATE_STYLE_GROUPS,
  TemplateStyleGroupId,
  getTemplateStyleGroup,
  getTemplateStyleLabel,
  resolveTemplateById,
} from '../data/templateRegistry';
import { LANDING_PORTFOLIOS, LandingPortfolioItem } from '../data/landingPortfolios';
import { DEFAULT_INVITATION_SECTIONS, createDefaultInvitationContent } from '../data/defaultData';
import { formatIdr } from '../services/apiClient';
import { BrandLogo } from '../components/ui/BrandLogo';
import { LEGAL_DOCUMENTS, LegalSlug } from '../data/legalDocs';
import { GENERATED_ASSETS } from '../lib/assets';
import { TemplateSplashThumbnail } from '../components/templates/TemplateSplashThumbnail';
import { InvitationRenderer } from '../components/invitation/InvitationRenderer';

interface LandingPageProps {
  templates: TemplateConfig[];
  plans: SubscriptionPlanDoc[];
  platformSettings: PlatformSettingDoc;
  onOpenAuth: () => void;
  onOpenDemo: () => void;
  onOpenBlog?: () => void;
  onOpenLegal?: (slug: LegalSlug) => void;
}

const FEATURED_HERO_IDS = [
  'tpl-misty-sage-highland',
  'tpl-sakura-mist-garden',
  'tpl-azure-hydrangea-mist',
  'tpl-lavender-valley-mist',
];

const HERO_SHORT_LABELS: Record<string, string> = {
  'tpl-misty-sage-highland': 'Misty Sage',
  'tpl-sakura-mist-garden': 'Sakura Mist',
  'tpl-azure-hydrangea-mist': 'Azure Mist',
  'tpl-lavender-valley-mist': 'Lavender Mist',
};

const FAQ_ITEMS = [
  {
    q: 'Apakah saya bisa mengganti tema undangan setelah data mempelai diisi?',
    a: 'Ya. Seluruh data mempelai, jadwal acara, galeri foto, kisah cinta, dan daftar tamu tersimpan terpisah dari tampilan tema sehingga Anda bebas berpindah tema kapan saja tanpa mengetik ulang.',
  },
  {
    q: 'Bagaimana cara mengundang tamu dengan nama khusus di sampul undangan?',
    a: 'Di menu Manajemen Tamu, tambahkan daftar tamu atau impor CSV. Sistem otomatis membuat tautan personal (misalnya /i/nama-pasangan?to=Nama+Tamu) yang siap dikirim via WhatsApp dalam satu klik.',
  },
  {
    q: 'Apakah saya bisa mengunggah foto sendiri dan memilih musik latar?',
    a: 'Tentu. Anda dapat mengunggah foto langsung dari galeri HP dengan kompresi otomatis agar ringan saat dibuka tamu, menempelkan tautan foto, memilih pustaka musik pernikahan bawaan, atau mengunggah file audio MP3 sendiri.',
  },
  {
    q: 'Bagaimana proses upgrade ke paket Premium di e-Moment?',
    a: 'Pilih paket di menu Langganan & Tagihan pada dasbor Anda, lakukan pembayaran sesuai instruksi transfer bank atau QRIS resmi yang tertera, lalu kirim bukti referensi. Admin akan memverifikasi dan mengaktifkan paket Anda secara otomatis.',
  },
];

export const LandingPage: React.FC<LandingPageProps> = ({
  templates,
  plans,
  platformSettings,
  onOpenAuth,
  onOpenDemo,
  onOpenBlog,
  onOpenLegal,
}) => {
  const [mobileNavOpen, setMobileNavOpen] = useState(false);
  const [activeHeroId, setActiveHeroId] = useState<string>(FEATURED_HERO_IDS[0]);
  const [selectedGroup, setSelectedGroup] = useState<TemplateStyleGroupId | 'All'>('All');
  const [openFaqIdx, setOpenFaqIdx] = useState<number | null>(0);
  const [previewTemplate, setPreviewTemplate] = useState<TemplateConfig | null>(null);
  const [previewPortfolio, setPreviewPortfolio] = useState<LandingPortfolioItem | null>(null);
  const [previewDevice, setPreviewDevice] = useState<'mobile' | 'desktop'>('mobile');
  const [isDraggingPortfolio, setIsDraggingPortfolio] = useState(false);

  const portfolioScrollerRef = useRef<HTMLDivElement | null>(null);
  const portfolioTrackRef = useRef<HTMLDivElement | null>(null);
  const isPortfolioHoveredRef = useRef(false);
  const isPortfolioTouchingRef = useRef(false);
  const isPortfolioDraggingRef = useRef(false);
  const pointerStartXRef = useRef(0);
  const scrollStartLeftRef = useRef(0);
  const dragDistanceRef = useRef(0);
  const scrollAccumulatorRef = useRef(0);
  const resumeTimerRef = useRef<number | null>(null);

  useEffect(() => {
    const scroller = portfolioScrollerRef.current;
    const track = portfolioTrackRef.current;
    if (!scroller || !track) return;

    const reduceMotion =
      typeof window !== 'undefined' &&
      window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    if (reduceMotion) return;

    let rafId = 0;
    let lastTime = performance.now();
    scrollAccumulatorRef.current = scroller.scrollLeft;

    const step = (now: number) => {
      const dt = Math.min(0.05, Math.max(0, (now - lastTime) / 1000));
      lastTime = now;

      const el = portfolioScrollerRef.current;
      const tr = portfolioTrackRef.current;
      if (el && tr) {
        const halfWidth = tr.scrollWidth / 2;
        const focusInside = el.contains(document.activeElement);
        const paused =
          isPortfolioHoveredRef.current ||
          isPortfolioTouchingRef.current ||
          isPortfolioDraggingRef.current ||
          focusInside;

        if (!paused && halfWidth > 20) {
          if (Math.abs(el.scrollLeft - scrollAccumulatorRef.current) > 2) {
            scrollAccumulatorRef.current = el.scrollLeft;
          }
          scrollAccumulatorRef.current += 22 * dt;
          if (scrollAccumulatorRef.current >= halfWidth) {
            scrollAccumulatorRef.current -= halfWidth;
          }
          el.scrollLeft = scrollAccumulatorRef.current;
        } else {
          scrollAccumulatorRef.current = el.scrollLeft;
        }
      }

      rafId = window.requestAnimationFrame(step);
    };

    rafId = window.requestAnimationFrame(step);
    return () => {
      window.cancelAnimationFrame(rafId);
      if (resumeTimerRef.current) {
        window.clearTimeout(resumeTimerRef.current);
      }
    };
  }, []);

  const pausePortfolioTemporarily = (delayMs = 1600) => {
    isPortfolioTouchingRef.current = true;
    if (resumeTimerRef.current) {
      window.clearTimeout(resumeTimerRef.current);
    }
    resumeTimerRef.current = window.setTimeout(() => {
      isPortfolioTouchingRef.current = false;
      if (portfolioScrollerRef.current) {
        scrollAccumulatorRef.current = portfolioScrollerRef.current.scrollLeft;
      }
    }, delayMs);
  };

  const handlePortfolioScroll = () => {
    const el = portfolioScrollerRef.current;
    const tr = portfolioTrackRef.current;
    if (!el || !tr) return;
    const halfWidth = tr.scrollWidth / 2;
    if (halfWidth <= 20) return;

    if (el.scrollLeft >= halfWidth) {
      el.scrollLeft -= halfWidth;
      scrollAccumulatorRef.current = el.scrollLeft;
    } else if (
      el.scrollLeft <= 1 &&
      !isPortfolioTouchingRef.current &&
      !isPortfolioDraggingRef.current
    ) {
      el.scrollLeft += halfWidth;
      scrollAccumulatorRef.current = el.scrollLeft;
    }
  };

  const nudgePortfolio = (direction: -1 | 1) => {
    const el = portfolioScrollerRef.current;
    const tr = portfolioTrackRef.current;
    if (!el || !tr) return;
    pausePortfolioTemporarily(2000);
    const halfWidth = tr.scrollWidth / 2;
    const step = Math.min(340, Math.max(200, el.clientWidth * 0.7));
    if (direction === -1 && el.scrollLeft < step && halfWidth > 20) {
      el.scrollLeft += halfWidth;
    }
    el.scrollBy({ left: direction * step, behavior: 'smooth' });
  };

  const openTemplatePreview = (tpl: TemplateConfig) => {
    setPreviewPortfolio(null);
    setPreviewTemplate(tpl);
  };

  const openPortfolioPreview = (item: LandingPortfolioItem) => {
    if (dragDistanceRef.current > 6) {
      dragDistanceRef.current = 0;
      return;
    }
    const resolved = resolveTemplateById(templates, item.templateId);
    setPreviewPortfolio(item);
    setPreviewTemplate(resolved);
  };

  const closePreviewModal = () => {
    setPreviewTemplate(null);
    setPreviewPortfolio(null);
  };

  const heroTemplates = useMemo(() => {
    const picked = FEATURED_HERO_IDS.map((id) => templates.find((t) => t.id === id)).filter(
      (t): t is TemplateConfig => Boolean(t)
    );
    return picked.length > 0 ? picked : templates.slice(0, 4);
  }, [templates]);

  const activeHeroTemplate =
    heroTemplates.find((t) => t.id === activeHeroId) || heroTemplates[0] || templates[0];

  const groupedLandingSections = useMemo(() => {
    return TEMPLATE_STYLE_GROUPS.map((meta) => ({
      meta,
      items: templates.filter((t) => getTemplateStyleGroup(t) === meta.id),
    })).filter((g) => g.items.length > 0);
  }, [templates]);

  const visibleTemplates = useMemo(() => {
    if (selectedGroup === 'All') return templates;
    return templates.filter((t) => getTemplateStyleGroup(t) === selectedGroup);
  }, [templates, selectedGroup]);

  const activePreviewInvitation = useMemo(() => {
    if (previewPortfolio) {
      return previewPortfolio.invitation;
    }
    return {
      id: 'landing-preview',
      ownerId: 'demo',
      slug: 'rizky-sinta',
      title: 'Rizky & Sinta',
      templateId: previewTemplate?.id || activeHeroTemplate?.id || 'tpl-misty-sage-highland',
      isPublished: true,
      content: createDefaultInvitationContent('Rizky', 'Sinta'),
      sections: DEFAULT_INVITATION_SECTIONS,
      music: {
        enabled: true,
        trackTitle: 'Clair de Lune',
        artist: 'e-Moment',
        autoplayOnOpen: false,
      },
      viewCount: 0,
    };
  }, [previewPortfolio, previewTemplate, activeHeroTemplate]);

  const siteDomain = platformSettings.baseDomain || 'e-moment.web.id';
  const supportWa = (platformSettings.supportWhatsapp || '').replace(/[^0-9]/g, '');

  return (
    <div className="min-h-screen w-full overflow-x-clip bg-[#FAF7F2] text-[#1C1917] selection:bg-[#C69C5D]/25">
      {/* ==================== TOP BAR (3-Zone Editorial Navigation) ==================== */}
      <header className="sticky top-0 z-40 bg-[#FAF7F2]/92 backdrop-blur-md border-b border-[#E7DEC9]">
        <div className="max-w-7xl mx-auto px-5 sm:px-8 h-16 flex items-center justify-between gap-4">
          {/* Zone 1: Brand Identity */}
          <a href="#beranda" className="shrink-0 focus:outline-none">
            <BrandLogo size="md" variant="dark" />
          </a>

          {/* Zone 2: Clean Single-Line Navigation */}
          <nav
            aria-label="Navigasi utama"
            className="hidden md:flex items-center gap-8 text-sm font-medium text-[#524940]"
          >
            <a href="#portofolio" className="hover:text-[#1C1917] transition-colors whitespace-nowrap">
              Portofolio
            </a>
            <a href="#tema" className="hover:text-[#1C1917] transition-colors whitespace-nowrap">
              Koleksi Tema
            </a>
            <a href="#fitur" className="hover:text-[#1C1917] transition-colors whitespace-nowrap">
              Keunggulan
            </a>
            <a href="#harga" className="hover:text-[#1C1917] transition-colors whitespace-nowrap">
              Paket Harga
            </a>
            <a href="#afiliasi" className="hover:text-[#1C1917] transition-colors whitespace-nowrap">
              Afiliasi
            </a>
            {onOpenBlog && (
              <a
                href="/blog"
                onClick={(e) => {
                  e.preventDefault();
                  onOpenBlog();
                }}
                className="hover:text-[#1C1917] transition-colors whitespace-nowrap"
              >
                Blog
              </a>
            )}
            <a href="#faq" className="hover:text-[#1C1917] transition-colors whitespace-nowrap">
              FAQ
            </a>
          </nav>

          {/* Zone 3: Single Primary Action */}
          <div className="flex items-center gap-2.5 shrink-0">
            <button
              type="button"
              onClick={onOpenAuth}
              className="px-4 sm:px-5 py-2.5 rounded-xl bg-[#1C1917] hover:bg-[#322C27] text-white text-xs sm:text-sm font-medium transition-colors inline-flex items-center gap-2 whitespace-nowrap"
            >
              <span>Masuk Studio</span>
              <ArrowRight className="w-3.5 h-3.5 text-[#DFBA74]" />
            </button>
            <button
              type="button"
              onClick={() => setMobileNavOpen((v) => !v)}
              aria-label="Buka menu navigasi"
              className="md:hidden p-2 rounded-xl border border-[#E4D9C7] text-[#24201C]"
            >
              {mobileNavOpen ? <X className="w-4 h-4" /> : <Menu className="w-4 h-4" />}
            </button>
          </div>
        </div>

        {/* Mobile Nav Drawer */}
        {mobileNavOpen && (
          <div className="md:hidden border-t border-[#E7DEC9] bg-[#FFFDF9] px-5 py-4 space-y-2">
            {[
              { href: '#portofolio', label: 'Portofolio' },
              { href: '#tema', label: 'Koleksi Tema' },
              { href: '#fitur', label: 'Keunggulan' },
              { href: '#harga', label: 'Paket Harga' },
              { href: '#afiliasi', label: 'Program Afiliasi' },
              { href: '#faq', label: 'FAQ' },
            ].map((item) => (
              <a
                key={item.href}
                href={item.href}
                onClick={() => setMobileNavOpen(false)}
                className="block py-2 text-sm font-medium text-[#24201C] border-b border-[#F2EAE0] last:border-b-0"
              >
                {item.label}
              </a>
            ))}
            {onOpenBlog && (
              <a
                href="/blog"
                onClick={(e) => {
                  e.preventDefault();
                  setMobileNavOpen(false);
                  onOpenBlog();
                }}
                className="block py-2 text-sm font-medium text-[#24201C] border-t border-[#F2EAE0]"
              >
                Blog &amp; Panduan
              </a>
            )}
          </div>
        )}
      </header>

      {/* ==================== HERO SECTION ==================== */}
      <section
        id="beranda"
        className="relative border-b border-[#E7DEC9] overflow-hidden"
        style={{
          background:
            'radial-gradient(circle at 82% 24%, rgba(214,186,138,0.18) 0%, rgba(250,247,242,0) 48%), linear-gradient(180deg, #FAF7F2 0%, #F4EEE3 100%)',
        }}
      >
        <div className="max-w-7xl mx-auto px-5 sm:px-8 py-12 sm:py-16 lg:py-20 grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-center">
          {/* Left Editorial Copy */}
          <div className="lg:col-span-7 space-y-6">
            <p className="text-xs font-semibold tracking-[0.26em] uppercase text-[#9A7136]">
              Studio Undangan Pernikahan Digital · {siteDomain}
            </p>
            <h1
              className="font-serif font-semibold text-[#1C1917] leading-[1.08] tracking-tight"
              style={{
                fontSize: 'clamp(2.2rem, 4.3vw, 3.65rem)',
                textWrap: 'balance',
              }}
            >
              Abadikan Hari Bahagia dalam Undangan Digital Penuh Seni.
            </h1>
            <p className="text-sm sm:text-base text-[#5C5349] leading-relaxed max-w-xl">
              Rancang undangan pernikahan berkelas dengan tema botani berkabut yang hidup,
              navigasi layar penuh otomatis, RSVP dan buku tamu real-time, serta pengiriman tautan
              personal lewat WhatsApp dalam hitungan menit.
            </p>

            <div className="flex flex-wrap items-center gap-3 pt-1">
              <button
                type="button"
                onClick={onOpenAuth}
                className="px-6 py-3.5 rounded-xl bg-[#1C1917] hover:bg-[#312B26] text-white text-sm font-semibold inline-flex items-center gap-2.5 transition-all shadow-sm"
              >
                <span>Buat Undangan Gratis</span>
                <ArrowRight className="w-4 h-4 text-[#DFBA74]" />
              </button>
              <button
                type="button"
                onClick={onOpenDemo}
                className="px-5 py-3.5 rounded-xl border border-[#D8CCB8] bg-[#FFFDF9] hover:border-[#B8894A] text-[#1C1917] text-sm font-medium inline-flex items-center gap-2 transition-colors"
              >
                <span>Lihat Demo Undangan</span>
                <ExternalLink className="w-4 h-4 text-[#9A7136]" />
              </button>
            </div>

            {/* Clean Architectural Metrics Strip */}
            <div className="pt-6 border-t border-[#E4D9C7] grid grid-cols-3 gap-4 sm:gap-8 max-w-lg">
              <div>
                <p className="font-serif text-2xl sm:text-3xl font-semibold text-[#1C1917] tabular-nums">
                  {templates.length}+
                </p>
                <p className="text-xs text-[#6B6156] mt-0.5">Tema Siap Pakai</p>
              </div>
              <div>
                <p className="font-serif text-2xl sm:text-3xl font-semibold text-[#1C1917] tabular-nums">
                  20
                </p>
                <p className="text-xs text-[#6B6156] mt-0.5">Blok Modular</p>
              </div>
              <div>
                <p className="font-serif text-2xl sm:text-3xl font-semibold text-[#1C1917]">
                  Instan
                </p>
                <p className="text-xs text-[#6B6156] mt-0.5">RSVP &amp; Kirim WA</p>
              </div>
            </div>
          </div>

          {/* Right Interactive Live Smartphone Showcase */}
          <div className="lg:col-span-5 flex flex-col items-center">
            {activeHeroTemplate && (
              <div className="w-full max-w-[340px]">
                <div
                  onClick={() => openTemplatePreview(activeHeroTemplate)}
                  role="button"
                  tabIndex={0}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ' ') {
                      e.preventDefault();
                      openTemplatePreview(activeHeroTemplate);
                    }
                  }}
                  aria-label={`Pratinjau tema ${activeHeroTemplate.name}`}
                  className="group relative aspect-[3/4] rounded-3xl overflow-hidden border border-[#E4D9C7] shadow-[0_24px_60px_rgba(32,26,20,0.12)] cursor-pointer"
                >
                  <TemplateSplashThumbnail
                    template={activeHeroTemplate}
                    groomName="Rizky"
                    brideName="Sinta"
                    showPhoneFrame
                    animated
                  />
                  <div className="absolute bottom-3 right-3 z-30 opacity-95 group-hover:opacity-100">
                    <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#1C1917]/88 text-white text-[11px] font-medium backdrop-blur-xs">
                      <Eye className="w-3.5 h-3.5 text-[#DFBA74]" />
                      Pratinjau Interaktif
                    </span>
                  </div>
                </div>

                {/* Live Theme Switcher Tabs for the 4 Misty Botanical Series */}
                <div className="mt-4">
                  <p className="text-[11px] uppercase tracking-[0.2em] text-[#7A6F64] text-center mb-2.5">
                    Seri Botani Berkabut Terbaru
                  </p>
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-1.5">
                    {heroTemplates.map((tpl) => {
                      const active = tpl.id === activeHeroTemplate.id;
                      return (
                        <button
                          key={tpl.id}
                          type="button"
                          onClick={() => setActiveHeroId(tpl.id)}
                          className={`px-2.5 py-2 rounded-xl text-[11px] font-medium border transition-all flex items-center justify-center gap-1.5 ${
                            active
                              ? 'bg-[#1C1917] text-white border-[#1C1917]'
                              : 'bg-[#FFFDF9] text-[#524940] border-[#E4D9C7] hover:border-[#B8894A]'
                          }`}
                        >
                          <span
                            className="w-2.5 h-2.5 rounded-full shrink-0 border border-black/15"
                            style={{ backgroundColor: tpl.theme.primary }}
                          />
                          <span className="truncate">{HERO_SHORT_LABELS[tpl.id] || tpl.name}</span>
                        </button>
                      );
                    })}
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>
      </section>

      {/* ==================== 10 PORTOFOLIO UNDANGAN WEBSITE (ANIMASI GESER KE KIRI PERLAHAN & BISA DIGESER MANUAL) ==================== */}
      <section
        id="portofolio"
        className="border-b border-[#E7DEC9] bg-[#F5EFE6]/70 py-12 sm:py-16 overflow-hidden"
      >
        <div className="max-w-7xl mx-auto px-4 sm:px-8 mb-6 sm:mb-8 flex flex-col md:flex-row md:items-end justify-between gap-4">
          <div className="max-w-2xl">
            <p className="text-xs font-semibold tracking-[0.24em] uppercase text-[#9A7136] mb-1.5">
              Portofolio Pilihan · 10 Undangan Website
            </p>
            <h2
              className="font-serif text-2xl sm:text-4xl font-semibold text-[#1C1917] leading-tight"
              style={{ textWrap: 'balance' }}
            >
              Inspirasi Nyata Pernikahan Pasangan Indonesia
            </h2>
            <p className="text-xs sm:text-sm text-[#6B6156] mt-1.5">
              Geser ke kiri atau kanan dengan sentuhan jari maupun mouse — ketuk kartu mana saja
              untuk membuka isi undangan dan profil mempelai.
            </p>
          </div>

          <div className="flex items-center justify-between md:justify-end gap-3 shrink-0">
            <span className="text-[11px] sm:text-xs text-[#7A6F64]">
              Geser manual atau jeda saat disentuh
            </span>
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => nudgePortfolio(-1)}
                aria-label="Geser daftar portofolio ke kiri"
                className="w-8 h-8 rounded-full border border-[#DFD3BE] bg-[#FFFDF9] hover:border-[#B8894A] text-[#1C1917] inline-flex items-center justify-center transition-colors"
              >
                <ChevronLeft className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={() => nudgePortfolio(1)}
                aria-label="Geser daftar portofolio ke kanan"
                className="w-8 h-8 rounded-full border border-[#DFD3BE] bg-[#FFFDF9] hover:border-[#B8894A] text-[#1C1917] inline-flex items-center justify-center transition-colors"
              >
                <ChevronRight className="w-4 h-4" />
              </button>
            </div>
          </div>
        </div>

        <div className="relative max-w-7xl mx-auto">
          <div
            aria-hidden="true"
            className="hidden sm:block pointer-events-none absolute inset-y-0 left-0 w-10 lg:w-16 z-20 bg-gradient-to-r from-[#F6F1E9] to-transparent"
          />
          <div
            aria-hidden="true"
            className="hidden sm:block pointer-events-none absolute inset-y-0 right-0 w-10 lg:w-16 z-20 bg-gradient-to-l from-[#F6F1E9] to-transparent"
          />

          <div
            ref={portfolioScrollerRef}
            onScroll={handlePortfolioScroll}
            onMouseEnter={() => {
              isPortfolioHoveredRef.current = true;
            }}
            onMouseLeave={() => {
              isPortfolioHoveredRef.current = false;
              if (isPortfolioDraggingRef.current) {
                isPortfolioDraggingRef.current = false;
                setIsDraggingPortfolio(false);
              }
            }}
            onTouchStart={() => {
              const el = portfolioScrollerRef.current;
              const tr = portfolioTrackRef.current;
              if (el && tr) {
                const halfWidth = tr.scrollWidth / 2;
                if (halfWidth > 20 && el.scrollLeft < 24) {
                  el.scrollLeft += halfWidth;
                }
              }
              pausePortfolioTemporarily(2400);
            }}
            onTouchEnd={() => pausePortfolioTemporarily(1400)}
            onPointerDown={(e) => {
              if (e.pointerType !== 'mouse') return;
              const el = portfolioScrollerRef.current;
              if (!el) return;
              isPortfolioDraggingRef.current = true;
              setIsDraggingPortfolio(true);
              pointerStartXRef.current = e.clientX;
              scrollStartLeftRef.current = el.scrollLeft;
              dragDistanceRef.current = 0;
            }}
            onPointerMove={(e) => {
              if (!isPortfolioDraggingRef.current || e.pointerType !== 'mouse') return;
              const el = portfolioScrollerRef.current;
              if (!el) return;
              const dx = e.clientX - pointerStartXRef.current;
              dragDistanceRef.current = Math.max(dragDistanceRef.current, Math.abs(dx));
              el.scrollLeft = scrollStartLeftRef.current - dx;
              scrollAccumulatorRef.current = el.scrollLeft;
            }}
            onPointerUp={(e) => {
              if (e.pointerType !== 'mouse') return;
              isPortfolioDraggingRef.current = false;
              setIsDraggingPortfolio(false);
              window.setTimeout(() => {
                dragDistanceRef.current = 0;
              }, 80);
            }}
            onPointerCancel={() => {
              isPortfolioDraggingRef.current = false;
              setIsDraggingPortfolio(false);
              dragDistanceRef.current = 0;
            }}
            className={`portfolio-marquee-viewport select-none ${
              isDraggingPortfolio ? 'cursor-grabbing' : 'cursor-grab'
            }`}
          >
            <div ref={portfolioTrackRef} className="portfolio-marquee-track px-3 sm:px-8">
              {[0, 1].map((copyIdx) => (
                <div
                  key={copyIdx}
                  aria-hidden={copyIdx === 1}
                  className={`flex items-stretch gap-2.5 sm:gap-4 lg:gap-5 pr-2.5 sm:pr-4 lg:pr-5 ${
                    copyIdx === 1 ? 'portfolio-marquee-duplicate' : ''
                  }`}
                >
                  {LANDING_PORTFOLIOS.map((item) => {
                    const tpl = resolveTemplateById(templates, item.templateId);
                    return (
                      <article
                        key={`${copyIdx}-${item.id}`}
                        className="w-[112px] sm:w-[168px] md:w-[200px] lg:w-[238px] xl:w-[264px] shrink-0 bg-[#FFFDF9] border border-[#E7DEC9] hover:border-[#B8894A] rounded-xl sm:rounded-2xl overflow-hidden flex flex-col transition-colors"
                      >
                        <button
                          type="button"
                          tabIndex={copyIdx === 1 ? -1 : 0}
                          onClick={() => openPortfolioPreview(item)}
                          aria-label={`Buka portofolio undangan ${item.groomName} dan ${item.brideName} dari ${item.city}`}
                          className="group relative aspect-[3/3.8] w-full overflow-hidden border-b border-[#EFE6D8] text-left focus:outline-none"
                        >
                          <div className="w-full h-full transition-transform duration-700 ease-out group-hover:scale-[1.03]">
                            <TemplateSplashThumbnail
                              template={tpl}
                              groomName={item.groomName}
                              brideName={item.brideName}
                              coverPhoto={item.coverPhoto}
                              guestName="Keluarga & Sahabat"
                              showPhoneFrame
                              animated={false}
                            />
                          </div>
                        </button>

                        <div className="p-2 sm:p-3.5 flex-1 flex flex-col justify-between gap-2">
                          <div>
                            <p className="text-[9px] sm:text-[11px] font-medium text-[#7A6F64] truncate">
                              {item.city} · {item.dateLabel}
                            </p>
                            <h3 className="font-serif text-[12px] sm:text-base font-semibold text-[#1C1917] mt-0.5 truncate">
                              {item.groomName} &amp; {item.brideName}
                            </h3>
                            <p className="hidden sm:block text-[11px] text-[#6B6156] mt-0.5 truncate">
                              {tpl.name}
                            </p>
                          </div>

                          <button
                            type="button"
                            tabIndex={copyIdx === 1 ? -1 : 0}
                            onClick={() => openPortfolioPreview(item)}
                            className="w-full py-1 sm:py-1.5 px-2 sm:px-3 rounded-lg sm:rounded-xl border border-[#E4D9C7] hover:border-[#B8894A] hover:bg-[#FAF6EE] text-[10px] sm:text-xs font-medium text-[#1C1917] inline-flex items-center justify-between transition-colors"
                          >
                            <span className="sm:hidden">Lihat</span>
                            <span className="hidden sm:inline">Buka Undangan</span>
                            <ArrowRight className="w-3 h-3 sm:w-3.5 sm:h-3.5 text-[#9A7136] shrink-0" />
                          </button>
                        </div>
                      </article>
                    );
                  })}
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* ==================== KOLEKSI TEMPLATE ==================== */}
      <section id="tema" className="max-w-7xl mx-auto px-5 sm:px-8 py-16 sm:py-24">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-5 mb-10">
          <div className="max-w-xl">
            <p className="text-xs font-semibold tracking-[0.24em] uppercase text-[#9A7136] mb-2">
              Galeri Desain
            </p>
            <h2 className="font-serif text-2xl sm:text-4xl font-semibold text-[#1C1917] leading-tight">
              Tampilan Nyata di Layar Ponsel Tamu Anda
            </h2>
            <p className="text-sm text-[#6B6156] mt-2">
              Setiap tema dilengkapi animasi masuk yang dinamis, ornamen botani bergoyang lembut,
              serta navigasi bawah yang nyaman diakses satu tangan.
            </p>
          </div>
          <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
            <button
              type="button"
              onClick={() => setSelectedGroup('All')}
              className={`px-3.5 py-2 rounded-xl text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                selectedGroup === 'All'
                  ? 'bg-[#1C1917] text-white'
                  : 'bg-[#FFFDF9] border border-[#E5DAC8] text-[#5C5349] hover:border-[#B8894A]'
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
                    ? 'bg-[#1C1917] text-white'
                    : 'bg-[#FFFDF9] border border-[#E5DAC8] text-[#5C5349] hover:border-[#B8894A]'
                }`}
              >
                {group.shortLabel}
              </button>
            ))}
          </div>
        </div>

        <div className="space-y-12">
          {(selectedGroup === 'All'
            ? groupedLandingSections.map((s) => ({
                meta: s.meta,
                items: s.meta.id === 'free-simple' ? s.items : s.items.slice(0, 4),
                total: s.items.length,
              }))
            : [{ meta: null, items: visibleTemplates, total: visibleTemplates.length }]
          ).map((section) => (
            <div key={section.meta?.id || 'filtered'} className="space-y-5">
              {section.meta && (
                <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-2 pb-3 border-b border-[#E5DAC8]">
                  <div>
                    <h3 className="font-serif text-xl sm:text-2xl font-semibold text-[#1C1917]">
                      {section.meta.label}{' '}
                      <span className="text-xs font-sans font-medium text-[#8C8073] tabular-nums">
                        ({section.total})
                      </span>
                    </h3>
                    <p className="text-xs text-[#6B6156] mt-0.5">{section.meta.description}</p>
                  </div>
                  {section.total > section.items.length && (
                    <button
                      type="button"
                      onClick={() => setSelectedGroup(section.meta!.id)}
                      className="text-xs font-semibold text-[#9A7136] hover:text-[#7A5828] whitespace-nowrap self-start sm:self-auto"
                    >
                      Lihat semua ({section.total})
                    </button>
                  )}
                </div>
              )}

              <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-5">
                {section.items.map((tpl) => (
                  <article
                    key={tpl.id}
                    className="bg-[#FFFDF9] border border-[#E7DEC9] hover:border-[#C69C5D] rounded-xl sm:rounded-2xl overflow-hidden flex flex-col transition-all"
                  >
                    <div
                      onClick={() => openTemplatePreview(tpl)}
                      role="button"
                      tabIndex={0}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter' || e.key === ' ') {
                          e.preventDefault();
                          openTemplatePreview(tpl);
                        }
                      }}
                      className="group relative aspect-[3/4] overflow-hidden cursor-pointer border-b border-[#EFE6D8]"
                    >
                      <div className="w-full h-full transition-transform duration-700 ease-out group-hover:scale-[1.03]">
                        <TemplateSplashThumbnail template={tpl} showPhoneFrame />
                      </div>
                    </div>

                    <div className="p-2.5 sm:p-4 flex-1 flex flex-col">
                      <div className="flex items-center justify-between gap-1 text-[10px] sm:text-[11px] text-[#7E7367] mb-0.5 sm:mb-1">
                        <span className="truncate">{getTemplateStyleLabel(tpl)}</span>
                        <span className="inline-flex items-center gap-0.5 sm:gap-1 font-medium text-[#9A7136] shrink-0">
                          {tpl.isPremium && <Crown className="w-3 h-3" />}
                          {tpl.isPremium ? 'Premium' : 'Gratis'}
                        </span>
                      </div>
                      <h3 className="font-serif text-xs sm:text-base font-semibold text-[#1C1917] truncate">
                        {tpl.name}
                      </h3>
                      <div className="grid grid-cols-2 gap-1.5 sm:gap-2 mt-2.5 sm:mt-4">
                        <button
                          type="button"
                          onClick={() => openTemplatePreview(tpl)}
                          className="py-1.5 sm:py-2 px-1.5 sm:px-3 rounded-lg sm:rounded-xl border border-[#E4D9C7] text-[11px] sm:text-xs font-medium text-[#1C1917] hover:border-[#B8894A] inline-flex items-center justify-center gap-1 whitespace-nowrap"
                        >
                          <Eye className="w-3 h-3 sm:w-3.5 sm:h-3.5 shrink-0" />
                          <span className="hidden sm:inline">Pratinjau</span>
                          <span className="sm:hidden">Lihat</span>
                        </button>
                        <button
                          type="button"
                          onClick={onOpenAuth}
                          className="py-1.5 sm:py-2 px-1.5 sm:px-3 rounded-lg sm:rounded-xl bg-[#1C1917] hover:bg-[#322C27] text-white text-[11px] sm:text-xs font-medium transition-colors whitespace-nowrap"
                        >
                          Pakai
                        </button>
                      </div>
                    </div>
                  </article>
                ))}
              </div>
            </div>
          ))}
        </div>

        <div className="mt-10 text-center">
          <button
            type="button"
            onClick={onOpenAuth}
            className="inline-flex items-center gap-2 px-6 py-3 rounded-xl border border-[#D8CCB8] bg-[#FFFDF9] hover:border-[#B8894A] text-sm font-medium text-[#1C1917] transition-colors"
          >
            <span>Jelajahi Seluruh {templates.length} Tema di Studio</span>
            <ArrowRight className="w-4 h-4 text-[#9A7136]" />
          </button>
        </div>
      </section>

      {/* ==================== BANNER PROMOSI UNDANGAN DIGITAL ==================== */}
      <section className="max-w-7xl mx-auto px-5 sm:px-8 pb-16 sm:pb-24">
        <div className="relative rounded-3xl overflow-hidden border border-[#E4D9C7] bg-[#F3ECE1] min-h-[340px] sm:min-h-[400px] flex items-center">
          <img
            src={GENERATED_ASSETS.promoInvitationBanner}
            alt="Ilustrasi undangan pernikahan digital e-Moment dengan amplop segel emas dan bunga mawar putih"
            loading="lazy"
            decoding="async"
            referrerPolicy="no-referrer"
            className="absolute inset-0 w-full h-full object-cover object-right"
          />
          <div
            aria-hidden="true"
            className="absolute inset-0 bg-gradient-to-r from-[#FAF7F2]/96 via-[#FAF7F2]/88 to-[#FAF7F2]/18 sm:to-transparent"
          />
          <div className="relative z-10 w-full max-w-xl p-7 sm:p-12 lg:p-14 space-y-5">
            <p className="text-xs font-semibold tracking-[0.22em] uppercase text-[#9A7136]">
              Promosi Undangan Digital · Siap Terbit dalam Menit
            </p>
            <h2
              className="font-serif text-2xl sm:text-4xl font-semibold text-[#1C1917] leading-[1.12]"
              style={{ textWrap: 'balance' }}
            >
              Satu Tautan Elegan untuk Semua Momen Bahagia Anda
            </h2>
            <p className="text-sm text-[#4F473E] leading-relaxed">
              Mulai gratis tanpa kartu kredit. Sesuaikan foto, kisah cinta, musik latar, amplop
              digital, dan kirim link dengan nama setiap tamu langsung lewat WhatsApp.
            </p>
            <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-[#6B6156]">
              <span>{templates.length}+ Tema Eksklusif</span>
              <span aria-hidden="true">·</span>
              <span>RSVP Real-time</span>
              <span aria-hidden="true">·</span>
              <span>Siap untuk HP &amp; Desktop</span>
            </div>
            <div className="flex flex-wrap items-center gap-3 pt-1">
              <button
                type="button"
                onClick={onOpenAuth}
                className="px-6 py-3 rounded-xl bg-[#1C1917] hover:bg-[#322C27] text-white text-sm font-semibold inline-flex items-center gap-2 transition-colors whitespace-nowrap"
              >
                <span>Buat Undangan Sekarang</span>
                <ArrowRight className="w-4 h-4 text-[#DFBA74]" />
              </button>
              <button
                type="button"
                onClick={onOpenDemo}
                className="px-4 py-3 text-sm font-medium text-[#1C1917] hover:text-[#9A7136] underline underline-offset-4 transition-colors whitespace-nowrap"
              >
                Lihat Demo Langsung
              </button>
            </div>
          </div>
        </div>
      </section>

      {/* ==================== KEUNGGULAN BENTO ==================== */}
      <section id="fitur" className="bg-[#F3ECE1] border-y border-[#E5DAC8] py-16 sm:py-24">
        <div className="max-w-7xl mx-auto px-5 sm:px-8">
          <div className="max-w-2xl mb-12">
            <p className="text-xs font-semibold tracking-[0.24em] uppercase text-[#9A7136] mb-2">
              Dirancang untuk Pengantin &amp; WO
            </p>
            <h2 className="font-serif text-2xl sm:text-4xl font-semibold text-[#1C1917] leading-tight">
              Semua Alat Pengelolaan Undangan dalam Satu Ruang Kerja
            </h2>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-12 gap-5">
            <div className="md:col-span-7 bg-[#FFFDF9] border border-[#E4D9C7] rounded-2xl p-6 sm:p-8 flex flex-col justify-between">
              <div>
                <span className="font-mono text-xs text-[#9A7136] tabular-nums">01.</span>
                <h3 className="font-serif text-xl sm:text-2xl font-semibold text-[#1C1917] mt-2">
                  Editor Visual Langsung &amp; 20 Bagian Modular
                </h3>
                <p className="text-sm text-[#5C5349] mt-2.5 leading-relaxed">
                  Ubah nama mempelai, jadwal akad &amp; resepsi, peta lokasi, rekening hadiah,
                  kisah cinta, ketebalan huruf, hingga kompresi foto otomatis sambil melihat hasil
                  langsung di bingkai ponsel maupun desktop.
                </p>
              </div>
              <div className="mt-6 pt-5 border-t border-[#EFE7DA] grid grid-cols-2 sm:grid-cols-3 gap-3 text-xs text-[#524940]">
                <span>Kompresi Foto Otomatis</span>
                <span>Pustaka &amp; Unggah Musik</span>
                <span>Avatar Mempelai Bawaan</span>
              </div>
            </div>

            <div className="md:col-span-5 bg-[#1C1917] text-[#FAF7F2] rounded-2xl p-6 sm:p-8 flex flex-col justify-between">
              <div>
                <span className="font-mono text-xs text-[#DFBA74] tabular-nums">02.</span>
                <h3 className="font-serif text-xl sm:text-2xl font-semibold text-white mt-2">
                  Auto Fullscreen &amp; Sticky Bottom Nav
                </h3>
                <p className="text-sm text-[#CEC4B7] mt-2.5 leading-relaxed">
                  Saat tamu mengetuk tombol Buka Undangan, layar otomatis masuk mode penuh yang
                  imersif lengkap dengan bilah navigasi bawah lengket, kontrol musik, dan efek
                  bunga bergoyang halus.
                </p>
              </div>
              <div className="mt-6 pt-5 border-t border-white/15 text-xs text-[#DFBA74]">
                Nyaman digulir dengan satu tangan di semua ukuran HP
              </div>
            </div>

            <div className="md:col-span-5 bg-[#FFFDF9] border border-[#E4D9C7] rounded-2xl p-6 sm:p-8">
              <span className="font-mono text-xs text-[#9A7136] tabular-nums">03.</span>
              <h3 className="font-serif text-xl font-semibold text-[#1C1917] mt-2">
                Manajemen Tamu, Impor CSV &amp; Kirim WhatsApp
              </h3>
              <p className="text-sm text-[#5C5349] mt-2.5 leading-relaxed">
                Kelompokkan tamu VIP, keluarga, dan rekan kerja. Buat tautan nama tamu personal
                otomatis lengkap dengan template pesan WhatsApp yang rapi dan sopan.
              </p>
            </div>

            <div className="md:col-span-7 bg-[#FFFDF9] border border-[#E4D9C7] rounded-2xl p-6 sm:p-8">
              <span className="font-mono text-xs text-[#9A7136] tabular-nums">04.</span>
              <h3 className="font-serif text-xl font-semibold text-[#1C1917] mt-2">
                RSVP Real-time, Buku Tamu Digital &amp; Analitik Kunjungan
              </h3>
              <p className="text-sm text-[#5C5349] mt-2.5 leading-relaxed">
                Pantau jumlah tamu yang hadir, sesi acara pilihan, ucapan doa restu yang dapat
                dimoderasi, serta ekspor rekap kehadiran ke CSV kapan pun dibutuhkan panitia.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* ==================== PAKET & HARGA ==================== */}
      <section id="harga" className="max-w-7xl mx-auto px-5 sm:px-8 py-16 sm:py-24">
        <div className="text-center max-w-2xl mx-auto mb-12">
          <p className="text-xs font-semibold tracking-[0.24em] uppercase text-[#9A7136] mb-2">
            Transparan &amp; Tanpa Biaya Tersembunyi
          </p>
          <h2 className="font-serif text-2xl sm:text-4xl font-semibold text-[#1C1917]">
            Pilih Paket Sesuai Kebutuhan Acara Anda
          </h2>
          <p className="text-sm text-[#6B6156] mt-2">
            Mulai gratis terlebih dahulu untuk mencoba studio, lalu tingkatkan kapan saja saat siap
            membuka tema premium dan kuota tamu lebih besar.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {plans.map((plan) => {
            const isHighlighted = plan.tier === 'premium';
            const durationLabel =
              plan.priceIdr === 0
                ? 'Selamanya'
                : plan.durationDays >= 365
                  ? '1 Tahun'
                  : `${plan.durationDays} Hari`;
            return (
              <div
                key={plan.id}
                className={`rounded-2xl p-6 sm:p-7 flex flex-col justify-between border ${
                  isHighlighted
                    ? 'bg-[#1C1917] text-[#FAF7F2] border-[#1C1917] shadow-xl'
                    : 'bg-[#FFFDF9] text-[#1C1917] border-[#E4D9C7]'
                }`}
              >
                <div>
                  <div className="flex items-center justify-between gap-2 mb-3">
                    <h3 className="font-serif text-xl font-semibold">{plan.name}</h3>
                    {isHighlighted && (
                      <span className="text-[11px] font-semibold uppercase tracking-[0.16em] text-[#DFBA74]">
                        Paling Populer
                      </span>
                    )}
                  </div>
                  {plan.tagline && (
                    <p
                      className={`text-xs leading-relaxed mb-5 ${
                        isHighlighted ? 'text-[#C8BEB2]' : 'text-[#6B6156]'
                      }`}
                    >
                      {plan.tagline}
                    </p>
                  )}
                  <div className="mb-6 pb-6 border-b border-current/12">
                    <span className="font-serif text-3xl sm:text-4xl font-semibold tabular-nums">
                      {plan.priceIdr === 0 ? 'Gratis' : formatIdr(plan.priceIdr)}
                    </span>
                    <span
                      className={`text-xs ml-1.5 ${
                        isHighlighted ? 'text-[#BDB2A5]' : 'text-[#7A6F64]'
                      }`}
                    >
                      / {durationLabel}
                    </span>
                  </div>

                  <ul className="space-y-2.5 text-xs mb-8">
                    <li className="flex items-start gap-2.5">
                      <Check
                        className={`w-4 h-4 shrink-0 mt-0.5 ${
                          isHighlighted ? 'text-[#DFBA74]' : 'text-[#9A7136]'
                        }`}
                      />
                      <span>Hingga {plan.maxInvitations} proyek undangan aktif</span>
                    </li>
                    <li className="flex items-start gap-2.5">
                      <Check
                        className={`w-4 h-4 shrink-0 mt-0.5 ${
                          isHighlighted ? 'text-[#DFBA74]' : 'text-[#9A7136]'
                        }`}
                      />
                      <span>
                        Kapasitas hingga {plan.maxGuestsPerInvitation.toLocaleString('id-ID')} tamu per undangan
                      </span>
                    </li>
                    {(plan.features || []).map((feat, idx) => (
                      <li key={`${plan.id}-feat-${idx}`} className="flex items-start gap-2.5">
                        <Check
                          className={`w-4 h-4 shrink-0 mt-0.5 ${
                            isHighlighted ? 'text-[#DFBA74]' : 'text-[#9A7136]'
                          }`}
                        />
                        <span>{feat}</span>
                      </li>
                    ))}
                  </ul>
                </div>

                <button
                  type="button"
                  onClick={onOpenAuth}
                  className={`w-full py-3 rounded-xl text-xs font-semibold transition-colors ${
                    isHighlighted
                      ? 'bg-[#DFBA74] hover:bg-[#CFA75E] text-[#1C1917]'
                      : 'bg-[#1C1917] hover:bg-[#322C27] text-white'
                  }`}
                >
                  {plan.priceIdr === 0 ? 'Mulai Gratis Sekarang' : `Pilih Paket ${plan.name}`}
                </button>
              </div>
            );
          })}
        </div>
      </section>

      {/* ==================== BANNER PROGRAM AFILIASI 30% ==================== */}
      <section id="afiliasi" className="max-w-7xl mx-auto px-5 sm:px-8 pb-16 sm:pb-24">
        <div className="rounded-3xl overflow-hidden bg-[#1C1917] text-[#FAF7F2] border border-[#342D26] grid grid-cols-1 lg:grid-cols-12 items-stretch">
          <div className="lg:col-span-7 p-7 sm:p-12 lg:p-14 flex flex-col justify-center space-y-5">
            <p className="text-xs font-semibold tracking-[0.22em] uppercase text-[#DFBA74]">
              Program Kemitraan &amp; Afiliasi · Bagi Hasil 30%
            </p>
            <h2
              className="font-serif text-2xl sm:text-4xl font-semibold text-white leading-[1.12]"
              style={{ textWrap: 'balance' }}
            >
              Rekomendasikan e-Moment, Terima Komisi 30% Setiap Transaksi
            </h2>
            <p className="text-sm text-[#CFC5B8] leading-relaxed max-w-xl">
              Cocok untuk wedding organizer, fotografer, vendor dekorasi, maupun kreator konten.
              Cukup bagikan tautan referral unik Anda — setiap pembayaran langganan yang
              terverifikasi otomatis menambah saldo komisi Anda.
            </p>

            <div className="grid grid-cols-3 gap-4 pt-2 pb-1 border-t border-white/12 max-w-md">
              <div>
                <p className="font-serif text-2xl sm:text-3xl font-semibold text-[#DFBA74] tabular-nums">
                  30%
                </p>
                <p className="text-xs text-[#BDB2A5] mt-0.5">Bagi Hasil</p>
              </div>
              <div>
                <p className="font-serif text-2xl sm:text-3xl font-semibold text-white tabular-nums">
                  Rp 50rb
                </p>
                <p className="text-xs text-[#BDB2A5] mt-0.5">Minimal Tarik</p>
              </div>
              <div>
                <p className="font-serif text-2xl sm:text-3xl font-semibold text-white">
                  Gratis
                </p>
                <p className="text-xs text-[#BDB2A5] mt-0.5">Biaya Daftar</p>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-4 pt-1">
              <button
                type="button"
                onClick={onOpenAuth}
                className="px-6 py-3 rounded-xl bg-[#DFBA74] hover:bg-[#CFA75E] text-[#1C1917] text-sm font-semibold inline-flex items-center gap-2 transition-colors whitespace-nowrap"
              >
                <span>Gabung Program Afiliasi</span>
                <ArrowRight className="w-4 h-4" />
              </button>
              <span className="text-xs text-[#A89E92]">
                Pantau klik, komisi, dan pencairan langsung dari dasbor
              </span>
            </div>
          </div>

          <div className="lg:col-span-5 relative min-h-[260px] sm:min-h-[320px] lg:min-h-0 bg-[#27221D]">
            <img
              src={GENERATED_ASSETS.promoAffiliatePhoto}
              alt="Meja kerja kemitraan e-Moment dengan laptop, kartu undangan berlapis emas, dan pena kuningan"
              loading="lazy"
              decoding="async"
              referrerPolicy="no-referrer"
              className="w-full h-full object-cover object-center lg:absolute lg:inset-0"
            />
            <div
              aria-hidden="true"
              className="hidden lg:block absolute inset-y-0 left-0 w-24 bg-gradient-to-r from-[#1C1917] to-transparent"
            />
            <div
              aria-hidden="true"
              className="lg:hidden absolute inset-x-0 top-0 h-16 bg-gradient-to-b from-[#1C1917] to-transparent"
            />
          </div>
        </div>
      </section>

      {/* ==================== FAQ ==================== */}
      <section id="faq" className="bg-[#FFFDF9] border-t border-[#E7DEC9] py-16 sm:py-24">
        <div className="max-w-3xl mx-auto px-5 sm:px-8">
          <div className="text-center mb-10">
            <p className="text-xs font-semibold tracking-[0.24em] uppercase text-[#9A7136] mb-2">
              Tanya Jawab
            </p>
            <h2 className="font-serif text-2xl sm:text-4xl font-semibold text-[#1C1917]">
              Pertanyaan yang Sering Diajukan
            </h2>
          </div>

          <div className="divide-y divide-[#EAE1D3] border-y border-[#EAE1D3]">
            {FAQ_ITEMS.map((item, idx) => {
              const isOpen = openFaqIdx === idx;
              return (
                <div key={item.q} className="py-4">
                  <button
                    type="button"
                    onClick={() => setOpenFaqIdx(isOpen ? null : idx)}
                    className="w-full flex items-center justify-between gap-4 text-left"
                  >
                    <span className="font-serif text-base font-semibold text-[#1C1917]">
                      {item.q}
                    </span>
                    <ChevronDown
                      className={`w-4 h-4 shrink-0 text-[#9A7136] transition-transform duration-300 ${
                        isOpen ? 'rotate-180' : ''
                      }`}
                    />
                  </button>
                  {isOpen && (
                    <p className="mt-3 text-sm text-[#5C5349] leading-relaxed pr-6">{item.a}</p>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* ==================== CLOSING CTA & QUIET FOOTER ==================== */}
      <section className="bg-[#1C1917] text-[#FAF7F2]">
        <div className="max-w-7xl mx-auto px-5 sm:px-8 py-14 sm:py-16 flex flex-col md:flex-row items-start md:items-center justify-between gap-6 border-b border-white/10">
          <div className="max-w-xl">
            <h2 className="font-serif text-2xl sm:text-3xl font-semibold text-white">
              Siap Menyambut Tamu Undangan dengan Kesan Pertama yang Berkesan?
            </h2>
            <p className="text-sm text-[#C8BEB2] mt-2">
              Masuk dengan akun Google dan publikasikan undangan pernikahan digital Anda hari ini.
            </p>
          </div>
          <button
            type="button"
            onClick={onOpenAuth}
            className="px-6 py-3.5 rounded-xl bg-[#DFBA74] hover:bg-[#CFA75E] text-[#1C1917] text-sm font-semibold inline-flex items-center gap-2 shrink-0 transition-colors"
          >
            <span>Mulai Buat Undangan</span>
            <ArrowRight className="w-4 h-4" />
          </button>
        </div>

        <footer className="max-w-7xl mx-auto px-5 sm:px-8 py-10 space-y-8 text-xs text-[#A89E92]">
          <div className="grid grid-cols-1 md:grid-cols-12 gap-8">
            <div className="md:col-span-5 space-y-3">
              <BrandLogo size="sm" variant="light" />
              <p className="text-xs text-[#9E9386] leading-relaxed max-w-sm">
                Platform undangan pernikahan digital dengan koleksi tema editorial, manajemen tamu &amp; RSVP langsung, serta tautan personal WhatsApp.
              </p>
            </div>

            <div className="md:col-span-3 space-y-2.5">
              <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-[#DFBA74]">
                Platform
              </p>
              <div className="flex flex-col gap-2">
                <a href="#tema" className="hover:text-white transition-colors">
                  Koleksi Tema
                </a>
                <a href="#fitur" className="hover:text-white transition-colors">
                  Keunggulan
                </a>
                <a href="#harga" className="hover:text-white transition-colors">
                  Harga &amp; Paket
                </a>
                <a href="#afiliasi" className="hover:text-white transition-colors">
                  Program Afiliasi (30%)
                </a>
                {onOpenBlog && (
                  <a
                    href="/blog"
                    onClick={(e) => {
                      e.preventDefault();
                      onOpenBlog();
                    }}
                    className="hover:text-white transition-colors"
                  >
                    Blog &amp; Kalkulator Wedding
                  </a>
                )}
              </div>
            </div>

            <div className="md:col-span-4 space-y-2.5">
              <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-[#DFBA74]">
                Ketentuan &amp; Kebijakan
              </p>
              <div className="grid grid-cols-2 gap-x-4 gap-y-2">
                {LEGAL_DOCUMENTS.map((doc) => (
                  <a
                    key={doc.slug}
                    href={`/${doc.slug}`}
                    onClick={(e) => {
                      if (onOpenLegal) {
                        e.preventDefault();
                        onOpenLegal(doc.slug);
                      }
                    }}
                    className="hover:text-white transition-colors"
                  >
                    {doc.navLabel}
                  </a>
                ))}
                {supportWa && (
                  <a
                    href={`https://wa.me/${supportWa}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="hover:text-white transition-colors"
                  >
                    Hubungi WhatsApp
                  </a>
                )}
              </div>
            </div>
          </div>

          <div className="pt-6 border-t border-white/10 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 text-[11px] text-[#8E8377]">
            <p>© {new Date().getFullYear()} {platformSettings.siteName || 'e-Moment'} · {siteDomain}</p>
            <p>Undangan Pernikahan Digital Indonesia</p>
          </div>
        </footer>
      </section>

      {/* ==================== LIVE TEMPLATE PREVIEW MODAL ==================== */}
      {previewTemplate && (
        <div className="fixed inset-0 z-50 bg-black/65 backdrop-blur-xs flex items-center justify-center p-3 sm:p-5">
          <div className="bg-[#FAF7F2] rounded-2xl border border-[#E6DCCB] w-full max-w-5xl h-[90vh] flex flex-col overflow-hidden shadow-2xl">
            <div className="px-4 sm:px-5 py-3.5 bg-[#FFFDF9] border-b border-[#EAE1D3] flex flex-wrap items-center justify-between gap-3">
              <div>
                <h3 className="font-serif text-base sm:text-lg font-semibold text-[#1C1917]">
                  {previewPortfolio
                    ? `${previewPortfolio.groomName} & ${previewPortfolio.brideName}`
                    : previewTemplate.name}
                </h3>
                <p className="text-xs text-[#756B61]">
                  {previewPortfolio
                    ? `${previewPortfolio.city} · ${previewTemplate.name}`
                    : `${getTemplateStyleLabel(previewTemplate)} · ${
                        previewTemplate.isPremium ? 'Tema Premium' : 'Tema Gratis'
                      }`}
                </p>
              </div>
              <div className="flex items-center gap-2">
                <div className="hidden sm:flex items-center gap-1 p-1 bg-[#F4EFE6] rounded-xl">
                  <button
                    type="button"
                    onClick={() => setPreviewDevice('mobile')}
                    className={`px-3 py-1.5 rounded-lg text-xs font-medium inline-flex items-center gap-1.5 ${
                      previewDevice === 'mobile' ? 'bg-white text-[#1C1917] shadow-sm' : 'text-[#756B61]'
                    }`}
                  >
                    <Smartphone className="w-3.5 h-3.5" /> Ponsel
                  </button>
                  <button
                    type="button"
                    onClick={() => setPreviewDevice('desktop')}
                    className={`px-3 py-1.5 rounded-lg text-xs font-medium inline-flex items-center gap-1.5 ${
                      previewDevice === 'desktop' ? 'bg-white text-[#1C1917] shadow-sm' : 'text-[#756B61]'
                    }`}
                  >
                    <Monitor className="w-3.5 h-3.5" /> Desktop
                  </button>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    closePreviewModal();
                    onOpenAuth();
                  }}
                  className="px-4 py-2 rounded-xl bg-[#1C1917] hover:bg-[#322C27] text-white text-xs font-semibold"
                >
                  Gunakan Tema Ini
                </button>
                <button
                  type="button"
                  onClick={closePreviewModal}
                  className="p-2 rounded-xl border border-[#E6DCCB] text-[#756B61] hover:text-[#1C1917]"
                  aria-label="Tutup pratinjau"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>

            <div className="flex-1 min-h-0 overflow-hidden p-4 sm:p-6 flex justify-center bg-[#EFEAE0]">
              <div
                className={`transition-all bg-white shadow-xl h-full min-h-0 overflow-y-auto overscroll-contain ${
                  previewDevice === 'mobile'
                    ? 'w-[375px] max-w-full rounded-[32px] border-[6px] border-[#1E1B18]'
                    : 'w-full max-w-3xl rounded-2xl border border-[#DCD2C2]'
                }`}
              >
                <InvitationRenderer
                  invitation={{ ...activePreviewInvitation, styleOverrides: {} }}
                  template={previewTemplate}
                  guestName={previewPortfolio ? 'Keluarga & Sahabat' : 'Ahmad Fauzi'}
                  mode="preview"
                />
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
