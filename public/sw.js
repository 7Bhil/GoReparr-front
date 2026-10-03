const CACHE_NAME = 'goreparr-v1.0.1'
const STATIC_ASSETS = [
  '/',
  '/index.html',
  '/manifest.json',
  '/favicon.svg',
  '/icons/icon-192x192.png',
  '/icons/icon-512x512.png'
]

// Install Event
self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => {
      console.log('[GoRéparr Service Worker] Caching app shell & static assets...')
      return cache.addAll(STATIC_ASSETS).catch((err) => {
        console.warn('[SW Install Warning]', err)
      })
    }).then(() => self.skipWaiting())
  )
})

// Activate Event
self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((cacheNames) => {
      return Promise.all(
        cacheNames.map((cache) => {
          if (cache !== CACHE_NAME) {
            console.log('[GoRéparr Service Worker] Purging old cache:', cache)
            return caches.delete(cache)
          }
        })
      )
    }).then(() => self.clients.claim())
  )
})

// Fetch Event - Network first with Cache fallback for navigation, Network only for API
self.addEventListener('fetch', (event) => {
  // Skip non-GET requests or chrome-extension requests
  if (event.request.method !== 'GET' || !event.request.url.startsWith('http')) {
    return
  }

  // API Requests: Network only / direct fetch
  if (event.request.url.includes('/api/v1/')) {
    return
  }

  // Assets (JS/CSS chunks): Try network first, if fail try cache, do not block app
  event.respondWith(
    fetch(event.request)
      .then((response) => {
        if (response && response.status === 200) {
          const responseClone = response.clone()
          caches.open(CACHE_NAME).then((cache) => {
            cache.put(event.request, responseClone)
          }).catch(() => {})
        }
        return response
      })
      .catch(async () => {
        const cachedResponse = await caches.match(event.request)
        if (cachedResponse) {
          return cachedResponse
        }
        if (event.request.headers.get('accept')?.includes('text/html')) {
          const fallback = await caches.match('/') || await caches.match('/index.html')
          if (fallback) return fallback
        }
        return new Response('Network error occurred', { status: 503, statusText: 'Service Unavailable' })
      })
  )
})
