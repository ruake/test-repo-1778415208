const DATA_CACHE   = 'oi-data-v2'
const STATIC_CACHE = 'oi-static-v2'

self.addEventListener('fetch', e => {
  const url = new URL(e.request.url)

  if (url.pathname.startsWith('/data/')) {
    e.respondWith(caches.open(DATA_CACHE).then(async cache => {
      const cached = await cache.match(e.request)
      const fresh  = fetch(e.request).then(r => { cache.put(e.request, r.clone()); return r })
      return cached ?? fresh
    }))
    return
  }

  if (url.pathname.match(/\.(js|css|woff2|png|svg|webp)$/)) {
    e.respondWith(caches.match(e.request).then(c => c ?? fetch(e.request)))
    return
  }

  e.respondWith(fetch(e.request).catch(() => caches.match('/index.html')))
})

self.addEventListener('install', () => self.skipWaiting())
self.addEventListener('activate', e => e.waitUntil(self.clients.claim()))
