import { useState, useEffect } from 'react'
import { 
  HelpCircle, 
  PlusCircle, 
  Send, 
  Clock, 
  CheckCircle2, 
  AlertCircle, 
  MessageSquare,
  ShieldCheck,
  ShoppingBag,
  Info
} from 'lucide-react'
import { api } from '@/services/api'

export default function DashboardSupport() {
  const [complaints, setComplaints] = useState([])
  const [orders, setOrders] = useState([])
  const [loading, setLoading] = useState(true)
  const [showModal, setShowModal] = useState(false)
  const [submitting, setSubmitting] = useState(false)
  const [notice, setNotice] = useState(null)

  const [formData, setFormData] = useState({
    subject: '',
    category: 'order',
    order_id: '',
    description: ''
  })

  const fetchData = async () => {
    setLoading(true)
    try {
      const [compRes, ordRes] = await Promise.all([
        api.get('/support/complaints').catch(() => []),
        api.get('/orders').catch(() => [])
      ])

      const complaintList = Array.isArray(compRes) ? compRes : (compRes?.data || [])
      const orderList = Array.isArray(ordRes) ? ordRes : (ordRes?.orders || ordRes?.data || [])

      setComplaints(complaintList)
      setOrders(orderList)
    } catch (err) {
      console.warn('[DashboardSupport] Error loading support data:', err.message)
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    fetchData()
  }, [])

  const handleSubmit = async (e) => {
    e.preventDefault()
    if (!formData.subject || !formData.description) {
      alert("Veuillez remplir le sujet et la description.")
      return
    }

    setSubmitting(true)
    try {
      const payload = {
        subject: formData.subject,
        category: formData.category,
        description: formData.description,
        order_id: formData.order_id ? parseInt(formData.order_id) : null
      }

      const res = await api.post('/support/complaints', payload)
      setNotice({ type: 'success', message: res.message || "Votre réclamation a été transmise à l'administration." })
      setFormData({ subject: '', category: 'order', order_id: '', description: '' })
      setShowModal(false)
      fetchData()
    } catch (err) {
      setNotice({ type: 'error', message: err.message || "Impossible d'envoyer la réclamation." })
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <div className="space-y-6 text-left max-w-5xl mx-auto">
      
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-black text-slate-900 tracking-tight flex items-center gap-2">
            <HelpCircle className="w-6 h-6 text-orange-500" />
            Support & Plaintes GoRéparr
          </h1>
          <p className="text-xs text-slate-500 mt-1">
            Signalez un problème concernant une intervention, un paiement ou un artisan. Notre équipe vous répond rapidement.
          </p>
        </div>

        <button
          onClick={() => setShowModal(true)}
          className="px-4 py-2 bg-orange-500 hover:bg-orange-600 text-white font-extrabold text-xs rounded-xl shadow-md transition-all flex items-center gap-2 self-start sm:self-auto"
        >
          <PlusCircle className="w-4 h-4" /> Soumettre une Réclamation
        </button>
      </div>

      {/* Notice Banner */}
      {notice && (
        <div className={`p-4 rounded-2xl border flex items-center justify-between gap-3 text-xs font-semibold ${
          notice.type === 'error' ? 'bg-red-50 border-red-200 text-red-700' : 'bg-emerald-50 border-emerald-200 text-emerald-800'
        }`}>
          <div className="flex items-center gap-2">
            {notice.type === 'error' ? <AlertCircle className="w-4 h-4 text-red-500" /> : <CheckCircle2 className="w-4 h-4 text-emerald-600" />}
            <span>{notice.message}</span>
          </div>
          <button onClick={() => setNotice(null)} className="text-slate-400 hover:text-slate-600 underline font-normal">Fermer</button>
        </div>
      )}

      {/* Complaints Feed */}
      <div className="space-y-4">
        <h2 className="text-sm font-extrabold text-slate-900 uppercase tracking-wider">Historique de vos réclamations</h2>

        {loading ? (
          <div className="bg-white rounded-3xl p-12 text-center text-xs text-slate-400 animate-pulse border border-slate-200/80">
            Chargement de vos tickets de réclamation...
          </div>
        ) : complaints.length === 0 ? (
          <div className="bg-white rounded-3xl p-12 text-center border border-slate-200/80 space-y-3">
            <MessageSquare className="w-10 h-10 text-slate-300 mx-auto stroke-1" />
            <p className="text-xs font-extrabold text-slate-700">Aucune réclamation enregistrée</p>
            <p className="text-[11px] text-slate-400 max-w-sm mx-auto">
              Si vous rencontrez un litige ou avez besoin d'assistance, cliquez sur le bouton ci-dessus pour ouvrir un ticket.
            </p>
          </div>
        ) : (
          <div className="space-y-4">
            {complaints.map((c) => {
              const isResolved = c.status === 'resolue'
              const isPending = c.status === 'en_attente'

              return (
                <div key={c.id} className="bg-white rounded-3xl border border-slate-200/80 p-5 shadow-xs text-left space-y-3">
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-slate-100 pb-3">
                    <div>
                      <span className="text-[10px] text-slate-400 font-mono">TICKET #{c.id}</span>
                      <h3 className="text-sm font-extrabold text-slate-900 mt-0.5">{c.subject}</h3>
                    </div>
                    
                    <div className="flex items-center gap-2">
                      <span className={`px-2.5 py-1 rounded-full text-[10px] font-bold uppercase inline-flex items-center gap-1 ${
                        isResolved ? 'bg-emerald-100 text-emerald-800 border border-emerald-200' :
                        isPending ? 'bg-amber-100 text-amber-800 border border-amber-200' : 'bg-blue-100 text-blue-800 border border-blue-200'
                      }`}>
                        {isResolved ? <CheckCircle2 className="w-3 h-3 text-emerald-600" /> : <Clock className="w-3 h-3" />}
                        {c.status === 'en_attente' ? 'En attente' : c.status === 'en_cours' ? 'En cours' : c.status === 'resolue' ? 'Résolue' : 'Fermée'}
                      </span>
                    </div>
                  </div>

                  <p className="text-xs text-slate-600 leading-relaxed">
                    {c.description}
                  </p>

                  {c.order && (
                    <div className="p-2.5 bg-slate-50 rounded-xl text-[11px] text-slate-600 flex items-center gap-2">
                      <ShoppingBag className="w-3.5 h-3.5 text-slate-400" />
                      <span>Concerne l'intervention : <strong>#{c.order.order_ref || c.order.id} — {c.order.service_name || c.order.title || 'Intervention'}</strong></span>
                    </div>
                  )}

                  {/* Admin Response Card */}
                  {c.admin_response ? (
                    <div className="p-4 bg-orange-50/40 border border-orange-200/80 rounded-2xl space-y-1.5 text-xs text-left">
                      <div className="flex items-center gap-2 text-orange-800 font-bold">
                        <ShieldCheck className="w-4 h-4 text-orange-600" />
                        <span>Réponse de l'Administration GoRéparr</span>
                        {c.responded_at && (
                          <span className="text-[10px] text-slate-400 font-mono font-normal ml-auto">
                            {new Date(c.responded_at).toLocaleDateString('fr-FR')}
                          </span>
                        )}
                      </div>
                      <p className="text-slate-700 italic pl-6">
                        "{c.admin_response}"
                      </p>
                    </div>
                  ) : (
                    <div className="p-3 bg-slate-50 rounded-xl text-[11px] text-slate-500 italic flex items-center gap-2">
                      <Info className="w-3.5 h-3.5 text-slate-400" />
                      <span>Votre demande est transmise à l'administrateur. La réponse s'affichera ici dès traitement.</span>
                    </div>
                  )}
                </div>
              )
            })}
          </div>
        )}
      </div>

      {/* New Complaint Modal */}
      {showModal && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-xs z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl max-w-lg w-full p-6 space-y-4 shadow-2xl text-left animate-in fade-in zoom-in duration-150">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <h2 className="text-lg font-black text-slate-900">Nouvelle Réclamation / Plainte</h2>
              <button onClick={() => setShowModal(false)} className="text-slate-400 hover:text-slate-600 font-bold text-sm">✕</button>
            </div>

            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">Sujet de la réclamation *</label>
                <input
                  type="text"
                  required
                  value={formData.subject}
                  onChange={(e) => setFormData({ ...formData, subject: e.target.value })}
                  placeholder="Ex: Retard d'intervention, Problème de tarification..."
                  className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs focus:bg-white focus:outline-none focus:ring-2 focus:ring-orange-500/20"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Catégorie *</label>
                  <select
                    value={formData.category}
                    onChange={(e) => setFormData({ ...formData, category: e.target.value })}
                    className="w-full px-3 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs focus:bg-white focus:outline-none"
                  >
                    <option value="order">Intervention / Dépannage</option>
                    <option value="artisan">Comportement Artisan</option>
                    <option value="payment">Paiement / Mobile Money</option>
                    <option value="other">Autre demande</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Commande liée (Facultatif)</label>
                  <select
                    value={formData.order_id}
                    onChange={(e) => setFormData({ ...formData, order_id: e.target.value })}
                    className="w-full px-3 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs focus:bg-white focus:outline-none"
                  >
                    <option value="">Aucune commande</option>
                    {orders.map(o => (
                      <option key={o.id} value={o.id}>
                        #{o.order_ref || o.id} — {o.service_name || o.title || 'Intervention'}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">Description détaillée du problème *</label>
                <textarea
                  required
                  rows={4}
                  value={formData.description}
                  onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                  placeholder="Décrivez précisément les faits pour permettre aux modérateurs de réagir rapidement..."
                  className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs focus:bg-white focus:outline-none focus:ring-2 focus:ring-orange-500/20 resize-none"
                />
              </div>

              <div className="flex items-center justify-end gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => setShowModal(false)}
                  className="px-4 py-2 rounded-xl text-xs font-bold text-slate-600 hover:bg-slate-100"
                >
                  Annuler
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className="px-4 py-2 bg-orange-500 hover:bg-orange-600 text-white text-xs font-bold rounded-xl shadow-sm transition-all flex items-center gap-1.5 disabled:opacity-50"
                >
                  <Send className="w-3.5 h-3.5" />
                  {submitting ? 'Transmission...' : 'Envoyer la réclamation'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

    </div>
  )
}
