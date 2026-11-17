import { createContext, useContext, useState, useEffect } from 'react'
import { api, setToken, getToken, removeToken } from '../services/api'
import { syncPushSubscriptionIfGranted } from '../services/pushService'

const AuthContext = createContext(null)

export function AuthProvider({ children }) {
  const [user, setUser] = useState(() => {
    try {
      const cached = localStorage.getItem('goreparr_user')
      return cached ? JSON.parse(cached) : null
    } catch {
      return null
    }
  })
  const [loading, setLoading] = useState(true)

  const updateUserState = (userData) => {
    setUser(userData)
    if (userData) {
      try {
        localStorage.setItem('goreparr_user', JSON.stringify(userData))
      } catch (e) {
        console.warn('Unable to cache user in localStorage:', e)
      }
    } else {
      localStorage.removeItem('goreparr_user')
    }
  }

  const fetchCurrentUser = async () => {
    const token = getToken()
    if (!token) {
      updateUserState(null)
      setLoading(false)
      return
    }

    try {
      const data = await api.get('/auth/me')
      const currentUser = data?.user || data
      updateUserState(currentUser)
      syncPushSubscriptionIfGranted()
    } catch (err) {
      console.warn('Session verification notice:', err.message)
      // Only wipe session if server explicitly returned 401 (token invalid/expired)
      if (err.status === 401) {
        removeToken()
        updateUserState(null)
      }
      // If network error (Render sleep), keep cached user state so page doesn't crash or force-logout prematurely
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    fetchCurrentUser()

    // Vérification de l'expiration 4h pour la session administrateur
    const checkAdminSessionExpiry = () => {
      try {
        const storedUser = localStorage.getItem('goreparr_user')
        const adminLoginTime = localStorage.getItem('goreparr_admin_login_at')
        if (storedUser && adminLoginTime) {
          const parsed = JSON.parse(storedUser)
          if (parsed?.role === 'admin') {
            const elapsedMs = Date.now() - Number(adminLoginTime)
            const fourHoursMs = 4 * 60 * 60 * 1000 // 4 heures = 14 400 000 ms
            if (elapsedMs >= fourHoursMs) {
              console.warn('[Security] Session administrateur expirée après 4h. Déconnexion automatique.')
              logout()
            }
          }
        }
      } catch (err) {
        // En cas d'erreur de parsing, ignorer
      }
    }

    // Vérifier immédiatement puis toutes les minutes
    checkAdminSessionExpiry()
    const expiryInterval = setInterval(checkAdminSessionExpiry, 60000)

    const handleUnauthorized = () => {
      updateUserState(null)
    }

    if (typeof window !== 'undefined') {
      window.addEventListener('goreparr:unauthorized', handleUnauthorized)
    }

    return () => {
      clearInterval(expiryInterval)
      if (typeof window !== 'undefined') {
        window.removeEventListener('goreparr:unauthorized', handleUnauthorized)
      }
    }
  }, [])

  const login = async (loginInput, password) => {
    try {
      const data = await api.post('/auth/login', {
        login: loginInput,
        password
      })
      const token = data.access_token || data.token
      const currentUser = data.user || data
      if (token) {
        setToken(token)
        updateUserState(currentUser)
        syncPushSubscriptionIfGranted()
        if (currentUser?.role === 'admin') {
          localStorage.setItem('goreparr_admin_login_at', String(Date.now()))
        } else {
          localStorage.removeItem('goreparr_admin_login_at')
        }
      }
      return data
    } catch (err) {
      throw err
    }
  }

  const register = async (payload) => {
    try {
      const data = await api.post('/auth/register', payload)
      const token = data.access_token || data.token
      const currentUser = data.user || data
      if (token) {
        setToken(token)
        updateUserState(currentUser)
      }
      return data
    } catch (err) {
      throw err
    }
  }

  const updateBirthDate = async (birthDate) => {
    try {
      const data = await api.put('/auth/birth-date', { birth_date: birthDate })
      const currentUser = data?.user || data
      updateUserState(currentUser)
      return data
    } catch (err) {
      throw err
    }
  }

  const logout = async () => {
    // 1. Purge locale immédiate : l'interface réagit à la milliseconde sans attente
    removeToken()
    localStorage.removeItem('goreparr_admin_login_at')
    updateUserState(null)

    // 2. Notification au serveur en arrière-plan (sans bloquer l'utilisateur)
    try {
      await api.post('/auth/logout')
    } catch (err) {
      // Ignoré si le serveur met du temps ou si la connexion est lente
    }
  }

  return (
    <AuthContext.Provider
      value={{
        user,
        loading,
        login,
        register,
        updateBirthDate,
        updateUserState,
        logout,
        refreshUser: fetchCurrentUser,
        isAuthenticated: !!user,
        isAdmin: user?.role === 'admin',
        isModerator: user?.role === 'moderator',
        isSupport: user?.role === 'support',
        isFinance: user?.role === 'finance',
        isStaff: user?.role === 'admin' || user?.role === 'moderator' || user?.role === 'support' || user?.role === 'finance',
        isArtisan: user?.role === 'artisan',
        isClient: user?.role === 'client'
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
