import React, { useEffect, useMemo, useState } from 'react';
import {
  Activity,
  BarChart3,
  Calendar,
  CheckCircle2,
  Clock,
  ExternalLink,
  FilePlus2,
  Globe,
  Image as ImageIcon,
  Lightbulb,
  Pencil,
  Sparkles,
  Trash2,
  X,
} from 'lucide-react';
import {
  BlogAnalyticsPanel,
  BlogSuggestionsPanel,
  BlogTrafficReportPanel,
  SuggestedArticleIdea,
} from './BlogAnalyticsInsights';
import { BlogCategory, BlogFaqItem, BlogPostDoc, BlogStatus } from '../../types';
import {
  BLOG_CATEGORIES,
  BLOG_COVER_PRESETS,
  BLOG_SEED_POSTS,
  getNextAvailablePublishDate,
  isBlogPostLive,
} from '../../data/blogSeed';
import {
  adminDeleteBlogPost,
  adminFetchAllBlogPosts,
  adminSaveBlogPost,
  adminSeedBlogSchedule,
} from '../../services/firestoreService';
import { generateAiBlogArticle } from '../../services/apiClient';

function slugify(raw: string): string {
  return raw
    .toLowerCase()
    .normalize('NFKD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9\s-]/g, '')
    .trim()
    .replace(/\s+/g, '-')
    .replace(/-+/g, '-')
    .slice(0, 80);
}

export const AdminBlogManager: React.FC = () => {
  const [posts, setPosts] = useState<BlogPostDoc[]>([]);
  const [loading, setLoading] = useState(true);
  const [notice, setNotice] = useState<{ type: 'success' | 'error'; text: string } | null>(null);
  const [seeding, setSeeding] = useState(false);

  // AI Generator state
  const [aiTopic, setAiTopic] = useState('');
  const [aiCategory, setAiCategory] = useState<BlogCategory>('Undangan Digital');
  const [aiKeyword, setAiKeyword] = useState('');
  const [aiBusy, setAiBusy] = useState(false);

  // Tabs
  const [activeTab, setActiveTab] = useState<'calendar' | 'traffic' | 'analytics' | 'suggestions'>('calendar');

  // Editor state
  const [editing, setEditing] = useState<BlogPostDoc | null>(null);
  const [saving, setSaving] = useState(false);
  const [keywordsText, setKeywordsText] = useState('');

  const loadPosts = async () => {
    setLoading(true);
    try {
      const list = await adminFetchAllBlogPosts();
      setPosts(list);
    } catch (err) {
      setNotice({
        type: 'error',
        text: err instanceof Error ? err.message : 'Gagal memuat daftar artikel.',
      });
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadPosts();
  }, []);

  const stats = useMemo(() => {
    const now = Date.now();
    let live = 0;
    let scheduled = 0;
    let draft = 0;
    for (const p of posts) {
      if (p.status === 'draft') draft++;
      else if (isBlogPostLive(p, now)) live++;
      else scheduled++;
    }
    return { live, scheduled, draft, nextDate: getNextAvailablePublishDate(posts).slice(0, 10) };
  }, [posts]);

  const openNewDraft = () => {
    const nextIso = getNextAvailablePublishDate(posts);
    const id = `blog-${Date.now()}`;
    setEditing({
      id,
      slug: '',
      title: '',
      metaTitle: '',
      metaDescription: '',
      focusKeyword: '',
      keywords: [],
      category: 'Undangan Digital',
      excerpt: '',
      contentMarkdown: '## Pendahuluan\n\nTulis isi artikel SEO Anda di sini...\n',
      coverImage: BLOG_COVER_PRESETS[0].url,
      coverAlt: '',
      authorName: 'Tim Editorial e-Moment',
      readingMinutes: 5,
      status: 'scheduled',
      publishAt: nextIso,
      faqs: [],
    });
    setKeywordsText('');
  };

  const openEdit = (post: BlogPostDoc) => {
    setEditing({ ...post, faqs: post.faqs ? [...post.faqs] : [] });
    setKeywordsText((post.keywords || []).join(', '));
  };

  const handleSeedSchedule = async (overwriteExisting = false) => {
    setSeeding(true);
    setNotice(null);
    try {
      const updated = await adminSeedBlogSchedule(overwriteExisting);
      await loadPosts();
      setNotice({
        type: 'success',
        text: overwriteExisting
          ? `${updated} artikel bawaan berhasil diperbarui dengan versi SEO terbaru di Firestore.`
          : updated > 0
            ? `${updated} artikel jadwal baru berhasil disimpan ke Firestore.`
            : `Seluruh ${BLOG_SEED_POSTS.length} artikel bawaan sudah ada di Firestore. Gunakan tombol "Perbarui Konten SEO" untuk memuat versi artikel terbaru.`,
      });
    } catch (err) {
      setNotice({
        type: 'error',
        text: err instanceof Error ? err.message : 'Gagal menyimpan jadwal ke Firestore.',
      });
    } finally {
      setSeeding(false);
    }
  };

  const handleUseSuggestionDraft = (idea: SuggestedArticleIdea) => {
    const nextIso = getNextAvailablePublishDate(posts);
    const s = slugify(idea.title);
    setEditing({
      id: `blog-${s.slice(0, 48)}-${Date.now().toString().slice(-4)}`,
      slug: s,
      title: idea.title,
      metaTitle: `${idea.title.slice(0, 52)} | e-Moment`,
      metaDescription: `${idea.reason} Panduan praktis mengenai ${idea.focusKeyword} untuk calon pengantin Indonesia.`.slice(0, 155),
      focusKeyword: idea.focusKeyword,
      keywords: [idea.focusKeyword, ...idea.secondaryKeywords],
      category: idea.category,
      excerpt: idea.reason,
      contentMarkdown: idea.outline,
      coverImage: BLOG_COVER_PRESETS[0].url,
      coverAlt: idea.title,
      authorName: 'Tim Editorial e-Moment',
      readingMinutes: idea.estimatedMinutes,
      status: 'draft',
      publishAt: nextIso,
      faqs: [],
    });
    setKeywordsText([idea.focusKeyword, ...idea.secondaryKeywords].join(', '));
    setActiveTab('calendar');
  };

  const handleUseSuggestionAi = (idea: SuggestedArticleIdea) => {
    setAiTopic(idea.title);
    setAiCategory(idea.category);
    setAiKeyword(idea.focusKeyword);
    setActiveTab('calendar');
    setNotice({
      type: 'success',
      text: `Topik "${idea.title}" sudah dimuat ke Generator AI. Klik "Buat Artikel AI" untuk menulis artikel lengkapnya.`,
    });
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleGenerateAi = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!aiTopic.trim()) return;
    setAiBusy(true);
    setNotice(null);
    try {
      const generated = await generateAiBlogArticle({
        topic: aiTopic.trim(),
        category: aiCategory,
        focusKeyword: aiKeyword.trim() || aiTopic.trim(),
      });
      const nextIso = getNextAvailablePublishDate(posts);
      setEditing({
        id: `blog-${generated.slug.slice(0, 48)}-${Date.now().toString().slice(-4)}`,
        slug: generated.slug,
        title: generated.title,
        metaTitle: generated.metaTitle,
        metaDescription: generated.metaDescription,
        focusKeyword: generated.focusKeyword,
        keywords: generated.keywords,
        category: aiCategory,
        excerpt: generated.excerpt,
        contentMarkdown: generated.contentMarkdown,
        coverImage: generated.coverImage,
        coverAlt: generated.coverAlt,
        authorName: 'Tim Editorial e-Moment',
        readingMinutes: generated.readingMinutes,
        status: 'scheduled',
        publishAt: nextIso,
        faqs: generated.faqs,
      });
      setKeywordsText(generated.keywords.join(', '));
      setAiTopic('');
      setAiKeyword('');
      setNotice({
        type: 'success',
        text: `Artikel AI siap ditinjau dan dijadwalkan untuk tanggal ${nextIso.slice(0, 10)}.`,
      });
    } catch (err) {
      setNotice({
        type: 'error',
        text: err instanceof Error ? err.message : 'Gagal membuat artikel AI.',
      });
    } finally {
      setAiBusy(false);
    }
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editing) return;
    const finalSlug = slugify(editing.slug || editing.title);
    if (!editing.title.trim() || !finalSlug) {
      setNotice({ type: 'error', text: 'Judul dan slug artikel wajib diisi.' });
      return;
    }
    setSaving(true);
    setNotice(null);
    try {
      const kws = keywordsText
        .split(',')
        .map((k) => k.trim())
        .filter(Boolean)
        .slice(0, 10);
      await adminSaveBlogPost({
        ...editing,
        slug: finalSlug,
        metaTitle: editing.metaTitle.trim() || `${editing.title.trim().slice(0, 50)} | e-Moment`,
        metaDescription: editing.metaDescription.trim() || editing.excerpt.trim().slice(0, 155),
        coverAlt: editing.coverAlt.trim() || editing.title.trim(),
        keywords: kws.length > 0 ? kws : editing.focusKeyword ? [editing.focusKeyword] : [],
      });
      await loadPosts();
      setEditing(null);
      setNotice({ type: 'success', text: 'Artikel berhasil disimpan ke jadwal harian.' });
    } catch (err) {
      setNotice({
        type: 'error',
        text: err instanceof Error ? err.message : 'Gagal menyimpan artikel.',
      });
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (post: BlogPostDoc) => {
    setNotice(null);
    try {
      await adminDeleteBlogPost(post.id);
      await loadPosts();
      setNotice({ type: 'success', text: `Artikel "${post.title}" telah dihapus dari Firestore.` });
    } catch (err) {
      setNotice({
        type: 'error',
        text: err instanceof Error ? err.message : 'Gagal menghapus artikel.',
      });
    }
  };

  const updateFaq = (index: number, patch: Partial<BlogFaqItem>) => {
    if (!editing) return;
    const list = [...(editing.faqs || [])];
    list[index] = { ...list[index], ...patch };
    setEditing({ ...editing, faqs: list });
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="font-serif text-2xl sm:text-3xl font-semibold text-[#24201C]">
            Blog &amp; Jadwal Artikel Harian
          </h1>
          <p className="text-xs text-[#756B61] mt-1">
            Terbit otomatis 1 artikel/hari pukul 08.00 WIB lengkap dengan gambar, sitemap XML dinamis, dan Schema.org JSON-LD.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <a
            href="/blog"
            target="_blank"
            rel="noopener noreferrer"
            className="px-3.5 py-2 rounded-xl border border-[#DFD5C5] bg-white hover:bg-[#F5EFE6] text-xs font-medium inline-flex items-center gap-1.5"
          >
            <Globe className="w-3.5 h-3.5" /> Lihat Blog
          </a>
          <a
            href="/sitemap.xml"
            target="_blank"
            rel="noopener noreferrer"
            className="px-3.5 py-2 rounded-xl border border-[#DFD5C5] bg-white hover:bg-[#F5EFE6] text-xs font-medium inline-flex items-center gap-1.5"
          >
            <ExternalLink className="w-3.5 h-3.5" /> Sitemap XML
          </a>
          <button
            type="button"
            disabled={seeding}
            onClick={() => handleSeedSchedule(false)}
            className="px-3.5 py-2 rounded-xl border border-[#C69C5D] bg-[#FAF3E6] hover:bg-[#F4E6CC] text-[#7B5723] text-xs font-semibold inline-flex items-center gap-1.5"
          >
            <Calendar className="w-3.5 h-3.5" />
            {seeding ? 'Menyimpan...' : `Sinkronkan ${BLOG_SEED_POSTS.length} Artikel`}
          </button>
          <button
            type="button"
            disabled={seeding}
            onClick={() => handleSeedSchedule(true)}
            className="px-3.5 py-2 rounded-xl border border-[#2D6257]/40 bg-[#EFF6F4] hover:bg-[#E1EEEA] text-[#1E4F45] text-xs font-semibold inline-flex items-center gap-1.5"
          >
            Perbarui Konten SEO
          </button>
          <button
            type="button"
            onClick={openNewDraft}
            className="px-4 py-2 rounded-xl bg-[#1E1B18] hover:bg-[#322D28] text-white text-xs font-semibold inline-flex items-center gap-1.5"
          >
            <FilePlus2 className="w-3.5 h-3.5" /> Buat Artikel
          </button>
        </div>
      </div>

      {notice && (
        <div
          className={`px-4 py-3 rounded-xl text-xs border ${
            notice.type === 'error'
              ? 'bg-red-50 border-red-200 text-red-800'
              : 'bg-emerald-50 border-emerald-200 text-emerald-800'
          }`}
        >
          {notice.text}
        </div>
      )}

      {/* View Tabs */}
      <div className="flex items-center gap-1.5 border-b border-[#E5DAC8] overflow-x-auto pb-2">
        {(
          [
            { id: 'calendar', label: 'Kalender Editorial', icon: Calendar },
            { id: 'traffic', label: 'Laporan Pengunjung', icon: Activity },
            { id: 'analytics', label: 'Analitik & Insight SEO', icon: BarChart3 },
            { id: 'suggestions', label: 'Saran Artikel Berikutnya', icon: Lightbulb },
          ] as const
        ).map((tab) => {
          const Icon = tab.icon;
          const active = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => setActiveTab(tab.id)}
              className={`px-4 py-2 rounded-xl text-xs font-semibold inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                active
                  ? 'bg-[#1E1B18] text-white'
                  : 'bg-[#FFFDF9] border border-[#EAE1D3] text-[#6B6156] hover:border-[#C69C5D]'
              }`}
            >
              <Icon className="w-3.5 h-3.5" />
              <span>{tab.label}</span>
            </button>
          );
        })}
      </div>

      {activeTab === 'traffic' && <BlogTrafficReportPanel posts={posts} />}

      {activeTab === 'analytics' && (
        <BlogAnalyticsPanel
          posts={posts}
          onEditPost={(p) => {
            openEdit(p);
          }}
          onUseSuggestionDraft={handleUseSuggestionDraft}
          onUseSuggestionAi={handleUseSuggestionAi}
        />
      )}

      {activeTab === 'suggestions' && (
        <BlogSuggestionsPanel
          posts={posts}
          onUseSuggestionDraft={handleUseSuggestionDraft}
          onUseSuggestionAi={handleUseSuggestionAi}
        />
      )}

      {activeTab === 'calendar' && (
        <>
          {/* KPI Summary */}
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            {[
              { label: 'Sudah Terbit (Diindeks)', value: stats.live, icon: CheckCircle2, tone: 'text-emerald-700' },
              { label: 'Terjadwal Harian', value: stats.scheduled, icon: Clock, tone: 'text-[#A67C3D]' },
              { label: 'Draf Disimpan', value: stats.draft, icon: Pencil, tone: 'text-[#6B6056]' },
              { label: 'Slot Kosong Berikutnya', value: stats.nextDate, icon: Calendar, tone: 'text-[#1E1B18]' },
            ].map((kpi) => {
              const Icon = kpi.icon;
              return (
                <div key={kpi.label} className="bg-[#FFFDF9] border border-[#EAE1D3] rounded-2xl p-4 space-y-1">
                  <div className="flex items-center justify-between text-[#756B61]">
                    <span className="text-[11px]">{kpi.label}</span>
                    <Icon className={`w-4 h-4 ${kpi.tone}`} />
                  </div>
                  <p className="text-xl font-semibold text-[#1E1B18] tabular-nums">{kpi.value}</p>
                </div>
              );
            })}
          </div>

          {/* AI SEO Article Generator */}
          <form
            onSubmit={handleGenerateAi}
            className="bg-[#FFFDF9] border border-[#DFC9A4] rounded-2xl p-5 space-y-3"
          >
            <div className="flex items-center gap-2 text-sm font-semibold text-[#1E1B18]">
              <Sparkles className="w-4 h-4 text-[#A67C3D]" />
              Generator Artikel SEO Harian (AI)
            </div>
            <div className="grid grid-cols-1 md:grid-cols-12 gap-3 text-xs">
              <input
                type="text"
                value={aiTopic}
                onChange={(e) => setAiTopic(e.target.value)}
                placeholder="Topik artikel, cth: Tips memilih warna seragam bridesmaid 2027"
                className="md:col-span-5 px-3 py-2.5 rounded-xl border border-[#E4D9C7] bg-white"
                required
              />
              <select
                value={aiCategory}
                onChange={(e) => setAiCategory(e.target.value as BlogCategory)}
                className="md:col-span-3 px-3 py-2.5 rounded-xl border border-[#E4D9C7] bg-white"
              >
                {BLOG_CATEGORIES.map((cat) => (
                  <option key={cat} value={cat}>
                    {cat}
                  </option>
                ))}
              </select>
              <input
                type="text"
                value={aiKeyword}
                onChange={(e) => setAiKeyword(e.target.value)}
                placeholder="Focus keyword (opsional)"
                className="md:col-span-2 px-3 py-2.5 rounded-xl border border-[#E4D9C7] bg-white"
              />
              <button
                type="submit"
                disabled={aiBusy}
                className="md:col-span-2 px-4 py-2.5 rounded-xl bg-[#B8894A] hover:bg-[#A1753A] text-white font-semibold"
              >
                {aiBusy ? 'Menulis...' : 'Buat Artikel AI'}
              </button>
            </div>
          </form>

          {/* Schedule Table */}
          <div className="bg-[#FFFDF9] border border-[#EAE1D3] rounded-2xl overflow-hidden">
            <div className="px-5 py-4 border-b border-[#EFE7DA] flex items-center justify-between">
              <h2 className="font-serif text-base font-semibold text-[#24201C]">
                Kalender Editorial ({posts.length} Artikel)
              </h2>
            </div>
            {loading ? (
              <div className="p-8 text-center text-xs text-[#756B61]">Memuat jadwal...</div>
            ) : (
              <div className="divide-y divide-[#F0E8DC] text-xs">
                {posts.map((p) => {
                  const live = isBlogPostLive(p);
                  return (
                    <div
                      key={p.id}
                      className="px-5 py-3.5 flex flex-wrap md:flex-nowrap items-center justify-between gap-4 hover:bg-[#FAF7F2]"
                    >
                      <div className="flex items-center gap-3.5 min-w-0 flex-1">
                        <img
                          src={p.coverImage}
                          alt={p.coverAlt}
                          className="w-20 h-12 rounded-lg object-cover border border-[#E7DFD2] shrink-0"
                        />
                        <div className="min-w-0">
                          <p className="font-semibold text-[#1E1B18] truncate">{p.title}</p>
                          <p className="text-[11px] text-[#756B61] truncate">
                            {p.category} · /blog/{p.slug} · KW: {p.focusKeyword || '-'}
                          </p>
                        </div>
                      </div>
                      <div className="flex items-center gap-3 shrink-0">
                        <span className="font-mono text-[11px] text-[#5E544B] tabular-nums">
                          {p.publishAt.slice(0, 10)}
                        </span>
                        <span
                          className={`px-2.5 py-1 rounded-full text-[11px] font-semibold ${
                            p.status === 'draft'
                              ? 'bg-stone-100 text-stone-700'
                              : live
                                ? 'bg-emerald-100 text-emerald-800'
                                : 'bg-amber-100 text-amber-800'
                          }`}
                        >
                          {p.status === 'draft' ? 'Draf' : live ? 'Terbit' : 'Terjadwal'}
                        </span>
                        <button
                          type="button"
                          onClick={() => openEdit(p)}
                          className="p-1.5 rounded-lg border border-[#E4D9C7] bg-white hover:bg-[#F5EFE6]"
                          aria-label={`Sunting ${p.title}`}
                        >
                          <Pencil className="w-3.5 h-3.5 text-[#5E544B]" />
                        </button>
                        {p.source === 'firestore' && (
                          <button
                            type="button"
                            onClick={() => handleDelete(p)}
                            className="p-1.5 rounded-lg border border-red-200 bg-white hover:bg-red-50"
                            aria-label={`Hapus ${p.title}`}
                          >
                            <Trash2 className="w-3.5 h-3.5 text-red-700" />
                          </button>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </>
      )}

      {/* Article Editor Modal */}
      {editing && (
        <div className="fixed inset-0 z-50 bg-black/55 backdrop-blur-sm flex items-center justify-center p-4">
          <form
            onSubmit={handleSave}
            className="bg-[#FAF7F2] border border-[#E4D9C7] rounded-2xl w-full max-w-4xl max-h-[92vh] overflow-y-auto p-6 space-y-5 shadow-2xl"
          >
            <div className="flex items-center justify-between border-b border-[#E7DFD2] pb-3">
              <h3 className="font-serif text-xl font-semibold text-[#1E1B18]">
                Editor Artikel SEO
              </h3>
              <button
                type="button"
                onClick={() => setEditing(null)}
                className="p-1.5 rounded-full hover:bg-[#EAE1D3]"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Live Google SERP Preview */}
            <div className="bg-white border border-[#E4D9C7] rounded-xl p-4 space-y-1">
              <p className="text-[10px] font-mono uppercase tracking-wider text-[#8C8073]">
                Pratinjau Google Search
              </p>
              <p className="text-[11px] text-[#202124]">
                https://e-moment.web.id/blog/{editing.slug || slugify(editing.title) || 'slug-artikel'}
              </p>
              <p className="text-base font-medium text-[#1a0dab] truncate">
                {editing.metaTitle || editing.title || 'Judul Artikel SEO'}
              </p>
              <p className="text-xs text-[#4d5156] line-clamp-2">
                {editing.metaDescription || editing.excerpt || 'Deskripsi meta akan muncul di hasil pencarian Google.'}
              </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
              <div>
                <label className="block font-medium mb-1">Judul Artikel</label>
                <input
                  type="text"
                  required
                  value={editing.title}
                  onChange={(e) => {
                    const title = e.target.value;
                    setEditing({
                      ...editing,
                      title,
                      slug: editing.slug || slugify(title),
                    });
                  }}
                  className="w-full px-3 py-2 rounded-xl border border-[#E4D9C7] bg-white"
                />
              </div>
              <div>
                <label className="block font-medium mb-1">Slug URL</label>
                <input
                  type="text"
                  required
                  value={editing.slug}
                  onChange={(e) => setEditing({ ...editing, slug: slugify(e.target.value) })}
                  className="w-full px-3 py-2 rounded-xl border border-[#E4D9C7] bg-white font-mono"
                />
              </div>
              <div>
                <label className="block font-medium mb-1">
                  Meta Title ({editing.metaTitle.length}/60 ideal)
                </label>
                <input
                  type="text"
                  value={editing.metaTitle}
                  onChange={(e) => setEditing({ ...editing, metaTitle: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl border border-[#E4D9C7] bg-white"
                />
              </div>
              <div>
                <label className="block font-medium mb-1">Focus Keyword</label>
                <input
                  type="text"
                  value={editing.focusKeyword}
                  onChange={(e) => setEditing({ ...editing, focusKeyword: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl border border-[#E4D9C7] bg-white"
                />
              </div>
              <div className="md:col-span-2">
                <label className="block font-medium mb-1">
                  Meta Description ({editing.metaDescription.length}/160 ideal)
                </label>
                <textarea
                  rows={2}
                  value={editing.metaDescription}
                  onChange={(e) => setEditing({ ...editing, metaDescription: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl border border-[#E4D9C7] bg-white"
                />
              </div>
              <div>
                <label className="block font-medium mb-1">Kategori / Niche</label>
                <select
                  value={editing.category}
                  onChange={(e) => setEditing({ ...editing, category: e.target.value as BlogCategory })}
                  className="w-full px-3 py-2 rounded-xl border border-[#E4D9C7] bg-white"
                >
                  {BLOG_CATEGORIES.map((cat) => (
                    <option key={cat} value={cat}>{cat}</option>
                  ))}
                </select>
              </div>
              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="block font-medium mb-1">Status</label>
                  <select
                    value={editing.status}
                    onChange={(e) => setEditing({ ...editing, status: e.target.value as BlogStatus })}
                    className="w-full px-3 py-2 rounded-xl border border-[#E4D9C7] bg-white"
                  >
                    <option value="published">Terbit</option>
                    <option value="scheduled">Terjadwal</option>
                    <option value="draft">Draf</option>
                  </select>
                </div>
                <div>
                  <label className="block font-medium mb-1">Tanggal Tayang</label>
                  <input
                    type="date"
                    value={editing.publishAt.slice(0, 10)}
                    onChange={(e) =>
                      setEditing({
                        ...editing,
                        publishAt: `${e.target.value}T08:00:00+07:00`,
                      })
                    }
                    className="w-full px-3 py-2 rounded-xl border border-[#E4D9C7] bg-white"
                  />
                </div>
              </div>
              <div className="md:col-span-2 space-y-2">
                <label className="font-medium inline-flex items-center gap-1.5">
                  <ImageIcon className="w-3.5 h-3.5 text-[#A67C3D]" /> Gambar Sampul (16:9)
                </label>
                <div className="flex flex-wrap gap-2">
                  <input
                    type="text"
                    value={editing.coverImage}
                    onChange={(e) => setEditing({ ...editing, coverImage: e.target.value })}
                    placeholder="/assets/blog/blog_digital_invite.jpg atau https://..."
                    className="flex-1 min-w-[240px] px-3 py-2 rounded-xl border border-[#E4D9C7] bg-white font-mono text-[11px]"
                  />
                  <select
                    value=""
                    onChange={(e) => {
                      if (!e.target.value) return;
                      setEditing({ ...editing, coverImage: e.target.value });
                    }}
                    className="px-3 py-2 rounded-xl border border-[#E4D9C7] bg-white"
                  >
                    <option value="">Pilih preset niche...</option>
                    {BLOG_COVER_PRESETS.map((preset) => (
                      <option key={preset.url} value={preset.url}>
                        {preset.label}
                      </option>
                    ))}
                  </select>
                </div>
                <input
                  type="text"
                  value={editing.coverAlt}
                  onChange={(e) => setEditing({ ...editing, coverAlt: e.target.value })}
                  placeholder="Alt text gambar (deskripsi singkat untuk SEO Google Image)"
                  className="w-full px-3 py-2 rounded-xl border border-[#E4D9C7] bg-white"
                />
              </div>
              <div className="md:col-span-2">
                <label className="block font-medium mb-1">Ringkasan (Excerpt)</label>
                <textarea
                  rows={2}
                  value={editing.excerpt}
                  onChange={(e) => setEditing({ ...editing, excerpt: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl border border-[#E4D9C7] bg-white"
                />
              </div>
              <div className="md:col-span-2">
                <label className="block font-medium mb-1">Kata Kunci Tambahan (pisahkan dengan koma)</label>
                <input
                  type="text"
                  value={keywordsText}
                  onChange={(e) => setKeywordsText(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl border border-[#E4D9C7] bg-white"
                />
              </div>
              <div className="md:col-span-2">
                <label className="block font-medium mb-1">Isi Artikel (Markdown: ## H2, ### H3, - list, &gt; kutipan)</label>
                <textarea
                  rows={10}
                  required
                  value={editing.contentMarkdown}
                  onChange={(e) => setEditing({ ...editing, contentMarkdown: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl border border-[#E4D9C7] bg-white font-mono text-[12px]"
                />
              </div>
              <div className="md:col-span-2 space-y-2">
                <div className="flex items-center justify-between">
                  <label className="font-medium">FAQ Rich Snippet (Schema.org)</label>
                  <button
                    type="button"
                    onClick={() =>
                      setEditing({
                        ...editing,
                        faqs: [...(editing.faqs || []), { question: '', answer: '' }],
                      })
                    }
                    className="text-[11px] font-semibold text-[#A67C3D]"
                  >
                    + Tambah FAQ
                  </button>
                </div>
                {(editing.faqs || []).map((faq, i) => (
                  <div key={i} className="grid grid-cols-1 md:grid-cols-12 gap-2">
                    <input
                      type="text"
                      placeholder="Pertanyaan"
                      value={faq.question}
                      onChange={(e) => updateFaq(i, { question: e.target.value })}
                      className="md:col-span-5 px-3 py-2 rounded-xl border border-[#E4D9C7] bg-white"
                    />
                    <input
                      type="text"
                      placeholder="Jawaban singkat"
                      value={faq.answer}
                      onChange={(e) => updateFaq(i, { answer: e.target.value })}
                      className="md:col-span-6 px-3 py-2 rounded-xl border border-[#E4D9C7] bg-white"
                    />
                    <button
                      type="button"
                      onClick={() =>
                        setEditing({
                          ...editing,
                          faqs: (editing.faqs || []).filter((_, idx) => idx !== i),
                        })
                      }
                      className="md:col-span-1 px-2 py-2 rounded-xl border border-red-200 bg-white text-red-700"
                    >
                      Hapus
                    </button>
                  </div>
                ))}
              </div>
            </div>

            <div className="flex justify-end gap-2 pt-3 border-t border-[#E7DFD2]">
              <button
                type="button"
                onClick={() => setEditing(null)}
                className="px-4 py-2 rounded-xl border border-[#E4D9C7] bg-white text-xs font-medium"
              >
                Batal
              </button>
              <button
                type="submit"
                disabled={saving}
                className="px-6 py-2 rounded-xl bg-[#1E1B18] hover:bg-[#322D28] text-white text-xs font-semibold"
              >
                {saving ? 'Menyimpan...' : 'Simpan Artikel'}
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
};
