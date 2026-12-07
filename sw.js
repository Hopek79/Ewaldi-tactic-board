const CACHE = 'ewaldi-pwa-2.1-beta.1';
const PREVIOUS_CACHE = 'ewaldi-pwa-2.0';
const FILES = ['index.html', 'manifest.webmanifest', 'icon-192.png', 'icon-512.png'];
const scope = self.registration.scope;
const indexUrl = new URL(FILES[0], scope).href;

self.addEventListener('install', event => {
  event.waitUntil((async () => {
    const requests = FILES.map(file => new Request(new URL(file, scope), {cache: 'reload'}));
    const responses = await Promise.all(requests.map(request => fetch(request)));
    if (responses.some(response => !response.ok)) throw new Error('PWA-Dateien sind unvollständig');
    // Keep 2.0 available if a Pages edge is still serving the previous HTML.
    const html = await responses[0].clone().text();
    if (!html.includes('<meta name="ewaldi-build" content="2.1-beta.1">')) {
      throw new Error('Die neue Startseite ist noch nicht verfügbar');
    }
    const cache = await caches.open(CACHE);
    await Promise.all(requests.map((request, i) => cache.put(request, responses[i])));
  })());
});

self.addEventListener('activate', event => {
  event.waitUntil((async () => {
    await caches.delete(PREVIOUS_CACHE);
    await self.clients.claim();
  })());
});

self.addEventListener('message', event => {
  if (event.data === 'SKIP_WAITING') event.waitUntil(self.skipWaiting());
});

self.addEventListener('fetch', event => {
  const request = event.request;
  if (request.method !== 'GET' || !request.url.startsWith(scope)) return;
  event.respondWith((async () => {
    const cache = await caches.open(CACHE);
    const url = new URL(request.url);
    const opensApp = request.mode === 'navigate' &&
      (url.pathname === new URL(scope).pathname || url.pathname === new URL(indexUrl).pathname);
    return (await cache.match(opensApp ? indexUrl : request)) || fetch(request);
  })());
});
