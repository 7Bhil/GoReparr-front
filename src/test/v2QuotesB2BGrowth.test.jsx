import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import { render, screen, fireEvent, waitFor } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { FEATURE_FLAGS, resetFeatureFlagsForTests } from '@/config/features'

const mockApiGet = vi.fn()
const mockApiPost = vi.fn()
const mockApiPatch = vi.fn()
const mockSendSasPay = vi.fn()
const mockVerifySasPay = vi.fn()

vi.mock('@/services/api', () => ({
  getToken: vi.fn(() => 'test-token'),
  setToken: vi.fn(),
  removeToken: vi.fn(),
  api: {
    get: (...args) => mockApiGet(...args),
    post: (...args) => mockApiPost(...args),
    patch: (...args) => mockApiPatch(...args),
  },
}))

vi.mock('@/services/saspay', async () => {
  const actual = await vi.importActual('@/services/saspay')
  return {
    ...actual,
    sendSasPayUSSDPush: (...args) => mockSendSasPay(...args),
    verifySasPayTransaction: (...args) => mockVerifySasPay(...args),
  }
})

vi.mock('@/context/AuthContext', () => ({
  useAuth: () => ({
    user: { id: 10, name: 'Test Growth', email: 'test@goreparr.bj', phone: '+22901990000', role: 'admin' },
    loading: false,
    isAuthenticated: true,
    logout: vi.fn(),
  }),
}))

import OrderQuotePanel from '@/components/shared/OrderQuotePanel'
import DashboardReferral from '@/components/dashboard/DashboardReferral'
import AdminB2BContracts from '@/components/admin/AdminB2BContracts'
import DashboardOrder from '@/components/dashboard/DashboardOrder'

describe('Lot V2.3 — Devis complémentaires, Photos avant/après, Promo, Parrainage & B2B (#73, #74)', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    resetFeatureFlagsForTests()
  })

  afterEach(() => {
    resetFeatureFlagsForTests()
  })

  it('OrderQuotePanel permet à l artisan de soumettre un devis complémentaire (#73)', async () => {
    mockApiGet.mockResolvedValue({ quotes: [], photos: [] })
    mockApiPost.mockResolvedValueOnce({ id: 301 })

    render(<OrderQuotePanel orderId={50} orderRef="GR-50" role="artisan" user={{ id: 2 }} />)

    await waitFor(() => expect(screen.getByPlaceholderText(/Désignation pièce/i)).toBeInTheDocument())

    fireEvent.change(screen.getByPlaceholderText(/Désignation pièce/i), {
      target: { value: 'Compresseur Split 1.5CV' },
    })
    fireEvent.change(screen.getByPlaceholderText(/Prix U\./i), {
      target: { value: '45000' },
    })

    fireEvent.click(screen.getByRole('button', { name: /Soumettre le devis au client/i }))

    await waitFor(() => {
      expect(mockApiPost).toHaveBeenCalledWith('/orders/50/quotes', {
        items: [{ label: 'Compresseur Split 1.5CV', quantity: 1, unit_price: 45000 }],
        note: '',
      })
    })
  })

  it('OrderQuotePanel permet au client d approuver et régler un devis complémentaire via SasPay (#73)', async () => {
    mockApiGet.mockResolvedValue({
      quotes: [
        {
          id: 88,
          status: 'pending',
          total_amount: 12000,
          items: [{ label: 'Condensateur', quantity: 1, unit_price: 12000 }],
        },
      ],
      photos: [
        { id: 1, stage: 'before', url: 'https://example.com/before.jpg' },
        { id: 2, stage: 'after', url: 'https://example.com/after.jpg' },
      ],
    })
    mockSendSasPay.mockResolvedValueOnce({ success: true, transactionId: 'TX-QUOTE-88' })
    mockVerifySasPay.mockResolvedValueOnce({
      success: true,
      status: 'paid',
      order_ref: 'GR-51-Q88',
      transaction_id: 'TX-QUOTE-88',
      data: { amount: 12000, status: 'paid', order_ref: 'GR-51-Q88', transaction_id: 'TX-QUOTE-88' },
    })
    mockApiPost.mockResolvedValueOnce({ status: 'approved' })

    render(
      <OrderQuotePanel
        orderId={51}
        orderRef="GR-51"
        role="client"
        user={{ id: 10, phone: '97001122', name: 'Client Bénin' }}
      />
    )

    await waitFor(() => expect(screen.getAllByText(/12\s*000 FCFA/).length).toBeGreaterThan(0))

    fireEvent.click(screen.getByRole('button', { name: /Approuver & Payer via SasPay/i }))
    fireEvent.click(screen.getByRole('button', { name: /Lancer USSD/i }))

    await waitFor(() => {
      expect(mockSendSasPay).toHaveBeenCalledWith(expect.objectContaining({ amount: 12000 }))
    })

    fireEvent.click(screen.getByRole('button', { name: /Confirmer l'approbation & le paiement/i }))

    await waitFor(() => {
      expect(mockVerifySasPay).toHaveBeenCalledWith('TX-QUOTE-88')
      expect(mockApiPost).toHaveBeenCalledWith('/orders/51/quotes/88/approve', {
        payment_ref: 'TX-QUOTE-88',
        network: 'MTN',
      })
    })
  })

  it('DashboardOrder applique un code promo avec calcul serveur dans le récapitulatif (#74)', async () => {
    FEATURE_FLAGS.V2_PROMO_CODES = true
    mockApiGet.mockResolvedValueOnce({ data: [] })
    mockApiPost.mockResolvedValueOnce({
      code: 'BENIN20',
      discount_amount: 2000,
      final_amount: 8000,
      label: '-20% fidélité',
    })

    render(
      <MemoryRouter>
        <DashboardOrder />
      </MemoryRouter>
    )

    // Step 1 -> Step 2 -> Step 3 -> Step 4 Récapitulatif
    fireEvent.click(screen.getByRole('button', { name: /Continuer \(Adresse & Détails\)/i }))
    fireEvent.change(screen.getByPlaceholderText(/pharmacie Camp Guezo/i), {
      target: { value: 'Quartier Djassin' },
    })
    fireEvent.click(screen.getByRole('button', { name: /Continuer \(Planning\)/i }))
    fireEvent.click(screen.getByRole('button', { name: /Continuer vers la Confirmation/i }))

    await waitFor(() => expect(screen.getByPlaceholderText(/BIENVENUE10/i)).toBeInTheDocument())

    fireEvent.change(screen.getByPlaceholderText(/BIENVENUE10/i), {
      target: { value: 'benin20' },
    })
    fireEvent.click(screen.getByRole('button', { name: /Appliquer/i }))

    await waitFor(() => {
      expect(mockApiPost).toHaveBeenCalledWith(
        '/promo-codes/validate',
        expect.objectContaining({
          code: 'BENIN20',
          domain: 'batiment',
        })
      )
      expect(screen.getAllByText(/8\s*000 FCFA/).length).toBeGreaterThan(0)
    })
  })

  it('DashboardReferral affiche le code parrainage et la cagnotte client (#74)', async () => {
    mockApiGet.mockResolvedValueOnce({
      referral_code: 'PARRAIN-PORTO-99',
      referrals_count: 3,
      reward_balance: 3000,
      referrals: [{ id: 1, name: 'Filleul Dossou', bonus_amount: 1000 }],
    })

    render(<DashboardReferral />)

    await waitFor(() => {
      expect(screen.getByText('PARRAIN-PORTO-99')).toBeInTheDocument()
      expect(screen.getByText(/3\s*000 FCFA/)).toBeInTheDocument()
      expect(screen.getByText('Filleul Dossou')).toBeInTheDocument()
    })
  })

  it('AdminB2BContracts gère la liste et la création des contrats mensuels B2B dans /go (#74)', async () => {
    mockApiGet.mockResolvedValueOnce({
      contracts: [
        {
          id: 5,
          company_name: 'Hôtel Azalaï Cotonou',
          contact_name: 'M. Kossi',
          contact_email: 'kossi@azalai.bj',
          domain: 'Climatisation & Électricité',
          monthly_fee: 350000,
          status: 'active',
        },
      ],
    })
    mockApiPost.mockResolvedValueOnce({ message: 'Facture mensuelle générée.' })

    render(<AdminB2BContracts />)

    await waitFor(() => {
      expect(screen.getByText('Hôtel Azalaï Cotonou')).toBeInTheDocument()
    })

    fireEvent.click(screen.getByRole('button', { name: /Facturer mois/i }))
    await waitFor(() => {
      expect(mockApiPost).toHaveBeenCalledWith('/admin/b2b-contracts/5/invoice', {})
    })
  })
})
