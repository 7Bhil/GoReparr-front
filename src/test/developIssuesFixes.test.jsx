import { describe, it, expect, vi, beforeEach } from 'vitest'
import { render, screen, fireEvent, waitFor } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import fs from 'node:fs'
import path from 'node:path'
import { resolveOrderCommission } from '@/utils/commission'
import { isAtLeastAge } from '@/utils/age'
import { api } from '@/services/api'
import { openKkiapayPayment } from '@/services/kkiapay'
import ArtisanEarnings from '@/components/artisan/ArtisanEarnings'
import AdminServices from '@/components/admin/AdminServices'
import BirthDateModal from '@/components/ui/BirthDateModal'
import { useDynamicNotifications, resetNotificationsCacheForTests } from '@/hooks/useDynamicNotifications'

let mockAuthState = {
  user: { id: 7, name: 'Test User', role: 'artisan', birth_date: '1990-01-01' },
  updateBirthDate: vi.fn(),
  logout: vi.fn(),
}

vi.mock('@/context/AuthContext', () => ({
  useAuth: () => mockAuthState,
}))

function NotifsProbe({ onChange }) {
  const data = useDynamicNotifications()
  onChange(data)
  return null
}

describe('Develop Issues Fixes (#62, #63, #64, #65, #19, #27)', () => {
  beforeEach(() => {
    vi.restoreAllMocks()
    resetNotificationsCacheForTests()
    mockAuthState = {
      user: { id: 7, name: 'Test User', role: 'artisan', birth_date: '1990-01-01' },
      updateBirthDate: vi.fn(),
      logout: vi.fn(),
    }
  })

  it('#64: désactive Kkiapay sans clé env et retire le script CDN de index.html', async () => {
    const indexHtml = fs.readFileSync(path.resolve(process.cwd(), 'index.html'), 'utf-8')
    expect(indexHtml).not.toContain('cdn.kkiapay.me/k.js')

    await expect(openKkiapayPayment({ amount: 5000 })).rejects.toThrow(/désactivée/i)
  })

  it('#65: résout dynamiquement les taux Haversine serveur et affiche solde disponible vs en attente', async () => {
    const twelvePct = resolveOrderCommission({
      financials: { price: 10000, commission_rate: 12, commission_amount: 1200, artisan_payout_amount: 8800 },
    })
    expect(twelvePct.commissionRatePercent).toBe(12)
    expect(twelvePct.netPercent).toBe(88)
    expect(twelvePct.netAmount).toBe(8800)

    const eightPct = resolveOrderCommission({
      financials: { price: 10000, commission_rate: 8, commission_amount: 800, artisan_payout_amount: 9200 },
    })
    expect(eightPct.commissionRatePercent).toBe(8)
    expect(eightPct.netPercent).toBe(92)

    vi.spyOn(api, 'get').mockResolvedValueOnce({
      data: {
        available_balance: 18500,
        pending_balance: 6400,
        monthly_earnings: 24900,
        total_withdrawn: 10000,
        commission_rate: 10,
        transactions: [],
      },
    })

    render(
      <MemoryRouter>
        <ArtisanEarnings />
      </MemoryRouter>
    )

    await waitFor(() => {
      expect(screen.getByText(/18\s*500 FCFA/)).toBeInTheDocument()
      expect(screen.getByText(/6\s*400 FCFA/)).toBeInTheDocument()
      expect(screen.getByText(/Taux de commission appliqué : 10%/i)).toBeInTheDocument()
    })
  })

  it('#62: récupère les notifications serveur sans token localStorage', async () => {
    vi.spyOn(api, 'get').mockImplementation((endpoint) => {
      if (endpoint === '/notifications') {
        return Promise.resolve({
          data: [{ id: 101, title: 'Mission assignée', message: 'Un client vous attend', category: 'orders' }],
        })
      }
      return Promise.resolve({ data: [] })
    })

    let latest = null
    render(
      <MemoryRouter>
        <NotifsProbe onChange={(v) => { latest = v }} />
      </MemoryRouter>
    )

    await waitFor(() => {
      expect(latest?.notifications?.some((n) => n.title === 'Mission assignée')).toBe(true)
    })
  })

  it('#63: supprime un métier et toutes ses prestations liées en cascade', async () => {
    vi.spyOn(api, 'get').mockImplementation((endpoint) => {
      if (endpoint === '/admin/services') {
        return Promise.resolve({
          data: [
            { id: 11, domain: 'batiment', category: 'Plomberie Test', name: 'Fuite', base_price: 3000, is_active: true },
            { id: 12, domain: 'batiment', category: 'Électricité', name: 'Prise', base_price: 2500, is_active: true },
          ],
        })
      }
      if (endpoint === '/admin/trades') {
        return Promise.resolve({
          data: [
            { id: 5, domain: 'batiment', name: 'Plomberie Test', services_count: 1, artisans_count: 2, is_active: true },
          ],
        })
      }
      return Promise.resolve({ data: [] })
    })

    const deleteSpy = vi.spyOn(api, 'delete').mockResolvedValue({ success: true })

    render(
      <MemoryRouter>
        <AdminServices />
      </MemoryRouter>
    )

    await waitFor(() => {
      expect(screen.getByRole('button', { name: /Corps de Métier/i })).toBeInTheDocument()
    })
    fireEvent.click(screen.getByRole('button', { name: /Corps de Métier/i }))

    await waitFor(() => {
      expect(screen.getByText('Plomberie Test')).toBeInTheDocument()
    })

    fireEvent.click(screen.getByRole('button', { name: /Supprimer/i }))
    expect(screen.getByText(/Action irréversible en cascade/i)).toBeInTheDocument()

    fireEvent.click(screen.getByRole('button', { name: /Supprimer métier \+ 1 prestation/i }))

    await waitFor(() => {
      expect(deleteSpy).toHaveBeenCalledWith('/admin/trades/5?cascade=1')
    })
  })

  it('#19 & #27: bloque les moins de 18 ans et exige la confirmation obligatoire sans fermeture au clic vide', () => {
    expect(isAtLeastAge('2012-01-01', 18)).toBe(false)
    expect(isAtLeastAge('1995-01-01', 18)).toBe(true)

    mockAuthState = {
      user: { id: 9, name: 'Jeune Client', role: 'client', birth_date: null },
      updateBirthDate: vi.fn(),
      logout: vi.fn(),
    }

    render(<BirthDateModal />)

    const dialog = screen.getByRole('dialog')
    fireEvent.click(dialog)
    // Toujours affiché après clic dans le vide
    expect(screen.getByText(/Vérification d'âge obligatoire/i)).toBeInTheDocument()

    const dateInput = document.querySelector('input[type="date"]')
    expect(dateInput.className).toContain('min-w-0')
    expect(dateInput.className).toContain('max-w-full')
  })
})
