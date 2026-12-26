/* eslint-disable no-restricted-globals */
const CACHE_NAME = 'emoment-shell-v3';
const RUNTIME_CACHE = 'emoment-runtime-v3';

const PRECACHE_URLS = [
  '/',
  '/manifest.webmanifest',
  '/pwa-192x192.png',
  '/pwa-512x512.png',
  '/pwa-maskable-512x512.png',
  '/apple-touch-icon.png',
  '/favicon-32x32.png',
  '/favicon.png',
];

const BYPASS_HOSTS = [
  'firestore.googleapis.com',
  'firebase.googleapis.com',
  'identitytoolkit.googleapis.com',
  'securetoken.googleapis.com',
  'firebaseinstallations.googleapis.com',
  'firebaseapp.com',
  'googleapis.com',
];

function shouldBypassRequest(request, url) {
  if (request.method !== 'GET') return true;
  if (url.protocol !== 'http:' && url.protocol !== 'https:') return true;

  // Never cache API calls, auth callbacks, service worker script, or live Firestore streams
  if (url.pathname.startsWith('/api/')) return true;
  if (url.pathname.startsWith('/__/')) return true;
  if (url.pathname === '/sw.js') return true;

  // Never cache Vite dev-server modules or pre-bundled dependency chunks (prevents duplicate React instances)
  if (
    url.pathname.startsWith('/node_modules/') ||
    url.pathname.startsWith('/@vite/') ||
    url.pathname.startsWith('/@fs/') ||
    url.pathname.startsWith('/@id/') ||
    url.pathname.startsWith('/@react-refresh') ||
    url.pathname.startsWith('/src/') ||
    url.searchParams.has('v') ||
    url.searchParams.has('t')
  ) {
    return true;
  }

  // Never cache Range/audio/video media requests (Cloudflare R2 MP3 streams)
  if (request.headers.get('range')) return true;
  if (request.destination === 'audio' || request.destination === 'video') return true;
  if (/\.(mp3|m4a|ogg|wav|mp4|webm)(\?|$)/i.test(url.pathname)) return true;

  // Allow Google Fonts caching; bypass Firebase/Auth/R2/other dynamic cross-origin hosts
  if (url.origin !== self.location.origin) {
    const isGoogleFonts =
      url.hostname === 'fonts.googleapis.com' || url.hostname === 'fonts.gstatic.com';
    if (!isGoogleFonts) return true;
  }

  for (const host of BYPASS_HOSTS) {
    if (url.hostname === host || url.hostname.endsWith(`.${host}`)) {
      // Allow fonts.googleapis.com handled above
      if (url.hostname !== 'fonts.googleapis.com') return true;
    }
  }

  return false;
}

function offlineHtmlFallback() {
  return new Response(
    `<!doctype html>
<html lang="id">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>Sedang Offline — e-Moment</title>
  <style>
    body { margin: 0; font-family: system-ui, -apple-system, sans-serif; background: #FAF7F2; color: #24201C; display: flex; min-height: 100vh; align-items: center; justify-content: center; padding: 24px; }
    .card { max-width: 380px; width: 100%; background: #FFFDF9; border: 1px solid #EAE1D3; border-radius: 16px; padding: 28px; text-align: center; }
    h1 { font-size: 20px; margin: 0 0 8px; }
    p { font-size: 13px; line-height: 1.6; color: #756B61; margin: 0 0 20px; }
    button { background: #1E1B18; color: #FFFDF9; border: 0; border-radius: 10px; padding: 10px 20px; font-size: 13px; font-weight: 600; cursor: pointer; }
  </style>
</head>
<body>
  <div class="card">
    <h1>Tidak Ada Koneksi Internet</h1>
    <p>Halaman e-Moment akan langsung termuat kembali begitu koneksi perangkat Anda aktif.</p>
    <button onclick="location.reload()">Coba Muat Ulang</button>
  </div>
</body>
</html>`,
    {
      status: 503,
      headers: {
        'Content-Type': 'text/html; charset=utf-8',
        'Cache-Control': 'no-store',
      },
    }
  );
}

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches
      .open(CACHE_NAME)
      .then((cache) =>
        Promise.allSettled(
          PRECACHE_URLS.map((assetUrl) =>
            cache.add(new Request(assetUrl, { cache: 'reload' })).catch(() => undefined)
          )
        )
      )
      .then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) =>
        Promise.all(
          keys
            .filter((key) => key.startsWith('emoment-') && key !== CACHE_NAME && key !== RUNTIME_CACHE)
            .map((key) => caches.delete(key))
        )
      )
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', (event) => {
  const { request } = event;
  let url;
  try {
    url = new URL(request.url);
  } catch {
    return;
  }

  if (shouldBypassRequest(request, url)) return;

  // Navigation requests: network-first so published updates & public invitations stay fresh
  if (request.mode === 'navigate') {
    event.respondWith(
      fetch(request)
        .then((response) => {
          if (response && response.ok && url.origin === self.location.origin && url.pathname === '/') {
            const copy = response.clone();
            caches.open(CACHE_NAME).then((cache) => cache.put('/', copy)).catch(() => {});
          }
          return response;
        })
        .catch(async () => {
          const cached = await caches.match('/');
          return cached || offlineHtmlFallback();
        })
    );
    return;
  }

  // Static assets (JS, CSS, images, fonts): stale-while-revalidate
  const dest = request.destination;
  const isCacheableStatic =
    dest === 'script' ||
    dest === 'style' ||
    dest === 'image' ||
    dest === 'font' ||
    url.pathname === '/manifest.webmanifest';

  if (isCacheableStatic) {
    event.respondWith(
      caches.open(RUNTIME_CACHE).then(async (cache) => {
        const cached = await cache.match(request);
        const networkPromise = fetch(request)
          .then((response) => {
            if (response && (response.status === 200 || response.type === 'opaque')) {
              cache.put(request, response.clone()).catch(() => {});
            }
            return response;
          })
          .catch(() => cached);

        return cached || networkPromise;
      })
    );
  }
});

function sanitizeNotificationUrl(rawUrl) {
  if (!rawUrl || typeof rawUrl !== 'string') return '/';
  if (rawUrl.startsWith('/') && !rawUrl.startsWith('//')) return rawUrl;
  try {
    const parsed = new URL(rawUrl, self.location.origin);
    if (parsed.origin === self.location.origin) {
      return `${parsed.pathname}${parsed.search}${parsed.hash}`;
    }
  } catch {
    return '/';
  }
  return '/';
}

self.addEventListener('message', (event) => {
  if (event.data && event.data.type === 'SKIP_WAITING') {
    self.skipWaiting();
  }
});

self.addEventListener('push', (event) => {
  let payload = {
    title: 'e-Moment',
    body: 'Ada pembaruan baru di undangan digital Anda.',
    url: '/',
    tag: 'emoment-update',
  };

  if (event.data) {
    try {
      const parsed = event.data.json();
      if (parsed && typeof parsed === 'object') {
        payload = {
          title: typeof parsed.title === 'string' ? parsed.title : payload.title,
          body: typeof parsed.body === 'string' ? parsed.body : payload.body,
          url: sanitizeNotificationUrl(parsed.url),
          tag: typeof parsed.tag === 'string' ? parsed.tag : payload.tag,
        };
      }
    } catch {
      const text = event.data.text();
      if (text) payload.body = text;
    }
  }

  event.waitUntil(
    self.registration.showNotification(payload.title, {
      body: payload.body,
      icon: '/pwa-192x192.png',
      badge: '/pwa-192x192.png',
      tag: payload.tag,
      renotify: true,
      data: { url: sanitizeNotificationUrl(payload.url) },
    })
  );
});

self.addEventListener('notificationclick', (event) => {
  event.notification.close();
  const targetUrl = sanitizeNotificationUrl(event.notification.data && event.notification.data.url);
  const fullTargetUrl = new URL(targetUrl, self.location.origin).href;

  event.waitUntil(
    self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then((windowClients) => {
      for (const client of windowClients) {
        if (client.url.startsWith(self.location.origin) && 'focus' in client) {
          client.postMessage({ type: 'NOTIFICATION_NAVIGATE', url: targetUrl });
          return client.focus();
        }
      }
      if (self.clients.openWindow) {
        return self.clients.openWindow(fullTargetUrl);
      }
      return undefined;
    })
  );
});
