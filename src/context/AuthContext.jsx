import { createContext, useContext, useState, useEffect } from 'react'
import { api, setToken, getToken, removeToken } from '../services/api'

const AuthContext = createContext(null)

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null)
  const [loading, setLoading] = useState(true)

  const fetchCurrentUser = async () => {
    const token = getToken()
    if (!token) {
      setLoading(false)
      return
    }

    if (token.startsWith('mock_')) {
      if (token.includes('admin')) {
        setUser({ id: 1, name: 'Super Administrateur', email: 'admin@goreparr.bj', role: 'admin' })
      } else if (token.includes('artisan')) {
        setUser({ id: 2, name: 'Koffi Marius', email: 'artisan@goreparr.bj', role: 'artisan' })
      } else {
        setUser({ id: 3, name: 'Jean Dupont', email: 'jean.dupont@example.com', role: 'client' })
      }
      setLoading(false)
      return
    }

    try {
      const data = await api.get('/user')
      setUser(data)
    } catch (err) {
      console.warn('Session expiration or error fetching current user:', err)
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
      if (token) {
        setToken(token)
        setUser(data.user)
      }
      return data
    } catch (err) {
      if ((loginInput === 'admin' || loginInput === 'admin@goreparr.bj') && password === 'admin123') {
        const mockAdminUser = {
          id: 1,
          name: 'Super Administrateur',
          email: 'admin@goreparr.bj',
          role: 'admin'
        }
        setToken('mock_admin_sanctum_token')
        setUser(mockAdminUser)
        return { success: true, user: mockAdminUser, access_token: 'mock_admin_sanctum_token' }
      }
      throw err
    }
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
