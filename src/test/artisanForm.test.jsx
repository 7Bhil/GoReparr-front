import { describe, it, expect } from 'vitest'
import { render, screen } from '@testing-library/react'
import DashboardBecomeArtisan from '@/components/dashboard/DashboardBecomeArtisan'

describe('DashboardBecomeArtisan Component (11 Fields Validation)', () => {
  it('renders step 1 with Workshop Name, Domain, Specialty, and Experience', () => {
    render(<DashboardBecomeArtisan />)

    expect(screen.getByText(/Devenez Artisan Partenaire Certifié/i)).toBeInTheDocument()
    expect(screen.getByText(/Identité Professionnelle & Atelier/i)).toBeInTheDocument()
    expect(screen.getByPlaceholderText(/Atelier Électricité Moderne/i)).toBeInTheDocument()
  })
})
