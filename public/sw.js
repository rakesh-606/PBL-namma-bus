const CACHE_NAME = 'namma-bus-v30-v1797665490704-v1797665967145-v1797666211634-v1797666757519';
const APP_SHELL = [
  '/',
  '/index.html',
  '/student',
  '/student.html',
  '/driver',
  '/driver.html',
  '/copilot',
  '/copilot.html',
  '/qr',
  '/qr.html',
  '/qr-engine.js',
  '/shared-data.js',
  '/ui-theme.css',
  '/manifest.json',
  '/icons/icon-192.png',
  '/icons/icon-512.png',
  '/icons/icon-maskable-192.png',
  '/icons/icon-maskable-512.png'
];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => cache.addAll(APP_SHELL)).catch(() => {})
  );
  self.skipWaiting();
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(keys.filter((k) => k !== CACHE_NAME).map((k) => caches.delete(k)))
    )
  );
  self.clients.claim();
});

self.addEventListener('fetch', (event) => {
  const req = event.request;
  if (req.method !== 'GET') return;

  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return;

  if (url.pathname.startsWith('/api/')) {
    if (
      url.pathname.startsWith('/api/stream') ||
      url.pathname.startsWith('/api/tts') ||
      url.pathname.startsWith('/api/network-info') ||
      url.pathname.startsWith('/api/route/') ||
      url.pathname.startsWith('/api/health')
    ) {
      return;
    }
    event.respondWith(
      fetch(req, { cache: 'no-store' }).catch(() => caches.match(req, { ignoreSearch: true }))
    );
    return;
  }

  event.respondWith(
    fetch(req, { cache: 'no-store' })
      .then((res) => {
        if (res && res.status === 200) {
          const clone = res.clone();
          caches.open(CACHE_NAME).then((cache) => cache.put(req, clone));
        }
        return res;
      })
      .catch(async () => {
        const hit = await caches.match(req, { ignoreSearch: true });
        if (hit) return hit;
        if (req.mode === 'navigate') {
          return (await caches.match('/index.html')) || Response.error();
        }
        return Response.error();
      })
  );
});
