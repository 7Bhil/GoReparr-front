import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import { render, screen, fireEvent, waitFor } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'

import { FEATURE_FLAGS, resetFeatureFlagsForTests } from '@/config/features'
import {
  ALLOWED_SASPAY_HOSTS,
  evaluateSasPayVerification,
  isValidSasPayCheckoutUrl,
  sendSasPayUSSDPush,
  verifySasPayTransaction,
} from '@/services/saspay'
import { KKIAPAY_SANDBOX, verifyKkiapayTransaction } from '@/services/kkiapay'
import { api, fetchSanctumCsrfCookie, getBackendOrigin, SANCTUM_CSRF_ENDPOINT, setToken } from '@/services/api'
import {
  PRIVILEGED_SESSION_TTL_MS,
  isPrivilegedSessionExpired,
  verifySession,
} from '@/services/session'
import { CAPABILITIES, getDefaultRouteForUser, hasCapability } from '@/auth/permissions'
import { subscribeOrderRealtime, resetEchoForTests } from '@/services/realtime'
import { getNextArtisanTransitions } from '@/utils/orderLifecycle'
import DashboardOrder from '@/components/dashboard/DashboardOrder'
import AdminLayout from '@/components/admin/AdminLayout'

vi.mock('@/context/AuthContext', () => ({
  useAuth: () => ({
    user: { id: 15, name: 'Test Mod', role: 'moderator', email: 'mod@goreparr.bj', phone: '97001122' },
    loading: false,
    isAuthenticated: true,
    logout: vi.fn(),
  }),
}))

describe('PR #79 Review & Issues #81-#89 Security & Contract Fixes', () => {
  beforeEach(() => {
    vi.restoreAllMocks()
    resetFeatureFlagsForTests()
    resetEchoForTests()
    localStorage.clear()
    sessionStorage.clear()
  })

  afterEach(() => {
    resetFeatureFlagsForTests()
    resetEchoForTests()
    vi.useRealTimers()
  })

  it('#85 & #100: SasPay exige concordance stricte (order_ref, montant exact, transaction_id) et rejette toute réponse incomplète/incohérente', async () => {
    expect(evaluateSasPayVerification({ success: false, status: 'paid' }).confirmed).toBe(false)
    expect(evaluateSasPayVerification({ success: true, status: 'failed' }).confirmed).toBe(false)
    expect(evaluateSasPayVerification({ success: true, status: 'pending' }).isPending).toBe(true)

    // #100: Référence de commande absente -> refusée (jamais confirmed: true)
    const missingOrder = evaluateSasPayVerification(
      { success: true, status: 'paid', amount: 5000, transaction_id: 'TX-1' },
      { expectedOrderRef: 'GR-100', expectedAmount: 5000, expectedTransactionRef: 'TX-1' }
    )
    expect(missingOrder.confirmed).toBe(false)
    expect(missingOrder.status).toBe('missing_order_ref')

    // #100: Montant absent -> refusé
    const missingAmount = evaluateSasPayVerification(
      { success: true, status: 'paid', order_ref: 'GR-100', transaction_id: 'TX-1' },
      { expectedOrderRef: 'GR-100', expectedAmount: 5000, expectedTransactionRef: 'TX-1' }
    )
    expect(missingAmount.confirmed).toBe(false)
    expect(missingAmount.status).toBe('missing_amount')

    // #100: Référence de commande incohérente -> refusée
    expect(
      evaluateSasPayVerification(
        { success: true, status: 'paid', order_ref: 'GR-999', amount: 5000, transaction_id: 'TX-1' },
        { expectedOrderRef: 'GR-100', expectedAmount: 5000, expectedTransactionRef: 'TX-1' }
      ).reason
    ).toBe('mismatch')

    // #100: Montant inférieur -> refusé
    const lowerAmount = evaluateSasPayVerification(
      { success: true, status: 'paid', order_ref: 'GR-100', amount: 2000, transaction_id: 'TX-1' },
      { expectedOrderRef: 'GR-100', expectedAmount: 5000, expectedTransactionRef: 'TX-1' }
    )
    expect(lowerAmount.confirmed).toBe(false)
    expect(lowerAmount.status).toBe('insufficient_amount')

    // #100: Montant supérieur -> refusé (concordance exacte exigée)
    const higherAmount = evaluateSasPayVerification(
      { success: true, status: 'paid', order_ref: 'GR-100', amount: 7500, transaction_id: 'TX-1' },
      { expectedOrderRef: 'GR-100', expectedAmount: 5000, expectedTransactionRef: 'TX-1' }
    )
    expect(higherAmount.confirmed).toBe(false)
    expect(higherAmount.status).toBe('amount_mismatch')

    // #100: Référence de transaction absente ou incohérente -> refusée
    const missingTx = evaluateSasPayVerification(
      { success: true, status: 'paid', order_ref: 'GR-100', amount: 5000 },
      { expectedOrderRef: 'GR-100', expectedAmount: 5000, expectedTransactionRef: 'TX-1' }
    )
    expect(missingTx.confirmed).toBe(false)
    expect(missingTx.status).toBe('missing_transaction_ref')

    const mismatchedTx = evaluateSasPayVerification(
      { success: true, status: 'paid', order_ref: 'GR-100', amount: 5000, transaction_id: 'TX-OTHER' },
      { expectedOrderRef: 'GR-100', expectedAmount: 5000, expectedTransactionRef: 'TX-1' }
    )
    expect(mismatchedTx.confirmed).toBe(false)
    expect(mismatchedTx.status).toBe('mismatched_transaction')

    // Concordance complète -> confirmé
    expect(
      evaluateSasPayVerification(
        { success: true, status: 'paid', order_ref: 'GR-100', amount: 5000, transaction_id: 'TX-1' },
        { expectedOrderRef: 'GR-100', expectedAmount: 5000, expectedTransactionRef: 'TX-1' }
      ).confirmed
    ).toBe(true)

    expect(ALLOWED_SASPAY_HOSTS).toContain('saspay.bj')
    expect(isValidSasPayCheckoutUrl('https://checkout.saspay.bj/pay/abc')).toBe(true)
    expect(isValidSasPayCheckoutUrl('http://checkout.saspay.bj/pay/abc')).toBe(false)
    expect(isValidSasPayCheckoutUrl('https://evil.example.com/pay/abc')).toBe(false)

    const getSpy = vi.spyOn(api, 'get').mockResolvedValueOnce({ success: true, status: 'paid' })
    await verifySasPayTransaction('tx/slug?with=chars')
    expect(getSpy).toHaveBeenCalledWith('/payments/saspay/verify/tx%2Fslug%3Fwith%3Dchars')

    const postSpy = vi.spyOn(api, 'post').mockResolvedValueOnce({ success: true, data: { id: 'SP-1' } })
    await sendSasPayUSSDPush({ orderRef: 'GR-10', phone: '97001122', network: 'MTN', amount: 15000 })
    const sentPayload = postSpy.mock.calls[0][1]
    expect(sentPayload.amount).toBeUndefined()
    expect(sentPayload.order_ref).toBe('GR-10')
  })

  it('#88: Kkiapay désactive sandbox par défaut et exige un statut explicite du serveur', async () => {
    expect(KKIAPAY_SANDBOX).toBe(false)

    vi.spyOn(api, 'post').mockResolvedValueOnce({ success: true })
    const absentStatus = await verifyKkiapayTransaction({
      transactionId: 'KK-ABSENT',
      orderRef: 'GR-1',
      expectedAmount: 5000,
    })
    expect(absentStatus.verified).toBe(false)
    expect(absentStatus.status).toBe('verification_required')
  })

  it('#83 & #84: Sanctum CSRF cookie sur origin + TTL session privilégiée non réinitialisé au reload', async () => {
    expect(SANCTUM_CSRF_ENDPOINT).toBe(`${getBackendOrigin()}/sanctum/csrf-cookie`)
    expect(getBackendOrigin()).toMatch(/^https?:\/\//)

    const origFetch = globalThis.fetch
    globalThis.fetch = vi.fn().mockResolvedValueOnce({ ok: true, status: 204 })
    await fetchSanctumCsrfCookie()
    expect(globalThis.fetch).toHaveBeenCalledWith(
      `${getBackendOrigin()}/sanctum/csrf-cookie`,
      expect.objectContaining({ credentials: 'include' })
    )
    globalThis.fetch = origFetch

    // TTL dépassé dans sessionStorage ne doit PAS être réinitialisé au verifySession (reload)
    setToken('admin-tok')
    const expiredStartedAt = Date.now() - PRIVILEGED_SESSION_TTL_MS - 5000
    sessionStorage.setItem('goreparr_session_started_at', String(expiredStartedAt))
    localStorage.setItem('goreparr_user', JSON.stringify({ id: 1, role: 'admin', name: 'Admin' }))

    vi.spyOn(api, 'get').mockResolvedValueOnce({ id: 1, role: 'admin', name: 'Admin' })
    const logoutPostSpy = vi.spyOn(api, 'post').mockResolvedValueOnce({ success: true })
    const verified = await verifySession()
    expect(verified).toEqual({ user: null, verified: false })
    expect(logoutPostSpy).toHaveBeenCalledWith('/auth/logout', {}, expect.any(Object))
    expect(isPrivilegedSessionExpired({ role: 'client' })).toBe(false)
  })

  it('#87: RBAC sépare Moderator de PORTAL_ADMIN et masque B2B/Finance non autorisés dans AdminLayout', () => {
    expect(hasCapability({ role: 'moderator' }, CAPABILITIES.PORTAL_ADMIN)).toBe(false)
    expect(getDefaultRouteForUser({ role: 'finance' })).toBe('/direction-financiere')

    render(
      <MemoryRouter initialEntries={['/moderation']}>
        <AdminLayout />
      </MemoryRouter>
    )

    expect(screen.queryByText(/Contrats B2B/i)).not.toBeInTheDocument()
    expect(screen.queryByText(/Direction Financière/i)).not.toBeInTheDocument()
  })

  it('#81 & #86: DashboardOrder utilise travel_fee (jamais 2500 en dur) et omet client price à la création', async () => {
    vi.spyOn(api, 'get').mockImplementation((url) => {
      if (url === '/services') {
        return Promise.resolve({
          data: [
            {
              id: 777,
              domain: 'batiment',
              category: 'Électricité',
              name: 'Intervention sur devis test',
              base_price: 0,
              travel_fee: 0,
              is_quote_required: true,
              is_active: true,
            },
          ],
        })
      }
      return Promise.resolve([])
    })
    const postSpy = vi.spyOn(api, 'post').mockResolvedValueOnce({
      order: { id: 99, order_ref: 'GR-99', price: 0 },
    })

    render(
      <MemoryRouter>
        <DashboardOrder />
      </MemoryRouter>
    )

    await waitFor(() => {
      expect(screen.getAllByText(/Intervention sur devis test/i).length).toBeGreaterThan(0)
    })
    fireEvent.click(screen.getAllByText(/Intervention sur devis test/i)[0])

    fireEvent.click(screen.getByRole('button', { name: /Continuer \(Adresse & Détails\)/i }))
    fireEvent.change(screen.getByPlaceholderText(/pharmacie Camp Guezo/i), {
      target: { value: 'Quartier Kandévié' },
    })
    fireEvent.click(screen.getByRole('button', { name: /Continuer \(Planning\)/i }))
    fireEvent.click(screen.getByRole('button', { name: /Continuer vers la Confirmation/i }))

    await waitFor(() => {
      expect(screen.getByText(/Déterminé sur devis/i)).toBeInTheDocument()
    })
    expect(screen.queryByText(/2\s*500 FCFA/)).not.toBeInTheDocument()

    fireEvent.click(screen.getByRole('button', { name: /Confirmer la demande d'intervention \(Sur devis\)/i }))

    await waitFor(() => {
      expect(postSpy).toHaveBeenCalledWith(
        '/orders',
        expect.objectContaining({
          service_id: 777,
        })
      )
    })
    const createdPayload = postSpy.mock.calls[0][1]
    expect(createdPayload.price).toBeUndefined()
  })

  it('Feature flags désactivés par défaut alignés GoReparr-back/develop et fallback Echo sur subscription_error (Review #7)', () => {
    expect(FEATURE_FLAGS.V2_REALTIME_ECHO).toBe(false)
    expect(FEATURE_FLAGS.V2_LIFECYCLE_6_STATES).toBe(false)
    expect(getNextArtisanTransitions('en_attente')[0].nextStatus).toBe('en_cours')

    vi.useFakeTimers()
    FEATURE_FLAGS.V2_REALTIME_ECHO = true
    const errorHandlers = {}
    window.Echo = {
      private: vi.fn(() => ({
        listen: vi.fn().mockReturnThis(),
        error: vi.fn((cb) => {
          errorHandlers.channelError = cb
          return this
        }),
        subscriptionError: vi.fn((cb) => {
          errorHandlers.subError = cb
          return this
        }),
      })),
      leave: vi.fn(),
    }

    const onPollFallback = vi.fn()
    const onModeChange = vi.fn()
    const unsubscribe = subscribeOrderRealtime(123, {
      fallbackIntervalMs: 2000,
      onPollFallback,
      onModeChange,
    })

    expect(onModeChange).toHaveBeenCalledWith('polling_fallback')
    errorHandlers.subError?.({ status: 403 })
    vi.advanceTimersByTime(4500)
    expect(onPollFallback.mock.calls.length).toBeGreaterThanOrEqual(2)

    unsubscribe()
  })
})
