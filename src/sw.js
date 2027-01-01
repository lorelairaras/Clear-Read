/* Keeps the app usable offline. It stores only the app's own files, never a reader's documents. */
const APP = 'clearread-app-__CACHE_ID__';
const LAZY = 'clearread-lazy-__CACHE_ID__';
const FILES = __FILES__;

self.addEventListener('install', (event) => {
  event.waitUntil(caches.open(APP).then((cache) => cache.addAll(FILES.map((file) => new Request(file, { cache: 'reload' })))));
});
self.addEventListener('message', (event) => {
  if (event.data === 'activate') self.skipWaiting();
});
self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((names) => Promise.all(names.filter((name) => name.startsWith('clearread-') && name !== APP && name !== LAZY).map((name) => caches.delete(name)))).then(() => self.clients.claim()),
  );
});
self.addEventListener('fetch', (event) => {
  const { request } = event;
  const url = new URL(request.url);
  if (request.method !== 'GET' || url.origin !== self.location.origin || !url.href.startsWith(self.registration.scope)) return;
  if (request.mode === 'navigate') {
    // Page and scripts come from the same saved version, so they always match.
    event.respondWith(caches.open(APP).then(async (cache) => (await cache.match('./')) ?? fetch(request)));
    return;
  }
  event.respondWith(
    (async () => {
      // Some servers add "Vary: Origin", which would hide saved scripts and fonts. These files are the same for everyone.
      const same = { ignoreVary: true };
      const saved = (await (await caches.open(APP)).match(request, same)) ?? (await (await caches.open(LAZY)).match(request, same));
      if (saved) return saved;
      const response = await fetch(request);
      if (response.ok && response.type === 'basic') {
        const copy = response.clone();
        event.waitUntil(caches.open(LAZY).then((cache) => cache.put(request, copy)).catch(() => undefined));
      }
      return response;
    })(),
  );
});
