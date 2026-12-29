import { describe, it, expect, vi, beforeEach } from 'vitest'
import { render, screen, fireEvent, waitFor } from '@testing-library/react'
import { MemoryRouter, Routes, Route } from 'react-router-dom'
import { api, clearApiCache } from '@/services/api'
import { CAPABILITIES, getDefaultRouteForUser, hasCapability } from '@/auth/permissions'
import * as kkiapayService from '@/services/kkiapay'
import WhatsAppOrderContinuePage from '@/pages/WhatsAppOrderContinuePage'
import WholesalerPortalPage from '@/pages/WholesalerPortalPage'
import DiasporaPortalPage from '@/pages/DiasporaPortalPage'

vi.mock('@/context/AuthContext', () => ({
  useAuth: () => ({
    user: { id: 40, name: 'Magasinier Cotonou', role: 'wholesaler', email: 'stock@grossiste.bj' },
    loading: false,
    isAuthenticated: true,
    logout: vi.fn(),
  }),
}))

describe('Lot V2.4 — WhatsApp (#90), Portail Grossistes (#91) & Portail Diaspora (#92)', () => {
  beforeEach(() => {
    vi.restoreAllMocks()
    clearApiCache()
  })

  it('#90: reprend une commande WhatsApp via deep-link token, affiche la fiche artisan et valide la clôture OTP 4 chiffres', async () => {
    vi.spyOn(api, 'get').mockResolvedValueOnce({
      order_id: 501,
      order_ref: 'GR-WA-501',
      service_name: 'Dépannage climatisation',
      domain: 'Froid & Clim',
      city: 'Cotonou',
      neighborhood: 'Akpakpa',
      latitude: 6.3654,
      longitude: 2.4567,
      travel_fee: 2000,
      artisan: {
        name: 'Koffi Mensah',
        rating: 4.9,
        eta_minutes: 25,
        specialty: 'Frigoriste certifié',
      },
    })
    const postSpy = vi.spyOn(api, 'post').mockResolvedValueOnce({
      success: true,
      verified: true,
      status: 'cloturee',
      receipt: { invoice_id: 88, warranty_days: 30 },
    })

    render(
      <MemoryRouter initialEntries={['/order/continue/wa-tok-501']}>
        <Routes>
          <Route path="/order/continue/:token" element={<WhatsAppOrderContinuePage />} />
        </Routes>
      </MemoryRouter>
    )

    await waitFor(() => {
      expect(screen.getByText(/Dépannage climatisation/i)).toBeInTheDocument()
    })
    expect(screen.getByTestId('whatsapp-artisan-card')).toHaveTextContent('Koffi Mensah')
    expect(screen.getByTestId('whatsapp-artisan-card')).toHaveTextContent('ETA 25 min')

    fireEvent.change(screen.getByLabelText(/Code OTP de clôture/i), { target: { value: '4829' } })
    fireEvent.click(screen.getByRole('button', { name: /Valider la clôture OTP/i }))

    await waitFor(() => {
      expect(screen.getByTestId('otp-confirmed-box')).toBeInTheDocument()
    })
    expect(postSpy).toHaveBeenCalledWith(
      '/orders/501/confirm-otp',
      expect.objectContaining({ otp: '4829', whatsapp_token: 'wa-tok-501' })
    )
    expect(screen.getByRole('button', { name: /Télécharger le reçu PDF de garantie/i })).toBeInTheDocument()
  })

  it('#91: contrôle le rôle wholesaler, vérifie un bon QR, valide la remise et bloque le rejeu (already_used)', async () => {
    expect(hasCapability({ role: 'wholesaler' }, CAPABILITIES.PORTAL_WHOLESALER)).toBe(true)
    expect(hasCapability({ role: 'client' }, CAPABILITIES.PORTAL_WHOLESALER)).toBe(false)
    expect(getDefaultRouteForUser({ role: 'wholesaler' })).toBe('/grossiste')

    vi.spyOn(api, 'get').mockResolvedValueOnce({ data: [] })
    const postSpy = vi
      .spyOn(api, 'post')
      .mockResolvedValueOnce({
        voucher: {
          code: 'GR-VCH-9482',
          status: 'valid',
          order_ref: 'GR-701',
          covered_amount: 18500,
          artisan: { name: 'Sègbéya Électricité', trade: 'Électricien' },
          parts: [{ name: 'Disjoncteur 32A', quantity: 2, unit_price: 9250 }],
        },
      })
      .mockResolvedValueOnce({
        success: true,
        otp_sent: true,
        expires_in: 600,
        message: 'Code OTP envoyé à l’artisan.',
      })
      .mockResolvedValueOnce({
        success: true,
        voucher: { code: 'GR-VCH-9482', status: 'already_used', redeemed_at: '2026-12-17T02:00:00Z' },
      })
      .mockResolvedValueOnce({
        voucher: {
          code: 'GR-VCH-9482',
          status: 'already_used',
          message: 'Ce bon a déjà été encaissé (anti-rejeu).',
        },
      })

    render(
      <MemoryRouter initialEntries={['/grossiste']}>
        <WholesalerPortalPage />
      </MemoryRouter>
    )

    fireEvent.change(screen.getByLabelText(/Code bon grossiste/i), { target: { value: 'GR-VCH-9482' } })
    fireEvent.click(screen.getByRole('button', { name: /^Vérifier$/i }))

    await waitFor(() => {
      expect(screen.getByTestId('wholesaler-voucher-card')).toHaveTextContent('Sègbéya Électricité')
    })
    expect(screen.getByTestId('wholesaler-voucher-card')).toHaveTextContent('Disjoncteur 32A')
    expect(screen.getByTestId('wholesaler-voucher-card')).toHaveTextContent('18 500 FCFA')

    // Double authentification : demander le code OTP à l'artisan puis le saisir
    fireEvent.click(screen.getByRole('button', { name: /Demander le code OTP/i }))
    await waitFor(() => {
      expect(screen.getByTestId('wholesaler-feedback')).toHaveTextContent(/Code OTP envoyé/i)
    })
    fireEvent.change(screen.getByPlaceholderText('••••'), { target: { value: '4829' } })

    fireEvent.click(screen.getByRole('button', { name: /Valider la remise des pièces/i }))
    await waitFor(() => {
      expect(screen.getByTestId('wholesaler-feedback')).toHaveTextContent(/Remise des pièces validée/i)
    })

    // Tentative de rejeu sur le même code -> refusée et bouton de remise absent
    fireEvent.click(screen.getByRole('button', { name: /^Vérifier$/i }))
    await waitFor(() => {
      expect(screen.getByTestId('wholesaler-feedback')).toHaveTextContent(/anti-rejeu/i)
    })
    expect(screen.queryByRole('button', { name: /Valider la remise des pièces/i })).not.toBeInTheDocument()
    expect(postSpy).toHaveBeenCalledTimes(4)
  })

  it('#92: crée une commande Diaspora pour un proche sans montant libre client et règle par carte avec montant verrouillé serveur', async () => {
    vi.spyOn(api, 'get').mockResolvedValueOnce({
      data: [{ id: 12, name: 'Réparation fuite plomberie', domain: 'batiment', base_price: 15000, is_quote_required: false }],
    })
    const postSpy = vi.spyOn(api, 'post').mockResolvedValueOnce({
      order: {
        id: 808,
        order_ref: 'GR-DIA-808',
        price: 15000,
        media: {
          before: [{ url: 'https://cdn.goreparr.com/before.jpg', type: 'image/jpeg' }],
          after: [{ url: 'https://cdn.goreparr.com/after.mp4', type: 'video/mp4' }],
        },
      },
    })
    const kkiapaySpy = vi.spyOn(kkiapayService, 'openKkiapayPayment').mockResolvedValueOnce({
      verified: true,
      status: 'verified',
      transactionId: 'KK-DIA-808',
    })

    render(
      <MemoryRouter initialEntries={['/diaspora']}>
        <DiasporaPortalPage />
      </MemoryRouter>
    )

    fireEvent.change(screen.getByPlaceholderText(/Maman Akouavi/i), { target: { value: 'Maman Akouavi' } })
    fireEvent.change(screen.getByPlaceholderText(/01 97 00 11 22/i), { target: { value: '0197001122' } })
    fireEvent.change(screen.getByPlaceholderText(/Haie Vive/i), { target: { value: 'Fidjrossè Plage' } })

    fireEvent.click(screen.getByRole('button', { name: /Créer la commande Diaspora/i }))

    await waitFor(() => {
      expect(postSpy).toHaveBeenCalledWith(
        '/orders',
        expect.objectContaining({
          mode: 'diaspora',
          beneficiary: expect.objectContaining({ name: 'Maman Akouavi', phone: '0197001122' }),
        })
      )
    })
    // Aucun champ price/amount libre envoyé côté client
    const payload = postSpy.mock.calls[0][1]
    expect(payload.price).toBeUndefined()
    expect(payload.amount).toBeUndefined()

    await waitFor(() => {
      expect(screen.getByTestId('diaspora-locked-amount')).toHaveTextContent('15 000 FCFA')
    })
    expect(screen.getByTestId('diaspora-gallery')).toHaveTextContent(/Avant intervention/i)
    expect(screen.getByTestId('diaspora-gallery')).toHaveTextContent(/Après intervention/i)

    fireEvent.click(screen.getByRole('button', { name: /Payer par carte Visa \/ Mastercard/i }))
    await waitFor(() => {
      expect(screen.getByTestId('diaspora-payment-verified')).toBeInTheDocument()
    })
    expect(kkiapaySpy).toHaveBeenCalledWith(expect.objectContaining({ amount: 15000, orderRef: 'GR-DIA-808' }))
  })
})
