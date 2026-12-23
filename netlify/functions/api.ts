import {
  AiDesignRequest,
  AiImageRequest,
  handleAdminTestProvider,
  handleAiStatus,
  handleGenerateDesign,
  handleGenerateFreshImage,
  handleHealth,
  handleValidateSubscriptionAction,
} from '../../server/apiCore';
import {
  handleMidtransConfig,
  handleMidtransCreateQris,
  handleMidtransCreateSnap,
  handleMidtransStatus,
  handleMidtransTestConnection,
  handleMidtransWebhook,
} from '../../server/midtrans';
import { getR2Status, handleR2DeleteAudio, handleR2UploadAudio } from '../../server/r2Storage';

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
  const stripped = pathname
    .replace(/^\/\.netlify\/functions\/api/, '')
    .replace(/^\/api/, '');
  const clean = stripped.replace(/\/+$/, '');
  return clean.startsWith('/') ? clean : `/${clean}`;
}

export default async function handler(req: Request): Promise<Response> {
  const url = new URL(req.url);
  const route = normalizeApiRoute(url.pathname);
  const method = req.method.toUpperCase();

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
      const body = await parseJsonBody(req);
      const res = await handleGenerateDesign(body as AiDesignRequest | null);
      return jsonResponse(res.status, res.body);
    }

    if (method === 'POST' && route === '/ai/generate-image') {
      const body = await parseJsonBody(req);
      const res = await handleGenerateFreshImage(body as AiImageRequest | null);
      return jsonResponse(res.status, res.body);
    }

    if (method === 'POST' && route === '/subscriptions/validate-action') {
      const body = await parseJsonBody(req);
      const res = handleValidateSubscriptionAction(body);
      return jsonResponse(res.status, res.body);
    }

    if (method === 'POST' && route === '/admin/test-provider') {
      const body = await parseJsonBody(req);
      const res = handleAdminTestProvider(body);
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
      const body = await parseJsonBody(req);
      const res = await handleMidtransCreateQris(body);
      return jsonResponse(res.status, res.body);
    }

    if (method === 'POST' && route === '/payments/midtrans/create-snap') {
      const body = await parseJsonBody(req);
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
      const body = await parseJsonBody(req);
      const res = await handleMidtransWebhook(body);
      return jsonResponse(res.status, res.body);
    }

    if (method === 'GET' && route === '/media/r2/status') {
      const res = getR2Status();
      return jsonResponse(res.status, res.body);
    }

    if (method === 'POST' && route === '/media/r2/upload-audio') {
      const contentLength = Number(req.headers.get('content-length') || 0);
      if (contentLength > 12 * 1024 * 1024) {
        return jsonResponse(413, { error: 'Ukuran file melebihi batas maksimal 10 MB.' });
      }
      const bytes = new Uint8Array(await req.arrayBuffer());
      const res = await handleR2UploadAudio({
        authHeader: req.headers.get('authorization') || undefined,
        contentTypeHeader: req.headers.get('content-type') || undefined,
        filenameHeader: req.headers.get('x-audio-filename') || undefined,
        titleHeader: req.headers.get('x-audio-title') || undefined,
        body: bytes,
      });
      return jsonResponse(res.status, res.body);
    }

    if (method === 'DELETE' && route === '/media/r2/audio') {
      const body = await parseJsonBody(req);
      const res = await handleR2DeleteAudio({
        authHeader: req.headers.get('authorization') || undefined,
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

export const config = {
  path: '/api/*',
};
