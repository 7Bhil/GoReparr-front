import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest'
import { getToken, setToken, removeToken, api } from '@/services/api'

describe('Frontend Security & Authentication Suite', () => {

  beforeEach(() => {
    localStorage.clear()
    vi.restoreAllMocks()
  })

  afterEach(() => {
    localStorage.clear()
  })

  it('devrait stocker, récupérer et purger le token d\'authentification de façon hermétique', () => {
    expect(getToken()).toBeNull()

    const fakeToken = 'sanctum_token_test_123456789'
    setToken(fakeToken)
    expect(getToken()).toBe(fakeToken)

    removeToken()
    expect(getToken()).toBeNull()
    expect(localStorage.getItem('goreparr_user')).toBeNull()
  })

  it('devrait intercepter une erreur 401 Unauthorized et purger automatiquement la session', async () => {
    setToken('expired_or_invalid_token')
    localStorage.setItem('goreparr_user', JSON.stringify({ role: 'admin' }))

    const unauthorizedListener = vi.fn()
    window.addEventListener('goreparr:unauthorized', unauthorizedListener)

    // Simuler une réponse 401 Unauthorized du serveur
    vi.spyOn(globalThis, 'fetch').mockResolvedValueOnce({
      ok: false,
      status: 401,
      json: async () => ({ message: 'Unauthenticated.' })
    })

    await expect(api.get('/admin/orders')).rejects.toThrow()

    // Vérifier que le token et l'utilisateur ont été immédiatement purgés
    expect(getToken()).toBeNull()
    expect(localStorage.getItem('goreparr_user')).toBeNull()
    expect(unauthorizedListener).toHaveBeenCalledTimes(1)

    window.removeEventListener('goreparr:unauthorized', unauthorizedListener)
  })

  it('devrait injecter systématiquement le header Authorization: Bearer sur les requêtes sécurisées', async () => {
    const activeToken = 'valid_bearer_token_999'
    setToken(activeToken)

    const fetchSpy = vi.spyOn(globalThis, 'fetch').mockResolvedValueOnce({
      ok: true,
      status: 200,
      json: async () => ({ success: true, data: [] })
    })

    await api.get('/orders')

    expect(fetchSpy).toHaveBeenCalledTimes(1)
    const calledHeaders = fetchSpy.mock.calls[0][1].headers
    expect(calledHeaders['Authorization']).toBe(`Bearer ${activeToken}`)
    expect(calledHeaders['Accept']).toBe('application/json')
  })

  it('devrait injecter le header Authorization: Bearer lors du téléchargement d\'un document protégé avec getBlob', async () => {
    const adminToken = 'admin_secret_token_777'
    setToken(adminToken)

    const fetchSpy = vi.spyOn(globalThis, 'fetch').mockResolvedValueOnce({
      ok: true,
      status: 200,
      blob: async () => new Blob(['fake cni content'], { type: 'application/pdf' })
    })

    const blob = await api.getBlob('/admin/artisans/12/document/cni')

    expect(fetchSpy).toHaveBeenCalledTimes(1)
    const calledHeaders = fetchSpy.mock.calls[0][1].headers
    expect(calledHeaders['Authorization']).toBe(`Bearer ${adminToken}`)
    expect(blob).toBeInstanceOf(Blob)
  })

  it('devrait rejeter getBlob si le serveur renvoie 401 ou 403', async () => {
    vi.spyOn(globalThis, 'fetch').mockResolvedValueOnce({
      ok: false,
      status: 403,
      json: async () => ({ message: 'Accès refusé' })
    })

    await expect(api.getBlob('/admin/artisans/12/document/cni')).rejects.toThrow('Erreur 403')
  })

})
