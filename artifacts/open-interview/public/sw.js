const CACHE_VERSION = 'v5'
const DATA_CACHE   = `oi-data-${CACHE_VERSION}`
const STATIC_CACHE = `oi-static-${CACHE_VERSION}`
const APP_SHELL    = `oi-app-shell-${CACHE_VERSION}`
const ALL_CACHES   = [DATA_CACHE, STATIC_CACHE, APP_SHELL]
const DATA_CACHE_MAX_AGE = 24 * 60 * 60 * 1000

// Derive base path from the SW registration scope at runtime.
// On GitHub Pages at /repo-name/ this is '/repo-name/'.
// Locally and at a custom domain root this is '/'.
const SCOPE        = self.registration.scope          // e.g. 'https://host/repo/'
const SCOPE_ORIGIN = new URL(SCOPE).origin            // e.g. 'https://host'
const BASE_PATH    = new URL(SCOPE).pathname          // e.g. '/repo/' or '/'

// Data files to precache on install (relative to scope)
const DATA_FILES = [
  'data/meta/channels.json',
  'data/meta/certifications.json',
  'data/questions/all.json',
  'data/flashcards/all.json',
  'data/learning-paths.json',
  'data/pipeline-manifest.json',
]

// App shell files to precache for offline fallback (relative to scope)
const APP_SHELL_FILES = ['./', 'index.html']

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

function isCachedResponseStale(response) {
  if (!response) return true
  const timestamp = response.headers.get('sw-cache-timestamp')
  if (!timestamp) return true
  return (Date.now() - parseInt(timestamp, 10)) > DATA_CACHE_MAX_AGE
}

self.addEventListener('install', e => {
  e.waitUntil(
    Promise.all([
      caches.open(APP_SHELL).then(cache =>
        cache.addAll(APP_SHELL_FILES.map(f => new URL(f, SCOPE).href))
      ),
      caches.open(DATA_CACHE).then(async cache => {
        await Promise.allSettled(
          DATA_FILES.map(async f => {
            const url = new URL(f, SCOPE).href
            try {
              const res = await fetch(url)
              if (res.ok) await cacheWithTimestamp(cache, new Request(url), res)
            } catch { /* ignore precache failures */ }
          })
        )
      }),
    ]).then(() => self.skipWaiting())
  )
})

async function cleanupExpiredDataCache() {
  const cache = await caches.open(DATA_CACHE)
  const requests = await cache.keys()
  await Promise.all(
    requests.map(async request => {
      const response = await cache.match(request)
      if (isCachedResponseStale(response)) await cache.delete(request)
    })
  )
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
  if (e.data && e.data.type === 'SKIP_WAITING') self.skipWaiting()
})

self.addEventListener('fetch', e => {
  const url = new URL(e.request.url)

  // Only handle same-origin requests within this SW's scope
  if (url.origin !== SCOPE_ORIGIN) return

  const path = url.pathname

  // Data files: stale-while-revalidate with 24h expiry
  if (path.startsWith(BASE_PATH + 'data/')) {
    e.respondWith(
      (async () => {
        const cache = await caches.open(DATA_CACHE)
        const cached = await cache.match(e.request)
        const isStale = isCachedResponseStale(cached)

        if (isStale || !cached) {
          try {
            const res = await fetch(e.request)
            if (res.ok) await cacheWithTimestamp(cache, e.request, res.clone())
            return res
          } catch {
            if (cached) return cached
            throw new Error('No cached data and network failed')
          }
        }

        // Return fresh cache; revalidate in background
        fetch(e.request).then(async res => {
          if (res.ok) await cacheWithTimestamp(cache, e.request, res.clone())
        }).catch(() => {})

        return cached
      })()
    )
    return
  }

  // Static assets: cache-first with background revalidation
  if (path.match(/\.(js|css|woff2?|woff|ttf|eot|png|svg|webp|jpg|jpeg|gif|ico)$/)) {
    e.respondWith(
      (async () => {
        const cache = await caches.open(STATIC_CACHE)
        const cached = await cache.match(e.request)

        if (cached) {
          fetch(e.request).then(async res => {
            if (res.ok) await cache.put(e.request, res.clone())
          }).catch(() => {})
          return cached
        }

        const res = await fetch(e.request)
        if (res.ok) await cache.put(e.request, res.clone())
        return res
      })()
    )
    return
  }

  // Navigation: network-first, fall back to cached index.html for SPA routing
  if (e.request.mode === 'navigate') {
    e.respondWith(
      fetch(e.request).catch(() =>
        caches.match(new URL('index.html', SCOPE).href)
      )
    )
    return
  }

  // Default: network first
  e.respondWith(
    fetch(e.request).catch(() =>
      caches.match(new URL('index.html', SCOPE).href)
    )
  )
})
