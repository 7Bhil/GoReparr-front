import { createContext, useContext, useState, useEffect } from 'react'
import { api, setToken, getToken, removeToken } from '../services/api'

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
  const [isServerWaking, setIsServerWaking] = useState(false)

  useEffect(() => {
    const handleWaking = (e) => {
      setIsServerWaking(Boolean(e.detail?.isWaking))
    }
    window.addEventListener('goreparr:server-waking', handleWaking)
    return () => window.removeEventListener('goreparr:server-waking', handleWaking)
  }, [])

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
    } catch (err) {
      console.warn('Session verification notice:', err.message)
      // Only wipe session if server explicitly returned 401 or 403
      if (err.status === 401 || err.status === 403) {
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

  const logout = async () => {
    try {
      await api.post('/auth/logout')
    } catch (err) {
      // Ignored error on logout
    } finally {
      removeToken()
      updateUserState(null)
    }
  }

  return (
    <AuthContext.Provider
      value={{
        user,
        loading,
        isServerWaking,
        login,
        register,
        logout,
        refreshUser: fetchCurrentUser,
        isAuthenticated: !!user,
        isAdmin: user?.role === 'admin',
        isArtisan: user?.role === 'artisan',
        isClient: user?.role === 'client'
      }}
    >
      {/* Top Banner when Render server is waking up */}
      {isServerWaking && (
        <div className="bg-amber-600 text-white text-xs py-2 px-4 text-center flex items-center justify-center gap-2 font-medium z-[9999] relative animate-pulse shadow-md">
          <span className="w-2 h-2 rounded-full bg-white animate-ping" />
          <span>⚡ Connexion au serveur GoRéparr en cours... (Le serveur est en train de sortir de veille, merci de patienter quelques secondes)</span>
        </div>
      )}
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
