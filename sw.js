const CACHE_NAME = 'mahla-pwa-shell-v4';
const APP_SHELL = ['./', './index.html', './manifest.webmanifest', './embedded_mahla.html', './icons/icon-192.png', './icons/icon-512.png', './icons/icon-maskable-512.png'];
self.addEventListener('install', (event) => {
  event.waitUntil(caches.open(CACHE_NAME).then((cache) => cache.addAll(APP_SHELL)));
  self.skipWaiting();
});
self.addEventListener('activate', (event) => {
  event.waitUntil(caches.keys().then((keys) => Promise.all(keys.filter((key) => key.startsWith('mahla-pwa-shell-') && key !== CACHE_NAME).map((key) => caches.delete(key)))));
  self.clients.claim();
});
self.addEventListener('fetch', (event) => {
  const request = event.request;
  const url = new URL(request.url);
  if (url.pathname.endsWith('.apk')) return;
  // Never serve a stale release manifest; the app must read the current published version.
  if (url.pathname.endsWith('/update-manifest.json')) return;
  if (request.method !== 'GET' || url.origin !== self.location.origin) return;
  // Always revalidate app documents online so a published release appears on next open.
  if (request.mode === 'navigate' || /\.html?$/i.test(url.pathname)) {
    event.respondWith(fetch(request, {cache: 'no-store'}).then((response) => {
      if (response.ok) caches.open(CACHE_NAME).then((cache) => cache.put(request, response.clone()));
      return response;
    }).catch(() => caches.match(request).then((cached) => cached || caches.match('./index.html'))));
    return;
  }
  event.respondWith(caches.match(request).then((cached) => cached || fetch(request).then((response) => {
    if (response.ok) { const copy = response.clone(); caches.open(CACHE_NAME).then((cache) => cache.put(request, copy)); }
    return response;
  }).catch(() => caches.match('./index.html'))));
});
