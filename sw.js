// Keeps a copy of the game on the device so it works offline.
// Change VERSION whenever any file changes, or devices keep the old copy.
const VERSION = 'word-garden-3';
const FILES = ['./', 'index.html', 'style.css', 'words.js', 'pup.js', 'voice/voice.js', 'voice/voice.mp3', 'app.js', 'manifest.webmanifest',
  'icons/icon-192.png', 'icons/icon-512.png',
  'fonts/andika-400.woff2', 'fonts/andika-700.woff2', 'fonts/lexend-400.woff2', 'fonts/lexend-700.woff2',
  'fonts/opendyslexic-400.woff2', 'fonts/opendyslexic-700.woff2'];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(VERSION).then(c => c.addAll(FILES)).then(() => self.skipWaiting()));
});
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys()
    .then(keys => Promise.all(keys.filter(k => k.startsWith('word-garden-') && k !== VERSION).map(k => caches.delete(k))))
    .then(() => self.clients.claim()));
});
self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET' || new URL(e.request.url).origin !== location.origin) return;
  e.respondWith(caches.match(e.request, { ignoreSearch: true }).then(hit => hit || fetch(e.request)));
});
