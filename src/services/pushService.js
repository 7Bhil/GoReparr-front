import { api } from '@/services/api'

// Convertir la clé VAPID base64 en Uint8Array pour le navigateur
function urlBase64ToUint8Array(base64String) {
  const padding = '='.repeat((4 - (base64String.length % 4)) % 4)
  const base64 = (base64String + padding).replace(/-/g, '+').replace(/_/g, '/')
  const rawData = window.atob(base64)
  const outputArray = new Uint8Array(rawData.length)
  for (let i = 0; i < rawData.length; ++i) {
    outputArray[i] = rawData.charCodeAt(i)
  }
  return outputArray
}

export async function registerPushNotifications(currentUser = null) {
  if (!('serviceWorker' in navigator) || !('PushManager' in window)) {
    return { success: false, reason: 'unsupported' }
  }

  if (currentUser === false) {
    return { success: false, reason: 'unauthenticated' }
  }

  try {
    const permission = await Notification.requestPermission()
    if (permission !== 'granted') {
      return { success: false, reason: 'permission_denied' }
    }

    const reg = await navigator.serviceWorker.ready

    // 1. Récupérer la clé publique VAPID depuis le backend
    const keyRes = await api.get('/push/public-key')
    const publicKey = keyRes?.public_key
    if (!publicKey) {
      throw new Error('Clé VAPID introuvable')
    }

    // 2. Souscrire le navigateur
    let subscription = await reg.pushManager.getSubscription()
    if (!subscription) {
      subscription = await reg.pushManager.subscribe({
        userVisibleOnly: true,
        applicationServerKey: urlBase64ToUint8Array(publicKey)
      })
    }

    // 3. Envoyer la souscription au backend Laravel
    const subJson = subscription.toJSON()
    await api.post('/push/subscribe', {
      endpoint: subJson.endpoint,
      keys: subJson.keys,
      contentEncoding: (window.PushManager && PushManager.supportedContentEncodings) 
        ? PushManager.supportedContentEncodings[0] 
        : 'aesgcm'
    })

    return { success: true, subscription }
  } catch (err) {
    console.warn('[Push Notification Error]', err)
    return { success: false, error: err.message }
  }
}

export async function getPushSubscriptionState() {
  if (!('serviceWorker' in navigator) || !('PushManager' in window)) {
    return { isSupported: false, isSubscribed: false }
  }
  try {
    const reg = await navigator.serviceWorker.ready
    const sub = await reg.pushManager.getSubscription()
    return {
      isSupported: true,
      isSubscribed: !!sub,
      permission: Notification.permission
    }
  } catch (err) {
    console.warn('[getPushSubscriptionState error]', err)
    return { isSupported: true, isSubscribed: false, permission: 'default' }
  }
}

export async function unregisterPushNotifications() {
  if (!('serviceWorker' in navigator) || !('PushManager' in window)) {
    return { success: false }
  }
  try {
    const reg = await navigator.serviceWorker.ready
    const sub = await reg.pushManager.getSubscription()
    if (sub) {
      const endpoint = sub.endpoint
      await sub.unsubscribe()
      await api.post('/push/unsubscribe', { endpoint }).catch(() => {})
    }
    return { success: true }
  } catch (err) {
    console.warn('[unregisterPushNotifications error]', err)
    return { success: false, error: err.message }
  }
}

export async function syncPushSubscriptionIfGranted(currentUser = null) {
  if (
    typeof window === 'undefined' ||
    !('serviceWorker' in navigator) ||
    !('PushManager' in window) ||
    typeof Notification === 'undefined'
  ) {
    return { success: false, reason: 'unsupported' }
  }

  if (Notification.permission !== 'granted' || !currentUser) {
    return { success: false, reason: 'not_eligible' }
  }

  try {
    return await registerPushNotifications(currentUser)
  } catch (err) {
    console.warn('[syncPushSubscriptionIfGranted error]', err)
    return { success: false, error: err.message }
  }
}
