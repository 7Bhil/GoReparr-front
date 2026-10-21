const BASE_URL = import.meta.env.VITE_API_BASE_URL || 'http://localhost:8001/api/v1'

export const getToken = () => localStorage.getItem('goreparr_token')
export const setToken = (token) => localStorage.setItem('goreparr_token', token)
export const removeToken = () => {
  localStorage.removeItem('goreparr_token')
  localStorage.removeItem('goreparr_user')
}

async function request(endpoint, options = {}, retries = 2) {
  const token = getToken()
  const headers = { ...options.headers }

  if (token) {
    headers['Authorization'] = `Bearer ${token}`
  }

  if (!(options.body instanceof FormData)) {
    headers['Content-Type'] = 'application/json'
    headers['Accept'] = 'application/json'
  } else {
    headers['Accept'] = 'application/json'
  }

  const config = {
    ...options,
    headers
  }

  for (let attempt = 0; attempt <= retries; attempt++) {
    try {
      const response = await fetch(`${BASE_URL}${endpoint}`, config)

      // 401 Unauthorized: token expired or invalid -> clear session and dispatch global event
      if (response.status === 401) {
        removeToken()
        if (typeof window !== 'undefined') {
          window.dispatchEvent(new CustomEvent('goreparr:unauthorized', { detail: { endpoint } }))
        }
      }

      // Handle gateway timeouts (502/503/504) with automatic silent retry
      if ([502, 503, 504].includes(response.status) && attempt < retries) {
        await new Promise(res => setTimeout(res, 2000))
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
      // Network failure retry
      if (!err.status && attempt < retries) {
        await new Promise(res => setTimeout(res, 2000))
        continue
      }

      if (!err.status) {
        err.isNetworkError = true
        err.message = 'Impossible de contacter le serveur GoRéparr. Veuillez vérifier votre connexion internet.'
      }
      throw err
    }
  }
}

export const api = {
  get: (endpoint, options = {}) => request(endpoint, { ...options, method: 'GET' }, options.retries ?? 2),
  getBlob: async (endpoint) => {
    const token = getToken()
    const headers = {}
    if (token) {
      headers['Authorization'] = `Bearer ${token}`
    }
    const response = await fetch(`${BASE_URL}${endpoint}`, {
      method: 'GET',
      headers
    })
    if (!response.ok) {
      throw new Error(`Erreur ${response.status}: Impossible de récupérer le document sécurisé.`)
    }
    return response.blob()
  },
  post: (endpoint, body, options = {}) => 
    request(endpoint, { ...options, method: 'POST', body: body instanceof FormData ? body : JSON.stringify(body) }, options.retries ?? 0),
  patch: (endpoint, body, options = {}) => 
    request(endpoint, { ...options, method: 'PATCH', body: body instanceof FormData ? body : JSON.stringify(body) }, options.retries ?? 0),
  put: (endpoint, body, options = {}) => 
    request(endpoint, { ...options, method: 'PUT', body: body instanceof FormData ? body : JSON.stringify(body) }, options.retries ?? 0),
  delete: (endpoint, options = {}) => request(endpoint, { ...options, method: 'DELETE' }, options.retries ?? 0)
}
