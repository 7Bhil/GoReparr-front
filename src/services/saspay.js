import { api } from './api'

/**
 * Service d'intégration SasPay Bénin
 * Utilise l'API officielle v1 SasPay (Sessions de Checkout & Push USSD)
 */
export const SASPAY_CONFIG = {
  livePaymentLink: 'https://link.saspay.me/lvo07juzncu',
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
 * Déclenche une demande de paiement USSD Push SasPay via le serveur GoRéparr
 */
export async function sendSasPayUSSDPush({ amount = 15000, phone, network = 'MTN', name = 'Client GoRéparr', email = 'client@goreparr.bj', orderRef = '' }) {
  const cleanPhone = phone ? String(phone).replace(/\D/g, '') : ''

  try {
    const data = await api.post('/payments/saspay/push', {
      amount: Number(amount),
      phone: cleanPhone,
      network: getSasPayNetworkCode(network),
      name: name,
      email: email,
      order_ref: orderRef
    })

    if (data.success) {
      return {
        success: true,
        slug: data.slug,
        transactionId: data.transaction_id,
        status: data.status || 'PENDING',
        checkoutUrl: data.checkout_url || `${SASPAY_CONFIG.livePaymentLink}?amount=${amount}`,
        message: data.message || `Demande USSD transmise au numéro ${cleanPhone}.`
      }
    }

    return {
      success: false,
      message: data.message || "L'API SasPay a retourné une erreur.",
      checkoutUrl: data.checkout_url || `${SASPAY_CONFIG.livePaymentLink}?amount=${amount}`
    }
  } catch (err) {
    console.error('[SasPay Service Error]', err)
    return {
      success: false,
      message: err.message || "Impossible d'initier le paiement SasPay.",
      checkoutUrl: `${SASPAY_CONFIG.livePaymentLink}?amount=${amount}`
    }
  }
}

/**
 * Vérifie le statut d'une transaction SasPay via son slug de session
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
      message: err.message
    }
  }
}

/**
 * Ouvre le guichet web direct SasPay si besoin
 */
export function openSasPayLiveGateway({ amount = 15000 } = {}) {
  const url = `${SASPAY_CONFIG.livePaymentLink}?amount=${amount}`
  window.open(url, '_blank', 'noopener,noreferrer')
  return {
    success: true,
    status: 'REDIRECTED_TO_GATEWAY',
    paymentUrl: url
  }
}

export default SASPAY_CONFIG
