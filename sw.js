'use strict';

const CACHE_NAME = 'kitchen-road-1.2.0';
const SHELL_ASSETS = [
  './',
  './index.html',
  './manifest.webmanifest',
  './favicon.svg',
  './paper-grain.png',
  './icons/icon-192.png',
  './icons/icon-512.png',
  './icons/apple-touch-icon.png',
  './potato-foil.css?v=1.2.0',
  './dish-lever.css?v=1.2.0',
  './card-glow.css?v=1.2.0',
  './kitchen-aurora.css?v=1.2.0',
  './dish-collections.css?v=1.2.0',
  './nav-light.css?v=1.2.0',
  './acrylic-rack.css?v=1.2.0',
  './g12.css?v=1.2.0',
  './c2-stage.css?v=1.2.0',
  './poster-studio.css?v=1.2.0',
  './g24-showcase.css?v=1.2.0',
  './journal.js?v=1.2.0',
  './card-library.js?v=1.2.0',
  './tea-audio.js?v=1.2.0',
  './gallery.js?v=1.2.0',
  './acrylic-rack.js?v=1.2.0',
  './g12.js?v=1.2.0',
  './card-editor.js?v=1.2.0',
  './dish-collections.js?v=1.2.0',
  './poster-studio.js?v=1.2.0',
  './g24-showcase.js?v=1.2.0',
  './c2-stage.js?v=1.2.0',
  './images/g17-stage/s3-backdrop.webp',
  './images/g17-stage/s3-codex-book.webp',
  './images/g17-stage/s3-lots-tube.webp',
  './images/g17-stage/s3-lots-stick.webp'
];

self.addEventListener('install', event => {
  event.waitUntil(
    caches.open(CACHE_NAME)
      .then(cache => Promise.allSettled(SHELL_ASSETS.map(url => cache.add(url))))
      .then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', event => {
  event.waitUntil(
    caches.keys()
      .then(keys => Promise.all(keys.filter(key => key !== CACHE_NAME && key.startsWith('kitchen-road-')).map(key => caches.delete(key))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', event => {
  const {request} = event;
  if (request.method !== 'GET') return;
  const url = new URL(request.url);
  if (url.origin !== self.location.origin) return;

  if (request.mode === 'navigate') {
    event.respondWith(
      fetch(request)
        .then(response => {
          if (response && response.ok) {
            const copy = response.clone();
            caches.open(CACHE_NAME).then(cache => cache.put(request, copy));
          }
          return response;
        })
        .catch(() => caches.match(request).then(hit => hit || caches.match('./index.html')))
    );
    return;
  }

  event.respondWith(
    caches.match(request).then(cached => {
      const network = fetch(request).then(response => {
        if (response && response.ok && response.type === 'basic') {
          const copy = response.clone();
          caches.open(CACHE_NAME).then(cache => cache.put(request, copy));
        }
        return response;
      }).catch(() => cached);
      return cached || network;
    })
  );
});
