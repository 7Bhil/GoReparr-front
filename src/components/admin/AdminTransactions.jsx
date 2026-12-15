import { useState, useEffect, useMemo, useCallback } from 'react'
import {
  Receipt,
  Search,
  Filter,
  Download,
  RefreshCw,
  CheckCircle2,
  Clock,
  AlertTriangle,
  XCircle,
  Eye,
  X,
  ArrowUpRight,
  ArrowDownLeft,
  RotateCcw,
  FileText,
  Loader2
} from 'lucide-react'
import {
  fetchAllTransactions,
  filterTransactions,
  computeTransactionsSummary,
  transactionsToCsv,
  TRANSACTION_TYPES,
  TRANSACTION_STATUSES
} from '@/services/billing'
import { downloadInvoicePdf } from '@/services/invoices'
import { formatFcfa } from '@/utils/invoicePdf'

const TYPE_LABELS = {
  [TRANSACTION_TYPES.CLIENT_PAYMENT]: 'Encaissement client',
  [TRANSACTION_TYPES.ARTISAN_PAYOUT]: 'Virement artisan',
  [TRANSACTION_TYPES.PLATFORM_COMMISSION]: 'Commission plateforme',
  [TRANSACTION_TYPES.REFUND]: 'Remboursement'
}

const GATEWAY_LABELS = {
  saspay: 'SasPay USSD',
  kkiapay: 'Kkiapay',
  mtn_momo: 'MTN MoMo',
  moov_money: 'Moov Money',
  celtiis_cash: 'Celtiis Cash',
  bank: 'Banque / Carte',
  cash: 'Espèces'
}

export default function AdminTransactions() {
  const [transactions, setTransactions] = useState([])
  const [loading, setLoading] = useState(true)
  const [dataSource, setDataSource] = useState('server')
  const [selectedTx, setSelectedTx] = useState(null)
  const [toast, setToast] = useState(null)

  const [search, setSearch] = useState('')
  const [typeFilter, setTypeFilter] = useState('all')
  const [statusFilter, setStatusFilter] = useState('all')
  const [gatewayFilter, setGatewayFilter] = useState('all')
  const [dateFrom, setDateFrom] = useState('')
  const [dateTo, setDateTo] = useState('')
  const [showAdvancedFilters, setShowAdvancedFilters] = useState(false)

  const loadTransactions = useCallback(async (signal) => {
    setLoading(true)
    try {
      const { transactions: list, source } = await fetchAllTransactions({ signal })
      if (!signal?.aborted) {
        setTransactions(list)
        setDataSource(source)
      }
    } catch (err) {
      if (err?.isAborted) return
      setToast(err?.message || 'Impossible de charger les transactions.')
      setTimeout(() => setToast(null), 4000)
    } finally {
      if (!signal?.aborted) setLoading(false)
    }
  }, [])

  useEffect(() => {
    const controller = new AbortController()
    loadTransactions(controller.signal)
    return () => controller.abort()
  }, [loadTransactions])

  const filtered = useMemo(() => {
    const baseFiltered = filterTransactions(transactions, {
      search,
      type: typeFilter,
      status: statusFilter === 'attention' ? 'all' : statusFilter,
      gateway: gatewayFilter,
      dateFrom,
      dateTo
    })
    if (statusFilter === 'attention') {
      return baseFiltered.filter(
        (tx) =>
          tx.status === TRANSACTION_STATUSES.PENDING ||
          tx.status === TRANSACTION_STATUSES.VERIFICATION_REQUIRED ||
          tx.status === TRANSACTION_STATUSES.FAILED
      )
    }
    return baseFiltered
  }, [transactions, search, typeFilter, statusFilter, gatewayFilter, dateFrom, dateTo])

  const globalCounts = useMemo(() => {
    let pending = 0
    let failed = 0
    let paid = 0
    for (const tx of transactions) {
      if (tx.status === TRANSACTION_STATUSES.PAID) paid += 1
      else if (tx.status === TRANSACTION_STATUSES.FAILED) failed += 1
      else if (
        tx.status === TRANSACTION_STATUSES.PENDING ||
        tx.status === TRANSACTION_STATUSES.VERIFICATION_REQUIRED
      ) {
        pending += 1
      }
    }
    return { all: transactions.length, attention: pending + failed, pending, failed, paid }
  }, [transactions])

  const summary = useMemo(() => computeTransactionsSummary(filtered), [filtered])

  const resetFilters = () => {
    setSearch('')
    setTypeFilter('all')
    setStatusFilter('all')
    setGatewayFilter('all')
    setDateFrom('')
    setDateTo('')
  }

  const handleExportCsv = () => {
    const csv = transactionsToCsv(filtered)
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' })
    const filename = `goreparr-transactions-${new Date().toISOString().slice(0, 10)}.csv`

    if (typeof URL.createObjectURL === 'function') {
      const url = URL.createObjectURL(blob)
      const link = document.createElement('a')
      link.href = url
      link.download = filename
      link.rel = 'noopener noreferrer'
      document.body.appendChild(link)
      link.click()
      link.remove()
      setTimeout(() => URL.revokeObjectURL(url), 2000)
    }

    setToast(`Export CSV généré (${filtered.length} transaction(s)).`)
    setTimeout(() => setToast(null), 3500)
  }

  const handleDownloadInvoice = async (tx) => {
    try {
      const { filename } = await downloadInvoicePdf(
        tx.rawOrder || {
          id: tx.id,
          order_ref: tx.orderRef || tx.reference,
          amount: tx.amount,
          service_name: tx.serviceName,
          client_name: tx.clientName,
          artisan_name: tx.artisanName,
          payment_ref: tx.reference,
          payment_method: GATEWAY_LABELS[tx.gateway] || tx.gateway,
          payment_status: tx.status,
          created_at: tx.createdAt
        }
      )
      setToast(`Facture ${filename} téléchargée.`)
      setTimeout(() => setToast(null), 3500)
    } catch (err) {
      setToast(err?.message || 'Erreur lors de la génération de la facture PDF.')
      setTimeout(() => setToast(null), 3500)
    }
  }

  const renderStatusBadge = (status) => {
    switch (status) {
      case TRANSACTION_STATUSES.PAID:
        return (
          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200 font-bold text-[11px]">
            <CheckCircle2 className="w-3 h-3" /> Validée
          </span>
        )
      case TRANSACTION_STATUSES.VERIFICATION_REQUIRED:
        return (
          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-orange-50 text-orange-700 border border-orange-200 font-bold text-[11px]">
            <AlertTriangle className="w-3 h-3" /> Vérification requise
          </span>
        )
      case TRANSACTION_STATUSES.FAILED:
        return (
          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-rose-50 text-rose-700 border border-rose-200 font-bold text-[11px]">
            <XCircle className="w-3 h-3" /> Échouée
          </span>
        )
      case TRANSACTION_STATUSES.REFUNDED:
        return (
          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-purple-50 text-purple-700 border border-purple-200 font-bold text-[11px]">
            <RotateCcw className="w-3 h-3" /> Remboursée
          </span>
        )
      default:
        return (
          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-amber-50 text-amber-700 border border-amber-200 font-bold text-[11px]">
            <Clock className="w-3 h-3" /> En attente
          </span>
        )
    }
  }

  return (
    <div className="space-y-6 text-left font-sans">
      {toast && (
        <div className="fixed bottom-6 right-6 z-50 bg-slate-900 text-white text-xs font-bold px-4 py-3 rounded-2xl shadow-2xl border border-slate-700 flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
          <span>{toast}</span>
        </div>
      )}

      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-black text-slate-900 font-heading flex items-center gap-2.5">
            <Receipt className="w-6 h-6 text-[#FD6D00]" />
            <span>Suivi &amp; Audit des Transactions</span>
          </h1>
          <p className="text-xs text-slate-500 mt-1">
            Centralisez, filtrez et auditez l&apos;ensemble des encaissements clients, commissions et virements artisans.
          </p>
        </div>

        <div className="flex items-center gap-2 flex-wrap">
          <button
            type="button"
            onClick={() => loadTransactions()}
            disabled={loading}
            className="px-3.5 py-2 rounded-xl bg-white hover:bg-slate-50 border border-slate-200 text-slate-700 text-xs font-bold inline-flex items-center gap-2 shadow-2xs"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
            <span>Actualiser</span>
          </button>

          <button
            type="button"
            onClick={handleExportCsv}
            disabled={filtered.length === 0}
            className="px-4 py-2 rounded-xl bg-[#0E3864] hover:bg-slate-800 text-white text-xs font-bold inline-flex items-center gap-2 shadow-sm disabled:opacity-50"
          >
            <Download className="w-3.5 h-3.5 text-[#FD6D00]" />
            <span>Exporter CSV ({filtered.length})</span>
          </button>
        </div>
      </div>

      {/* KPIs */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white rounded-2xl p-5 border border-slate-200 shadow-xs">
          <p className="text-[11px] font-bold uppercase text-slate-500 tracking-wider">Encaissements Validés</p>
          <p className="text-xl font-black text-emerald-700 mt-1.5">{formatFcfa(summary.totalCollected)}</p>
          <p className="text-[11px] text-slate-400 mt-1">{summary.paidCount} transaction(s) confirmée(s)</p>
        </div>
        <div className="bg-white rounded-2xl p-5 border border-slate-200 shadow-xs">
          <p className="text-[11px] font-bold uppercase text-slate-500 tracking-wider">Commissions GoRéparr (15%)</p>
          <p className="text-xl font-black text-[#0E3864] mt-1.5">{formatFcfa(summary.totalCommissions)}</p>
          <p className="text-[11px] text-slate-400 mt-1">Revenus bruts sur flux filtrés</p>
        </div>
        <div className="bg-white rounded-2xl p-5 border border-slate-200 shadow-xs">
          <p className="text-[11px] font-bold uppercase text-slate-500 tracking-wider">Décaissements Artisans</p>
          <p className="text-xl font-black text-slate-900 mt-1.5">{formatFcfa(summary.totalPayouts)}</p>
          <p className="text-[11px] text-slate-400 mt-1">Virements Mobile Money exécutés</p>
        </div>
        <div className="bg-white rounded-2xl p-5 border border-slate-200 shadow-xs">
          <p className="text-[11px] font-bold uppercase text-slate-500 tracking-wider">En Attente / Anomalies</p>
          <p className="text-xl font-black text-amber-600 mt-1.5">
            {summary.pendingCount} <span className="text-xs font-bold text-rose-600">/ {summary.failedCount} échec(s)</span>
          </p>
          <p className="text-[11px] text-slate-400 mt-1">
            Source : {dataSource === 'server' ? 'API Transactions' : 'Commandes & Virements'}
          </p>
        </div>
      </div>

      {/* Multi-criteria Filter Bar (Simple Quick Views + Collapsible Advanced Filters) */}
      <div className="bg-white rounded-3xl border border-slate-200 shadow-xs p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-1.5">
            {[
              { id: 'all', label: 'Toutes', count: globalCounts.all, tone: 'bg-slate-900 text-white' },
              {
                id: 'attention',
                label: 'À surveiller',
                count: globalCounts.attention,
                tone: 'bg-amber-600 text-white',
              },
              {
                id: TRANSACTION_STATUSES.FAILED,
                label: 'Échouées',
                count: globalCounts.failed,
                tone: 'bg-rose-600 text-white',
              },
              {
                id: TRANSACTION_STATUSES.PAID,
                label: 'Validées',
                count: globalCounts.paid,
                tone: 'bg-emerald-600 text-white',
              },
            ].map((pill) => {
              const active = statusFilter === pill.id
              return (
                <button
                  key={pill.id}
                  type="button"
                  onClick={() => setStatusFilter(pill.id)}
                  className={`px-3 py-1.5 rounded-xl text-xs font-bold inline-flex items-center gap-1.5 transition-colors ${
                    active ? pill.tone : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                  }`}
                >
                  <span>{pill.label}</span>
                  <span
                    className={`px-1.5 py-0.2 rounded-full text-[10px] tabular-nums ${
                      active ? 'bg-white/20 text-white' : 'bg-white text-slate-600'
                    }`}
                  >
                    {pill.count}
                  </span>
                </button>
              )
            })}
          </div>

          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setShowAdvancedFilters((v) => !v)}
              className="text-xs font-bold text-[#0E3864] hover:text-[#FD6D00] inline-flex items-center gap-1.5 transition-colors"
            >
              <Filter className="w-3.5 h-3.5" />
              <span>{showAdvancedFilters ? 'Masquer les filtres avancés' : 'Filtres avancés'}</span>
            </button>
            <button
              type="button"
              onClick={resetFilters}
              className="text-xs font-bold text-slate-500 hover:text-[#FD6D00] transition-colors"
            >
              Réinitialiser
            </button>
          </div>
        </div>

        <div className="relative">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Rechercher par réf, commande #GR, client ou artisan..."
            className="w-full pl-9 pr-3 py-2.5 rounded-xl bg-slate-50 border border-slate-200 text-xs focus:outline-none focus:border-[#FD6D00]"
          />
        </div>

        {showAdvancedFilters && (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 pt-2 border-t border-slate-100">
            <select
              aria-label="Filtrer par type"
              value={typeFilter}
              onChange={(e) => setTypeFilter(e.target.value)}
              className="px-3 py-2 rounded-xl bg-slate-50 border border-slate-200 text-xs font-semibold text-slate-700"
            >
              <option value="all">Tous les types</option>
              <option value={TRANSACTION_TYPES.CLIENT_PAYMENT}>Encaissement client</option>
              <option value={TRANSACTION_TYPES.ARTISAN_PAYOUT}>Virement artisan</option>
              <option value={TRANSACTION_TYPES.PLATFORM_COMMISSION}>Commission plateforme</option>
              <option value={TRANSACTION_TYPES.REFUND}>Remboursement</option>
            </select>

            <select
              aria-label="Filtrer par statut"
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="px-3 py-2 rounded-xl bg-slate-50 border border-slate-200 text-xs font-semibold text-slate-700"
            >
              <option value="all">Tous les statuts</option>
              <option value="attention">À surveiller (attente / échec)</option>
              <option value={TRANSACTION_STATUSES.PAID}>Validée</option>
              <option value={TRANSACTION_STATUSES.PENDING}>En attente</option>
              <option value={TRANSACTION_STATUSES.VERIFICATION_REQUIRED}>Vérification requise</option>
              <option value={TRANSACTION_STATUSES.FAILED}>Échouée</option>
              <option value={TRANSACTION_STATUSES.REFUNDED}>Remboursée</option>
            </select>

            <select
              aria-label="Filtrer par passerelle"
              value={gatewayFilter}
              onChange={(e) => setGatewayFilter(e.target.value)}
              className="px-3 py-2 rounded-xl bg-slate-50 border border-slate-200 text-xs font-semibold text-slate-700"
            >
              <option value="all">Toutes passerelles</option>
              <option value="saspay">SasPay USSD</option>
              <option value="kkiapay">Kkiapay</option>
              <option value="mtn_momo">MTN MoMo</option>
              <option value="moov_money">Moov Money</option>
              <option value="celtiis_cash">Celtiis Cash</option>
              <option value="bank">Banque / Carte</option>
              <option value="cash">Espèces</option>
            </select>

            <div className="grid grid-cols-2 gap-1.5">
              <input
                type="date"
                aria-label="Date début"
                value={dateFrom}
                onChange={(e) => setDateFrom(e.target.value)}
                className="px-2 py-2 rounded-xl bg-slate-50 border border-slate-200 text-[11px]"
              />
              <input
                type="date"
                aria-label="Date fin"
                value={dateTo}
                onChange={(e) => setDateTo(e.target.value)}
                className="px-2 py-2 rounded-xl bg-slate-50 border border-slate-200 text-[11px]"
              />
            </div>
          </div>
        )}
      </div>

      {/* Transactions Table */}
      <div className="bg-white rounded-3xl border border-slate-200 shadow-xs overflow-hidden">
        {loading ? (
          <div className="py-16 text-center text-xs text-slate-400 flex flex-col items-center gap-2">
            <Loader2 className="w-6 h-6 animate-spin text-[#FD6D00]" />
            <span>Chargement du journal des transactions...</span>
          </div>
        ) : filtered.length === 0 ? (
          <div className="py-16 text-center space-y-2">
            <Receipt className="w-10 h-10 text-slate-300 mx-auto" />
            <p className="text-sm font-bold text-slate-700">Aucune transaction correspondante</p>
            <p className="text-xs text-slate-400">Ajustez vos critères de filtre ou réinitialisez la recherche.</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="bg-slate-50 text-slate-500 border-b border-slate-200">
                  <th className="py-3.5 px-4 font-bold">Date / Référence</th>
                  <th className="py-3.5 px-4 font-bold">Type &amp; Passerelle</th>
                  <th className="py-3.5 px-4 font-bold">Client / Artisan</th>
                  <th className="py-3.5 px-4 font-bold">Statut</th>
                  <th className="py-3.5 px-4 font-bold text-right">Montant</th>
                  <th className="py-3.5 px-4 font-bold text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filtered.map((tx) => {
                  const isInflow = tx.type === TRANSACTION_TYPES.CLIENT_PAYMENT
                  const rowHighlight =
                    tx.status === TRANSACTION_STATUSES.FAILED
                      ? 'bg-rose-50/45 border-l-4 border-l-rose-500 hover:bg-rose-50/75'
                      : tx.status === TRANSACTION_STATUSES.PENDING ||
                        tx.status === TRANSACTION_STATUSES.VERIFICATION_REQUIRED
                      ? 'bg-amber-50/45 border-l-4 border-l-amber-400 hover:bg-amber-50/75'
                      : 'hover:bg-slate-50/70'
                  return (
                    <tr key={tx.id} className={`${rowHighlight} transition-colors`}>
                      <td className="py-3.5 px-4">
                        <p className="font-mono font-bold text-slate-900">{tx.reference}</p>
                        <p className="text-[11px] text-slate-400">
                          {tx.dateIso} {tx.orderRef ? `• #${tx.orderRef}` : ''}
                        </p>
                      </td>
                      <td className="py-3.5 px-4">
                        <span className={`inline-flex items-center gap-1 font-bold ${isInflow ? 'text-emerald-700' : 'text-slate-700'}`}>
                          {isInflow ? <ArrowDownLeft className="w-3.5 h-3.5" /> : <ArrowUpRight className="w-3.5 h-3.5 text-amber-600" />}
                          {TYPE_LABELS[tx.type] || tx.type}
                        </span>
                        <p className="text-[11px] text-slate-400">{GATEWAY_LABELS[tx.gateway] || tx.gateway}</p>
                      </td>
                      <td className="py-3.5 px-4">
                        <p className="font-bold text-slate-900">{tx.clientName}</p>
                        <p className="text-[11px] text-slate-500">{tx.artisanName}</p>
                      </td>
                      <td className="py-3.5 px-4">{renderStatusBadge(tx.status)}</td>
                      <td className="py-3.5 px-4 text-right">
                        <p className={`font-black ${isInflow ? 'text-emerald-700' : 'text-slate-900'}`}>
                          {isInflow ? '+' : '-'}{formatFcfa(tx.amount)}
                        </p>
                        {tx.commissionAmount > 0 && (
                          <p className="text-[10px] text-slate-400">Com. {formatFcfa(tx.commissionAmount)}</p>
                        )}
                      </td>
                      <td className="py-3.5 px-4 text-right">
                        <div className="inline-flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => setSelectedTx(tx)}
                            className="px-2.5 py-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold text-[11px] inline-flex items-center gap-1"
                          >
                            <Eye className="w-3.5 h-3.5" />
                            <span>Détails</span>
                          </button>
                          {tx.type === TRANSACTION_TYPES.CLIENT_PAYMENT && (
                            <button
                              type="button"
                              onClick={() => handleDownloadInvoice(tx)}
                              className="px-2.5 py-1.5 rounded-lg bg-[#0E3864] hover:bg-slate-800 text-white font-bold text-[11px] inline-flex items-center gap-1"
                            >
                              <FileText className="w-3.5 h-3.5 text-[#FD6D00]" />
                              <span>PDF</span>
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Transaction Detail Modal */}
      {selectedTx && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl max-w-lg w-full shadow-2xl border border-slate-200 overflow-hidden">
            <div className="bg-[#0E3864] text-white p-5 flex items-center justify-between">
              <div>
                <p className="text-[11px] text-orange-300 font-bold uppercase tracking-wider">Détail Transaction</p>
                <h3 className="font-mono font-black text-base">{selectedTx.reference}</h3>
              </div>
              <button
                type="button"
                onClick={() => setSelectedTx(null)}
                className="p-2 rounded-xl bg-white/10 hover:bg-white/20 text-white"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="p-6 space-y-4 text-xs">
              <div className="flex items-center justify-between pb-3 border-b border-slate-100">
                <span className="text-slate-500 font-semibold">Statut</span>
                {renderStatusBadge(selectedTx.status)}
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div className="p-3 rounded-xl bg-slate-50 border border-slate-100">
                  <p className="text-[10px] text-slate-400 uppercase font-bold">Montant Brut</p>
                  <p className="text-base font-black text-slate-900 mt-0.5">{formatFcfa(selectedTx.amount)}</p>
                </div>
                <div className="p-3 rounded-xl bg-slate-50 border border-slate-100">
                  <p className="text-[10px] text-slate-400 uppercase font-bold">Commission (15%)</p>
                  <p className="text-base font-black text-[#0E3864] mt-0.5">{formatFcfa(selectedTx.commissionAmount)}</p>
                </div>
              </div>
              <div className="space-y-2 text-slate-700">
                <div className="flex justify-between"><span className="text-slate-400">Type</span><span className="font-bold">{TYPE_LABELS[selectedTx.type] || selectedTx.type}</span></div>
                <div className="flex justify-between"><span className="text-slate-400">Passerelle</span><span className="font-bold">{GATEWAY_LABELS[selectedTx.gateway] || selectedTx.gateway}</span></div>
                <div className="flex justify-between"><span className="text-slate-400">Commande</span><span className="font-mono font-bold">{selectedTx.orderRef || '-'}</span></div>
                <div className="flex justify-between"><span className="text-slate-400">Client</span><span className="font-bold">{selectedTx.clientName}</span></div>
                <div className="flex justify-between"><span className="text-slate-400">Artisan</span><span className="font-bold">{selectedTx.artisanName}</span></div>
                <div className="flex justify-between"><span className="text-slate-400">Date</span><span className="font-bold">{selectedTx.dateIso}</span></div>
              </div>
              <div className="pt-4 border-t border-slate-100 flex justify-end gap-2">
                {selectedTx.type === TRANSACTION_TYPES.CLIENT_PAYMENT && (
                  <button
                    type="button"
                    onClick={() => handleDownloadInvoice(selectedTx)}
                    className="px-4 py-2 rounded-xl bg-[#FD6D00] hover:bg-orange-600 text-white font-bold inline-flex items-center gap-1.5"
                  >
                    <Download className="w-3.5 h-3.5" />
                    <span>Facture PDF</span>
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => setSelectedTx(null)}
                  className="px-4 py-2 rounded-xl bg-slate-900 text-white font-bold"
                >
                  Fermer
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
