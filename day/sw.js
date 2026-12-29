// The training app owns a different scope and cache. Keep its caches intact.
const cacheName = 'ritm-v1.1.0'
const scope = self.registration.scope
const assets = [
  'index.html','ritm.js','style.css','practice.js','practice.css','calendar.js','schedule.js',
  'glyphs.js','walktime.js','movement.js','ambience.js','sea.mp3','forest.mp3','rain.mp3',
  'manifest.webmanifest','ritm-180.png','ritm-512.png',
  'sun.webp','moon.webp','../onest-latin.woff2','../onest-cyrillic.woff2'
].map(path=>new URL(path,scope).href)
self.addEventListener('install',event=>event.waitUntil((async()=>{
  const cache=await caches.open(cacheName)
  await cache.addAll(assets.map(url=>new Request(url,{cache:'reload'})))
  await self.skipWaiting()
})()))
self.addEventListener('activate',event=>event.waitUntil((async()=>{
  const keys=await caches.keys()
  await Promise.all(keys.filter(k=>k!==cacheName && /^ritm-v[\d.]+$/.test(k)).map(k=>caches.delete(k)))
  await self.clients.claim()
})()))
self.addEventListener('fetch',event=>{
  const r=event.request
  if(r.method!=='GET')return
  const u=new URL(r.url)
  const target=r.mode==='navigate' && u.origin+u.pathname===scope ? scope+'index.html':r.url
  if(!assets.includes(target))return
  event.respondWith(caches.match(target,{cacheName}).then(hit=>hit||fetch(r)))
})
