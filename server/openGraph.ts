const DEFAULT_SITE_ORIGIN = 'https://e-moment.web.id';
const DEFAULT_OG_IMAGE_PATH = '/emoment-og.jpg';
const FIRESTORE_PROJECT_ID = 'massive-helix-n91ww';
const FIRESTORE_DATABASE_ID = 'ai-studio-4a720e49-365e-4d5c-b68e-4e41ce98350e';

export interface OpenGraphPayload {
  title: string;
  description: string;
  url: string;
  image: string;
  imageType: string;
  imageWidth?: number;
  imageHeight?: number;
  imageAlt: string;
  siteName: string;
}

interface FirestoreStringValue {
  stringValue?: string;
}

interface FirestoreMapValue {
  mapValue?: {
    fields?: Record<string, FirestoreValue>;
  };
}

type FirestoreValue = FirestoreStringValue &
  FirestoreMapValue & {
    booleanValue?: boolean;
    arrayValue?: { values?: FirestoreValue[] };
  };

function getStr(fields: Record<string, FirestoreValue> | undefined, key: string): string {
  const val = fields?.[key]?.stringValue;
  return typeof val === 'string' ? val.trim() : '';
}

function getMap(
  fields: Record<string, FirestoreValue> | undefined,
  key: string
): Record<string, FirestoreValue> | undefined {
  return fields?.[key]?.mapValue?.fields;
}

export function escapeMetaAttr(str: string): string {
  return str.replace(/[<>"'&]/g, (ch) => {
    switch (ch) {
      case '<':
        return '&lt;';
      case '>':
        return '&gt;';
      case '"':
        return '&quot;';
      case "'":
        return '&#39;';
      case '&':
        return '&amp;';
      default:
        return ch;
    }
  });
}

export function humanizeSlug(slug: string): string {
  const parts = slug
    .split('-')
    .map((w) => w.trim())
    .filter(Boolean)
    .map((w) => w.charAt(0).toUpperCase() + w.slice(1));

  if (parts.length === 2) {
    return `${parts[0]} & ${parts[1]}`;
  }
  return parts.join(' ');
}

function inferImageMime(url: string): string {
  const clean = url.split('?')[0].toLowerCase();
  if (clean.endsWith('.png')) return 'image/png';
  if (clean.endsWith('.webp')) return 'image/webp';
  return 'image/jpeg';
}

const DEFAULT_SHARE_ASSET_MAP: Record<string, string> = {
  '/src/assets/images/wedding_couple_hero_1797861509171.jpg': '/assets/og-default-couple.jpg',
};

function normalizeShareImageUrl(raw: string, origin: string): string | null {
  const trimmed = raw.trim();
  if (!trimmed) return null;
  // Map bundled default couple hero asset to public static copy so social crawlers can fetch it
  if (DEFAULT_SHARE_ASSET_MAP[trimmed]) {
    return `${origin}${DEFAULT_SHARE_ASSET_MAP[trimmed]}`;
  }
  // Social crawlers (WhatsApp/Facebook/Telegram/X) cannot render data: URLs or Vite /src/ paths
  if (trimmed.startsWith('data:') || trimmed.startsWith('blob:') || trimmed.startsWith('/src/')) {
    return null;
  }
  if (trimmed.startsWith('//')) {
    return `https:${trimmed}`;
  }
  if (trimmed.startsWith('/')) {
    return `${origin}${trimmed}`;
  }
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol === 'https:' || parsed.protocol === 'http:') {
      return parsed.toString();
    }
  } catch {
    return null;
  }
  return null;
}

function resolvePublicOrigin(url: URL): string {
  if (url.hostname === 'localhost' || url.hostname === '127.0.0.1' || url.hostname === '0.0.0.0') {
    return DEFAULT_SITE_ORIGIN;
  }
  return `${url.protocol}//${url.host}`;
}

interface InvitationPreviewData {
  title: string;
  coupleNames: string;
  ceremonyDate: string;
  ceremonyVenue: string;
  seoTitle: string;
  seoDescription: string;
  seoOgImage: string;
  whiteLabelEnabled: boolean;
  brandName: string;
  hideWatermark: boolean;
  coverPhoto: string;
  galleryPhotos: string[];
  groomPhoto: string;
  bridePhoto: string;
}

async function fetchPublishedInvitationBySlug(slug: string): Promise<InvitationPreviewData | null> {
  const endpoint = `https://firestore.googleapis.com/v1/projects/${FIRESTORE_PROJECT_ID}/databases/${FIRESTORE_DATABASE_ID}/documents:runQuery`;
  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), 2500);

  try {
    const res = await fetch(endpoint, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      signal: controller.signal,
      body: JSON.stringify({
        structuredQuery: {
          from: [{ collectionId: 'invitations' }],
          where: {
            compositeFilter: {
              op: 'AND',
              filters: [
                {
                  fieldFilter: {
                    field: { fieldPath: 'slug' },
                    op: 'EQUAL',
                    value: { stringValue: slug.toLowerCase() },
                  },
                },
                {
                  fieldFilter: {
                    field: { fieldPath: 'isPublished' },
                    op: 'EQUAL',
                    value: { booleanValue: true },
                  },
                },
              ],
            },
          },
          limit: 1,
        },
      }),
    });

    if (!res.ok) return null;
    const rows = (await res.json()) as Array<{ document?: { fields?: Record<string, FirestoreValue> } }>;
    const fields = rows.find((r) => r.document?.fields)?.document?.fields;
    if (!fields) return null;

    const content = getMap(fields, 'content');
    const seo = getMap(fields, 'seo');
    const groomName = getStr(content, 'groomName');
    const brideName = getStr(content, 'brideName');
    const coupleNames =
      groomName && brideName
        ? `${groomName} & ${brideName}`
        : getStr(fields, 'title') || humanizeSlug(slug);

    const rawGallery = content?.galleryPhotos?.arrayValue?.values;
    const galleryPhotos = Array.isArray(rawGallery)
      ? rawGallery
          .map((item) => (typeof item?.stringValue === 'string' ? item.stringValue.trim() : ''))
          .filter(Boolean)
          .slice(0, 6)
      : [];

    return {
      title: getStr(fields, 'title') || coupleNames,
      coupleNames,
      ceremonyDate: getStr(content, 'ceremonyDate'),
      ceremonyVenue: getStr(content, 'ceremonyVenue'),
      seoTitle: getStr(seo, 'metaTitle'),
      seoDescription: getStr(seo, 'metaDescription'),
      seoOgImage: getStr(seo, 'ogImage'),
      whiteLabelEnabled: seo?.whiteLabelEnabled?.booleanValue === true,
      brandName: getStr(seo, 'brandName').slice(0, 80),
      hideWatermark: seo?.hideWatermark?.booleanValue === true,
      coverPhoto: getStr(content, 'coverPhoto'),
      galleryPhotos,
      groomPhoto: getStr(content, 'groomPhoto'),
      bridePhoto: getStr(content, 'bridePhoto'),
    };
  } catch {
    return null;
  } finally {
    clearTimeout(timeoutId);
  }
}

export async function buildInvitationOpenGraph(url: URL, slug: string): Promise<OpenGraphPayload> {
  const origin = resolvePublicOrigin(url);
  const defaultOgImage = `${origin}${DEFAULT_OG_IMAGE_PATH}`;
  const guestRaw = url.searchParams.get('to')?.trim() || '';
  const guestName = guestRaw ? guestRaw.slice(0, 80) : '';

  const canonical = new URL(`/i/${encodeURIComponent(slug)}`, origin);
  if (guestName) {
    canonical.searchParams.set('to', guestName);
  }

  const inv = await fetchPublishedInvitationBySlug(slug);
  const coupleDisplay = inv?.coupleNames || humanizeSlug(slug);

  const isWhiteLabel = inv?.whiteLabelEnabled === true;
  const customBrand = isWhiteLabel ? inv?.brandName || '' : '';
  const defaultTitle = isWhiteLabel
    ? customBrand
      ? `Undangan Pernikahan ${coupleDisplay} | ${customBrand}`
      : `Undangan Pernikahan ${coupleDisplay}`
    : `Undangan Pernikahan ${coupleDisplay} | e-Moment`;

  const title = inv?.seoTitle ? inv.seoTitle : defaultTitle;

  const eventDetails = [inv?.ceremonyDate, inv?.ceremonyVenue].filter(Boolean).join(' · ');
  let description = inv?.seoDescription || '';
  if (!description) {
    if (guestName) {
      description = eventDetails
        ? `Kepada Yth. ${guestName}, Anda diundang ke pernikahan ${coupleDisplay} (${eventDetails}). Buka undangan untuk detail acara & RSVP.`
        : `Kepada Yth. ${guestName}, Anda diundang untuk menghadiri hari bahagia pernikahan ${coupleDisplay}. Buka untuk detail acara, lokasi, & RSVP.`;
    } else {
      description = eventDetails
        ? `Anda diundang ke pernikahan ${coupleDisplay} (${eventDetails}). Buka undangan untuk detail acara, lokasi, & RSVP.`
        : `Anda diundang untuk menghadiri hari bahagia pernikahan ${coupleDisplay}. Buka untuk melihat detail acara, lokasi, & RSVP.`;
    }
  } else if (guestName && !description.toLowerCase().includes(guestName.toLowerCase())) {
    description = `Kepada Yth. ${guestName}. ${description}`;
  }

  const candidateImages = [
    inv?.seoOgImage,
    inv?.coverPhoto,
    ...(inv?.galleryPhotos || []),
    inv?.groomPhoto,
    inv?.bridePhoto,
  ];
  let resolvedCoupleImage: string | null = null;
  for (const candidate of candidateImages) {
    if (!candidate) continue;
    const normalized = normalizeShareImageUrl(candidate, origin);
    if (normalized) {
      resolvedCoupleImage = normalized;
      break;
    }
  }
  const image = resolvedCoupleImage || defaultOgImage;
  const isDefaultBanner = image === defaultOgImage;

  return {
    title: title.slice(0, 120),
    description: description.slice(0, 220),
    url: canonical.toString(),
    image,
    imageType: inferImageMime(image),
    imageWidth: isDefaultBanner ? 1200 : undefined,
    imageHeight: isDefaultBanner ? 630 : undefined,
    imageAlt: `Undangan Pernikahan ${coupleDisplay}`,
    siteName: isWhiteLabel ? customBrand || coupleDisplay : 'e-Moment',
  };
}

export function buildGiymicPricelistOpenGraph(url: URL): OpenGraphPayload {
  const origin = resolvePublicOrigin(url);
  const canonical = new URL('/giymic/pricelist', origin);
  return {
    title: 'Giymic Potret — Pricelist Dokumentasi Lamaran & Pernikahan',
    description:
      'Daftar paket foto lamaran & pernikahan Giymic Potret beserta tambahan plugin Video WCC, Video Cinematik, dan Flashdisk Eksklusif.',
    url: canonical.toString(),
    image: `${origin}${DEFAULT_OG_IMAGE_PATH}`,
    imageType: 'image/jpeg',
    imageWidth: 1200,
    imageHeight: 630,
    imageAlt: 'Giymic Potret — Pricelist Dokumentasi Lamaran & Pernikahan',
    siteName: 'Giymic Potret',
  };
}

function replaceMetaTag(html: string, pattern: RegExp, replacement: string): string {
  if (pattern.test(html)) {
    return html.replace(pattern, () => replacement);
  }
  return html.replace(/<\/head>/i, () => `    ${replacement}\n  </head>`);
}

export function injectOpenGraphHtml(html: string, og: OpenGraphPayload): string {
  const t = escapeMetaAttr(og.title);
  const d = escapeMetaAttr(og.description);
  const u = escapeMetaAttr(og.url);
  const img = escapeMetaAttr(og.image);
  const imgType = escapeMetaAttr(og.imageType);
  const imgAlt = escapeMetaAttr(og.imageAlt);
  const site = escapeMetaAttr(og.siteName);

  let out = html;
  out = replaceMetaTag(out, /<title>[\s\S]*?<\/title>/i, `<title>${t}</title>`);
  out = replaceMetaTag(out, /<link\s+rel="canonical"[^>]*>/i, `<link rel="canonical" href="${u}" />`);
  out = replaceMetaTag(out, /<meta\s+name="description"[^>]*>/i, `<meta name="description" content="${d}" />`);
  out = replaceMetaTag(out, /<meta\s+property="og:type"[^>]*>/i, `<meta property="og:type" content="website" />`);
  out = replaceMetaTag(out, /<meta\s+property="og:site_name"[^>]*>/i, `<meta property="og:site_name" content="${site}" />`);
  out = replaceMetaTag(out, /<meta\s+property="og:locale"[^>]*>/i, `<meta property="og:locale" content="id_ID" />`);
  out = replaceMetaTag(out, /<meta\s+property="og:url"[^>]*>/i, `<meta property="og:url" content="${u}" />`);
  out = replaceMetaTag(out, /<meta\s+property="og:title"[^>]*>/i, `<meta property="og:title" content="${t}" />`);
  out = replaceMetaTag(out, /<meta\s+property="og:description"[^>]*>/i, `<meta property="og:description" content="${d}" />`);
  out = replaceMetaTag(out, /<meta\s+property="og:image"[^>]*>/i, `<meta property="og:image" content="${img}" />`);
  out = replaceMetaTag(
    out,
    /<meta\s+property="og:image:secure_url"[^>]*>/i,
    `<meta property="og:image:secure_url" content="${img}" />`
  );
  out = replaceMetaTag(
    out,
    /<meta\s+property="og:image:type"[^>]*>/i,
    `<meta property="og:image:type" content="${imgType}" />`
  );
  out = replaceMetaTag(
    out,
    /<meta\s+property="og:image:alt"[^>]*>/i,
    `<meta property="og:image:alt" content="${imgAlt}" />`
  );

  if (og.imageWidth && og.imageHeight) {
    out = replaceMetaTag(
      out,
      /<meta\s+property="og:image:width"[^>]*>/i,
      `<meta property="og:image:width" content="${og.imageWidth}" />`
    );
    out = replaceMetaTag(
      out,
      /<meta\s+property="og:image:height"[^>]*>/i,
      `<meta property="og:image:height" content="${og.imageHeight}" />`
    );
  } else {
    // Strip hardcoded default 1200x630 dimensions when using a dynamic couple photo
    out = out
      .replace(/\s*<meta\s+property="og:image:width"[^>]*>\s*/gi, '\n')
      .replace(/\s*<meta\s+property="og:image:height"[^>]*>\s*/gi, '\n');
  }

  out = replaceMetaTag(
    out,
    /<meta\s+name="twitter:card"[^>]*>/i,
    `<meta name="twitter:card" content="summary_large_image" />`
  );
  out = replaceMetaTag(out, /<meta\s+name="twitter:title"[^>]*>/i, `<meta name="twitter:title" content="${t}" />`);
  out = replaceMetaTag(
    out,
    /<meta\s+name="twitter:description"[^>]*>/i,
    `<meta name="twitter:description" content="${d}" />`
  );
  out = replaceMetaTag(out, /<meta\s+name="twitter:image"[^>]*>/i, `<meta name="twitter:image" content="${img}" />`);
  out = replaceMetaTag(
    out,
    /<meta\s+name="twitter:image:alt"[^>]*>/i,
    `<meta name="twitter:image:alt" content="${imgAlt}" />`
  );

  return out;
}
