// Cache the complete Persian site on first visit, including the offline Divan.
const CACHE = 'jadoo-v2';
const appFiles = [
  './', 'index.html', 'icon.svg', 'manifest.webmanifest', 'css/style.css',
  ...['hero', 'gallery', 'stories', 'legends', 'mystic'].map(k => 'assets/' + k + '.webp'),
  ...['vazirmatn', 'amiri', 'amiri-bold'].map(k => 'assets/' + k + '.woff2'),
  'js/app.js', 'js/core.js', 'js/api.js', 'js/account.js', 'js/admin.js', 'js/data/hafez.json',
  ...['daily','tarot','names','dreams','iching','runes'].map(k => 'js/data/' + k + '.js'),
  ...['decide','iran','west','east','africa','love','nordic','birth','magic','tricks','stories'].map(k => 'js/tools/' + k + '.js')
];
const urls = new Set(appFiles.map(file => new URL(file, self.registration.scope).href));
self.addEventListener('install', event => event.waitUntil((async () => {
  const cache = await caches.open(CACHE);
  await cache.addAll(appFiles);
  await self.skipWaiting();
})()));
self.addEventListener('activate', event => event.waitUntil((async () => {
  await caches.delete('jadoo-v1');
  await self.clients.claim();
})()));
self.addEventListener('fetch', event => {
  const url = new URL(event.request.url);
  url.search = '';
  url.hash = '';
  if (event.request.method !== 'GET' || !urls.has(url.href)) return;
  event.respondWith((async () => {
    const cache = await caches.open(CACHE);
    try {
      const response = await fetch(event.request);
      if (response.ok) await cache.put(url.href, response.clone()).catch(() => {});
      return response;
    } catch {
      return (await cache.match(url.href)) || Response.error();
    }
  })());
});
