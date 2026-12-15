import { api } from './api'

const KKIAPAY_PUBLIC_KEY = import.meta.env.VITE_KKIAPAY_PUBLIC_KEY || ''
const KKIAPAY_ENABLED = import.meta.env.VITE_ENABLE_KKIAPAY === 'true' && Boolean(KKIAPAY_PUBLIC_KEY)
const KKIAPAY_SANDBOX = import.meta.env.VITE_KKIAPAY_SANDBOX !== 'false'

/**
 * Charge le script Kkiapay uniquement si Kkiapay est explicitement activé et configuré.
 */
export function loadKkiapayScript() {
  if (!KKIAPAY_ENABLED) {
    return Promise.reject(
      new Error('La passerelle Kkiapay est désactivée en V1 (utilisez SasPay Mobile Money).')
    )
  }

  return new Promise((resolve, reject) => {
    if (window.openKkiapayWidget && window.addKkiapayListener) {
      resolve(true)
      return
    }

    const existingScript = document.querySelector('script[src="https://cdn.kkiapay.me/k.js"]')
    if (existingScript) {
      existingScript.addEventListener('load', () => resolve(true))
      existingScript.addEventListener('error', () => reject(new Error('Échec du chargement de Kkiapay')))
      return
    }

    const script = document.createElement('script')
    script.src = 'https://cdn.kkiapay.me/k.js'
    script.async = true
    script.onload = () => resolve(true)
    script.onerror = () => reject(new Error('Impossible de charger le widget de paiement Kkiapay.'))
    document.body.appendChild(script)
  })
}

/**
 * Déclenche le widget de paiement Kkiapay si activé.
 * Ne valide jamais un paiement côté client en cas d'échec de vérification serveur.
 */
export async function openKkiapayPayment({
  amount = 15000,
  name = 'Client GoRéparr',
  email = '',
  phone = '',
  reason = 'Acompte Service GoRéparr',
}) {
  if (!KKIAPAY_ENABLED) {
    throw new Error('La passerelle Kkiapay est désactivée en V1. Veuillez régler via SasPay.')
  }

  await loadKkiapayScript()

  return new Promise((resolve, reject) => {
    let isResolved = false

    const handleSuccess = async (response) => {
      if (isResolved) return
      isResolved = true

      const transactionId = response.transactionId || response.transaction_id

      try {
        const verifyResult = await api.post('/payments/kkiapay/verify', {
          transactionId,
        })
        const verified = Boolean(verifyResult?.success && verifyResult?.verified !== false)
        if (!verified) {
          resolve({
            success: false,
            transactionId,
            verified: false,
            status: 'verification_required',
            raw: response,
          })
          return
        }
        resolve({
          success: true,
          transactionId,
          verified: true,
          raw: response,
        })
      } catch (err) {
        console.warn('[Kkiapay Server Verification Error]', err.message)
        // Aucun fallback optimiste : le paiement reste en attente de vérification serveur
        resolve({
          success: false,
          transactionId,
          verified: false,
          status: 'verification_required',
          error: err.message,
          raw: response,
        })
      }
    }

    const handleFailed = (error) => {
      if (isResolved) return
      isResolved = true

      const detailReason =
        typeof error?.reason === 'object'
          ? error.reason?.message || error.reason?.description || JSON.stringify(error.reason)
          : error?.reason || error?.message

      reject(new Error(detailReason || 'Le paiement Kkiapay a été annulé ou a échoué.'))
    }

    if (window.addKkiapayListener) {
      window.addKkiapayListener('success', handleSuccess)
      window.addKkiapayListener('failed', handleFailed)
    }

    const cleanPhone = phone ? String(phone).replace(/\D/g, '') : ''

    try {
      window.openKkiapayWidget({
        amount: Number(amount),
        position: 'center',
        callback: window.location.href,
        data: reason,
        theme: '#059669',
        key: KKIAPAY_PUBLIC_KEY,
        sandbox: KKIAPAY_SANDBOX,
        name: name || 'Client GoRéparr',
        email: email || '',
        phone: cleanPhone,
      })
    } catch (err) {
      isResolved = true
      reject(err)
    }
  })
}
