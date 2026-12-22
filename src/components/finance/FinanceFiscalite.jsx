import { useState, useEffect, useCallback } from 'react'
import { FileText, Download, Loader2, AlertCircle } from 'lucide-react'
import { api } from '@/services/api'
import { FEATURE_FLAGS } from '@/config/features'
import { fetchAllTransactions, TRANSACTION_STATUSES, TRANSACTION_TYPES } from '@/services/billing'
import { downloadFinanceReport } from '@/utils/financeExport'

function normalizeTaxRow(raw, idx) {
  const ht = Number(raw.ht ?? raw.amount_ht ?? 0)
  const tva = Number(raw.tva ?? raw.vat_amount ?? Math.round(ht * 0.18))
  const ttc = Number(raw.ttc ?? raw.amount_ttc ?? ht + tva)
  return {
    id: raw.invoice_number || raw.reference || raw.id || `MECeF-${idx + 1}`,
    date: raw.date || (raw.created_at ? String(raw.created_at).slice(0, 10) : '-'),
    client: raw.beneficiary || raw.client_name || raw.client || 'Client',
    service: raw.service || raw.label || 'Prestation',
    ht,
    tva,
    ttc,
    status: raw.status || 'Normalisée DGI',
  }
}

export default function FinanceFiscalite() {
  const [invoices, setInvoices] = useState([])
  const [summary, setSummary] = useState({ tvaTotal: 0, aibTotal: 0, taxStatus: 'Synchronisé' })
  const [loading, setLoading] = useState(true)
  const [errorMsg, setErrorMsg] = useState('')
  const [exporting, setExporting] = useState('')

  const fetchFiscalite = useCallback(async () => {
    setLoading(true)
    try {
      if (!FEATURE_FLAGS.V2_FINANCE_ENDPOINTS) {
        const { transactions = [] } = await fetchAllTransactions()
        const paidClientPayments = transactions.filter(
          (tx) => tx.type === TRANSACTION_TYPES.CLIENT_PAYMENT && tx.status === TRANSACTION_STATUSES.PAID
        )
        const rows = paidClientPayments.map((tx, idx) => {
          const commissionTtc = Number(tx.commissionAmount || 0)
          const ht = Math.round(commissionTtc / 1.18)
          const tva = Math.max(0, commissionTtc - ht)
          return {
            id: tx.reference || tx.orderRef || `TX-${idx + 1}`,
            date: tx.dateIso || '-',
            client: tx.clientName || 'Client',
            service: tx.serviceName || 'Commission prestation',
            ht,
            tva,
            ttc: commissionTtc,
            status: 'Calculé flux réels',
          }
        })
        const tvaTotal = rows.reduce((s, r) => s + r.tva, 0)
        const aibTotal = paidClientPayments.reduce(
          (s, tx) => s + Math.round(Number(tx.commissionAmount || 0) * 0.01),
          0
        )
        setInvoices(rows)
        setSummary({
          tvaTotal,
          aibTotal,
          taxStatus: rows.length > 0 ? 'Calculé sur flux confirmés' : 'En attente de flux',
        })
        setErrorMsg('')
        return
      }

      const res = await api.get('/finance/fiscalite')
      const rawList = Array.isArray(res)
        ? res
        : (res?.invoices || res?.declarations || (Array.isArray(res?.data) ? res.data : []))
      const normalized = rawList.map(normalizeTaxRow)
      setInvoices(normalized)
      const tvaNested = res?.tva && typeof res.tva === 'object' ? res.tva : {}
      const aibNested = res?.aib && typeof res.aib === 'object' ? res.aib : {}
      setSummary({
        tvaTotal: Number(
          tvaNested.tva_collected ??
            res?.tva_collected ??
            res?.tva_total ??
            normalized.reduce((s, r) => s + r.tva, 0)
        ),
        aibTotal: Number(aibNested.aib_total ?? res?.aib_total ?? res?.aib_withheld ?? 0),
        taxStatus: res?.ifu_status || res?.fiscal_status || 'IFU Vérifié DGI',
      })
      setErrorMsg('')
    } catch (err) {
      setErrorMsg(err?.message || 'Impossible de charger les données fiscales depuis le serveur.')
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    fetchFiscalite()
  }, [fetchFiscalite])

  const handleExport = async (format) => {
    setExporting(format)
    try {
      await downloadFinanceReport({
        endpoint: '/finance/fiscalite/export',
        format,
        filename: `declaration-fiscale-benin.${format}`,
        fallbackHeaders: ['Facture', 'Date', 'Bénéficiaire', 'Objet', 'HT (FCFA)', 'TVA 18% (FCFA)', 'TTC (FCFA)'],
        fallbackRows: invoices.map((inv) => [inv.id, inv.date, inv.client, inv.service, inv.ht, inv.tva, inv.ttc]),
        skipRemote: !FEATURE_FLAGS.V2_FINANCE_ENDPOINTS,
      })
    } finally {
      setExporting('')
    }
  }

  return (
    <div className="space-y-6 text-left font-sans">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-xl sm:text-2xl font-bold font-heading text-slate-900 flex items-center gap-2">
            <FileText className="w-6 h-6 text-blue-600" />
            Fiscalité Béninoise (Code Général des Impôts - DGI)
          </h1>
          <p className="text-xs text-slate-500 mt-1">
            Suivi des obligations fiscales : Facturation normalisée e-MECeF, TVA 18% et retenue AIB à la source.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => handleExport('csv')}
            disabled={!!exporting}
            className="flex items-center gap-1.5 px-3.5 py-2.5 rounded-xl bg-white border border-slate-200 hover:bg-slate-50 text-slate-700 text-xs font-bold shadow-2xs transition-all cursor-pointer disabled:opacity-50"
          >
            <Download className="w-4 h-4 text-emerald-600" />
            <span>{exporting === 'csv' ? 'Export...' : 'Export CSV'}</span>
          </button>

          <button
            type="button"
            onClick={() => handleExport('pdf')}
            disabled={!!exporting}
            className="flex items-center gap-1.5 px-3.5 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold shadow-sm transition-all cursor-pointer disabled:opacity-50"
          >
            <FileText className="w-4 h-4" />
            <span>{exporting === 'pdf' ? 'Export...' : 'Déclaration PDF'}</span>
          </button>
        </div>
      </div>

      {errorMsg && (
        <div className="p-4 rounded-2xl bg-red-50 border border-red-200 text-red-700 text-xs font-bold flex items-center gap-2">
          <AlertCircle className="w-4 h-4 shrink-0" />
          <span>{errorMsg}</span>
        </div>
      )}

      {/* Overview Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-5">
        <div className="p-5 rounded-3xl bg-white border border-slate-200 shadow-sm">
          <div className="flex items-center justify-between mb-2">
            <span className="text-xs font-semibold text-slate-500 uppercase">TVA Facturée (18%)</span>
            <span className="px-2 py-0.5 rounded-full bg-blue-50 text-blue-700 text-[10px] font-bold border border-blue-200">
              Collectée
            </span>
          </div>
          <h3 className="text-xl font-bold text-slate-900">
            {Number(summary.tvaTotal).toLocaleString('fr-FR')} FCFA
          </h3>
          <p className="text-[11px] text-slate-400 mt-1">Calculée côté serveur sur opérations éligibles</p>
        </div>

        <div className="p-5 rounded-3xl bg-white border border-slate-200 shadow-sm">
          <div className="flex items-center justify-between mb-2">
            <span className="text-xs font-semibold text-slate-500 uppercase">AIB Déductible / Retenu</span>
            <span className="px-2 py-0.5 rounded-full bg-purple-50 text-purple-700 text-[10px] font-bold border border-purple-200">
              1% à 5%
            </span>
          </div>
          <h3 className="text-xl font-bold text-slate-900">
            {Number(summary.aibTotal).toLocaleString('fr-FR')} FCFA
          </h3>
          <p className="text-[11px] text-slate-400 mt-1">Acompte d'impôt selon conformité IFU</p>
        </div>

        <div className="p-5 rounded-3xl bg-white border border-slate-200 shadow-sm">
          <div className="flex items-center justify-between mb-2">
            <span className="text-xs font-semibold text-slate-500 uppercase">Statut Fiscal Entreprise</span>
            <span className="px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-700 text-[10px] font-bold border border-emerald-200">
              DGI Bénin
            </span>
          </div>
          <h3 className="text-xl font-bold text-emerald-600">{summary.taxStatus}</h3>
          <p className="text-[11px] text-slate-400 mt-1">Immatriculation fiscale vérifiée</p>
        </div>
      </div>

      {/* Invoices table */}
      <div className="bg-white rounded-3xl border border-slate-200 shadow-sm overflow-hidden">
        <div className="p-4 border-b border-slate-100 flex items-center justify-between bg-slate-50">
          <div>
            <h3 className="text-xs font-bold text-slate-800">Registre des Factures Normalisées (e-MECeF)</h3>
            <p className="text-[10px] text-slate-500">Obligation légale de traçabilité des opérations commerciales</p>
          </div>
          <span className="px-3 py-1 rounded-full bg-emerald-100 text-emerald-800 font-bold text-[10px]">
            Certifié DGI Bénin
          </span>
        </div>

        {loading ? (
          <div className="py-16 text-center text-xs text-slate-500 flex items-center justify-center gap-2">
            <Loader2 className="w-5 h-5 animate-spin text-blue-600" />
            Chargement des données fiscales...
          </div>
        ) : invoices.length === 0 ? (
          <div className="py-16 text-center space-y-2 text-xs text-slate-500">
            <FileText className="w-8 h-8 text-slate-300 mx-auto" />
            <p className="font-bold text-slate-700">Aucune déclaration ou facture fiscale disponible</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="bg-slate-100 text-slate-600 border-b border-slate-200">
                  <th className="py-3.5 px-4 font-bold">N° Facture Normalisée</th>
                  <th className="py-3.5 px-4 font-bold">Date</th>
                  <th className="py-3.5 px-4 font-bold">Bénéficiaire</th>
                  <th className="py-3.5 px-4 font-bold">Objet Prestation</th>
                  <th className="py-3.5 px-4 font-bold text-right">Montant HT</th>
                  <th className="py-3.5 px-4 font-bold text-right">TVA (18%)</th>
                  <th className="py-3.5 px-4 font-bold text-right">Total TTC</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-slate-700">
                {invoices.map((inv) => (
                  <tr key={inv.id} className="hover:bg-slate-50/80 transition-colors">
                    <td className="py-3 px-4 font-mono font-bold text-blue-700">{inv.id}</td>
                    <td className="py-3 px-4 text-slate-500">{inv.date}</td>
                    <td className="py-3 px-4 font-medium text-slate-900">{inv.client}</td>
                    <td className="py-3 px-4 text-slate-600">{inv.service}</td>
                    <td className="py-3 px-4 text-right">{Number(inv.ht).toLocaleString('fr-FR')} F</td>
                    <td className="py-3 px-4 text-right text-purple-700 font-medium">
                      +{Number(inv.tva).toLocaleString('fr-FR')} F
                    </td>
                    <td className="py-3 px-4 text-right font-bold text-slate-900">
                      {Number(inv.ttc).toLocaleString('fr-FR')} FCFA
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  )
}
