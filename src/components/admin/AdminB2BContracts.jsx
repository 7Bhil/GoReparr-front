import { useState, useEffect, useCallback } from 'react'
import { Building2, Plus, FileText, CheckCircle2, PauseCircle, Loader2, AlertCircle, X, Search } from 'lucide-react'
import { api } from '@/services/api'

export default function AdminB2BContracts() {
  const [contracts, setContracts] = useState([])
  const [loading, setLoading] = useState(true)
  const [searchQuery, setSearchQuery] = useState('')
  const [showCreateModal, setShowCreateModal] = useState(false)
  const [submitting, setSubmitting] = useState(false)
  const [feedback, setFeedback] = useState(null)

  const [formState, setFormState] = useState({
    company_name: '',
    contact_name: '',
    contact_email: '',
    contact_phone: '',
    domain: 'Maintenance Multi-techniques',
    monthly_fee: '',
    billing_cycle: 'monthly',
  })

  const fetchContracts = useCallback(async () => {
    setLoading(true)
    try {
      const res = await api.get('/admin/b2b-contracts')
      const list = Array.isArray(res) ? res : (res?.contracts || res?.data || [])
      setContracts(list)
    } catch (err) {
      setFeedback({ type: 'error', message: err?.message || 'Impossible de charger les contrats B2B.' })
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    fetchContracts()
  }, [fetchContracts])

  const handleCreateContract = async (e) => {
    e.preventDefault()
    if (!formState.company_name.trim() || !formState.monthly_fee) return
    setSubmitting(true)
    setFeedback(null)
    try {
      await api.post('/admin/b2b-contracts', {
        ...formState,
        monthly_fee: Number(formState.monthly_fee),
      })
      setShowCreateModal(false)
      setFormState({
        company_name: '',
        contact_name: '',
        contact_email: '',
        contact_phone: '',
        domain: 'Maintenance Multi-techniques',
        monthly_fee: '',
        billing_cycle: 'monthly',
      })
      setFeedback({ type: 'success', message: 'Contrat B2B enregistré avec succès.' })
      await fetchContracts()
    } catch (err) {
      setFeedback({ type: 'error', message: err?.message || 'Erreur lors de la création du contrat B2B.' })
    } finally {
      setSubmitting(false)
    }
  }

  const handleToggleStatus = async (contract) => {
    const nextStatus = contract.status === 'active' ? 'paused' : 'active'
    try {
      await api.patch(`/admin/b2b-contracts/${contract.id}`, { status: nextStatus })
      setFeedback({ type: 'success', message: `Statut du contrat "${contract.company_name}" mis à jour.` })
      await fetchContracts()
    } catch (err) {
      setFeedback({ type: 'error', message: err?.message || 'Impossible de modifier le statut du contrat.' })
    }
  }

  const handleGenerateMonthlyInvoice = async (contract) => {
    try {
      const res = await api.post(`/admin/b2b-contracts/${contract.id}/invoice`, {})
      setFeedback({ type: 'success', message: res?.message || `Facture mensuelle émise pour ${contract.company_name}.` })
      await fetchContracts()
    } catch (err) {
      setFeedback({ type: 'error', message: err?.message || 'Impossible de générer la facture mensuelle.' })
    }
  }

  const filtered = contracts.filter((c) => {
    const q = searchQuery.toLowerCase()
    return (
      String(c.company_name || '').toLowerCase().includes(q) ||
      String(c.contact_name || '').toLowerCase().includes(q) ||
      String(c.domain || '').toLowerCase().includes(q)
    )
  })

  return (
    <div className="space-y-6 text-left">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-black text-slate-900 tracking-tight flex items-center gap-2">
            <Building2 className="w-6 h-6 text-orange-500" />
            Contrats de Maintenance B2B
          </h1>
          <p className="text-xs text-slate-500 mt-1">
            Pilotez les contrats récurrents entreprises & hôtels avec facturation mensuelle centralisée.
          </p>
        </div>

        <button
          type="button"
          onClick={() => setShowCreateModal(true)}
          className="px-4 py-2.5 rounded-xl bg-orange-500 hover:bg-orange-600 text-white text-xs font-extrabold flex items-center gap-2 shadow-sm"
        >
          <Plus className="w-4 h-4" />
          <span>Nouveau contrat B2B</span>
        </button>
      </div>

      {feedback && (
        <div className={`p-4 rounded-2xl text-xs font-bold flex items-center gap-2 ${
          feedback.type === 'success'
            ? 'bg-emerald-50 text-emerald-800 border border-emerald-200'
            : 'bg-red-50 text-red-700 border border-red-200'
        }`}>
          {feedback.type === 'success' ? <CheckCircle2 className="w-4 h-4 shrink-0" /> : <AlertCircle className="w-4 h-4 shrink-0" />}
          <span>{feedback.message}</span>
        </div>
      )}

      <div className="bg-white p-4 rounded-2xl border border-slate-200 flex items-center gap-3">
        <Search className="w-4 h-4 text-slate-400" />
        <input
          type="text"
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          placeholder="Rechercher par entreprise, contact ou domaine..."
          className="flex-1 text-xs font-semibold outline-none"
        />
      </div>

      <div className="bg-white rounded-3xl border border-slate-200 overflow-hidden">
        {loading ? (
          <div className="py-12 text-center text-xs text-slate-400 flex items-center justify-center gap-2">
            <Loader2 className="w-5 h-5 animate-spin text-orange-500" /> Chargement des contrats B2B...
          </div>
        ) : filtered.length === 0 ? (
          <div className="py-14 text-center text-xs text-slate-500 space-y-2">
            <Building2 className="w-9 h-9 text-slate-300 mx-auto" />
            <p className="font-bold text-slate-700">Aucun contrat B2B actif</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-200 text-slate-500 uppercase font-bold">
                  <th className="p-4">Entreprise / Hôtel</th>
                  <th className="p-4">Contact</th>
                  <th className="p-4">Périmètre</th>
                  <th className="p-4 text-right">Forfait Mensuel</th>
                  <th className="p-4">Statut</th>
                  <th className="p-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filtered.map((c) => {
                  const isActive = c.status === 'active'
                  return (
                    <tr key={c.id} className="hover:bg-slate-50/70">
                      <td className="p-4 font-bold text-slate-900">{c.company_name}</td>
                      <td className="p-4 text-slate-600">
                        <p className="font-semibold text-slate-800">{c.contact_name}</p>
                        <p className="text-[11px] text-slate-400">{c.contact_email || c.contact_phone}</p>
                      </td>
                      <td className="p-4 text-slate-600">{c.domain}</td>
                      <td className="p-4 text-right font-extrabold text-slate-900">
                        {Number(c.monthly_fee || 0).toLocaleString('fr-FR')} FCFA
                      </td>
                      <td className="p-4">
                        <span className={`px-2.5 py-1 rounded-full text-[10px] font-bold uppercase ${
                          isActive ? 'bg-emerald-100 text-emerald-800' : 'bg-slate-100 text-slate-600'
                        }`}>
                          {isActive ? 'Actif' : 'Suspendu'}
                        </span>
                      </td>
                      <td className="p-4 text-right">
                        <div className="flex items-center justify-end gap-2">
                          <button
                            type="button"
                            onClick={() => handleGenerateMonthlyInvoice(c)}
                            className="px-3 py-1.5 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-[11px] font-bold flex items-center gap-1"
                          >
                            <FileText className="w-3.5 h-3.5 text-orange-400" /> Facturer mois
                          </button>
                          <button
                            type="button"
                            onClick={() => handleToggleStatus(c)}
                            className="px-3 py-1.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-[11px] font-bold flex items-center gap-1"
                          >
                            {isActive ? <PauseCircle className="w-3.5 h-3.5" /> : <CheckCircle2 className="w-3.5 h-3.5" />}
                            <span>{isActive ? 'Suspendre' : 'Activer'}</span>
                          </button>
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

      {showCreateModal && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-xs z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl max-w-lg w-full p-6 space-y-4 shadow-2xl">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <h2 className="text-base font-black text-slate-900">Nouveau Contrat B2B</h2>
              <button type="button" onClick={() => setShowCreateModal(false)} className="text-slate-400 hover:text-slate-700">
                <X className="w-4 h-4" />
              </button>
            </div>
            <form onSubmit={handleCreateContract} className="space-y-3 text-xs">
              <div>
                <label className="block font-bold text-slate-700 mb-1">Raison sociale / Hôtel *</label>
                <input
                  required
                  type="text"
                  value={formState.company_name}
                  onChange={(e) => setFormState({ ...formState, company_name: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl border border-slate-200"
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-bold text-slate-700 mb-1">Nom du référent *</label>
                  <input
                    required
                    type="text"
                    value={formState.contact_name}
                    onChange={(e) => setFormState({ ...formState, contact_name: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl border border-slate-200"
                  />
                </div>
                <div>
                  <label className="block font-bold text-slate-700 mb-1">Email pro</label>
                  <input
                    type="email"
                    value={formState.contact_email}
                    onChange={(e) => setFormState({ ...formState, contact_email: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl border border-slate-200"
                  />
                </div>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-bold text-slate-700 mb-1">Domaine de maintenance</label>
                  <input
                    type="text"
                    value={formState.domain}
                    onChange={(e) => setFormState({ ...formState, domain: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl border border-slate-200"
                  />
                </div>
                <div>
                  <label className="block font-bold text-slate-700 mb-1">Forfait mensuel (FCFA) *</label>
                  <input
                    required
                    type="number"
                    min="0"
                    value={formState.monthly_fee}
                    onChange={(e) => setFormState({ ...formState, monthly_fee: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl border border-slate-200"
                  />
                </div>
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <button type="button" onClick={() => setShowCreateModal(false)} className="px-4 py-2 rounded-xl text-slate-600 font-bold">
                  Annuler
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className="px-4 py-2 rounded-xl bg-orange-500 hover:bg-orange-600 text-white font-extrabold disabled:opacity-50"
                >
                  {submitting ? 'Création...' : 'Créer le contrat'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  )
}
