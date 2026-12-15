import { describe, it, expect, vi, beforeEach } from 'vitest'
import { render, screen, fireEvent, waitFor } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import LoginFormCard, { MAX_LOGIN_ATTEMPTS } from '@/components/auth/LoginFormCard'
import SignupFormCard from '@/components/auth/SignupFormCard'
import { classifyServicePricing } from '@/data/servicesCatalog'
import { generateQrMatrix, buildOrderQrPayload, verifyOrderQrInput } from '@/utils/qrCode'
import { computeMonthlyLoyaltyStatus } from '@/services/loyalty'

const mockLogin = vi.fn()
const mockRegister = vi.fn()

vi.mock('@/context/AuthContext', () => ({
  useAuth: () => ({
    login: mockLogin,
    register: mockRegister,
    user: null,
    isAuthenticated: false,
  }),
}))

describe('PR #61 Review Fixes', () => {
  beforeEach(() => {
    localStorage.clear()
    vi.clearAllMocks()
  })

  it('distingue indisponibilité service vs identifiants et persiste le cooldown après 5 échecs', async () => {
    const netErr = new Error('Network error')
    netErr.isNetworkError = true
    mockLogin.mockRejectedValueOnce(netErr)

    const { unmount } = render(
      <MemoryRouter>
        <LoginFormCard onSwitchToSignup={vi.fn()} />
      </MemoryRouter>
    )

    fireEvent.change(screen.getByLabelText(/Email ou téléphone/i), {
      target: { value: 'client@goreparr.bj' },
    })
    fireEvent.change(screen.getByLabelText(/Mot de passe \*/i), {
      target: { value: 'PassTest123!' },
    })
    fireEvent.click(screen.getByRole('button', { name: /Se connecter/i }))

    await waitFor(() => {
      expect(screen.getByText(/Service temporairement indisponible/i)).toBeInTheDocument()
    })
    // Les champs saisis sont conservés
    expect(screen.getByLabelText(/Email ou téléphone/i)).toHaveValue('client@goreparr.bj')

    // 5 échecs d'identifiants -> cooldown persistant au rechargement
    const credErr = new Error('Unauthorized')
    credErr.status = 401
    mockLogin.mockRejectedValue(credErr)

    for (let i = 0; i < MAX_LOGIN_ATTEMPTS; i += 1) {
      fireEvent.click(screen.getByRole('button', { name: /Se connecter/i }))
      await waitFor(() => expect(mockLogin).toHaveBeenCalledTimes(i + 2))
    }

    await waitFor(() => {
      expect(screen.getByText(/Trop de tentatives échouées/i)).toBeInTheDocument()
    })

    // Simule un refresh complet du composant
    unmount()
    render(
      <MemoryRouter>
        <LoginFormCard onSwitchToSignup={vi.fn()} />
      </MemoryRouter>
    )

    expect(screen.getByText(/Trop de tentatives échouées/i)).toBeInTheDocument()
    expect(screen.getByRole('button', { name: /Réessayer dans/i })).toBeDisabled()
  })

  it('valide l\'âge >= 18 ans, limite la taille des champs et affiche les erreurs inline dans SignupFormCard', () => {
    const setStep = vi.fn()
    render(
      <MemoryRouter>
        <SignupFormCard
          step={1}
          setStep={setStep}
          showSuccess={false}
          setShowSuccess={vi.fn()}
          onSwitchToLogin={vi.fn()}
        />
      </MemoryRouter>
    )

    fireEvent.change(screen.getByPlaceholderText('Ex: Kpodé'), { target: { value: 'Kpodé' } })
    fireEvent.change(screen.getByPlaceholderText('Ex: Jean'), { target: { value: 'Jean' } })
    const minorYear = new Date().getFullYear() - 12
    const dateInput = document.querySelector('input[type="date"]')
    fireEvent.change(dateInput, { target: { value: `${minorYear}-05-10` } })

    fireEvent.click(screen.getByRole('button', { name: /Continuer/i }))
    expect(screen.getByText(/au moins 18 ans/i)).toBeInTheDocument()
    expect(setStep).not.toHaveBeenCalled()

    // Corriger la date -> l'erreur disparaît immédiatement
    fireEvent.change(dateInput, { target: { value: '1995-05-10' } })
    expect(screen.queryByText(/au moins 18 ans/i)).not.toBeInTheDocument()

    fireEvent.click(screen.getByRole('button', { name: /Continuer/i }))
    expect(setStep).toHaveBeenCalledWith(2)
  })

  it('classe correctement les prestations en Prix fixe, Selon diagnostic et Sur devis', () => {
    const fixed = classifyServicePricing({ name: 'Pose de ventilateurs', base_price: '2500.00', is_quote_required: false })
    expect(fixed.pricingType).toBe('fixed')
    expect(fixed.formattedPrice).toContain('2')

    const diag = classifyServicePricing({ name: 'Recherche et réparation de pannes', base_price: '4000.00', is_quote_required: false })
    expect(diag.pricingType).toBe('diagnostic')
    expect(diag.formattedPrice).toMatch(/À partir de/i)

    const quote = classifyServicePricing({ name: 'Construction générale', base_price: '5000.00', is_quote_required: true })
    expect(quote.pricingType).toBe('quote')
    expect(quote.formattedPrice).toBe('Sur devis')
  })

  it('génère un QR code scannable et vérifie le code client/artisan', () => {
    const qr = buildOrderQrPayload({ orderRef: 'GR-2026-0418', clientName: 'Amina' })
    const matrix = generateQrMatrix(qr.payload)
    expect(matrix.length).toBeGreaterThanOrEqual(21)
    expect(matrix.length).toBe(matrix[0].length)

    expect(verifyOrderQrInput(qr.code, { orderRef: 'GR-2026-0418' })).toBe(true)
    expect(verifyOrderQrInput(qr.payload, { orderRef: 'GR-2026-0418' })).toBe(true)
    expect(verifyOrderQrInput('WRONG1', { orderRef: 'GR-2026-0418' })).toBe(false)
  })

  it('synchronise les bons de réduction déjà utilisés à partir des commandes serveur (multi-téléphone)', () => {
    const now = new Date('2026-12-15T12:00:00Z')
    const orders = Array.from({ length: 10 }, (_, idx) => ({
      id: idx + 1,
      status: 'terminee',
      paid_at: '2026-12-05T10:00:00Z',
      price: 10000,
      ...(idx === 9 ? { coupon_code: 'FID-202612-01' } : {}),
    }))

    // localStorage vide (ex: 2e téléphone) -> le code utilisé sur le serveur reste marqué used
    const status = computeMonthlyLoyaltyStatus(orders, { now })
    expect(status.vouchers[0].status).toBe('used')
    expect(status.activeVouchers).toHaveLength(0)
  })
})
