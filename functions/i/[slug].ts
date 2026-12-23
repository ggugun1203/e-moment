interface PagesContext {
  request: Request;
  env: {
    ASSETS: {
      fetch: (input: Request | URL | string) => Promise<Response>;
    };
  };
  params: {
    slug?: string | string[];
  };
}

function sanitizeMeta(str: string): string {
  return str.replace(/[<>"'&]/g, (ch) => {
    switch (ch) {
      case '<': return '&lt;';
      case '>': return '&gt;';
      case '"': return '&quot;';
      case "'": return '&#39;';
      case '&': return '&amp;';
      default: return ch;
    }
  });
}

function humanizeSlug(slug: string): string {
  return slug
    .split('-')
    .filter(Boolean)
    .map((w) => w.charAt(0).toUpperCase() + w.slice(1))
    .join(' & ');
}

export async function onRequestGet(context: PagesContext): Promise<Response> {
  const { request, env, params } = context;
  const assetUrl = new URL('/index.html', request.url);
  const res = await env.ASSETS.fetch(assetUrl);
  if (!res.ok) {
    return res;
  }

  const rawSlug = Array.isArray(params.slug) ? params.slug[0] : params.slug;
  if (!rawSlug || !/^[a-z0-9-]+$/i.test(rawSlug)) {
    return res;
  }

  let html = await res.text();
  const url = new URL(request.url);
  const coupleDisplay = sanitizeMeta(humanizeSlug(rawSlug));
  const guestRaw = url.searchParams.get('to')?.trim();
  const guestParam = guestRaw ? sanitizeMeta(guestRaw.slice(0, 80)) : '';

  const ogTitle = `Undangan Pernikahan ${coupleDisplay} | e-Moment`;
  const ogDesc = guestParam
    ? `Kepada Yth. ${guestParam}, Anda diundang untuk menghadiri hari bahagia pernikahan ${coupleDisplay}.`
    : `Anda diundang untuk menghadiri hari bahagia pernikahan ${coupleDisplay}. Buka untuk melihat detail acara, lokasi, dan RSVP.`;

  html = html
    .replace(/<title>.*?<\/title>/, `<title>${ogTitle}</title>`)
    .replace(/<meta name="description" content=".*?" \/>/, `<meta name="description" content="${ogDesc}" />`)
    .replace(/<meta property="og:title" content=".*?" \/>/, `<meta property="og:title" content="${ogTitle}" />`)
    .replace(/<meta property="og:description" content=".*?" \/>/, `<meta property="og:description" content="${ogDesc}" />`);

  return new Response(html, {
    status: 200,
    headers: {
      'Content-Type': 'text/html; charset=utf-8',
      'X-Content-Type-Options': 'nosniff',
      'Referrer-Policy': 'strict-origin-when-cross-origin',
    },
  });
}
