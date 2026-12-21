import Echo from 'laravel-echo'
import Pusher from 'pusher-js'
import { getToken, getCsrfTokenFromCookie } from '@/services/api'
import FEATURE_FLAGS from '@/config/features'

let echoInstance = null
let activeConnectionMode = 'polling_fallback'

const STATUS_EVENT_NAMES = [
  '.OrderStatusUpdated',
  'OrderStatusUpdated',
  '.order.status.updated',
  'order.status.updated',
  '.App\\Events\\OrderStatusUpdated',
]

const LOCATION_EVENT_NAMES = [
  '.ArtisanLocationUpdated',
  'ArtisanLocationUpdated',
  '.artisan.location.updated',
  'artisan.location.updated',
  '.App\\Events\\ArtisanLocationUpdated',
]

const MESSAGE_EVENT_NAMES = [
  '.OrderMessageSent',
  'OrderMessageSent',
  '.order.message.sent',
  'order.message.sent',
  '.App\\Events\\OrderMessageSent',
]

export function getRealtimeConfig() {
  const key = import.meta.env.VITE_REVERB_APP_KEY || ''
  const host = import.meta.env.VITE_REVERB_HOST || (typeof window !== 'undefined' ? window.location.hostname : 'localhost')
  const scheme = import.meta.env.VITE_REVERB_SCHEME || (typeof window !== 'undefined' && window.location.protocol === 'https:' ? 'https' : 'http')
  const port = Number(import.meta.env.VITE_REVERB_PORT || (scheme === 'https' ? 443 : 8080))
  const apiBase = import.meta.env.VITE_API_BASE_URL || 'http://localhost:8001/api/v1'
  const backendOrigin = String(apiBase).replace(/\/api(\/v\d+)?\/?$/i, '')

  return {
    key,
    host,
    scheme,
    port,
    forceTLS: scheme === 'https',
    authEndpoint: `${backendOrigin}/broadcasting/auth`,
  }
}

export function getEchoInstance() {
  if (!FEATURE_FLAGS.V2_REALTIME_ECHO) {
    activeConnectionMode = 'polling_fallback'
    return null
  }
  if (echoInstance) return echoInstance
  if (typeof window === 'undefined') return null

  const cfg = getRealtimeConfig()
  if (!cfg.key) {
    activeConnectionMode = 'polling_fallback'
    return null
  }

  try {
    window.Pusher = Pusher
    echoInstance = new Echo({
      broadcaster: 'reverb',
      key: cfg.key,
      wsHost: cfg.host,
      wsPort: cfg.port,
      wssPort: cfg.port,
      forceTLS: cfg.forceTLS,
      enabledTransports: ['ws', 'wss'],
      authEndpoint: cfg.authEndpoint,
      authorizer: (channel) => ({
        authorize: (socketId, callback) => {
          const xsrfToken = getCsrfTokenFromCookie()
          const bearerToken = getToken()
          fetch(cfg.authEndpoint, {
            method: 'POST',
            credentials: 'include',
            headers: {
              'Content-Type': 'application/json',
              Accept: 'application/json',
              'X-Requested-With': 'XMLHttpRequest',
              ...(bearerToken ? { Authorization: `Bearer ${bearerToken}` } : {}),
              ...(xsrfToken ? { 'X-XSRF-TOKEN': xsrfToken } : {}),
            },
            body: JSON.stringify({
              socket_id: socketId,
              channel_name: channel.name,
            }),
          })
            .then(async (res) => {
              const payload = await res.json().catch(() => ({}))
              if (!res.ok) {
                callback(new Error(payload.message || 'Broadcast auth failed'), null)
                return
              }
              callback(null, payload)
            })
            .catch((err) => callback(err, null))
        },
      }),
    })

    const pusherConn = echoInstance?.connector?.pusher?.connection
    if (pusherConn && typeof pusherConn.bind === 'function') {
      pusherConn.bind('connected', () => {
        activeConnectionMode = 'reverb'
      })
      pusherConn.bind('disconnected', () => {
        activeConnectionMode = 'polling_fallback'
      })
      pusherConn.bind('error', () => {
        activeConnectionMode = 'polling_fallback'
      })
    }

    return echoInstance
  } catch (err) {
    console.warn('[Realtime] Reverb initialization skipped, falling back to polling:', err?.message)
    activeConnectionMode = 'polling_fallback'
    return null
  }
}

export function getRealtimeMode() {
  return activeConnectionMode
}

export function resetEchoForTests() {
  if (echoInstance && typeof echoInstance.disconnect === 'function') {
    try {
      echoInstance.disconnect()
    } catch {
      // ignore disconnect errors in tests
    }
  }
  echoInstance = null
  activeConnectionMode = 'polling_fallback'
}

function bindEvents(channel, eventNames, handler) {
  if (!channel || typeof channel.listen !== 'function' || typeof handler !== 'function') return
  for (const eventName of eventNames) {
    channel.listen(eventName, handler)
  }
}

function attachChannelSubscriptionFallback(channel, onSubscriptionSucceeded, onSubscriptionError) {
  if (!channel) return () => {}
  const cleanups = []

  if (typeof channel.subscribed === 'function') {
    channel.subscribed(onSubscriptionSucceeded)
  }
  if (typeof channel.error === 'function') {
    channel.error(onSubscriptionError)
  }
  const sub = channel.subscription
  if (sub && typeof sub.bind === 'function') {
    sub.bind('pusher:subscription_succeeded', onSubscriptionSucceeded)
    sub.bind('pusher:subscription_error', onSubscriptionError)
    cleanups.push(() => {
      if (typeof sub.unbind === 'function') {
        sub.unbind('pusher:subscription_succeeded', onSubscriptionSucceeded)
        sub.unbind('pusher:subscription_error', onSubscriptionError)
      }
    })
  }

  return () => {
    cleanups.forEach((fn) => fn())
  }
}

export function subscribeOrderRealtime(
  orderId,
  {
    artisanId = null,
    onStatusUpdated,
    onLocationUpdated,
    onMessageSent,
    onPollFallback,
    onModeChange,
    fallbackIntervalMs = 6000,
  } = {}
) {
  if (!orderId) return () => {}

  const channelName = `orders.${orderId}`
  const artisanChannelName = artisanId ? `artisan.${artisanId}` : null
  const echo = getEchoInstance()
  let channel = null
  let artisanChannel = null
  let fallbackTimer = null
  let subscriptionConfirmed = false
  let cleanupSubEvents = () => {}

  const startPollingFallback = () => {
    activeConnectionMode = 'polling_fallback'
    if (typeof onModeChange === 'function') onModeChange('polling_fallback')
    if (!fallbackTimer && typeof onPollFallback === 'function') {
      fallbackTimer = setInterval(() => {
        onPollFallback()
      }, fallbackIntervalMs)
    }
  }

  const stopPollingFallback = () => {
    if (fallbackTimer) {
      clearInterval(fallbackTimer)
      fallbackTimer = null
    }
  }

  if (echo) {
    try {
      channel = echo.private(channelName)
      bindEvents(channel, STATUS_EVENT_NAMES, (payload) => onStatusUpdated?.(payload))
      bindEvents(channel, LOCATION_EVENT_NAMES, (payload) => onLocationUpdated?.(payload))
      bindEvents(channel, MESSAGE_EVENT_NAMES, (payload) => onMessageSent?.(payload))
      if (artisanChannelName) {
        artisanChannel = echo.private(artisanChannelName)
        bindEvents(artisanChannel, LOCATION_EVENT_NAMES, (payload) => onLocationUpdated?.(payload))
      }

      // Toujours rester en fallback polling tant que l'abonnement au canal privé n'est pas confirmé
      startPollingFallback()

      cleanupSubEvents = attachChannelSubscriptionFallback(
        channel,
        () => {
          subscriptionConfirmed = true
          activeConnectionMode = 'reverb'
          stopPollingFallback()
          onModeChange?.('reverb')
        },
        () => {
          subscriptionConfirmed = false
          startPollingFallback()
        }
      )

      const pusherConn = echo?.connector?.pusher?.connection
      if (pusherConn && typeof pusherConn.bind === 'function') {
        const handleConnected = () => {
          if (subscriptionConfirmed) {
            stopPollingFallback()
            onModeChange?.('reverb')
          }
        }
        const handleDisconnected = () => {
          subscriptionConfirmed = false
          startPollingFallback()
        }
        pusherConn.bind('connected', handleConnected)
        pusherConn.bind('disconnected', handleDisconnected)
        pusherConn.bind('error', handleDisconnected)

        return () => {
          cleanupSubEvents()
          stopPollingFallback()
          if (typeof pusherConn.unbind === 'function') {
            pusherConn.unbind('connected', handleConnected)
            pusherConn.unbind('disconnected', handleDisconnected)
            pusherConn.unbind('error', handleDisconnected)
          }
          try {
            echo.leave(channelName)
            if (artisanChannelName) echo.leave(artisanChannelName)
          } catch {
            // ignore leave error
          }
        }
      }
    } catch (err) {
      console.warn('[Realtime] Channel subscription fallback:', err?.message)
      startPollingFallback()
    }
  } else {
    startPollingFallback()
  }

  return () => {
    cleanupSubEvents()
    stopPollingFallback()
    if (echo && channel) {
      try {
        echo.leave(channelName)
        if (artisanChannelName) echo.leave(artisanChannelName)
      } catch {
        // ignore leave error
      }
    }
  }
}

export function subscribeArtisanRealtime(
  artisanId,
  {
    onOfferReceived,
    onStatusUpdated,
    onPollFallback,
    onModeChange,
    fallbackIntervalMs = 6000,
  } = {}
) {
  if (!artisanId) {
    let fallbackTimer = null
    onModeChange?.('polling_fallback')
    if (typeof onPollFallback === 'function') {
      fallbackTimer = setInterval(onPollFallback, fallbackIntervalMs)
    }
    return () => {
      if (fallbackTimer) clearInterval(fallbackTimer)
    }
  }

  const channelName = `artisan.${artisanId}`
  const echo = getEchoInstance()
  let fallbackTimer = null
  let cleanupSubEvents = () => {}

  const startPolling = () => {
    onModeChange?.('polling_fallback')
    if (!fallbackTimer && typeof onPollFallback === 'function') {
      fallbackTimer = setInterval(onPollFallback, fallbackIntervalMs)
    }
  }

  const stopPolling = () => {
    if (fallbackTimer) {
      clearInterval(fallbackTimer)
      fallbackTimer = null
    }
  }

  if (echo) {
    try {
      const channel = echo.private(channelName)
      bindEvents(channel, ['.OrderOfferCreated', 'OrderOfferCreated', '.order.offer.created', 'order.offer.created', '.OrderDispatched', 'OrderDispatched'], (payload) => {
        onOfferReceived?.(payload)
      })
      bindEvents(channel, STATUS_EVENT_NAMES, (payload) => {
        onStatusUpdated?.(payload)
      })
      startPolling()
      cleanupSubEvents = attachChannelSubscriptionFallback(
        channel,
        () => {
          stopPolling()
          onModeChange?.('reverb')
        },
        () => {
          startPolling()
        }
      )
      return () => {
        cleanupSubEvents()
        stopPolling()
        try {
          echo.leave(channelName)
        } catch {
          // ignore
        }
      }
    } catch {
      startPolling()
    }
  } else {
    startPolling()
  }

  return () => {
    cleanupSubEvents()
    stopPolling()
  }
}
