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
} from '../../server/apiCore';

interface PagesContext {
  request: Request;
  env: Record<string, unknown>;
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

export async function onRequest(context: PagesContext): Promise<Response> {
  setRuntimeEnv(context.env);
  const { request } = context;
  const url = new URL(request.url);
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
