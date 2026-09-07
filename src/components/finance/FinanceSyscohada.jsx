import { useState } from 'react'
import { BookOpen, Plus, FileText, CheckCircle2, Download, Search, Filter } from 'lucide-react'

export default function FinanceSyscohada() {
  const [entries, setEntries] = useState([
    {
      id: 'ECR-001',
      date: '2026-09-01',
      compte: '6221',
      libelle: 'Loyer mensuel bureaux siège Cotonou',
      debit: 150000,
      credit: 0,
      piece: 'FAC-LOY-09',
      classe: 'Classe 6 (Charges)'
    },
    {
      id: 'ECR-002',
      date: '2026-09-02',
      compte: '6051',
      libelle: 'Fournitures de bureau et consommables',
      debit: 35000,
      credit: 0,
      piece: 'REC-PAP-44',
      classe: 'Classe 6 (Charges)'
    },
    {
      id: 'ECR-003',
      date: '2026-09-03',
      compte: '7061',
      libelle: 'Commissions nettes GoRéparr (15% plateforme)',
      debit: 0,
      credit: 217500,
      piece: 'REC-COM-09',
      classe: 'Classe 7 (Produits)'
    },
    {
      id: 'ECR-004',
      date: '2026-09-04',
      compte: '6281',
      libelle: 'Abonnement Internet Fibre Professionnelle',
      debit: 45000,
      credit: 0,
      piece: 'FAC-FIB-10',
      classe: 'Classe 6 (Charges)'
    },
    {
      id: 'ECR-005',
      date: '2026-09-05',
      compte: '5211',
      libelle: 'Règlement virement bancaire fournisseur',
      debit: 0,
      credit: 150000,
      piece: 'VIR-BNC-88',
      classe: 'Classe 5 (Trésorerie)'
    }
  ])

  const [newEntry, setNewEntry] = useState({
    date: new Date().toISOString().split('T')[0],
    compte: '',
    libelle: '',
    debit: '',
    credit: '',
    piece: ''
  })

  const [showModal, setShowModal] = useState(false)

  const handleAddEntry = (e) => {
    e.preventDefault()
    if (!newEntry.compte || !newEntry.libelle) return

    setEntries([
      {
        id: `ECR-00${entries.length + 1}`,
        date: newEntry.date,
        compte: newEntry.compte,
        libelle: newEntry.libelle,
        debit: Number(newEntry.debit) || 0,
        credit: Number(newEntry.credit) || 0,
        piece: newEntry.piece || 'PIECE-INT',
        classe: newEntry.compte.startsWith('6') ? 'Classe 6 (Charges)' : (newEntry.compte.startsWith('7') ? 'Classe 7 (Produits)' : 'Classe 5 (Trésorerie)')
      },
      ...entries
    ])

    setNewEntry({
      date: new Date().toISOString().split('T')[0],
      compte: '',
      libelle: '',
      debit: '',
      credit: '',
      piece: ''
    })
    setShowModal(false)
  }

  const totalDebit = entries.reduce((sum, e) => sum + e.debit, 0)
  const totalCredit = entries.reduce((sum, e) => sum + e.credit, 0)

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
            Enregistrement chronologique obligatoire des opérations financières de l'entreprise.
          </p>
        </div>
        <button
          onClick={() => setShowModal(true)}
          className="flex items-center gap-2 px-4 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold shadow-md shadow-emerald-600/20 transition-all cursor-pointer"
        >
          <Plus className="w-4 h-4" />
          <span>Nouvelle Écriture Comptable</span>
        </button>
      </div>

      {/* Table Card */}
      <div className="bg-white rounded-3xl border border-slate-200 shadow-sm overflow-hidden">
        <div className="p-4 border-b border-slate-100 flex items-center justify-between bg-slate-50">
          <span className="text-xs font-bold text-slate-700">Livre-Journal de l'Exercice en cours</span>
          <span className="text-xs font-semibold text-slate-500">{entries.length} écritures passées</span>
        </div>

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
              {entries.map((e) => (
                <tr key={e.id} className="hover:bg-slate-50/80 transition-colors">
                  <td className="py-3 px-4">
                    <p className="font-bold text-slate-900">{e.id}</p>
                    <p className="text-[10px] text-slate-400">{e.date}</p>
                  </td>
                  <td className="py-3 px-4">
                    <span className="px-2 py-0.5 rounded-md bg-emerald-50 text-emerald-800 font-bold text-[11px] border border-emerald-200">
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
                <td colSpan={4} className="py-3.5 px-4 text-right uppercase tracking-wider">
                  Totaux Généraux :
                </td>
                <td className="py-3.5 px-4 text-right text-slate-900">
                  {Number(totalDebit).toLocaleString('fr-FR')} FCFA
                </td>
                <td className="py-3.5 px-4 text-right text-emerald-700">
                  {Number(totalCredit).toLocaleString('fr-FR')} FCFA
                </td>
              </tr>
            </tfoot>
          </table>
        </div>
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
                  className="px-4 py-2 rounded-xl text-xs font-bold bg-emerald-600 text-white hover:bg-emerald-700 shadow-md"
                >
                  Valider l'écriture
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

    </div>
  )
}
