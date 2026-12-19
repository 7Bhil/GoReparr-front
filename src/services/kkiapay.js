import { api } from './api'

export const KKIAPAY_SCRIPT_URL = 'https://cdn.kkiapay.me/k.js'

export function getKkiapayPublicKey() {
  return import.meta.env.VITE_KKIAPAY_PUBLIC_KEY || ''
}
export const KKIAPAY_SANDBOX = import.meta.env.VITE_KKIAPAY_SANDBOX === 'true'
// SRI ne doit être renseigné que si Kkiapay fournit une URL versionnée immuable
const KKIAPAY_SRI_INTEGRITY = import.meta.env.VITE_KKIAPAY_SRI_INTEGRITY || ''

const PAID_SERVER_STATUSES = new Set(['paid', 'success', 'succeeded', 'completed', 'verified'])
const FAILED_SERVER_STATUSES = new Set(['failed', 'cancelled', 'canceled', 'rejected', 'error', 'expired', 'invalid'])
const PENDING_SERVER_STATUSES = new Set(['pending', 'processing', 'verification_required', 'initiated'])

let scriptLoadPromise = null

export function resetKkiapayLoaderForTests() {
  scriptLoadPromise = null
}

/**
 * Charge le script Kkiapay à la demande uniquement lorsqu'un paiement est initié.
 */
export function loadKkiapayScript({ timeoutMs = 15000 } = {}) {
  if (typeof window === 'undefined' || typeof document === 'undefined') {
    return Promise.reject(new Error('Le widget de paiement Kkiapay nécessite un environnement navigateur.'))
  }

  if (window.openKkiapayWidget && window.addKkiapayListener) {
    return Promise.resolve(true)
  }

  if (scriptLoadPromise) {
    return scriptLoadPromise
  }

  scriptLoadPromise = new Promise((resolve, reject) => {
    let settled = false
    const timer = setTimeout(() => {
      if (settled) return
      settled = true
      scriptLoadPromise = null
      reject(new Error('Délai dépassé lors du chargement du widget Kkiapay.'))
    }, timeoutMs)

    const finalize = (fn, value) => {
      if (settled) return
      settled = true
      clearTimeout(timer)
      if (fn === reject) {
        scriptLoadPromise = null
      }
      fn(value)
    }

    const onLoad = () => {
      if (window.openKkiapayWidget && window.addKkiapayListener) {
        finalize(resolve, true)
      } else {
        finalize(reject, new Error('Le script Kkiapay a été chargé sans exposer le widget attendu.'))
      }
    }

    const onError = () => {
      finalize(reject, new Error('Impossible de charger le widget de paiement Kkiapay.'))
    }

    const existingScript = document.querySelector(`script[src="${KKIAPAY_SCRIPT_URL}"]`)
    if (existingScript) {
      existingScript.addEventListener('load', onLoad, { once: true })
      existingScript.addEventListener('error', onError, { once: true })
      return
    }

    const script = document.createElement('script')
    if (!KKIAPAY_SCRIPT_URL.startsWith('https://cdn.kkiapay.me/')) {
      finalize(reject, new Error('Origine du script Kkiapay non autorisée.'))
      return
    }
    script.src = KKIAPAY_SCRIPT_URL
    script.async = true
    script.crossOrigin = 'anonymous'
    script.referrerPolicy = 'strict-origin-when-cross-origin'
    if (KKIAPAY_SRI_INTEGRITY) {
      script.integrity = KKIAPAY_SRI_INTEGRITY
    }
    script.addEventListener('load', onLoad, { once: true })
    script.addEventListener('error', onError, { once: true })
    document.body.appendChild(script)
  })

  return scriptLoadPromise
}

/**
 * Vérifie strictement une transaction Kkiapay auprès du backend GoRéparr.
 * Ne retourne JAMAIS `verified: true` en cas d'erreur réseau, 4xx, 5xx ou incohérence.
 *
 * États possibles retournés :
 * - `verified` : confirmé explicitement par le backend (et cohérent avec montant / orderRef / transactionId)
 * - `pending` : paiement reçu mais encore en attente côté passerelle/backend
 * - `verification_required` : backend injoignable ou erreur 5xx — confirmation backend/webhook requise
 * - `failed` : transaction rejetée, invalide, 4xx ou incohérente
 */
export async function verifyKkiapayTransaction({ transactionId, orderRef = '', expectedAmount = null } = {}) {
  if (!transactionId) {
    return {
      success: false,
      verified: false,
      status: 'failed',
      transactionId: '',
      orderRef,
      message: 'Identifiant de transaction Kkiapay manquant.'
    }
  }

  const payload = {
    transactionId: String(transactionId)
  }
  if (orderRef) {
    payload.order_ref = String(orderRef)
  }
  if (expectedAmount !== null && expectedAmount !== undefined && Number.isFinite(Number(expectedAmount))) {
    payload.amount = Number(expectedAmount)
  }

  try {
    const verifyResult = await api.post('/payments/kkiapay/verify', payload, { retries: 0 })

    const serverStatus = String(
      verifyResult?.status || verifyResult?.payment_status || verifyResult?.data?.status || ''
    ).toLowerCase().trim()

    const returnedTxId = verifyResult?.transactionId || verifyResult?.transaction_id || verifyResult?.data?.transaction_id
    const returnedOrderRef = verifyResult?.order_ref || verifyResult?.orderRef || verifyResult?.data?.order_ref
    const returnedAmount = verifyResult?.amount ?? verifyResult?.data?.amount

    // Contrôle d'incohérence transaction / commande / montant
    if (returnedTxId && String(returnedTxId) !== String(transactionId)) {
      return {
        success: false,
        verified: false,
        status: 'failed',
        transactionId: String(transactionId),
        orderRef,
        verification: verifyResult,
        message: 'Référence de transaction incohérente lors de la vérification serveur.'
      }
    }

    if (orderRef && returnedOrderRef && String(returnedOrderRef) !== String(orderRef)) {
      return {
        success: false,
        verified: false,
        status: 'failed',
        transactionId: String(transactionId),
        orderRef,
        verification: verifyResult,
        message: 'Référence de commande incohérente lors de la vérification serveur.'
      }
    }

    if (
      expectedAmount !== null &&
      expectedAmount !== undefined &&
      returnedAmount !== null &&
      returnedAmount !== undefined &&
      Number(returnedAmount) !== Number(expectedAmount)
    ) {
      return {
        success: false,
        verified: false,
        status: 'failed',
        transactionId: String(transactionId),
        orderRef,
        verification: verifyResult,
        message: 'Montant vérifié incohérent avec la commande attendue.'
      }
    }

    if (PENDING_SERVER_STATUSES.has(serverStatus) || !serverStatus) {
      return {
        success: false,
        verified: false,
        status: serverStatus ? 'pending' : 'verification_required',
        transactionId: String(transactionId),
        orderRef,
        verification: verifyResult,
        message: verifyResult?.message || 'Paiement en attente de confirmation définitive par le serveur.'
      }
    }

    const isExplicitlyVerified =
      verifyResult?.success === true &&
      verifyResult?.verified !== false &&
      PAID_SERVER_STATUSES.has(serverStatus) &&
      !FAILED_SERVER_STATUSES.has(serverStatus)

    if (!isExplicitlyVerified) {
      return {
        success: false,
        verified: false,
        status: 'failed',
        transactionId: String(transactionId),
        orderRef,
        verification: verifyResult,
        message: verifyResult?.message || 'Le serveur n\'a pas confirmé ce paiement.'
      }
    }

    return {
      success: true,
      verified: true,
      status: 'verified',
      transactionId: String(transactionId),
      orderRef: returnedOrderRef || orderRef,
      amount: returnedAmount !== undefined ? Number(returnedAmount) : expectedAmount,
      verification: verifyResult
    }
  } catch (err) {
    const httpStatus = typeof err?.status === 'number' ? err.status : null
    const isClientRejection = httpStatus !== null && httpStatus >= 400 && httpStatus < 500
    const status = isClientRejection ? 'failed' : 'verification_required'

    console.warn('[Kkiapay Server Verification Error]', { status, httpStatus, message: err?.message })

    return {
      success: false,
      verified: false,
      status,
      transactionId: String(transactionId),
      orderRef,
      errorStatus: httpStatus,
      message: isClientRejection
        ? (err?.message || 'La vérification du paiement a été refusée par le serveur.')
        : 'Impossible de confirmer le paiement pour le moment. Une vérification serveur est requise avant validation.'
    }
  }
}

/**
 * Déclenche le widget de paiement Kkiapay à la demande pour MTN, Moov, Celtiis et Carte Bancaire.
 * Ne transmet au widget que les champs strictement nécessaires.
 */
export async function openKkiapayPayment({
  amount,
  orderRef = '',
  name = '',
  email = '',
  phone = '',
  reason = 'Paiement GoRéparr'
} = {}) {
  const numericAmount = Number(amount)
  if (!Number.isFinite(numericAmount) || numericAmount <= 0) {
    throw new Error('Montant de paiement invalide.')
  }
  const publicKey = getKkiapayPublicKey()
  if (!publicKey) {
    throw new Error('Intégration Kkiapay désactivée : clé publique VITE_KKIAPAY_PUBLIC_KEY manquante.')
  }

  await loadKkiapayScript()

  return new Promise((resolve, reject) => {
    let isResolved = false

    const cleanupListeners = () => {
      if (typeof window.removeKkiapayListener === 'function') {
        try {
          window.removeKkiapayListener('success', handleSuccess)
          window.removeKkiapayListener('failed', handleFailed)
        } catch {
          // Ignorer les erreurs de nettoyage du SDK tiers
        }
      }
    }

    const handleSuccess = async (response) => {
      if (isResolved) return
      isResolved = true
      cleanupListeners()

      const transactionId = response?.transactionId || response?.transaction_id || ''
      const verificationResult = await verifyKkiapayTransaction({
        transactionId,
        orderRef,
        expectedAmount: numericAmount
      })

      resolve({
        ...verificationResult,
        raw: response
      })
    }

    const handleFailed = (error) => {
      if (isResolved) return
      isResolved = true
      cleanupListeners()

      const detailReason = typeof error?.reason === 'object'
        ? (error.reason?.message || error.reason?.description || JSON.stringify(error.reason))
        : (error?.reason || error?.message)

      const finalMsg = detailReason || 'Le paiement Kkiapay a été annulé ou a échoué.'
      reject(new Error(finalMsg))
    }

    if (window.addKkiapayListener) {
      window.addKkiapayListener('success', handleSuccess)
      window.addKkiapayListener('failed', handleFailed)
    }

    // Ne transmettre au widget que les données strictement nécessaires
    const cleanPhone = phone ? String(phone).replace(/\D/g, '') : ''
    const widgetPayload = {
      amount: numericAmount,
      position: 'center',
      data: orderRef ? `${reason} (${orderRef})` : reason,
      theme: '#059669',
      key: publicKey,
      sandbox: KKIAPAY_SANDBOX
    }

    if (name && String(name).trim()) {
      widgetPayload.name = String(name).trim()
    }
    if (email && String(email).trim()) {
      widgetPayload.email = String(email).trim()
    }
    if (cleanPhone) {
      widgetPayload.phone = cleanPhone
    }

    try {
      window.openKkiapayWidget(widgetPayload)
    } catch (err) {
      isResolved = true
      cleanupListeners()
      reject(err)
    }
  })
}
