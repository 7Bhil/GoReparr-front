import { api, getToken, setToken, removeToken, fetchSanctumCsrfCookie, clearApiCache } from './api'
import { isPrivilegedUser } from '@/auth/permissions'

const AUTH_MODE = (import.meta.env.VITE_AUTH_MODE || 'token').toLowerCase()
const SESSION_STARTED_KEY = 'goreparr_session_started_at'
const SESSION_SERVER_EXPIRES_KEY = 'goreparr_session_expires_at'
export const PRIVILEGED_SESSION_TTL_MS = 4 * 60 * 60 * 1000 // 4 heures

function readSessionStartedAt() {
  try {
    const value = sessionStorage.getItem(SESSION_STARTED_KEY)
    return value ? Number(value) : null
  } catch {
    return null
  }
}

function readServerExpiresAt() {
  try {
    const value = sessionStorage.getItem(SESSION_SERVER_EXPIRES_KEY)
    return value ? Number(value) : null
  } catch {
    return null
  }
}

export function recordPrivilegedLogin(user) {
  try {
    if (isPrivilegedUser(user)) {
      if (!readSessionStartedAt()) {
        sessionStorage.setItem(SESSION_STARTED_KEY, String(Date.now()))
      }
      if (user?.session_expires_at) {
        const expMs = new Date(user.session_expires_at).getTime()
        if (Number.isFinite(expMs)) {
          sessionStorage.setItem(SESSION_SERVER_EXPIRES_KEY, String(expMs))
        }
      }
    } else {
      sessionStorage.removeItem(SESSION_STARTED_KEY)
      sessionStorage.removeItem(SESSION_SERVER_EXPIRES_KEY)
    }
    // Supprimer l'ancienne clé localStorage si présente
    localStorage.removeItem('goreparr_admin_login_at')
  } catch {
    // Ignorer si storage indisponible
  }
}

export function clearPrivilegedLogin() {
  try {
    sessionStorage.removeItem(SESSION_STARTED_KEY)
    sessionStorage.removeItem(SESSION_SERVER_EXPIRES_KEY)
    localStorage.removeItem('goreparr_admin_login_at')
  } catch {
    // Ignorer
  }
}

export function isPrivilegedSessionExpired(user, now = Date.now()) {
  if (!isPrivilegedUser(user)) return false
  const serverExp = user?.session_expires_at
    ? new Date(user.session_expires_at).getTime()
    : readServerExpiresAt()
  if (serverExp && Number.isFinite(serverExp) && now >= serverExp) {
    return true
  }
  const startedAt = readSessionStartedAt()
  if (!startedAt || !Number.isFinite(startedAt)) return false
  return now - startedAt >= PRIVILEGED_SESSION_TTL_MS
}

export function hasSessionCredentialHint() {
  if (AUTH_MODE === 'cookie') {
    return true
  }
  return Boolean(getToken())
}

/**
 * Purge les caches du Service Worker et de Cache Storage après déconnexion ou expiration 401.
 */
export async function purgeClientCaches() {
  try {
    if (typeof navigator !== 'undefined' && 'serviceWorker' in navigator) {
      const controller = navigator.serviceWorker.controller
      if (controller && typeof controller.postMessage === 'function') {
        controller.postMessage({ type: 'GOREPARR_PURGE_CACHE' })
      }
      if (typeof navigator.serviceWorker.getRegistration === 'function') {
        const reg = await navigator.serviceWorker.getRegistration().catch(() => null)
        if (reg?.active && typeof reg.active.postMessage === 'function') {
          reg.active.postMessage({ type: 'GOREPARR_PURGE_CACHE' })
        }
      }
    }
  } catch {
    // Ne jamais bloquer la déconnexion sur une erreur SW
  }

  try {
    if (typeof caches !== 'undefined' && typeof caches.keys === 'function') {
      const cacheNames = await caches.keys()
      await Promise.all(cacheNames.map((name) => caches.delete(name)))
    }
  } catch {
    // Ignorer
  }
}

function extractUserFromPayload(data) {
  if (!data || typeof data !== 'object') return null
  const candidate = data.user || data.data?.user || (data.id || data.role ? data : null)
  if (!candidate || typeof candidate !== 'object') return null
  if (!candidate.id && !candidate.role && !candidate.email && !candidate.phone) return null
  return candidate
}

function rotateTokenIfProvided(data) {
  const nextToken = data?.access_token || data?.token
  if (nextToken && AUTH_MODE !== 'cookie') {
    setToken(nextToken)
  }
}

/**
 * Vérifie la session active directement auprès du serveur (/auth/me).
 * Ne lit jamais localStorage.goreparr_user comme preuve d'accès.
 */
export async function verifySession({ signal } = {}) {
  // Purge préventive de toute ancienne donnée profil mise en cache en localStorage
  try {
    localStorage.removeItem('goreparr_user')
  } catch {
    // Ignorer
  }

  if (!hasSessionCredentialHint()) {
    clearPrivilegedLogin()
    return { user: null, verified: false }
  }

  const data = await api.get('/auth/me', { signal, retries: 1 })
  rotateTokenIfProvided(data)
  const verifiedUser = extractUserFromPayload(data)

  if (!verifiedUser) {
    return { user: null, verified: false }
  }

  if (isPrivilegedSessionExpired(verifiedUser)) {
    await logoutSession()
    return { user: null, verified: false }
  }

  if (isPrivilegedUser(verifiedUser) && !readSessionStartedAt()) {
    recordPrivilegedLogin(verifiedUser)
  }

  return { user: verifiedUser, verified: true, data }
}

export async function loginSession(loginInput, password) {
  if (AUTH_MODE === 'cookie') {
    await fetchSanctumCsrfCookie().catch(() => false)
  }
  const data = await api.post('/auth/login', {
    login: loginInput,
    password
  })
  rotateTokenIfProvided(data)
  const currentUser = extractUserFromPayload(data)

  if (currentUser) {
    recordPrivilegedLogin(currentUser)
  }

  return { data, user: currentUser }
}

export async function registerSession(payload) {
  if (AUTH_MODE === 'cookie') {
    await fetchSanctumCsrfCookie().catch(() => false)
  }
  const data = await api.post('/auth/register', payload)
  rotateTokenIfProvided(data)
  const currentUser = extractUserFromPayload(data)

  if (currentUser) {
    recordPrivilegedLogin(currentUser)
  }

  return { data, user: currentUser }
}

export async function refreshSession({ signal } = {}) {
  try {
    const data = await api.post('/auth/refresh', {}, { signal })
    rotateTokenIfProvided(data)
    const user = extractUserFromPayload(data)
    if (user) {
      return { user, verified: true, data }
    }
  } catch (err) {
    // Si l'endpoint /auth/refresh n'existe pas encore, bascule sur /auth/me
    if (err?.status !== 404 && err?.status !== 405) {
      throw err
    }
  }
  return verifySession({ signal })
}

export async function updateSessionBirthDate(birthDate) {
  const data = await api.put('/auth/birth-date', { birth_date: birthDate })
  const currentUser = extractUserFromPayload(data)
  return { data, user: currentUser }
}

/**
 * Déconnexion complète :
 * 1. Capture le jeton actif pour permettre sa révocation effective côté backend
 * 2. Purge immédiatement l'état local, les caches SW/navigateur et les événements
 * 3. Appelle POST /auth/logout avec l'en-tête Authorization capturé
 */
export async function logoutSession() {
  const activeToken = getToken()

  removeToken()
  clearPrivilegedLogin()
  clearApiCache()

  if (typeof window !== 'undefined') {
    window.dispatchEvent(new CustomEvent('goreparr:session-cleared'))
  }

  const purgePromise = purgeClientCaches()

  try {
    const logoutHeaders = activeToken ? { Authorization: `Bearer ${activeToken}` } : {}
    await api.post('/auth/logout', {}, { headers: logoutHeaders, timeout: 5000 })
  } catch {
    // La session locale est déjà purgée même si le serveur est lent/injoignable
  } finally {
    await purgePromise
  }
}
