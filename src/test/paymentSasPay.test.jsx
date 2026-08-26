import { describe, it, expect, vi } from 'vitest'
import SASPAY_CONFIG, { initializeSasPayPayment, verifySasPayTransaction } from '@/services/saspay'

describe('Passerelle de Paiement SasPay Integration Unit Tests', () => {

  it('devrait contenir la configuration API SasPay (devise & URL backend)', () => {
    expect(SASPAY_CONFIG.backendApiUrl).toContain('/payments/saspay')
    expect(SASPAY_CONFIG.currency).toBe('XOF')
    expect(SASPAY_CONFIG.merchantName).toContain('GoRéparr')
  })

  it('devrait initialiser une session de paiement SasPay avec succès', async () => {
    const res = await initializeSasPayPayment({
      amount: 15000,
      orderRef: 'GR-2026-8899',
      customerPhone: '+229 97 00 11 22',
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
    const res = await verifySasPayTransaction('SAS-123456')
    expect(res.success).toBe(true)
    expect(res.status).toBe('PAID')
    expect(res.reference).toBe('SAS-123456')
  })

})
