import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest'
import { getToken, setToken, removeToken, api, fetchSanctumCsrfCookie, SANCTUM_CSRF_ENDPOINT } from '@/services/api'

describe('Frontend Security & Sanctum HttpOnly Cookie Suite', () => {

  beforeEach(() => {
    localStorage.clear()
    document.cookie = 'XSRF-TOKEN=; expires=Thu, 01 Jan 1970 00:00:00 UTC; path=/;'
    vi.restoreAllMocks()
  })

  afterEach(() => {
    localStorage.clear()
  })

  it('ne stocke jamais goreparr_token ni goreparr_user dans localStorage', () => {
    expect(getToken()).toBeNull()
    setToken('sanctum_token_test')
    expect(getToken()).toBeNull()
    expect(localStorage.getItem('goreparr_token')).toBeNull()

    localStorage.setItem('goreparr_token', 'legacy')
    localStorage.setItem('goreparr_user', '{"role":"admin"}')
    removeToken()
    expect(localStorage.getItem('goreparr_token')).toBeNull()
    expect(localStorage.getItem('goreparr_user')).toBeNull()
  })

  it('intercepte une erreur 401 Unauthorized et déclenche goreparr:unauthorized', async () => {
    localStorage.setItem('goreparr_user', JSON.stringify({ role: 'admin' }))

    const unauthorizedListener = vi.fn()
    window.addEventListener('goreparr:unauthorized', unauthorizedListener)

    vi.spyOn(globalThis, 'fetch').mockResolvedValueOnce({
      ok: false,
      status: 401,
      json: async () => ({ message: 'Unauthenticated.' })
    })

    await expect(api.get('/admin/orders')).rejects.toThrow()

    expect(localStorage.getItem('goreparr_token')).toBeNull()
    expect(localStorage.getItem('goreparr_user')).toBeNull()
    expect(unauthorizedListener).toHaveBeenCalledTimes(1)

    window.removeEventListener('goreparr:unauthorized', unauthorizedListener)
  })

  it('envoie credentials: include et X-XSRF-TOKEN sur les requêtes mutantes Sanctum', async () => {
    document.cookie = 'XSRF-TOKEN=xsrf_cookie_value_123'

    const fetchSpy = vi.spyOn(globalThis, 'fetch').mockResolvedValueOnce({
      ok: true,
      status: 200,
      json: async () => ({ success: true })
    })

    await api.post('/orders', { service_name: 'Plomberie' })

    expect(fetchSpy).toHaveBeenCalledTimes(1)
    const fetchOpts = fetchSpy.mock.calls[0][1]
    expect(fetchOpts.credentials).toBe('include')
    expect(fetchOpts.headers['X-XSRF-TOKEN']).toBe('xsrf_cookie_value_123')
    expect(fetchOpts.headers['X-Requested-With']).toBe('XMLHttpRequest')
    expect(fetchOpts.headers['Authorization']).toBeUndefined()
  })

  it('récupère le cookie CSRF Sanctum avec credentials: include', async () => {
    const fetchSpy = vi.spyOn(globalThis, 'fetch').mockResolvedValueOnce({
      ok: true,
      status: 204
    })

    const ok = await fetchSanctumCsrfCookie()
    expect(ok).toBe(true)
    expect(fetchSpy).toHaveBeenCalledWith(
      SANCTUM_CSRF_ENDPOINT,
      expect.objectContaining({ method: 'GET', credentials: 'include' })
    )
  })

  it('envoie credentials: include sur getBlob et rejette en cas de 401/403', async () => {
    const fetchSpy = vi.spyOn(globalThis, 'fetch').mockResolvedValueOnce({
      ok: false,
      status: 403,
      json: async () => ({ message: 'Accès refusé' })
    })

    await expect(api.getBlob('/admin/artisans/12/document/cni')).rejects.toThrow('Erreur 403')
    expect(fetchSpy.mock.calls[0][1].credentials).toBe('include')
  })

})
