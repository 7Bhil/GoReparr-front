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
  amount = 15000,
  orderRef = 'GR-2026-0000',
  customerPhone = '',
  phone = '',
  customerName = 'Client GoRéparr',
  name = '',
  network = 'MTN'
} = {}) {
  const targetPhone = phone || customerPhone
  const targetName = name || customerName
  const res = await sendSasPayUSSDPush({ amount, phone: targetPhone, network, name: targetName, orderRef })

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
 * Déclenche une demande de paiement USSD Push SasPay via le serveur GoRéparr
 * Le montant est strictement calculé et verrouillé côté serveur à partir de order_ref.
 */
export async function sendSasPayUSSDPush({ phone, network = 'MTN', name = 'Client GoRéparr', email = 'client@goreparr.bj', orderRef = '', force_retry = false }) {
  const cleanPhone = phone ? String(phone).replace(/\D/g, '') : ''

  try {
    const data = await api.post('/payments/saspay/push', {
      phone: cleanPhone,
      network: getSasPayNetworkCode(network),
      name: name,
      email: email,
      order_ref: orderRef,
      ...(force_retry ? { force_retry: true } : {})
    })

    if (data.success) {
      return {
        success: true,
        slug: data.slug,
        transactionId: data.transaction_id,
        status: data.status || 'PENDING',
        checkoutUrl: data.checkout_url || '',
        message: data.message || `Demande USSD transmise au numéro ${cleanPhone}.`
      }
    }

    return {
      success: false,
      message: data.message || "L'API SasPay a retourné une erreur.",
      checkoutUrl: data.checkout_url || ''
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
  if (!slug) {
    return { success: false, message: 'Slug invalide' }
  }

  try {
    const res = await api.get(`/payments/saspay/verify/${slug}`)
    return res
  } catch (err) {
    console.warn('[SasPay Verify Error]', err.message)
    return {
      success: false,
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
  window.open(checkoutUrl, '_blank', 'noopener,noreferrer')
  return {
    success: true,
    status: 'REDIRECTED_TO_GATEWAY',
    paymentUrl: checkoutUrl
  }
}

export default SASPAY_CONFIG
