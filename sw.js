const CACHE_NAME = 'studentwell-v2';
const ASSETS = [
  '/',
  '/index.html',
  '/style.css',
  '/script.js',
  '/js/modules/moodTracker.js',
  '/js/modules/focusTimer.js',
  '/js/modules/breathe.js',
  '/js/modules/journal.js',
  '/js/modules/realAI.js',
  'https://cdn.jsdelivr.net/npm/chart.js'
];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE_NAME).then(c => c.addAll(ASSETS)));
});
self.addEventListener('fetch', e => {
  e.respondWith(caches.match(e.request).then(r => r || fetch(e.request)));
});