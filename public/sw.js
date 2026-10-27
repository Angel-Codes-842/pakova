const CACHE_NAME = 'pakova-v2';

self.addEventListener('install', (event) => {
  self.skipWaiting();
});

self.addEventListener('activate', (event) => {
  // Clear any old caches immediately
  event.waitUntil(
    caches.keys().then((keys) => {
      return Promise.all(keys.map((k) => caches.delete(k)));
    }).then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', (event) => {
  const url = new URL(event.request.url);

  // NEVER cache Next.js development chunks, hot-reload, or navigation requests
  if (
    url.pathname.startsWith('/_next') ||
    url.pathname.startsWith('/api') ||
    url.search.includes('v=') ||
    event.request.headers.get('upgrade') === 'websocket' ||
    event.request.mode === 'navigate'
  ) {
    return; // Pass through directly to network
  }

  // Network-first strategy for static assets
  event.respondWith(
    fetch(event.request)
      .then((response) => {
        if (!response || response.status !== 200 || response.type !== 'basic') {
          return response;
        }
        return response;
      })
      .catch(() => caches.match(event.request))
  );
});
