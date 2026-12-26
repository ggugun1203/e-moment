import { GoogleGenAI } from '@google/genai';
import { ApiResult, getCloudflareAccountPool, getEnv } from './apiCore';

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

const DEFAULT_CF_BLOG_MODEL = '@cf/meta/llama-3.1-8b-instruct';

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

function parseJsonObjectLoose(raw: unknown): Record<string, unknown> {
  if (raw && typeof raw === 'object' && !Array.isArray(raw)) {
    return raw as Record<string, unknown>;
  }
  const text = String(raw || '').trim();
  if (!text) {
    throw new Error('Respons AI kosong. Silakan coba lagi.');
  }
  const cleaned = text.replace(/^```(?:json)?\s*/i, '').replace(/\s*```$/i, '').trim();
  try {
    const parsed = JSON.parse(cleaned);
    if (parsed && typeof parsed === 'object' && !Array.isArray(parsed)) {
      return parsed as Record<string, unknown>;
    }
  } catch {
    const first = cleaned.indexOf('{');
    const last = cleaned.lastIndexOf('}');
    if (first !== -1 && last > first) {
      const sliced = cleaned.slice(first, last + 1);
      const parsed = JSON.parse(sliced);
      if (parsed && typeof parsed === 'object' && !Array.isArray(parsed)) {
        return parsed as Record<string, unknown>;
      }
    }
  }
  throw new Error('Format JSON dari AI tidak valid. Silakan coba lagi.');
}

function normalizeBlogPayload(
  parsed: Record<string, unknown>,
  topic: string,
  category: string,
  focusKeyword: string
): Record<string, unknown> {
  const cleanSlug = slugifyId(String(parsed.slug || parsed.title || topic));
  const coverImage = BLOG_COVER_BY_CATEGORY[category] || '/assets/blog/blog_digital_invite.jpg';

  return {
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
  };
}

function resolveCloudflareBlogModel(): string {
  const configured = getEnv('CLOUDFLARE_AI_MODEL')?.trim();
  if (configured && /^@cf\/[a-z0-9._-]+\/[a-z0-9._-]+$/i.test(configured)) {
    return configured;
  }
  return DEFAULT_CF_BLOG_MODEL;
}

async function generateWithCloudflare(
  systemInstruction: string,
  userPrompt: string
): Promise<Record<string, unknown>> {
  const pool = getCloudflareAccountPool();
  if (pool.length === 0) {
    throw new Error('Cloudflare Workers AI belum dikonfigurasi.');
  }

  const model = resolveCloudflareBlogModel();
  let lastError = 'Cloudflare Workers AI tidak merespons.';

  const jsonPrompt =
    `${userPrompt}\n\n` +
    'Balas HANYA dalam satu objek JSON valid tanpa teks pengantar maupun markdown code fence, ' +
    'dengan properti wajib: title (string), slug (string kebab-case), metaTitle (string 40-60 karakter), ' +
    'metaDescription (string 125-158 karakter), focusKeyword (string), keywords (array string minimal 4), ' +
    'excerpt (string 1-2 kalimat), contentMarkdown (string artikel lengkap 600-850 kata dengan heading ## / ###, bullet -, dan kutipan >), ' +
    'coverAlt (string deskripsi gambar), readingMinutes (integer), dan faqs (array berisi 2 objek {question, answer}).';

  for (const account of pool) {
    const endpoint = `https://api.cloudflare.com/client/v4/accounts/${account.accountId}/ai/run/${model}`;
    const callCf = async (useJsonMode: boolean) => {
      const payload: Record<string, unknown> = {
        messages: [
          { role: 'system', content: systemInstruction },
          { role: 'user', content: jsonPrompt },
        ],
        max_tokens: 2400,
        temperature: 0.7,
      };
      if (useJsonMode) {
        payload.response_format = { type: 'json_object' };
      }
      const res = await fetch(endpoint, {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${account.apiToken}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(payload),
      });
      const data = (await res.json().catch(() => null)) as {
        success?: boolean;
        errors?: Array<{ message?: string }>;
        result?: { response?: unknown };
      } | null;
      return { res, data };
    };

    try {
      let { res, data } = await callCf(true);
      if (!res.ok || !data?.success) {
        const errText = data?.errors?.[0]?.message || '';
        if (/response_format|json_object|schema/i.test(errText)) {
          ({ res, data } = await callCf(false));
        }
      }
      if (!res.ok || !data?.success) {
        lastError = data?.errors?.[0]?.message || `HTTP ${res.status}`;
        continue;
      }
      return parseJsonObjectLoose(data.result?.response);
    } catch (err) {
      lastError = err instanceof Error ? err.message : 'Gagal terhubung ke Cloudflare Workers AI.';
    }
  }

  throw new Error(lastError);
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

  const systemInstruction =
    'Kamu adalah editor SEO senior majalah pernikahan modern Indonesia untuk platform e-Moment. ' +
    'Tulis artikel berbahasa Indonesia yang alami, hangat, praktis, bebas klise, dan teroptimasi SEO untuk Google Indonesia. ' +
    'Gunakan heading Markdown (## dan ###), daftar bullet (- ), dan kutipan (> ). ' +
    'Pastikan metaTitle 40-60 karakter dan metaDescription 125-158 karakter.';

  const userPrompt =
    `Tulis artikel blog lengkap untuk topik: "${topic}". ` +
    `Kategori: "${category}". Focus keyword: "${focusKeyword}". ` +
    'Panjang artikel sekitar 600-850 kata dengan struktur rapi (pembuka, 3-4 subbagian H2/H3, checklist praktis, dan penutup). ' +
    'Sertakan 2 FAQ yang relevan untuk rich snippet Google.';

  const rawGeminiKey = getEnv('GEMINI_API_KEY')?.trim();
  const hasGemini = Boolean(rawGeminiKey && rawGeminiKey !== 'MY_GEMINI_API_KEY');
  const hasCloudflare = getCloudflareAccountPool().length > 0;

  if (!hasGemini && !hasCloudflare) {
    return {
      status: 503,
      body: {
        error: 'GEMINI_API_KEY maupun kredensial Cloudflare Workers AI belum tersedia di environment server.',
      },
    };
  }

  if (hasGemini && rawGeminiKey) {
    try {
      const ai = new GoogleGenAI({
        apiKey: rawGeminiKey,
        httpOptions: { headers: { 'User-Agent': 'aistudio-build' } },
      });

      const interaction = await ai.interactions.create({
        model: 'gemini-helium',
        system_instruction: systemInstruction,
        input: userPrompt,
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
      if (rawJson) {
        const parsed = parseJsonObjectLoose(rawJson);
        return {
          status: 200,
          body: normalizeBlogPayload(parsed, topic, category, focusKeyword),
        };
      }
      if (!hasCloudflare) {
        return { status: 502, body: { error: 'Respons AI kosong. Silakan coba lagi.' } };
      }
    } catch (err) {
      if (!hasCloudflare) {
        const message = err instanceof Error ? err.message : 'Gagal membuat artikel AI.';
        return { status: 500, body: { error: message } };
      }
    }
  }

  try {
    const parsed = await generateWithCloudflare(systemInstruction, userPrompt);
    return {
      status: 200,
      body: normalizeBlogPayload(parsed, topic, category, focusKeyword),
    };
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Gagal membuat artikel AI.';
    return {
      status: 500,
      body: { error: message },
    };
  }
}
