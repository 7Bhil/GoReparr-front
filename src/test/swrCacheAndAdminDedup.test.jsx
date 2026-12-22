import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import { render, screen, waitFor } from '@testing-library/react'
import { MemoryRouter, Routes, Route } from 'react-router-dom'
import { api, clearApiCache, getCachedResponse, setToken } from '@/services/api'
import { logoutSession } from '@/services/session'
import AdminLayout from '@/components/admin/AdminLayout'
import AdminHome from '@/components/admin/AdminHome'

vi.mock('@/context/AuthContext', () => ({
  useAuth: () => ({
    user: { id: 1, name: 'Super Admin', role: 'admin', email: 'admin@goreparr.bj' },
    loading: false,
    isAuthenticated: true,
    logout: vi.fn(),
  }),
}))

describe('Issue #96 — Cache client SWR & déduplication /admin/stats', () => {
  const origFetch = globalThis.fetch

  beforeEach(() => {
    vi.restoreAllMocks()
    localStorage.clear()
    sessionStorage.clear()
    clearApiCache()
    setToken('admin-swr-token')
  })

  afterEach(() => {
    globalThis.fetch = origFetch
    clearApiCache()
  })

  it('émet UN SEUL appel GET /admin/stats quand AdminLayout et AdminHome montent en parallèle', async () => {
    let statsCallCount = 0
    globalThis.fetch = vi.fn((url) => {
      const urlStr = String(url)
      if (urlStr.includes('/admin/stats')) {
        statsCallCount += 1
        return Promise.resolve({
          ok: true,
          status: 200,
          json: () =>
            Promise.resolve({
              orders: { total: 42, en_cours: 5 },
              artisans: { approved: 18, pending: 3 },
              users: { total_clients: 120 },
              payouts: { pending_count: 2 },
            }),
        })
      }
      return Promise.resolve({
        ok: true,
        status: 200,
        json: () => Promise.resolve({ data: [] }),
      })
    })

    render(
      <MemoryRouter initialEntries={['/go']}>
        <Routes>
          <Route path="/go" element={<AdminLayout />}>
            <Route index element={<AdminHome />} />
          </Route>
        </Routes>
      </MemoryRouter>
    )

    await waitFor(() => {
      expect(screen.getAllByText('42').length).toBeGreaterThan(0)
    })

    expect(statsCallCount).toBe(1)
    expect(getCachedResponse('/admin/stats')).toBeDefined()
  })

  it('sert immédiatement le cache SWR lors de la revisite et invalide sur mutation, 401 et déconnexion', async () => {
    let fetchCount = 0
    globalThis.fetch = vi.fn((url, init = {}) => {
      const method = (init.method || 'GET').toUpperCase()
      if (method === 'GET' && String(url).includes('/orders')) {
        fetchCount += 1
        return Promise.resolve({
          ok: true,
          status: 200,
          json: () => Promise.resolve({ data: [{ id: fetchCount, status: 'en_attente' }] }),
        })
      }
      if (method === 'POST') {
        return Promise.resolve({
          ok: true,
          status: 200,
          json: () => Promise.resolve({ success: true }),
        })
      }
      return Promise.resolve({ ok: true, status: 200, json: () => Promise.resolve({}) })
    })

    // 1. Premier appel -> peuple le cache
    const first = await api.get('/orders', { staleTimeMs: 30000 })
    expect(first.data[0].id).toBe(1)
    expect(fetchCount).toBe(1)

    // 2. Second appel dans la fenêtre staleTime -> servi du cache sans appel réseau
    const second = await api.get('/orders', { staleTimeMs: 30000 })
    expect(second.data[0].id).toBe(1)
    expect(fetchCount).toBe(1)

    // 3. Mutation POST /orders -> invalide le cache /orders automatiquement
    await api.post('/orders', { service_id: 1 })
    expect(getCachedResponse('/orders')).toBeUndefined()

    const third = await api.get('/orders', { staleTimeMs: 30000 })
    expect(third.data[0].id).toBe(2)
    expect(fetchCount).toBe(2)

    // 4. Déconnexion -> purge complète du cache mémoire
    await logoutSession()
    expect(getCachedResponse('/orders')).toBeUndefined()
  })

  it('purge le cache immédiatement sur réponse 401', async () => {
    globalThis.fetch = vi
      .fn()
      .mockResolvedValueOnce({
        ok: true,
        status: 200,
        json: () => Promise.resolve({ orders: { total: 9 } }),
      })
      .mockResolvedValueOnce({
        ok: false,
        status: 401,
        json: () => Promise.resolve({ message: 'Unauthenticated' }),
      })

    await api.get('/admin/stats')
    expect(getCachedResponse('/admin/stats')).toBeDefined()

    await expect(api.get('/admin/orders', { retries: 0 })).rejects.toThrow()
    expect(getCachedResponse('/admin/stats')).toBeUndefined()
  })
})
