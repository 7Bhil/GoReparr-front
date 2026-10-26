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

// ==========================================
// 🔔 Web Push Notifications (Hors-Application / Écran Verrouillé)
// ==========================================
self.addEventListener('push', (event) => {
  let data = {
    title: '🔔 GoRéparr Alerte',
    body: 'Nouvelle alerte de mission disponible.',
    icon: '/icons/icon-192x192.png',
    badge: '/icons/icon-192x192.png',
    url: '/artisans/requests'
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
    data: {
      url: data.url || '/artisans/requests'
    },
    actions: [
      { action: 'open', title: 'Voir la mission' },
      { action: 'close', title: 'Ignorer' }
    ]
  }

  event.waitUntil(
    self.registration.showNotification(data.title, options)
  )
})

// Notification Click Event (Ouvrir directement l'application sur la mission)
self.addEventListener('notificationclick', (event) => {
  event.notification.close()

  if (event.action === 'close') {
    return
  }

  const targetUrl = event.notification.data?.url || '/artisans/requests'

  event.waitUntil(
    clients.matchAll({ type: 'window', includeUncontrolled: true }).then((windowClients) => {
      for (const client of windowClients) {
        if (client.url.includes(self.location.origin) && 'focus' in client) {
          client.navigate(targetUrl)
          return client.focus()
        }
      }
      if (clients.openWindow) {
        return clients.openWindow(targetUrl)
      }
    })
  )
})
