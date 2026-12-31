// No data or audio is cached here. The private site handles offline playback.
self.addEventListener('install', event => event.waitUntil(self.skipWaiting()));
self.addEventListener('activate', event => event.waitUntil(self.clients.claim()));
self.addEventListener('fetch', event => {
  const request = event.request;
  if (request.mode !== 'navigate' || request.method !== 'GET') return;
  const url = new URL(request.url);
  if (url.origin !== self.location.origin ||
      !['/peremotka/', '/peremotka/index.html'].includes(url.pathname)) return;
  event.respondWith(fetch(request).catch(() =>
    Response.redirect('https://peremotka-jl7k4nx8s.elydatry.chatgpt.site/', 302)));
});
