import { describe, it, expect, vi, beforeEach } from 'vitest'
import fs from 'node:fs'
import path from 'node:path'
import { shouldRegisterServiceWorker, registerServiceWorker } from '@/services/pwa'

function loadServiceWorkerHarness() {
  const swSource = fs.readFileSync(path.resolve(process.cwd(), 'public/sw.js'), 'utf8')
  const listeners = {}
  const cacheStore = new Map()

  const createCache = (cacheName) => {
    if (!cacheStore.has(cacheName)) {
      cacheStore.set(cacheName, new Map())
    }
    const entries = cacheStore.get(cacheName)
    return {
      add: vi.fn(async (u) => {
        entries.set(u, new Response(`cached:${u}`, { status: 200 }))
      }),
      addAll: vi.fn(async (urls) => {
        for (const u of urls) {
          entries.set(u, new Response(`cached:${u}`, { status: 200 }))
        }
      }),
      put: vi.fn(async (req, res) => {
        const key = typeof req === 'string' ? req : new URL(req.url).pathname
        entries.set(key, res)
      }),
      match: vi.fn(async (req) => {
        const key = typeof req === 'string' ? req : new URL(req.url).pathname
        return entries.get(key)
      })
    }
  }

  const cachesMock = {
    open: vi.fn(async (name) => createCache(name)),
    keys: vi.fn(async () => Array.from(cacheStore.keys())),
    delete: vi.fn(async (name) => cacheStore.delete(name)),
    match: vi.fn(async (req) => {
      const key = typeof req === 'string' ? req : new URL(req.url).pathname
      for (const entries of cacheStore.values()) {
        if (entries.has(key)) return entries.get(key)
      }
      return undefined
    })
  }

  const fetchMock = vi.fn()
  const selfMock = {
    location: { origin: 'https://goreparr.com' },
    addEventListener: (type, fn) => {
      listeners[type] = fn
    },
    skipWaiting: vi.fn().mockResolvedValue(undefined),
    clients: {
      claim: vi.fn().mockResolvedValue(undefined),
      matchAll: vi.fn().mockResolvedValue([])
    },
    registration: {
      showNotification: vi.fn().mockResolvedValue(undefined)
    }
  }

  const runner = new Function('self', 'caches', 'fetch', 'clients', swSource)
  runner(selfMock, cachesMock, fetchMock, selfMock.clients)

  return { listeners, cacheStore, cachesMock, fetchMock, selfMock }
}

function makeRequest(url, { method = 'GET', headers = {}, mode = 'cors' } = {}) {
  const headerMap = new Headers(headers)
  return {
    url,
    method,
    mode,
    headers: headerMap
  }
}

describe('PWA Registration & Service Worker Cache Policy', () => {
  beforeEach(() => {
    vi.restoreAllMocks()
  })

  it('n\'enregistre pas le service worker en développement sans activation explicite', () => {
    expect(shouldRegisterServiceWorker({ PROD: false })).toBe(false)
    expect(shouldRegisterServiceWorker({ PROD: false, VITE_ENABLE_SW: 'false' })).toBe(false)
    expect(shouldRegisterServiceWorker({ PROD: true })).toBe(true)
    expect(shouldRegisterServiceWorker({ PROD: false, VITE_ENABLE_SW: 'true' })).toBe(true)

    const registerMock = vi.fn().mockResolvedValue({ scope: '/' })
    const addEventListenerMock = vi.fn()
    const registered = registerServiceWorker({
      env: { PROD: false },
      nav: { serviceWorker: { register: registerMock } },
      win: { addEventListener: addEventListenerMock }
    })

    expect(registered).toBe(false)
    expect(addEventListenerMock).not.toHaveBeenCalled()
    expect(registerMock).not.toHaveBeenCalled()
  })

  it('enregistre immédiatement le Service Worker si la page est déjà chargée', () => {
    const registerMock = vi.fn().mockResolvedValue({ scope: '/' })
    const addEventListenerMock = vi.fn()
    const registered = registerServiceWorker({
      env: { PROD: true },
      nav: { serviceWorker: { register: registerMock } },
      win: {
        document: { readyState: 'complete' },
        addEventListener: addEventListenerMock
      }
    })

    expect(registered).toBe(true)
    expect(addEventListenerMock).not.toHaveBeenCalled()
    expect(registerMock).toHaveBeenCalledWith('/sw.js', { updateViaCache: 'none' })
  })

  it('ne met jamais en cache les routes privées SPA ni les appels API ou requêtes authentifiées', async () => {
    const { listeners, cacheStore } = loadServiceWorkerHarness()

    const privatePaths = [
      'https://goreparr.com/dashboard',
      'https://goreparr.com/dashboard/orders',
      'https://goreparr.com/go/payments',
      'https://goreparr.com/dev',
      'https://goreparr.com/finance/tresorerie',
      'https://goreparr.com/moderation/artisans',
      'https://goreparr.com/service-client/complaints',
      'https://goreparr.com/artisans/earnings',
      'https://goreparr.com/redaction',
      'https://goreparr.com/api/v1/orders',
      'https://goreparr.com/sanctum/csrf-cookie',
      'https://api.goreparr.com/api/v1/auth/me'
    ]

    for (const url of privatePaths) {
      const respondWith = vi.fn()
      listeners.fetch({
        request: makeRequest(url, { mode: 'navigate', headers: { accept: 'text/html' } }),
        respondWith
      })
      expect(respondWith).not.toHaveBeenCalled()
    }

    // Requête portant un en-tête Authorization ne doit jamais être interceptée
    const authRespondWith = vi.fn()
    listeners.fetch({
      request: makeRequest('https://goreparr.com/assets/app.js', {
        headers: { Authorization: 'Bearer secret-token' }
      }),
      respondWith: authRespondWith
    })
    expect(authRespondWith).not.toHaveBeenCalled()
    expect(cacheStore.size).toBe(0)
  })

  it('met en cache uniquement les assets publics statiques autorisés et respecte Cache-Control: no-store', async () => {
    const { listeners, cacheStore, fetchMock } = loadServiceWorkerHarness()

    // 1. Asset public statique autorisé -> mis en cache
    fetchMock.mockResolvedValueOnce({
      status: 200,
      type: 'basic',
      headers: new Headers({ 'cache-control': 'public, max-age=31536000' }),
      clone() { return this }
    })

    let pendingResponse
    listeners.fetch({
      request: makeRequest('https://goreparr.com/assets/index-abc123.js'),
      respondWith: (p) => { pendingResponse = p }
    })
    await pendingResponse
    await new Promise((r) => setTimeout(r, 0))

    expect(cacheStore.get('goreparr-static-v2')?.has('/assets/index-abc123.js')).toBe(true)

    // 2. Réponse avec Cache-Control: no-store -> JAMAIS mise en cache
    fetchMock.mockResolvedValueOnce({
      status: 200,
      type: 'basic',
      headers: new Headers({ 'cache-control': 'no-store, private' }),
      clone() { return this }
    })

    let noStoreResponse
    listeners.fetch({
      request: makeRequest('https://goreparr.com/assets/sensitive-chunk.js'),
      respondWith: (p) => { noStoreResponse = p }
    })
    await noStoreResponse
    await new Promise((r) => setTimeout(r, 0))

    expect(cacheStore.get('goreparr-static-v2')?.has('/assets/sensitive-chunk.js')).toBe(false)
  })

  it('purge les caches de données puis restaure le pré-cache statique sur GOREPARR_PURGE_CACHE', async () => {
    const { listeners, cacheStore, cachesMock, fetchMock } = loadServiceWorkerHarness()

    // Pré-remplir le cache via install
    let installWait
    listeners.install({ waitUntil: (p) => { installWait = p } })
    await installWait
    await cachesMock.open('legacy-runtime-cache')
    cacheStore.get('legacy-runtime-cache').set('/legacy', new Response('x'))
    expect(cacheStore.size).toBe(2)

    // Envoyer le message de purge déconnexion
    let purgeWait
    const replyPort = { postMessage: vi.fn() }
    listeners.message({
      data: { type: 'GOREPARR_PURGE_CACHE' },
      ports: [replyPort],
      waitUntil: (p) => { purgeWait = p }
    })
    await purgeWait

    expect(cacheStore.has('legacy-runtime-cache')).toBe(false)
    expect(cacheStore.get('goreparr-static-v2')?.has('/index.html')).toBe(true)
    expect(replyPort.postMessage).toHaveBeenCalledWith({ purged: true })

    // Le fallback hors-ligne doit toujours fonctionner après la purge
    fetchMock.mockRejectedValueOnce(new Error('offline'))
    let pendingResponse
    listeners.fetch({
      request: makeRequest('https://goreparr.com/annuaire', {
        mode: 'navigate',
        headers: { accept: 'text/html' }
      }),
      respondWith: (p) => { pendingResponse = p }
    })
    const fallback = await pendingResponse
    expect(fallback.status).toBe(200)
  })
})
