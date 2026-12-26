// Keeps a copy of whatever you've opened, so Collego still works with no signal. Pages always come from the network when there is one. Files with a release number in their address never change, so those come straight from the copy.
const NAME = 'collego-7', PHOTOS = 'collego-photos-1';
self.addEventListener('install', (e) => { e.waitUntil(caches.open(NAME).then((c) => c.addAll(['./', 'jee-main/', 'jee-advanced/', 'viteee/', 'kcet/', 'comedk/', 'mht-cet/', 'tnea/', 'keam/', 'wbjee/', 'neet/', 'style.css', 'app.js', 'upi.js', 'engine.js', 'exams.js', 'results.js', 'check.js', 'config.js', 'usage.js', 'card.js', 'home.js', 'branches.js', 'sources.js', 'names.js', 'proper.js', 'seat.js', 'lang.js', 'theme.js', 'icons.svg', 'icon.svg', 'fonts/bricolage.woff2', 'data/start.json', 'data/colleges.json'])).then(() => self.skipWaiting())); });
self.addEventListener('activate', (e) => { e.waitUntil(caches.keys().then((all) => Promise.all(all.filter((k) => k.startsWith('collego-') && k !== NAME && k !== PHOTOS).map((k) => caches.delete(k)))).then(() => self.clients.claim())); });
self.addEventListener('fetch', (e) => {
  const url = new URL(e.request.url);
  // Never touch sign-in: its code comes back in the address.
  if (e.request.method !== 'GET' || url.origin !== location.origin || (url.search && !/^\?v=\w+$/.test(url.search))) return;
  const path = url.origin + url.pathname, photo = /\/(photos|logos)\//.test(url.pathname);
  /** Keeps a copy, in place of the one from an older release. Photos are capped, so the site can't fill a phone. */
  const keep = (name, key, r) => { if (r.ok) { const copy = r.clone(); e.waitUntil(caches.open(name).then(async (c) => { const old = await c.keys(path, { ignoreSearch: true }); await c.put(key, copy); await Promise.all(old.filter((k) => k.url !== key).map((k) => c.delete(k))); if (photo) { const all = await c.keys(); await Promise.all(all.slice(0, Math.max(0, all.length - 300)).map((k) => c.delete(k))); } }).catch(() => { /* the phone is full, and the page works without a copy */ })); } return r; };
  if (photo) e.respondWith(caches.match(path).then((hit) => hit || fetch(e.request).then((r) => keep(PHOTOS, path, r))));
  else if (url.search) e.respondWith(caches.match(url.href).then((hit) => hit || fetch(e.request).then((r) => keep(NAME, url.href, r)).catch(async () => (await caches.match(path, { ignoreSearch: true })) || Response.error())));
  else e.respondWith(fetch(e.request).then((r) => keep(NAME, path, r)).catch(async () => (await caches.match(path, { ignoreSearch: true })) || (e.request.mode === 'navigate' && (await caches.match(new URL('./', location).href))) || Response.error()));
});
