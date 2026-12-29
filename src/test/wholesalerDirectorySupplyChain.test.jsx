import { describe, it, expect, vi, beforeEach } from 'vitest'
import { render, screen, fireEvent, waitFor } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { api, clearApiCache } from '@/services/api'
import AdminWholesalers from '@/components/admin/AdminWholesalers'
import WholesalerPortalPage from '@/pages/WholesalerPortalPage'
import PartsVoucherQrCard from '@/components/artisan/PartsVoucherQrCard'

vi.mock('@/context/AuthContext', () => ({
  useAuth: () => ({
    user: { id: 42, name: 'Magasinier Akpakpa', role: 'wholesaler', email: 'stock@depot.bj' },
    loading: false,
    isAuthenticated: true,
    logout: vi.fn(),
  }),
}))

describe('Wholesaler Directory by Trade & Multi-Tenant Supply Chain', () => {
  beforeEach(() => {
    vi.restoreAllMocks()
    clearApiCache()
  })

  it('AdminWholesalers renders the list, filters by trade, and opens the create modal', async () => {
    vi.spyOn(api, 'get').mockResolvedValueOnce({
      success: true,
      data: [
        {
          id: 1,
          shop_name: 'ElectroPro Cotonou',
          trades: ['Électricité'],
          city: 'Cotonou',
          neighborhood: 'Cadjèhoun',
          address: 'Boulevard de la Marina',
          phone: '+2290197001122',
          is_active: true,
          monthly_redeemed_count: 3,
          monthly_ledger_85_xof: 42500,
          user: { id: 10, name: 'Moussa', email: 'moussa@electro.bj' },
        },
        {
          id: 2,
          shop_name: 'Sanitaire Akpakpa',
          trades: ['Plomberie'],
          city: 'Cotonou',
          neighborhood: 'Akpakpa',
          address: 'Carrefour Akpakpa',
          phone: '+2290197003344',
          is_active: true,
          monthly_redeemed_count: 1,
          monthly_ledger_85_xof: 17000,
          user: { id: 11, name: 'Koffi', email: 'koffi@sanitaire.bj' },
        },
      ],
    })

    render(<AdminWholesalers />)

    await waitFor(() => {
      expect(screen.getByText('ElectroPro Cotonou')).toBeInTheDocument()
      expect(screen.getByText('Sanitaire Akpakpa')).toBeInTheDocument()
    })

    // Filter by trade "Plomberie"
    const tradeSelect = screen.getByRole('combobox')
    fireEvent.change(tradeSelect, { target: { value: 'Plomberie' } })

    expect(screen.queryByText('ElectroPro Cotonou')).not.toBeInTheDocument()
    expect(screen.getByText('Sanitaire Akpakpa')).toBeInTheDocument()

    // Open create modal
    fireEvent.click(screen.getByRole('button', { name: /Nouveau Grossiste/i }))
    expect(screen.getByText(/Nouveau Grossiste Partenaire/i)).toBeInTheDocument()
  })

  it('WholesalerPortalPage fetches /wholesaler/me and displays shop banner and 85% monthly supplier ledger KPI', async () => {
    const getSpy = vi.spyOn(api, 'get').mockImplementation((url) => {
      if (url === '/wholesaler/me') {
        return Promise.resolve({
          success: true,
          profile: {
            id: 7,
            shop_name: 'Quincaillerie Marina Pro',
            trades: ['Plomberie', 'Électricité'],
            city: 'Cotonou',
            address: 'Rue 120, Akpakpa',
            phone: '+2290197554433',
            is_active: true,
          },
          ledger: {
            month: '2026-12',
            redeemed_count_month: 4,
            gross_amount_month: 100000,
            net_payable_85_month: 85000,
          },
        })
      }
      return Promise.resolve({ success: true, vouchers: [] })
    })

    render(
      <MemoryRouter initialEntries={['/grossiste']}>
        <WholesalerPortalPage />
      </MemoryRouter>
    )

    await waitFor(() => {
      expect(screen.getByText('Quincaillerie Marina Pro')).toBeInTheDocument()
    })

    expect(getSpy).toHaveBeenCalledWith('/wholesaler/me', expect.any(Object))
    expect(screen.getByText(/Rue 120, Akpakpa, Cotonou/i)).toBeInTheDocument()
    expect(screen.getByText(/85[\s\u00a0\u202f]000 FCFA/)).toBeInTheDocument()
  })

  it('PartsVoucherQrCard displays assigned wholesaler details and Google Maps directions link', async () => {
    vi.spyOn(api, 'get').mockResolvedValueOnce({
      success: true,
      voucher: {
        voucher_ref: 'GR-VCH-1024',
        qr_payload: 'GR-VCH-1024.abcdef1234567890.0123456789abcdef0123',
        amount_xof: 15000,
        status: 'active',
        is_expired: false,
        expires_at: '2026-12-29T22:00:00Z',
        parts_list: [{ label: 'Mitigeur inox', quantity: 1 }],
        wholesaler: {
          shop_name: 'Dépôt Sanitaire Cotonou',
          address: 'Avenue Steinmetz, Lot 45',
          neighborhood: 'Ganhi',
          city: 'Cotonou',
          phone: '+2290197889900',
          latitude: 6.366,
          longitude: 2.457,
        },
      },
    })

    render(<PartsVoucherQrCard orderId={123} enabled={true} />)

    await waitFor(() => {
      expect(screen.getByText('Dépôt Sanitaire Cotonou')).toBeInTheDocument()
    })

    expect(screen.getByText(/Avenue Steinmetz, Lot 45/i)).toBeInTheDocument()
    expect(screen.getByText('+2290197889900')).toBeInTheDocument()

    const mapsLink = screen.getByRole('link', { name: /Itinéraire Maps/i })
    expect(mapsLink).toHaveAttribute(
      'href',
      expect.stringContaining('https://www.google.com/maps/search/?api=1&query=6.366%2C2.457')
    )
  })
})
