import 'dotenv/config';
import express from 'express';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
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
} from './server/apiCore';
import {
  handleMidtransConfig,
  handleMidtransCreateQris,
  handleMidtransCreateSnap,
  handleMidtransStatus,
  handleMidtransTestConnection,
  handleMidtransWebhook,
} from './server/midtrans';
import {
  buildGiymicPricelistOpenGraph,
  buildInvitationOpenGraph,
  injectOpenGraphHtml,
} from './server/openGraph';
import {
  buildRobotsTxt,
  buildSitemapXml,
  injectBlogArticleSeo,
  injectBlogIndexSeo,
  injectWeddingCalculatorSeo,
} from './server/blogSeo';
import { handleGenerateBlogArticle } from './server/blogAi';
import {
  getR2Status,
  handleR2DeleteAudio,
  handleR2UploadAudio,
  handleR2UploadImage,
  handleR2UploadOrderImage,
} from './server/r2Storage';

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

  // Full From-Scratch AI HTML/CSS Theme Code Generator Endpoint
  app.post('/api/ai/generate-theme-code', async (req, res) => {
    const result = await handleGenerateThemeCode(req.body as AiThemeCodeRequest);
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

  // AI SEO Blog Generator Endpoint (server-side Gemini gemini-helium)
  app.post('/api/admin/blog/generate', async (req, res) => {
    const result = await handleGenerateBlogArticle(req.body);
    res.status(result.status).json(result.body);
  });

  // Cloudflare R2 Audio Upload & Library Storage Endpoints
  app.get('/api/media/r2/status', (_req, res) => {
    const result = getR2Status();
    res.setHeader('Cache-Control', 'no-store');
    res.status(result.status).json(result.body);
  });

  app.post(
    '/api/media/r2/upload-audio',
    express.raw({ type: ['audio/*', 'application/octet-stream'], limit: '12mb' }),
    async (req, res) => {
      const result = await handleR2UploadAudio({
        authHeader: req.get('authorization'),
        contentTypeHeader: req.get('content-type'),
        filenameHeader: req.get('x-audio-filename'),
        titleHeader: req.get('x-audio-title'),
        body: req.body,
      });
      res.status(result.status).json(result.body);
    }
  );

  app.post(
    '/api/media/r2/upload-image',
    express.raw({ type: ['image/*', 'application/octet-stream'], limit: '4mb' }),
    async (req, res) => {
      const result = await handleR2UploadImage({
        authHeader: req.get('authorization'),
        contentTypeHeader: req.get('content-type'),
        filenameHeader: req.get('x-image-filename'),
        body: req.body,
      });
      res.status(result.status).json(result.body);
    }
  );

  app.post(
    '/api/orders/upload-image',
    express.raw({ type: ['image/*', 'application/octet-stream'], limit: '3mb' }),
    async (req, res) => {
      const result = await handleR2UploadOrderImage({
        orderRefHeader: req.get('x-order-ref'),
        contentTypeHeader: req.get('content-type'),
        filenameHeader: req.get('x-image-filename'),
        body: req.body,
      });
      res.status(result.status).json(result.body);
    }
  );

  app.delete('/api/media/r2/audio', async (req, res) => {
    const result = await handleR2DeleteAudio({
      authHeader: req.get('authorization'),
      r2Key: (req.body as { r2Key?: unknown } | undefined)?.r2Key,
    });
    res.status(result.status).json(result.body);
  });

  // Dynamic robots.txt and XML sitemap for Google Search indexing
  app.get('/robots.txt', (req, res) => {
    const host = req.get('host') || `localhost:${PORT}`;
    const proto = req.protocol || 'https';
    const fullUrl = new URL(req.originalUrl, `${proto}://${host}`);
    res.status(200).set({ 'Content-Type': 'text/plain; charset=utf-8' }).end(buildRobotsTxt(fullUrl));
  });

  app.get('/sitemap.xml', async (req, res) => {
    const host = req.get('host') || `localhost:${PORT}`;
    const proto = req.protocol || 'https';
    const fullUrl = new URL(req.originalUrl, `${proto}://${host}`);
    const xml = await buildSitemapXml(fullUrl);
    res
      .status(200)
      .set({ 'Content-Type': 'application/xml; charset=utf-8', 'Cache-Control': 'public, max-age=1800' })
      .end(xml);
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
    app.use(
      express.static(distPath, {
        index: false,
        setHeaders: (res, filePath) => {
          if (/\.(jpg|jpeg|png|webp|avif|svg|ico|woff2?|mp3|m4a)$/i.test(filePath)) {
            res.setHeader('Cache-Control', 'public, max-age=2592000, stale-while-revalidate=86400');
          } else if (/\.(js|css)$/i.test(filePath) && filePath.includes(`${path.sep}assets${path.sep}`)) {
            res.setHeader('Cache-Control', 'public, max-age=31536000, immutable');
          }
        },
      })
    );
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

      const host = req.get('host') || `localhost:${PORT}`;
      const proto = req.protocol || 'https';
      const fullUrl = new URL(req.originalUrl, `${proto}://${host}`);

      const invMatch = req.path.match(/^\/i\/([a-z0-9-]+)\/?$/i);
      const isGiymicPricelist = /^\/giymic(?:\/pricelist)?\/?$/i.test(req.path);
      const isWeddingCalc = /^\/blog\/kalkulator-wedding\/?$/i.test(req.path);
      const blogArticleMatch = req.path.match(/^\/blog\/([a-z0-9-]+)\/?$/i);
      const isBlogIndex = /^\/blog\/?$/i.test(req.path);

      if (invMatch) {
        const og = await buildInvitationOpenGraph(fullUrl, invMatch[1]);
        html = injectOpenGraphHtml(html, og);
      } else if (isGiymicPricelist) {
        html = injectOpenGraphHtml(html, buildGiymicPricelistOpenGraph(fullUrl));
      } else if (isWeddingCalc) {
        html = injectWeddingCalculatorSeo(html, fullUrl);
      } else if (blogArticleMatch) {
        const result = await injectBlogArticleSeo(html, fullUrl, blogArticleMatch[1]);
        html = result.html;
      } else if (isBlogIndex) {
        html = await injectBlogIndexSeo(html, fullUrl);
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
