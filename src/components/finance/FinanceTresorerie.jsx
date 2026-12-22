import { useState, useEffect, useCallback } from 'react'
import { Landmark, CheckCircle2, Download, FileText, Loader2, AlertCircle } from 'lucide-react'
import { api } from '@/services/api'
import { FEATURE_FLAGS } from '@/config/features'
import { fetchAllTransactions, TRANSACTION_STATUSES, TRANSACTION_TYPES } from '@/services/billing'
import { downloadFinanceReport } from '@/utils/financeExport'

function normalizeAccount(raw, idx) {
  return {
    id: raw.id ?? idx + 1,
    institution: raw.institution || raw.provider || raw.name || 'Compte Trésorerie',
    type: raw.type || raw.account_type || 'Compte Marchand',
    rib: raw.rib || raw.account_number || raw.reference || '-',
    solde: Number(raw.solde ?? raw.balance ?? 0),
    statut: raw.statut || raw.status || 'Actif',
  }
}

export default function FinanceTresorerie() {
  const [bankAccounts, setBankAccounts] = useState([])
  const [totalTresorerie, setTotalTresorerie] = useState(0)
  const [loading, setLoading] = useState(true)
  const [errorMsg, setErrorMsg] = useState('')
  const [exporting, setExporting] = useState('')

  const fetchTresorerie = useCallback(async () => {
    setLoading(true)
    try {
      if (!FEATURE_FLAGS.V2_FINANCE_ENDPOINTS) {
        const [{ transactions = [] }, statsRes] = await Promise.all([
          fetchAllTransactions(),
          api.get('/admin/stats').catch(() => null),
        ])
        const gatewayTotals = new Map()
        for (const tx of transactions) {
          if (tx.status !== TRANSACTION_STATUSES.PAID) continue
          const gw = String(tx.gateway || 'saspay').toUpperCase()
          const sign = tx.type === TRANSACTION_TYPES.ARTISAN_PAYOUT || tx.type === TRANSACTION_TYPES.REFUND ? -1 : 1
          gatewayTotals.set(gw, (gatewayTotals.get(gw) || 0) + sign * Number(tx.amount || 0))
        }
        const accounts = Array.from(gatewayTotals.entries()).map(([gw, solde], idx) => ({
          id: `gw-${idx + 1}`,
          institution: `Passerelle ${gw}`,
          type: 'Solde flux confirmés',
          rib: gw,
          solde: Math.max(0, Math.round(solde)),
          statut: 'Actif',
        }))
        const computedTotal =
          Number(statsRes?.total_revenue ?? statsRes?.treasury_balance ?? 0) ||
          accounts.reduce((sum, b) => sum + b.solde, 0)
        setBankAccounts(accounts)
        setTotalTresorerie(computedTotal)
        setErrorMsg('')
        return
      }

      const res = await api.get('/finance/tresorerie')
      const rawList = Array.isArray(res)
        ? res
        : (res?.accounts || res?.wallets || (Array.isArray(res?.data) ? res.data : []))
      const normalized = rawList.map(normalizeAccount)
      const treasury = res?.tresorerie && typeof res.tresorerie === 'object' ? res.tresorerie : null
      const computedAccounts =
        normalized.length > 0
          ? normalized
          : treasury
            ? [
                {
                  id: 'treasury-bank',
                  institution: 'Banque / Mobile Money GoRéparr',
                  type: 'Solde disponible',
                  rib: '521100',
                  solde: Number(treasury.bank_balance ?? 0),
                  statut: 'Synchronisé',
                },
                {
                  id: 'treasury-escrow',
                  institution: 'Séquestre Clients',
                  type: 'Fonds consignés',
                  rib: '471100',
                  solde: Number(treasury.escrow_held ?? 0),
                  statut: 'Actif',
                },
                {
                  id: 'treasury-artisans',
                  institution: 'Artisans à payer',
                  type: 'Dettes fournisseurs',
                  rib: '401100',
                  solde: Number(treasury.artisan_payable ?? 0),
                  statut: 'Actif',
                },
              ]
            : []
      setBankAccounts(computedAccounts)
      const computedTotal =
        treasury?.bank_balance ??
        res?.total_balance ??
        res?.total_tresorerie ??
        computedAccounts.reduce((sum, b) => sum + b.solde, 0)
      setTotalTresorerie(Number(computedTotal))
      setErrorMsg('')
    } catch (err) {
      setErrorMsg(err?.message || 'Impossible de charger les soldes de trésorerie depuis le serveur.')
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    fetchTresorerie()
  }, [fetchTresorerie])

  const handleExport = async (format) => {
    setExporting(format)
    try {
      await downloadFinanceReport({
        endpoint: '/finance/tresorerie/export',
        format,
        filename: `tresorerie-goreparr.${format}`,
        fallbackHeaders: ['Institution', 'Type', 'Référence / RIB', 'Statut', 'Solde (FCFA)'],
        fallbackRows: bankAccounts.map((acc) => [acc.institution, acc.type, acc.rib, acc.statut, acc.solde]),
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
            <Landmark className="w-6 h-6 text-emerald-600" />
            Gestion de Trésorerie & Comptes Bancaires
          </h1>
          <p className="text-xs text-slate-500 mt-1">
            Suivi de la liquidité globale, conciliation bancaire et soldes marchands Mobile Money.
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
            className="flex items-center gap-1.5 px-3.5 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold shadow-sm transition-all cursor-pointer disabled:opacity-50"
          >
            <FileText className="w-4 h-4" />
            <span>{exporting === 'pdf' ? 'Export...' : 'Relevé PDF'}</span>
          </button>
        </div>
      </div>

      {errorMsg && (
        <div className="p-4 rounded-2xl bg-red-50 border border-red-200 text-red-700 text-xs font-bold flex items-center gap-2">
          <AlertCircle className="w-4 h-4 shrink-0" />
          <span>{errorMsg}</span>
        </div>
      )}

      {/* Global Liquidity Card */}
      <div className="p-6 rounded-3xl bg-gradient-to-r from-emerald-700 to-teal-800 text-white shadow-lg flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <p className="text-xs font-semibold text-emerald-200 uppercase tracking-wider">
            Disponibilités Totales Immédiates (Trésorerie Actif)
          </p>
          <h2 className="text-3xl font-extrabold font-heading mt-1">
            {Number(totalTresorerie).toLocaleString('fr-FR')} FCFA
          </h2>
          <p className="text-xs text-emerald-100 mt-1">
            Comptes banques locales + Comptes marchands Mobile Money
          </p>
        </div>
        <div className="flex items-center gap-2">
          <span className="px-3 py-1.5 rounded-xl bg-white/20 text-white font-bold text-xs flex items-center gap-1.5 border border-white/20">
            <CheckCircle2 className="w-4 h-4 text-emerald-300" /> Rapprochement Temps Réel
          </span>
        </div>
      </div>

      {/* Accounts List */}
      {loading ? (
        <div className="bg-white rounded-3xl border border-slate-200 py-14 text-center text-xs text-slate-500 flex items-center justify-center gap-2">
          <Loader2 className="w-5 h-5 animate-spin text-emerald-600" />
          Chargement des comptes de trésorerie...
        </div>
      ) : bankAccounts.length === 0 ? (
        <div className="bg-white rounded-3xl border border-slate-200 py-14 text-center text-xs text-slate-500 space-y-2">
          <Landmark className="w-8 h-8 text-slate-300 mx-auto" />
          <p className="font-bold text-slate-700">Aucun compte bancaire ou marchand remonté</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
          {bankAccounts.map((acc) => (
            <div key={acc.id} className="p-5 rounded-3xl bg-white border border-slate-200 shadow-sm flex flex-col justify-between space-y-4">
              <div>
                <div className="flex items-center justify-between mb-2">
                  <span className="text-xs font-bold text-slate-900">{acc.institution}</span>
                  <span className="px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-700 font-bold text-[10px] border border-emerald-200">
                    {acc.statut}
                  </span>
                </div>
                <p className="text-[11px] text-slate-500">{acc.type}</p>
                <p className="text-[10px] font-mono text-slate-400 mt-1">{acc.rib}</p>
              </div>

              <div className="pt-3 border-t border-slate-100 flex items-center justify-between">
                <span className="text-xs font-semibold text-slate-500">Solde disponible</span>
                <span className="text-base font-extrabold text-slate-900">
                  {Number(acc.solde).toLocaleString('fr-FR')} F
                </span>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}
