import { render, screen } from '@testing-library/react'
import { describe, it, expect, vi } from 'vitest'
import { MemoryRouter } from 'react-router-dom'
import DashboardOrder from '@/components/dashboard/DashboardOrder'
import { AuthProvider } from '@/context/AuthContext'

vi.mock('@/services/api', () => ({
  api: {
    get: vi.fn(() => Promise.resolve({ data: [] })),
    post: vi.fn(() => Promise.resolve({ data: {} })),
  },
  getToken: () => null,
  setToken: vi.fn(),
  removeToken: vi.fn(),
  fetchSanctumCsrfCookie: vi.fn(() => Promise.resolve(true)),
  getBackendOrigin: () => 'http://localhost:8001',
}))

describe('DashboardOrder Component Rendering', () => {
  it('renders without throwing when mounted inside MemoryRouter', () => {
    localStorage.setItem('goreparr_user', JSON.stringify({ id: 1, name: 'Jean Test', role: 'client' }))
    const { container } = render(
      <MemoryRouter initialEntries={['/dashboard/order']}>
        <AuthProvider>
          <DashboardOrder />
        </AuthProvider>
      </MemoryRouter>
    )
    expect(container).toBeTruthy()
    expect(screen.getByText(/Choisissez votre prestation/i)).toBeTruthy()
  })

  it('renders properly when preselected service query param is provided', () => {
    const { container } = render(
      <MemoryRouter initialEntries={['/dashboard/order?service=Plomberie']}>
        <AuthProvider>
          <DashboardOrder />
        </AuthProvider>
      </MemoryRouter>
    )
    expect(container).toBeTruthy()
  })

  it('renders properly when preselected service query param does NOT exist', () => {
    const { container } = render(
      <MemoryRouter initialEntries={['/dashboard/order?service=ServiceInexistant123']}>
        <AuthProvider>
          <DashboardOrder />
        </AuthProvider>
      </MemoryRouter>
    )
    expect(container).toBeTruthy()
  })
})
