import { describe, it, expect, vi, beforeEach } from 'vitest'
import { render, screen, fireEvent, waitFor } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { api, clearApiCache } from '@/services/api'
import ClientBnplPanel, { BNPL_TIERS, resolveTierMeta } from '@/components/dashboard/ClientBnplPanel'
import AdminBnplMonitor from '@/components/admin/AdminBnplMonitor'
import ArtisanBankabilityCard from '@/components/artisan/ArtisanBankabilityCard'

describe('Lot V2.5 — BNPL Score GoRéparr (#93) & Passeport de Bancabilité Artisan (#94)', () => {
  beforeEach(() => {
    vi.restoreAllMocks()
    clearApiCache()
  })

  it('#93: affiche les 4 paliers (Platine/Vert/Orange/Rouge), le sélecteur 100% comptant vs 2x/3x pièces et l échéancier J0/J+30/J+60', async () => {
    expect(resolveTierMeta('platine').maxLimit).toBe(150000)
    expect(resolveTierMeta('vert').maxLimit).toBe(100000)
    expect(resolveTierMeta('orange').maxLimit).toBe(50000)
    expect(resolveTierMeta('rouge').maxLimit).toBe(0)
    expect(Object.keys(BNPL_TIERS)).toEqual(['platine', 'vert', 'orange', 'rouge'])

    vi.spyOn(api, 'get').mockResolvedValue({
      score: 88,
      tier: 'Platine',
      max_limit: 150000,
      available_limit: 120000,
      eligible: true,
      frozen: false,
      active_quote_offer: {
        quote_id: 'Q-901',
        order_id: 901,
        bnpl_eligible: true,
        labor_amount: 15000,
        parts_amount: 60000,
        total_amount: 75000,
        schedules: [
          {
            plan: 'bnpl_3x',
            label: 'Payer en 3x (Pièces)',
            installments: [
              { due_label: 'J0', amount: 35000, note: "Main-d'œuvre + 1/3 pièces" },
              { due_label: 'J+30', amount: 20000, note: '2/3 pièces' },
              { due_label: 'J+60', amount: 20000, note: 'Solde pièces' },
            ],
          },
        ],
      },
      installments: [
        { id: 'inst-1', order_ref: 'GR-901', due_label: 'J+30 (15/01)', amount: 20000, status: 'upcoming' },
      ],
    })
    const postSpy = vi
      .spyOn(api, 'post')
      .mockResolvedValueOnce({ success: true, message: 'Plan BNPL 3x confirmé côté serveur.' })
      .mockResolvedValueOnce({ success: true, message: 'Échéance réglée par anticipation.' })

    render(
      <MemoryRouter>
        <ClientBnplPanel />
      </MemoryRouter>
    )

    await waitFor(() => {
      expect(screen.getByTestId('bnpl-tier-badge')).toHaveTextContent(/Statut Platine/i)
    })
    expect(screen.getByTestId('bnpl-limit-value')).toHaveTextContent('150 000 FCFA')
    expect(screen.getByTestId('bnpl-tier-card-rouge')).toBeInTheDocument()
    expect(screen.getByTestId('bnpl-tier-card-orange')).toBeInTheDocument()
    expect(screen.getByTestId('bnpl-tier-card-vert')).toBeInTheDocument()
    expect(screen.getByTestId('bnpl-tier-card-platine')).toBeInTheDocument()

    // Sélectionner le mode 2x/3x BNPL pièces, vérifier l'échéancier serveur J0 / J+30 / J+60 et confirmer côté API
    fireEvent.click(screen.getByRole('button', { name: /Payer en 2x\/3x \(BNPL pièces\)/i }))
    const scheduleBox = screen.getByTestId('bnpl-schedule-box')
    expect(scheduleBox).toHaveTextContent('J0')
    expect(scheduleBox).toHaveTextContent('J+30')
    expect(scheduleBox).toHaveTextContent('J+60')
    expect(scheduleBox).toHaveTextContent('35 000 FCFA')

    fireEvent.click(screen.getByRole('button', { name: /Confirmer ce plan BNPL/i }))
    await waitFor(() => {
      expect(postSpy).toHaveBeenCalledWith('/bnpl/plans', {
        order_id: 901,
        labor_amount_xof: 15000,
        parts_amount_xof: 60000,
        plan: 'bnpl_3x',
      })
    })
    expect(await screen.findByTestId('bnpl-plan-confirmed')).toHaveTextContent(/Plan BNPL 3x confirmé/i)

    // Règlement anticipé d'une échéance
    fireEvent.click(screen.getByRole('button', { name: /Régler par anticipation/i }))
    await waitFor(() => {
      expect(postSpy).toHaveBeenCalledWith('/client/bnpl/installments/inst-1/pay-early', {})
    })
  })

  it('#93 (PR #99 review): affiche un état d erreur sans faux score 0/100 Rouge si /client/bnpl/score échoue', async () => {
    const getSpy = vi.spyOn(api, 'get').mockRejectedValueOnce(new Error('Service BNPL indisponible'))

    render(
      <MemoryRouter>
        <ClientBnplPanel />
      </MemoryRouter>
    )

    await waitFor(() => {
      expect(screen.getByTestId('bnpl-error-state')).toBeInTheDocument()
    })
    expect(screen.queryByTestId('bnpl-score-card')).not.toBeInTheDocument()
    expect(screen.queryByText(/0 \/ 100 pts/)).not.toBeInTheDocument()

    // Bouton Réessayer relance l'appel serveur
    getSpy.mockResolvedValueOnce({ score: 72, tier: 'Vert', max_limit: 100000, available_limit: 100000, installments: [] })
    fireEvent.click(screen.getByRole('button', { name: /Réessayer/i }))
    await waitFor(() => {
      expect(screen.getByTestId('bnpl-tier-badge')).toHaveTextContent(/Statut Vert/i)
    })
  })

  it('#93 (Admin): affiche le tableau scoring BNPL, les retards et permet le gel/dégel de plafond', async () => {
    vi.spyOn(api, 'get').mockResolvedValueOnce({
      accounts: [
        {
          id: 77,
          client_name: 'Jean K.',
          phone: '0197001122',
          score: 58,
          tier: 'Orange',
          max_limit: 50000,
          overdue_amount: 15000,
          frozen: false,
        },
      ],
    })
    const postSpy = vi.spyOn(api, 'post').mockResolvedValueOnce({ success: true })

    render(<AdminBnplMonitor />)

    await waitFor(() => {
      expect(screen.getByText('Jean K.')).toBeInTheDocument()
    })
    expect(screen.getByText('15 000 FCFA')).toBeInTheDocument()

    fireEvent.click(screen.getByRole('button', { name: /Geler plafond/i }))
    await waitFor(() => {
      expect(postSpy).toHaveBeenCalledWith('/admin/bnpl/accounts/77/freeze', {})
    })
    expect(await screen.findByRole('button', { name: /Dégeler plafond/i })).toBeInTheDocument()
  })

  it('#94: affiche IFA (3 composantes 40%/30%/30%), jauge micro-épargne 5% et état verrouillé puis débloqué du Certificat SFD PDF', async () => {
    // 1. État verrouillé (IFA < 80 ou < 3 mois consécutifs)
    const { rerender } = render(
      <ArtisanBankabilityCard
        bankabilityOverride={{
          ifa_score: 76,
          consecutive_qualified_months: 2,
          components: { quality: 80, financial_discipline: 72, reactivity: 75 },
          tool_savings: { rate_percent: 5, accumulated_amount: 45000, target_amount: 150000 },
          certificate: { eligible: false, sfd_partners: ['ALIDé', 'PEBCo-Bethesda', 'Renaca'] },
        }}
      />
    )

    expect(screen.getByTestId('ifa-score-value')).toHaveTextContent('76 / 100')
    expect(screen.getByText('40%')).toBeInTheDocument()
    expect(screen.getAllByText('30%').length).toBe(2)
    expect(screen.getByTestId('tool-savings-gauge')).toHaveTextContent('Micro-épargne outillage (5%)')
    expect(screen.getByTestId('tool-savings-gauge')).toHaveTextContent('45 000 FCFA')
    expect(screen.getByTestId('sfd-certificate-status')).toHaveTextContent(/Verrouillé/i)
    expect(screen.getByRole('button', { name: /Télécharger le Certificat SFD/i })).toBeDisabled()

    // 1b. PR #99 review: même avec IFA >= 80 sur 3+ mois, si certificate.eligible est absent -> reste verrouillé (jamais débloqué côté client)
    rerender(
      <ArtisanBankabilityCard
        bankabilityOverride={{
          ifa_score: 95,
          consecutive_qualified_months: 6,
          components: { quality: 96, financial_discipline: 94, reactivity: 95 },
          tool_savings: { rate_percent: 5, accumulated_amount: 120000, target_amount: 150000 },
          certificate: { sfd_partners: ['ALIDé', 'PEBCo-Bethesda', 'Renaca'] },
        }}
      />
    )
    expect(screen.getByTestId('sfd-certificate-status')).toHaveTextContent(/Verrouillé/i)
    expect(screen.getByRole('button', { name: /Télécharger le Certificat SFD/i })).toBeDisabled()

    // 2. État débloqué (uniquement lorsque certificate.eligible === true renvoyé par le serveur) + téléchargement PDF signé
    const blobSpy = vi
      .spyOn(api, 'getBlob')
      .mockResolvedValueOnce(new Blob(['%PDF-1.4 SFD CERT'], { type: 'application/pdf' }))
    const origCreateObjectURL = URL.createObjectURL
    const origRevokeObjectURL = URL.revokeObjectURL
    URL.createObjectURL = vi.fn(() => 'blob:sfd-cert')
    URL.revokeObjectURL = vi.fn()

    rerender(
      <ArtisanBankabilityCard
        bankabilityOverride={{
          ifa_score: 91,
          consecutive_qualified_months: 4,
          components: { quality: 94, financial_discipline: 90, reactivity: 88 },
          tool_savings: { rate_percent: 5, accumulated_amount: 120000, target_amount: 150000 },
          certificate: { eligible: true, sfd_partners: ['ALIDé', 'PEBCo-Bethesda', 'Renaca'] },
        }}
      />
    )

    expect(screen.getByTestId('ifa-score-value')).toHaveTextContent('91 / 100')
    expect(screen.getByTestId('sfd-certificate-status')).toHaveTextContent(/Débloqué/i)
    expect(screen.getByText(/ALIDé, PEBCo-Bethesda, Renaca/i)).toBeInTheDocument()

    const downloadBtn = screen.getByRole('button', { name: /Télécharger le Certificat SFD/i })
    expect(downloadBtn).not.toBeDisabled()
    fireEvent.click(downloadBtn)

    await waitFor(() => {
      expect(blobSpy).toHaveBeenCalledWith('/artisan/solvency-certificate')
    })

    URL.createObjectURL = origCreateObjectURL
    URL.revokeObjectURL = origRevokeObjectURL
  })
})
