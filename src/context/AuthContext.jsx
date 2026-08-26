import { createContext, useContext, useState, useEffect } from 'react'
import { api, setToken, getToken, removeToken } from '../services/api'

const AuthContext = createContext(null)

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null)
  const [loading, setLoading] = useState(true)

  const fetchCurrentUser = async () => {
    const token = getToken()
    if (!token) {
      setUser(null)
      setLoading(false)
      return
    }

    try {
      const data = await api.get('/auth/me')
      setUser(data.user)
    } catch (err) {
      console.error('Session expiration or error fetching current user:', err)
      removeToken()
      setUser(null)
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    fetchCurrentUser()
  }, [])

  const login = async (loginInput, password) => {
    const data = await api.post('/auth/login', {
      login: loginInput,
      password
    })
    const token = data.access_token || data.token
    if (token) {
      setToken(token)
      setUser(data.user)
    }
    return data
  }

  const register = async (payload) => {
    const data = await api.post('/auth/register', payload)
    const token = data.access_token || data.token
    if (token) {
      setToken(token)
      setUser(data.user)
    }
    return data
  }

  const logout = async () => {
    try {
      await api.post('/auth/logout')
    } catch (err) {
      // Ignored error on logout
    } finally {
      removeToken()
      setUser(null)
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
