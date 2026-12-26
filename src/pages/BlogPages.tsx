import React, { useEffect, useMemo, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  Calculator,
  Calendar,
  Check,
  ChevronDown,
  Clock,
  Copy,
  ExternalLink,
  MessageCircle,
  Search,
  Sparkles,
} from 'lucide-react';
import { BlogPostDoc } from '../types';
import { BLOG_CATEGORIES } from '../data/blogSeed';
import {
  fetchLiveBlogPosts,
  recordBlogArticleEngaged,
  recordBlogArticleView,
} from '../services/firestoreService';
import { BrandLogo } from '../components/ui/BrandLogo';
import { WeddingCalculatorTool } from '../components/blog/WeddingCalculatorTool';
import { CALCULATOR_FAQS } from '../lib/weddingCalculator';
import { LegalSlug } from '../data/legalDocs';

function formatIndoDate(iso: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso.slice(0, 10);
  return new Intl.DateTimeFormat('id-ID', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  }).format(d);
}

function isSafeHref(raw: string): boolean {
  const trimmed = raw.trim();
  return (
    trimmed.startsWith('/') ||
    trimmed.startsWith('https://') ||
    trimmed.startsWith('http://')
  );
}

interface InlineNavHandlers {
  onNavigateHome: () => void;
  onNavigateBlog: (slug?: string) => void;
}

function renderStyledSegment(segment: string, keyPrefix: string): React.ReactNode[] {
  const parts = segment.split(/(\*\*[^*]+\*\*|\*[^*]+\*)/g);
  return parts.map((part, i) => {
    if (part.startsWith('**') && part.endsWith('**')) {
      return (
        <strong key={`${keyPrefix}-b-${i}`} className="font-semibold text-[#1E1B18]">
          {part.slice(2, -2)}
        </strong>
      );
    }
    if (part.startsWith('*') && part.endsWith('*')) {
      return (
        <em key={`${keyPrefix}-i-${i}`} className="italic">
          {part.slice(1, -1)}
        </em>
      );
    }
    return <React.Fragment key={`${keyPrefix}-t-${i}`}>{part}</React.Fragment>;
  });
}

function renderInlineFormatting(text: string, nav?: InlineNavHandlers): React.ReactNode[] {
  const linkRegex = /\[([^\]]+)\]\(([^)\s]+)\)/g;
  const nodes: React.ReactNode[] = [];
  let lastIdx = 0;
  let match: RegExpExecArray | null;
  let linkCounter = 0;

  while ((match = linkRegex.exec(text)) !== null) {
    if (match.index > lastIdx) {
      nodes.push(...renderStyledSegment(text.slice(lastIdx, match.index), `pre-${linkCounter}`));
    }
    const label = match[1];
    const href = match[2].trim();
    if (isSafeHref(href)) {
      const isInternal = href.startsWith('/') || href.startsWith('https://e-moment.web.id');
      if (isInternal && nav) {
        const internalPath = href.replace(/^https:\/\/e-moment\.web\.id/i, '') || '/';
        nodes.push(
          <a
            key={`lnk-${linkCounter}`}
            href={internalPath}
            onClick={(e) => {
              e.preventDefault();
              if (internalPath === '/' || internalPath.startsWith('/#')) {
                nav.onNavigateHome();
                return;
              }
              const blogMatch = internalPath.match(/^\/blog\/([a-z0-9-]+)\/?$/i);
              if (blogMatch) {
                nav.onNavigateBlog(blogMatch[1].toLowerCase());
                return;
              }
              if (/^\/blog\/?$/i.test(internalPath)) {
                nav.onNavigateBlog();
                return;
              }
              window.location.href = internalPath;
            }}
            className="text-[#8E6528] hover:text-[#1E1B18] font-medium underline decoration-[#C69C5D]/70 underline-offset-4 transition-colors"
          >
            {label}
          </a>
        );
      } else {
        nodes.push(
          <a
            key={`lnk-${linkCounter}`}
            href={href}
            target="_blank"
            rel="noopener noreferrer"
            className="text-[#2D6257] hover:text-[#1E1B18] font-medium underline decoration-[#2D6257]/50 underline-offset-4 inline-flex items-baseline gap-0.5 transition-colors"
          >
            <span>{label}</span>
            <ExternalLink className="w-3 h-3 shrink-0 inline-block translate-y-[1px] opacity-75" />
          </a>
        );
      }
    } else {
      nodes.push(<React.Fragment key={`lnk-${linkCounter}`}>{label}</React.Fragment>);
    }
    lastIdx = match.index + match[0].length;
    linkCounter += 1;
  }

  if (lastIdx < text.length) {
    nodes.push(...renderStyledSegment(text.slice(lastIdx), 'tail'));
  }

  return nodes;
}

const SafeMarkdownContent: React.FC<{
  markdown: string;
  onNavigateHome: () => void;
  onNavigateBlog: (slug?: string) => void;
}> = ({ markdown, onNavigateHome, onNavigateBlog }) => {
  const blocks = useMemo(() => markdown.split(/\n{2,}/), [markdown]);
  const nav = useMemo(
    () => ({ onNavigateHome, onNavigateBlog }),
    [onNavigateHome, onNavigateBlog]
  );

  return (
    <div className="space-y-5 text-[15px] sm:text-base leading-[1.82] text-[#3A332D]">
      {blocks.map((raw, idx) => {
        const block = raw.trim();
        if (!block) return null;

        const imgMatch = block.match(/^!\[([^\]]*)\]\(([^)\s]+)\)$/);
        if (imgMatch && isSafeHref(imgMatch[2])) {
          return (
            <figure
              key={idx}
              className="my-7 overflow-hidden rounded-2xl border border-[#E5DAC8] bg-[#FFFDF9] shadow-xs"
            >
              <img
                src={imgMatch[2]}
                alt={imgMatch[1] || 'Tangkapan layar panduan e-Moment'}
                loading="lazy"
                decoding="async"
                className="w-full h-auto block object-cover"
              />
              {imgMatch[1] && (
                <figcaption className="px-4 py-2.5 text-xs text-[#6B6156] bg-[#F8F3EB] border-t border-[#ECE2D3] text-center">
                  {imgMatch[1]}
                </figcaption>
              )}
            </figure>
          );
        }

        if (block.startsWith('### ')) {
          return (
            <h3
              key={idx}
              className="font-serif text-xl sm:text-2xl font-semibold text-[#1E1B18] pt-3 tracking-tight"
            >
              {renderInlineFormatting(block.slice(4), nav)}
            </h3>
          );
        }

        if (block.startsWith('## ')) {
          return (
            <h2
              key={idx}
              className="font-serif text-2xl sm:text-3xl font-semibold text-[#1E1B18] pt-6 pb-1.5 border-b border-[#E7DFD2] tracking-tight"
            >
              {renderInlineFormatting(block.slice(3), nav)}
            </h2>
          );
        }

        if (block.startsWith('> ')) {
          return (
            <blockquote
              key={idx}
              className="border-l-2 border-[#B8894A] bg-[#F5EFE5] px-5 py-4 rounded-r-xl italic text-[#3F362E]"
            >
              {renderInlineFormatting(block.slice(2), nav)}
            </blockquote>
          );
        }

        const lines = block.split('\n').map((l) => l.trim()).filter(Boolean);
        if (lines.every((l) => /^[-*]\s+\[[ xX]\]\s+/.test(l))) {
          return (
            <ul key={idx} className="space-y-2.5 pl-1 list-none">
              {lines.map((line, i) => {
                const checked = /^[-*]\s+\[[xX]\]\s+/.test(line);
                const text = line.replace(/^[-*]\s+\[[ xX]\]\s+/, '');
                return (
                  <li key={i} className="flex items-start gap-2.5">
                    <span
                      aria-hidden="true"
                      className={`mt-1.5 inline-flex h-4 w-4 shrink-0 items-center justify-center rounded border ${
                        checked
                          ? 'border-[#A67C3D] bg-[#A67C3D] text-white'
                          : 'border-[#C9B9A3] bg-white'
                      }`}
                    >
                      {checked && <Check className="w-3 h-3" />}
                    </span>
                    <span>{renderInlineFormatting(text, nav)}</span>
                  </li>
                );
              })}
            </ul>
          );
        }

        if (lines.every((l) => /^[-*]\s+/.test(l))) {
          return (
            <ul key={idx} className="space-y-2.5 pl-5 list-disc marker:text-[#A67C3D]">
              {lines.map((line, i) => (
                <li key={i} className="pl-1">
                  {renderInlineFormatting(line.replace(/^[-*]\s+/, ''), nav)}
                </li>
              ))}
            </ul>
          );
        }

        if (lines.every((l) => /^\d+\.\s+/.test(l))) {
          return (
            <ol key={idx} className="space-y-2.5 pl-5 list-decimal marker:text-[#A67C3D] marker:font-semibold">
              {lines.map((line, i) => (
                <li key={i} className="pl-1">
                  {renderInlineFormatting(line.replace(/^\d+\.\s+/, ''), nav)}
                </li>
              ))}
            </ol>
          );
        }

        return <p key={idx}>{renderInlineFormatting(block, nav)}</p>;
      })}
    </div>
  );
};

function syncDocumentSeo(opts: {
  title: string;
  description: string;
  canonicalPath: string;
  jsonLd?: Record<string, unknown>;
}) {
  document.title = opts.title;
  const setMeta = (selector: string, attr: 'name' | 'property', key: string, content: string) => {
    let el = document.querySelector(selector) as HTMLMetaElement | null;
    if (!el) {
      el = document.createElement('meta');
      el.setAttribute(attr, key);
      document.head.appendChild(el);
    }
    el.setAttribute('content', content);
  };
  const canonicalUrl = `${window.location.origin}${opts.canonicalPath}`;
  setMeta('meta[name="description"]', 'name', 'description', opts.description);
  setMeta('meta[property="og:title"]', 'property', 'og:title', opts.title);
  setMeta('meta[property="og:description"]', 'property', 'og:description', opts.description);
  setMeta('meta[property="og:url"]', 'property', 'og:url', canonicalUrl);
  let link = document.querySelector('link[rel="canonical"]') as HTMLLinkElement | null;
  if (!link) {
    link = document.createElement('link');
    link.rel = 'canonical';
    document.head.appendChild(link);
  }
  link.href = canonicalUrl;

  const existingScript = document.getElementById('emoment-blog-jsonld');
  if (existingScript) existingScript.remove();
  if (opts.jsonLd) {
    const script = document.createElement('script');
    script.id = 'emoment-blog-jsonld';
    script.type = 'application/ld+json';
    script.textContent = JSON.stringify(opts.jsonLd);
    document.head.appendChild(script);
  }
}

export const PublicBlogPage: React.FC<{
  slug?: string;
  onNavigateHome: () => void;
  onNavigateBlog: (slug?: string) => void;
  onGetStarted: () => void;
  onNavigateLegal?: (slug: LegalSlug) => void;
}> = ({ slug, onNavigateHome, onNavigateBlog, onGetStarted, onNavigateLegal }) => {
  const [posts, setPosts] = useState<BlogPostDoc[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [category, setCategory] = useState<string>('Semua');
  const [copied, setCopied] = useState(false);
  const [openFaq, setOpenFaq] = useState<number | null>(0);

  useEffect(() => {
    const client = 'ca-pub-8470074648680474';
    if (document.querySelector(`script[src*="${client}"]`)) return;
    const script = document.createElement('script');
    script.async = true;
    script.src = `https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=${client}`;
    script.crossOrigin = 'anonymous';
    document.head.appendChild(script);
  }, []);

  useEffect(() => {
    let active = true;
    setLoading(true);
    fetchLiveBlogPosts()
      .then((list) => {
        if (active) setPosts(list);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const activePost = useMemo(
    () => (slug ? posts.find((p) => p.slug === slug.toLowerCase()) || null : null),
    [slug, posts]
  );

  const isCalculatorRoute = (slug || '').toLowerCase() === 'kalkulator-wedding';

  useEffect(() => {
    if (isCalculatorRoute) {
      syncDocumentSeo({
        title: 'Kalkulator Budget & Katering Pernikahan Indonesia | e-Moment',
        description:
          'Kalkulator wedding gratis standar Indonesia: hitung RAB pernikahan, porsi buffet & gubukan (pax), biaya KUA, serta simulasi target tabungan bulanan bersama pasangan.',
        canonicalPath: '/blog/kalkulator-wedding',
        jsonLd: {
          '@context': 'https://schema.org',
          '@type': 'WebApplication',
          name: 'Kalkulator Wedding e-Moment',
          applicationCategory: 'FinanceApplication',
          operatingSystem: 'Web',
          inLanguage: 'id-ID',
          offers: { '@type': 'Offer', price: '0', priceCurrency: 'IDR' },
          description:
            'Alat perencana RAB pernikahan, estimasi porsi katering buffet & gubukan, serta target tabungan bulanan sesuai standar pernikahan Indonesia.',
          mainEntity: CALCULATOR_FAQS.map((f) => ({
            '@type': 'Question',
            name: f.question,
            acceptedAnswer: { '@type': 'Answer', text: f.answer },
          })),
        },
      });
      window.scrollTo({ top: 0, behavior: 'instant' as ScrollBehavior });
      return;
    }
    if (slug && activePost) {
      syncDocumentSeo({
        title: activePost.metaTitle || `${activePost.title} | e-Moment`,
        description: activePost.metaDescription || activePost.excerpt,
        canonicalPath: `/blog/${activePost.slug}`,
        jsonLd: {
          '@context': 'https://schema.org',
          '@type': 'BlogPosting',
          headline: activePost.title,
          description: activePost.metaDescription || activePost.excerpt,
          datePublished: activePost.publishAt,
          inLanguage: 'id-ID',
          author: { '@type': 'Organization', name: activePost.authorName },
        },
      });
      window.scrollTo({ top: 0, behavior: 'instant' as ScrollBehavior });
    } else if (!slug) {
      syncDocumentSeo({
        title: 'Blog & Panduan Pernikahan Digital | e-Moment',
        description:
          'Artikel harian seputar undangan pernikahan digital, checklist persiapan nikah, inspirasi dekorasi, budget, dan adat Nusantara dari e-Moment.',
        canonicalPath: '/blog',
      });
    }
  }, [slug, activePost, isCalculatorRoute]);

  useEffect(() => {
    if (!slug || !activePost || isCalculatorRoute) return;
    recordBlogArticleView({
      slug: activePost.slug,
      title: activePost.title,
      category: activePost.category,
    });

    let engagedSent = false;
    const sendEngaged = () => {
      if (engagedSent) return;
      engagedSent = true;
      recordBlogArticleEngaged(activePost.slug);
      window.clearTimeout(timerId);
      window.removeEventListener('scroll', onScroll);
    };

    const timerId = window.setTimeout(sendEngaged, 15000);
    const onScroll = () => {
      const scrollable = document.documentElement.scrollHeight;
      if (scrollable <= 0) return;
      if ((window.scrollY + window.innerHeight) / scrollable >= 0.5) {
        sendEngaged();
      }
    };
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => {
      window.clearTimeout(timerId);
      window.removeEventListener('scroll', onScroll);
    };
  }, [slug, activePost, isCalculatorRoute]);

  const filteredPosts = useMemo(() => {
    const q = search.trim().toLowerCase();
    return posts.filter((p) => {
      const catOk = category === 'Semua' || p.category === category;
      const qOk =
        !q ||
        p.title.toLowerCase().includes(q) ||
        p.excerpt.toLowerCase().includes(q) ||
        p.focusKeyword.toLowerCase().includes(q) ||
        p.category.toLowerCase().includes(q);
      return catOk && qOk;
    });
  }, [posts, search, category]);

  const handleCopyShare = async () => {
    try {
      await navigator.clipboard.writeText(window.location.href);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // Clipboard blocked
    }
  };

  const relatedPosts = useMemo(() => {
    if (!activePost) return [];
    return posts.filter((p) => p.slug !== activePost.slug).slice(0, 3);
  }, [posts, activePost]);

  return (
    <div className="min-h-screen bg-[#FAF7F2] text-[#24201C] flex flex-col">
      {/* Editorial Top Header (3-zone Top Bar Contract) */}
      <header className="sticky top-0 z-30 bg-[#FAF7F2]/92 backdrop-blur-md border-b border-[#E7DFD2] print:hidden">
        <div className="max-w-6xl mx-auto px-5 h-16 flex items-center justify-between gap-8">
          <button
            type="button"
            onClick={onNavigateHome}
            className="flex items-center gap-2 shrink-0 whitespace-nowrap cursor-pointer"
            aria-label="Beranda e-Moment"
          >
            <BrandLogo className="w-7 h-7" />
            <span className="font-serif text-lg font-semibold tracking-tight text-[#1E1B18]">
              e-Moment
            </span>
          </button>

          <nav className="hidden sm:flex items-center gap-6 text-xs font-medium text-[#5E544B]">
            <button
              type="button"
              onClick={onNavigateHome}
              className="hover:text-[#1E1B18] whitespace-nowrap shrink-0 cursor-pointer"
            >
              Beranda
            </button>
            <button
              type="button"
              onClick={() => onNavigateBlog()}
              className={`whitespace-nowrap shrink-0 cursor-pointer transition-colors ${
                !isCalculatorRoute
                  ? 'text-[#8E6528] font-semibold underline decoration-[#C69C5D] underline-offset-8'
                  : 'hover:text-[#1E1B18]'
              }`}
            >
              Blog &amp; Panduan
            </button>
            <button
              type="button"
              onClick={() => onNavigateBlog('kalkulator-wedding')}
              className={`whitespace-nowrap shrink-0 cursor-pointer transition-colors ${
                isCalculatorRoute
                  ? 'text-[#8E6528] font-semibold underline decoration-[#C69C5D] underline-offset-8'
                  : 'hover:text-[#1E1B18]'
              }`}
            >
              Kalkulator Wedding
            </button>
          </nav>

          <button
            type="button"
            onClick={onGetStarted}
            className="px-4 py-2 rounded-lg bg-[#1E1B18] hover:bg-[#332D27] text-[#FAF7F2] text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            Buat Undangan
          </button>
        </div>
      </header>

      <main className="flex-1">
        {isCalculatorRoute ? (
          <WeddingCalculatorTool
            onNavigateBlog={onNavigateBlog}
            onGetStarted={onGetStarted}
          />
        ) : loading ? (
          <div className="max-w-5xl mx-auto px-5 py-20 text-center text-sm text-[#756B61]">
            Memuat artikel terbaru...
          </div>
        ) : slug ? (
          activePost ? (
            /* ARTICLE DETAIL VIEW */
            <article className="max-w-3xl mx-auto px-5 py-10 sm:py-14 space-y-8">
              <nav aria-label="Breadcrumb" className="flex flex-wrap items-center gap-2 text-xs text-[#756B61]">
                <button type="button" onClick={onNavigateHome} className="hover:text-[#1E1B18]">
                  Beranda
                </button>
                <span>/</span>
                <button type="button" onClick={() => onNavigateBlog()} className="hover:text-[#1E1B18]">
                  Blog
                </button>
                <span>/</span>
                <span className="text-[#24201C] line-clamp-1">{activePost.category}</span>
              </nav>

              <header className="space-y-4">
                <p className="text-xs font-semibold uppercase tracking-[0.16em] text-[#A67C3D]">
                  {activePost.category}
                </p>
                <h1 className="font-serif text-3xl sm:text-4xl lg:text-[42px] font-semibold leading-[1.16] text-[#1E1B18] tracking-tight">
                  {activePost.title}
                </h1>
                <p className="text-base text-[#5E544B] leading-relaxed">{activePost.excerpt}</p>

                <div className="flex flex-wrap items-center justify-between gap-4 pt-4 border-y border-[#E7DFD2] py-3 text-xs text-[#6B6056]">
                  <div className="flex flex-wrap items-center gap-4">
                    <span className="font-medium text-[#24201C]">{activePost.authorName}</span>
                    <time dateTime={activePost.publishAt} className="inline-flex items-center gap-1.5">
                      <Calendar className="w-3.5 h-3.5 text-[#A67C3D]" />
                      {formatIndoDate(activePost.publishAt)}
                    </time>
                    <span className="inline-flex items-center gap-1.5">
                      <Clock className="w-3.5 h-3.5 text-[#A67C3D]" />
                      {activePost.readingMinutes} menit baca
                    </span>
                  </div>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={handleCopyShare}
                      className="px-3 py-1.5 rounded-full border border-[#DDD3C4] bg-white hover:bg-[#F5EFE6] text-[#24201C] inline-flex items-center gap-1.5"
                    >
                      {copied ? <Check className="w-3.5 h-3.5 text-emerald-700" /> : <Copy className="w-3.5 h-3.5" />}
                      {copied ? 'Disalin' : 'Salin Link'}
                    </button>
                    <a
                      href={`https://wa.me/?text=${encodeURIComponent(`${activePost.title} — ${window.location.href}`)}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="px-3 py-1.5 rounded-full bg-[#1E8E5A] hover:bg-[#18764B] text-white inline-flex items-center gap-1.5"
                    >
                      <MessageCircle className="w-3.5 h-3.5" />
                      Bagikan
                    </a>
                  </div>
                </div>
              </header>

              <figure className="space-y-2">
                <div className="aspect-[16/9] w-full overflow-hidden rounded-2xl border border-[#E7DFD2] bg-[#EFE9DF]">
                  <img
                    src={activePost.coverImage}
                    alt={activePost.coverAlt}
                    className="w-full h-full object-cover"
                  />
                </div>
                <figcaption className="text-[11px] text-[#8A7E72] text-center">
                  {activePost.coverAlt}
                </figcaption>
              </figure>

              <SafeMarkdownContent
                markdown={activePost.contentMarkdown}
                onNavigateHome={onNavigateHome}
                onNavigateBlog={onNavigateBlog}
              />

              {activePost.keywords && activePost.keywords.length > 0 && (
                <div className="pt-4 border-t border-[#E7DFD2] flex flex-wrap items-center gap-2 text-xs text-[#6B6056]">
                  <span className="font-semibold text-[#24201C]">Topik:</span>
                  {activePost.keywords.map((kw, i) => (
                    <span key={i} className="px-2.5 py-1 rounded-full bg-white border border-[#E7DFD2]">
                      {kw}
                    </span>
                  ))}
                </div>
              )}

              {/* FAQ Section matching FAQPage JSON-LD */}
              {activePost.faqs && activePost.faqs.length > 0 && (
                <section className="pt-6 space-y-4">
                  <h2 className="font-serif text-2xl font-semibold text-[#1E1B18]">
                    Pertanyaan yang Sering Diajukan
                  </h2>
                  <div className="divide-y divide-[#E7DFD2] border-y border-[#E7DFD2]">
                    {activePost.faqs.map((faq, i) => {
                      const isOpen = openFaq === i;
                      return (
                        <div key={i} className="py-4">
                          <button
                            type="button"
                            onClick={() => setOpenFaq(isOpen ? null : i)}
                            className="w-full flex items-center justify-between gap-4 text-left text-sm font-semibold text-[#1E1B18]"
                          >
                            <span>{faq.question}</span>
                            <ChevronDown
                              className={`w-4 h-4 shrink-0 text-[#A67C3D] transition-transform ${
                                isOpen ? 'rotate-180' : ''
                              }`}
                            />
                          </button>
                          {isOpen && (
                            <p className="mt-2.5 text-sm leading-relaxed text-[#5E544B]">
                              {faq.answer}
                            </p>
                          )}
                        </div>
                      );
                    })}
                  </div>
                </section>
              )}

              {/* Conversion CTA */}
              <div className="rounded-2xl bg-[#1E1B18] text-[#FAF7F2] p-7 sm:p-9 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-5">
                <div className="space-y-1.5">
                  <p className="text-xs uppercase tracking-[0.18em] text-[#D4AF6A] inline-flex items-center gap-1.5">
                    <Sparkles className="w-3.5 h-3.5" /> e-Moment Studio
                  </p>
                  <h3 className="font-serif text-2xl font-semibold">
                    Siap membuat undangan pernikahan digital yang berkesan?
                  </h3>
                  <p className="text-xs text-[#CFC5B8] max-w-md">
                    Pilih puluhan tema editorial termasuk Photo Carousel modern, RSVP otomatis, dan tautan tamu personal.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={onGetStarted}
                  className="px-6 py-3 rounded-full bg-[#C69C5D] hover:bg-[#B28749] text-[#1E1B18] text-xs font-semibold shrink-0 inline-flex items-center gap-2"
                >
                  Mulai Gratis <ArrowRight className="w-4 h-4" />
                </button>
              </div>

              {relatedPosts.length > 0 && (
                <section className="pt-8 space-y-5">
                  <div className="flex items-center justify-between">
                    <h2 className="font-serif text-2xl font-semibold text-[#1E1B18]">Artikel Lainnya</h2>
                    <button
                      type="button"
                      onClick={() => onNavigateBlog()}
                      className="text-xs font-semibold text-[#A67C3D] inline-flex items-center gap-1 hover:underline"
                    >
                      Semua Artikel <ArrowRight className="w-3.5 h-3.5" />
                    </button>
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-5">
                    {relatedPosts.map((rp) => (
                      <button
                        key={rp.slug}
                        type="button"
                        onClick={() => onNavigateBlog(rp.slug)}
                        className="text-left group space-y-2.5"
                      >
                        <div className="aspect-[16/9] rounded-xl overflow-hidden border border-[#E7DFD2] bg-[#EFE9DF]">
                          <img
                            src={rp.coverImage}
                            alt={rp.coverAlt}
                            className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                          />
                        </div>
                        <p className="text-[11px] font-semibold text-[#A67C3D]">{rp.category}</p>
                        <h3 className="font-serif text-base font-semibold text-[#1E1B18] leading-snug group-hover:text-[#A67C3D] transition-colors">
                          {rp.title}
                        </h3>
                      </button>
                    ))}
                  </div>
                </section>
              )}

              <div className="pt-4">
                <button
                  type="button"
                  onClick={() => onNavigateBlog()}
                  className="inline-flex items-center gap-2 text-xs font-semibold text-[#5E544B] hover:text-[#1E1B18]"
                >
                  <ArrowLeft className="w-4 h-4" /> Kembali ke daftar artikel
                </button>
              </div>
            </article>
          ) : (
            <div className="max-w-xl mx-auto px-5 py-24 text-center space-y-4">
              <h1 className="font-serif text-3xl font-semibold text-[#1E1B18]">
                Artikel belum tersedia
              </h1>
              <p className="text-sm text-[#756B61]">
                Artikel ini mungkin masih terjadwal terbit atau tautannya telah berubah.
              </p>
              <button
                type="button"
                onClick={() => onNavigateBlog()}
                className="px-5 py-2.5 rounded-full bg-[#1E1B18] text-white text-xs font-semibold"
              >
                Lihat Artikel Terbaru
              </button>
            </div>
          )
        ) : (
          /* BLOG INDEX VIEW */
          <div className="max-w-6xl mx-auto px-5 py-12 space-y-12">
            <div className="max-w-2xl space-y-3">
              <p className="text-xs font-semibold uppercase tracking-[0.2em] text-[#A67C3D]">
                Jurnal Pernikahan · Artikel Baru Setiap Hari
              </p>
              <h1 className="font-serif text-4xl sm:text-5xl font-semibold text-[#1E1B18] tracking-tight leading-[1.1]">
                Panduan &amp; Inspirasi Pernikahan Modern
              </h1>
              <p className="text-sm sm:text-base text-[#5E544B] leading-relaxed">
                Kumpulan panduan praktis terkurasi—mulai undangan digital, anggaran, dekorasi, hingga adat Nusantara—terbit rutin setiap hari pukul 08.00 WIB.
              </p>
            </div>

            {/* Search & Category Filter */}
            <div className="flex flex-col md:flex-row items-stretch md:items-center justify-between gap-4 border-y border-[#E7DFD2] py-4">
              <div className="flex gap-2 overflow-x-auto no-scrollbar pb-1">
                {['Semua', ...BLOG_CATEGORIES.filter((cat) => posts.some((p) => p.category === cat))].map(
                  (cat) => (
                    <button
                      key={cat}
                      type="button"
                      onClick={() => setCategory(cat)}
                      className={`px-3.5 py-1.5 rounded-full text-xs font-medium whitespace-nowrap transition-colors ${
                        category === cat
                          ? 'bg-[#1E1B18] text-white'
                          : 'bg-white border border-[#E7DFD2] text-[#5E544B] hover:border-[#C69C5D]'
                      }`}
                    >
                      {cat}
                    </button>
                  )
                )}
              </div>
              <div className="relative w-full md:w-64 shrink-0">
                <Search className="w-4 h-4 text-[#8C8073] absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="Cari artikel..."
                  className="w-full pl-9 pr-3 py-2 rounded-full border border-[#E0D6C7] bg-white text-xs focus:outline-none focus:border-[#B8894A]"
                />
              </div>
            </div>

            {/* Featured Tool Strip inside Blog */}
            <button
              type="button"
              onClick={() => onNavigateBlog('kalkulator-wedding')}
              className="w-full p-5 sm:p-6 rounded-xl border border-[#DFD2BC] bg-[#FFFDF9] hover:border-[#A67C3D] transition-colors flex flex-col sm:flex-row sm:items-center justify-between gap-4 text-left cursor-pointer group"
            >
              <div className="flex items-start gap-4">
                <div className="w-10 h-10 rounded-lg bg-[#1E1B18] text-[#DFBA74] flex items-center justify-center shrink-0">
                  <Calculator className="w-5 h-5" />
                </div>
                <div className="space-y-1">
                  <p className="text-[11px] font-medium text-[#8E6528]">
                    Alat Gratis · Standar Pernikahan Indonesia
                  </p>
                  <h2 className="font-serif text-lg sm:text-xl font-semibold text-[#1E1B18] group-hover:text-[#8E6528] transition-colors">
                    Kalkulator Budget, Katering &amp; Tabungan Wedding
                  </h2>
                  <p className="text-xs text-[#5E544B]">
                    Susun RAB otomatis, hitung porsi buffet &amp; gubukan (pax), biaya KUA, dan ekspor CSV atau bagikan ke WhatsApp.
                  </p>
                </div>
              </div>
              <span className="text-xs font-semibold text-[#1E1B18] inline-flex items-center gap-1.5 whitespace-nowrap shrink-0">
                Buka Kalkulator <ArrowRight className="w-4 h-4 text-[#8E6528] group-hover:translate-x-0.5 transition-transform" />
              </span>
            </button>

            {/* Featured Article */}
            {filteredPosts.length > 0 && category === 'Semua' && !search.trim() && (
              <button
                type="button"
                onClick={() => onNavigateBlog(filteredPosts[0].slug)}
                className="w-full grid grid-cols-1 lg:grid-cols-12 gap-7 items-center text-left group"
              >
                <div className="lg:col-span-7 aspect-[16/9] rounded-2xl overflow-hidden border border-[#E7DFD2] bg-[#EFE9DF]">
                  <img
                    src={filteredPosts[0].coverImage}
                    alt={filteredPosts[0].coverAlt}
                    className="w-full h-full object-cover group-hover:scale-[1.03] transition-transform duration-700"
                  />
                </div>
                <div className="lg:col-span-5 space-y-3">
                  <p className="text-xs font-semibold uppercase tracking-[0.16em] text-[#A67C3D]">
                    Pilihan Utama · {filteredPosts[0].category}
                  </p>
                  <h2 className="font-serif text-3xl font-semibold text-[#1E1B18] leading-snug group-hover:text-[#A67C3D] transition-colors">
                    {filteredPosts[0].title}
                  </h2>
                  <p className="text-sm text-[#5E544B] leading-relaxed">{filteredPosts[0].excerpt}</p>
                  <div className="flex items-center gap-4 text-xs text-[#756B61] pt-1">
                    <time dateTime={filteredPosts[0].publishAt}>
                      {formatIndoDate(filteredPosts[0].publishAt)}
                    </time>
                    <span>· {filteredPosts[0].readingMinutes} menit baca</span>
                  </div>
                </div>
              </button>
            )}

            {/* Article Grid */}
            {filteredPosts.length === 0 ? (
              <p className="py-12 text-center text-sm text-[#756B61]">
                Tidak ada artikel yang sesuai dengan pencarian Anda.
              </p>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-x-7 gap-y-10">
                {(category === 'Semua' && !search.trim() ? filteredPosts.slice(1) : filteredPosts).map(
                  (post) => (
                    <button
                      key={post.slug}
                      type="button"
                      onClick={() => onNavigateBlog(post.slug)}
                      className="text-left group flex flex-col space-y-3"
                    >
                      <div className="aspect-[16/9] rounded-2xl overflow-hidden border border-[#E7DFD2] bg-[#EFE9DF]">
                        <img
                          src={post.coverImage}
                          alt={post.coverAlt}
                          loading="lazy"
                          className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                        />
                      </div>
                      <div className="flex items-center justify-between text-[11px]">
                        <span className="font-semibold text-[#A67C3D]">{post.category}</span>
                        <time dateTime={post.publishAt} className="text-[#8C8073]">
                          {formatIndoDate(post.publishAt)}
                        </time>
                      </div>
                      <h3 className="font-serif text-xl font-semibold text-[#1E1B18] leading-snug group-hover:text-[#A67C3D] transition-colors">
                        {post.title}
                      </h3>
                      <p className="text-xs text-[#5E544B] leading-relaxed line-clamp-2">
                        {post.excerpt}
                      </p>
                    </button>
                  )
                )}
              </div>
            )}
          </div>
        )}
      </main>

      <footer className="border-t border-[#E7DFD2] bg-[#F4EFE7] py-8 mt-14 print:hidden">
        <div className="max-w-6xl mx-auto px-5 flex flex-wrap items-center justify-between gap-4 text-xs text-[#6B6056]">
          <p>© {new Date().getFullYear()} e-Moment — Platform Undangan Pernikahan Digital.</p>
          <div className="flex flex-wrap items-center gap-5">
            <button
              type="button"
              onClick={() => onNavigateBlog('kalkulator-wedding')}
              className="hover:text-[#1E1B18] cursor-pointer"
            >
              Kalkulator Wedding
            </button>
            <a
              href="/tentang-kami"
              onClick={(e) => {
                if (onNavigateLegal) {
                  e.preventDefault();
                  onNavigateLegal('tentang-kami');
                }
              }}
              className="hover:text-[#1E1B18]"
            >
              Tentang &amp; Kontak
            </a>
            <a
              href="/ketentuan-layanan"
              onClick={(e) => {
                if (onNavigateLegal) {
                  e.preventDefault();
                  onNavigateLegal('ketentuan-layanan');
                }
              }}
              className="hover:text-[#1E1B18]"
            >
              Ketentuan Layanan
            </a>
            <a
              href="/kebijakan-privasi"
              onClick={(e) => {
                if (onNavigateLegal) {
                  e.preventDefault();
                  onNavigateLegal('kebijakan-privasi');
                }
              }}
              className="hover:text-[#1E1B18]"
            >
              Kebijakan Privasi
            </a>
            <a
              href="/kebijakan-cookie"
              onClick={(e) => {
                if (onNavigateLegal) {
                  e.preventDefault();
                  onNavigateLegal('kebijakan-cookie');
                }
              }}
              className="hover:text-[#1E1B18]"
            >
              Kebijakan Cookie
            </a>
            <a href="/sitemap.xml" target="_blank" rel="noopener noreferrer" className="hover:text-[#1E1B18]">
              Sitemap XML
            </a>
            <button type="button" onClick={onNavigateHome} className="hover:text-[#1E1B18] cursor-pointer">
              Kembali ke Beranda
            </button>
          </div>
        </div>
      </footer>
    </div>
  );
};
