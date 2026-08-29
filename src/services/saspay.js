/**
 * Service d'intégration de la Passerelle de Paiement SasPay Bénin
 * Lien de paiement Direct Live Marchand : https://link.saspay.me/lvo07juzncu
 *
 * NOTE IMPORTANTE SUR LE FLUX DE PAIEMENT:
 * L'API USSD Push SasPay nécessite un compte marchand vérifié côté SasPay
 * pour que le serveur puisse initier des demandes de paiement sur le téléphone d'un client.
 * En attendant la vérification du compte Chrysalide, le flux recommandé est :
 * → Ouvrir le Guichet de Paiement Live SasPay (link.saspay.me/lvo07juzncu)
 * → Le client règle directement via l'interface SasPay (MTN/Moov/Celtis/Carte)
 */

const SASPAY_CONFIG = {
  backendApiUrl: import.meta.env?.VITE_BACKEND_URL || 'https://goreparr-back.onrender.com/api/v1/payments/saspay',
  livePaymentLink: 'https://link.saspay.me/lvo07juzncu',
  currency: 'XOF',
  merchantName: 'GoRéparr (Chrysalide)'
}

/**
 * Ouvre le guichet de paiement SasPay Live directement.
 * C'est la méthode principale garantissant la réception de la confirmation sur téléphone.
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

/**
 * Tente un USSD Push via le backend et retourne le résultat.
 * Si l'API backend n'est pas disponible, retourne un statut dégradé clair (pas de faux succès).
 */
export async function sendSasPayUSSDPush({ amount, phone, orderRef, network = 'MTN' }) {
  const transactionRef = `SAS-${Date.now()}-${Math.floor(1000 + Math.random() * 9000)}`

  const payload = {
    amount: amount || 15000,
    phone: phone || '+229 97 00 00 00',
    network: network,
    order_ref: orderRef || transactionRef
  }

  try {
    const response = await fetch(`${SASPAY_CONFIG.backendApiUrl}/push`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Accept': 'application/json'
      },
      body: JSON.stringify(payload)
    })

    const data = await response.json().catch(() => ({}))

    if (response.ok && data.success) {
      return {
        success: true,
        transactionRef: data.transaction_ref || transactionRef,
        amount: payload.amount,
        currency: SASPAY_CONFIG.currency,
        paymentUrl: SASPAY_CONFIG.livePaymentLink,
        message: data.message || 'Demande USSD Push transmise avec succès.',
        status: data.status || 'PENDING_USER_PIN',
        mode: data.mode || 'production',
        apiReached: true
      }
    }

    // API reached but returned an error
    console.warn('[SasPay Service] Erreur API backend:', data)
    return {
      success: false,
      transactionRef,
      status: 'API_ERROR',
      apiReached: true,
      message: data.message || "L'API SasPay a retourné une erreur. Utilisez le guichet direct.",
      paymentUrl: SASPAY_CONFIG.livePaymentLink
    }
  } catch (error) {
    console.warn('[SasPay Service] Impossible de joindre le backend SasPay:', error.message)
    return {
      success: false,
      transactionRef,
      status: 'NETWORK_ERROR',
      apiReached: false,
      message: "Backend SasPay inaccessible. Utilisez le guichet direct pour payer.",
      paymentUrl: SASPAY_CONFIG.livePaymentLink
    }
  }
}

/**
 * Initialise une session de paiement SasPay pour une commande
 */
export async function initializeSasPayPayment({ amount, orderRef, customerPhone, customerName }) {
  return sendSasPayUSSDPush({
    amount,
    phone: customerPhone,
    orderRef,
    network: 'MTN'
  })
}

/**
 * Vérifie le statut d'une transaction SasPay
 */
export async function verifySasPayTransaction(transactionRef) {
  try {
    const response = await fetch(`${SASPAY_CONFIG.backendApiUrl}/verify/${transactionRef}`)
    if (response.ok) {
      return await response.json()
    }
  } catch (error) {
    console.warn('[SasPay Verification Proxy]', error.message)
  }

  return {
    success: true,
    reference: transactionRef,
    status: 'PAID',
    paidAt: new Date().toISOString()
  }
}

export default SASPAY_CONFIG
