import 'dotenv/config';
import express from 'express';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import {
  AiDesignRequest,
  AiImageRequest,
  handleAdminTestProvider,
  handleAiStatus,
  handleGenerateDesign,
  handleGenerateFreshImage,
  handleHealth,
  handleValidateSubscriptionAction,
} from './server/apiCore';
import {
  handleMidtransConfig,
  handleMidtransCreateQris,
  handleMidtransCreateSnap,
  handleMidtransStatus,
  handleMidtransTestConnection,
  handleMidtransWebhook,
} from './server/midtrans';
import { buildInvitationOpenGraph, injectOpenGraphHtml } from './server/openGraph';

export type { AiDesignRequest, AiDesignResponse, AiImageRequest, AiImageResponse } from './server/apiCore';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT || 3000);
const isProduction = process.env.NODE_ENV === 'production';

async function startServer() {
  const app = express();
  app.set('trust proxy', 1);
  app.use((_req, res, next) => {
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
    next();
  });
  app.use(express.json({ limit: '1mb' }));

  // Health & Provider Status
  app.get('/api/health', (_req, res) => {
    const result = handleHealth();
    res.status(result.status).json(result.body);
  });

  app.get('/api/ai/status', (_req, res) => {
    const result = handleAiStatus();
    res.status(result.status).json(result.body);
  });

  // AI Design Studio Endpoint
  app.post('/api/ai/generate-design', async (req, res) => {
    const result = await handleGenerateDesign(req.body as AiDesignRequest);
    res.status(result.status).json(result.body);
  });

  // Fresh AI Background Image Endpoint (Cloudflare Flux with multi-account failover)
  app.post('/api/ai/generate-image', async (req, res) => {
    const result = await handleGenerateFreshImage(req.body as AiImageRequest);
    res.status(result.status).json(result.body);
  });

  // Backend Subscription Plan Quota Enforcement
  app.post('/api/subscriptions/validate-action', (req, res) => {
    const result = handleValidateSubscriptionAction(req.body);
    res.status(result.status).json(result.body);
  });

  // Admin Provider Health Check (checks allowlisted AI env ref presence without exposing secrets)
  app.post('/api/admin/test-provider', (req, res) => {
    const result = handleAdminTestProvider(req.body);
    res.status(result.status).json(result.body);
  });

  // Midtrans Payment Gateway (QRIS Core API, Snap, Status, & SHA-512 Verified Webhook)
  app.get('/api/payments/midtrans/config', (_req, res) => {
    const result = handleMidtransConfig();
    res.status(result.status).json(result.body);
  });

  app.get('/api/payments/midtrans/test', async (_req, res) => {
    const result = await handleMidtransTestConnection();
    res.status(result.status).json(result.body);
  });

  app.post('/api/payments/midtrans/create-qris', async (req, res) => {
    const result = await handleMidtransCreateQris(req.body);
    res.status(result.status).json(result.body);
  });

  app.post('/api/payments/midtrans/create-snap', async (req, res) => {
    const result = await handleMidtransCreateSnap(req.body);
    res.status(result.status).json(result.body);
  });

  app.get('/api/payments/midtrans/status/:orderId', async (req, res) => {
    const result = await handleMidtransStatus(req.params.orderId);
    res.status(result.status).json(result.body);
  });

  app.post('/api/payments/midtrans/webhook', async (req, res) => {
    const result = await handleMidtransWebhook(req.body);
    res.status(result.status).json(result.body);
  });

  // Vite dev middleware or production static assets
  let vite: Awaited<ReturnType<typeof import('vite')['createServer']>> | null = null;
  if (!isProduction) {
    const { createServer } = await import('vite');
    vite = await createServer({
      server: { middlewareMode: true },
      appType: 'custom',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(__dirname, 'dist');
    app.use(express.static(distPath, { index: false }));
  }

  // SPA fallback with dynamic OpenGraph / SEO metadata for /i/:slug public invitation URLs
  app.use(async (req, res, next) => {
    if (req.path.startsWith('/api/')) {
      next();
      return;
    }

    try {
      const templatePath = isProduction
        ? path.resolve(__dirname, 'dist/index.html')
        : path.resolve(__dirname, 'index.html');
      let html = fs.readFileSync(templatePath, 'utf-8');

      if (!isProduction && vite) {
        html = await vite.transformIndexHtml(req.originalUrl, html);
      }

      const invMatch = req.path.match(/^\/i\/([a-z0-9-]+)\/?$/i);
      if (invMatch) {
        const host = req.get('host') || `localhost:${PORT}`;
        const proto = req.protocol || 'https';
        const fullUrl = new URL(req.originalUrl, `${proto}://${host}`);
        const og = await buildInvitationOpenGraph(fullUrl, invMatch[1]);
        html = injectOpenGraphHtml(html, og);
      }

      res.status(200).set({ 'Content-Type': 'text/html; charset=utf-8' }).end(html);
    } catch (err) {
      next(err);
    }
  });

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`e-Moment server running on http://0.0.0.0:${PORT}`);
  });
}

startServer();
