import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import fs from 'node:fs'
import path from 'node:path'
import {
  api,
  clearApiCache,
  getCachedResponse,
  getCachedEtag,
  getCacheEntryMeta,
  getToken,
  setToken,
  removeToken,
} from '@/services/api'

function jsonResponse(data, { status = 200, etag = null, headers = {} } = {}) {
  const headerMap = new Headers(headers)
  if (etag) headerMap.set('ETag', etag)
  return {
    ok: status >= 200 && status < 300,
    status,
    headers: headerMap,
    json: vi.fn(() => Promise.resolve(data)),
  }
}

describe('Cache client api.js — comportement ciblé', () => {
  const origFetch = globalThis.fetch

  beforeEach(() => {
    vi.restoreAllMocks()
    localStorage.clear()
    sessionStorage.clear()
    clearApiCache()
    setToken('token-cache-test-user-a')
  })

  afterEach(() => {
    globalThis.fetch = origFetch
    vi.restoreAllMocks()
    clearApiCache()
    localStorage.clear()
  })

  it('sert le cache GET pendant staleTime puis refait un appel réseau après expiration', async () => {
    let now = 1_000_000
    vi.spyOn(Date, 'now').mockImplementation(() => now)

    let call = 0
    globalThis.fetch = vi.fn(async () => {
      call += 1
      return jsonResponse({ data: [{ id: call }] })
    })

    const first = await api.get('/orders', { staleTimeMs: 15000 })
    expect(first.data[0].id).toBe(1)
    expect(globalThis.fetch).toHaveBeenCalledTimes(1)

    now += 10_000
    const cached = await api.get('/orders', { staleTimeMs: 15000 })
    expect(cached.data[0].id).toBe(1)
    expect(globalThis.fetch).toHaveBeenCalledTimes(1)

    now += 6_000 // > staleTime (15s)
    const refreshed = await api.get('/orders', { staleTimeMs: 15000 })
    expect(refreshed.data[0].id).toBe(2)
    expect(globalThis.fetch).toHaveBeenCalledTimes(2)
    expect(getCacheEntryMeta('/orders').ageMs).toBe(0)

    // Sans staleTime, le cache n'est pas utilisé pour servir la réponse
    const forced = await api.get('/orders', { staleTimeMs: 0 })
    expect(forced.data[0].id).toBe(3)
    expect(globalThis.fetch).toHaveBeenCalledTimes(3)
  })

  it('déduplique les requêtes GET concurrentes en cours (un seul fetch réseau)', async () => {
    let resolveFetch
    globalThis.fetch = vi.fn(
      () =>
        new Promise((resolve) => {
          resolveFetch = resolve
        })
    )

    const p1 = api.get('/orders')
    const p2 = api.get('/orders')
    const p3 = api.get('/orders')

    expect(globalThis.fetch).toHaveBeenCalledTimes(1)

    resolveFetch(jsonResponse({ data: [{ id: 77 }] }))
    const [r1, r2, r3] = await Promise.all([p1, p2, p3])

    expect(r1).toEqual(r2)
    expect(r2).toEqual(r3)
    expect(globalThis.fetch).toHaveBeenCalledTimes(1)
    expect(getCachedResponse('/orders')).toEqual({ data: [{ id: 77 }] })
  })

  it('envoie If-None-Match, accepte 304 et réutilise/met à jour le cache ETag', async () => {
    globalThis.fetch = vi
      .fn()
      .mockResolvedValueOnce(
        jsonResponse({ success: true, data: [{ id: 1, name: 'V1' }] }, { etag: '"etag-v1"' })
      )
      .mockResolvedValueOnce(jsonResponse(null, { status: 304, etag: '"etag-v1"' }))
      .mockResolvedValueOnce(
        jsonResponse({ success: true, data: [{ id: 1, name: 'V2' }] }, { etag: '"etag-v2"' })
      )

    const first = await api.get('/services')
    expect(first.data[0].name).toBe('V1')
    expect(getCachedEtag('/services')).toBe('"etag-v1"')

    const second = await api.get('/services', { staleTimeMs: 0 })
    expect(second.data[0].name).toBe('V1')
    expect(globalThis.fetch).toHaveBeenCalledTimes(2)
    expect(globalThis.fetch.mock.calls[1][1].headers['If-None-Match']).toBe('"etag-v1"')
    expect(getCachedEtag('/services')).toBe('"etag-v1"')

    const third = await api.get('/services', { staleTimeMs: 0 })
    expect(third.data[0].name).toBe('V2')
    expect(globalThis.fetch.mock.calls[2][1].headers['If-None-Match']).toBe('"etag-v1"')
    expect(getCachedEtag('/services')).toBe('"etag-v2"')
    expect(getCachedResponse('/services').data[0].name).toBe('V2')
  })

  it('invalide le cache après mutation POST/PATCH/DELETE et purge tout sur /auth/*', async () => {
    globalThis.fetch = vi.fn(async (url, init = {}) => {
      const method = (init.method || 'GET').toUpperCase()
      if (method === 'GET') {
        return jsonResponse({ data: [String(url)] })
      }
      return jsonResponse({ success: true })
    })

    await api.get('/orders')
    await api.get('/admin/stats')
    await api.get('/services')
    expect(getCachedResponse('/orders')).toBeDefined()
    expect(getCachedResponse('/admin/stats')).toBeDefined()
    expect(getCachedResponse('/services')).toBeDefined()

    await api.post('/orders', { service_id: 1 })
    expect(getCachedResponse('/orders')).toBeUndefined()
    expect(getCachedResponse('/admin/stats')).toBeUndefined()
    // Une collection sans lien n'est pas invalidée
    expect(getCachedResponse('/services')).toBeDefined()

    await api.get('/orders')
    await api.patch('/orders/12/status', { status: 'en_cours' })
    expect(getCachedResponse('/orders')).toBeUndefined()

    await api.get('/orders')
    await api.delete('/orders/12')
    expect(getCachedResponse('/orders')).toBeUndefined()

    await api.get('/services')
    expect(getCachedResponse('/services')).toBeDefined()
    await api.post('/auth/logout', {})
    expect(getCachedResponse('/services')).toBeUndefined()
    expect(getCachedResponse('/auth/logout')).toBeUndefined()
  })

  it('isole le cache par token/utilisateur et purge à la déconnexion', async () => {
    globalThis.fetch = vi.fn(async (url, init = {}) => {
      const auth = init.headers?.Authorization || ''
      if (auth.includes('token-user-a')) {
        return jsonResponse({ data: [{ owner: 'A' }] })
      }
      return jsonResponse({ data: [{ owner: 'B' }] })
    })

    setToken('token-user-a-alpha')
    const a1 = await api.get('/orders', { staleTimeMs: 30000 })
    expect(a1.data[0].owner).toBe('A')
    expect(globalThis.fetch).toHaveBeenCalledTimes(1)

    setToken('token-user-b-beta')
    const b1 = await api.get('/orders', { staleTimeMs: 30000 })
    expect(b1.data[0].owner).toBe('B')
    expect(globalThis.fetch).toHaveBeenCalledTimes(2)
    expect(globalThis.fetch.mock.calls[1][1].headers.Authorization).toBe('Bearer token-user-b-beta')

    // Retour au premier utilisateur : son cache est toujours isolé et valide
    setToken('token-user-a-alpha')
    const a2 = await api.get('/orders', { staleTimeMs: 30000 })
    expect(a2.data[0].owner).toBe('A')
    expect(globalThis.fetch).toHaveBeenCalledTimes(2)

    removeToken()
    expect(getCachedResponse('/orders')).toBeUndefined()
  })

  it('ne met jamais en cache les endpoints auth, sanctum et vérifications de paiement', async () => {
    const nonCacheable = [
      '/auth/me',
      '/auth/login',
      '/auth/register',
      '/auth/logout',
      '/auth/refresh',
      '/payments/saspay/verify/SAS-123',
      '/payments/kkiapay/verify',
      '/sanctum/csrf-cookie',
    ]

    let call = 0
    globalThis.fetch = vi.fn(async () => {
      call += 1
      return jsonResponse({ call })
    })

    for (const endpoint of nonCacheable) {
      const before = call
      const r1 = await api.get(endpoint, { staleTimeMs: 60000 })
      const r2 = await api.get(endpoint, { staleTimeMs: 60000 })
      expect(r1.call).toBe(before + 1)
      expect(r2.call).toBe(before + 2)
      expect(getCachedResponse(endpoint)).toBeUndefined()
      expect(getCachedEtag(endpoint)).toBeNull()
    }
    expect(call).toBe(nonCacheable.length * 2)
  })

  it('isole le cache entre deux tokens distincts partageant le même suffixe de 12 caractères', async () => {
    globalThis.fetch = vi.fn(async (url, init = {}) => {
      const auth = init.headers?.Authorization || ''
      return jsonResponse({ owner: auth.includes('user-a') ? 'A' : 'B' })
    })

    setToken('user-a|aaaaaaaaaaaaSHARED_LAST_12')
    const a = await api.get('/orders', { staleTimeMs: 60000 })
    expect(a.owner).toBe('A')

    setToken('user-b|bbbbbbbbbbbbSHARED_LAST_12')
    const b = await api.get('/orders', { staleTimeMs: 60000 })
    expect(b.owner).toBe('B')
    expect(globalThis.fetch).toHaveBeenCalledTimes(2)
  })
})

function loadServiceWorkerHarness() {
  const swSource = fs.readFileSync(path.resolve(process.cwd(), 'public/sw.js'), 'utf8')
  const listeners = {}
  const cacheStore = new Map()

  const createCache = (cacheName) => {
    if (!cacheStore.has(cacheName)) cacheStore.set(cacheName, new Map())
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
      }),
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
    }),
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
      matchAll: vi.fn().mockResolvedValue([]),
    },
    registration: {
      showNotification: vi.fn().mockResolvedValue(undefined),
    },
  }

  const runner = new Function('self', 'caches', 'fetch', 'clients', swSource)
  runner(selfMock, cachesMock, fetchMock, selfMock.clients)

  return { listeners, cacheStore, cachesMock, fetchMock, selfMock }
}

function makeRequest(url, { method = 'GET', headers = {}, mode = 'cors' } = {}) {
  return { url, method, mode, headers: new Headers(headers) }
}

describe('Service Worker sw.js — politique de cache ciblée', () => {
  beforeEach(() => {
    vi.restoreAllMocks()
  })

  it('bypass strict /api/, /sanctum/, /oauth/, routes privées, Authorization, cross-origin et non-GET', () => {
    const { listeners, cacheStore, fetchMock } = loadServiceWorkerHarness()

    const bypassUrls = [
      'https://goreparr.com/api/v1/services',
      'https://goreparr.com/api/v1/orders',
      'https://goreparr.com/sanctum/csrf-cookie',
      'https://goreparr.com/oauth/callback',
      'https://goreparr.com/dashboard',
      'https://goreparr.com/dashboard/orders',
      'https://goreparr.com/artisans/earnings',
      'https://goreparr.com/artisan-dashboard',
      'https://goreparr.com/go/services',
      'https://goreparr.com/moderation/orders',
      'https://goreparr.com/service-client/complaints',
      'https://goreparr.com/finance/tresorerie',
      'https://goreparr.com/dev',
      'https://goreparr.com/redaction',
      'https://goreparr.com/commande',
      'https://goreparr.com/commandes',
      'https://goreparr.com/factures',
      'https://cdn.goreparr.com/assets/app.js',
    ]

    for (const url of bypassUrls) {
      const respondWith = vi.fn()
      listeners.fetch({
        request: makeRequest(url, { mode: 'navigate', headers: { accept: 'text/html' } }),
        respondWith,
      })
      expect(respondWith, `bypass attendu pour ${url}`).not.toHaveBeenCalled()
    }

    const authRespondWith = vi.fn()
    listeners.fetch({
      request: makeRequest('https://goreparr.com/assets/app.js', {
        headers: { Authorization: 'Bearer top-secret' },
      }),
      respondWith: authRespondWith,
    })
    expect(authRespondWith).not.toHaveBeenCalled()

    const postRespondWith = vi.fn()
    listeners.fetch({
      request: makeRequest('https://goreparr.com/assets/app.js', { method: 'POST' }),
      respondWith: postRespondWith,
    })
    expect(postRespondWith).not.toHaveBeenCalled()

    // Hors liste blanche d'assets publics
    const otherRespondWith = vi.fn()
    listeners.fetch({
      request: makeRequest('https://goreparr.com/private-data.json'),
      respondWith: otherRespondWith,
    })
    expect(otherRespondWith).not.toHaveBeenCalled()

    expect(fetchMock).not.toHaveBeenCalled()
    expect(cacheStore.size).toBe(0)
  })

  it('navigation publique en network-first avec fallback /index.html hors-ligne, sans mettre la page en cache', async () => {
    const { listeners, cacheStore, fetchMock } = loadServiceWorkerHarness()

    let installWait
    listeners.install({ waitUntil: (p) => { installWait = p } })
    await installWait

    const onlineResponse = new Response('<html>online</html>', { status: 200 })
    fetchMock.mockResolvedValueOnce(onlineResponse)
    let onlinePromise
    listeners.fetch({
      request: makeRequest('https://goreparr.com/annuaire', {
        mode: 'navigate',
        headers: { accept: 'text/html' },
      }),
      respondWith: (p) => { onlinePromise = p },
    })
    const online = await onlinePromise
    expect(await online.text()).toContain('online')
    expect(cacheStore.get('goreparr-static-v2').has('/annuaire')).toBe(false)

    fetchMock.mockRejectedValueOnce(new Error('offline'))
    let offlinePromise
    listeners.fetch({
      request: makeRequest('https://goreparr.com/annuaire', {
        mode: 'navigate',
        headers: { accept: 'text/html' },
      }),
      respondWith: (p) => { offlinePromise = p },
    })
    const offline = await offlinePromise
    expect(await offline.text()).toBe('cached:/index.html')
  })

  it('ne met pas en cache les réponses no-store/private/no-cache, set-cookie, non-200 ou non-basic', async () => {
    const { listeners, cacheStore, fetchMock } = loadServiceWorkerHarness()

    const rejectedCases = [
      { headers: { 'cache-control': 'no-store' } },
      { headers: { 'cache-control': 'private, max-age=60' } },
      { headers: { 'cache-control': 'no-cache' } },
      { headers: { 'cache-control': 'public, max-age=3600', 'set-cookie': 'session=abc' } },
      { status: 404 },
      { type: 'opaque' },
      { status: 302 },
    ]

    let index = 0
    for (const testCase of rejectedCases) {
      index += 1
      const path = `/assets/rejected-${index}.js`
      const response = {
        status: testCase.status ?? 200,
        type: testCase.type ?? 'basic',
        headers: new Headers(testCase.headers || {}),
        clone() { return this },
      }
      fetchMock.mockResolvedValueOnce(response)
      let pending
      listeners.fetch({
        request: makeRequest(`https://goreparr.com${path}`),
        respondWith: (p) => { pending = p },
      })
      await pending
      await new Promise((r) => setTimeout(r, 0))
      expect(cacheStore.get('goreparr-static-v2')?.has(path) ?? false, `ne doit pas cacher ${path}`).toBe(false)
    }

    fetchMock.mockResolvedValueOnce({
      status: 200,
      type: 'basic',
      headers: new Headers({ 'cache-control': 'public, max-age=31536000' }),
      clone() { return this },
    })
    let allowed
    listeners.fetch({
      request: makeRequest('https://goreparr.com/assets/allowed.js'),
      respondWith: (p) => { allowed = p },
    })
    await allowed
    await new Promise((r) => setTimeout(r, 0))
    expect(cacheStore.get('goreparr-static-v2').has('/assets/allowed.js')).toBe(true)
  })

  it('purge tous les caches sur message GOREPARR_LOGOUT et ignore les autres messages', async () => {
    const { listeners, cacheStore, cachesMock } = loadServiceWorkerHarness()

    let installWait
    listeners.install({ waitUntil: (p) => { installWait = p } })
    await installWait
    await cachesMock.open('legacy-cache')
    cacheStore.get('legacy-cache').set('/legacy', new Response('x'))
    expect(cacheStore.size).toBe(2)

    const waitUntilSpy = vi.fn()
    listeners.message({ data: { type: 'SOME_OTHER_MESSAGE' }, waitUntil: waitUntilSpy })
    expect(waitUntilSpy).not.toHaveBeenCalled()
    expect(cacheStore.size).toBe(2)

    let purgeWait
    const replyPort = { postMessage: vi.fn() }
    listeners.message({
      data: { type: 'GOREPARR_LOGOUT' },
      ports: [replyPort],
      waitUntil: (p) => { purgeWait = p },
    })
    await purgeWait
    expect(cacheStore.has('legacy-cache')).toBe(false)
    expect(cacheStore.get('goreparr-static-v2')?.has('/index.html')).toBe(true)
    expect(replyPort.postMessage).toHaveBeenCalledWith({ purged: true })
  })

  it('activate supprime les anciens caches, conserve le cache courant et claim les clients', async () => {
    const { listeners, cacheStore, selfMock } = loadServiceWorkerHarness()
    cacheStore.set('old-v1', new Map([['/old', new Response('old')]]))
    cacheStore.set('goreparr-static-v2', new Map([['/index.html', new Response('current')]]))

    let activateWait
    listeners.activate({ waitUntil: (p) => { activateWait = p } })
    await activateWait

    expect(cacheStore.has('old-v1')).toBe(false)
    expect(cacheStore.has('goreparr-static-v2')).toBe(true)
    expect(selfMock.clients.claim).toHaveBeenCalledTimes(1)
  })

  it('bypass les routes privées réelles de l’application (ex. /direction-financiere)', () => {
    const { listeners, fetchMock } = loadServiceWorkerHarness()
    fetchMock.mockImplementation(async () => new Response('<html>ok</html>', { status: 200 }))

    const guardedRoutes = [
      '/direction-financiere',
      '/direction-financiere/tresorerie',
      '/grossiste',
      '/tracking/GR-2026-1234',
    ]

    for (const route of guardedRoutes) {
      const respondWith = vi.fn()
      listeners.fetch({
        request: makeRequest(`https://goreparr.com${route}`, {
          mode: 'navigate',
          headers: { accept: 'text/html' },
        }),
        respondWith,
      })
      expect(respondWith, `route privée non bypassée: ${route}`).not.toHaveBeenCalled()
    }
  })

  it('un 401 sur /auth/login ne purge ni le token ni le cache existant, contrairement à un 401 sur /orders', async () => {
    setToken('token-cache-test-user-a')
    let ordersGetCount = 0
    globalThis.fetch = vi.fn(async (url, init = {}) => {
      const target = String(url)
      if (target.endsWith('/orders') && (init.method || 'GET') === 'GET') {
        ordersGetCount += 1
        if (ordersGetCount === 1) {
          return jsonResponse({ data: [{ id: 1 }] })
        }
        return jsonResponse({ message: 'Session expirée' }, { status: 401 })
      }
      if (target.endsWith('/auth/login')) {
        return jsonResponse({ message: 'Identifiants invalides' }, { status: 401 })
      }
      return jsonResponse({ message: 'Session expirée' }, { status: 401 })
    })

    await api.get('/orders')
    expect(getCachedResponse('/orders')).toBeDefined()

    await expect(api.post('/auth/login', { login: 'a', password: 'bad' })).rejects.toMatchObject({ status: 401 })
    expect(getToken()).toBe('token-cache-test-user-a')
    expect(getCachedResponse('/orders')).toBeDefined()

    await expect(api.get('/orders', { staleTimeMs: 0 })).rejects.toMatchObject({ status: 401 })
    expect(getToken()).toBeNull()
    expect(getCachedResponse('/orders')).toBeUndefined()
  })

  it('n’envoie pas Content-Type JSON sur les GET mais le conserve sur les mutations JSON', async () => {
    globalThis.fetch = vi.fn(async () => jsonResponse({ success: true }))

    await api.get('/orders')
    const getInit = globalThis.fetch.mock.calls[0][1]
    expect(getInit.headers['Content-Type']).toBeUndefined()
    expect(getInit.headers['Accept']).toBe('application/json')

    await api.post('/orders', { service_id: 1 })
    const postInit = globalThis.fetch.mock.calls[1][1]
    expect(postInit.headers['Content-Type']).toBe('application/json')
  })

  it('ne stocke pas la réponse en vol d’un utilisateur A sous le token de l’utilisateur B', async () => {
    let resolveFetch
    globalThis.fetch = vi.fn(
      () =>
        new Promise((resolve) => {
          resolveFetch = resolve
        })
    )

    setToken('token-user-a')
    const pending = api.get('/orders', { staleTimeMs: 30000 })

    setToken('token-user-b')
    resolveFetch(jsonResponse({ data: [{ owner: 'A', secret: 'commande-privee' }] }))
    await pending

    expect(getCachedResponse('/orders')).toBeUndefined()
  })
})
