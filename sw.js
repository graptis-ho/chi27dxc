// Service worker: keeps CHImo working when the conference Wi-Fi doesn't.
//
// Network first, so a new version shows up on the next visit when you're online (files are revalidated, not taken
// from the browser's HTTP cache).
// If the network fails or takes longer than NETWORK_WAIT, the copy saved on this device is used instead.
// Everything the app needs, floor maps included, is saved when the app is first opened.
// Only files from this site are handled; nothing is sent anywhere.
const CACHE = 'chimo-v14'; // bump on every deploy that changes a file below, so the old copy is replaced as a whole
const NETWORK_WAIT = 3000; // ms

const CORE = [
  './', 'index.html', 'styles.css', 'app.js', 'icons.js', 'vendor/qrcode.js', 'manifest.webmanifest',
  'data/programme.json', 'data/topics.json', 'data/trends.json', 'data/room-positions.json',
  'assets/fonts/AtkinsonHyperlegibleNext-wght.woff2', 'assets/chi27-logo.png', 'assets/chi26-logo.webp',
  'assets/icon.svg', 'assets/icon-192.png', 'assets/icon-512.png', 'assets/icon-512-maskable.png', 'assets/apple-touch-icon.png',
];
// Saved when present, but the app works without them, so a missing one never stops the install.
const OPTIONAL = ['data/llm.json'];

// Same naming as localMap() in app.js: data/maps/<last part of the map URL, without extension>.webp
const mapFile = (url) => `data/maps/${String(url || '').replace(/\/+$/, '').split('/').pop().replace(/\.[^.]+$/, '')}.webp`;

self.addEventListener('install', (event) => {
  event.waitUntil((async () => {
    const cache = await caches.open(CACHE);
    // cache: 'reload' skips the browser's HTTP cache, so a new version never saves a few-minutes-old file.
    await cache.addAll(CORE.map((u) => new Request(u, { cache: 'reload' })));
    await Promise.all(OPTIONAL.map((u) => cache.add(new Request(u, { cache: 'reload' })).catch(() => {})));
    try { // floor maps: listed in the programme, so read it from the copy just saved
      const data = await (await cache.match('data/programme.json')).json();
      const maps = [...new Set((data.floors || []).filter((f) => f && f.map).map((f) => mapFile(f.map)))];
      await Promise.all(maps.map((m) => cache.add(m).catch(() => {})));
    } catch (e) { /* maps then get saved the first time they are opened */ }
    await self.skipWaiting();
  })());
});

self.addEventListener('activate', (event) => {
  event.waitUntil((async () => {
    // Only our own old copies: other apps on the same origin (e.g. other GitHub Pages projects) keep theirs.
    for (const key of await caches.keys()) if (key.startsWith('chimo-') && key !== CACHE) await caches.delete(key);
    await self.clients.claim();
  })());
});

// The app's own page: the folder the worker serves (e.g. /chi27dxc/) or its index.html, with any ?query.
// Other pages there (tools/mark-rooms.html, a map opened in a new tab) must never be saved as the app.
const isAppPage = (url) => {
  const p = new URL(url).pathname, root = new URL(self.registration.scope).pathname;
  return p === root || p === `${root}index.html`;
};

self.addEventListener('fetch', (event) => {
  const req = event.request;
  if (req.method !== 'GET' || new URL(req.url).origin !== self.location.origin) return;
  if (new URL(req.url).pathname.includes('/tools/')) return; // developer tools (tools/*.html) are never saved for offline use
  if (req.cache === 'only-if-cached' && req.mode !== 'same-origin') return; // a DevTools quirk that fetch() rejects
  const page = req.mode === 'navigate', appPage = page && isAppPage(req.url);
  // Files ask the server again (a cheap 304 when nothing changed) instead of trusting GitHub Pages' 10-minute
  // HTTP cache, so a new app.js isn't paired with an old styles.css from that cache. A page load is fetched as the
  // browser asked for it (a navigation request can't be rebuilt with other options).
  const fromNetwork = page ? fetch(req) : fetch(req, { cache: 'no-cache' });
  // Save what the network sends. waitUntil is called right away, so the save also finishes when the answer comes in
  // after the saved copy was already used.
  event.waitUntil(fromNetwork.then(async (res) => {
    if (!(res.ok && res.status === 200 && res.type === 'basic') || (page && !appPage)) return;
    const copy = res.clone(); // before the page starts reading the body
    // Every page load of the app (./, ./?demo=…) is the same index.html: one saved copy, not one per address.
    await (await caches.open(CACHE)).put(appPage ? 'index.html' : req, copy);
  }).catch(() => {}));
  event.respondWith(networkFirst(req, fromNetwork));
});

async function networkFirst(req, fromNetwork) {
  const timeout = new Promise((resolve) => setTimeout(resolve, NETWORK_WAIT, null));
  let res = null;
  try { res = await Promise.race([fromNetwork, timeout]); } catch (e) { /* offline: fall through to the saved copy */ }
  if (res && (res.ok || res.type === 'opaqueredirect')) return res; // a redirect is followed by the browser, not replaced
  const cache = await caches.open(CACHE);
  // Any page of the app is index.html (handshake links only differ after the #), but only when offline or when the
  // server fails (5xx): a real 404 online stays a 404.
  const saved = req.mode !== 'navigate' ? await cache.match(req, { ignoreSearch: true })
    : (!res || res.status >= 500) && (isAppPage(req.url) ? await cache.match('index.html') : await cache.match(req, { ignoreSearch: true }));
  if (saved) return saved; // also when the network answered with an error for a file we have
  return res || fromNetwork; // nothing saved: the network's answer, even an error, or wait for it after all
}
