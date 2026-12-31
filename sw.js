// Bump together with the asset links in index.html and VERSION in app.js.
const VERSION = '2.0.0';
const CACHE = 'max-training-v' + VERSION;
const SCOPE = self.registration.scope;
const code = [
  'style.css', 'icons.js', 'plan.js', 'history.js', 'awards.js',
  'tools.js', 'workout.js', 'progress.js', 'app.js'
];
const media = [
  'manifest.webmanifest', 'icon-180.png', 'icon-512.png', 'dumbbell.webp',
  'onest-cyrillic.woff2', 'onest-latin.woff2', 'unbounded-latin.woff2'
];
const versioned = name => name + '?v=' + VERSION;
const index = SCOPE + versioned('index.html');
const assets = new Map();
for (const name of [...code, ...media]) {
  const url = SCOPE + versioned(name);
  assets.set(url, url);
  if (media.includes(name)) assets.set(SCOPE + name, url);
}

async function fetchIndex() {
  const response = await fetch(index, { cache: 'reload' });
  const html = await response.clone().text();
  // During a Pages deployment an edge may still have the previous HTML.
  if (!response.ok || response.redirected || !code.every(name => html.includes(versioned(name) + '"'))) {
    throw new Error('Incomplete training app release ' + VERSION);
  }
  return response;
}

self.addEventListener('install', event => {
  event.waitUntil((async () => {
    const page = await fetchIndex();
    const cache = await caches.open(CACHE);
    await cache.addAll([...new Set(assets.values())].map(url => new Request(url, { cache: 'reload' })));
    await cache.put(index, page);
    await self.skipWaiting();
  })());
});

self.addEventListener('activate', event => {
  event.waitUntil((async () => {
    await self.clients.claim();
    const old = (await caches.keys()).filter(key => key !== CACHE &&
      (key === 'training-v1.0.0' || key === 'training-v1.1.0' || /^max-training-v\d+\.\d+\.\d+$/.test(key)));
    await Promise.all(old.map(key => caches.delete(key)));
  })());
});

self.addEventListener('fetch', event => {
  const request = event.request;
  if (request.method !== 'GET' || !request.url.startsWith(SCOPE)) return;
  // These apps have their own entry points and offline behavior.
  if (/^\/(?:day|peremotka)(?:\/|$)/.test(new URL(request.url).pathname)) return;
  // Pin HTML and assets to one installed release. The browser independently
  // checks sw.js on navigation, and settings can force a registration update.
  if (request.mode === 'navigate') {
    event.respondWith(caches.match(index, { cacheName: CACHE }).then(page => page || fetchIndex()));
    return;
  }
  const key = assets.get(request.url);
  if (key) event.respondWith(caches.match(key, { cacheName: CACHE }).then(hit => hit || fetch(key)));
});
