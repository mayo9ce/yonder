// Lets Yonder open and save without a connection.
// Keeps a copy of the app on the phone; fetches the newest version whenever there's signal.
const CACHE = 'yonder-app';
const FILES = ['./', 'icon.png'];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(FILES.map(f => new Request(f, { cache: 'reload' })))).then(() => self.skipWaiting()));
});
self.addEventListener('activate', e => e.waitUntil(self.clients.claim()));

self.addEventListener('fetch', e => {
  const url = new URL(e.request.url);
  if (e.request.method !== 'GET' || !url.href.startsWith(self.registration.scope)) return;
  const key = e.request.mode === 'navigate' ? './' : e.request;
  e.respondWith((async () => {
    const cache = await caches.open(CACHE);
    const saved = await cache.match(key);
    // 'no-cache' asks the server whether there's a newer version, instead of trusting the browser's own copy
    const fresh = fetch(url.href, { cache: 'no-cache' }).then(r => {
      if (r.ok) cache.put(key, r.clone());
      return r;
    });
    if (!saved) return fresh;
    e.waitUntil(fresh.catch(() => {}));
    // Use the network if it answers quickly, otherwise the saved copy
    const slow = new Promise(r => setTimeout(() => r(saved.clone()), 2500));
    return Promise.race([fresh.then(r => r.ok ? r : saved.clone()).catch(() => saved.clone()), slow]);
  })());
});
