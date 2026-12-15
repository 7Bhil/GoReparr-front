const CACHE_NAME = 'goreparr-v1.0.3'
const PRIVATE_ROUTE_PREFIXES = [
  '/api/',
  '/dashboard',
  '/artisan-dashboard',
  '/artisans',
  '/go',
  '/moderation',
  '/service-client',
  '/finance',
  '/direction-financiere',
  '/dev',
  '/redaction',
  '/notifications',
  '/messages'
]
const CACHEABLE_EXTENSIONS = /\.(?:js|css|svg|png|jpe?g|webp|woff2?|ico|json)$/i
const STATIC_ASSETS = [
  '/',
  '/index.html',
  '/manifest.json',
  '/favicon.svg',
  '/icons/icon-192x192.png',
  '/icons/icon-512x512.png'
]

function isCacheablePublicRequest(requestUrl) {
  try {
    const parsed = new URL(requestUrl)
    if (parsed.origin !== self.location.origin) {
      return false
    }
    const pathname = parsed.pathname || '/'
    if (PRIVATE_ROUTE_PREFIXES.some((prefix) => pathname.startsWith(prefix))) {
      return false
    }
    return STATIC_ASSETS.includes(pathname) || CACHEABLE_EXTENSIONS.test(pathname) || pathname.startsWith('/assets/')
  } catch {
    return false
  }
}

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

  // API Requests & private portal routes: strictly Network only (never cache)
  if (!isCacheablePublicRequest(event.request.url)) {
    return
  }

  // Public static assets: Network first, cache only explicitly allowed public/static resources
  event.respondWith(
    fetch(event.request)
      .then((response) => {
        const cacheControl = (response.headers?.get('Cache-Control') || '').toLowerCase()
        if (
          response &&
          response.status === 200 &&
          response.type === 'basic' &&
          !cacheControl.includes('no-store') &&
          !cacheControl.includes('private')
        ) {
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

// ==========================================
// Web Push Notifications (Hors-Application / Écran Verrouillé)
// ==========================================
self.addEventListener('push', (event) => {
  let data = {
    title: 'GoRéparr Alerte',
    body: 'Nouvelle alerte disponible sur votre espace GoRéparr.',
    icon: '/icons/icon-192x192.png',
    badge: '/icons/icon-192x192.png',
    url: '/dashboard',
    action_title: 'Consulter mon espace'
  }

  try {
    if (event.data) {
      data = { ...data, ...event.data.json() }
    }
  } catch (err) {
    console.warn('[SW Push] Error parsing push data payload:', err)
  }

  const options = {
    body: data.body,
    icon: data.icon || '/icons/icon-192x192.png',
    badge: data.badge || '/icons/icon-192x192.png',
    vibrate: [200, 100, 200, 100, 300],
    tag: data.tag || 'goreparr-push-alert',
    renotify: true,
    requireInteraction: true,
    data: {
      url: data.url || '/dashboard'
    },
    actions: [
      { action: 'open', title: data.action_title || 'Consulter mon espace' },
      { action: 'close', title: 'Ignorer' }
    ]
  }

  event.waitUntil(
    Promise.all([
      self.registration.showNotification(data.title, options),
      self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then((windowClients) => {
        for (const client of windowClients) {
          client.postMessage({ type: 'GOREPARR_PUSH_RECEIVED', payload: data })
        }
      }),
      Promise.resolve().then(() => {
        if (typeof BroadcastChannel !== 'undefined') {
          const ch = new BroadcastChannel('goreparr-notifications')
          ch.postMessage({ type: 'GOREPARR_PUSH_RECEIVED', payload: data })
          ch.close()
        }
      }).catch(() => {})
    ])
  )
})

self.addEventListener('message', (event) => {
  if (event?.data?.type === 'GOREPARR_PURGE_CACHE') {
    event.waitUntil(
      caches.keys().then((names) => Promise.all(names.map((n) => caches.delete(n))))
    )
  }
})

// Notification Click Event (Ouvrir directement l'application sur l'espace cible)
self.addEventListener('notificationclick', (event) => {
  event.notification.close()

  if (event.action === 'close') {
    return
  }

  const targetUrl = event.notification.data?.url || '/dashboard'
  const fullUrl = new URL(targetUrl, self.location.origin).href

  event.waitUntil(
    clients.matchAll({ type: 'window', includeUncontrolled: true }).then((windowClients) => {
      for (const client of windowClients) {
        if (client.url.startsWith(self.location.origin) && 'focus' in client) {
          if (client.navigate) {
            return client.navigate(fullUrl).then(() => client.focus())
          }
          return client.focus()
        }
      }
      if (clients.openWindow) {
        return clients.openWindow(fullUrl)
      }
    })
  )
})
