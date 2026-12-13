/* Fizya 12 Kurdistan — 100% Offline-First Service Worker (iOS/iPadOS Safari PWA) */
const CACHE_NAME = 'fizya12-v5-offline';

const PRECACHE_URLS = [
  './',
  './index.html',
  './manifest.webmanifest',
  './apple-touch-icon.png',
  './icon-192.png',
  './icon-512.png',
];

async function precacheShellAndAssets(cache) {
  await Promise.allSettled(
    PRECACHE_URLS.map(async (url) => {
      try {
        const res = await fetch(url, { cache: 'no-cache' });
        if (res && res.ok) {
          await cache.put(url, res.clone());
        }
      } catch {
        // Ignore missing optional assets during install
      }
    })
  );

  // Also precache hashed JS/CSS bundle entries referenced by index.html for instant Airplane Mode
  try {
    const indexRes = await cache.match('./index.html');
    if (indexRes) {
      const html = await indexRes.text();
      const assetMatches = html.match(/(?:href|src)=["'](\.\/assets\/[^"']+)["']/g) || [];
      const assetUrls = Array.from(
        new Set(
          assetMatches
            .map((m) => {
              const inner = m.match(/["'](\.\/assets\/[^"']+)["']/);
              return inner ? inner[1] : null;
            })
            .filter(Boolean)
        )
      );
      await Promise.allSettled(
        assetUrls.map(async (assetUrl) => {
          try {
            const res = await fetch(assetUrl);
            if (res && res.ok) {
              await cache.put(assetUrl, res.clone());
            }
          } catch {
            // Safe ignore
          }
        })
      );
    }
  } catch {
    // Safe fallback
  }
}

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches
      .open(CACHE_NAME)
      .then((cache) => precacheShellAndAssets(cache))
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
            .filter((key) => key !== CACHE_NAME)
            .map((oldKey) => caches.delete(oldKey))
        )
      )
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', (event) => {
  const { request } = event;
  if (request.method !== 'GET') return;

  let url;
  try {
    url = new URL(request.url);
  } catch {
    return;
  }

  // Strictly handle same-origin requests only (zero third-party network traffic)
  if (url.origin !== self.location.origin) return;

  const isNavigation =
    request.mode === 'navigate' ||
    url.pathname.endsWith('/') ||
    url.pathname.endsWith('/index.html');

  if (isNavigation) {
    // Network-first with immediate offline cache fallback for HTML shell
    event.respondWith(
      fetch(request)
        .then((response) => {
          if (response && response.ok && response.type === 'basic') {
            const clone = response.clone();
            caches.open(CACHE_NAME).then((cache) => {
              cache.put(request, clone.clone());
              cache.put('./index.html', clone);
            });
          }
          return response;
        })
        .catch(async () => {
          const cached =
            (await caches.match(request)) ||
            (await caches.match('./index.html')) ||
            (await caches.match('./'));
          return cached || Response.error();
        })
    );
    return;
  }

  // Cache-first with background cache-fill for all hashed ./assets/* (JS, CSS, 6 Kurdish TTFs, KaTeX fonts, icons)
  event.respondWith(
    caches.match(request).then((cached) => {
      if (cached) return cached;
      return fetch(request).then((response) => {
        if (response && response.ok && response.type === 'basic') {
          const clone = response.clone();
          caches.open(CACHE_NAME).then((cache) => cache.put(request, clone));
        }
        return response;
      });
    })
  );
});
