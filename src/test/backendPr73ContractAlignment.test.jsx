import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import { render, screen, fireEvent, waitFor } from '@testing-library/react'
import { MemoryRouter, Routes, Route } from 'react-router-dom'
import { api, clearApiCache, getCachedEtag } from '@/services/api'
import AdminPayments from '@/components/admin/AdminPayments'
import ArtisanRequests from '@/components/artisan/ArtisanRequests'
import OrderQuotePanel from '@/components/shared/OrderQuotePanel'
import OrderChatPanel from '@/components/shared/OrderChatPanel'
import AdminB2BContracts from '@/components/admin/AdminB2BContracts'
import WhatsAppOrderContinuePage from '@/pages/WhatsAppOrderContinuePage'

vi.mock('@/context/AuthContext', () => ({
  useAuth: () => ({
    user: { id: 10, name: 'Admin Principal', role: 'admin', email: 'admin@goreparr.bj', phone: '0197001122' },
    loading: false,
    isAuthenticated: true,
    logout: vi.fn(),
  }),
}))

describe('Alignement contrats Backend PR #73 — Issues #101 à #107', () => {
  const origFetch = globalThis.fetch

  beforeEach(() => {
    vi.restoreAllMocks()
    clearApiCache()
  })

  afterEach(() => {
    globalThis.fetch = origFetch
    clearApiCache()
  })

  it('#101: AdminPayments appelle /disburse (jamais /approve), affiche requires_second_approval et bloque le même validateur', async () => {
    vi.spyOn(api, 'get').mockImplementation((url) => {
      if (url === '/admin/payouts') {
        return Promise.resolve({
          data: [
            {
              id: 41,
              payout_ref: 'PAY-41',
              amount: 75000,
              status: 'pending',
              provider: 'MTN',
              artisan: { workshop_name: 'Atelier Alpha' },
            },
            {
              id: 42,
              payout_ref: 'PAY-42',
              amount: 85000,
              status: 'awaiting_second_approval',
              requires_second_approval: true,
              first_approved_by: 10,
              first_approver_name: 'Admin Principal',
              first_approved_at: '2026-12-20T10:00:00Z',
              provider: 'Moov',
              artisan: { workshop_name: 'Atelier Beta' },
            },
          ],
        })
      }
      return Promise.resolve({ financials: {}, payouts: {} })
    })

    const postSpy = vi.spyOn(api, 'post').mockResolvedValueOnce({
      success: true,
      disbursed: false,
      status: 'awaiting_second_approval',
      requires_second_approval: true,
      data: { id: 41, status: 'awaiting_second_approval', first_approved_by: 10, first_approver_name: 'Admin Principal' },
    })

    render(
      <MemoryRouter>
        <AdminPayments />
      </MemoryRouter>
    )

    await waitFor(() => {
      expect(screen.getByText('PAY-41')).toBeInTheDocument()
    })

    // PAY-42 déjà validé en 1er par user id=10 -> bouton Valider bloqué
    expect(screen.getByTestId('payout-same-approver-lock-42')).toHaveTextContent(/2e validateur différent requis/i)
    expect(screen.getByTestId('payout-first-approver-42')).toHaveTextContent(/Admin Principal/i)

    // Cliquer sur Décaisser / Approuver pour PAY-41 -> appelle /disburse (et jamais /approve)
    fireEvent.click(screen.getByRole('button', { name: /Décaisser \/ Approuver/i }))

    await waitFor(() => {
      expect(postSpy).toHaveBeenCalledWith('/admin/payouts/41/disburse', {})
    })
    expect(postSpy.mock.calls.some(([u]) => String(u).includes('/approve'))).toBe(false)
    expect(screen.getByTestId('payout-action-feedback')).toHaveTextContent(/2e approbation/i)
  })

  it('#102: ArtisanRequests permet de refuser une offre en attente via POST /orders/:id/offer/decline', async () => {
    vi.spyOn(api, 'get').mockResolvedValue({
      orders: [
        {
          id: 305,
          order_ref: 'GR-305',
          service_name: 'Dépannage électrique urgent',
          status: 'en_attente',
          city: 'Cotonou',
          expires_at: new Date(Date.now() + 90_000).toISOString(),
        },
      ],
    })
    const postSpy = vi.spyOn(api, 'post').mockResolvedValueOnce({ success: true })

    render(
      <MemoryRouter>
        <ArtisanRequests />
      </MemoryRouter>
    )

    await waitFor(() => {
      expect(screen.getByRole('button', { name: /Refuser l'offre/i })).toBeInTheDocument()
    })

    fireEvent.click(screen.getByRole('button', { name: /Refuser l'offre/i }))
    await waitFor(() => {
      expect(postSpy).toHaveBeenCalledWith('/orders/305/offer/decline', {})
    })
  })

  it('#103: OrderQuotePanel affiche pending_payment après POST /quotes/:id/pay sans marquer Payé sur simple HTTP 200', async () => {
    vi.spyOn(api, 'get').mockResolvedValue({
      quotes: [
        {
          id: 92,
          status: 'approved',
          total_amount: 14000,
          items: [{ label: 'Thermostat', quantity: 1, unit_price: 14000 }],
        },
      ],
      photos: [],
    })
    const postSpy = vi.spyOn(api, 'post').mockResolvedValueOnce({
      success: true,
      status: 'pending_payment',
      message: 'Initiation SasPay envoyée, en attente du webhook.',
    })

    render(<OrderQuotePanel orderId={60} orderRef="GR-60" role="client" user={{ id: 10, phone: '0197001122' }} />)

    await waitFor(() => {
      expect(screen.getByRole('button', { name: /Payer ce devis via SasPay/i })).toBeInTheDocument()
    })
    fireEvent.click(screen.getByRole('button', { name: /Payer ce devis via SasPay/i }))

    await waitFor(() => {
      expect(postSpy).toHaveBeenCalledWith('/orders/60/quotes/92/pay', expect.objectContaining({ phone: '0197001122' }))
    })
    expect(screen.getByTestId('quote-card-92')).toHaveTextContent(/Paiement en attente de confirmation/i)
    expect(screen.getByTestId('quote-card-92')).not.toHaveTextContent(/Payé & Confirmé/i)
  })

  it('#106: gère ETag / If-None-Match 304 sur GET /services et bloque la double facturation B2B + création code promo en majuscules', async () => {
    globalThis.fetch = vi
      .fn()
      .mockResolvedValueOnce({
        ok: true,
        status: 200,
        headers: { get: (h) => (h.toLowerCase() === 'etag' ? '"svc-v1"' : null) },
        json: () => Promise.resolve({ data: [{ id: 1, name: 'Plomberie' }] }),
      })
      .mockResolvedValueOnce({
        ok: false,
        status: 304,
        headers: { get: (h) => (h.toLowerCase() === 'etag' ? '"svc-v1"' : null) },
        json: () => Promise.resolve({}),
      })

    const first = await api.get('/services')
    expect(first.data[0].name).toBe('Plomberie')
    expect(getCachedEtag('/services')).toBe('"svc-v1"')

    const second = await api.get('/services')
    expect(second.data[0].name).toBe('Plomberie')
    expect(globalThis.fetch.mock.calls[1][1].headers['If-None-Match']).toBe('"svc-v1"')

    // B2B anti-doublon facture + promo uppercase
    vi.spyOn(api, 'get').mockImplementation((url) => {
      if (url === '/b2b/contracts') {
        return Promise.resolve({
          contracts: [
            {
              id: 5,
              company_name: 'Hôtel Bénin Royal',
              contact_name: 'Directeur',
              monthly_fee_xof: 250000,
              status: 'active',
              last_invoiced_at: new Date().toISOString(),
            },
          ],
        })
      }
      return Promise.resolve({ promo_codes: [] })
    })
    const promoPostSpy = vi.spyOn(api, 'post').mockResolvedValueOnce({ success: true })

    render(<AdminB2BContracts />)

    await waitFor(() => {
      expect(screen.getByText('Hôtel Bénin Royal')).toBeInTheDocument()
    })
    expect(screen.getByRole('button', { name: /Déjà facturé ce mois/i })).toBeDisabled()

    fireEvent.change(screen.getByLabelText(/Code promo/i), { target: { value: 'noel2026' } })
    fireEvent.click(screen.getByRole('button', { name: /Créer code promo/i }))
    await waitFor(() => {
      expect(promoPostSpy).toHaveBeenCalledWith(
        '/admin/promo-codes',
        expect.objectContaining({ code: 'NOEL2026' })
      )
    })
  })

  it('#107: OrderChatPanel masque strictement les messages type=arbitration aux non-staff et /orders/:id charge le deep link WhatsApp', async () => {
    vi.spyOn(api, 'get').mockResolvedValueOnce({
      messages: [
        { id: 1, type: 'message', body: 'Bonjour, je suis en route', sender_name: 'Artisan' },
        { id: 2, type: 'arbitration', body: 'Note interne arbitrage admin confidentielle', sender_name: 'Support' },
      ],
    })

    render(
      <OrderChatPanel
        orderId={77}
        orderRef="GR-77"
        currentUser={{ id: 5, role: 'client', name: 'Client' }}
      />
    )

    await waitFor(() => {
      expect(screen.getByText(/Bonjour, je suis en route/i)).toBeInTheDocument()
    })
    expect(screen.queryByText(/Note interne arbitrage/i)).not.toBeInTheDocument()

    // Deep-link /orders/:id (WhatsApp) -> affiche erreur propre si commande introuvable
    vi.spyOn(api, 'get').mockRejectedValueOnce(new Error('Commande introuvable'))
    render(
      <MemoryRouter initialEntries={['/orders/9999']}>
        <Routes>
          <Route path="/orders/:id" element={<WhatsAppOrderContinuePage />} />
        </Routes>
      </MemoryRouter>
    )
    await waitFor(() => {
      expect(screen.getByText(/Commande introuvable/i)).toBeInTheDocument()
    })
  })
})
