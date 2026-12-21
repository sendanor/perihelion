// Build stamps one cache per release. Never activate a partially cached update.
const base = self.registration.scope;
const prefix = 'sunwake:' + base + ':';
const release = prefix + '__VERSION__';
const files = ['index.html', 'host.js', 'game.wasm', 'title.png', 'portraits.png'];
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
  const key = url.href === base ? urls[0] : url.href;
  if (!urls.includes(key)) return;
  event.respondWith(caches.open(release).then(async cache =>
    (await cache.match(key)) || fetch(event.request)));
});
