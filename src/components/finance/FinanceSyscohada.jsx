import { useState, useEffect, useCallback } from 'react'
import { BookOpen, Plus, Download, FileText, Loader2, AlertCircle } from 'lucide-react'
import { api } from '@/services/api'
import { downloadFinanceReport } from '@/utils/financeExport'

function normalizeEntry(raw, idx) {
  return {
    id: raw.reference || raw.id || `ECR-${String(idx + 1).padStart(3, '0')}`,
    date: raw.entry_date || raw.date || (raw.created_at ? String(raw.created_at).slice(0, 10) : '-'),
    compte: raw.account_code || raw.compte || '-',
    libelle: raw.label || raw.libelle || raw.description || 'Écriture comptable',
    debit: Number(raw.debit || 0),
    credit: Number(raw.credit || 0),
    piece: raw.piece_ref || raw.piece || '-',
    classe: raw.account_class || raw.classe || (String(raw.account_code || raw.compte || '').startsWith('6')
      ? 'Classe 6 (Charges)'
      : String(raw.account_code || raw.compte || '').startsWith('7')
        ? 'Classe 7 (Produits)'
        : 'Classe 5 / Tiers'),
  }
}

export default function FinanceSyscohada() {
  const [entries, setEntries] = useState([])
  const [totals, setTotals] = useState({ debit: 0, credit: 0 })
  const [loading, setLoading] = useState(true)
  const [errorMsg, setErrorMsg] = useState('')
  const [exporting, setExporting] = useState('')
  const [newEntry, setNewEntry] = useState({
    date: new Date().toISOString().split('T')[0],
    compte: '',
    libelle: '',
    debit: '',
    credit: '',
    piece: '',
  })
  const [submitting, setSubmitting] = useState(false)
  const [showModal, setShowModal] = useState(false)

  const fetchLedger = useCallback(async () => {
    setLoading(true)
    try {
      const res = await api.get('/finance/syscohada')
      const list = Array.isArray(res) ? res : (res?.entries || res?.ledger_entries || res?.data || [])
      const normalized = list.map(normalizeEntry)
      setEntries(normalized)
      setTotals({
        debit: Number(res?.total_debit ?? normalized.reduce((s, e) => s + e.debit, 0)),
        credit: Number(res?.total_credit ?? normalized.reduce((s, e) => s + e.credit, 0)),
      })
      setErrorMsg('')
    } catch (err) {
      setErrorMsg(err?.message || 'Impossible de charger le journal SYSCOHADA depuis le serveur.')
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    fetchLedger()
  }, [fetchLedger])

  const handleAddEntry = async (e) => {
    e.preventDefault()
    if (!newEntry.compte || !newEntry.libelle) return

    setSubmitting(true)
    try {
      await api.post('/finance/syscohada', {
        entry_date: newEntry.date,
        account_code: newEntry.compte,
        label: newEntry.libelle,
        debit: Number(newEntry.debit) || 0,
        credit: Number(newEntry.credit) || 0,
        piece_ref: newEntry.piece || 'PIECE-INT',
      })
      setNewEntry({
        date: new Date().toISOString().split('T')[0],
        compte: '',
        libelle: '',
        debit: '',
        credit: '',
        piece: '',
      })
      setShowModal(false)
      await fetchLedger()
    } catch (err) {
      setErrorMsg(err?.message || "Impossible d'enregistrer l'écriture comptable.")
    } finally {
      setSubmitting(false)
    }
  }

  const handleExport = async (format) => {
    setExporting(format)
    try {
      await downloadFinanceReport({
        endpoint: '/finance/syscohada/export',
        format,
        filename: `syscohada-journal.${format}`,
        fallbackHeaders: ['Réf', 'Date', 'Compte OHADA', 'Libellé', 'Pièce', 'Débit (FCFA)', 'Crédit (FCFA)'],
        fallbackRows: entries.map((e) => [e.id, e.date, e.compte, e.libelle, e.piece, e.debit, e.credit]),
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
            <BookOpen className="w-6 h-6 text-emerald-600" />
            Livre Journal Général (SYSCOHADA Révisé)
          </h1>
          <p className="text-xs text-slate-500 mt-1">
            Écritures comptables immuables synchronisées en temps réel avec les paiements et décaissements.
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
            className="flex items-center gap-1.5 px-3.5 py-2.5 rounded-xl bg-white border border-slate-200 hover:bg-slate-50 text-slate-700 text-xs font-bold shadow-2xs transition-all cursor-pointer disabled:opacity-50"
          >
            <FileText className="w-4 h-4 text-blue-600" />
            <span>{exporting === 'pdf' ? 'Export...' : 'Export PDF'}</span>
          </button>

          <button
            type="button"
            onClick={() => setShowModal(true)}
            className="flex items-center gap-2 px-4 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold shadow-md shadow-emerald-600/20 transition-all cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            <span>Nouvelle Écriture Comptable</span>
          </button>
        </div>
      </div>

      {errorMsg && (
        <div className="p-4 rounded-2xl bg-red-50 border border-red-200 text-red-700 text-xs font-bold flex items-center gap-2">
          <AlertCircle className="w-4 h-4 shrink-0" />
          <span>{errorMsg}</span>
        </div>
      )}

      {/* Table Card */}
      <div className="bg-white rounded-3xl border border-slate-200 shadow-sm overflow-hidden">
        <div className="p-4 border-b border-slate-100 flex items-center justify-between bg-slate-50">
          <span className="text-xs font-bold text-slate-700">Livre-Journal de l'Exercice en cours</span>
          <span className="text-xs font-semibold text-slate-500">{entries.length} écritures enregistrées</span>
        </div>

        {loading ? (
          <div className="py-16 text-center text-xs text-slate-500 flex items-center justify-center gap-2">
            <Loader2 className="w-5 h-5 animate-spin text-emerald-600" />
            Chargement des écritures SYSCOHADA...
          </div>
        ) : entries.length === 0 ? (
          <div className="py-16 text-center space-y-2 text-xs text-slate-500">
            <BookOpen className="w-8 h-8 text-slate-300 mx-auto" />
            <p className="font-bold text-slate-700">Aucune écriture comptable enregistrée</p>
            <p className="text-[11px] text-slate-400">Les opérations validées et saisies apparaîtront ici.</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="bg-slate-100 text-slate-600 border-b border-slate-200">
                  <th className="py-3.5 px-4 font-bold">Réf / Date</th>
                  <th className="py-3.5 px-4 font-bold">Compte OHADA</th>
                  <th className="py-3.5 px-4 font-bold">Libellé de l'opération</th>
                  <th className="py-3.5 px-4 font-bold">Pièce Réf.</th>
                  <th className="py-3.5 px-4 font-bold text-right">Débit (FCFA)</th>
                  <th className="py-3.5 px-4 font-bold text-right">Crédit (FCFA)</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-slate-700">
                {entries.map((entry) => (
                  <tr key={entry.id} className="hover:bg-slate-50/80 transition-colors">
                    <td className="py-3 px-4">
                      <p className="font-bold text-slate-900">{entry.id}</p>
                      <p className="text-[10px] text-slate-400">{entry.date}</p>
                    </td>
                    <td className="py-3 px-4">
                      <span className="px-2 py-0.5 rounded-md bg-emerald-50 text-emerald-800 font-bold text-[11px] border border-emerald-200">
                        {entry.compte}
                      </span>
                      <p className="text-[10px] text-slate-400 mt-0.5">{entry.classe}</p>
                    </td>
                    <td className="py-3 px-4 font-medium text-slate-900">{entry.libelle}</td>
                    <td className="py-3 px-4 text-slate-500 font-mono text-[11px]">{entry.piece}</td>
                    <td className="py-3 px-4 text-right font-bold text-slate-900">
                      {entry.debit > 0 ? `${Number(entry.debit).toLocaleString('fr-FR')} F` : '-'}
                    </td>
                    <td className="py-3 px-4 text-right font-bold text-emerald-700">
                      {entry.credit > 0 ? `${Number(entry.credit).toLocaleString('fr-FR')} F` : '-'}
                    </td>
                  </tr>
                ))}
              </tbody>
              <tfoot>
                <tr className="bg-slate-100 font-bold text-slate-900 border-t-2 border-slate-300">
                  <td colSpan={4} className="py-3.5 px-4 text-right uppercase tracking-wider">
                    Totaux Généraux :
                  </td>
                  <td className="py-3.5 px-4 text-right text-slate-900">
                    {Number(totals.debit).toLocaleString('fr-FR')} FCFA
                  </td>
                  <td className="py-3.5 px-4 text-right text-emerald-700">
                    {Number(totals.credit).toLocaleString('fr-FR')} FCFA
                  </td>
                </tr>
              </tfoot>
            </table>
          </div>
        )}
      </div>

      {/* Modal Add Entry */}
      {showModal && (
        <div className="fixed inset-0 bg-black/50 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl p-6 max-w-lg w-full shadow-2xl border border-slate-100 animate-in fade-in">
            <h3 className="text-base font-bold text-slate-900 mb-4 font-heading">
              Ajouter une écriture comptable SYSCOHADA
            </h3>
            <form onSubmit={handleAddEntry} className="space-y-4">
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
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Compte OHADA</label>
                  <input
                    type="text"
                    required
                    placeholder="Ex: 6221, 6051, 7061"
                    value={newEntry.compte}
                    onChange={(e) => setNewEntry({ ...newEntry, compte: e.target.value })}
                    className="w-full px-3 py-2 border border-slate-200 rounded-xl text-xs outline-none focus:border-emerald-500"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Libellé de l'opération</label>
                <input
                  type="text"
                  required
                  placeholder="Ex: Facture électricité SBEE ou Loyer"
                  value={newEntry.libelle}
                  onChange={(e) => setNewEntry({ ...newEntry, libelle: e.target.value })}
                  className="w-full px-3 py-2 border border-slate-200 rounded-xl text-xs outline-none focus:border-emerald-500"
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Montant Débit (FCFA)</label>
                  <input
                    type="number"
                    min="0"
                    placeholder="0"
                    value={newEntry.debit}
                    onChange={(e) => setNewEntry({ ...newEntry, debit: e.target.value })}
                    className="w-full px-3 py-2 border border-slate-200 rounded-xl text-xs outline-none focus:border-emerald-500"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Montant Crédit (FCFA)</label>
                  <input
                    type="number"
                    min="0"
                    placeholder="0"
                    value={newEntry.credit}
                    onChange={(e) => setNewEntry({ ...newEntry, credit: e.target.value })}
                    className="w-full px-3 py-2 border border-slate-200 rounded-xl text-xs outline-none focus:border-emerald-500"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">N° Pièce Justificative</label>
                <input
                  type="text"
                  placeholder="Ex: FAC-SBEE-2026"
                  value={newEntry.piece}
                  onChange={(e) => setNewEntry({ ...newEntry, piece: e.target.value })}
                  className="w-full px-3 py-2 border border-slate-200 rounded-xl text-xs outline-none focus:border-emerald-500"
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
                  disabled={submitting}
                  className="px-4 py-2 rounded-xl text-xs font-bold bg-emerald-600 text-white hover:bg-emerald-700 shadow-md disabled:opacity-50"
                >
                  {submitting ? 'Enregistrement...' : "Valider l'écriture"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  )
}
