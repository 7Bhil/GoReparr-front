import React from 'react'
import { describe, it, expect, vi, beforeEach } from 'vitest'
import { render, screen, fireEvent, waitFor } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { HelmetProvider } from 'react-helmet-async'
import B2BPage from '@/components/B2BPage'
import { api } from '@/services/api'

vi.mock('@/context/AuthContext', () => ({
  useAuth: () => ({ user: null, isAuthenticated: false, logout: vi.fn() }),
}))

describe('B2BPage (Offres B2B /entreprises)', () => {
  beforeEach(() => {
    vi.restoreAllMocks()
    window.matchMedia = vi.fn().mockImplementation((query) => ({
      matches: false,
      media: query,
      onchange: null,
      addListener: vi.fn(),
      removeListener: vi.fn(),
      addEventListener: vi.fn(),
      removeEventListener: vi.fn(),
      dispatchEvent: vi.fn(),
    }))
  })

  const renderPage = () =>
    render(
      <HelmetProvider>
        <MemoryRouter initialEntries={['/entreprises']}>
          <B2BPage />
        </MemoryRouter>
      </HelmetProvider>
    )

  it('affiche les 3 packs Maintenance Entreprises et permet de basculer sur SAV Promoteurs', () => {
    renderPage()
    expect(screen.getByText('Essentiel Pro')).toBeInTheDocument()
    expect(screen.getByText('Sérénité Business')).toBeInTheDocument()
    expect(screen.getByText('Sur-Mesure / Multi-sites')).toBeInTheDocument()

    fireEvent.click(screen.getByRole('button', { name: /Promoteurs & Agences/i }))
    expect(screen.getByText('SAV Résidences Neuves')).toBeInTheDocument()
    expect(screen.getByText('Gestion Locative Déléguée')).toBeInTheDocument()
  })

  it('soumet le formulaire B2B vers POST /b2b/leads', async () => {
    const postSpy = vi.spyOn(api, 'post').mockResolvedValueOnce({
      success: true,
      message: 'Demande B2B enregistrée.',
    })

    renderPage()
    fireEvent.change(screen.getByLabelText(/Nom de la structure/i), { target: { value: 'Banque Test' } })
    fireEvent.change(screen.getByLabelText(/Nom & Fonction du contact/i), { target: { value: 'M. Koffi' } })
    fireEvent.change(screen.getByLabelText(/Téléphone \/ WhatsApp/i), { target: { value: '0197001122' } })
    fireEvent.click(screen.getByRole('button', { name: /Recevoir ma proposition sous 24h/i }))

    await waitFor(() => {
      expect(postSpy).toHaveBeenCalledWith(
        '/b2b/leads',
        expect.objectContaining({
          profile_type: 'enterprise',
          organization_name: 'Banque Test',
          contact_name: 'M. Koffi',
          phone: '+2290197001122',
        })
      )
    })
    expect(screen.getByText('Demande B2B enregistrée.')).toBeInTheDocument()
  })
})
