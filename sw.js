/* Rodel Vergleich – Service Worker: offline, Updates im Hintergrund, PDFs per „Teilen“ */
const CACHE = 'rodelvergleich-20261211115611';
const FILES = ['./', './index.html', './config.js', './manifest.webmanifest', './icon-192.png', './icon-512.png', './icon-maskable-512.png', './apple-touch-icon.png'];
self.addEventListener('install', e => { e.waitUntil(caches.open(CACHE).then(c => Promise.all(FILES.map(f => c.add(f).catch(() => {})))).then(() => self.skipWaiting())); });
self.addEventListener('activate', e => { e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== CACHE && k !== 'share-inbox').map(k => caches.delete(k)))).then(() => self.clients.claim())); });
self.addEventListener('fetch', e => {
  const url = new URL(e.request.url);
  if (url.origin !== location.origin || url.pathname.includes('/admin/') || url.pathname.includes('/rest/') || url.pathname.includes('/auth/')) return;
  if (e.request.method === 'POST' && url.pathname.endsWith('/share')) {
    e.respondWith((async () => {
      const fd = await e.request.formData(); const files = fd.getAll('pdf'); const inbox = await caches.open('share-inbox');
      let i = 0; for (const f of files) { if (f && f.size) await inbox.put(`./inbox/${Date.now()}-${i++}?name=${encodeURIComponent(f.name || 'geteilt.pdf')}`, new Response(f)); }
      return Response.redirect('./?shared=' + i, 303);
    })());
    return;
  }
  if (e.request.method !== 'GET') return;
  const key = e.request.mode === 'navigate' ? './index.html' : e.request;
  // aus dem Speicher liefern, im Hintergrund aktualisieren
  e.respondWith(caches.open(CACHE).then(async c => {
    const hit = await c.match(key, { ignoreSearch: true });
    const net = fetch(e.request.mode === 'navigate' ? './index.html' : e.request).then(r => { if (r.ok) c.put(key, r.clone()); return r; }).catch(() => hit);
    return hit || net;
  }));
});
