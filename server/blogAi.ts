import { GoogleGenAI } from '@google/genai';
import { ApiResult, getEnv } from './apiCore';

const BLOG_COVER_BY_CATEGORY: Record<string, string> = {
  'Undangan Digital': '/assets/blog/blog_digital_invite.jpg',
  Anggaran: '/assets/blog/blog_wedding_budget.jpg',
  'Dekorasi & Tema': '/assets/blog/blog_garden_decor.jpg',
  Checklist: '/assets/blog/blog_checklist_plan.jpg',
  'Adat Nusantara': '/assets/blog/blog_javanese_heritage.jpg',
  'Etika & Kata-Kata': '/assets/blog/blog_etiquette_letter.jpg',
  Prewedding: '/assets/blog/blog_prewedding_editorial.jpg',
  'Akad & Islami': '/assets/blog/blog_islamic_nikah.jpg',
  Fotografi: '/assets/blog/blog_photo_carousel.jpg',
  'Tamu & RSVP': '/assets/blog/blog_guest_rsvp.jpg',
  Venue: '/assets/blog/blog_glasshouse_venue.jpg',
  'Busana & MUA': '/assets/blog/blog_bridal_atelier.jpg',
  Musik: '/assets/blog/blog_wedding_music.jpg',
  'Suvenir & Kado': '/assets/blog/blog_wedding_gift.jpg',
};

function slugifyId(input: string): string {
  return input
    .toLowerCase()
    .normalize('NFKD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9\s-]/g, '')
    .trim()
    .replace(/\s+/g, '-')
    .replace(/-+/g, '-')
    .slice(0, 72);
}

export interface GenerateBlogRequest {
  topic?: string;
  category?: string;
  focusKeyword?: string;
}

export async function handleGenerateBlogArticle(body: GenerateBlogRequest | null | undefined): Promise<ApiResult> {
  const topic = String(body?.topic || '').trim();
  const category = String(body?.category || 'Undangan Digital').trim();
  const focusKeyword = String(body?.focusKeyword || topic).trim();

  if (!topic || topic.length < 4) {
    return {
      status: 400,
      body: { error: 'Masukkan topik artikel minimal 4 karakter.' },
    };
  }

  const apiKey = getEnv('GEMINI_API_KEY');
  if (!apiKey) {
    return {
      status: 503,
      body: { error: 'GEMINI_API_KEY belum tersedia di environment server.' },
    };
  }

  try {
    const ai = new GoogleGenAI({
      apiKey,
      httpOptions: { headers: { 'User-Agent': 'aistudio-build' } },
    });

    const interaction = await ai.interactions.create({
      model: 'gemini-helium',
      system_instruction:
        'Kamu adalah editor SEO senior majalah pernikahan modern Indonesia untuk platform e-Moment. ' +
        'Tulis artikel berbahasa Indonesia yang alami, hangat, praktis, bebas klise, dan teroptimasi SEO untuk Google Indonesia. ' +
        'Gunakan heading Markdown (## dan ###), daftar bullet (- ), dan kutipan (> ). ' +
        'Pastikan metaTitle 40-60 karakter dan metaDescription 125-158 karakter.',
      input:
        `Tulis artikel blog lengkap untuk topik: "${topic}". ` +
        `Kategori: "${category}". Focus keyword: "${focusKeyword}". ` +
        'Panjang artikel sekitar 600-850 kata dengan struktur rapi (pembuka, 3-4 subbagian H2/H3, checklist praktis, dan penutup). ' +
        'Sertakan 2 FAQ yang relevan untuk rich snippet Google.',
      store: false,
      response_format: {
        type: 'text',
        mime_type: 'application/json',
        schema: {
          type: 'object',
          properties: {
            title: { type: 'string' },
            slug: { type: 'string' },
            metaTitle: { type: 'string' },
            metaDescription: { type: 'string' },
            focusKeyword: { type: 'string' },
            keywords: { type: 'array', items: { type: 'string' } },
            excerpt: { type: 'string' },
            contentMarkdown: { type: 'string' },
            coverAlt: { type: 'string' },
            readingMinutes: { type: 'integer' },
            faqs: {
              type: 'array',
              items: {
                type: 'object',
                properties: {
                  question: { type: 'string' },
                  answer: { type: 'string' },
                },
                required: ['question', 'answer'],
              },
            },
          },
          required: [
            'title',
            'slug',
            'metaTitle',
            'metaDescription',
            'focusKeyword',
            'keywords',
            'excerpt',
            'contentMarkdown',
            'coverAlt',
            'readingMinutes',
            'faqs',
          ],
        },
      },
    });

    const rawJson = interaction.output_text?.trim();
    if (!rawJson) {
      return { status: 502, body: { error: 'Respons AI kosong. Silakan coba lagi.' } };
    }

    const parsed = JSON.parse(rawJson) as Record<string, unknown>;
    const cleanSlug = slugifyId(String(parsed.slug || parsed.title || topic));
    const coverImage = BLOG_COVER_BY_CATEGORY[category] || '/assets/blog/blog_digital_invite.jpg';

    return {
      status: 200,
      body: {
        title: String(parsed.title || topic).slice(0, 140),
        slug: cleanSlug,
        metaTitle: String(parsed.metaTitle || parsed.title || topic).slice(0, 70),
        metaDescription: String(parsed.metaDescription || parsed.excerpt || '').slice(0, 165),
        focusKeyword: String(parsed.focusKeyword || focusKeyword).slice(0, 80),
        keywords: Array.isArray(parsed.keywords)
          ? parsed.keywords.map((k) => String(k).trim()).filter(Boolean).slice(0, 8)
          : [focusKeyword],
        category,
        excerpt: String(parsed.excerpt || '').slice(0, 320),
        contentMarkdown: String(parsed.contentMarkdown || '').slice(0, 18000),
        coverImage,
        coverAlt: String(parsed.coverAlt || parsed.title || topic).slice(0, 160),
        readingMinutes: Math.min(20, Math.max(2, Number(parsed.readingMinutes) || 5)),
        faqs: Array.isArray(parsed.faqs)
          ? parsed.faqs
              .map((f) => {
                const item = f as { question?: string; answer?: string };
                return item?.question && item?.answer
                  ? { question: String(item.question).slice(0, 200), answer: String(item.answer).slice(0, 500) }
                  : null;
              })
              .filter(Boolean)
              .slice(0, 5)
          : [],
      },
    };
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Gagal membuat artikel AI.';
    return {
      status: 500,
      body: { error: message },
    };
  }
}
