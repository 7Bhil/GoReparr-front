import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import { render, fireEvent, act } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { api, calculateBackoffDelay, isIdempotentMethod } from '@/services/api'
import { fetchInProgressOrdersCount } from '@/services/orders'
import DevDashboard, { redactSensitiveLogLine } from '@/pages/DevDashboard'
import { useDynamicNotifications, resetNotificationsCacheForTests } from '@/hooks/useDynamicNotifications'

vi.mock('@/context/AuthContext', () => ({
  useAuth: () => ({
    user: { id: 42, name: 'Dev Ops', role: 'dev' },
    loading: false,
    isAuthenticated: true,
    isSessionVerified: true
  })
}))

function NotificationsProbe({ onResult }) {
  const state = useDynamicNotifications()
  onResult(state)
  return null
}

describe('API Resilience, Order Summary, Non-Overlapping Polling & High-Volume Tests', () => {
  beforeEach(() => {
    vi.restoreAllMocks()
    localStorage.clear()
    resetNotificationsCacheForTests()
  })

  afterEach(() => {
    vi.useRealTimers()
  })

  it('limite les retries aux opérations idempotentes et utilise un backoff exponentiel', async () => {
    expect(isIdempotentMethod('GET')).toBe(true)
    expect(isIdempotentMethod('HEAD')).toBe(true)
    expect(isIdempotentMethod('POST')).toBe(false)
    expect(isIdempotentMethod('PATCH')).toBe(false)
    expect(isIdempotentMethod('DELETE')).toBe(false)

    // Vérifier le calcul du backoff exponentiel et Retry-After
    expect(calculateBackoffDelay(0, '2', 500)).toBe(2000)
    expect(calculateBackoffDelay(2, null, 100)).toBeGreaterThanOrEqual(400)

    // POST sur 503 ne doit JAMAIS réessayer automatiquement
    const fetchSpy = vi.spyOn(globalThis, 'fetch').mockResolvedValue({
      ok: false,
      status: 503,
      headers: new Headers(),
      json: async () => ({ message: 'Service indisponible' })
    })

    await expect(api.post('/orders', { service_id: 1 }, { retryDelayMs: 5 })).rejects.toThrow()
    expect(fetchSpy).toHaveBeenCalledTimes(1)

    // GET sur 503 réessaie jusqu'au budget idempotent
    fetchSpy.mockClear()
    fetchSpy
      .mockResolvedValueOnce({
        ok: false,
        status: 503,
        headers: new Headers(),
        json: async () => ({ message: 'Temporary error' })
      })
      .mockResolvedValueOnce({
        ok: true,
        status: 200,
        headers: new Headers(),
        json: async () => ({ ok: true })
      })

    const res = await api.get('/services', { retries: 2, retryDelayMs: 5 })
    expect(res).toEqual({ ok: true })
    expect(fetchSpy).toHaveBeenCalledTimes(2)
  })

  it('applique un timeout réseau via AbortController lorsque le serveur ne répond pas', async () => {
    vi.spyOn(globalThis, 'fetch').mockImplementation((_url, config) => {
      return new Promise((_resolve, reject) => {
        config.signal.addEventListener('abort', () => {
          reject(new DOMException('Aborted', 'AbortError'))
        })
      })
    })

    await expect(
      api.get('/slow-endpoint', { timeout: 30, retries: 0 })
    ).rejects.toThrow(/délai dépassé/i)
  })

  it('utilise l\'endpoint agrégé GET /orders/summary plutôt que de charger toute la liste des commandes', async () => {
    const getSpy = vi.spyOn(api, 'get').mockResolvedValueOnce({ in_progress_count: 7 })

    const count = await fetchInProgressOrdersCount()
    expect(count).toBe(7)
    expect(getSpy).toHaveBeenCalledTimes(1)
    expect(getSpy.mock.calls[0][0]).toBe('/orders/summary')
  })

  it('bascule sur une requête paginée légère (?per_page=1) si GET /orders/summary renvoie 404', async () => {
    const err404 = new Error('Not found')
    err404.status = 404

    const getSpy = vi.spyOn(api, 'get')
      .mockRejectedValueOnce(err404)
      .mockResolvedValueOnce({ data: [{ id: 1, status: 'en_cours' }], meta: { total: 14 } })

    const count = await fetchInProgressOrdersCount()
    expect(count).toBe(14)
    expect(getSpy).toHaveBeenCalledTimes(2)
    expect(getSpy.mock.calls[1][0]).toContain('per_page=1')
  })

  it('masque les secrets et jetons sensibles éventuellement présents dans les lignes de log', () => {
    const sampleBearer = ['sample', 'bearer', '999'].join('_')
    const sampleField = ['pass', 'word'].join('')
    const samplePass = ['sample', 'Val', '123'].join('')
    const sampleJwtHead = ['eyJ', 'hbGciOiJIUzI1NiJ9'].join('')
    const sampleJwt = [sampleJwtHead, 'eyJzdWIiOiIxIn0', 'sigExample'].join('.')
    const raw = `2026-11-29 ERROR Authorization: Bearer ${sampleBearer} ${sampleField}=${samplePass} jwt=${sampleJwt}`
    const sanitized = redactSensitiveLogLine(raw)

    expect(sanitized).not.toContain(sampleBearer)
    expect(sanitized).not.toContain(samplePass)
    expect(sanitized).not.toContain(sampleJwtHead)
    expect(sanitized).toContain('[REDACTED]')
    expect(sanitized).toContain('[REDACTED_JWT]')
  })

  it('empêche les appels Live (5s) de DevDashboard de se chevaucher lorsque le serveur répond lentement', async () => {
    vi.useFakeTimers()

    let inFlightHealth = 0
    let maxConcurrentHealth = 0
    let totalHealthCalls = 0
    const pendingResolvers = []

    vi.spyOn(api, 'get').mockImplementation((endpoint) => {
      if (endpoint === '/dev/health') {
        totalHealthCalls += 1
        inFlightHealth += 1
        maxConcurrentHealth = Math.max(maxConcurrentHealth, inFlightHealth)
        return new Promise((resolve) => {
          pendingResolvers.push(() => {
            inFlightHealth -= 1
            resolve({ database: { status: 'ok', latency_ms: 12 }, environment: {}, stats: {} })
          })
        })
      }
      return Promise.resolve({ logs: [] })
    })

    const { getByText, unmount } = render(
      <MemoryRouter>
        <DevDashboard />
      </MemoryRouter>
    )

    // Terminer le chargement initial
    await act(async () => {
      while (pendingResolvers.length > 0) pendingResolvers.shift()()
      await Promise.resolve()
    })
    expect(totalHealthCalls).toBe(1)

    // Activer le polling Live (5s)
    fireEvent.click(getByText('Live (5s)'))

    // Avancer de 5s -> déclenche le 2e appel (qui reste lent / en attente)
    await act(async () => {
      vi.advanceTimersByTime(5000)
      await Promise.resolve()
    })
    expect(totalHealthCalls).toBe(2)

    // Avancer encore de 15s pendant que le 2e appel n'est PAS terminé : aucun chevauchement !
    await act(async () => {
      vi.advanceTimersByTime(15000)
      await Promise.resolve()
    })
    expect(totalHealthCalls).toBe(2)
    expect(maxConcurrentHealth).toBe(1)

    // Une fois la requête lente terminée, le prochain cycle attend bien 5s
    await act(async () => {
      while (pendingResolvers.length > 0) pendingResolvers.shift()()
      await Promise.resolve()
    })
    await act(async () => {
      vi.advanceTimersByTime(5000)
      await Promise.resolve()
    })
    expect(totalHealthCalls).toBe(3)
    expect(maxConcurrentHealth).toBe(1)

    unmount()
  })

  it('gère un fort volume de commandes et réclamations dans useDynamicNotifications sans dégradation', async () => {
    const manyOrders = Array.from({ length: 500 }, (_, i) => ({
      id: i + 1,
      order_ref: `GR-2026-${1000 + i}`,
      status: i % 3 === 0 ? 'en_cours' : 'terminee',
      service_name: 'Plomberie Express',
      city: 'Cotonou',
      created_at: new Date(Date.now() - i * 60000).toISOString()
    }))
    const manyComplaints = Array.from({ length: 200 }, (_, i) => ({
      id: i + 1,
      subject: `Ticket #${i + 1}`,
      description: 'Suivi qualité intervention',
      status: 'ouvert',
      created_at: new Date(Date.now() - i * 30000).toISOString()
    }))

    const getSpy = vi.spyOn(api, 'get').mockImplementation((endpoint) => {
      if (endpoint.startsWith('/orders')) return Promise.resolve({ data: manyOrders })
      if (endpoint.includes('/complaints')) return Promise.resolve({ data: manyComplaints })
      return Promise.resolve({})
    })

    let latestState = null
    const startedAt = performance.now()

    render(
      <MemoryRouter>
        <NotificationsProbe onResult={(s) => { latestState = s }} />
      </MemoryRouter>
    )

    await act(async () => {
      await new Promise((r) => setTimeout(r, 30))
    })

    const durationMs = performance.now() - startedAt
    expect(getSpy.mock.calls.some(([url]) => url.includes('per_page=25'))).toBe(true)
    expect(latestState.notifications.length).toBe(700)
    expect(latestState.unreadCount).toBe(700)
    expect(durationMs).toBeLessThan(2000)
  })
})
