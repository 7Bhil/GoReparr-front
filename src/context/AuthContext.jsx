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
      console.warn('Vérification de la session échouée (serveur indisponible ou session expirée):', err.message)
      // When backend is stopped/offline OR token is invalid (401), disconnect session
      removeToken()
      updateUserState(null)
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
