// ============================================================
// MycoGuide USA — Service Worker
// Enables offline use, caches all app assets on first install.
// ============================================================

const CACHE_NAME = 'mycoguide-v1.0';

// Every file the app needs to work completely offline
const ASSETS_TO_CACHE = [
  './index.html',
  './manifest.json',
  './icon-192.svg',
  './icon-512.svg'
];

// ── INSTALL ─────────────────────────────────────────────────
// Fires when the SW is first registered. We open (or create)
// our named cache and pre-load all critical assets so the app
// works without a network connection after the first visit.
self.addEventListener('install', event => {
  event.waitUntil(
    caches.open(CACHE_NAME).then(cache => {
      console.log('[MycoGuide SW] Pre-caching app shell...');
      return cache.addAll(ASSETS_TO_CACHE);
    })
  );
  // Take control immediately without waiting for old tabs to close
  self.skipWaiting();
});

// ── ACTIVATE ─────────────────────────────────────────────────
// Fires after install. We clean up any old caches from previous
// versions to keep storage lean.
self.addEventListener('activate', event => {
  event.waitUntil(
    caches.keys().then(cacheNames =>
      Promise.all(
        cacheNames
          .filter(name => name !== CACHE_NAME)
          .map(name => {
            console.log('[MycoGuide SW] Deleting old cache:', name);
            return caches.delete(name);
          })
      )
    )
  );
  // Claim all open clients so the new SW takes effect immediately
  self.clients.claim();
});

// ── FETCH ────────────────────────────────────────────────────
// Intercepts every network request. Strategy: Cache-first,
// falling back to network. This means the app loads instantly
// from cache and still works with no internet.
self.addEventListener('fetch', event => {
  event.respondWith(
    caches.match(event.request).then(cachedResponse => {
      if (cachedResponse) {
        // Serve from cache (instant, offline-capable)
        return cachedResponse;
      }
      // Not in cache — fetch from network and cache it for next time
      return fetch(event.request).then(networkResponse => {
        // Only cache valid same-origin responses
        if (
          networkResponse &&
          networkResponse.status === 200 &&
          networkResponse.type === 'basic'
        ) {
          const responseToCache = networkResponse.clone();
          caches.open(CACHE_NAME).then(cache => {
            cache.put(event.request, responseToCache);
          });
        }
        return networkResponse;
      }).catch(() => {
        // If both cache and network fail, return a simple offline notice
        // (only for HTML navigation requests)
        if (event.request.destination === 'document') {
          return caches.match('./index.html');
        }
      });
    })
  );
});
