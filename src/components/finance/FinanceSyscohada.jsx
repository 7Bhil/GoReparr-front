import { useState, useEffect, useMemo, useCallback } from 'react'
import {
  BookOpen,
  Plus,
  CheckCircle2,
  Download,
  FileSpreadsheet,
  Search,
  Sparkles,
  Scale,
  AlertTriangle,
  RefreshCw,
  Loader2,
  X
} from 'lucide-react'
import { fetchAllTransactions } from '@/services/billing'
import {
  fetchJournalEntries,
  generateAutomaticJournalEntries,
  syncAutomaticJournalEntries,
  postManualJournalEntry,
  validateDoubleEntryBalance,
  journalEntriesToCsv,
  SYSCOHADA_ACCOUNTS
} from '@/services/accounting'
import { formatFcfa } from '@/utils/invoicePdf'

export default function FinanceSyscohada() {
  const [entries, setEntries] = useState([])
  const [transactions, setTransactions] = useState([])
  const [loading, setLoading] = useState(true)
  const [syncingAuto, setSyncingAuto] = useState(false)
  const [savingManual, setSavingManual] = useState(false)
  const [syncBanner, setSyncBanner] = useState(null)

  const [originFilter, setOriginFilter] = useState('all') // all | auto | manual
  const [classFilter, setClassFilter] = useState('all')
  const [searchQuery, setSearchQuery] = useState('')
  const [showModal, setShowModal] = useState(false)
  const [formError, setFormError] = useState('')

  const [newEntry, setNewEntry] = useState({
    date: new Date().toISOString().split('T')[0],
    debitAccount: '6221',
    creditAccount: '5211',
    amount: '',
    libelle: '',
    piece: ''
  })

  const loadData = useCallback(async (signal) => {
    setLoading(true)
    try {
      const [journalRes, txRes] = await Promise.all([
        fetchJournalEntries({ signal }),
        fetchAllTransactions({ signal }).catch(() => ({ transactions: [] }))
      ])

      if (signal?.aborted) return
      const serverEntries = journalRes.entries || []
      const txList = txRes.transactions || []
      setTransactions(txList)

      // Si le livre-journal serveur est vide et qu'il existe des flux confirmés,
      // pré-charger les écritures automatiques SYSCOHADA pour visibilité immédiate
      if (serverEntries.length === 0 && txList.length > 0) {
        const autoPreview = generateAutomaticJournalEntries(txList, [])
        setEntries(autoPreview.newEntries)
      } else {
        setEntries(serverEntries)
      }
    } catch (err) {
      if (err?.isAborted) return
      setSyncBanner({
        type: 'error',
        text: err?.message || 'Erreur lors du chargement du Livre-Journal SYSCOHADA.'
      })
    } finally {
      if (!signal?.aborted) setLoading(false)
    }
  }, [])

  useEffect(() => {
    const controller = new AbortController()
    loadData(controller.signal)
    return () => controller.abort()
  }, [loadData])

  const pendingAutoPlan = useMemo(
    () => generateAutomaticJournalEntries(transactions, entries),
    [transactions, entries]
  )

  const handleAutoGenerate = async () => {
    setSyncingAuto(true)
    setSyncBanner(null)
    try {
      const result = await syncAutomaticJournalEntries(transactions, entries)
      if (result.newEntries.length === 0) {
        setSyncBanner({
          type: 'info',
          text: 'Tous les flux confirmés sont déjà comptabilisés dans le Livre-Journal (aucun doublon créé).'
        })
      } else {
        setEntries((prev) => [...result.newEntries, ...prev])
        setSyncBanner({
          type: 'success',
          text:
            result.syncMode === 'server_synced'
              ? `${result.newEntries.length} écriture(s) SYSCOHADA générée(s) et synchronisée(s) sur le serveur pour ${result.processedTransactionsCount} flux.`
              : `${result.newEntries.length} écriture(s) SYSCOHADA générée(s) automatiquement pour ${result.processedTransactionsCount} flux confirmé(s) (mode brouillard local en attente d'API /finance/journal-entries).`
        })
      }
    } catch (err) {
      setSyncBanner({
        type: 'error',
        text: err?.message || 'Impossible de générer les écritures automatiques.'
      })
    } finally {
      setSyncingAuto(false)
    }
  }

  const handleAddManualEntry = async (e) => {
    e.preventDefault()
    setFormError('')
    setSavingManual(true)
    try {
      const { entries: createdPair, syncMode } = await postManualJournalEntry(newEntry)
      setEntries((prev) => [...createdPair, ...prev])
      setNewEntry({
        date: new Date().toISOString().split('T')[0],
        debitAccount: '6221',
        creditAccount: '5211',
        amount: '',
        libelle: '',
        piece: ''
      })
      setShowModal(false)
      setSyncBanner({
        type: 'success',
        text:
          syncMode === 'server_synced'
            ? 'Écriture manuelle en partie double enregistrée sur le serveur.'
            : 'Écriture manuelle en partie double ajoutée au brouillard local.'
      })
    } catch (err) {
      setFormError(err?.message || 'Veuillez vérifier les champs de saisie.')
    } finally {
      setSavingManual(false)
    }
  }

  const handleExportCsv = () => {
    const csv = journalEntriesToCsv(filteredEntries)
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' })
    const filename = `livre-journal-syscohada-${new Date().toISOString().slice(0, 10)}.csv`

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
  }

  const filteredEntries = useMemo(() => {
    const q = searchQuery.trim().toLowerCase()
    return entries.filter((entry) => {
      if (originFilter !== 'all' && entry.origin !== originFilter) return false
      if (classFilter !== 'all' && !String(entry.compte).startsWith(classFilter)) return false
      if (q) {
        const hay = `${entry.id} ${entry.compte} ${entry.libelle} ${entry.piece}`.toLowerCase()
        if (!hay.includes(q)) return false
      }
      return true
    })
  }, [entries, originFilter, classFilter, searchQuery])

  const balance = useMemo(() => validateDoubleEntryBalance(filteredEntries), [filteredEntries])
  const autoEntriesCount = entries.filter((e) => e.origin === 'auto').length

  return (
    <div className="space-y-6 text-left font-sans">
      {/* Header */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div>
          <h1 className="text-xl sm:text-2xl font-bold font-heading text-slate-900 flex items-center gap-2">
            <BookOpen className="w-6 h-6 text-emerald-600" />
            <span>Livre Journal Général (SYSCOHADA Révisé)</span>
          </h1>
          <p className="text-xs text-slate-500 mt-1">
            Automatisation des écritures en partie double à partir des flux financiers confirmés (encaissements, commissions dynamiques, TVA 18%, virements artisans).
          </p>
        </div>

        <div className="flex items-center gap-2 flex-wrap">
          <button
            type="button"
            onClick={() => loadData()}
            disabled={loading}
            className="px-3.5 py-2.5 rounded-xl bg-white hover:bg-slate-50 border border-slate-200 text-slate-700 text-xs font-bold inline-flex items-center gap-1.5"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
            <span>Actualiser</span>
          </button>

          <button
            type="button"
            onClick={handleExportCsv}
            disabled={filteredEntries.length === 0}
            className="px-3.5 py-2.5 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-bold inline-flex items-center gap-1.5 disabled:opacity-50"
          >
            <Download className="w-3.5 h-3.5 text-[#FD6D00]" />
            <span>Export CSV / FEC</span>
          </button>

          <button
            type="button"
            onClick={() => typeof window !== 'undefined' && window.print?.()}
            disabled={filteredEntries.length === 0}
            className="px-3.5 py-2.5 rounded-xl bg-[#0E3864] hover:bg-slate-800 text-white text-xs font-bold inline-flex items-center gap-1.5 disabled:opacity-50"
          >
            <FileSpreadsheet className="w-3.5 h-3.5 text-emerald-400" />
            <span>Export PDF</span>
          </button>

          <button
            type="button"
            onClick={() => setShowModal(true)}
            className="flex items-center gap-2 px-4 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold shadow-md shadow-emerald-600/20 transition-all"
          >
            <Plus className="w-4 h-4" />
            <span>Saisie Manuelle</span>
          </button>
        </div>
      </div>

      {/* Automation & Double-Entry Balance Banner */}
      <div className="p-5 sm:p-6 rounded-3xl bg-gradient-to-r from-[#0E3864] to-slate-900 text-white shadow-lg flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div className="space-y-1.5">
          <div className="flex items-center gap-2 flex-wrap">
            <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-emerald-500/20 text-emerald-300 border border-emerald-500/30 text-[11px] font-bold">
              <Sparkles className="w-3.5 h-3.5" />
              Moteur d&apos;Automatisation Comptable Actif
            </span>
            <span
              className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-bold border ${
                balance.isBalanced
                  ? 'bg-emerald-500/20 text-emerald-200 border-emerald-400/30'
                  : 'bg-rose-500/20 text-rose-200 border-rose-400/40'
              }`}
            >
              {balance.isBalanced ? <CheckCircle2 className="w-3.5 h-3.5" /> : <AlertTriangle className="w-3.5 h-3.5" />}
              {balance.isBalanced
                ? 'Partie double équilibrée (Débit = Crédit)'
                : `Écart détecté : ${formatFcfa(Math.abs(balance.difference))}`}
            </span>
          </div>
          <p className="text-xs text-slate-300 max-w-2xl">
            <strong>{pendingAutoPlan.processedTransactionsCount}</strong> nouveau(x) flux confirmé(s) prêt(s) à être comptabilisé(s)
            ({pendingAutoPlan.newEntries.length} lignes SYSCOHADA équilibrées) • <strong>{autoEntriesCount}</strong> ligne(s) générée(s) automatiquement dans le journal.
          </p>
        </div>

        <button
          type="button"
          onClick={handleAutoGenerate}
          disabled={syncingAuto || loading}
          className="px-4 py-3 rounded-2xl bg-[#FD6D00] hover:bg-orange-600 text-white text-xs font-extrabold inline-flex items-center justify-center gap-2 shadow-lg shadow-orange-500/20 transition-all shrink-0 disabled:opacity-50"
        >
          {syncingAuto ? <Loader2 className="w-4 h-4 animate-spin" /> : <Sparkles className="w-4 h-4" />}
          <span>
            {pendingAutoPlan.processedTransactionsCount > 0
              ? `Générer les écritures auto (${pendingAutoPlan.processedTransactionsCount} flux)`
              : 'Vérifier & Synchroniser les flux'}
          </span>
        </button>
      </div>

      {syncBanner && (
        <div
          className={`p-4 rounded-2xl border text-xs font-semibold flex items-center justify-between gap-3 ${
            syncBanner.type === 'error'
              ? 'bg-rose-50 border-rose-200 text-rose-800'
              : syncBanner.type === 'info'
              ? 'bg-blue-50 border-blue-200 text-blue-800'
              : 'bg-emerald-50 border-emerald-200 text-emerald-800'
          }`}
        >
          <div className="flex items-center gap-2">
            {syncBanner.type === 'error' ? (
              <AlertTriangle className="w-4 h-4 shrink-0" />
            ) : (
              <CheckCircle2 className="w-4 h-4 shrink-0" />
            )}
            <span>{syncBanner.text}</span>
          </div>
          <button type="button" onClick={() => setSyncBanner(null)} className="text-current opacity-60 hover:opacity-100">
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* Accounting Mapping Reference Strip */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 text-[11px]">
        <div className="p-3.5 rounded-2xl bg-white border border-slate-200">
          <p className="font-mono font-bold text-[#0E3864]">5711 / 5721 / 5731</p>
          <p className="text-slate-500 mt-0.5">Trésorerie Mobile Money (MTN, Moov/SasPay, Kkiapay)</p>
        </div>
        <div className="p-3.5 rounded-2xl bg-white border border-slate-200">
          <p className="font-mono font-bold text-amber-700">{SYSCOHADA_ACCOUNTS.ARTISAN_PAYABLE.code}</p>
          <p className="text-slate-500 mt-0.5">Fournisseurs Artisans — Quote-part 85% &amp; virements</p>
        </div>
        <div className="p-3.5 rounded-2xl bg-white border border-slate-200">
          <p className="font-mono font-bold text-emerald-700">{SYSCOHADA_ACCOUNTS.PLATFORM_COMMISSION.code}</p>
          <p className="text-slate-500 mt-0.5">Produits d&apos;exploitation — Commissions nettes HT</p>
        </div>
        <div className="p-3.5 rounded-2xl bg-white border border-slate-200">
          <p className="font-mono font-bold text-purple-700">{SYSCOHADA_ACCOUNTS.TVA_COLLECTED.code}</p>
          <p className="text-slate-500 mt-0.5">État — TVA facturée 18% sur commissions (DGI Bénin)</p>
        </div>
      </div>

      {/* Filters & Journal Table */}
      <div className="bg-white rounded-3xl border border-slate-200 shadow-sm overflow-hidden">
        <div className="p-4 border-b border-slate-100 flex flex-col md:flex-row md:items-center justify-between gap-3 bg-slate-50">
          <div className="flex items-center gap-2 flex-wrap">
            <div className="flex items-center bg-white rounded-xl p-0.5 border border-slate-200">
              {[
                { id: 'all', label: 'Toutes' },
                { id: 'auto', label: 'Automatiques' },
                { id: 'manual', label: 'Manuelles' }
              ].map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setOriginFilter(tab.id)}
                  className={`px-3 py-1 rounded-lg text-xs font-bold transition-colors ${
                    originFilter === tab.id ? 'bg-[#0E3864] text-white' : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>

            <select
              aria-label="Filtrer par classe SYSCOHADA"
              value={classFilter}
              onChange={(e) => setClassFilter(e.target.value)}
              className="px-3 py-1.5 rounded-xl bg-white border border-slate-200 text-xs font-semibold text-slate-700"
            >
              <option value="all">Toutes classes OHADA</option>
              <option value="4">Classe 4 (Tiers &amp; TVA)</option>
              <option value="5">Classe 5 (Trésorerie)</option>
              <option value="6">Classe 6 (Charges)</option>
              <option value="7">Classe 7 (Produits)</option>
            </select>
          </div>

          <div className="relative w-full md:w-72">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Compte, libellé, pièce..."
              className="w-full pl-9 pr-3 py-1.5 rounded-xl bg-white border border-slate-200 text-xs focus:outline-none focus:border-emerald-500"
            />
          </div>
        </div>

        {loading ? (
          <div className="py-16 text-center text-xs text-slate-400 flex flex-col items-center gap-2">
            <Loader2 className="w-6 h-6 animate-spin text-emerald-600" />
            <span>Chargement des écritures comptables SYSCOHADA...</span>
          </div>
        ) : filteredEntries.length === 0 ? (
          <div className="py-16 text-center space-y-2">
            <Scale className="w-10 h-10 text-slate-300 mx-auto" />
            <p className="text-sm font-bold text-slate-700">Aucune écriture comptable enregistrée</p>
            <p className="text-xs text-slate-400">
              Cliquez sur « Générer les écritures auto » pour comptabiliser les flux validés ou saisissez une écriture manuelle.
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="bg-slate-100 text-slate-600 border-b border-slate-200">
                  <th className="py-3.5 px-4 font-bold">Réf / Date</th>
                  <th className="py-3.5 px-4 font-bold">Origine</th>
                  <th className="py-3.5 px-4 font-bold">Compte OHADA</th>
                  <th className="py-3.5 px-4 font-bold">Libellé de l&apos;opération</th>
                  <th className="py-3.5 px-4 font-bold">Pièce Réf.</th>
                  <th className="py-3.5 px-4 font-bold text-right">Débit (FCFA)</th>
                  <th className="py-3.5 px-4 font-bold text-right">Crédit (FCFA)</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-slate-700">
                {filteredEntries.map((e) => (
                  <tr key={e.id} className="hover:bg-slate-50/80 transition-colors">
                    <td className="py-3 px-4">
                      <p className="font-mono font-bold text-slate-900">{e.id}</p>
                      <p className="text-[10px] text-slate-400">{e.date}</p>
                    </td>
                    <td className="py-3 px-4">
                      {e.origin === 'auto' ? (
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-orange-50 text-[#FD6D00] border border-orange-200 font-bold text-[10px]">
                          <Sparkles className="w-3 h-3" /> Auto
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-slate-100 text-slate-600 border border-slate-200 font-bold text-[10px]">
                          Manuelle
                        </span>
                      )}
                    </td>
                    <td className="py-3 px-4">
                      <span className="px-2 py-0.5 rounded-md bg-emerald-50 text-emerald-800 font-mono font-bold text-[11px] border border-emerald-200">
                        {e.compte}
                      </span>
                      <p className="text-[10px] text-slate-400 mt-0.5">{e.classe}</p>
                    </td>
                    <td className="py-3 px-4 font-medium text-slate-900">{e.libelle}</td>
                    <td className="py-3 px-4 text-slate-500 font-mono text-[11px]">{e.piece}</td>
                    <td className="py-3 px-4 text-right font-bold text-slate-900">
                      {e.debit > 0 ? `${Number(e.debit).toLocaleString('fr-FR')} F` : '-'}
                    </td>
                    <td className="py-3 px-4 text-right font-bold text-emerald-700">
                      {e.credit > 0 ? `${Number(e.credit).toLocaleString('fr-FR')} F` : '-'}
                    </td>
                  </tr>
                ))}
              </tbody>
              <tfoot>
                <tr className="bg-slate-100 font-bold text-slate-900 border-t-2 border-slate-300">
                  <td colSpan={5} className="py-3.5 px-4 text-right uppercase tracking-wider">
                    Totaux Généraux ({filteredEntries.length} lignes) :
                  </td>
                  <td className="py-3.5 px-4 text-right text-slate-900">
                    {formatFcfa(balance.totalDebit)}
                  </td>
                  <td className="py-3.5 px-4 text-right text-emerald-700">
                    {formatFcfa(balance.totalCredit)}
                  </td>
                </tr>
              </tfoot>
            </table>
          </div>
        )}
      </div>

      {/* Modal Saisie Manuelle en Partie Double */}
      {showModal && (
        <div className="fixed inset-0 bg-black/50 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl p-6 max-w-lg w-full shadow-2xl border border-slate-100 animate-in fade-in">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-base font-bold text-slate-900 font-heading">
                Nouvelle écriture en partie double (SYSCOHADA)
              </h3>
              <button
                type="button"
                onClick={() => setShowModal(false)}
                className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {formError && (
              <div className="mb-4 p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs font-semibold">
                {formError}
              </div>
            )}

            <form onSubmit={handleAddManualEntry} className="space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Date</label>
                  <input
                    type="date"
                    required
                    value={newEntry.date}
                    onChange={(e) => setNewEntry({ ...newEntry, date: e.target.value })}
                    className="w-full px-3 py-2 border border-slate-200 rounded-xl text-xs outline-none focus:border-emerald-500"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Montant (FCFA)</label>
                  <input
                    type="number"
                    min="1"
                    required
                    placeholder="Ex: 150000"
                    value={newEntry.amount}
                    onChange={(e) => setNewEntry({ ...newEntry, amount: e.target.value })}
                    className="w-full px-3 py-2 border border-slate-200 rounded-xl text-xs outline-none focus:border-emerald-500"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Compte Débit (OHADA)</label>
                  <input
                    type="text"
                    required
                    placeholder="Ex: 6221 (Loyer)"
                    value={newEntry.debitAccount}
                    onChange={(e) => setNewEntry({ ...newEntry, debitAccount: e.target.value })}
                    className="w-full px-3 py-2 border border-slate-200 rounded-xl text-xs font-mono outline-none focus:border-emerald-500"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Compte Crédit (OHADA)</label>
                  <input
                    type="text"
                    required
                    placeholder="Ex: 5211 (Banque)"
                    value={newEntry.creditAccount}
                    onChange={(e) => setNewEntry({ ...newEntry, creditAccount: e.target.value })}
                    className="w-full px-3 py-2 border border-slate-200 rounded-xl text-xs font-mono outline-none focus:border-emerald-500"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Libellé de l&apos;opération</label>
                <input
                  type="text"
                  required
                  placeholder="Ex: Règlement loyer mensuel siège Cotonou"
                  value={newEntry.libelle}
                  onChange={(e) => setNewEntry({ ...newEntry, libelle: e.target.value })}
                  className="w-full px-3 py-2 border border-slate-200 rounded-xl text-xs outline-none focus:border-emerald-500"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">N° Pièce Justificative</label>
                <input
                  type="text"
                  placeholder="Ex: FAC-LOY-2026-12"
                  value={newEntry.piece}
                  onChange={(e) => setNewEntry({ ...newEntry, piece: e.target.value })}
                  className="w-full px-3 py-2 border border-slate-200 rounded-xl text-xs font-mono outline-none focus:border-emerald-500"
                />
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setShowModal(false)}
                  className="px-4 py-2 rounded-xl text-xs font-semibold text-slate-600 hover:bg-slate-100"
                >
                  Annuler
                </button>
                <button
                  type="submit"
                  disabled={savingManual}
                  className="px-4 py-2 rounded-xl text-xs font-bold bg-emerald-600 text-white hover:bg-emerald-700 shadow-md disabled:opacity-50"
                >
                  {savingManual ? 'Enregistrement...' : 'Valider la partie double'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  )
}
