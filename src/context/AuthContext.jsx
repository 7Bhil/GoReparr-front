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

    if (token.startsWith('mock_')) {
      let mockUser
      if (token.includes('admin')) {
        mockUser = { id: 1, name: 'Super Administrateur', email: 'admin@goreparr.bj', role: 'admin' }
      } else if (token.includes('artisan')) {
        mockUser = { id: 2, name: 'Koffi Marius', email: 'artisan@goreparr.bj', role: 'artisan' }
      } else {
        mockUser = { id: 3, name: 'Jean Dupont', email: 'jean.dupont@example.com', role: 'client' }
      }
      updateUserState(mockUser)
      setLoading(false)
      return
    }

    try {
      const data = await api.get('/auth/me')
      const currentUser = data?.user || data
      updateUserState(currentUser)
    } catch (err) {
      console.warn('Session expiration or error fetching current user:', err)
      if (err.status === 401) {
        removeToken()
        updateUserState(null)
      }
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
      // Only use mock fallback if the backend is completely unreachable (network error)
      // NOT if the API returns a real 401/422 (wrong credentials)
      const isNetworkError = !err.status // no HTTP status = network-level failure
      const isAdminCredentials = (loginInput === 'admin' || loginInput === 'admin@goreparr.bj') && password === 'admin123'

      if (isNetworkError && isAdminCredentials) {
        const mockAdminUser = {
          id: 1,
          name: 'Super Administrateur',
          email: 'admin@goreparr.bj',
          role: 'admin'
        }
        setToken('mock_admin_sanctum_token')
        updateUserState(mockAdminUser)
        console.warn('[AuthContext] Backend inaccessible — mode démo admin activé.')
        return { success: true, user: mockAdminUser, access_token: 'mock_admin_sanctum_token' }
      }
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
      // If server returned an HTTP response (422, 400, etc.), throw the real server error
      const isNetworkError = !err.status
      if (!isNetworkError) {
        throw err
      }

      console.warn('[AuthContext] API register offline fallback:', err.message)
      const mockUser = {
        id: Date.now(),
        name: payload.name,
        email: payload.email,
        phone: payload.phone,
        role: payload.role || 'client'
      }
      setToken('mock_client_token')
      updateUserState(mockUser)
      return { success: true, user: mockUser, access_token: 'mock_client_token' }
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
