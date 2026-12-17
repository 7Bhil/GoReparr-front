import { createContext, useContext, useState, useEffect, useCallback, useRef } from 'react'
import { removeToken } from '../services/api'
import {
  verifySession,
  loginSession,
  registerSession,
  refreshSession as refreshSessionService,
  updateSessionBirthDate,
  logoutSession,
  isPrivilegedSessionExpired,
  purgeClientCaches
} from '../services/session'
import { syncPushSubscriptionIfGranted } from '../services/pushService'
import {
  ROLES,
  getUserRole,
  hasCapability,
  hasAnyRole,
  hasTechnicalDevRole,
  isPrivilegedUser
} from '../auth/permissions'

const AuthContext = createContext(null)

export function AuthProvider({ children }) {
  // Jamais initialisé depuis localStorage : le profil n'est connu qu'après vérification serveur
  const [user, setUser] = useState(null)
  const [isSessionVerified, setIsSessionVerified] = useState(false)
  const [loading, setLoading] = useState(true)
  const userRef = useRef(null)

  const updateUserState = useCallback((userData, { verified } = {}) => {
    userRef.current = userData || null
    setUser(userData || null)
    if (typeof verified === 'boolean') {
      setIsSessionVerified(Boolean(userData) && verified)
    } else if (!userData) {
      setIsSessionVerified(false)
    }
  }, [])

  const fetchCurrentUser = useCallback(async ({ signal } = {}) => {
    try {
      const { user: currentUser, verified } = await verifySession({ signal })
      if (signal?.aborted) return null

      if (currentUser && verified) {
        updateUserState(currentUser, { verified: true })
        syncPushSubscriptionIfGranted()
        return currentUser
      }

      updateUserState(null, { verified: false })
      return null
    } catch (err) {
      if (err?.isAborted || signal?.aborted) return null
      console.warn('Session verification notice:', err.message)

      if (err.status === 401) {
        removeToken()
        purgeClientCaches()
      }

      // Ne jamais utiliser un profil mis en cache côté client comme preuve d'accès
      updateUserState(null, { verified: false })
      return null
    } finally {
      if (!signal?.aborted) {
        setLoading(false)
      }
    }
  }, [updateUserState])

  const logout = useCallback(async () => {
    updateUserState(null, { verified: false })
    await logoutSession()
  }, [updateUserState])

  useEffect(() => {
    const controller = new AbortController()
    fetchCurrentUser({ signal: controller.signal })

    const checkPrivilegedExpiry = () => {
      if (userRef.current && isPrivilegedSessionExpired(userRef.current)) {
        console.warn('[Security] Session privilégiée expirée après 4h. Déconnexion automatique.')
        logout()
      }
    }

    const expiryInterval = setInterval(checkPrivilegedExpiry, 60000)

    const handleUnauthorized = () => {
      updateUserState(null, { verified: false })
      purgeClientCaches()
    }

    if (typeof window !== 'undefined') {
      window.addEventListener('goreparr:unauthorized', handleUnauthorized)
    }

    return () => {
      controller.abort()
      clearInterval(expiryInterval)
      if (typeof window !== 'undefined') {
        window.removeEventListener('goreparr:unauthorized', handleUnauthorized)
      }
    }
  }, [fetchCurrentUser, logout, updateUserState])

  const login = async (loginInput, password) => {
    const { data, user: currentUser } = await loginSession(loginInput, password)
    if (currentUser) {
      updateUserState(currentUser, { verified: true })
      syncPushSubscriptionIfGranted()
    }
    return data
  }

  const register = async (payload) => {
    const { data, user: currentUser } = await registerSession(payload)
    if (currentUser) {
      updateUserState(currentUser, { verified: true })
    }
    return data
  }

  const updateBirthDate = async (birthDate) => {
    const { data, user: currentUser } = await updateSessionBirthDate(birthDate)
    if (currentUser) {
      updateUserState(currentUser, { verified: true })
    }
    return data
  }

  const refreshSession = useCallback(async () => {
    const { user: refreshedUser, verified } = await refreshSessionService()
    updateUserState(refreshedUser, { verified })
    return refreshedUser
  }, [updateUserState])

  const role = getUserRole(user)
  const isAuthenticated = Boolean(user && isSessionVerified)

  return (
    <AuthContext.Provider
      value={{
        user,
        loading,
        isSessionVerified,
        login,
        register,
        updateBirthDate,
        updateUserState,
        logout,
        refreshUser: fetchCurrentUser,
        refreshSession,
        can: (capability) => isAuthenticated && hasCapability(user, capability),
        hasRole: (roles) => isAuthenticated && hasAnyRole(user, roles),
        isAuthenticated,
        isAdmin: isAuthenticated && role === ROLES.ADMIN,
        isModerator: isAuthenticated && role === ROLES.MODERATOR,
        isSupport: isAuthenticated && role === ROLES.SUPPORT,
        isFinance: isAuthenticated && role === ROLES.FINANCE,
        isBlogEditor: isAuthenticated && role === ROLES.BLOG_EDITOR,
        isDev: isAuthenticated && hasTechnicalDevRole(user),
        isStaff: isAuthenticated && isPrivilegedUser(user),
        isArtisan: isAuthenticated && role === ROLES.ARTISAN,
        isClient: isAuthenticated && role === ROLES.CLIENT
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
