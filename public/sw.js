const CACHE_NAME = 'goreparr-static-v2'

// Liste explicite et stricte des ressources publiques statiques pré-cachées
const STATIC_ASSETS = [
  '/index.html',
  '/manifest.json',
  '/favicon.svg',
  '/favicon.ico',
  '/favicon-32x32.png',
  '/favicon.png',
  '/apple-touch-icon.png',
  '/icons/icon-192x192.png',
  '/icons/icon-512x512.png',
  '/LOGO8.png',
  '/logo9.png'
]

const STATIC_ASSETS_SET = new Set(STATIC_ASSETS)

// Routes SPA privées : jamais mises en cache, jamais servies depuis un cache périmé/partagé
const PRIVATE_ROUTE_PREFIXES = [
  '/dashboard',
  '/artisans',
  '/artisan-dashboard',
  '/go',
  '/moderation',
  '/service-client',
  '/finance',
  '/direction-financiere',
  '/grossiste',
  '/tracking',
  '/dev',
  '/redaction',
  '/commande',
  '/commandes',
  '/factures'
]

// Préfixes API & authentification : strictement réseau uniquement
const BYPASS_PATH_PREFIXES = ['/api/', '/sanctum/', '/oauth/']

// Préfixes d'assets statiques publics autorisés en cache runtime
const CACHEABLE_ASSET_PREFIXES = ['/assets/', '/icons/', '/motifs/']
const CACHEABLE_ASSET_EXTENSIONS = /\.(?:js|mjs|css|svg|png|jpe?g|webp|avif|ico|woff2?|ttf|json)$/i

function isPrivateRoute(pathname) {
  return PRIVATE_ROUTE_PREFIXES.some(
    (prefix) => pathname === prefix || pathname.startsWith(`${prefix}/`)
  )
}

function isBypassPath(pathname) {
  return BYPASS_PATH_PREFIXES.some((prefix) => pathname.startsWith(prefix))
}

function isCacheablePublicAsset(pathname) {
  if (isPrivateRoute(pathname) || isBypassPath(pathname)) {
    return false
  }
  if (STATIC_ASSETS_SET.has(pathname)) {
    return pathname !== '/index.html'
  }
  return (
    CACHEABLE_ASSET_PREFIXES.some((prefix) => pathname.startsWith(prefix)) &&
    CACHEABLE_ASSET_EXTENSIONS.test(pathname)
  )
}

function isResponseCacheable(response) {
  if (!response || response.status !== 200) return false
  if (response.type && response.type !== 'basic') return false

  const cacheControl = (response.headers?.get?.('cache-control') || '').toLowerCase()
  if (
    cacheControl.includes('no-store') ||
    cacheControl.includes('private') ||
    cacheControl.includes('no-cache')
  ) {
    return false
  }

  if (response.headers?.get?.('set-cookie')) {
    return false
  }

  return true
}

function purgeAllCaches() {
  return caches.keys().then((cacheNames) =>
    Promise.all(cacheNames.map((name) => caches.delete(name)))
  )
}

// Après une purge de sécurité, on restaure uniquement le pré-cache public statique
// afin que le fallback hors-ligne (/index.html) reste fonctionnel.
function purgeAndRestoreStaticPrecache() {
  return purgeAllCaches().then(() =>
    caches.open(CACHE_NAME).then((cache) =>
      cache.addAll(STATIC_ASSETS).catch((err) => {
        console.warn('[SW Purge Restore Warning]', err)
      })
    )
  )
}

// Install Event : pré-cache uniquement la liste explicite des assets publics statiques
self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => {
      return cache.addAll(STATIC_ASSETS).catch((err) => {
        console.warn('[SW Install Warning]', err)
      })
    }).then(() => self.skipWaiting())
  )
})

// Activate Event : purge tous les anciens caches
self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((cacheNames) => {
      return Promise.all(
        cacheNames.map((cache) => {
          if (cache !== CACHE_NAME) {
            return caches.delete(cache)
          }
          return Promise.resolve(false)
        })
      )
    }).then(() => self.clients.claim())
  )
})

// Message Event : purge complète du cache après déconnexion ou expiration 401
self.addEventListener('message', (event) => {
  const msgType = event?.data?.type
  if (msgType === 'GOREPARR_PURGE_CACHE' || msgType === 'GOREPARR_LOGOUT') {
    event.waitUntil(
      purgeAndRestoreStaticPrecache().then(() => {
        if (event.ports && event.ports[0]) {
          event.ports[0].postMessage({ purged: true })
        }
      })
    )
  }
})

// Fetch Event : stratégie restrictive par liste blanche uniquement
self.addEventListener('fetch', (event) => {
  const { request } = event

  // Ignorer les requêtes non-GET ou hors HTTP(S)
  if (request.method !== 'GET' || !request.url.startsWith('http')) {
    return
  }

  let url
  try {
    url = new URL(request.url)
  } catch {
    return
  }

  // Ne jamais intercepter ni mettre en cache les requêtes cross-origin
  if (url.origin !== self.location.origin) {
    return
  }

  // Ne jamais intercepter ni mettre en cache les requêtes portant un en-tête Authorization
  if (request.headers?.has?.('authorization')) {
    return
  }

  // API / Sanctum / OAuth : réseau uniquement
  if (isBypassPath(url.pathname)) {
    return
  }

  // Routes SPA privées : réseau uniquement (aucune mise en cache ni fallback caché)
  if (isPrivateRoute(url.pathname)) {
    return
  }

  // Navigation HTML sur routes publiques uniquement : network-first avec fallback shell statique hors-ligne
  const isNavigation =
    request.mode === 'navigate' ||
    (request.headers?.get?.('accept') || '').includes('text/html')

  if (isNavigation) {
    event.respondWith(
      fetch(request).catch(async () => {
        const fallback = await caches.match('/index.html')
        if (fallback) return fallback
        return new Response('Hors ligne', { status: 503, statusText: 'Service Unavailable' })
      })
    )
    return
  }

  // Assets publics statiques explicitement autorisés uniquement
  if (!isCacheablePublicAsset(url.pathname)) {
    return
  }

  event.respondWith(
    fetch(request)
      .then((response) => {
        if (isResponseCacheable(response)) {
          const responseClone = response.clone()
          caches.open(CACHE_NAME).then((cache) => {
            cache.put(request, responseClone)
          }).catch(() => {})
        }
        return response
      })
      .catch(async () => {
        const cachedResponse = await caches.match(request)
        if (cachedResponse) {
          return cachedResponse
        }
        return new Response('Resource unavailable offline', {
          status: 503,
          statusText: 'Service Unavailable'
        })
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
      })
    ])
  )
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
