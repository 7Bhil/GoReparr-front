import { createContext, useContext, useState, useEffect, useCallback, useRef } from 'react'
import { api, removeToken, fetchSanctumCsrfCookie, getBackendOrigin } from '../services/api'
import { syncPushSubscriptionIfGranted } from '../services/pushService'

const AuthContext = createContext(null)

const ADMIN_SESSION_TTL_MS = 4 * 60 * 60 * 1000 // 4h max
const ADMIN_INACTIVITY_TIMEOUT_MS = 30 * 60 * 1000 // 30 min sans activité
const PRIVILEGED_ROLES = new Set(['admin', 'moderator', 'finance', 'support', 'dev', 'developer'])

function isPrivilegedRole(user) {
  return Boolean(user && PRIVILEGED_ROLES.has(String(user.role || '').toLowerCase()))
}

export function AuthProvider({ children }) {
  // Jamais initialisé depuis localStorage : la session est vérifiée via /auth/me (cookie HttpOnly Sanctum)
  const [user, setUser] = useState(null)
  const [loading, setLoading] = useState(true)
  const userRef = useRef(null)
  const loginStartedAtRef = useRef(0)
  const lastActivityAtRef = useRef(Date.now())

  const updateUserState = useCallback((userData) => {
    const validUser =
      userData && typeof userData === 'object' && (userData.id || userData.role || userData.email)
        ? userData
        : null
    userRef.current = validUser
    setUser(validUser)
    if (validUser && isPrivilegedRole(validUser)) {
      if (!loginStartedAtRef.current) loginStartedAtRef.current = Date.now()
      lastActivityAtRef.current = Date.now()
    } else if (!validUser) {
      loginStartedAtRef.current = 0
    }
    try {
      localStorage.removeItem('goreparr_user')
      localStorage.removeItem('goreparr_token')
      localStorage.removeItem('goreparr_admin_login_at')
    } catch {
      // Ignorer
    }
  }, [])

  const logout = useCallback(async () => {
    removeToken()
    updateUserState(null)
    try {
      await fetchSanctumCsrfCookie().catch(() => {})
      await api.post('/auth/logout')
    } catch {
      // Ignorer les erreurs réseau à la déconnexion
    }
  }, [updateUserState])

  const fetchCurrentUser = useCallback(async () => {
    try {
      const data = await api.get('/auth/me')
      const currentUser = data?.user || data?.data?.user || (data?.id || data?.role ? data : null)
      if (currentUser) {
        updateUserState(currentUser)
        syncPushSubscriptionIfGranted(currentUser)
        return currentUser
      }
      updateUserState(null)
      return null
    } catch (err) {
      console.warn('Session verification notice:', err.message)
      if (err.status === 401) {
        removeToken()
      }
      updateUserState(null)
      return null
    } finally {
      setLoading(false)
    }
  }, [updateUserState])

  useEffect(() => {
    fetchCurrentUser()

    const bumpActivity = () => {
      lastActivityAtRef.current = Date.now()
    }

    const checkAdminSessionExpiry = () => {
      const current = userRef.current
      if (!current || !isPrivilegedRole(current)) return
      const now = Date.now()
      const maxExpired =
        loginStartedAtRef.current > 0 && now - loginStartedAtRef.current >= ADMIN_SESSION_TTL_MS
      const idleExpired = now - lastActivityAtRef.current >= ADMIN_INACTIVITY_TIMEOUT_MS
      if (maxExpired || idleExpired) {
        console.warn('[Security] Session administrateur expirée (inactivité ou TTL). Déconnexion automatique.')
        logout()
      }
    }

    const expiryInterval = setInterval(checkAdminSessionExpiry, 30000)

    const handleUnauthorized = () => {
      updateUserState(null)
    }

    if (typeof window !== 'undefined') {
      window.addEventListener('goreparr:unauthorized', handleUnauthorized)
      window.addEventListener('mousemove', bumpActivity, { passive: true })
      window.addEventListener('keydown', bumpActivity, { passive: true })
      window.addEventListener('click', bumpActivity, { passive: true })
      window.addEventListener('touchstart', bumpActivity, { passive: true })
    }

    return () => {
      clearInterval(expiryInterval)
      if (typeof window !== 'undefined') {
        window.removeEventListener('goreparr:unauthorized', handleUnauthorized)
        window.removeEventListener('mousemove', bumpActivity)
        window.removeEventListener('keydown', bumpActivity)
        window.removeEventListener('click', bumpActivity)
        window.removeEventListener('touchstart', bumpActivity)
      }
    }
  }, [fetchCurrentUser, logout, updateUserState])

  const login = async (loginInput, password) => {
    await fetchSanctumCsrfCookie().catch(() => {})
    const data = await api.post('/auth/login', {
      login: loginInput,
      password,
    })
    const currentUser = data?.user || data?.data?.user || (data?.id || data?.role ? data : null)
    if (currentUser) {
      loginStartedAtRef.current = Date.now()
      lastActivityAtRef.current = Date.now()
      updateUserState(currentUser)
      syncPushSubscriptionIfGranted(currentUser)
    }
    return data
  }

  const register = async (payload) => {
    await fetchSanctumCsrfCookie().catch(() => {})
    const data = await api.post('/auth/register', payload)
    const currentUser = data?.user || data?.data?.user || (data?.id || data?.role ? data : null)
    if (currentUser) {
      loginStartedAtRef.current = Date.now()
      lastActivityAtRef.current = Date.now()
      updateUserState(currentUser)
    }
    return data
  }

  const startGoogleLogin = () => {
    if (typeof window !== 'undefined') {
      window.location.href = `${getBackendOrigin()}/api/v1/auth/google/redirect`
    }
  }

  const updateBirthDate = async (birthDate) => {
    await fetchSanctumCsrfCookie().catch(() => {})
    const data = await api.put('/auth/birth-date', { birth_date: birthDate })
    const currentUser = data?.user || data?.data?.user || data
    updateUserState(currentUser)
    return data
  }

  const isAuthenticated = Boolean(user)

  return (
    <AuthContext.Provider
      value={{
        user,
        loading,
        login,
        register,
        startGoogleLogin,
        updateBirthDate,
        updateUserState,
        logout,
        refreshUser: fetchCurrentUser,
        isAuthenticated,
        isSessionVerified: isAuthenticated,
        isAdmin: isAuthenticated && user?.role === 'admin',
        isModerator: isAuthenticated && user?.role === 'moderator',
        isSupport: isAuthenticated && user?.role === 'support',
        isFinance: isAuthenticated && user?.role === 'finance',
        isBlogEditor: isAuthenticated && user?.role === 'blog_editor',
        isDev: isAuthenticated && (user?.role === 'dev' || user?.role === 'developer'),
        isStaff:
          isAuthenticated &&
          ['admin', 'moderator', 'support', 'finance'].includes(user?.role),
        isArtisan: isAuthenticated && user?.role === 'artisan',
        isClient: isAuthenticated && user?.role === 'client',
      }}
    >
      {children}
    </AuthContext.Provider>
  )
}

export function useAuth() {
  const context = useContext(AuthContext)
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider')
  }
  return context
}
