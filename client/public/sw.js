// client/public/sw.js
const DATA_CACHE   = 'oi-data-v2'
const STATIC_CACHE = 'oi-static-v2'

self.addEventListener('fetch', e => {
  const url = new URL(e.request.url)

  // Data files: cache-first, background update
  if (url.pathname.startsWith('/data/')) {
    e.respondWith(caches.open(DATA_CACHE).then(async cache => {
      const cached = await cache.match(e.request)
      const fresh  = fetch(e.request).then(r => { cache.put(e.request, r.clone()); return r })
      return cached ?? fresh
    }))
    return
  }

  // Static assets: cache-first
  if (url.pathname.match(/\.(js|css|woff2|png|svg|webp)$/)) {
    e.respondWith(caches.match(e.request).then(c => c ?? fetch(e.request)))
    return
  }

  // HTML: network-first, fallback to index.html
  e.respondWith(fetch(e.request).catch(() => caches.match('/index.html')))
})
