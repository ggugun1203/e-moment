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

export type { AiDesignRequest, AiDesignResponse, AiImageRequest, AiImageResponse } from './server/apiCore';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT || 3000);
const isProduction = process.env.NODE_ENV === 'production';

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
        const coupleDisplay = sanitizeMeta(humanizeSlug(invMatch[1]));
        const guestParam = typeof req.query.to === 'string' && req.query.to.trim() ? sanitizeMeta(req.query.to.trim().slice(0, 80)) : '';
        const ogTitle = `Undangan Pernikahan ${coupleDisplay} | e-Moment`;
        const ogDesc = guestParam
          ? `Kepada Yth. ${guestParam}, Anda diundang untuk menghadiri hari bahagia pernikahan ${coupleDisplay}.`
          : `Anda diundang untuk menghadiri hari bahagia pernikahan ${coupleDisplay}. Buka untuk melihat detail acara, lokasi, dan RSVP.`;

        html = html
          .replace(/<title>.*?<\/title>/, `<title>${ogTitle}</title>`)
          .replace(/<meta name="description" content=".*?" \/>/, `<meta name="description" content="${ogDesc}" />`)
          .replace(/<meta property="og:title" content=".*?" \/>/, `<meta property="og:title" content="${ogTitle}" />`)
          .replace(/<meta property="og:description" content=".*?" \/>/, `<meta property="og:description" content="${ogDesc}" />`);
      }

      res.status(200).set({ 'Content-Type': 'text/html' }).end(html);
    } catch (err) {
      next(err);
    }
  });

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`e-Moment server running on http://0.0.0.0:${PORT}`);
  });
}

startServer();
