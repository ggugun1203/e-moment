import { BLOG_SEED_POSTS } from '../src/data/blogSeed';
import { CALCULATOR_FAQS } from '../src/lib/weddingCalculator';
import { BlogFaqItem, BlogPostDoc } from '../src/types';
import { escapeMetaAttr, injectOpenGraphHtml, OpenGraphPayload } from './openGraph';

const DEFAULT_SITE_ORIGIN = 'https://e-moment.web.id';
const FIRESTORE_PROJECT_ID = 'massive-helix-n91ww';
const FIRESTORE_DATABASE_ID = 'ai-studio-4a720e49-365e-4d5c-b68e-4e41ce98350e';

interface FsValue {
  stringValue?: string;
  integerValue?: string;
  timestampValue?: string;
  arrayValue?: { values?: FsValue[] };
  mapValue?: { fields?: Record<string, FsValue> };
}

function getStr(fields: Record<string, FsValue> | undefined, key: string): string {
  return typeof fields?.[key]?.stringValue === 'string' ? fields[key].stringValue!.trim() : '';
}

function getTimestampIso(fields: Record<string, FsValue> | undefined, key: string): string {
  const raw = fields?.[key]?.timestampValue || fields?.[key]?.stringValue;
  return typeof raw === 'string' ? raw : '';
}

function getStringArray(fields: Record<string, FsValue> | undefined, key: string): string[] {
  const vals = fields?.[key]?.arrayValue?.values;
  if (!Array.isArray(vals)) return [];
  return vals.map((v) => v.stringValue || '').filter(Boolean);
}

function getFaqArray(fields: Record<string, FsValue> | undefined, key: string): BlogFaqItem[] {
  const vals = fields?.[key]?.arrayValue?.values;
  if (!Array.isArray(vals)) return [];
  return vals
    .map((v) => {
      const f = v.mapValue?.fields;
      const question = getStr(f, 'question');
      const answer = getStr(f, 'answer');
      return question && answer ? { question, answer } : null;
    })
    .filter((item): item is BlogFaqItem => Boolean(item));
}

function resolveOrigin(url: URL): string {
  if (url.hostname === 'localhost' || url.hostname === '127.0.0.1' || url.hostname === '0.0.0.0') {
    return DEFAULT_SITE_ORIGIN;
  }
  return `${url.protocol}//${url.host}`;
}

function absImageUrl(raw: string, origin: string): string {
  const trimmed = (raw || '').trim();
  if (!trimmed) return `${origin}/emoment-og.jpg`;
  if (trimmed.startsWith('https://') || trimmed.startsWith('http://')) return trimmed;
  if (trimmed.startsWith('/')) return `${origin}${trimmed}`;
  return `${origin}/emoment-og.jpg`;
}

function isLive(post: BlogPostDoc, nowMs: number): boolean {
  if (post.status !== 'published' && post.status !== 'scheduled') return false;
  const ts = Date.parse(post.publishAt);
  return !Number.isNaN(ts) && ts <= nowMs;
}

async function fetchFirestoreLivePosts(): Promise<BlogPostDoc[]> {
  const endpoint = `https://firestore.googleapis.com/v1/projects/${FIRESTORE_PROJECT_ID}/databases/${FIRESTORE_DATABASE_ID}/documents:runQuery`;
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 2500);
  const nowIso = new Date().toISOString();

  try {
    const res = await fetch(endpoint, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      signal: controller.signal,
      body: JSON.stringify({
        structuredQuery: {
          from: [{ collectionId: 'blogPosts' }],
          where: {
            compositeFilter: {
              op: 'AND',
              filters: [
                {
                  fieldFilter: {
                    field: { fieldPath: 'status' },
                    op: 'IN',
                    value: {
                      arrayValue: {
                        values: [{ stringValue: 'published' }, { stringValue: 'scheduled' }],
                      },
                    },
                  },
                },
                {
                  fieldFilter: {
                    field: { fieldPath: 'publishAt' },
                    op: 'LESS_THAN_OR_EQUAL',
                    value: { timestampValue: nowIso },
                  },
                },
              ],
            },
          },
          limit: 100,
        },
      }),
    });

    if (!res.ok) return [];
    const rows = (await res.json()) as Array<{ document?: { name?: string; fields?: Record<string, FsValue> } }>;
    const posts: BlogPostDoc[] = [];

    for (const row of rows) {
      const fields = row.document?.fields;
      if (!fields) continue;
      const slug = getStr(fields, 'slug');
      const title = getStr(fields, 'title');
      if (!slug || !title) continue;
      const docId = row.document?.name?.split('/').pop() || slug;
      const readingRaw = Number(fields.readingMinutes?.integerValue || '5');
      posts.push({
        id: docId,
        slug,
        title,
        metaTitle: getStr(fields, 'metaTitle') || title,
        metaDescription: getStr(fields, 'metaDescription') || getStr(fields, 'excerpt'),
        focusKeyword: getStr(fields, 'focusKeyword'),
        keywords: getStringArray(fields, 'keywords'),
        category: (getStr(fields, 'category') || 'Undangan Digital') as BlogPostDoc['category'],
        excerpt: getStr(fields, 'excerpt'),
        contentMarkdown: getStr(fields, 'contentMarkdown'),
        coverImage: getStr(fields, 'coverImage') || '/assets/blog/blog_digital_invite.jpg',
        coverAlt: getStr(fields, 'coverAlt') || title,
        authorName: getStr(fields, 'authorName') || 'Tim Editorial e-Moment',
        readingMinutes: Number.isFinite(readingRaw) && readingRaw > 0 ? readingRaw : 5,
        status: (getStr(fields, 'status') || 'published') as BlogPostDoc['status'],
        publishAt: getTimestampIso(fields, 'publishAt') || nowIso,
        faqs: getFaqArray(fields, 'faqs'),
        updatedAt: getTimestampIso(fields, 'updatedAt') || undefined,
        source: 'firestore',
      });
    }
    return posts;
  } catch {
    return [];
  } finally {
    clearTimeout(timeout);
  }
}

export async function getMergedLiveBlogPosts(): Promise<BlogPostDoc[]> {
  const nowMs = Date.now();
  const fsPosts = await fetchFirestoreLivePosts();
  const bySlug = new Map<string, BlogPostDoc>();

  for (const seed of BLOG_SEED_POSTS) {
    if (isLive(seed, nowMs)) bySlug.set(seed.slug, seed);
  }
  for (const fp of fsPosts) {
    if (isLive(fp, nowMs)) bySlug.set(fp.slug, fp);
  }

  return Array.from(bySlug.values()).sort(
    (a, b) => Date.parse(b.publishAt) - Date.parse(a.publishAt)
  );
}

function escapeXml(str: string): string {
  return str.replace(/[<>"'&]/g, (ch) => {
    switch (ch) {
      case '<':
        return '&lt;';
      case '>':
        return '&gt;';
      case '"':
        return '&quot;';
      case "'":
        return '&apos;';
      case '&':
        return '&amp;';
      default:
        return ch;
    }
  });
}

function escapeHtmlText(str: string): string {
  return escapeMetaAttr(str);
}

function isSafeUrlForSsr(raw: string): boolean {
  const t = raw.trim();
  return t.startsWith('/') || t.startsWith('https://') || t.startsWith('http://');
}

function inlineMdToHtml(raw: string): string {
  const linkRegex = /\[([^\]]+)\]\(([^)\s]+)\)/g;
  let out = '';
  let last = 0;
  let m: RegExpExecArray | null;
  while ((m = linkRegex.exec(raw)) !== null) {
    out += escapeHtmlText(raw.slice(last, m.index).replace(/\*\*/g, '').replace(/\*/g, ''));
    const label = escapeHtmlText(m[1]);
    const href = m[2].trim();
    if (isSafeUrlForSsr(href)) {
      const isExternal = /^https?:\/\//i.test(href) && !/^https:\/\/e-moment\.web\.id/i.test(href);
      out += isExternal
        ? `<a href="${escapeMetaAttr(href)}" target="_blank" rel="noopener noreferrer">${label}</a>`
        : `<a href="${escapeMetaAttr(href)}">${label}</a>`;
    } else {
      out += label;
    }
    last = m.index + m[0].length;
  }
  out += escapeHtmlText(raw.slice(last).replace(/\*\*/g, '').replace(/\*/g, ''));
  return out;
}

function markdownToPlainHtml(md: string, origin: string): string {
  return md
    .split(/\n{2,}/)
    .map((block) => {
      const b = block.trim();
      if (!b) return '';
      const img = b.match(/^!\[([^\]]*)\]\(([^)\s]+)\)$/);
      if (img && isSafeUrlForSsr(img[2])) {
        const src = img[2].startsWith('/') ? `${origin}${img[2]}` : img[2];
        const alt = escapeMetaAttr(img[1]);
        return `<figure><img src="${escapeMetaAttr(src)}" alt="${alt}" style="width:100%;height:auto;border-radius:12px" /><figcaption>${escapeHtmlText(img[1])}</figcaption></figure>`;
      }
      if (b.startsWith('### ')) return `<h3>${inlineMdToHtml(b.slice(4))}</h3>`;
      if (b.startsWith('## ')) return `<h2>${inlineMdToHtml(b.slice(3))}</h2>`;
      if (b.startsWith('> ')) return `<blockquote>${inlineMdToHtml(b.slice(2))}</blockquote>`;
      const lines = b.split('\n').map((l) => l.trim()).filter(Boolean);
      if (lines.every((l) => /^[-*]\s+\[[ xX]\]\s+/.test(l))) {
        const items = lines
          .map((l) => {
            const mark = /^[-*]\s+\[[xX]\]\s+/.test(l) ? '☑' : '☐';
            return `<li>${mark} ${inlineMdToHtml(l.replace(/^[-*]\s+\[[ xX]\]\s+/, ''))}</li>`;
          })
          .join('');
        return `<ul style="list-style:none;padding-left:0">${items}</ul>`;
      }
      if (lines.every((l) => /^[-*]\s+/.test(l))) {
        const items = lines.map((l) => `<li>${inlineMdToHtml(l.replace(/^[-*]\s+/, ''))}</li>`).join('');
        return `<ul>${items}</ul>`;
      }
      if (lines.every((l) => /^\d+\.\s+/.test(l))) {
        const items = lines.map((l) => `<li>${inlineMdToHtml(l.replace(/^\d+\.\s+/, ''))}</li>`).join('');
        return `<ol>${items}</ol>`;
      }
      return `<p>${inlineMdToHtml(b)}</p>`;
    })
    .join('\n');
}

function injectJsonLd(html: string, objects: Array<Record<string, unknown>>): string {
  const tags = objects
    .map((obj) => `<script type="application/ld+json">${JSON.stringify(obj).replace(/</g, '\\u003c')}</script>`)
    .join('\n    ');
  return html.replace(/<\/head>/i, () => `    ${tags}\n  </head>`);
}

function injectRootNoscript(html: string, innerHtml: string): string {
  return html.replace(
    '<div id="root"></div>',
    () => `<div id="root"><article style="max-width:720px;margin:40px auto;padding:0 20px;font-family:sans-serif;line-height:1.7">${innerHtml}</article></div>`
  );
}

const ADSENSE_CLIENT_ID = 'ca-pub-8470074648680474';
const ADSENSE_SCRIPT_TAG = `<script async src="https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=${ADSENSE_CLIENT_ID}" crossorigin="anonymous"></script>`;

export function injectBlogAdsenseScript(html: string): string {
  if (html.includes(`client=${ADSENSE_CLIENT_ID}`)) {
    return html;
  }
  return html.replace(/<\/head>/i, () => `    ${ADSENSE_SCRIPT_TAG}\n  </head>`);
}

export async function injectBlogIndexSeo(html: string, url: URL): Promise<string> {
  const origin = resolveOrigin(url);
  const posts = await getMergedLiveBlogPosts();
  const canonical = `${origin}/blog`;

  const og: OpenGraphPayload = {
    title: 'Blog & Panduan Pernikahan Digital | e-Moment',
    description:
      'Artikel harian seputar undangan pernikahan digital, checklist persiapan nikah, inspirasi dekorasi, budget, dan adat Nusantara untuk membantu hari bahagia Anda.',
    url: canonical,
    image: posts[0] ? absImageUrl(posts[0].coverImage, origin) : `${origin}/emoment-og.jpg`,
    imageType: 'image/jpeg',
    imageAlt: 'Blog Pernikahan Digital e-Moment',
    siteName: 'e-Moment',
  };

  let out = injectOpenGraphHtml(html, og);
  out = injectBlogAdsenseScript(out);
  out = out.replace(/<meta\s+property="og:type"[^>]*>/i, `<meta property="og:type" content="website" />`);

  const jsonLd: Array<Record<string, unknown>> = [
    {
      '@context': 'https://schema.org',
      '@type': 'Blog',
      name: 'Blog e-Moment',
      url: canonical,
      inLanguage: 'id-ID',
      description: og.description,
      publisher: {
        '@type': 'Organization',
        name: 'e-Moment',
        url: origin,
        logo: { '@type': 'ImageObject', url: `${origin}/emoment-icon-512.png` },
      },
      blogPost: posts.slice(0, 12).map((p) => ({
        '@type': 'BlogPosting',
        headline: p.title,
        url: `${origin}/blog/${p.slug}`,
        datePublished: p.publishAt,
        image: absImageUrl(p.coverImage, origin),
      })),
    },
    {
      '@context': 'https://schema.org',
      '@type': 'BreadcrumbList',
      itemListElement: [
        { '@type': 'ListItem', position: 1, name: 'Beranda', item: origin },
        { '@type': 'ListItem', position: 2, name: 'Blog', item: canonical },
      ],
    },
  ];

  out = injectJsonLd(out, jsonLd);

  const fallbackList = posts
    .map(
      (p) =>
        `<h2><a href="/blog/${escapeMetaAttr(p.slug)}">${escapeHtmlText(p.title)}</a></h2><p>${escapeHtmlText(p.excerpt)}</p>`
    )
    .join('\n');
  return injectRootNoscript(
    out,
    `<h1>Blog & Panduan Pernikahan e-Moment</h1><p>${escapeHtmlText(og.description)}</p>${fallbackList}`
  );
}

export async function injectBlogArticleSeo(
  html: string,
  url: URL,
  slug: string
): Promise<{ html: string; found: boolean }> {
  const origin = resolveOrigin(url);
  const posts = await getMergedLiveBlogPosts();
  const post = posts.find((p) => p.slug === slug.toLowerCase());
  if (!post) {
    return { html: await injectBlogIndexSeo(html, url), found: false };
  }

  const canonical = `${origin}/blog/${post.slug}`;
  const coverUrl = absImageUrl(post.coverImage, origin);

  const og: OpenGraphPayload = {
    title: post.metaTitle || `${post.title} | e-Moment`,
    description: post.metaDescription || post.excerpt,
    url: canonical,
    image: coverUrl,
    imageType: coverUrl.toLowerCase().endsWith('.png') ? 'image/png' : 'image/jpeg',
    imageAlt: post.coverAlt || post.title,
    siteName: 'e-Moment',
  };

  let out = injectOpenGraphHtml(html, og);
  out = injectBlogAdsenseScript(out);
  out = out.replace(/<meta\s+property="og:type"[^>]*>/i, `<meta property="og:type" content="article" />`);
  out = out.replace(
    /<\/head>/i,
    () =>
      `    <meta property="article:published_time" content="${escapeMetaAttr(post.publishAt)}" />\n` +
      `    <meta property="article:modified_time" content="${escapeMetaAttr(post.updatedAt || post.publishAt)}" />\n` +
      `    <meta property="article:section" content="${escapeMetaAttr(post.category)}" />\n` +
      `    <meta name="keywords" content="${escapeMetaAttr((post.keywords || [post.focusKeyword]).join(', '))}" />\n` +
      `    <meta name="robots" content="index, follow, max-image-preview:large" />\n  </head>`
  );

  const jsonLd: Array<Record<string, unknown>> = [
    {
      '@context': 'https://schema.org',
      '@type': 'BlogPosting',
      mainEntityOfPage: { '@type': 'WebPage', '@id': canonical },
      headline: post.title,
      description: og.description,
      image: [coverUrl],
      datePublished: post.publishAt,
      dateModified: post.updatedAt || post.publishAt,
      inLanguage: 'id-ID',
      articleSection: post.category,
      keywords: (post.keywords || []).join(', '),
      author: { '@type': 'Organization', name: post.authorName || 'Tim Editorial e-Moment' },
      publisher: {
        '@type': 'Organization',
        name: 'e-Moment',
        url: origin,
        logo: { '@type': 'ImageObject', url: `${origin}/emoment-icon-512.png` },
      },
    },
    {
      '@context': 'https://schema.org',
      '@type': 'BreadcrumbList',
      itemListElement: [
        { '@type': 'ListItem', position: 1, name: 'Beranda', item: origin },
        { '@type': 'ListItem', position: 2, name: 'Blog', item: `${origin}/blog` },
        { '@type': 'ListItem', position: 3, name: post.title, item: canonical },
      ],
    },
  ];

  if (post.faqs && post.faqs.length > 0) {
    jsonLd.push({
      '@context': 'https://schema.org',
      '@type': 'FAQPage',
      mainEntity: post.faqs.map((faq) => ({
        '@type': 'Question',
        name: faq.question,
        acceptedAnswer: { '@type': 'Answer', text: faq.answer },
      })),
    });
  }

  if (post.slug === 'cara-membuat-undangan-website-di-e-moment') {
    jsonLd.push({
      '@context': 'https://schema.org',
      '@type': 'HowTo',
      name: post.title,
      description: og.description,
      image: coverUrl,
      totalTime: 'PT15M',
      inLanguage: 'id-ID',
      step: [
        {
          '@type': 'HowToStep',
          position: 1,
          name: 'Buka e-moment.web.id dan Masuk dengan Akun Google',
          text: 'Kunjungi e-moment.web.id, klik tombol Masuk Studio, lalu masuk menggunakan akun Google Anda.',
          image: `${origin}/assets/blog/tutorial/step_01_login_landing.jpg`,
        },
        {
          '@type': 'HowToStep',
          position: 2,
          name: 'Buat Proyek Undangan Baru dan Tentukan Slug URL',
          text: 'Buka menu Undangan Saya lalu isi nama mempelai pria, nama mempelai wanita, serta slug URL kustom.',
          image: `${origin}/assets/blog/tutorial/step_02_dashboard_create.jpg`,
        },
        {
          '@type': 'HowToStep',
          position: 3,
          name: 'Pilih Tema dari Galeri 50+ Template',
          text: 'Jelajahi koleksi template Gratis maupun Premium sesuai konsep pernikahan, pratinjau, dan terapkan.',
          image: `${origin}/assets/blog/tutorial/step_03_template_gallery.jpg`,
        },
        {
          '@type': 'HowToStep',
          position: 4,
          name: 'Lengkapi Data Mempelai, Jadwal, Peta, Galeri & Musik',
          text: 'Gunakan Editor Undangan untuk mengisi biodata mempelai, lokasi Google Maps, foto prewedding, musik latar, dan amplop digital.',
          image: `${origin}/assets/blog/tutorial/step_04_editor_data.jpg`,
        },
        {
          '@type': 'HowToStep',
          position: 5,
          name: 'Kelola Daftar Tamu & Buat Tautan Personal WhatsApp',
          text: 'Tambahkan tamu secara manual atau impor CSV pada menu Manajemen Tamu untuk menghasilkan link personal ?to=Nama.',
          image: `${origin}/assets/blog/tutorial/step_05_guests_whatsapp.jpg`,
        },
        {
          '@type': 'HowToStep',
          position: 6,
          name: 'Uji Pratinjau, Unduh QR Code & Sebarkan Undangan',
          text: 'Uji tampilan publik di ponsel dan desktop, periksa pratinjau WhatsApp, lalu bagikan tautan dan pantau RSVP real-time.',
          image: `${origin}/assets/blog/tutorial/step_06_live_preview_share.jpg`,
        },
      ],
    });
  }

  out = injectJsonLd(out, jsonLd);

  const fallbackBody =
    `<p><a href="/blog">← Kembali ke Blog e-Moment</a></p>` +
    `<h1>${escapeHtmlText(post.title)}</h1>` +
    `<p><em>${escapeHtmlText(post.category)} · ${escapeHtmlText(post.publishAt.slice(0, 10))} · ${escapeHtmlText(post.authorName)}</em></p>` +
    `<img src="${escapeMetaAttr(coverUrl)}" alt="${escapeMetaAttr(post.coverAlt)}" style="width:100%;height:auto;border-radius:12px" />` +
    `<p>${escapeHtmlText(post.excerpt)}</p>` +
    markdownToPlainHtml(post.contentMarkdown, origin);

  return { html: injectRootNoscript(out, fallbackBody), found: true };
}

export function injectWeddingCalculatorSeo(html: string, url: URL): string {
  const origin = resolveOrigin(url);
  const canonical = `${origin}/blog/kalkulator-wedding`;
  const title = 'Kalkulator Budget & Katering Pernikahan Indonesia | e-Moment';
  const description =
    'Kalkulator wedding gratis standar Indonesia: hitung RAB pernikahan, porsi katering buffet & gubukan (pax), biaya resmi KUA, target tabungan bulanan, dan unduh CSV.';

  const og: OpenGraphPayload = {
    title,
    description,
    url: canonical,
    image: `${origin}/assets/blog/blog_wedding_budget.jpg`,
    imageType: 'image/jpeg',
    imageAlt: 'Kalkulator Budget dan Katering Pernikahan e-Moment',
    siteName: 'e-Moment',
  };

  let out = injectOpenGraphHtml(html, og);
  out = injectBlogAdsenseScript(out);
  out = out.replace(/<meta\s+property="og:type"[^>]*>/i, `<meta property="og:type" content="website" />`);

  const jsonLd: Array<Record<string, unknown>> = [
    {
      '@context': 'https://schema.org',
      '@type': 'WebApplication',
      name: 'Kalkulator Wedding e-Moment',
      url: canonical,
      applicationCategory: 'FinanceApplication',
      operatingSystem: 'Web',
      inLanguage: 'id-ID',
      offers: { '@type': 'Offer', price: '0', priceCurrency: 'IDR' },
      description,
      publisher: {
        '@type': 'Organization',
        name: 'e-Moment',
        url: origin,
        logo: { '@type': 'ImageObject', url: `${origin}/emoment-icon-512.png` },
      },
    },
    {
      '@context': 'https://schema.org',
      '@type': 'BreadcrumbList',
      itemListElement: [
        { '@type': 'ListItem', position: 1, name: 'Beranda', item: origin },
        { '@type': 'ListItem', position: 2, name: 'Blog', item: `${origin}/blog` },
        { '@type': 'ListItem', position: 3, name: 'Kalkulator Wedding', item: canonical },
      ],
    },
    {
      '@context': 'https://schema.org',
      '@type': 'FAQPage',
      mainEntity: CALCULATOR_FAQS.map((f) => ({
        '@type': 'Question',
        name: f.question,
        acceptedAnswer: { '@type': 'Answer', text: f.answer },
      })),
    },
  ];

  out = injectJsonLd(out, jsonLd);

  const fallbackBody =
    `<p><a href="/blog">← Kembali ke Blog e-Moment</a></p>` +
    `<h1>${escapeHtmlText(title)}</h1>` +
    `<p>${escapeHtmlText(description)}</p>` +
    `<h2>Fitur Utama</h2>` +
    `<ul>` +
    `<li>Simulasi konsep pernikahan KUA &amp; Intimate, Rumah &amp; Tenda, Gedung Modern, Adat Nusantara, hingga Hotel All-In.</li>` +
    `<li>Hitung porsi katering buffet &amp; gubukan (stall) resepsi siang 60:40 dan malam 50:50 beserta cadangan tamu dan panitia.</li>` +
    `<li>Pencatatan DP/realisasi pembayaran per kategori RAB dengan penyimpanan otomatis di perangkat.</li>` +
    `<li>Target tabungan bulanan bersama pasangan (patungan 50/50, kustom, atau satu sumber).</li>` +
    `<li>Ekspor file CSV Excel, cetak PDF, dan bagikan ringkasan ke WhatsApp.</li>` +
    `</ul>`;

  return injectRootNoscript(out, fallbackBody);
}

export async function buildSitemapXml(url: URL): Promise<string> {
  const origin = resolveOrigin(url);
  const posts = await getMergedLiveBlogPosts();
  const today = new Date().toISOString().slice(0, 10);

  const urls: string[] = [
    `  <url>\n    <loc>${escapeXml(`${origin}/`)}</loc>\n    <lastmod>${today}</lastmod>\n    <changefreq>weekly</changefreq>\n    <priority>1.0</priority>\n  </url>`,
    `  <url>\n    <loc>${escapeXml(`${origin}/blog`)}</loc>\n    <lastmod>${posts[0]?.publishAt?.slice(0, 10) || today}</lastmod>\n    <changefreq>daily</changefreq>\n    <priority>0.9</priority>\n  </url>`,
    `  <url>\n    <loc>${escapeXml(`${origin}/blog/kalkulator-wedding`)}</loc>\n    <lastmod>${today}</lastmod>\n    <changefreq>weekly</changefreq>\n    <priority>0.9</priority>\n    <image:image>\n      <image:loc>${escapeXml(`${origin}/assets/blog/blog_wedding_budget.jpg`)}</image:loc>\n      <image:title>Kalkulator Budget &amp; Katering Pernikahan Indonesia e-Moment</image:title>\n    </image:image>\n  </url>`,
  ];

  for (const post of posts) {
    const loc = `${origin}/blog/${post.slug}`;
    const lastmod = (post.updatedAt || post.publishAt).slice(0, 10);
    const imgLoc = absImageUrl(post.coverImage, origin);
    urls.push(
      `  <url>\n` +
        `    <loc>${escapeXml(loc)}</loc>\n` +
        `    <lastmod>${escapeXml(lastmod)}</lastmod>\n` +
        `    <changefreq>monthly</changefreq>\n` +
        `    <priority>0.8</priority>\n` +
        `    <image:image>\n` +
        `      <image:loc>${escapeXml(imgLoc)}</image:loc>\n` +
        `      <image:title>${escapeXml(post.title)}</image:title>\n` +
        `    </image:image>\n` +
        `  </url>`
    );
  }

  return `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:image="http://www.google.com/schemas/sitemap-image/1.1">\n${urls.join('\n')}\n</urlset>\n`;
}

export function buildRobotsTxt(url: URL): string {
  const origin = resolveOrigin(url);
  return `User-agent: Mediapartners-Google\nAllow: /\n\nUser-agent: *\nAllow: /\nAllow: /blog\nAllow: /blog/\nDisallow: /api/\n\nSitemap: ${origin}/sitemap.xml\n`;
}
