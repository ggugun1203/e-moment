import {
  AiDesignRequest,
  AiImageRequest,
  handleAdminTestProvider,
  handleAiStatus,
  handleGenerateDesign,
  handleGenerateFreshImage,
  handleHealth,
  handleValidateSubscriptionAction,
  setRuntimeEnv,
} from '../server/apiCore';

interface WorkerEnv extends Record<string, unknown> {
  ASSETS: {
    fetch: (input: Request | URL | string) => Promise<Response>;
  };
}

const SECURITY_HEADERS: Record<string, string> = {
  'Content-Type': 'application/json; charset=utf-8',
  'X-Content-Type-Options': 'nosniff',
  'Referrer-Policy': 'strict-origin-when-cross-origin',
  'Cache-Control': 'no-store',
};

function jsonResponse(status: number, body: Record<string, unknown>): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: SECURITY_HEADERS,
  });
}

async function parseJsonBody(req: Request): Promise<Record<string, unknown> | null> {
  const contentLength = Number(req.headers.get('content-length') || 0);
  if (contentLength > 1024 * 1024) {
    throw new Error('PAYLOAD_TOO_LARGE');
  }
  const raw = await req.text();
  if (!raw.trim()) return {};
  if (raw.length > 1024 * 1024) {
    throw new Error('PAYLOAD_TOO_LARGE');
  }
  const parsed = JSON.parse(raw);
  if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
    return null;
  }
  return parsed as Record<string, unknown>;
}

function normalizeApiRoute(pathname: string): string {
  const stripped = pathname.replace(/^\/api/, '');
  const clean = stripped.replace(/\/+$/, '');
  return clean.startsWith('/') ? clean : `/${clean}`;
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

async function handleApiRequest(request: Request, url: URL): Promise<Response> {
  const route = normalizeApiRoute(url.pathname);
  const method = request.method.toUpperCase();

  try {
    if (method === 'GET' && route === '/health') {
      const res = handleHealth();
      return jsonResponse(res.status, res.body);
    }

    if (method === 'GET' && route === '/ai/status') {
      const res = handleAiStatus();
      return jsonResponse(res.status, res.body);
    }

    if (method === 'POST' && route === '/ai/generate-design') {
      const body = await parseJsonBody(request);
      const res = await handleGenerateDesign(body as AiDesignRequest | null);
      return jsonResponse(res.status, res.body);
    }

    if (method === 'POST' && route === '/ai/generate-image') {
      const body = await parseJsonBody(request);
      const res = await handleGenerateFreshImage(body as AiImageRequest | null);
      return jsonResponse(res.status, res.body);
    }

    if (method === 'POST' && route === '/subscriptions/validate-action') {
      const body = await parseJsonBody(request);
      const res = handleValidateSubscriptionAction(body);
      return jsonResponse(res.status, res.body);
    }

    if (method === 'POST' && route === '/admin/test-provider') {
      const body = await parseJsonBody(request);
      const res = handleAdminTestProvider(body);
      return jsonResponse(res.status, res.body);
    }

    return jsonResponse(404, { error: 'Endpoint API tidak ditemukan.' });
  } catch (err) {
    if (err instanceof Error && err.message === 'PAYLOAD_TOO_LARGE') {
      return jsonResponse(413, { error: 'Ukuran payload melebihi batas maksimal 1MB.' });
    }
    if (err instanceof SyntaxError) {
      return jsonResponse(400, { error: 'Format JSON pada request tidak valid.' });
    }
    return jsonResponse(500, { error: 'Terjadi kesalahan internal pada layanan API.' });
  }
}

async function handlePublicInvitationMeta(request: Request, env: WorkerEnv, url: URL): Promise<Response> {
  const assetUrl = new URL('/index.html', request.url);
  const res = await env.ASSETS.fetch(assetUrl);
  if (!res.ok) {
    return res;
  }

  const match = url.pathname.match(/^\/i\/([a-z0-9-]+)\/?$/i);
  if (!match) {
    return env.ASSETS.fetch(request);
  }

  let html = await res.text();
  const coupleDisplay = sanitizeMeta(humanizeSlug(match[1]));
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

export default {
  async fetch(request: Request, env: WorkerEnv): Promise<Response> {
    setRuntimeEnv(env);
    const url = new URL(request.url);

    if (url.pathname.startsWith('/api/')) {
      return handleApiRequest(request, url);
    }

    if (request.method === 'GET' && /^\/i\/[a-z0-9-]+\/?$/i.test(url.pathname)) {
      return handlePublicInvitationMeta(request, env, url);
    }

    return env.ASSETS.fetch(request);
  },
};
