const BASE_URL = import.meta.env.VITE_API_BASE_URL || 'http://localhost:8001/api/v1'
export const AUTH_MODE = (import.meta.env.VITE_AUTH_MODE || 'token').toLowerCase()

export const getBackendOrigin = () => BASE_URL.replace(/\/api(\/v\d+)?\/?$/i, '')
export const SANCTUM_CSRF_ENDPOINT = `${getBackendOrigin()}/sanctum/csrf-cookie`

export async function fetchSanctumCsrfCookie() {
  if (typeof fetch !== 'function') return false
  const res = await fetch(SANCTUM_CSRF_ENDPOINT, {
    method: 'GET',
    credentials: 'include',
    headers: {
      Accept: 'application/json',
      'X-Requested-With': 'XMLHttpRequest'
    }
  })
  return res.ok
}

export const DEFAULT_TIMEOUT_MS = 15000
export const BASE_BACKOFF_MS = 500
export const MAX_BACKOFF_MS = 8000
export const DEFAULT_STALE_TIME_MS = 15000
export const MAX_CACHE_AGE_MS = 5 * 60 * 1000
const MAX_CACHE_ENTRIES = 200
const AUTH_RESPONSE_DOES_NOT_EXPIRE_SESSION = new Set(['/auth/login', '/auth/register', '/auth/refresh'])

const IDEMPOTENT_METHODS = new Set(['GET', 'HEAD', 'OPTIONS'])
const MUTATING_METHODS = new Set(['POST', 'PUT', 'PATCH', 'DELETE'])
const RETRYABLE_STATUS_CODES = new Set([408, 429, 502, 503, 504])
const NON_CACHEABLE_PREFIXES = [
  '/auth/me',
  '/auth/login',
  '/auth/register',
  '/auth/logout',
  '/auth/refresh',
  '/payments/saspay/verify',
  '/payments/kkiapay/verify',
  '/sanctum/csrf-cookie',
]

const responseCache = new Map()
const inflightRequests = new Map()
const cacheListeners = new Set()
let cacheEpoch = 0

function getAuthCacheScope() {
  if (AUTH_MODE === 'cookie') return 'cookie'
  try {
    const token = localStorage.getItem('goreparr_token')
    // Use the full token so distinct users with a shared suffix never share cache entries.
    return token ? `tok:${token}` : 'anon'
  } catch {
    return 'anon'
  }
}

function buildCacheKeyForScope(scope, endpoint) {
  return `${scope}::${endpoint}`
}

function buildCacheKey(endpoint) {
  return buildCacheKeyForScope(getAuthCacheScope(), endpoint)
}

function isCacheableEndpoint(endpoint = '') {
  const normalized = String(endpoint || '')
  return !NON_CACHEABLE_PREFIXES.some((prefix) => normalized.startsWith(prefix))
}

function notifyCacheListeners(event) {
  cacheListeners.forEach((listener) => {
    try {
      listener(event)
    } catch {
      // Ignorer erreurs listener isolées
    }
  })
}

function touchCacheEntry(key, entry) {
  // Map conserve l'ordre d'insertion : replacer la clé en fin la marque comme récemment utilisée (LRU).
  responseCache.delete(key)
  responseCache.set(key, entry)
}

export function getCachedResponse(endpoint, { maxAgeMs = MAX_CACHE_AGE_MS } = {}) {
  if (!isCacheableEndpoint(endpoint)) return undefined
  const key = buildCacheKey(endpoint)
  const entry = responseCache.get(key)
  if (!entry) return undefined
  if (Date.now() - entry.updatedAt > maxAgeMs) {
    // Keep the entry so its ETag can still be used for conditional revalidation.
    return undefined
  }
  touchCacheEntry(key, entry)
  return entry.data
}

export function getCacheEntryMeta(endpoint, { maxAgeMs = MAX_CACHE_AGE_MS } = {}) {
  if (!isCacheableEndpoint(endpoint)) return null
  const entry = responseCache.get(buildCacheKey(endpoint))
  if (!entry) return null
  const ageMs = Date.now() - entry.updatedAt
  return { updatedAt: entry.updatedAt, ageMs, expired: ageMs > maxAgeMs }
}

function storeCacheEntry(key, endpoint, data, etag) {
  if (responseCache.has(key)) {
    responseCache.delete(key)
  }
  while (responseCache.size >= MAX_CACHE_ENTRIES) {
    const oldestKey = responseCache.keys().next().value
    if (oldestKey === undefined) break
    responseCache.delete(oldestKey)
  }
  responseCache.set(key, { data, updatedAt: Date.now(), etag: etag ?? null })
  notifyCacheListeners({ type: 'updated', endpoint, data })
}

export function setCachedResponse(endpoint, data, etag = undefined) {
  if (!isCacheableEndpoint(endpoint)) return
  const key = buildCacheKey(endpoint)
  const prev = responseCache.get(key)
  storeCacheEntry(key, endpoint, data, etag === undefined ? (prev?.etag ?? null) : etag)
}

export function getCachedEtag(endpoint) {
  if (!isCacheableEndpoint(endpoint)) return null
  return responseCache.get(buildCacheKey(endpoint))?.etag || null
}

export function subscribeApiCache(listener) {
  cacheListeners.add(listener)
  return () => cacheListeners.delete(listener)
}

export function clearApiCache() {
  cacheEpoch += 1
  responseCache.clear()
  inflightRequests.clear()
  notifyCacheListeners({ type: 'cleared' })
}

export function invalidateApiCache(prefixes = null) {
  if (prefixes === null || prefixes === undefined) {
    clearApiCache()
    return
  }
  const list = Array.isArray(prefixes) ? prefixes : [prefixes]
  if (list.length === 0) return
  for (const key of Array.from(responseCache.keys())) {
    const sepIdx = key.indexOf('::')
    const endpoint = sepIdx >= 0 ? key.slice(sepIdx + 2) : key
    if (list.some((prefix) => endpoint.startsWith(prefix))) {
      responseCache.delete(key)
    }
  }
  notifyCacheListeners({ type: 'invalidated', prefixes: list })
}

function invalidateCacheForMutation(endpoint = '') {
  const normalized = String(endpoint || '').split('?')[0]
  if (!normalized || normalized.startsWith('/auth/')) {
    clearApiCache()
    return
  }
  const segments = normalized.split('/').filter(Boolean)
  const rootPrefix = segments.length > 0 ? `/${segments[0]}` : normalized
  const prefixes = new Set([rootPrefix, '/admin/stats', '/admin/activities'])
  if (rootPrefix === '/orders' || normalized.includes('/orders')) {
    prefixes.add('/orders')
    prefixes.add('/admin/orders')
    prefixes.add('/artisan/profile')
  }
  if (rootPrefix === '/admin' || normalized.includes('/artisans')) {
    prefixes.add('/admin/artisans')
    prefixes.add('/admin/orders')
    prefixes.add('/admin/users')
    prefixes.add('/orders/available-artisans')
  }
  if (rootPrefix === '/artisan') {
    prefixes.add('/artisan/profile')
    prefixes.add('/artisan/earnings')
  }
  if (
    rootPrefix === '/admin' &&
    (normalized.startsWith('/admin/services') || normalized.startsWith('/admin/trades'))
  ) {
    prefixes.add('/services')
    prefixes.add('/trades')
  }
  invalidateApiCache(Array.from(prefixes))
}

function wrapPromiseWithAbort(sharedPromise, signal) {
  if (!signal) return sharedPromise
  if (signal.aborted) {
    const abortErr = new DOMException('La requête a été annulée.', 'AbortError')
    abortErr.isAborted = true
    return Promise.reject(abortErr)
  }
  return new Promise((resolve, reject) => {
    const onAbort = () => {
      const abortErr = new DOMException('La requête a été annulée.', 'AbortError')
      abortErr.isAborted = true
      reject(abortErr)
    }
    signal.addEventListener('abort', onAbort, { once: true })
    sharedPromise.then(
      (val) => {
        signal.removeEventListener('abort', onAbort)
        resolve(val)
      },
      (err) => {
        signal.removeEventListener('abort', onAbort)
        reject(err)
      }
    )
  })
}

export const isIdempotentMethod = (method = 'GET') =>
  IDEMPOTENT_METHODS.has(String(method || 'GET').toUpperCase())

export const getCsrfTokenFromCookie = () => {
  if (typeof document === 'undefined' || !document.cookie) return null
  const match = document.cookie
    .split('; ')
    .find((row) => row.startsWith('XSRF-TOKEN='))
  if (!match) return null
  try {
    return decodeURIComponent(match.split('=').slice(1).join('='))
  } catch {
    return null
  }
}

export const getToken = () => {
  if (AUTH_MODE === 'cookie') return null
  try {
    return localStorage.getItem('goreparr_token')
  } catch {
    return null
  }
}

export const setToken = (token) => {
  if (AUTH_MODE === 'cookie' || !token) return
  try {
    localStorage.setItem('goreparr_token', token)
  } catch {
    // Ignorer si storage indisponible
  }
}

export const removeToken = () => {
  try {
    localStorage.removeItem('goreparr_token')
    // Nettoyage des anciennes clés locales (ne jamais utiliser comme source d'autorisation)
    localStorage.removeItem('goreparr_user')
    localStorage.removeItem('goreparr_admin_login_at')
  } catch {
    // Ignorer si storage indisponible
  }
  clearApiCache()
}

export function calculateBackoffDelay(attempt, retryAfterHeader = null, baseDelayMs = BASE_BACKOFF_MS) {
  if (retryAfterHeader) {
    const seconds = Number(retryAfterHeader)
    if (Number.isFinite(seconds) && seconds > 0) {
      return Math.min(seconds * 1000, MAX_BACKOFF_MS)
    }
  }
  const exponential = baseDelayMs * Math.pow(2, attempt)
  const jitter = Math.floor(Math.random() * Math.min(250, Math.max(1, baseDelayMs * 0.5)))
  return Math.min(exponential + jitter, MAX_BACKOFF_MS)
}

function sleepWithAbort(delayMs, signal) {
  return new Promise((resolve, reject) => {
    if (signal?.aborted) {
      const abortErr = new DOMException('La requête a été annulée.', 'AbortError')
      abortErr.isAborted = true
      reject(abortErr)
      return
    }

    const onAbort = () => {
      clearTimeout(timer)
      const abortErr = new DOMException('La requête a été annulée.', 'AbortError')
      abortErr.isAborted = true
      reject(abortErr)
    }

    const timer = setTimeout(() => {
      if (signal) {
        signal.removeEventListener('abort', onAbort)
      }
      resolve()
    }, delayMs)

    if (signal) {
      signal.addEventListener('abort', onAbort, { once: true })
    }
  })
}

async function request(endpoint, options = {}, explicitRetries) {
  const {
    timeout = DEFAULT_TIMEOUT_MS,
    retries: optionRetries,
    retryDelayMs = BASE_BACKOFF_MS,
    allowUnsafeRetry = false,
    signal: callerSignal,
    headers: optionHeaders = {},
    cacheContext = null,
    ...fetchRest
  } = options

  const method = String(fetchRest.method || 'GET').toUpperCase()
  const canRetry = isIdempotentMethod(method) || allowUnsafeRetry === true
  const requestedRetries = explicitRetries ?? optionRetries ?? (isIdempotentMethod(method) ? 2 : 0)
  const maxRetries = canRetry ? Math.max(0, Number(requestedRetries) || 0) : 0

  const token = getToken()
  const headers = { ...optionHeaders }

  if (token && !headers['Authorization']) {
    headers['Authorization'] = `Bearer ${token}`
  }

  if (!(fetchRest.body instanceof FormData)) {
    if (method !== 'GET' && method !== 'HEAD') {
      headers['Content-Type'] = headers['Content-Type'] || 'application/json'
    }
    headers['Accept'] = headers['Accept'] || 'application/json'
  } else {
    headers['Accept'] = headers['Accept'] || 'application/json'
  }

    const useCookieCredentials = AUTH_MODE === 'cookie' || fetchRest.credentials === 'include'
    if (useCookieCredentials && MUTATING_METHODS.has(method)) {
      const xsrfToken = getCsrfTokenFromCookie()
      if (xsrfToken && !headers['X-XSRF-TOKEN']) {
        headers['X-XSRF-TOKEN'] = xsrfToken
      }
      headers['X-Requested-With'] = headers['X-Requested-With'] || 'XMLHttpRequest'
    }

    // #106 : Support ETag / If-None-Match sur GET cacheables (ex: /services)
    const canConditionalGet = method === 'GET' && isCacheableEndpoint(endpoint) && options.useEtag !== false
    const lookupCacheKey = cacheContext?.key || buildCacheKey(endpoint)
    const cachedEntryForEtag = canConditionalGet ? responseCache.get(lookupCacheKey) : null
    if (cachedEntryForEtag?.etag && cachedEntryForEtag.data !== undefined && !headers['If-None-Match']) {
      headers['If-None-Match'] = cachedEntryForEtag.etag
    }
    const canCommitResponseCache = () =>
      Boolean(
        cacheContext &&
        cacheContext.canStore &&
        cacheContext.epoch === cacheEpoch &&
        cacheContext.scope === getAuthCacheScope()
      )

  for (let attempt = 0; attempt <= maxRetries; attempt++) {
    if (callerSignal?.aborted) {
      const abortErr = new DOMException('La requête a été annulée.', 'AbortError')
      abortErr.isAborted = true
      throw abortErr
    }

    const controller = new AbortController()
    let timedOut = false

    const onCallerAbort = () => controller.abort()
    if (callerSignal) {
      callerSignal.addEventListener('abort', onCallerAbort, { once: true })
    }

    const timeoutId = timeout > 0
      ? setTimeout(() => {
          timedOut = true
          controller.abort()
        }, timeout)
      : null

    const config = {
      ...fetchRest,
      method,
      headers,
      signal: controller.signal,
      ...(useCookieCredentials ? { credentials: 'include' } : {})
    }

    try {
      const response = await fetch(`${BASE_URL}${endpoint}`, config)

      // 401 Unauthorized : session expirée ou révoquée -> purge immédiate
      // (sauf échec de login/register/refresh qui ne doit pas purger une session existante)
      const endpointPath = String(endpoint || '').split('?')[0]
      if (response.status === 401 && !AUTH_RESPONSE_DOES_NOT_EXPIRE_SESSION.has(endpointPath)) {
        removeToken()
        if (typeof window !== 'undefined') {
          window.dispatchEvent(new CustomEvent('goreparr:unauthorized', { detail: { endpoint } }))
        }
      }

      // Retry uniquement pour les opérations idempotentes sur statuts transitoires
      if (RETRYABLE_STATUS_CODES.has(response.status) && canRetry && attempt < maxRetries) {
        const retryAfter = response.headers?.get ? response.headers.get('Retry-After') : null
        const delay = calculateBackoffDelay(attempt, retryAfter, retryDelayMs)
        await sleepWithAbort(delay, callerSignal)
        continue
      }

      // #106 : 304 Not Modified -> réutiliser les données en cache avec ETag conservé
      if (response.status === 304 && cachedEntryForEtag && cachedEntryForEtag.data !== undefined) {
        const refreshedEtag = response.headers?.get ? (response.headers.get('ETag') || cachedEntryForEtag.etag) : cachedEntryForEtag.etag
        if (canCommitResponseCache()) {
          storeCacheEntry(cacheContext.key, endpoint, cachedEntryForEtag.data, refreshedEtag || null)
        }
        return cachedEntryForEtag.data
      }

      const data = await response.json().catch(() => ({}))

      if (!response.ok) {
        let errorMsg = data.message || 'Une erreur est survenue lors de la requête.'
        if (response.status === 403) {
          errorMsg = data.message || 'Accès refusé. Vous ne possédez pas les autorisations nécessaires.'
        } else if (response.status === 404) {
          errorMsg = data.message || 'La ressource demandée est introuvable.'
        } else if (response.status === 422) {
          errorMsg = data.message || 'Les données fournies sont invalides.'
        } else if (response.status >= 500) {
          errorMsg = data.message || 'Erreur interne du serveur GoRéparr.'
        }

        const error = new Error(errorMsg)
        error.status = response.status
        error.errors = data.errors || {}
        error.data = data
        throw error
      }

      if (canCommitResponseCache()) {
        const responseEtag = response.headers?.get ? response.headers.get('ETag') : null
        storeCacheEntry(cacheContext.key, endpoint, data, responseEtag || null)
      }

      return data
    } catch (err) {
      // Annulation explicite par l'appelant (AbortController) : ne jamais relancer
      if (callerSignal?.aborted || err?.isAborted) {
        err.isAborted = true
        throw err
      }

      if (timedOut) {
        const timeoutErr = new Error('Le serveur GoRéparr met trop de temps à répondre (délai dépassé).')
        timeoutErr.isTimeout = true
        timeoutErr.isNetworkError = true
        if (canRetry && attempt < maxRetries) {
          const delay = calculateBackoffDelay(attempt, null, retryDelayMs)
          await sleepWithAbort(delay, callerSignal)
          continue
        }
        throw timeoutErr
      }

      // Erreur réseau transitoire : retry uniquement si opération idempotente
      if (!err.status && canRetry && attempt < maxRetries) {
        const delay = calculateBackoffDelay(attempt, null, retryDelayMs)
        await sleepWithAbort(delay, callerSignal)
        continue
      }

      if (!err.status) {
        err.isNetworkError = true
        err.message = 'Impossible de contacter le serveur GoRéparr. Veuillez vérifier votre connexion internet.'
      }
      throw err
    } finally {
      if (timeoutId !== null) clearTimeout(timeoutId)
      if (callerSignal) {
        callerSignal.removeEventListener('abort', onCallerAbort)
      }
    }
  }
}

export const api = {
  get: (endpoint, options = {}) => {
    const {
      staleTimeMs = 0,
      bypassCache = false,
      noCache = false,
      dedupe = true,
      signal: callerSignal,
      ...restOptions
    } = options

    const cacheableEndpoint = isCacheableEndpoint(endpoint)
    const canUseCache = !bypassCache && !noCache && cacheableEndpoint
    const canStoreCache = !noCache && cacheableEndpoint
    const authScope = getAuthCacheScope()
    const cacheKey = buildCacheKeyForScope(authScope, endpoint)
    const requestEpoch = cacheEpoch

    if (canUseCache && staleTimeMs > 0) {
      const cached = getCachedResponse(endpoint, { maxAgeMs: staleTimeMs })
      if (cached !== undefined) {
        return Promise.resolve(cached)
      }
    }

    if (canUseCache && dedupe && inflightRequests.has(cacheKey)) {
      return wrapPromiseWithAbort(inflightRequests.get(cacheKey), callerSignal)
    }

    // Pour une requête partagée/dédupliquée, ne pas propager le signal d'un seul composant au fetch partagé
    const fetchPromise = request(
      endpoint,
      {
        ...restOptions,
        ...(canUseCache && dedupe ? {} : { signal: callerSignal }),
        method: 'GET',
        cacheContext: canStoreCache
          ? { key: cacheKey, scope: authScope, epoch: requestEpoch, canStore: true }
          : null,
      },
      options.retries ?? 2
    )

    if (canUseCache && dedupe) {
      const tracked = fetchPromise.finally(() => {
        if (inflightRequests.get(cacheKey) === tracked) {
          inflightRequests.delete(cacheKey)
        }
      })
      inflightRequests.set(cacheKey, tracked)
      return wrapPromiseWithAbort(tracked, callerSignal)
    }

    return fetchPromise
  },
  getBlob: async (endpoint, options = {}) => {
    const { timeout = DEFAULT_TIMEOUT_MS, signal: callerSignal, headers: optionHeaders = {} } = options
    const token = getToken()
    const headers = { ...optionHeaders }
    if (token && !headers['Authorization']) {
      headers['Authorization'] = `Bearer ${token}`
    }

    const controller = new AbortController()
    const onCallerAbort = () => controller.abort()
    if (callerSignal) {
      callerSignal.addEventListener('abort', onCallerAbort, { once: true })
    }
    const timeoutId = timeout > 0 ? setTimeout(() => controller.abort(), timeout) : null

    try {
      const response = await fetch(`${BASE_URL}${endpoint}`, {
        method: 'GET',
        headers,
        signal: controller.signal,
        ...(AUTH_MODE === 'cookie' ? { credentials: 'include' } : {})
      })

      const endpointPath = String(endpoint || '').split('?')[0]
      if (response.status === 401 && !AUTH_RESPONSE_DOES_NOT_EXPIRE_SESSION.has(endpointPath)) {
        removeToken()
        if (typeof window !== 'undefined') {
          window.dispatchEvent(new CustomEvent('goreparr:unauthorized', { detail: { endpoint } }))
        }
      }

      if (!response.ok) {
        throw new Error(`Erreur ${response.status}: Impossible de récupérer le document sécurisé.`)
      }
      return response.blob()
    } finally {
      if (timeoutId !== null) clearTimeout(timeoutId)
      if (callerSignal) {
        callerSignal.removeEventListener('abort', onCallerAbort)
      }
    }
  },
  post: async (endpoint, body, options = {}) => {
    const res = await request(
      endpoint,
      { ...options, method: 'POST', body: body instanceof FormData ? body : JSON.stringify(body) },
      options.retries ?? 0
    )
    invalidateCacheForMutation(endpoint)
    return res
  },
  patch: async (endpoint, body, options = {}) => {
    const res = await request(
      endpoint,
      { ...options, method: 'PATCH', body: body instanceof FormData ? body : JSON.stringify(body) },
      options.retries ?? 0
    )
    invalidateCacheForMutation(endpoint)
    return res
  },
  put: async (endpoint, body, options = {}) => {
    const res = await request(
      endpoint,
      { ...options, method: 'PUT', body: body instanceof FormData ? body : JSON.stringify(body) },
      options.retries ?? 0
    )
    invalidateCacheForMutation(endpoint)
    return res
  },
  delete: async (endpoint, options = {}) => {
    const res = await request(endpoint, { ...options, method: 'DELETE' }, options.retries ?? 0)
    invalidateCacheForMutation(endpoint)
    return res
  }
}
