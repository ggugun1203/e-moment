import React, { useEffect } from 'react';
import { ArrowLeft, ArrowRight, Mail, MessageCircle } from 'lucide-react';
import { PlatformSettingDoc } from '../types';
import { LEGAL_DOCUMENTS, LEGAL_DOC_MAP, LegalSlug } from '../data/legalDocs';
import { BrandLogo } from '../components/ui/BrandLogo';

interface PublicLegalPageProps {
  slug: LegalSlug;
  platformSettings: PlatformSettingDoc;
  onNavigateLegal: (slug: LegalSlug) => void;
  onNavigateHome: () => void;
  onNavigateBlog: () => void;
  onGetStarted: () => void;
}

export const PublicLegalPage: React.FC<PublicLegalPageProps> = ({
  slug,
  platformSettings,
  onNavigateLegal,
  onNavigateHome,
  onNavigateBlog,
  onGetStarted,
}) => {
  const activeDoc = LEGAL_DOC_MAP[slug] || LEGAL_DOCUMENTS[0];
  const siteName = platformSettings.siteName || 'e-Moment';
  const siteDomain = platformSettings.baseDomain || 'e-moment.web.id';
  const cleanHost = siteDomain.replace(/^https?:\/\//i, '').replace(/\/.*$/, '');
  const supportEmail = `support@${cleanHost || 'e-moment.web.id'}`;
  const supportWa = (platformSettings.supportWhatsapp || '').replace(/[^0-9]/g, '');

  useEffect(() => {
    const prevTitle = document.title;
    document.title = `${activeDoc.navLabel} — ${siteName}`;
    window.scrollTo({ top: 0, behavior: 'smooth' });
    return () => {
      document.title = prevTitle;
    };
  }, [activeDoc.navLabel, activeDoc.slug, siteName]);

  return (
    <div className="min-h-screen bg-[#FAF7F2] text-[#24201C] flex flex-col">
      {/* Quiet Editorial Top Bar */}
      <header className="sticky top-0 z-30 bg-[#FAF7F2]/92 backdrop-blur-md border-b border-[#E7DEC9]">
        <div className="max-w-6xl mx-auto px-5 sm:px-8 h-16 flex items-center justify-between gap-4">
          <div className="flex items-center gap-4 min-w-0">
            <button
              type="button"
              onClick={onNavigateHome}
              className="text-left focus:outline-none"
              aria-label="Kembali ke beranda e-Moment"
            >
              <BrandLogo size="sm" subtitle="Pusat Informasi & Legal" />
            </button>
          </div>

          <div className="flex items-center gap-4 sm:gap-6 shrink-0 text-xs sm:text-sm">
            <button
              type="button"
              onClick={onNavigateHome}
              className="inline-flex items-center gap-1.5 text-[#5E5449] hover:text-[#1E1B18] transition-colors"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              <span>Beranda</span>
            </button>
            <button
              type="button"
              onClick={onNavigateBlog}
              className="hidden sm:inline-block text-[#5E5449] hover:text-[#1E1B18] transition-colors"
            >
              Blog
            </button>
            <button
              type="button"
              onClick={onGetStarted}
              className="px-4 py-2 rounded-xl bg-[#1E1B18] hover:bg-[#322D28] text-[#FAF7F2] text-xs font-semibold transition-colors"
            >
              Masuk Studio
            </button>
          </div>
        </div>
      </header>

      {/* Main Editorial Two-Column Layout */}
      <main className="flex-1 max-w-6xl w-full mx-auto px-5 sm:px-8 py-10 sm:py-14">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-start">
          {/* Document Index (Left Rail on Desktop, Horizontal Underline Switcher on Mobile) */}
          <aside className="lg:col-span-4 lg:sticky lg:top-24 space-y-6">
            <div className="space-y-1.5">
              <p className="text-[11px] font-semibold uppercase tracking-[0.22em] text-[#9A7136]">
                Dokumen Resmi
              </p>
              <p className="text-xs text-[#6B6056] leading-relaxed">
                Ketentuan penggunaan, pelindungan privasi, pembayaran, dan panduan layanan resmi {siteName}.
              </p>
            </div>

            {/* Mobile horizontal index */}
            <div className="lg:hidden flex items-center gap-5 overflow-x-auto border-b border-[#E7DEC9] pb-1">
              {LEGAL_DOCUMENTS.map((doc) => {
                const isActive = doc.slug === activeDoc.slug;
                return (
                  <button
                    key={doc.slug}
                    type="button"
                    onClick={() => onNavigateLegal(doc.slug)}
                    className={`pb-2.5 text-xs whitespace-nowrap border-b-2 transition-colors ${
                      isActive
                        ? 'border-[#B8894A] text-[#1E1B18] font-semibold'
                        : 'border-transparent text-[#756B61] hover:text-[#1E1B18]'
                    }`}
                  >
                    {doc.navLabel}
                  </button>
                );
              })}
            </div>

            {/* Desktop vertical index */}
            <nav aria-label="Daftar dokumen legal" className="hidden lg:block divide-y divide-[#EAE1D3] border-y border-[#EAE1D3]">
              {LEGAL_DOCUMENTS.map((doc, idx) => {
                const isActive = doc.slug === activeDoc.slug;
                return (
                  <button
                    key={doc.slug}
                    type="button"
                    onClick={() => onNavigateLegal(doc.slug)}
                    className={`w-full py-3.5 px-2 text-left flex items-center justify-between gap-3 transition-colors ${
                      isActive
                        ? 'text-[#1E1B18] font-semibold'
                        : 'text-[#6B6056] hover:text-[#1E1B18]'
                    }`}
                  >
                    <span className="flex items-center gap-3 text-sm">
                      <span
                        className={`text-xs tabular-nums ${
                          isActive ? 'text-[#B8894A] font-semibold' : 'text-[#A09487]'
                        }`}
                      >
                        0{idx + 1}.
                      </span>
                      <span>{doc.navLabel}</span>
                    </span>
                    {isActive && <span className="h-1.5 w-1.5 rounded-full bg-[#B8894A] shrink-0" />}
                  </button>
                );
              })}
            </nav>

            {/* Quick Section Anchors */}
            <div className="hidden lg:block pt-2 space-y-2">
              <p className="text-[11px] font-medium text-[#8C8073]">Isi Halaman Ini</p>
              <ul className="space-y-1.5 text-xs text-[#6B6056]">
                {activeDoc.sections.map((sec) => (
                  <li key={sec.id}>
                    <a
                      href={`#${sec.id}`}
                      className="hover:text-[#1E1B18] transition-colors block py-0.5"
                    >
                      {sec.heading}
                    </a>
                  </li>
                ))}
              </ul>
            </div>
          </aside>

          {/* Document Body */}
          <article className="lg:col-span-8 max-w-3xl">
            <header className="pb-7 border-b border-[#EAE1D3] space-y-3">
              <p className="text-xs font-semibold uppercase tracking-[0.2em] text-[#9A7136]">
                {activeDoc.kicker}
              </p>
              <h1
                className="font-serif text-3xl sm:text-4xl font-semibold text-[#1E1B18] leading-[1.15]"
                style={{ textWrap: 'balance' }}
              >
                {activeDoc.title}
              </h1>
              <p className="text-sm sm:text-base text-[#5E544B] leading-relaxed">
                {activeDoc.subtitle}
              </p>
              <p className="text-xs text-[#8C8073] pt-1">
                Berlaku untuk {siteDomain} · Terakhir diperbarui {activeDoc.updatedAt}
              </p>
            </header>

            <div className="divide-y divide-[#EFE7DA]">
              {activeDoc.sections.map((sec) => (
                <section key={sec.id} id={sec.id} className="py-7 space-y-3.5 scroll-mt-24">
                  <h2 className="font-serif text-xl sm:text-2xl font-semibold text-[#1E1B18]">
                    {sec.heading}
                  </h2>
                  {sec.paragraphs.map((p, idx) => (
                    <p key={idx} className="text-sm sm:text-[15px] text-[#3F3831] leading-[1.8]">
                      {p}
                    </p>
                  ))}
                  {sec.bullets && sec.bullets.length > 0 && (
                    <ul className="space-y-2 pt-1 pl-5 list-disc marker:text-[#B8894A] text-sm sm:text-[15px] text-[#3F3831] leading-[1.75]">
                      {sec.bullets.map((b, bIdx) => (
                        <li key={bIdx}>{b}</li>
                      ))}
                    </ul>
                  )}
                </section>
              ))}
            </div>

            {/* Official Contact Strip */}
            <div className="mt-4 rounded-2xl border border-[#E7DEC9] bg-[#FFFDF9] p-6 sm:p-7 space-y-4">
              <div>
                <p className="text-xs font-semibold uppercase tracking-[0.18em] text-[#9A7136]">
                  Kontak &amp; Pertanyaan Resmi
                </p>
                <h3 className="font-serif text-xl font-semibold text-[#1E1B18] mt-1">
                  Butuh Klarifikasi atau Bantuan Langsung?
                </h3>
                <p className="text-xs sm:text-sm text-[#5E544B] mt-1 leading-relaxed">
                  Hubungi tim dukungan {siteName} melalui jalur resmi berikut untuk pertanyaan legal,
                  pelindungan data pribadi, verifikasi transaksi, atau pelaporan penyalahgunaan tautan.
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-3 text-xs">
                <a
                  href={`mailto:${supportEmail}`}
                  className="inline-flex items-center gap-2 rounded-xl border border-[#D8CBB7] bg-[#FAF7F2] px-4 py-2.5 font-medium text-[#1E1B18] hover:border-[#B8894A] transition-colors"
                >
                  <Mail className="w-3.5 h-3.5 text-[#A67C3D]" />
                  <span>{supportEmail}</span>
                </a>
                {supportWa && (
                  <a
                    href={`https://wa.me/${supportWa}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-2 rounded-xl bg-[#1E1B18] px-4 py-2.5 font-semibold text-[#FAF7F2] hover:bg-[#322D28] transition-colors"
                  >
                    <MessageCircle className="w-3.5 h-3.5 text-[#DFBA74]" />
                    <span>Hubungi WhatsApp Resmi</span>
                  </a>
                )}
                <button
                  type="button"
                  onClick={onGetStarted}
                  className="inline-flex items-center gap-1.5 px-3 py-2 font-medium text-[#9A7136] hover:text-[#1E1B18] transition-colors"
                >
                  <span>Buka Dasbor &amp; Pusat Bantuan</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          </article>
        </div>
      </main>

      {/* Quiet Editorial Footer */}
      <footer className="border-t border-[#E7DEC9] bg-[#F4EFE7] py-8 text-xs text-[#6B6056]">
        <div className="max-w-6xl mx-auto px-5 sm:px-8 flex flex-wrap items-center justify-between gap-4">
          <p>
            © {new Date().getFullYear()} {siteName} · {siteDomain}
          </p>
          <div className="flex flex-wrap items-center gap-5">
            {LEGAL_DOCUMENTS.map((doc) => (
              <a
                key={doc.slug}
                href={`/${doc.slug}`}
                onClick={(e) => {
                  e.preventDefault();
                  onNavigateLegal(doc.slug);
                }}
                className={`transition-colors ${
                  doc.slug === activeDoc.slug ? 'text-[#1E1B18] font-semibold' : 'hover:text-[#1E1B18]'
                }`}
              >
                {doc.navLabel}
              </a>
            ))}
          </div>
        </div>
      </footer>
    </div>
  );
};
