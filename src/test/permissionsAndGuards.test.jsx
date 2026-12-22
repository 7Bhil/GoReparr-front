import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import { render, screen, waitFor } from '@testing-library/react'
import { MemoryRouter, Routes, Route } from 'react-router-dom'
import { AuthProvider } from '@/context/AuthContext'
import RouteGuard from '@/components/auth/RouteGuard'
import DevDashboard from '@/pages/DevDashboard'
import { api, setToken, getToken } from '@/services/api'
import { logoutSession } from '@/services/session'
import {
  CAPABILITIES,
  ROLES,
  hasCapability,
  hasTechnicalDevRole,
  getDefaultRouteForUser
} from '@/auth/permissions'

describe('Centralized Permissions, Verified Session & Route Guards', () => {
  beforeEach(() => {
    localStorage.clear()
    sessionStorage.clear()
    vi.restoreAllMocks()
  })

  afterEach(() => {
    localStorage.clear()
    sessionStorage.clear()
  })

  it('n\'accorde pas le rôle technique dev sur la base de champs client manipulables (email/téléphone)', () => {
    expect(hasTechnicalDevRole({ id: 1, role: 'client', email: 'dev@goreparr.bj', phone: 'dev' })).toBe(false)
    expect(hasTechnicalDevRole({ id: 2, role: 'admin', email: 'dev@goreparr.bj' })).toBe(false)

    expect(hasTechnicalDevRole({ id: 3, role: ROLES.DEV })).toBe(true)
    expect(hasTechnicalDevRole({ id: 4, role: ROLES.DEVELOPER })).toBe(true)
    expect(hasTechnicalDevRole({ id: 5, role: 'admin', is_dev: true })).toBe(true)
    expect(hasTechnicalDevRole({ id: 6, role: 'admin', permissions: ['dev.console'] })).toBe(true)
  })

  it('mappe correctement les capacités et routes par défaut selon le rôle vérifié', () => {
    expect(hasCapability({ role: 'client' }, CAPABILITIES.PORTAL_ADMIN)).toBe(false)
    expect(hasCapability({ role: 'admin' }, CAPABILITIES.PORTAL_ADMIN)).toBe(true)
    expect(hasCapability({ role: 'admin' }, CAPABILITIES.PORTAL_DEV)).toBe(false)
    expect(hasCapability({ role: 'dev' }, CAPABILITIES.PORTAL_DEV)).toBe(true)
    expect(hasCapability({ role: 'finance' }, CAPABILITIES.PORTAL_FINANCE)).toBe(true)
    expect(hasCapability({ role: 'finance' }, CAPABILITIES.PORTAL_ADMIN)).toBe(false)
    expect(hasCapability({ role: 'moderator' }, CAPABILITIES.PORTAL_ADMIN)).toBe(false)
    expect(hasCapability({ role: 'moderator' }, CAPABILITIES.PORTAL_MODERATION)).toBe(true)

    expect(getDefaultRouteForUser({ role: 'dev' })).toBe('/dev')
    expect(getDefaultRouteForUser({ role: 'admin' })).toBe('/go')
    expect(getDefaultRouteForUser({ role: 'finance' })).toBe('/direction-financiere')
    expect(getDefaultRouteForUser({ role: 'moderation' })).toBe('/dashboard')
    expect(getDefaultRouteForUser({ role: 'moderator' })).toBe('/moderation')
    expect(getDefaultRouteForUser({ role: 'support' })).toBe('/service-client')
    expect(getDefaultRouteForUser({ role: 'blog_editor' })).toBe('/redaction')
    expect(getDefaultRouteForUser({ role: 'artisan' })).toBe('/artisan-dashboard')
    expect(getDefaultRouteForUser(null)).toBe('/login')
  })

  it('ignore totalement un profil admin falsifié dans localStorage lorsque le serveur ne valide pas la session', async () => {
    localStorage.setItem('goreparr_user', JSON.stringify({ id: 99, role: 'admin', name: 'Forged Admin' }))
    setToken('forged_token')

    const networkErr = new Error('Server unreachable')
    networkErr.isNetworkError = true
    vi.spyOn(api, 'get').mockRejectedValueOnce(networkErr)

    render(
      <AuthProvider>
        <MemoryRouter initialEntries={['/go']}>
          <Routes>
            <Route path="/login" element={<div>Page Connexion</div>} />
            <Route
              path="/go"
              element={
                <RouteGuard capability={CAPABILITIES.PORTAL_ADMIN}>
                  <div>Zone Admin Secrète</div>
                </RouteGuard>
              }
            />
          </Routes>
        </MemoryRouter>
      </AuthProvider>
    )

    await waitFor(() => {
      expect(screen.getByText('Page Connexion')).toBeInTheDocument()
    })
    expect(screen.queryByText('Zone Admin Secrète')).not.toBeInTheDocument()
    expect(localStorage.getItem('goreparr_user')).toBeNull()
  })

  it('empêche un client authentifié d\'accéder aux routes privées admin/dev et le redirige', async () => {
    setToken('valid_client_token')
    vi.spyOn(api, 'get').mockResolvedValueOnce({
      user: { id: 10, name: 'Client Normal', role: 'client' }
    })

    render(
      <AuthProvider>
        <MemoryRouter initialEntries={['/dev']}>
          <Routes>
            <Route path="/dashboard" element={<div>Espace Client</div>} />
            <Route
              path="/dev"
              element={
                <RouteGuard capability={CAPABILITIES.PORTAL_DEV}>
                  <div>Console Dev</div>
                </RouteGuard>
              }
            />
          </Routes>
        </MemoryRouter>
      </AuthProvider>
    )

    await waitFor(() => {
      expect(screen.getByText('Espace Client')).toBeInTheDocument()
    })
    expect(screen.queryByText('Console Dev')).not.toBeInTheDocument()
  })

  it('verrouille DevDashboard lorsque le serveur renvoie HTTP 403 sur /dev/*', async () => {
    setToken('dev_token_revoked_role')
    const forbiddenErr = new Error('Accès refusé')
    forbiddenErr.status = 403

    vi.spyOn(api, 'get').mockImplementation((endpoint) => {
      if (endpoint === '/auth/me') {
        return Promise.resolve({ user: { id: 7, name: 'Tech Dev', role: 'dev' } })
      }
      if (endpoint.startsWith('/dev/')) {
        return Promise.reject(forbiddenErr)
      }
      return Promise.resolve({})
    })

    render(
      <AuthProvider>
        <MemoryRouter initialEntries={['/dev']}>
          <Routes>
            <Route path="/dev" element={<DevDashboard />} />
            <Route path="/login" element={<div>Login</div>} />
          </Routes>
        </MemoryRouter>
      </AuthProvider>
    )

    await waitFor(() => {
      expect(screen.getByText(/Accès technique refusé par le serveur/i)).toBeInTheDocument()
    })
  })

  it('transmet le Bearer token à POST /auth/logout avant purge et déclenche la purge des caches', async () => {
    setToken('token_to_revoke_123')
    const swPostMessage = vi.fn()
    Object.defineProperty(navigator, 'serviceWorker', {
      configurable: true,
      value: {
        controller: { postMessage: swPostMessage },
        getRegistration: vi.fn().mockResolvedValue(null)
      }
    })

    const postSpy = vi.spyOn(api, 'post').mockResolvedValueOnce({ success: true })

    await logoutSession()

    expect(getToken()).toBeNull()
    expect(postSpy).toHaveBeenCalledWith(
      '/auth/logout',
      {},
      expect.objectContaining({
        headers: { Authorization: 'Bearer token_to_revoke_123' }
      })
    )
    expect(swPostMessage).toHaveBeenCalledWith({ type: 'GOREPARR_PURGE_CACHE' })
  })

  it('#89: RouteGuard redirige un visiteur anonyme hors de /tracking/:orderId', async () => {
    render(
      <AuthProvider>
        <MemoryRouter initialEntries={['/tracking/42']}>
          <Routes>
            <Route
              path="/tracking/:orderId"
              element={
                <RouteGuard capability={CAPABILITIES.PORTAL_CLIENT}>
                  <div>Suivi Privé</div>
                </RouteGuard>
              }
            />
            <Route path="/login" element={<div>Login Redirect</div>} />
          </Routes>
        </MemoryRouter>
      </AuthProvider>
    )

    await waitFor(() => {
      expect(screen.getByText('Login Redirect')).toBeInTheDocument()
      expect(screen.queryByText('Suivi Privé')).not.toBeInTheDocument()
    })
  })
})
