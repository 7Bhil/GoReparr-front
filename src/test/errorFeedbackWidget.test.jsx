import { describe, it, expect, vi, beforeEach } from 'vitest'
import { render, screen, fireEvent, waitFor } from '@testing-library/react'
import ErrorFeedbackWidget from '@/components/ui/ErrorFeedbackWidget'
import { BrowserRouter } from 'react-router-dom'
import { AuthProvider } from '@/context/AuthContext'

describe('ErrorFeedbackWidget Component', () => {
  beforeEach(() => {
    localStorage.clear()
    vi.clearAllMocks()
  })

  it('renders collapsed state with trigger button by default', () => {
    render(
      <BrowserRouter>
        <AuthProvider>
          <ErrorFeedbackWidget />
        </AuthProvider>
      </BrowserRouter>
    )

    expect(screen.getByText(/Un problème avec cette page ou ce lien \?/i)).toBeInTheDocument()
    expect(screen.getByText(/Signaler/i)).toBeInTheDocument()
  })

  it('expands to show form fields when trigger is clicked', () => {
    render(
      <BrowserRouter>
        <AuthProvider>
          <ErrorFeedbackWidget />
        </AuthProvider>
      </BrowserRouter>
    )

    const trigger = screen.getByRole('button', { name: /Un problème avec cette page ou ce lien \?/i })
    fireEvent.click(trigger)

    expect(screen.getByText(/Motif du signalement/i)).toBeInTheDocument()
    expect(screen.getByLabelText(/Que cherchiez-vous ou que s'est-il passé \?/i)).toBeInTheDocument()
    expect(screen.getByRole('button', { name: /Envoyer le signalement/i })).toBeInTheDocument()
  })

  it('validates description length before submission', async () => {
    render(
      <BrowserRouter>
        <AuthProvider>
          <ErrorFeedbackWidget defaultExpanded={true} />
        </AuthProvider>
      </BrowserRouter>
    )

    const submitBtn = screen.getByRole('button', { name: /Envoyer le signalement/i })
    fireEvent.click(submitBtn)

    expect(screen.getByText(/Veuillez décrire brièvement ce que vous cherchiez/i)).toBeInTheDocument()
  })

  it('successfully submits valid feedback and shows thank you message', async () => {
    const onSubmittedMock = vi.fn()

    render(
      <BrowserRouter>
        <AuthProvider>
          <ErrorFeedbackWidget defaultExpanded={true} onSubmitted={onSubmittedMock} />
        </AuthProvider>
      </BrowserRouter>
    )

    const textarea = screen.getByLabelText(/Que cherchiez-vous ou que s'est-il passé \?/i)
    fireEvent.change(textarea, { target: { value: 'Je cherchais un menuisier pour réparer un meuble.' } })

    const contactInput = screen.getByPlaceholderText(/client@domaine.bj/i)
    fireEvent.change(contactInput, { target: { value: '+229 0197000000' } })

    const submitBtn = screen.getByRole('button', { name: /Envoyer le signalement/i })
    fireEvent.click(submitBtn)

    await waitFor(() => {
      expect(screen.getByText(/Merci pour votre signalement !/i)).toBeInTheDocument()
    })

    expect(onSubmittedMock).toHaveBeenCalledTimes(1)
    const stored = JSON.parse(localStorage.getItem('goreparr_error_reports') || '[]')
    expect(stored.length).toBe(1)
    expect(stored[0].description).toBe('Je cherchais un menuisier pour réparer un meuble.')
    expect(stored[0].contact).toBe('+229 0197000000')
  })

  it('allows toggling technical metadata details', () => {
    render(
      <BrowserRouter>
        <AuthProvider>
          <ErrorFeedbackWidget defaultExpanded={true} />
        </AuthProvider>
      </BrowserRouter>
    )

    const toggleBtn = screen.getByText(/Afficher les informations techniques capturées/i)
    fireEvent.click(toggleBtn)

    expect(screen.getByText(/URL :/i)).toBeInTheDocument()
    expect(screen.getByText(/Provenance :/i)).toBeInTheDocument()
    expect(screen.getByText(/Horodatage :/i)).toBeInTheDocument()
  })
})
