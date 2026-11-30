// Service worker: keeps CHImo working when the conference Wi-Fi doesn't.
//
// Network first, so a new version (or a teammate's local change) shows up straight away when you're online.
// If the network fails or takes longer than NETWORK_WAIT, the copy saved on this device is used instead.
// Everything the app needs, floor maps included, is saved when the app is first opened.
// Only files from this site are handled; nothing is sent anywhere.
const CACHE = 'chimo-v1';
const NETWORK_WAIT = 3000; // ms

const CORE = [
  './', 'index.html', 'styles.css', 'app.js', 'vendor/qrcode.js', 'manifest.webmanifest',
  'data/programme.json', 'data/topics.json', 'data/trends.json', 'data/room-positions.json',
  'assets/fonts/AtkinsonHyperlegibleNext-wght.woff2', 'assets/chi27-logo.png', 'assets/chi26-logo.webp',
  'assets/icon.svg', 'assets/icon-192.png', 'assets/icon-512.png', 'assets/apple-touch-icon.png',
];

// Same naming as localMap() in app.js: data/maps/<last part of the map URL, without extension>.webp
const mapFile = (url) => `data/maps/${String(url || '').replace(/\/+$/, '').split('/').pop().replace(/\.[^.]+$/, '')}.webp`;

self.addEventListener('install', (event) => {
  event.waitUntil((async () => {
    const cache = await caches.open(CACHE);
    await cache.addAll(CORE);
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
    for (const key of await caches.keys()) if (key !== CACHE) await caches.delete(key);
    await self.clients.claim();
  })());
});

self.addEventListener('fetch', (event) => {
  const req = event.request;
  if (req.method !== 'GET' || new URL(req.url).origin !== self.location.origin) return;
  event.respondWith(networkFirst(req));
});

async function networkFirst(req) {
  const cache = await caches.open(CACHE);
  const fromNetwork = fetch(req).then((res) => {
    if (res.ok && res.type === 'basic') cache.put(req, res.clone());
    return res;
  });
  fromNetwork.catch(() => {}); // a late failure after the saved copy was used is fine
  const timeout = new Promise((resolve) => setTimeout(resolve, NETWORK_WAIT, null));
  try {
    const res = await Promise.race([fromNetwork, timeout]);
    if (res) return res;
  } catch (e) { /* offline: fall through to the saved copy */ }
  // Any page of the app is index.html (handshake links only differ after the #).
  const saved = await cache.match(req, { ignoreSearch: true }) || (req.mode === 'navigate' && await cache.match('index.html'));
  if (saved) return saved;
  return fromNetwork; // nothing saved yet: wait for the network after all
}
