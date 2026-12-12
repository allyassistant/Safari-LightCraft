/* LightCraft — offline shell for the Safari / iOS package.
 *
 * The app keeps its photo library in the browser (OPFS / IndexedDB), so the
 * shell only has to make the program itself available offline. Everything here
 * is app-specific and prefixed, because allyassistant.github.io hosts several
 * of these builds on one origin.
 */

const VERSION = '0.22.0-1';
const CACHE_PREFIX = 'lightcraftapp-';
const CACHE = CACHE_PREFIX + VERSION;

/* The 40 MB wasm and the 16 MB Chinese font are downloaded by the page anyway;
 * it hands those bytes over (STORE_FILE) instead of install fetching them a
 * second time. */
const WASM = './lightcraft_web_bg.wasm';
const FONT = './lightcraft_zh_hans.otf';

const APP = [
  './',
  './index.html',
  './manifest.json',
  './icons/icon-192.png',
  './icons/icon-512.png',
  './icons/icon-maskable-512.png',
  './icons/apple-touch-icon.png',
  './icons/lightcraft-1024.png',
  './lightcraft_web.js',
  './worker.js',
  './snippets/eframe-d31a8450ea12dfc1/inline0.js',
];

const abs = (u) => new URL(u, self.location.href).href;

/* worker.js has no content hash: let it revalidate so an upgrade never pairs a
 * new module with a worker from the previous build. */
const NO_CACHE = /\/worker\.js$/;

/* Fill the cache. With force every file is refetched; without it only the
 * missing ones are, which repairs a cache that a failed download (or a host
 * mid-deploy) left incomplete. */
async function warm(force) {
  const cache = await caches.open(CACHE);
  const add = async (u) => {
    const url = abs(u);
    if (force && (url === abs(WASM) || url === abs(FONT))) return; // come from the page
    if (!force && (await cache.match(url))) return;
    await cache.add(new Request(url, { cache: force ? 'reload' : 'default' }));
  };
  await Promise.allSettled(APP.map(add));
}

self.addEventListener('install', (event) => {
  event.waitUntil((async () => {
    await warm(true);
    await self.skipWaiting();
  })());
});

self.addEventListener('activate', (event) => {
  event.waitUntil((async () => {
    const keys = await caches.keys();
    await Promise.all(
      keys
        .filter((k) => k.startsWith(CACHE_PREFIX) && k !== CACHE)
        .map((k) => caches.delete(k)),
    );
    await self.clients.claim();
  })());
});

self.addEventListener('fetch', (event) => {
  const req = event.request;
  if (req.method !== 'GET') return;

  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return;

  if (req.mode === 'navigate') {
    event.respondWith((async () => {
      try {
        const res = await fetch(req);
        const cache = await caches.open(CACHE);
        cache.put(abs('./index.html'), res.clone());
        return res;
      } catch {
        const cache = await caches.open(CACHE);
        return (
          (await cache.match(abs('./index.html'))) ||
          (await cache.match(abs('./'))) ||
          Response.error()
        );
      }
    })());
    return;
  }

  // Never let a cached worker.js go stale; everything else is cache-first.
  if (NO_CACHE.test(url.pathname)) {
    event.respondWith((async () => {
      const cache = await caches.open(CACHE);
      try {
        const res = await fetch(req);
        if (res.ok) cache.put(req, res.clone());
        return res;
      } catch {
        return (await cache.match(req)) || Response.error();
      }
    })());
    return;
  }

  event.respondWith((async () => {
    const cache = await caches.open(CACHE);
    const hit = await cache.match(req, { ignoreSearch: true });
    if (hit) return hit;
    try {
      const res = await fetch(req);
      if (res.ok) cache.put(req, res.clone());
      return res;
    } catch {
      return Response.error();
    }
  })());
});

self.addEventListener('message', (event) => {
  const data = event.data;
  if (data === 'SKIP_WAITING') self.skipWaiting();
  if (data === 'RECACHE') event.waitUntil(warm(false));
  if (data && data.type === 'STORE_FILE' && typeof data.url === 'string' && data.blob) {
    event.waitUntil((async () => {
      const cache = await caches.open(CACHE);
      if (await cache.match(data.url)) return;
      await cache.put(
        data.url,
        new Response(data.blob, {
          headers: {
            'Content-Type': 'application/octet-stream',
            'Content-Length': String(data.blob.size),
          },
        }),
      );
    })());
  }
});
