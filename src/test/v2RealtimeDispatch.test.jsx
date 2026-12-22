import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import { render, screen, fireEvent, waitFor } from '@testing-library/react'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import { HelmetProvider } from 'react-helmet-async'

import {
  buildOrderTimelineSteps,
  canClientCloseOrder,
  computeHaversineKm,
  getNextArtisanTransitions,
  getOfferCountdown,
  getOrderStatusMeta,
  normalizeOrderStatus,
} from '@/utils/orderLifecycle'
import { subscribeOrderRealtime, resetEchoForTests } from '@/services/realtime'
import { FEATURE_FLAGS, resetFeatureFlagsForTests } from '@/config/features'

const mockApiGet = vi.fn()
const mockApiPost = vi.fn()
const mockApiPatch = vi.fn()

vi.mock('@/services/api', () => ({
  getToken: vi.fn(() => null),
  setToken: vi.fn(),
  removeToken: vi.fn(),
  api: {
    get: (...args) => mockApiGet(...args),
    post: (...args) => mockApiPost(...args),
    patch: (...args) => mockApiPatch(...args),
  },
}))

vi.mock('@/context/AuthContext', () => ({
  useAuth: () => ({
    user: { id: 42, name: 'Test User', role: 'client', phone: '+22901000000' },
    loading: false,
    isAuthenticated: true,
    logout: vi.fn(),
  }),
}))

import OrderTrackingPage from '@/pages/OrderTrackingPage'
import ArtisanRequests from '@/components/artisan/ArtisanRequests'
import DashboardOrders from '@/components/dashboard/DashboardOrders'
import OrderChatPanel, { computeUnreadMessagesCount, markOrderMessagesRead } from '@/components/shared/OrderChatPanel'
import AdminComplaints from '@/components/admin/AdminComplaints'

describe('Lot V2.1 — Lifecycle, Realtime, Dispatch & Chat (#67, #68, #69)', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    resetEchoForTests()
    localStorage.clear()
    Object.defineProperty(window, 'matchMedia', {
      writable: true,
      value: vi.fn().mockImplementation((query) => ({
        matches: false,
        media: query,
        onchange: null,
        addListener: vi.fn(),
        removeListener: vi.fn(),
        addEventListener: vi.fn(),
        removeEventListener: vi.fn(),
        dispatchEvent: vi.fn(),
      })),
    })
  })

  afterEach(() => {
    resetFeatureFlagsForTests()
    resetEchoForTests()
  })

  it('couvre les 6 statuts stricts et les transitions artisan/client (#68)', () => {
    FEATURE_FLAGS.V2_LIFECYCLE_6_STATES = true
    expect(normalizeOrderStatus('termine')).toBe('terminee')
    expect(normalizeOrderStatus('en_cours')).toBe('assigne')
    expect(getNextArtisanTransitions('en_attente')[0].nextStatus).toBe('assigne')
    expect(getNextArtisanTransitions('assigne')[0].nextStatus).toBe('en_route')
    expect(getNextArtisanTransitions('en_route')[0].nextStatus).toBe('sur_place')
    expect(getNextArtisanTransitions('sur_place')[0].nextStatus).toBe('terminee')
    expect(getNextArtisanTransitions('terminee')).toEqual([])
    expect(canClientCloseOrder('terminee')).toBe(true)
    expect(canClientCloseOrder('cloturee')).toBe(false)

    const steps = buildOrderTimelineSteps('en_route')
    expect(steps).toHaveLength(6)
    expect(steps[2].active).toBe(true)
    expect(steps[1].done).toBe(true)
    expect(steps[5].done).toBe(false)
    expect(getOrderStatusMeta('cloturee').shortLabel).toBe('Clôturée')

    const dist = computeHaversineKm(6.4969, 2.6289, 6.4969, 2.6289)
    expect(dist).toBe(0)
  })

  it('calcule correctement le compte à rebours expires_at (#68)', () => {
    const now = Date.UTC(2026, 11, 15, 10, 0, 0)
    const urgent = getOfferCountdown(new Date(now + 15000).toISOString(), now)
    expect(urgent.totalSeconds).toBe(15)
    expect(urgent.isUrgent).toBe(true)
    expect(urgent.formatted).toBe('00:15')

    const expired = getOfferCountdown(new Date(now - 2000).toISOString(), now)
    expect(expired.isExpired).toBe(true)
    expect(expired.totalSeconds).toBe(0)
  })

  it('bascule proprement en fallback polling quand Echo Reverb est indisponible (#67)', () => {
    vi.useFakeTimers()
    const onPollFallback = vi.fn()
    const onModeChange = vi.fn()

    const unsubscribe = subscribeOrderRealtime(101, {
      fallbackIntervalMs: 3000,
      onPollFallback,
      onModeChange,
    })

    expect(onModeChange).toHaveBeenCalledWith('polling_fallback')
    vi.advanceTimersByTime(6500)
    expect(onPollFallback).toHaveBeenCalledTimes(2)

    unsubscribe()
    vi.useRealTimers()
  })

  it('OrderTrackingPage charge les données API réelles et supprime tout mock statique (#67)', async () => {
    mockApiGet.mockResolvedValueOnce({
      id: 99,
      order_ref: 'GR-2026-0099',
      service_name: 'Dépannage Climatisation Split',
      status: 'en_route',
      city: 'Porto-Novo',
      neighborhood: 'Ouando',
      latitude: 6.4969,
      longitude: 2.6289,
      artisan: {
        id: 7,
        workshop_name: 'Froid Express Bénin',
        trade: 'Frigoriste',
        rating: 4.9,
        whatsapp_number: '+22901998877',
        current_latitude: 6.5012,
        current_longitude: 2.6301,
      },
    })

    render(
      <HelmetProvider>
        <MemoryRouter initialEntries={['/tracking/99']}>
          <Routes>
            <Route path="/tracking/:orderId" element={<OrderTrackingPage />} />
          </Routes>
        </MemoryRouter>
      </HelmetProvider>
    )

    await waitFor(() => {
      expect(screen.getByText(/Froid Express Bénin/i)).toBeInTheDocument()
    })
    expect(screen.queryByText(/GR-2024-9042/)).not.toBeInTheDocument()
    expect(screen.queryByText(/Koffi A. Marius/)).not.toBeInTheDocument()
    expect(screen.getByText(/6 étapes/i)).toBeInTheDocument()
  })

  it('ArtisanRequests affiche le timer expires_at et les boutons de transition (#68)', async () => {
    FEATURE_FLAGS.V2_LIFECYCLE_6_STATES = true
    const expiresAt = new Date(Date.now() + 45000).toISOString()
    mockApiGet.mockResolvedValueOnce([
      {
        id: 55,
        order_ref: 'GR-55',
        service_name: 'Fuite Plomberie Cuisine',
        status: 'en_attente',
        expires_at: expiresAt,
        city: 'Porto-Novo',
        price: 15000,
      },
    ])
    mockApiPatch.mockResolvedValueOnce({ status: 'assigne' })
    mockApiGet.mockResolvedValue([])

    render(
      <MemoryRouter>
        <ArtisanRequests />
      </MemoryRouter>
    )

    await waitFor(() => {
      expect(screen.getByText(/Temps restant pour accepter/i)).toBeInTheDocument()
    })

    const acceptBtn = screen.getByRole('button', { name: /Accepter la mission/i })
    fireEvent.click(acceptBtn)

    await waitFor(() => {
      expect(mockApiPatch).toHaveBeenCalledWith('/orders/55/status', { status: 'assigne' })
    })
  })

  it('DashboardOrders permet au client de valider et clôturer une mission terminée (#68)', async () => {
    FEATURE_FLAGS.V2_LIFECYCLE_6_STATES = true
    mockApiGet.mockResolvedValueOnce([
      {
        id: 77,
        order_ref: 'GR-77',
        service_name: 'Réparation Tableau Électrique',
        status: 'terminee',
        city: 'Porto-Novo',
        price: 20000,
        paid_at: '2026-12-15T10:00:00Z',
      },
    ])
    mockApiPatch.mockResolvedValueOnce({ status: 'cloturee' })
    mockApiGet.mockResolvedValueOnce([])

    render(
      <MemoryRouter>
        <DashboardOrders />
      </MemoryRouter>
    )

    await waitFor(() => {
      expect(screen.getByRole('button', { name: /Valider & Clôturer/i })).toBeInTheDocument()
    })

    fireEvent.click(screen.getByRole('button', { name: /Valider & Clôturer/i }))
    await waitFor(() => {
      expect(mockApiPatch).toHaveBeenCalledWith('/orders/77/status', { status: 'cloturee' })
    })
  })

  it('OrderChatPanel charge, envoie des messages et suit les messages non lus (#69)', async () => {
    const msgs = [
      { id: 1, body: 'Bonjour artisan', sender_id: 42, sender_role: 'client', created_at: '2026-12-15T09:00:00Z' },
      { id: 2, body: 'Je suis en route', sender_id: 99, sender_role: 'artisan', created_at: '2026-12-15T09:01:00Z' },
    ]
    expect(computeUnreadMessagesCount(10, msgs, 42)).toBe(1)
    markOrderMessagesRead(10, msgs)
    expect(computeUnreadMessagesCount(10, msgs, 42)).toBe(0)

    mockApiGet.mockResolvedValueOnce({ messages: msgs })
    mockApiPost.mockResolvedValueOnce({
      message: {
        id: 3,
        body: 'Merci à tout de suite',
        sender_id: 42,
        sender_role: 'client',
        created_at: '2026-12-15T09:02:00Z',
      },
    })

    render(<OrderChatPanel orderId={10} orderRef="GR-10" currentUser={{ id: 42 }} />)

    await waitFor(() => {
      expect(screen.getByText('Je suis en route')).toBeInTheDocument()
    })

    fireEvent.change(screen.getByPlaceholderText(/Écrire un message/i), {
      target: { value: 'Merci à tout de suite' },
    })
    fireEvent.click(screen.getByRole('button', { name: /Envoyer/i }))

    await waitFor(() => {
      expect(mockApiPost).toHaveBeenCalledWith('/orders/10/messages', {
        body: 'Merci à tout de suite',
        message: 'Merci à tout de suite',
      })
    })
  })

  it('AdminComplaints expose le Chat Litige pour les réclamations liées à une commande (#69)', async () => {
    FEATURE_FLAGS.V2_ORDER_CHAT = true
    mockApiGet.mockResolvedValueOnce([
      {
        id: 12,
        subject: 'Retard intervention',
        description: 'Besoin arbitrage support',
        status: 'en_attente',
        user: { name: 'Client A', email: 'client@example.com', role: 'client' },
        order: { id: 88, order_ref: 'GR-88' },
      },
    ])

    render(
      <MemoryRouter>
        <AdminComplaints />
      </MemoryRouter>
    )

    await waitFor(() => {
      expect(screen.getByRole('button', { name: /Chat Litige/i })).toBeInTheDocument()
    })
  })
})
