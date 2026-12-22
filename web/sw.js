// Build stamps one cache per release. Never activate a partially cached update.
const base = self.registration.scope;
const prefix = 'sunwake:' + base + ':';
const release = prefix + '__VERSION__';
// Sites redirects /index.html to /. A redirected Response cannot satisfy a
// navigation request in manual redirect mode. Fetch the canonical URL directly.
const integrity = __ASSET_DIGESTS__;
const files = ['', ...Object.keys(integrity)];
const urls = files.map(file => new URL(file, base).href);

// During rollout an edge can still serve last week's Wasm with HTTP 200.
// Ask Fetch to verify each static body. Sites adds its own script to HTML,
// so check the build marker instead of hashing the rewritten document.
async function installRelease() {
  const responses = await Promise.all(files.map(async (file,i) => {
    const response = await fetch(urls[i], { cache:'reload', integrity:integrity[file] || '' });
    if (!response.ok || response.redirected) throw Error('Unavailable offline file: ' + file);
    if (!file && !(await response.clone().text()).includes('data-sunwake-release="__VERSION__"'))
      throw Error('Offline page belongs to another release');
    return response;
  }));
  const cache = await caches.open(release);
  try {
    await Promise.all(responses.map((response,i) => cache.put(urls[i],response)));
  } catch (error) {
    await caches.delete(release);
    throw error;
  }
}
self.addEventListener('install', event => event.waitUntil(installRelease()));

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
