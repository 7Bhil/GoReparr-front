const BASE_URL = import.meta.env.VITE_API_BASE_URL || 'http://localhost:8001/api/v1'
const MUTATING_METHODS = new Set(['POST', 'PUT', 'PATCH', 'DELETE'])

export const getBackendOrigin = () => BASE_URL.replace(/\/api(\/v\d+)?\/?$/i, '')
export const SANCTUM_CSRF_ENDPOINT = `${getBackendOrigin()}/sanctum/csrf-cookie`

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

export async function fetchSanctumCsrfCookie() {
  if (typeof fetch !== 'function') return false
  const res = await fetch(SANCTUM_CSRF_ENDPOINT, {
    method: 'GET',
    credentials: 'include',
    headers: {
      Accept: 'application/json',
      'X-Requested-With': 'XMLHttpRequest',
    },
  })
  return res.ok
}

// Authentification par cookies HttpOnly Sanctum : aucun token stocké en localStorage
export const getToken = () => null
export const setToken = () => {
  try {
    localStorage.removeItem('goreparr_token')
  } catch {
    // Ignore storage errors
  }
}
export const removeToken = () => {
  try {
    localStorage.removeItem('goreparr_token')
    localStorage.removeItem('goreparr_user')
    localStorage.removeItem('goreparr_admin_login_at')
  } catch {
    // Ignore storage errors
  }
}

function dispatchUnauthorized(endpoint) {
  removeToken()
  if (typeof window !== 'undefined') {
    window.dispatchEvent(new CustomEvent('goreparr:unauthorized', { detail: { endpoint } }))
  }
}

const DEFAULT_TIMEOUT_MS = 15000
const IDEMPOTENT_METHODS = new Set(['GET', 'HEAD', 'OPTIONS'])
export const isIdempotentMethod = (method = 'GET') =>
  IDEMPOTENT_METHODS.has(String(method).toUpperCase())

export function calculateBackoffDelay(attempt = 0, retryAfterHeader = null, baseDelayMs = 400) {
  if (retryAfterHeader !== null && retryAfterHeader !== undefined && retryAfterHeader !== '') {
    const seconds = Number(retryAfterHeader)
    if (Number.isFinite(seconds) && seconds >= 0) {
      return Math.round(seconds * 1000)
    }
  }
  const exp = Math.min(baseDelayMs * (2 ** attempt), 10000)
  const jitter = Math.floor(Math.random() * 150)
  return exp + jitter
}

function waitWithBackoff(attempt) {
  return new Promise((res) => setTimeout(res, calculateBackoffDelay(attempt)))
}

async function fetchWithTimeout(url, config, timeoutMs = DEFAULT_TIMEOUT_MS) {
  if (typeof AbortController === 'undefined') {
    return fetch(url, config)
  }

  const controller = new AbortController()
  const externalSignal = config.signal
  const onExternalAbort = () => controller.abort(externalSignal?.reason)

  if (externalSignal) {
    if (externalSignal.aborted) {
      controller.abort(externalSignal.reason)
    } else {
      externalSignal.addEventListener('abort', onExternalAbort, { once: true })
    }
  }

  const timer = setTimeout(() => controller.abort(new DOMException('Timeout', 'AbortError')), timeoutMs)
  try {
    return await fetch(url, { ...config, signal: controller.signal })
  } finally {
    clearTimeout(timer)
    if (externalSignal) {
      externalSignal.removeEventListener('abort', onExternalAbort)
    }
  }
}

async function request(endpoint, options = {}, retries) {
  const method = String(options.method || 'GET').toUpperCase()
  const effectiveRetries = retries ?? (IDEMPOTENT_METHODS.has(method) ? 2 : 0)
  const timeoutMs = options.timeoutMs ?? options.timeout ?? DEFAULT_TIMEOUT_MS
  const headers = { ...options.headers }

  if (!(options.body instanceof FormData)) {
    headers['Content-Type'] = headers['Content-Type'] || 'application/json'
    headers['Accept'] = headers['Accept'] || 'application/json'
  } else {
    headers['Accept'] = headers['Accept'] || 'application/json'
  }

  headers['X-Requested-With'] = headers['X-Requested-With'] || 'XMLHttpRequest'

  if (MUTATING_METHODS.has(method)) {
    const xsrfToken = getCsrfTokenFromCookie()
    if (xsrfToken && !headers['X-XSRF-TOKEN']) {
      headers['X-XSRF-TOKEN'] = xsrfToken
    }
  }

  const { timeoutMs: _ignoredTimeout, retries: _ignoredRetries, ...fetchOptions } = options
  const config = {
    ...fetchOptions,
    method,
    headers,
    credentials: 'include',
  }

  for (let attempt = 0; attempt <= effectiveRetries; attempt++) {
    try {
      const response = await fetchWithTimeout(`${BASE_URL}${endpoint}`, config, timeoutMs)

      // 401 Unauthorized: session expirée ou révoquée -> purge immédiate
      if (response.status === 401) {
        dispatchUnauthorized(endpoint)
      }

      // Retry uniquement sur requêtes idempotentes en cas d'indisponibilité passerelle
      if ([502, 503, 504].includes(response.status) && IDEMPOTENT_METHODS.has(method) && attempt < effectiveRetries) {
        await waitWithBackoff(attempt)
        continue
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

      return data
    } catch (err) {
      if (err?.name === 'AbortError' && options.signal?.aborted) {
        throw err
      }

      if (!err.status && IDEMPOTENT_METHODS.has(method) && attempt < effectiveRetries) {
        await waitWithBackoff(attempt)
        continue
      }

      if (!err.status) {
        const message = err?.name === 'AbortError'
          ? 'Le serveur GoRéparr a mis trop de temps à répondre (délai dépassé).'
          : 'Impossible de contacter le serveur GoRéparr. Veuillez vérifier votre connexion internet.'
        const wrapped = new Error(message)
        wrapped.name = err?.name || 'NetworkError'
        wrapped.isNetworkError = true
        wrapped.isTimeout = err?.name === 'AbortError'
        throw wrapped
      }
      throw err
    }
  }
}

export const api = {
  get: (endpoint, options = {}) => request(endpoint, { ...options, method: 'GET' }, options.retries ?? 2),
  getBlob: async (endpoint, options = {}) => {
    const headers = {
      ...(options.headers || {}),
      'X-Requested-With': 'XMLHttpRequest',
    }
    const response = await fetch(`${BASE_URL}${endpoint}`, {
      method: 'GET',
      headers,
      credentials: 'include',
    })
    if (response.status === 401) {
      dispatchUnauthorized(endpoint)
    }
    if (!response.ok) {
      throw new Error(`Erreur ${response.status}: Impossible de récupérer le document sécurisé.`)
    }
    return response.blob()
  },
  post: (endpoint, body, options = {}) =>
    request(
      endpoint,
      { ...options, method: 'POST', body: body instanceof FormData ? body : JSON.stringify(body) },
      options.retries ?? 0
    ),
  patch: (endpoint, body, options = {}) =>
    request(
      endpoint,
      { ...options, method: 'PATCH', body: body instanceof FormData ? body : JSON.stringify(body) },
      options.retries ?? 0
    ),
  put: (endpoint, body, options = {}) =>
    request(
      endpoint,
      { ...options, method: 'PUT', body: body instanceof FormData ? body : JSON.stringify(body) },
      options.retries ?? 0
    ),
  delete: (endpoint, options = {}) => request(endpoint, { ...options, method: 'DELETE' }, options.retries ?? 0),
}
