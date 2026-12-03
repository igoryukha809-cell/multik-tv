const CACHE = 'multik-tv-shell-v8';
const CORE = [
  './',
  './index.html',
  './premieres.html',
  './parent-guide.html',
  './guide.html',
  './programs.html',
  './news.html',
  './archive.html',
  './broadcast-guide.html',
  './age-ratings.html',
  './broadcast/schedule.json',
  './manifest.webmanifest',
  './icon.svg',
  './styles.css',
  './mult-tv-theme.css',
  './channel-home.css',
  './tv.html',
  './station.html',
  './engine.html',
  './live.html',
  './channel.html',
  './cloud.html',
  './online-catalog.html',
  './free-broadcast.html',
  './stream.html',
  './montage-studio.html',
  './voice-studio.html',
  './ai-studio.html'
];
self.addEventListener('install', event => {
  event.waitUntil(caches.open(CACHE).then(cache => cache.addAll(CORE)).then(() => self.skipWaiting()));
});
self.addEventListener('activate', event => {
  event.waitUntil(caches.keys().then(keys => Promise.all(keys.filter(key => key !== CACHE).map(key => caches.delete(key)))).then(() => self.clients.claim()));
});
self.addEventListener('fetch', event => {
  const request = event.request;
  if (request.method !== 'GET' || new URL(request.url).origin !== self.location.origin) return;
  const url = new URL(request.url);
  if (url.pathname.endsWith('/broadcast/status.json')) {
    event.respondWith(fetch(request).catch(() => caches.match(request)));
    return;
  }
  event.respondWith(caches.match(request).then(cached => cached || fetch(request).then(response => {
    if (response.ok && response.type === 'basic') {
      const copy = response.clone();
      caches.open(CACHE).then(cache => cache.put(request, copy));
    }
    return response;
  })));
});
