import { api } from './api'

/**
 * Service d'intégration SasPay Bénin
 * Utilise l'API officielle v1 SasPay (Sessions de Checkout & Push USSD)
 */
export const SASPAY_CONFIG = {
  backendApiUrl: '/payments/saspay',
  currency: 'XOF',
  merchantName: 'GoRéparr'
}

const DEFAULT_ALLOWED_SASPAY_HOSTS = ['saspay.me', 'saspay.bj', 'saspay.africa']
const EXTRA_ALLOWED_HOSTS = String(import.meta.env.VITE_SASPAY_ALLOWED_HOSTS || '')
  .split(',')
  .map((h) => h.trim().toLowerCase())
  .filter(Boolean)

export const ALLOWED_SASPAY_HOSTS = Array.from(
  new Set([...DEFAULT_ALLOWED_SASPAY_HOSTS, ...EXTRA_ALLOWED_HOSTS])
)

export const SASPAY_PAID_STATUSES = new Set(['paid', 'success', 'succeeded', 'completed', 'verified'])
export const SASPAY_PENDING_STATUSES = new Set(['pending', 'processing', 'initiated', 'verification_required'])

/**
 * Valide que checkoutUrl utilise HTTPS et pointe vers un domaine officiel SasPay autorisé.
 */
export function isValidSasPayCheckoutUrl(rawUrl) {
  if (!rawUrl || typeof rawUrl !== 'string') return false
  try {
    const parsed = new URL(rawUrl.trim())
    if (parsed.protocol !== 'https:') return false
    const host = parsed.hostname.toLowerCase()
    return ALLOWED_SASPAY_HOSTS.some((domain) => host === domain || host.endsWith(`.${domain}`))
  } catch {
    return false
  }
}

/**
 * Vérifie si la réponse serveur de vérification SasPay confirme explicitement le paiement.
 */
export function evaluateSasPayVerification(verifyRes, { expectedOrderRef = '', expectedAmount = null } = {}) {
  if (!verifyRes || verifyRes.success !== true) {
    const rawStatus = String(verifyRes?.status || verifyRes?.payment_status || verifyRes?.data?.status || '').toLowerCase().trim()
    return {
      confirmed: false,
      verified: false,
      isPending: SASPAY_PENDING_STATUSES.has(rawStatus),
      reason: SASPAY_PENDING_STATUSES.has(rawStatus) ? 'pending' : 'unverified',
      status: rawStatus || 'unverified',
      message: verifyRes?.message || 'Paiement non confirmé par le serveur.'
    }
  }

  const normalizedStatus = String(
    verifyRes.status || verifyRes.payment_status || verifyRes.data?.status || ''
  ).toLowerCase().trim()

  const returnedOrderRef = verifyRes.order_ref || verifyRes.orderRef || verifyRes.data?.order_ref
  if (expectedOrderRef && returnedOrderRef && String(returnedOrderRef) !== String(expectedOrderRef)) {
    return {
      confirmed: false,
      verified: false,
      isPending: false,
      reason: 'mismatch',
      status: 'mismatched_order',
      message: 'Référence de commande retournée incohérente avec le paiement attendu.'
    }
  }

  const returnedAmount = verifyRes.amount ?? verifyRes.data?.amount
  if (
    expectedAmount !== null &&
    expectedAmount !== undefined &&
    Number.isFinite(Number(expectedAmount)) &&
    Number(expectedAmount) > 0 &&
    returnedAmount !== null &&
    returnedAmount !== undefined &&
    Number.isFinite(Number(returnedAmount)) &&
    Number(returnedAmount) < Number(expectedAmount)
  ) {
    return {
      confirmed: false,
      verified: false,
      isPending: false,
      reason: 'mismatch',
      status: 'insufficient_amount',
      message: 'Le montant payé est inférieur au montant attendu.'
    }
  }

  const confirmed = SASPAY_PAID_STATUSES.has(normalizedStatus)
  const isPending = !confirmed && SASPAY_PENDING_STATUSES.has(normalizedStatus)
  return {
    confirmed,
    verified: confirmed,
    isPending,
    reason: confirmed ? 'confirmed' : isPending ? 'pending' : 'unverified',
    status: normalizedStatus || 'pending',
    message: verifyRes.message || ''
  }
}

/**
 * Mappe le réseau sélectionné par l'utilisateur vers le code réseau SasPay officiel
 * (mtn_bj, moov_bj, celtiis_bj)
 */
export function getSasPayNetworkCode(network = 'MTN') {
  const net = String(network).toLowerCase().trim()
  if (net.includes('moov')) return 'moov_bj'
  if (net.includes('celtis') || net.includes('celtiis')) return 'celtiis_bj'
  return 'mtn_bj'
}

/**
 * Initialise une session de paiement SasPay (Compatibilité tests unitaires & checkout)
 */
export async function initializeSasPayPayment({
  amount = 0,
  orderRef = 'GR-2026-0000',
  customerPhone = '',
  phone = '',
  customerName = 'Client GoRéparr',
  name = '',
  network = 'MTN'
} = {}) {
  const targetPhone = phone || customerPhone
  const targetName = name || customerName
  const res = await sendSasPayUSSDPush({ phone: targetPhone, network, name: targetName, orderRef })

  return {
    success: Boolean(res.success),
    status: res.status === 'PENDING' ? 'PENDING_USER_PIN' : (res.status || 'ERROR'),
    amount: Number(amount),
    currency: 'XOF',
    transactionRef: res.transactionId || '',
    paymentUrl: res.checkoutUrl || ''
  }
}

/**
 * Déclenche une demande de paiement USSD Push SasPay via le serveur GoRéparr.
 * Le montant est strictement calculé et verrouillé côté serveur à partir de order_ref.
 */
export async function sendSasPayUSSDPush({ phone, network = 'MTN', name = 'Client GoRéparr', email = 'client@goreparr.bj', orderRef = '', force_retry = false }) {
  const cleanPhone = phone ? String(phone).replace(/\D/g, '') : ''

  try {
    const data = await api.post('/payments/saspay/push', {
      phone: cleanPhone,
      network: getSasPayNetworkCode(network),
      name,
      email,
      order_ref: orderRef,
      ...(force_retry ? { force_retry: true } : {})
    })

    const rawCheckoutUrl = data.checkout_url || ''
    const safeCheckoutUrl = isValidSasPayCheckoutUrl(rawCheckoutUrl) ? rawCheckoutUrl : ''

    if (data.success) {
      return {
        success: true,
        slug: data.slug,
        transactionId: data.transaction_id,
        status: data.status || 'PENDING',
        checkoutUrl: safeCheckoutUrl,
        message: data.message || `Demande USSD transmise au numéro ${cleanPhone}.`
      }
    }

    return {
      success: false,
      message: data.message || "L'API SasPay a retourné une erreur.",
      checkoutUrl: safeCheckoutUrl
    }
  } catch (err) {
    console.error('[SasPay Service Error]', err)
    return {
      success: false,
      message: err.message || "Impossible d'initier le paiement SasPay.",
      checkoutUrl: ''
    }
  }
}

/**
 * Vérifie le statut d'une transaction SasPay via son slug / référence de session
 */
export async function verifySasPayTransaction(slug) {
  const cleanSlug = slug ? String(slug).trim() : ''
  if (!cleanSlug) {
    return { success: false, status: 'invalid', message: 'Slug invalide' }
  }

  try {
    const res = await api.get(`/payments/saspay/verify/${encodeURIComponent(cleanSlug)}`)
    return res
  } catch (err) {
    console.warn('[SasPay Verify Error]', err.message)
    return {
      success: false,
      status: 'verification_required',
      message: err.message || 'Impossible de vérifier le statut de la transaction.'
    }
  }
}

/**
 * Ouvre le guichet web sécurisé retourné par le serveur SasPay
 */
export function openSasPayLiveGateway({ checkoutUrl = '' } = {}) {
  if (!checkoutUrl) {
    return {
      success: false,
      status: 'MISSING_CHECKOUT_URL',
      paymentUrl: ''
    }
  }
  if (!isValidSasPayCheckoutUrl(checkoutUrl)) {
    return {
      success: false,
      status: 'INVALID_CHECKOUT_URL',
      paymentUrl: '',
      message: 'URL de paiement SasPay invalide ou non sécurisée.'
    }
  }
  window.open(checkoutUrl, '_blank', 'noopener,noreferrer')
  return {
    success: true,
    status: 'REDIRECTED_TO_GATEWAY',
    paymentUrl: checkoutUrl
  }
}

export default SASPAY_CONFIG
