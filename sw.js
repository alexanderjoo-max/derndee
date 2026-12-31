// Keeps the app opening on a weak signal. Pages: network first, saved copy if offline. Built files: saved copy first, since their names change with their contents.
const CACHE = 'derndee-v1';
const BASE = new URL('./', self.location).pathname;
self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', (e) => e.waitUntil(caches.keys().then((ks) => Promise.all(ks.filter((k) => k.startsWith('derndee-') && k !== CACHE).map((k) => caches.delete(k)))).then(() => self.clients.claim())));
const keep = async (req, res) => { if (res.ok && res.type === 'basic') { const c = await caches.open(CACHE); await c.put(req, res.clone()); } return res; };
self.addEventListener('fetch', (e) => {
  const url = new URL(e.request.url);
  if (e.request.method !== 'GET' || url.origin !== location.origin || !url.pathname.startsWith(BASE)) return;
  const saved = () => caches.match(e.request, { ignoreSearch: e.request.mode === 'navigate' });
  if (url.pathname.includes('/_astro/')) e.respondWith(saved().then((r) => r || fetch(e.request).then((x) => keep(e.request, x))));
  else e.respondWith(fetch(e.request).then((x) => keep(e.request, x)).catch(async () => (await saved()) || Response.error()));
});
