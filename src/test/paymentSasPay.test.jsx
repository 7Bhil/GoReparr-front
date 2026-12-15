import { describe, it, expect, vi, beforeEach } from 'vitest'
import SASPAY_CONFIG, { initializeSasPayPayment, verifySasPayTransaction } from '@/services/saspay'
import { api } from '@/services/api'

describe('Passerelle de Paiement SasPay Integration Unit Tests', () => {

  beforeEach(() => {
    vi.restoreAllMocks()
  })

  it('devrait contenir la configuration API SasPay (devise & URL backend)', () => {
    expect(SASPAY_CONFIG.backendApiUrl).toContain('/payments/saspay')
    expect(SASPAY_CONFIG.currency).toBe('XOF')
    expect(SASPAY_CONFIG.merchantName).toContain('GoRéparr')
  })

  it('devrait initialiser une session de paiement SasPay avec succès', async () => {
    vi.spyOn(api, 'post').mockResolvedValueOnce({
      success: true,
      transaction_id: 'SAS-889900',
      status: 'PENDING',
      checkout_url: 'https://link.saspay.me/lvo07juzncu?amount=15000'
    })

    const res = await initializeSasPayPayment({
      amount: 15000,
      orderRef: 'GR-2026-8899',
      customerPhone: '+229 01 46 04 64 06',
      customerName: 'Client Porto-Novo'
    })

    expect(res.success).toBe(true)
    expect(['SUCCESS', 'PENDING_USER_PIN']).toContain(res.status)
    expect(res.amount).toBe(15000)
    expect(res.currency).toBe('XOF')
    expect(res.transactionRef).toContain('SAS-')
    expect(res.paymentUrl).toContain('https://link.saspay.me/')
  })

  it('devrait vérifier le statut d\'une transaction SasPay', async () => {
    vi.spyOn(api, 'get').mockResolvedValueOnce({
      success: true,
      status: 'PAID',
      reference: 'SAS-123456'
    })

    const res = await verifySasPayTransaction('SAS-123456')
    expect(res.success).toBe(true)
    expect(res.status).toBe('PAID')
    expect(res.reference).toBe('SAS-123456')
  })

  it('ne retourne jamais un statut PAID si la vérification backend SasPay échoue (réseau/5xx)', async () => {
    vi.spyOn(api, 'get').mockRejectedValueOnce(new Error('Network offline'))

    const res = await verifySasPayTransaction('SAS-OFFLINE-1')
    expect(res.success).toBe(false)
    expect(res.status).not.toBe('PAID')
  })

})
