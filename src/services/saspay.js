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
 * Vérifie strictement si la réponse serveur SasPay confirme explicitement le paiement
 * ET concorde sans ambiguïté avec la commande, le montant exact et la référence de transaction (#85, #100).
 * Une réponse incomplète ou incohérente ne produit JAMAIS `confirmed: true`.
 */
export function evaluateSasPayVerification(
  verifyRes,
  { expectedOrderRef = '', expectedAmount = null, expectedTransactionRef = '' } = {}
) {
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

  if (!SASPAY_PAID_STATUSES.has(normalizedStatus)) {
    const isPending = SASPAY_PENDING_STATUSES.has(normalizedStatus)
    return {
      confirmed: false,
      verified: false,
      isPending,
      reason: isPending ? 'pending' : 'unverified',
      status: normalizedStatus || 'pending',
      message: verifyRes.message || ''
    }
  }

  // 1. Concordance stricte de la référence de commande (présente et strictement identique)
  const returnedOrderRef = String(
    verifyRes.order_ref || verifyRes.orderRef || verifyRes.data?.order_ref || verifyRes.data?.orderRef || ''
  ).trim()
  const cleanExpectedOrderRef = String(expectedOrderRef || '').trim()

  if (!returnedOrderRef) {
    return {
      confirmed: false,
      verified: false,
      isPending: false,
      reason: 'incomplete',
      status: 'missing_order_ref',
      message: 'Référence de commande absente de la réponse de vérification SasPay.'
    }
  }
  if (cleanExpectedOrderRef && returnedOrderRef !== cleanExpectedOrderRef) {
    return {
      confirmed: false,
      verified: false,
      isPending: false,
      reason: 'mismatch',
      status: 'mismatched_order',
      message: 'Référence de commande retournée incohérente avec le paiement attendu.'
    }
  }

  // 2. Concordance stricte du montant numérique (présent, positif et strictement égal au montant attendu)
  const rawReturnedAmount = verifyRes.amount ?? verifyRes.data?.amount
  const returnedAmount =
    rawReturnedAmount === null || rawReturnedAmount === undefined || rawReturnedAmount === ''
      ? Number.NaN
      : Number(rawReturnedAmount)

  if (!Number.isFinite(returnedAmount) || returnedAmount <= 0) {
    return {
      confirmed: false,
      verified: false,
      isPending: false,
      reason: 'incomplete',
      status: 'missing_amount',
      message: 'Montant payé absent ou invalide dans la réponse SasPay.'
    }
  }

  if (expectedAmount !== null && expectedAmount !== undefined) {
    const expectedNum = Number(expectedAmount)
    if (!Number.isFinite(expectedNum) || expectedNum <= 0 || Math.round(returnedAmount) !== Math.round(expectedNum)) {
      return {
        confirmed: false,
        verified: false,
        isPending: false,
        reason: 'mismatch',
        status: returnedAmount < expectedNum ? 'insufficient_amount' : 'amount_mismatch',
        message:
          returnedAmount < expectedNum
            ? 'Le montant payé est inférieur au montant attendu.'
            : 'Le montant payé ne correspond pas exactement au montant attendu.'
      }
    }
  }

  // 3. Concordance de la référence de transaction (obligatoire quand attendue ou fournie par le contrat)
  const returnedTxRef = String(
    verifyRes.transaction_id ||
      verifyRes.transactionId ||
      verifyRes.slug ||
      verifyRes.reference ||
      verifyRes.data?.transaction_id ||
      verifyRes.data?.transactionId ||
      verifyRes.data?.slug ||
      verifyRes.data?.reference ||
      ''
  ).trim()
  const cleanExpectedTxRef = String(expectedTransactionRef || '').trim()

  if (cleanExpectedTxRef) {
    if (!returnedTxRef) {
      return {
        confirmed: false,
        verified: false,
        isPending: false,
        reason: 'incomplete',
        status: 'missing_transaction_ref',
        message: 'Référence de transaction absente de la réponse SasPay.'
      }
    }
    if (returnedTxRef !== cleanExpectedTxRef) {
      return {
        confirmed: false,
        verified: false,
        isPending: false,
        reason: 'mismatch',
        status: 'mismatched_transaction',
        message: 'Référence de transaction retournée incohérente avec la transaction initiée.'
      }
    }
  }

  return {
    confirmed: true,
    verified: true,
    isPending: false,
    reason: 'confirmed',
    status: normalizedStatus,
    orderRef: returnedOrderRef,
    amount: returnedAmount,
    transactionRef: returnedTxRef || cleanExpectedTxRef,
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
