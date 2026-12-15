import Echo from 'laravel-echo'
import Pusher from 'pusher-js'
import { getToken } from '@/services/api'

let echoInstance = null
let activeConnectionMode = 'polling_fallback'

const DEFAULT_API_BASE = import.meta.env.VITE_API_BASE_URL || 'http://localhost:8001/api/v1'

function resolveBackendOrigin() {
  return DEFAULT_API_BASE.replace(/\/api(\/v\d+)?\/?$/i, '')
}

function readXsrfCookie() {
  if (typeof document === 'undefined' || !document.cookie) return null
  const match = document.cookie.split('; ').find((row) => row.startsWith('XSRF-TOKEN='))
  if (!match) return null
  try {
    return decodeURIComponent(match.split('=').slice(1).join('='))
  } catch {
    return null
  }
}

const STATUS_EVENT_NAMES = [
  '.OrderStatusUpdated',
  'OrderStatusUpdated',
  '.App\\Events\\OrderStatusUpdated',
]

const LOCATION_EVENT_NAMES = [
  '.ArtisanLocationUpdated',
  'ArtisanLocationUpdated',
  '.App\\Events\\ArtisanLocationUpdated',
]

const MESSAGE_EVENT_NAMES = [
  '.OrderMessageSent',
  'OrderMessageSent',
  '.App\\Events\\OrderMessageSent',
]

export function getRealtimeConfig() {
  const key = import.meta.env.VITE_REVERB_APP_KEY || ''
  const host = import.meta.env.VITE_REVERB_HOST || (typeof window !== 'undefined' ? window.location.hostname : 'localhost')
  const scheme = import.meta.env.VITE_REVERB_SCHEME || (typeof window !== 'undefined' && window.location.protocol === 'https:' ? 'https' : 'http')
  const port = Number(import.meta.env.VITE_REVERB_PORT || (scheme === 'https' ? 443 : 8080))
  const backendOrigin = resolveBackendOrigin()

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
          const xsrfToken = readXsrfCookie()
          const bearerToken = typeof getToken === 'function' ? getToken() : null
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

export function subscribeOrderRealtime(
  orderId,
  {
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
  const echo = getEchoInstance()
  let channel = null
  let fallbackTimer = null
  let mode = 'polling_fallback'

  const startPollingFallback = () => {
    mode = 'polling_fallback'
    if (typeof onModeChange === 'function') onModeChange(mode)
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

      const pusherConn = echo?.connector?.pusher?.connection
      if (pusherConn?.state === 'connected') {
        mode = 'reverb'
        onModeChange?.('reverb')
      } else {
        startPollingFallback()
      }

      if (pusherConn && typeof pusherConn.bind === 'function') {
        const handleConnected = () => {
          mode = 'reverb'
          stopPollingFallback()
          onModeChange?.('reverb')
        }
        const handleDisconnected = () => {
          startPollingFallback()
        }
        pusherConn.bind('connected', handleConnected)
        pusherConn.bind('disconnected', handleDisconnected)
        pusherConn.bind('error', handleDisconnected)

        return () => {
          stopPollingFallback()
          if (typeof pusherConn.unbind === 'function') {
            pusherConn.unbind('connected', handleConnected)
            pusherConn.unbind('disconnected', handleDisconnected)
            pusherConn.unbind('error', handleDisconnected)
          }
          try {
            echo.leave(channelName)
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
    stopPollingFallback()
    if (echo && channel) {
      try {
        echo.leave(channelName)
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

  const startPolling = () => {
    onModeChange?.('polling_fallback')
    if (!fallbackTimer && typeof onPollFallback === 'function') {
      fallbackTimer = setInterval(onPollFallback, fallbackIntervalMs)
    }
  }

  if (echo) {
    try {
      const channel = echo.private(channelName)
      bindEvents(channel, ['.OrderOfferCreated', 'OrderOfferCreated', '.OrderDispatched', 'OrderDispatched'], (payload) => {
        onOfferReceived?.(payload)
      })
      bindEvents(channel, STATUS_EVENT_NAMES, (payload) => {
        onStatusUpdated?.(payload)
      })
      startPolling()
      return () => {
        if (fallbackTimer) clearInterval(fallbackTimer)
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
    if (fallbackTimer) clearInterval(fallbackTimer)
  }
}
