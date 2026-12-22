import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import fs from 'node:fs'
import path from 'node:path'
import {
  KKIAPAY_SCRIPT_URL,
  loadKkiapayScript,
  verifyKkiapayTransaction,
  openKkiapayPayment,
  resetKkiapayLoaderForTests
} from '@/services/kkiapay'
import { api } from '@/services/api'

describe('Kkiapay Payment Security & On-Demand Loading Tests', () => {
  beforeEach(() => {
    vi.restoreAllMocks()
    resetKkiapayLoaderForTests()
    delete window.openKkiapayWidget
    delete window.addKkiapayListener
    delete window.removeKkiapayListener
    document.querySelectorAll(`script[src="${KKIAPAY_SCRIPT_URL}"]`).forEach((el) => el.remove())
  })

  afterEach(() => {
    vi.unstubAllEnvs()
    vi.restoreAllMocks()
  })

  it('ne charge pas le script Kkiapay de manière statique dans index.html', () => {
    const indexHtml = fs.readFileSync(path.resolve(process.cwd(), 'index.html'), 'utf8')
    expect(indexHtml).not.toContain('cdn.kkiapay.me/k.js')
  })

  it('charge le script Kkiapay uniquement à la demande et déduplique les chargements concurrents', async () => {
    const p1 = loadKkiapayScript()
    const p2 = loadKkiapayScript()

    const scripts = document.querySelectorAll(`script[src="${KKIAPAY_SCRIPT_URL}"]`)
    expect(scripts.length).toBe(1)
    expect(scripts[0].async).toBe(true)
    expect(scripts[0].referrerPolicy).toBe('strict-origin-when-cross-origin')

    window.openKkiapayWidget = vi.fn()
    window.addKkiapayListener = vi.fn()
    scripts[0].dispatchEvent(new Event('load'))

    await expect(Promise.all([p1, p2])).resolves.toEqual([true, true])
  })

  it('ne retourne JAMAIS verified: true lorsque la vérification serveur échoue par indisponibilité réseau', async () => {
    const networkErr = new Error('Impossible de contacter le serveur')
    networkErr.isNetworkError = true
    vi.spyOn(api, 'post').mockRejectedValueOnce(networkErr)

    const result = await verifyKkiapayTransaction({
      transactionId: 'KK-TX-OFFLINE-1',
      orderRef: 'GR-2026-1001',
      expectedAmount: 15000
    })

    expect(result.verified).toBe(false)
    expect(result.success).toBe(false)
    expect(result.status).toBe('verification_required')
    expect(result.transactionId).toBe('KK-TX-OFFLINE-1')
  })

  it('retourne status failed et verified: false lors d\'une erreur 4xx de vérification serveur', async () => {
    const err422 = new Error('Transaction introuvable ou montant invalide')
    err422.status = 422
    vi.spyOn(api, 'post').mockRejectedValueOnce(err422)

    const result = await verifyKkiapayTransaction({
      transactionId: 'KK-TX-BAD-422',
      orderRef: 'GR-2026-1002',
      expectedAmount: 15000
    })

    expect(result.verified).toBe(false)
    expect(result.success).toBe(false)
    expect(result.status).toBe('failed')
    expect(result.errorStatus).toBe(422)
  })

  it('retourne status verification_required et verified: false lors d\'une erreur 5xx serveur', async () => {
    const err503 = new Error('Service temporairement indisponible')
    err503.status = 503
    vi.spyOn(api, 'post').mockRejectedValueOnce(err503)

    const result = await verifyKkiapayTransaction({
      transactionId: 'KK-TX-ERR-503',
      orderRef: 'GR-2026-1003',
      expectedAmount: 15000
    })

    expect(result.verified).toBe(false)
    expect(result.success).toBe(false)
    expect(result.status).toBe('verification_required')
    expect(result.errorStatus).toBe(503)
  })

  it('conserve le paiement en état pending si le backend indique un statut en attente', async () => {
    vi.spyOn(api, 'post').mockResolvedValueOnce({
      success: false,
      status: 'pending',
      transaction_id: 'KK-TX-PEND-1',
      order_ref: 'GR-2026-1004',
      amount: 15000
    })

    const result = await verifyKkiapayTransaction({
      transactionId: 'KK-TX-PEND-1',
      orderRef: 'GR-2026-1004',
      expectedAmount: 15000
    })

    expect(result.verified).toBe(false)
    expect(result.success).toBe(false)
    expect(result.status).toBe('pending')
  })

  it('rejette la vérification si le montant ou la référence de commande renvoyée par le serveur ne correspond pas', async () => {
    vi.spyOn(api, 'post').mockResolvedValueOnce({
      success: true,
      verified: true,
      status: 'paid',
      transaction_id: 'KK-TX-MISMATCH',
      order_ref: 'GR-2026-9999',
      amount: 100
    })

    const result = await verifyKkiapayTransaction({
      transactionId: 'KK-TX-MISMATCH',
      orderRef: 'GR-2026-1005',
      expectedAmount: 15000
    })

    expect(result.verified).toBe(false)
    expect(result.success).toBe(false)
    expect(result.status).toBe('failed')
  })

  it('confirme uniquement lorsque le backend valide explicitement la transaction, le montant et la commande', async () => {
    vi.stubEnv('VITE_KKIAPAY_PUBLIC_KEY', 'pk_test_123')
    const listeners = {}
    const removeListener = vi.fn()
    const openWidget = vi.fn(() => {
      setTimeout(() => {
        listeners.success?.({ transactionId: 'KK-TX-OK-777' })
      }, 0)
    })

    window.openKkiapayWidget = openWidget
    window.addKkiapayListener = vi.fn((evt, cb) => {
      listeners[evt] = cb
    })
    window.removeKkiapayListener = removeListener

    const postSpy = vi.spyOn(api, 'post').mockResolvedValueOnce({
      success: true,
      verified: true,
      status: 'paid',
      transaction_id: 'KK-TX-OK-777',
      order_ref: 'GR-2026-7777',
      amount: 20000
    })

    const result = await openKkiapayPayment({
      amount: 20000,
      orderRef: 'GR-2026-7777',
      phone: '+229 01 43 45 17 50'
    })

    expect(result.success).toBe(true)
    expect(result.verified).toBe(true)
    expect(result.status).toBe('verified')
    expect(result.transactionId).toBe('KK-TX-OK-777')

    // Vérifie que les champs minimaux sont envoyés au widget (pas d'email/nom vide superflu)
    const widgetPayload = openWidget.mock.calls[0][0]
    expect(widgetPayload.amount).toBe(20000)
    expect(widgetPayload.phone).toBe('2290143451750')
    expect(widgetPayload.email).toBeUndefined()
    expect(widgetPayload.name).toBeUndefined()

    // Vérifie que le backend reçoit transactionId, order_ref et amount sans retry automatique
    expect(postSpy).toHaveBeenCalledWith(
      '/payments/kkiapay/verify',
      { transactionId: 'KK-TX-OK-777', order_ref: 'GR-2026-7777', amount: 20000 },
      { retries: 0 }
    )
    expect(removeListener).toHaveBeenCalledTimes(2)
  })

  it('conserve le paiement en verification_required via openKkiapayPayment si /payments/kkiapay/verify échoue', async () => {
    vi.stubEnv('VITE_KKIAPAY_PUBLIC_KEY', 'pk_test_123')
    const listeners = {}
    window.openKkiapayWidget = vi.fn(() => {
      setTimeout(() => {
        listeners.success?.({ transactionId: 'KK-TX-NET-FAIL' })
      }, 0)
    })
    window.addKkiapayListener = vi.fn((evt, cb) => {
      listeners[evt] = cb
    })
    window.removeKkiapayListener = vi.fn()

    vi.spyOn(api, 'post').mockRejectedValueOnce(new Error('Network down'))

    const result = await openKkiapayPayment({
      amount: 12000,
      orderRef: 'GR-2026-2020'
    })

    expect(result.verified).toBe(false)
    expect(result.success).toBe(false)
    expect(result.status).toBe('verification_required')
  })
})
