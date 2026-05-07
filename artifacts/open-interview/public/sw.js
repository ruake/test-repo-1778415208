const CACHE_VERSION = 'v3'
const DATA_CACHE   = `oi-data-${CACHE_VERSION}`
const STATIC_CACHE = `oi-static-${CACHE_VERSION}`
const ALL_CACHES   = [DATA_CACHE, STATIC_CACHE]
const DATA_CACHE_MAX_AGE = 24 * 60 * 60 * 1000 // 24 hours in ms

// Cache response with timestamp header for expiration tracking
async function cacheWithTimestamp(cache, request, response) {
  if (!response.ok) return response
  const cloned = response.clone()
  const buffer = await cloned.arrayBuffer()
  const cachedResponse = new Response(buffer, {
    status: response.status,
    statusText: response.statusText,
    headers: {
      ...Object.fromEntries(response.headers.entries()),
      'sw-cache-timestamp': Date.now().toString()
    }
  })
  await cache.put(request, cachedResponse)
  return response
}

// Check if cached response is stale (> 24h old)
function isCachedResponseStale(response) {
  if (!response) return true
  const timestamp = response.headers.get('sw-cache-timestamp')
  if (!timestamp) return true
  return (Date.now() - parseInt(timestamp, 10)) > DATA_CACHE_MAX_AGE
}

self.addEventListener('install', e => {
  e.waitUntil(self.skipWaiting())
})

// Remove expired entries from DATA_CACHE
async function cleanupExpiredDataCache() {
  const cache = await caches.open(DATA_CACHE)
  const requests = await cache.keys()
  const deletePromises = requests.map(async request => {
    const response = await cache.match(request)
    if (isCachedResponseStale(response)) {
      return cache.delete(request)
    }
  })
  await Promise.all(deletePromises)
}

self.addEventListener('activate', e => {
  e.waitUntil(
    Promise.all([
      self.clients.claim(),
      caches.keys().then(keys =>
        Promise.all(
          keys.filter(k => k.startsWith('oi-') && !ALL_CACHES.includes(k))
            .map(k => caches.delete(k))
        )
      ),
      cleanupExpiredDataCache()
    ])
  )
})

self.addEventListener('message', e => {
  if (e.data && e.data.type === 'SKIP_WAITING') {
    self.skipWaiting()
  }
})

self.addEventListener('fetch', e => {
  const url = new URL(e.request.url)

  // API / data requests: stale-while-revalidate with expiration
  if (url.pathname.startsWith('/data/') || url.pathname.startsWith('/api/')) {
    e.respondWith(
      caches.open(DATA_CACHE).then(async cache => {
        const cached = await cache.match(e.request)
        const isStale = isCachedResponseStale(cached)

        // If stale, fetch fresh data even if cache exists
        if (isStale && cached) {
          try {
            const res = await fetch(e.request)
            if (res.ok) {
              cacheWithTimestamp(cache, e.request, res.clone())
            }
            return res
          } catch {
            return cached
          }
        }

        const fetchPromise = fetch(e.request).then(async res => {
          if (res.ok) {
            cacheWithTimestamp(cache, e.request, res.clone())
          }
          return res
        }).catch(() => cached)
        return cached ?? fetchPromise
      })
    )
    return
  }

  // Static assets (js, css, fonts, images): stale-while-revalidate
  if (url.pathname.match(/\.(js|css|woff2?|woff|ttf|eot|png|svg|webp|jpg|jpeg|gif|ico)$/)) {
    e.respondWith(
      caches.open(STATIC_CACHE).then(async cache => {
        const cached = await cache.match(e.request)
        const fetchPromise = fetch(e.request).then(async res => {
          if (res.ok) {
            cache.put(e.request, res.clone())
          }
          return res
        }).catch(() => cached)
        return cached ?? fetchPromise
      })
    )
    return
  }

  // Navigation requests: network-first, fallback to offline page
  if (e.request.mode === 'navigate') {
    e.respondWith(
      fetch(e.request).catch(() => caches.match('/index.html'))
    )
    return
  }

  // Default: network first
  e.respondWith(fetch(e.request).catch(() => caches.match('/index.html')))
})
