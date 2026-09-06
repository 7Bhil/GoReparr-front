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

      if (response.status === 401 || response.status === 403) {
        removeToken()
      }

      // Handle gateway timeouts (502/503/504) with automatic silent retry
      if ([502, 503, 504].includes(response.status) && attempt < retries) {
        await new Promise(res => setTimeout(res, 2000))
        continue
      }

      const data = await response.json().catch(() => ({}))

      if (!response.ok) {
        const error = new Error(data.message || 'Une erreur est survenue lors de la requête.')
        error.status = response.status
        error.errors = data.errors || {}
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
        err.message = 'Impossible de contacter le serveur GoRéparr. Veuillez vérifier votre connexion.'
      }
      throw err
    }
  }
}

export const api = {
  get: (endpoint, options = {}) => request(endpoint, { ...options, method: 'GET' }),
  post: (endpoint, body, options = {}) => 
    request(endpoint, { ...options, method: 'POST', body: body instanceof FormData ? body : JSON.stringify(body) }),
  patch: (endpoint, body, options = {}) => 
    request(endpoint, { ...options, method: 'PATCH', body: body instanceof FormData ? body : JSON.stringify(body) }),
  put: (endpoint, body, options = {}) => 
    request(endpoint, { ...options, method: 'PUT', body: body instanceof FormData ? body : JSON.stringify(body) }),
  delete: (endpoint, options = {}) => request(endpoint, { ...options, method: 'DELETE' })
}
