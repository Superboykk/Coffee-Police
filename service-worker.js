const CACHE_NAME = 'brew-engine-v2';
const ASSETS = [
  './',
  './index.html',
  './manifest.json',
  './qrcode.png',
  './icon-192.png',
  './icon-512.png'
];

// Install: pre-cache local assets
self.addEventListener('install', event => {
  event.waitUntil(
    caches.open(CACHE_NAME).then(cache => cache.addAll(ASSETS))
  );
  self.skipWaiting();
});

// Activate: clear old caches
self.addEventListener('activate', event => {
  event.waitUntil(
    caches.keys().then(keys =>
      Promise.all(keys.filter(k => k !== CACHE_NAME).map(k => caches.delete(k)))
    )
  );
  self.clients.claim();
});

// Fetch: smart caching strategy
self.addEventListener('fetch', event => {
  const url = new URL(event.request.url);

  // External resources (Tailwind CDN, Google Fonts, etc.)
  // Strategy: network-first -> cache on success -> serve from cache when offline
  if (url.origin !== self.location.origin) {
    event.respondWith(
      fetch(event.request)
        .then(response => {
          if (response && response.status === 200) {
            const clone = response.clone();
            caches.open(CACHE_NAME).then(cache => cache.put(event.request, clone));
          }
          return response;
        })
        .catch(() => caches.match(event.request))
    );
    return;
  }

  // Local resources: cache-first -> fallback to network -> fallback to index.html
  event.respondWith(
    caches.match(event.request).then(cached => {
      return cached || fetch(event.request).catch(() => caches.match('./index.html'));
    })
  );
});
