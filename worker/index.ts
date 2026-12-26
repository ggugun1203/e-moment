import {
  AiDesignRequest,
  AiImageRequest,
  AiThemeCodeRequest,
  handleAdminTestProvider,
  handleAiStatus,
  handleGenerateDesign,
  handleGenerateFreshImage,
  handleGenerateThemeCode,
  handleHealth,
  handleValidateSubscriptionAction,
  setRuntimeEnv,
} from '../server/apiCore';
import { GenerateBlogRequest, handleGenerateBlogArticle } from '../server/blogAi';
import {
  handleMidtransConfig,
  handleMidtransCreateQris,
  handleMidtransCreateSnap,
  handleMidtransStatus,
  handleMidtransTestConnection,
  handleMidtransWebhook,
} from '../server/midtrans';
import {
  buildGiymicPricelistOpenGraph,
  buildInvitationOpenGraph,
  injectOpenGraphHtml,
} from '../server/openGraph';
import {
  buildRobotsTxt,
  buildSitemapXml,
  injectBlogArticleSeo,
  injectBlogIndexSeo,
  injectWeddingCalculatorSeo,
} from '../server/blogSeo';
import {
  getR2Status,
  handleR2DeleteAudio,
  handleR2UploadAudio,
  handleR2UploadImage,
  handleR2UploadOrderImage,
} from '../server/r2Storage';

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

    if (method === 'POST' && route === '/ai/generate-theme-code') {
      const body = await parseJsonBody(request);
      const res = await handleGenerateThemeCode(body as AiThemeCodeRequest | null);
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

    if (method === 'POST' && route === '/admin/blog/generate') {
      const body = await parseJsonBody(request);
      const res = await handleGenerateBlogArticle(body as GenerateBlogRequest | null);
      return jsonResponse(res.status, res.body);
    }

    if (method === 'GET' && route === '/payments/midtrans/config') {
      const res = handleMidtransConfig();
      return jsonResponse(res.status, res.body);
    }

    if (method === 'GET' && route === '/payments/midtrans/test') {
      const res = await handleMidtransTestConnection();
      return jsonResponse(res.status, res.body);
    }

    if (method === 'POST' && route === '/payments/midtrans/create-qris') {
      const body = await parseJsonBody(request);
      const res = await handleMidtransCreateQris(body);
      return jsonResponse(res.status, res.body);
    }

    if (method === 'POST' && route === '/payments/midtrans/create-snap') {
      const body = await parseJsonBody(request);
      const res = await handleMidtransCreateSnap(body);
      return jsonResponse(res.status, res.body);
    }

    const statusMatch = method === 'GET' && route.match(/^\/payments\/midtrans\/status\/([^/]+)$/);
    if (statusMatch) {
      const orderId = decodeURIComponent(statusMatch[1]);
      const res = await handleMidtransStatus(orderId);
      return jsonResponse(res.status, res.body);
    }

    if (method === 'POST' && route === '/payments/midtrans/webhook') {
      const body = await parseJsonBody(request);
      const res = await handleMidtransWebhook(body);
      return jsonResponse(res.status, res.body);
    }

    if (method === 'GET' && route === '/media/r2/status') {
      const res = getR2Status();
      return jsonResponse(res.status, res.body);
    }

    if (method === 'POST' && route === '/media/r2/upload-audio') {
      const contentLength = Number(request.headers.get('content-length') || 0);
      if (contentLength > 12 * 1024 * 1024) {
        return jsonResponse(413, { error: 'Ukuran file melebihi batas maksimal 10 MB.' });
      }
      const bytes = new Uint8Array(await request.arrayBuffer());
      const res = await handleR2UploadAudio({
        authHeader: request.headers.get('authorization') || undefined,
        contentTypeHeader: request.headers.get('content-type') || undefined,
        filenameHeader: request.headers.get('x-audio-filename') || undefined,
        titleHeader: request.headers.get('x-audio-title') || undefined,
        body: bytes,
      });
      return jsonResponse(res.status, res.body);
    }

    if (method === 'POST' && route === '/media/r2/upload-image') {
      const contentLength = Number(request.headers.get('content-length') || 0);
      if (contentLength > 4 * 1024 * 1024) {
        return jsonResponse(413, { error: 'Ukuran gambar melebihi batas maksimal 3 MB.' });
      }
      const bytes = new Uint8Array(await request.arrayBuffer());
      const res = await handleR2UploadImage({
        authHeader: request.headers.get('authorization') || undefined,
        contentTypeHeader: request.headers.get('content-type') || undefined,
        filenameHeader: request.headers.get('x-image-filename') || undefined,
        body: bytes,
      });
      return jsonResponse(res.status, res.body);
    }

    if (method === 'POST' && route === '/orders/upload-image') {
      const contentLength = Number(request.headers.get('content-length') || 0);
      if (contentLength > 3 * 1024 * 1024) {
        return jsonResponse(413, { error: 'Ukuran foto melebihi batas maksimal 2 MB.' });
      }
      const bytes = new Uint8Array(await request.arrayBuffer());
      const res = await handleR2UploadOrderImage({
        orderRefHeader: request.headers.get('x-order-ref') || undefined,
        contentTypeHeader: request.headers.get('content-type') || undefined,
        filenameHeader: request.headers.get('x-image-filename') || undefined,
        body: bytes,
      });
      return jsonResponse(res.status, res.body);
    }

    if (method === 'DELETE' && route === '/media/r2/audio') {
      const body = await parseJsonBody(request);
      const res = await handleR2DeleteAudio({
        authHeader: request.headers.get('authorization') || undefined,
        r2Key: body?.r2Key,
      });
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

  const og = await buildInvitationOpenGraph(url, match[1]);
  const html = injectOpenGraphHtml(await res.text(), og);
  const headers = {
    'Content-Type': 'text/html; charset=utf-8',
    'X-Content-Type-Options': 'nosniff',
    'Referrer-Policy': 'strict-origin-when-cross-origin',
    'Cache-Control': 'public, max-age=300, s-maxage=600',
  };

  if (request.method.toUpperCase() === 'HEAD') {
    return new Response(null, { status: 200, headers });
  }

  return new Response(html, { status: 200, headers });
}

export default {
  async fetch(request: Request, env: WorkerEnv): Promise<Response> {
    setRuntimeEnv(env);
    const url = new URL(request.url);

    if (url.pathname.startsWith('/api/')) {
      return handleApiRequest(request, url);
    }

    const method = request.method.toUpperCase();
    if ((method === 'GET' || method === 'HEAD') && /^\/i\/[a-z0-9-]+\/?$/i.test(url.pathname)) {
      return handlePublicInvitationMeta(request, env, url);
    }

    if ((method === 'GET' || method === 'HEAD') && /^\/giymic(?:\/pricelist)?\/?$/i.test(url.pathname)) {
      const assetUrl = new URL('/index.html', request.url);
      const res = await env.ASSETS.fetch(assetUrl);
      if (res.ok) {
        const html = injectOpenGraphHtml(await res.text(), buildGiymicPricelistOpenGraph(url));
        const headers = {
          'Content-Type': 'text/html; charset=utf-8',
          'X-Content-Type-Options': 'nosniff',
          'Referrer-Policy': 'strict-origin-when-cross-origin',
          'Cache-Control': 'public, max-age=300, s-maxage=600',
        };
        if (method === 'HEAD') {
          return new Response(null, { status: 200, headers });
        }
        return new Response(html, { status: 200, headers });
      }
    }

    if ((method === 'GET' || method === 'HEAD') && url.pathname === '/robots.txt') {
      const headers = {
        'Content-Type': 'text/plain; charset=utf-8',
        'X-Content-Type-Options': 'nosniff',
        'Cache-Control': 'public, max-age=1800',
      };
      if (method === 'HEAD') {
        return new Response(null, { status: 200, headers });
      }
      return new Response(buildRobotsTxt(url), { status: 200, headers });
    }

    if ((method === 'GET' || method === 'HEAD') && url.pathname === '/sitemap.xml') {
      const headers = {
        'Content-Type': 'application/xml; charset=utf-8',
        'X-Content-Type-Options': 'nosniff',
        'Cache-Control': 'public, max-age=1800',
      };
      if (method === 'HEAD') {
        return new Response(null, { status: 200, headers });
      }
      const xml = await buildSitemapXml(url);
      return new Response(xml, { status: 200, headers });
    }

    const isWeddingCalc = /^\/blog\/kalkulator-wedding\/?$/i.test(url.pathname);
    const blogArticleMatch = url.pathname.match(/^\/blog\/([a-z0-9-]+)\/?$/i);
    const isBlogIndex = /^\/blog\/?$/i.test(url.pathname);

    if ((method === 'GET' || method === 'HEAD') && (isWeddingCalc || blogArticleMatch || isBlogIndex)) {
      const assetUrl = new URL('/index.html', request.url);
      const res = await env.ASSETS.fetch(assetUrl);
      if (res.ok) {
        let html = await res.text();
        if (isWeddingCalc) {
          html = injectWeddingCalculatorSeo(html, url);
        } else if (blogArticleMatch) {
          const result = await injectBlogArticleSeo(html, url, blogArticleMatch[1]);
          html = result.html;
        } else if (isBlogIndex) {
          html = await injectBlogIndexSeo(html, url);
        }
        const headers = {
          'Content-Type': 'text/html; charset=utf-8',
          'X-Content-Type-Options': 'nosniff',
          'Referrer-Policy': 'strict-origin-when-cross-origin',
          'Cache-Control': 'public, max-age=300, s-maxage=600',
        };
        if (method === 'HEAD') {
          return new Response(null, { status: 200, headers });
        }
        return new Response(html, { status: 200, headers });
      }
    }

    return env.ASSETS.fetch(request);
  },
};
