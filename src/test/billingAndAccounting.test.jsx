import { describe, it, expect, vi, beforeEach } from 'vitest'
import { render, screen, fireEvent, waitFor } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { buildInvoiceFromOrder, generateInvoicePdfBytes } from '@/utils/invoicePdf'
import { downloadInvoicePdf } from '@/services/invoices'
import {
  computeMonthlyLoyaltyStatus,
  validateAndApplyVoucher,
  MONTHLY_LOYALTY_TARGET
} from '@/services/loyalty'
import {
  fetchAllTransactions,
  filterTransactions,
  computeTransactionsSummary,
  transactionsToCsv,
  normalizeTransaction,
  TRANSACTION_TYPES,
  TRANSACTION_STATUSES
} from '@/services/billing'
import {
  generateJournalEntriesForTransaction,
  generateAutomaticJournalEntries,
  validateDoubleEntryBalance,
  buildManualDoubleEntry,
  journalEntriesToCsv
} from '@/services/accounting'
import DashboardInvoices from '@/components/dashboard/DashboardInvoices'
import AdminTransactions from '@/components/admin/AdminTransactions'
import FinanceSyscohada from '@/components/finance/FinanceSyscohada'
import { api } from '@/services/api'

vi.mock('@/context/AuthContext', () => ({
  useAuth: () => ({
    user: { id: 1, name: 'Client Bénin', email: 'client@goreparr.bj', role: 'finance' },
    loading: false,
    isAuthenticated: true,
    isSessionVerified: true
  })
}))

describe('Module Facturation PDF, Suivi Transactions Admin & Comptabilité Automatique SYSCOHADA', () => {
  beforeEach(() => {
    vi.restoreAllMocks()
  })

  it('génère un fichier PDF 1.4 binaire valide avec calcul HT / TVA 18% / TTC', () => {
    const invoice = buildInvoiceFromOrder({
      id: 42,
      order_ref: 'GR-2026-0042',
      service_name: 'Réparation Climatisation Split',
      price: 11800,
      paid_at: '2026-12-01T10:00:00Z',
      payment_ref: 'SAS-998877',
      client: { name: 'Koffi Mensah', phone: '+229 01 43 45 17 50' },
      artisan: { workshop_name: 'Froid Express Cotonou' }
    })

    expect(invoice.invoiceNumber).toBe('FAC-2026-2026-0042')
    expect(invoice.totalTtc).toBe(11800)
    expect(invoice.totalHt).toBe(10000)
    expect(invoice.tvaAmount).toBe(1800)
    expect(invoice.status).toBe('paid')

    const bytes = generateInvoicePdfBytes(invoice)
    const pdfAscii = new TextDecoder('latin1').decode(bytes)
    expect(pdfAscii.startsWith('%PDF-1.4')).toBe(true)
    expect(pdfAscii).toContain('xref')
    expect(pdfAscii).toContain('%%EOF')
    expect(pdfAscii).toContain('FACTURE CLIENT')
    expect(pdfAscii).toContain('11 800 FCFA')
    expect(pdfAscii).toContain('/ExtGState')
    expect(pdfAscii).toContain('/GS1 gs')
    expect(pdfAscii).toContain('FACTURE ACQUITT')
  })

  it('génère un Proforma PDF avant paiement avec filigrane GoRéparr et ligne remise fidélité', () => {
    const proforma = buildInvoiceFromOrder({
      id: 'PROFORMA',
      order_ref: 'GR-2026-0100',
      service_name: 'Maintenance Climatisation',
      gross_ttc: 20000,
      discount_amount: 2000,
      coupon_code: 'FID-202612-01',
      total_ttc: 18000,
      paid_at: null
    })

    expect(proforma.documentType).toBe('proforma')
    expect(proforma.invoiceNumber).toBe('PRO-2026-2026-0100')
    expect(proforma.discountAmount).toBe(2000)
    expect(proforma.totalTtc).toBe(18000)

    const bytes = generateInvoicePdfBytes(proforma)
    const pdfAscii = new TextDecoder('latin1').decode(bytes)
    expect(pdfAscii).toContain('FACTURE PROFORMA')
    expect(pdfAscii).toContain('DOCUMENT PROFORMA')
    expect(pdfAscii).toContain('FID-202612-01')
    expect(pdfAscii).toContain('- 2 000 FCFA')
    expect(pdfAscii).toContain('/GS1 gs')
  })

  it('débloque automatiquement un bon de réduction (-10%) après 10 commandes réglées dans le mois', async () => {
    const now = new Date('2026-12-15T12:00:00Z')
    const makePaidOrder = (idx, dateStr = '2026-12-05T10:00:00Z') => ({
      id: idx,
      status: 'terminee',
      paid_at: dateStr,
      price: 15000
    })

    // 9 commandes payées ce mois + 1 annulée + 1 du mois dernier -> 0 bon débloqué
    const nineOrders = [
      ...Array.from({ length: 9 }, (_, i) => makePaidOrder(i + 1)),
      { id: 90, status: 'annulee', paid_at: null, created_at: '2026-12-06T10:00:00Z' },
      makePaidOrder(91, '2026-11-20T10:00:00Z')
    ]
    const statusBefore = computeMonthlyLoyaltyStatus(nineOrders, { now })
    expect(statusBefore.monthlyOrderCount).toBe(9)
    expect(statusBefore.remainingForNextVoucher).toBe(1)
    expect(statusBefore.vouchersEarnedCount).toBe(0)
    expect(statusBefore.activeVouchers).toHaveLength(0)

    // 10e commande payée dans le mois -> bon FID-202612-01 débloqué
    const tenOrders = [...nineOrders, makePaidOrder(10)]
    const statusTen = computeMonthlyLoyaltyStatus(tenOrders, { now })
    expect(statusTen.monthlyOrderCount).toBe(MONTHLY_LOYALTY_TARGET)
    expect(statusTen.vouchersEarnedCount).toBe(1)
    expect(statusTen.activeVouchers[0].code).toBe('FID-202612-01')

    // Application du bon sur une prestation de 20 000 FCFA -> -2 000 FCFA (net 18 000 FCFA)
    const err404 = new Error('Not found')
    err404.status = 404
    vi.spyOn(api, 'post').mockRejectedValueOnce(err404)

    const applied = await validateAndApplyVoucher({
      code: 'FID-202612-01',
      amountTtc: 20000,
      availableVouchers: statusTen.activeVouchers
    })
    expect(applied.valid).toBe(true)
    expect(applied.discountAmount).toBe(2000)
    expect(applied.finalTtc).toBe(18000)

    // Bon déjà consommé -> refusé
    const statusUsed = computeMonthlyLoyaltyStatus(tenOrders, {
      now,
      usedCodes: ['FID-202612-01']
    })
    expect(statusUsed.activeVouchers).toHaveLength(0)
    expect(statusUsed.vouchers[0].status).toBe('used')
  })

  it('télécharge un PDF local valide lorsque le serveur renvoie 404 sur /invoices/:id/pdf', async () => {
    vi.spyOn(api, 'getBlob').mockRejectedValueOnce(new Error('Erreur 404'))
    const createObjSpy = vi.fn(() => 'blob:invoice-url')
    const revokeObjSpy = vi.fn()
    globalThis.URL.createObjectURL = createObjSpy
    globalThis.URL.revokeObjectURL = revokeObjSpy

    const res = await downloadInvoicePdf({
      id: 99,
      order_ref: 'GR-2026-0099',
      service_name: 'Plomberie Sanitaire',
      price: 15000,
      paid_at: '2026-12-01T12:00:00Z'
    })

    expect(res.source).toBe('client_pdf')
    expect(res.filename).toMatch(/^Facture-.*\.pdf$/)
    expect(res.blob.type).toBe('application/pdf')
    expect(res.blob.size).toBeGreaterThan(500)
    expect(createObjSpy).toHaveBeenCalledTimes(1)
  })

  it('affiche les factures client dans DashboardInvoices et permet l\'aperçu + filtre', async () => {
    const err404 = new Error('Not found')
    err404.status = 404
    vi.spyOn(api, 'get')
      .mockRejectedValueOnce(err404)
      .mockResolvedValueOnce({
        data: [
          {
            id: 10,
            order_ref: 'GR-2026-0010',
            service_name: 'Dépannage Électrique',
            price: 20000,
            status: 'terminee',
            paid_at: '2026-12-01T08:00:00Z'
          },
          {
            id: 11,
            order_ref: 'GR-2026-0011',
            service_name: 'Serrurerie Urgence',
            price: 8000,
            status: 'en_cours',
            paid_at: null
          }
        ]
      })

    render(
      <MemoryRouter>
        <DashboardInvoices />
      </MemoryRouter>
    )

    await waitFor(() => {
      expect(screen.getByText('Dépannage Électrique')).toBeInTheDocument()
      expect(screen.getByText('Serrurerie Urgence')).toBeInTheDocument()
    })

    // Filtrer sur Payées uniquement
    fireEvent.click(screen.getByRole('button', { name: 'Payées' }))
    expect(screen.getByText('Dépannage Électrique')).toBeInTheDocument()
    expect(screen.queryByText('Serrurerie Urgence')).not.toBeInTheDocument()
  })

  it('filtre les transactions admin multi-critères et protège l\'export CSV contre l\'injection de formules', async () => {
    const tx1 = normalizeTransaction({
      id: 't1',
      reference: 'SAS-001',
      order_ref: 'GR-1',
      type: TRANSACTION_TYPES.CLIENT_PAYMENT,
      status: TRANSACTION_STATUSES.PAID,
      amount: 10000,
      gateway: 'saspay',
      client_name: '=CMD|calc',
      artisan_name: 'Atelier Alpha',
      created_at: '2026-12-01T09:00:00Z'
    })
    const tx2 = normalizeTransaction({
      id: 't2',
      reference: 'PAY-002',
      type: TRANSACTION_TYPES.ARTISAN_PAYOUT,
      status: TRANSACTION_STATUSES.PENDING,
      amount: 8500,
      gateway: 'mtn_momo',
      client_name: 'Trésorerie GoRéparr',
      artisan_name: 'Atelier Beta',
      created_at: '2026-12-02T09:00:00Z'
    })

    const onlySasPayPaid = filterTransactions([tx1, tx2], {
      type: TRANSACTION_TYPES.CLIENT_PAYMENT,
      status: TRANSACTION_STATUSES.PAID,
      gateway: 'saspay',
      dateFrom: '2026-12-01',
      dateTo: '2026-12-01'
    })
    expect(onlySasPayPaid).toHaveLength(1)
    expect(onlySasPayPaid[0].reference).toBe('SAS-001')

    const summary = computeTransactionsSummary([tx1, tx2])
    expect(summary.totalCollected).toBe(10000)
    expect(summary.totalCommissions).toBe(1500)
    expect(summary.pendingCount).toBe(1)

    const csv = transactionsToCsv([tx1])
    expect(csv).toContain("'=CMD|calc")
    expect(csv).not.toContain(';=CMD|calc')

    // Vérifier le fallback /admin/orders + /admin/payouts sur 404
    const err404 = new Error('Not found')
    err404.status = 404
    vi.spyOn(api, 'get')
      .mockRejectedValueOnce(err404)
      .mockResolvedValueOnce({ data: [{ id: 5, order_ref: 'GR-5', price: 12000, paid_at: '2026-12-01T10:00:00Z' }] })
      .mockResolvedValueOnce({ data: [{ id: 8, payout_ref: 'PAY-8', amount: 10200, status: 'approved' }] })

    const fetched = await fetchAllTransactions()
    expect(fetched.source).toBe('orders_payouts_fallback')
    expect(fetched.transactions).toHaveLength(2)
  })

  it('génère des écritures comptables SYSCOHADA en partie double parfaitement équilibrées et idempotentes', () => {
    const paidClientTx = normalizeTransaction({
      id: 'tx-paid-1',
      reference: 'SAS-10000',
      order_ref: 'GR-100',
      type: TRANSACTION_TYPES.CLIENT_PAYMENT,
      status: TRANSACTION_STATUSES.PAID,
      amount: 10000,
      gateway: 'saspay',
      client_name: 'Jean Client',
      artisan_name: 'Paul Plombier',
      created_at: '2026-12-01T10:00:00Z'
    })

    const unverifiedTx = normalizeTransaction({
      id: 'tx-unverified-2',
      reference: 'KK-999',
      type: TRANSACTION_TYPES.CLIENT_PAYMENT,
      status: TRANSACTION_STATUSES.VERIFICATION_REQUIRED,
      amount: 25000,
      gateway: 'kkiapay'
    })

    const paidPayoutTx = normalizeTransaction({
      id: 'tx-payout-3',
      reference: 'PAY-8500',
      type: TRANSACTION_TYPES.ARTISAN_PAYOUT,
      status: TRANSACTION_STATUSES.PAID,
      amount: 8500,
      gateway: 'mtn_momo',
      artisan_name: 'Paul Plombier'
    })

    // Un paiement non vérifié ne doit JAMAIS générer d'écriture comptable
    expect(generateJournalEntriesForTransaction(unverifiedTx)).toHaveLength(0)

    const plan1 = generateAutomaticJournalEntries([paidClientTx, unverifiedTx, paidPayoutTx], [])
    expect(plan1.processedTransactionsCount).toBe(2)
    expect(plan1.newEntries).toHaveLength(6) // 4 lignes encaissement + 2 lignes virement

    const balance = validateDoubleEntryBalance(plan1.newEntries)
    expect(balance.isBalanced).toBe(true)
    expect(balance.totalDebit).toBe(18500)
    expect(balance.totalCredit).toBe(18500)

    // Idempotence : une 2e exécution ne doit créer aucun doublon
    const plan2 = generateAutomaticJournalEntries([paidClientTx, unverifiedTx, paidPayoutTx], plan1.newEntries)
    expect(plan2.newEntries).toHaveLength(0)
    expect(plan2.processedTransactionsCount).toBe(0)

    // Saisie manuelle équilibrée + export CSV sécurisé
    const manualPair = buildManualDoubleEntry({
      date: '2026-12-02',
      debitAccount: '6221',
      creditAccount: '5211',
      amount: 150000,
      libelle: 'Loyer siège Cotonou',
      piece: 'FAC-LOY-12'
    })
    expect(validateDoubleEntryBalance(manualPair).isBalanced).toBe(true)
    expect(journalEntriesToCsv(manualPair)).toContain('6221')
  })

  it('rend AdminTransactions et FinanceSyscohada avec filtrage et synchronisation automatique fonctionnels', async () => {
    const err404 = new Error('Not found')
    err404.status = 404

    vi.spyOn(api, 'get').mockImplementation((endpoint) => {
      if (endpoint.startsWith('/admin/transactions')) {
        return Promise.resolve({
          data: [
            {
              id: 'tx-1',
              reference: 'SAS-777',
              order_ref: 'GR-777',
              type: 'client_payment',
              status: 'paid',
              amount: 10000,
              gateway: 'saspay',
              client_name: 'Amina Client',
              artisan_name: 'Atelier Pro',
              created_at: '2026-12-01T11:00:00Z'
            }
          ]
        })
      }
      if (endpoint.startsWith('/finance/journal-entries')) {
        return Promise.reject(err404)
      }
      return Promise.resolve({ data: [] })
    })

    render(
      <MemoryRouter>
        <AdminTransactions />
      </MemoryRouter>
    )

    await waitFor(() => {
      expect(screen.getByText('SAS-777')).toBeInTheDocument()
      expect(screen.getByText('Amina Client')).toBeInTheDocument()
    })

    render(
      <MemoryRouter>
        <FinanceSyscohada />
      </MemoryRouter>
    )

    await waitFor(() => {
      expect(screen.getByText(/Partie double équilibrée/i)).toBeInTheDocument()
      expect(screen.getByText(/Encaissement client Amina Client/i)).toBeInTheDocument()
    })
  })
})
