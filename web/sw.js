// Build stamps one cache per release. Never activate a partially cached update.
const base = self.registration.scope;
const prefix = 'sunwake:' + base + ':';
const release = prefix + '__VERSION__';
// Sites redirects /index.html to /. A redirected Response cannot satisfy a
// navigation request in manual redirect mode. Fetch the canonical URL directly.
const files = ['', 'license.txt', 'host.js', 'touch.js', 'touch.css', 'game.wasm', 'title.png', 'portraits.png'];
const urls = files.map(file => new URL(file, base).href);

self.addEventListener('install', event => {
  event.waitUntil(caches.open(release).then(cache =>
    cache.addAll(urls.map(url => new Request(url, { cache: 'reload' })))));
});

// Let old tabs finish under their original worker before retiring a release.
self.addEventListener('activate', event => {
  event.waitUntil(caches.keys().then(keys => Promise.all(keys
    .filter(key => key.startsWith(prefix) && key !== release)
    .map(key => caches.delete(key)))));
});

self.addEventListener('fetch', event => {
  if (event.request.method !== 'GET') return;
  const url = new URL(event.request.url);
  url.search = '';
  const key = url.href === base + 'index.html' ? base : url.href;
  if (!urls.includes(key)) return;
  event.respondWith(caches.open(release).then(async cache =>
    (await cache.match(key)) || fetch(event.request)));
});
