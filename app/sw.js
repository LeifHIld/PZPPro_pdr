// Офлайн: оболочка и данные — сначала сеть (чтобы новая база подтягивалась), кэш как запасной вариант.
// Картинки вопросов — из кэша; после установки докачиваются все в фоне.
const CACHE = 'pdr-v2';
const IMG_CACHE = 'pdr-img-v1';
const SHELL = ['./', 'index.html', 'style.css', 'core.js', 'app.js', 'manifest.webmanifest', 'icon.svg', 'data/questions.json', 'data/checklist.json'];

async function cacheAllImages() {
  try {
    const db = await (await fetch('data/questions.json', { cache: 'no-cache' })).json();
    const c = await caches.open(IMG_CACHE);
    const have = new Set((await c.keys()).map(r => new URL(r.url).pathname));
    const urls = [...new Set(db.questions.filter(q => q.image).map(q => new URL(q.image, self.registration.scope).href))]
      .filter(u => !have.has(new URL(u).pathname));
    for (let i = 0; i < urls.length; i += 8) {
      await Promise.all(urls.slice(i, i + 8).map(u => fetch(u).then(r => r.ok && c.put(u, r)).catch(() => {})));
    }
  } catch (e) { /* без сети — докачаем при следующем запуске */ }
}

self.addEventListener('install', e => e.waitUntil(caches.open(CACHE).then(c => c.addAll(SHELL)).then(() => self.skipWaiting())));
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== CACHE && k !== IMG_CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim()));
  cacheAllImages();
});
self.addEventListener('message', e => { if (e.data === 'cache-images') e.waitUntil(cacheAllImages()); });

self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET') return;
  const url = new URL(e.request.url);
  if (url.origin === location.origin && url.pathname.includes('/data/img/')) {
    e.respondWith(caches.open(IMG_CACHE).then(c => c.match(e.request).then(hit => hit || fetch(e.request).then(r => { if (r.ok) c.put(e.request, r.clone()); return r; }))));
    return;
  }
  e.respondWith(
    fetch(e.request).then(r => {
      if (r.ok && url.origin === location.origin) { const copy = r.clone(); caches.open(CACHE).then(c => c.put(e.request, copy)); }
      return r;
    }).catch(() => caches.match(e.request).then(r => r || caches.match('index.html')))
  );
});
