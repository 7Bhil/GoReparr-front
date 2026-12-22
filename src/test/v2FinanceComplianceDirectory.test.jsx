import { describe, it, expect, vi, beforeEach } from 'vitest'
import { render, screen, fireEvent, waitFor } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { HelmetProvider } from 'react-helmet-async'

import { beninData, ALL_BENIN_COMMUNES } from '@/data/benin'
import { isAdultBirthDate, getMaxAdultBirthDate } from '@/utils/age'
import { FEATURE_FLAGS, resetFeatureFlagsForTests } from '@/config/features'

const mockApiGet = vi.fn()
const mockApiPost = vi.fn()
const mockApiPut = vi.fn()
const mockUpdateBirthDate = vi.fn()

let mockAuthUser = null

vi.mock('@/services/api', () => ({
  getToken: vi.fn(() => 'test-token'),
  setToken: vi.fn(),
  removeToken: vi.fn(),
  api: {
    get: (...args) => mockApiGet(...args),
    post: (...args) => mockApiPost(...args),
    put: (...args) => mockApiPut(...args),
  },
}))

vi.mock('@/context/AuthContext', () => ({
  useAuth: () => ({
    user: mockAuthUser,
    loading: false,
    isAuthenticated: Boolean(mockAuthUser),
    updateBirthDate: mockUpdateBirthDate,
    logout: vi.fn(),
  }),
}))

import FinanceSyscohada from '@/components/finance/FinanceSyscohada'
import FinanceFiscalite from '@/components/finance/FinanceFiscalite'
import FinanceTresorerie from '@/components/finance/FinanceTresorerie'
import ArtisanDirectory from '@/components/dashboard/ArtisanDirectory'
import ArtisanProfile from '@/components/artisan/ArtisanProfile'
import DashboardBecomeArtisan from '@/components/dashboard/DashboardBecomeArtisan'
import BirthDateModal from '@/components/ui/BirthDateModal'
import Header from '@/components/Header'

describe('Lot V2.2 — Finance SYSCOHADA, Conformité Bénin & Annuaire Public (#70, #71, #72)', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    mockAuthUser = null
    Object.defineProperty(window, 'matchMedia', {
      writable: true,
      value: vi.fn().mockImplementation((query) => ({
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

  it('benin.js contient exactement 12 départements et 77 communes officielles sans doublons (#71)', () => {
    expect(beninData.departments).toHaveLength(12)
    const allRaw = beninData.departments.flatMap((d) => d.communes)
    expect(allRaw).toHaveLength(77)
    expect(new Set(allRaw).size).toBe(77)
    expect(ALL_BENIN_COMMUNES).toHaveLength(77)
  })

  it('valide la majorité légale 18+ APDP dans age.js et BirthDateModal (#71)', () => {
    const ref = new Date(2026, 11, 15)
    expect(getMaxAdultBirthDate(ref)).toBe('2008-12-15')
    expect(isAdultBirthDate('2008-12-15', ref)).toBe(true)
    expect(isAdultBirthDate('2009-01-01', ref)).toBe(false)

    mockAuthUser = { id: 1, name: 'Mineur Test', birth_date: null }
    render(<BirthDateModal />)

    const input = document.querySelector('input[type="date"]')
    fireEvent.change(input, { target: { value: '2012-05-10' } })
    fireEvent.submit(input.closest('form'))

    expect(screen.getByText(/18 ans révolus/i)).toBeInTheDocument()
    expect(mockUpdateBirthDate).not.toHaveBeenCalled()
  })

  it('FinanceSyscohada, FinanceFiscalite et FinanceTresorerie consomment les endpoints API et exposent exports CSV/PDF (#70)', async () => {
    FEATURE_FLAGS.V2_FINANCE_ENDPOINTS = true
    mockApiGet.mockImplementation((url) => {
      if (url === '/finance/syscohada' || String(url).startsWith('/finance/journal-entries')) {
        return Promise.resolve({
          entries: [
            { id: 'LED-101', entry_date: '2026-12-10', account_code: '7061', label: 'Commission Haversine Live', debit: 0, credit: 48000, piece_ref: 'CMD-101' },
          ],
          total_debit: 0,
          total_credit: 48000,
        })
      }
      if (url === '/finance/fiscalite') {
        return Promise.resolve({
          tva_collected: 8640,
          aib_total: 2400,
          ifu_status: 'IFU Vérifié DGI',
          invoices: [
            { invoice_number: 'MECeF-LIVE-01', date: '2026-12-10', client: 'Client Bénin', service: 'Prestation', ht: 10000, tva: 1800, ttc: 11800 },
          ],
        })
      }
      if (url === '/finance/tresorerie') {
        return Promise.resolve({
          total_balance: 1550000,
          accounts: [
            { id: 1, institution: 'Trésor Public Bénin Mock API', type: 'Compte Escrow', rib: 'BJ-999', solde: 1550000, statut: 'Synchronisé' },
          ],
        })
      }
      return Promise.resolve({})
    })

    render(<FinanceSyscohada />)
    await waitFor(() => expect(screen.getByText('Commission Haversine Live')).toBeInTheDocument())
    expect(screen.getByRole('button', { name: /Export CSV/i })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: /Export PDF/i })).toBeInTheDocument()

    render(<FinanceFiscalite />)
    await waitFor(() => expect(screen.getByText('MECeF-LIVE-01')).toBeInTheDocument())
    expect(screen.getByRole('button', { name: /Déclaration PDF/i })).toBeInTheDocument()

    render(<FinanceTresorerie />)
    await waitFor(() => expect(screen.getByText('Trésor Public Bénin Mock API')).toBeInTheDocument())
    expect(screen.getByRole('button', { name: /Relevé PDF/i })).toBeInTheDocument()
    resetFeatureFlagsForTests()
  })

  it('ArtisanProfile ne pré-remplit aucun IFU factice (#71)', async () => {
    mockAuthUser = { id: 3, name: 'Artisan Test', role: 'artisan', phone: '+22901000000' }
    mockApiGet.mockImplementation((url) => {
      if (url === '/trades') return Promise.resolve({ data: [{ name: 'Plomberie' }] })
      if (url === '/artisan/profile') {
        return Promise.resolve({
          artisan: {
            workshop_name: 'Atelier Test',
            trade: 'Plomberie',
            city: 'Porto-Novo',
            neighborhood: 'Djassin',
            ifu_number: null,
            npi_number: null,
          },
        })
      }
      return Promise.resolve({})
    })

    render(<ArtisanProfile />)
    await waitFor(() => expect(screen.getByDisplayValue('Atelier Test')).toBeInTheDocument())
    expect(screen.queryByDisplayValue('3202114589201')).not.toBeInTheDocument()
  })

  it('DashboardBecomeArtisan expose les champs NPI, IFU et diplôme dès la conformité V2.2 (#71)', async () => {
    mockAuthUser = { id: 4, name: 'Candidat Artisan', phone: '+22901900000' }
    mockApiGet.mockResolvedValue({})

    render(
      <HelmetProvider>
        <DashboardBecomeArtisan />
      </HelmetProvider>
    )

    fireEvent.change(screen.getByPlaceholderText(/Atelier Électricité Moderne/i), {
      target: { value: 'Atelier Pro Porto-Novo' },
    })
    fireEvent.click(screen.getByRole('button', { name: /Étape suivante/i }))

    await waitFor(() => {
      expect(screen.getByPlaceholderText(/1234567890/i)).toBeInTheDocument()
      expect(screen.getByPlaceholderText(/13 chiffres IFU DGI Bénin/i)).toBeInTheDocument()
    })
  })

  it('Header expose le lien Annuaire public et ArtisanDirectory filtre par commune et note minimale (#72)', async () => {
    mockApiGet.mockResolvedValue({
      data: [
        { id: 1, name: 'Artisan Porto', workshop_name: 'Atelier Ouémé', city: 'Porto-Novo', commune: 'Porto-Novo', rating: 4.8, trade: 'Plomberie', is_available: true },
        { id: 2, name: 'Artisan Parakou', workshop_name: 'Atelier Borgou', city: 'Parakou', commune: 'Parakou', rating: 3.2, trade: 'Plomberie', is_available: true },
      ],
    })

    render(
      <MemoryRouter>
        <Header />
        <ArtisanDirectory />
      </MemoryRouter>
    )

    expect(screen.getByRole('link', { name: 'Annuaire' })).toHaveAttribute('href', '/annuaire')
    await waitFor(() => expect(screen.getByText('Artisan Porto')).toBeInTheDocument())

    fireEvent.change(screen.getByLabelText(/Filtrer par commune/i), {
      target: { value: 'Porto-Novo' },
    })
    fireEvent.change(screen.getByLabelText(/Note minimale/i), {
      target: { value: '4' },
    })

    await waitFor(() => {
      expect(mockApiGet).toHaveBeenCalledWith(expect.stringContaining('commune=Porto-Novo'))
      expect(mockApiGet).toHaveBeenCalledWith(expect.stringContaining('min_rating=4'))
    })
  })
})
