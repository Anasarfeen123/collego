// Keeps a copy of whatever you've opened, so Collego still works with no signal. The network always wins when there is one.
const NAME = 'collego-3', PHOTOS = 'collego-photos-1';
self.addEventListener('install', (e) => { e.waitUntil(caches.open(NAME).then((c) => c.addAll(['./', 'jee-main/', 'jee-advanced/', 'viteee/', 'kcet/', 'comedk/', 'mht-cet/', 'neet/', 'style.css', 'app.js', 'engine.js', 'exams.js', 'results.js', 'check.js', 'config.js', 'icons.svg', 'icon.svg', 'fonts/bricolage.woff2', 'data/start.json', 'data/colleges.json'])).then(() => self.skipWaiting())); });
self.addEventListener('activate', (e) => { e.waitUntil(caches.keys().then((all) => Promise.all(all.filter((k) => k.startsWith('collego-') && k !== NAME && k !== PHOTOS).map((k) => caches.delete(k)))).then(() => self.clients.claim())); });
self.addEventListener('fetch', (e) => {
  const url = new URL(e.request.url);
  // Never touch sign-in: its code comes back in the address.
  if (e.request.method !== 'GET' || url.origin !== location.origin || url.search) return;
  const keep = (name, r) => { if (r.ok) { const copy = r.clone(); e.waitUntil(caches.open(name).then((c) => c.put(e.request, copy))); } return r; };
  if (/\/(photos|logos)\//.test(url.pathname)) e.respondWith(caches.match(e.request).then((hit) => hit || fetch(e.request).then((r) => keep(PHOTOS, r))));
  else e.respondWith(fetch(e.request).then((r) => keep(NAME, r)).catch(async () => (await caches.match(e.request)) || (e.request.mode === 'navigate' && (await caches.match(new URL('./', location).href))) || Response.error()));
});
