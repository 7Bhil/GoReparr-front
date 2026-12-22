import { render } from '@testing-library/react'
import { describe, it, expect, vi, beforeAll } from 'vitest'
import { MemoryRouter } from 'react-router-dom'
import { AuthProvider } from '@/context/AuthContext'

beforeAll(() => {
  Object.defineProperty(window, 'matchMedia', {
    writable: true,
    value: vi.fn().mockImplementation(query => ({
      matches: false,
      media: query,
      onchange: null,
      addListener: vi.fn(),
      removeListener: vi.fn(),
      addEventListener: vi.fn(),
      removeEventListener: vi.fn(),
      dispatchEvent: vi.fn(),
    })),
  })
})

// Mock services API
vi.mock('@/services/api', () => ({
  api: {
    get: vi.fn(() => Promise.resolve({ data: [] })),
    post: vi.fn(() => Promise.resolve({ data: {} })),
    patch: vi.fn(() => Promise.resolve({ data: {} })),
    delete: vi.fn(() => Promise.resolve({ data: {} })),
  },
  getToken: () => 'fake-token-pro',
  setToken: vi.fn(),
  removeToken: vi.fn(),
  getCachedResponse: vi.fn(() => undefined),
  setCachedResponse: vi.fn(),
  subscribeApiCache: vi.fn(() => () => {}),
  clearApiCache: vi.fn(),
  invalidateApiCache: vi.fn(),
  DEFAULT_STALE_TIME_MS: 15000,
}))

// Tous les composants de pages et d'espaces
import ServicesPage from '@/pages/ServicesPage'
import ArtisanProfilePage from '@/pages/ArtisanProfilePage'
import OrderTrackingPage from '@/pages/OrderTrackingPage'
import ForgotPassword from '@/pages/ForgotPassword'
import ResetPassword from '@/pages/ResetPassword'
import NotFound from '@/pages/NotFound'
import DevDashboard from '@/pages/DevDashboard'

import DashboardLayout from '@/components/dashboard/DashboardLayout'
import DashboardHome from '@/components/dashboard/DashboardHome'
import DashboardOrders from '@/components/dashboard/DashboardOrders'
import DashboardOrder from '@/components/dashboard/DashboardOrder'
import DashboardInvoices from '@/components/dashboard/DashboardInvoices'
import DashboardProfile from '@/components/dashboard/DashboardProfile'
import DashboardBecomeArtisan from '@/components/dashboard/DashboardBecomeArtisan'
import ArtisanDirectory from '@/components/dashboard/ArtisanDirectory'
import DashboardNotifications from '@/components/dashboard/DashboardNotifications'
import DashboardSupport from '@/components/dashboard/DashboardSupport'
import AdminComplaints from '@/components/admin/AdminComplaints'

import ArtisanLayout from '@/components/artisan/ArtisanLayout'
import ArtisanHome from '@/components/artisan/ArtisanHome'
import ArtisanRequests from '@/components/artisan/ArtisanRequests'
import ArtisanEarnings from '@/components/artisan/ArtisanEarnings'
import ArtisanProfile from '@/components/artisan/ArtisanProfile'

import AdminLayout from '@/components/admin/AdminLayout'
import AdminHome from '@/components/admin/AdminHome'
import AdminOrders from '@/components/admin/AdminOrders'
import AdminArtisans from '@/components/admin/AdminArtisans'
import AdminUsers from '@/components/admin/AdminUsers'
import AdminServices from '@/components/admin/AdminServices'
import AdminPayments from '@/components/admin/AdminPayments'
import AdminTransactions from '@/components/admin/AdminTransactions'
import AdminSettings from '@/components/admin/AdminSettings'
import AdminProfile from '@/components/admin/AdminProfile'

import ModerationLayout from '@/components/moderation/ModerationLayout'
import ModerationHome from '@/components/moderation/ModerationHome'
import ModerationProfile from '@/components/moderation/ModerationProfile'

import SupportLayout from '@/components/support/SupportLayout'
import SupportHome from '@/components/support/SupportHome'
import SupportProfile from '@/components/support/SupportProfile'

import FinanceLayout from '@/components/finance/FinanceLayout'
import FinanceHome from '@/components/finance/FinanceHome'
import FinanceSyscohada from '@/components/finance/FinanceSyscohada'
import FinanceFiscalite from '@/components/finance/FinanceFiscalite'
import FinanceTresorerie from '@/components/finance/FinanceTresorerie'
import FinanceProfile from '@/components/finance/FinanceProfile'

describe('Global Component Smoke Test - No TDZ or Render Crashes', () => {
  const components = [
    { name: 'ServicesPage', Comp: ServicesPage },
    { name: 'ArtisanProfilePage', Comp: ArtisanProfilePage },
    { name: 'OrderTrackingPage', Comp: OrderTrackingPage },
    { name: 'ForgotPassword', Comp: ForgotPassword },
    { name: 'ResetPassword', Comp: ResetPassword },
    { name: 'NotFound', Comp: NotFound },
    { name: 'DevDashboard', Comp: DevDashboard },
    { name: 'DashboardHome', Comp: DashboardHome },
    { name: 'DashboardOrders', Comp: DashboardOrders },
    { name: 'DashboardOrder', Comp: DashboardOrder },
    { name: 'DashboardInvoices', Comp: DashboardInvoices },
    { name: 'DashboardProfile', Comp: DashboardProfile },
    { name: 'DashboardBecomeArtisan', Comp: DashboardBecomeArtisan },
    { name: 'ArtisanDirectory', Comp: ArtisanDirectory },
    { name: 'DashboardNotifications', Comp: DashboardNotifications },
    { name: 'DashboardSupport', Comp: DashboardSupport },
    { name: 'AdminComplaints', Comp: AdminComplaints },
    { name: 'ArtisanHome', Comp: ArtisanHome },
    { name: 'ArtisanRequests', Comp: ArtisanRequests },
    { name: 'ArtisanEarnings', Comp: ArtisanEarnings },
    { name: 'ArtisanProfile', Comp: ArtisanProfile },
    { name: 'AdminHome', Comp: AdminHome },
    { name: 'AdminOrders', Comp: AdminOrders },
    { name: 'AdminArtisans', Comp: AdminArtisans },
    { name: 'AdminUsers', Comp: AdminUsers },
    { name: 'AdminServices', Comp: AdminServices },
    { name: 'AdminPayments', Comp: AdminPayments },
    { name: 'AdminTransactions', Comp: AdminTransactions },
    { name: 'AdminSettings', Comp: AdminSettings },
    { name: 'AdminProfile', Comp: AdminProfile },
    { name: 'ModerationHome', Comp: ModerationHome },
    { name: 'ModerationProfile', Comp: ModerationProfile },
    { name: 'SupportHome', Comp: SupportHome },
    { name: 'SupportProfile', Comp: SupportProfile },
    { name: 'FinanceHome', Comp: FinanceHome },
    { name: 'FinanceSyscohada', Comp: FinanceSyscohada },
    { name: 'FinanceFiscalite', Comp: FinanceFiscalite },
    { name: 'FinanceTresorerie', Comp: FinanceTresorerie },
    { name: 'FinanceProfile', Comp: FinanceProfile },
  ]

  components.forEach(({ name, Comp }) => {
    it(`renders ${name} without throwing a ReferenceError / TDZ exception`, () => {
      localStorage.setItem('goreparr_user', JSON.stringify({ id: 1, name: 'Bhilal Test', role: 'admin' }))
      expect(() => {
        render(
          <MemoryRouter>
            <AuthProvider>
              <Comp />
            </AuthProvider>
          </MemoryRouter>
        )
      }).not.toThrow()
    })
  })
})
