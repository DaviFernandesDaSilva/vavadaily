const CACHE = 'vavadaily-v24';
const SHELL = ['/', '/index.html', '/app.js', '/style.css', '/manifest.json', '/extensao', '/icons/icon-192.png', '/icons/icon-512.png', '/fonts/manrope-400.ttf', '/fonts/manrope-700.ttf', '/fonts/manrope-800.ttf'];

self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(CACHE).then((c) => c.addAll(SHELL)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', (e) => {
  e.waitUntil(
    caches.keys().then((keys) => Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k)))),
  );
});

self.addEventListener('fetch', (e) => {
  const url = new URL(e.request.url);
  // API always hits the network; the shell is cache-first.
  if (url.pathname.startsWith('/api/')) return;
  e.respondWith(
    caches.match(e.request).then((hit) => hit ?? fetch(e.request)),
  );
});
