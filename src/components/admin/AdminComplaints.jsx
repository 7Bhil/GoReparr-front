import { useState, useEffect } from 'react'
import { 
  HelpCircle, 
  Search, 
  User, 
  Mail, 
  Phone, 
  ShoppingBag, 
  CheckCircle2, 
  Clock, 
  MessageSquare, 
  Send,
  Filter,
  ShieldCheck,
  AlertCircle,
  X,
} from 'lucide-react'
import { api } from '@/services/api'
import { useAuth } from '@/context/AuthContext'
import { FEATURE_FLAGS } from '@/config/features'
import OrderChatPanel from '@/components/shared/OrderChatPanel'

export default function AdminComplaints() {
  const { user } = useAuth()
  const [complaints, setComplaints] = useState([])
  const [loading, setLoading] = useState(true)
  const [searchQuery, setSearchQuery] = useState('')
  const [statusFilter, setStatusFilter] = useState('all')
  const [selectedTicket, setSelectedTicket] = useState(null)
  const [chatTicket, setChatTicket] = useState(null)
  const [unreadByOrder, setUnreadByOrder] = useState({})
  const [adminReply, setAdminReply] = useState('')
  const [replyStatus, setReplyStatus] = useState('resolue')
  const [submitting, setSubmitting] = useState(false)
  const [actionNotice, setActionNotice] = useState(null)

  const fetchComplaints = async () => {
    setLoading(true)
    try {
      const res = await api.get('/admin/complaints')
      const list = Array.isArray(res) ? res : (res.data || [])
      setComplaints(list)
    } catch (err) {
      console.warn('[AdminComplaints] Error fetching complaints:', err.message)
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    fetchComplaints()
  }, [])

  const handleOpenReplyModal = (ticket) => {
    setSelectedTicket(ticket)
    setAdminReply(ticket.admin_response || '')
    setReplyStatus(ticket.status === 'en_attente' ? 'resolue' : ticket.status)
  }

  const handleSendReply = async (e) => {
    e.preventDefault()
    if (!adminReply) {
      alert("Veuillez saisir votre réponse.")
      return
    }

    setSubmitting(true)
    try {
      const res = await api.post(`/admin/complaints/${selectedTicket.id}/respond`, {
        admin_response: adminReply,
        status: replyStatus
      })

      setActionNotice({ type: 'success', message: res.message || "Réponse enregistrée et transmise à l'utilisateur." })
      setSelectedTicket(null)
      fetchComplaints()
    } catch (err) {
      setActionNotice({ type: 'error', message: err.message || "Impossible d'enregistrer la réponse." })
    } finally {
      setSubmitting(false)
    }
  }

  const filteredComplaints = complaints.filter(c => {
    const subject = c.subject || ''
    const desc = c.description || ''
    const userName = c.user?.name || ''
    const userEmail = c.user?.email || ''

    const matchesSearch = subject.toLowerCase().includes(searchQuery.toLowerCase()) ||
                          desc.toLowerCase().includes(searchQuery.toLowerCase()) ||
                          userName.toLowerCase().includes(searchQuery.toLowerCase()) ||
                          userEmail.toLowerCase().includes(searchQuery.toLowerCase())

    const matchesStatus = statusFilter === 'all' || c.status === statusFilter
    return matchesSearch && matchesStatus
  })

  return (
    <div className="space-y-6 text-left">
      
      {/* Title */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-black text-slate-900 tracking-tight flex items-center gap-2">
            <HelpCircle className="w-6 h-6 text-orange-500" />
            Gestion des Réclamations & Support Client/Artisan
          </h1>
          <p className="text-xs text-slate-500 mt-1">
            Traitez les litiges, répondez aux plaintes des utilisateurs et résolvez les réclamations sur GoRéparr.
          </p>
        </div>

        {/* Search */}
        <div className="relative w-full sm:w-64">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-3" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Rechercher sujet, auteur..."
            className="w-full pl-9 pr-4 py-2 bg-white border border-slate-200 rounded-xl text-xs focus:outline-none focus:ring-2 focus:ring-orange-500/20"
          />
        </div>
      </div>

      {/* Action Banner Notice */}
      {actionNotice && (
        <div className={`p-4 rounded-2xl border flex items-center justify-between gap-3 text-xs font-semibold ${
          actionNotice.type === 'error' ? 'bg-red-50 border-red-200 text-red-700' : 'bg-emerald-50 border-emerald-200 text-emerald-800'
        }`}>
          <div className="flex items-center gap-2">
            {actionNotice.type === 'error' ? <AlertCircle className="w-4 h-4 text-red-500" /> : <CheckCircle2 className="w-4 h-4 text-emerald-600" />}
            <span>{actionNotice.message}</span>
          </div>
          <button onClick={() => setActionNotice(null)} className="text-slate-400 hover:text-slate-600 underline font-normal">Fermer</button>
        </div>
      )}

      {/* Filter Tabs */}
      <div className="flex items-center gap-2 border-b border-slate-200 pb-2">
        <button
          onClick={() => setStatusFilter('all')}
          className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all flex items-center gap-1 ${
            statusFilter === 'all' ? 'bg-slate-900 text-white' : 'bg-white text-slate-600 hover:bg-slate-100 border border-slate-200'
          }`}
        >
          <Filter className="w-3.5 h-3.5" /> Tous ({complaints.length})
        </button>

        <button
          onClick={() => setStatusFilter('en_attente')}
          className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all ${
            statusFilter === 'en_attente' ? 'bg-amber-500 text-white' : 'bg-white text-amber-700 hover:bg-amber-50 border border-amber-200'
          }`}
        >
          En attente ({complaints.filter(c => c.status === 'en_attente').length})
        </button>

        <button
          onClick={() => setStatusFilter('resolue')}
          className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all ${
            statusFilter === 'resolue' ? 'bg-emerald-600 text-white' : 'bg-white text-emerald-700 hover:bg-emerald-50 border border-emerald-200'
          }`}
        >
          Résolues ({complaints.filter(c => c.status === 'resolue').length})
        </button>
      </div>

      {/* Complaints List */}
      <div className="bg-white rounded-3xl border border-slate-200/80 shadow-xs overflow-hidden">
        {loading ? (
          <div className="py-12 text-center text-xs text-slate-400 animate-pulse">
            Chargement des tickets de réclamation...
          </div>
        ) : filteredComplaints.length === 0 ? (
          <div className="py-16 text-center space-y-2">
            <MessageSquare className="w-10 h-10 text-slate-300 mx-auto" />
            <p className="text-xs font-extrabold text-slate-700">Aucune réclamation trouvée</p>
            <p className="text-[11px] text-slate-400">Toutes les réclamations clients et artisans apparaîtront ici.</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs border-collapse">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-200/80 text-slate-400 font-bold uppercase tracking-wider">
                  <th className="p-4">Demandeur</th>
                  <th className="p-4">Sujet & Détails</th>
                  <th className="p-4">Commande</th>
                  <th className="p-4">Statut</th>
                  <th className="p-4 text-right">Action Admin</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filteredComplaints.map((ticket) => {
                  const isResolved = ticket.status === 'resolue'
                  const isPending = ticket.status === 'en_attente'

                  return (
                    <tr key={ticket.id} className="hover:bg-slate-50/60 transition-colors">
                      <td className="p-4">
                        <p className="font-extrabold text-slate-900 flex items-center gap-1.5">
                          <User className="w-3.5 h-3.5 text-slate-400" />
                          {ticket.user?.name || 'Utilisateur'}
                        </p>
                        <p className="text-[10px] text-slate-500 flex items-center gap-1 mt-0.5 font-mono">
                          <Mail className="w-3 h-3 text-slate-400" /> {ticket.user?.email}
                        </p>
                        <span className={`mt-1 inline-block px-2 py-0.2 rounded-full text-[9px] font-bold uppercase ${
                          ticket.user?.role === 'artisan' ? 'bg-orange-100 text-orange-800' : 'bg-blue-100 text-blue-800'
                        }`}>
                          {ticket.user?.role}
                        </span>
                      </td>

                      <td className="p-4 max-w-xs">
                        <p className="font-extrabold text-slate-900">{ticket.subject}</p>
                        <p className="text-[11px] text-slate-600 line-clamp-2 mt-0.5">{ticket.description}</p>
                        {ticket.admin_response && (
                          <div className="mt-2 p-2 bg-emerald-50 rounded-lg text-[10px] text-emerald-800 border border-emerald-100">
                            <strong>Réponse Admin:</strong> "{ticket.admin_response}"
                          </div>
                        )}
                      </td>

                      <td className="p-4">
                        {ticket.order ? (
                          <p className="font-semibold text-slate-800 flex items-center gap-1 text-[11px]">
                            <ShoppingBag className="w-3 h-3 text-slate-400" />
                            #{ticket.order.order_ref || ticket.order.id}
                          </p>
                        ) : (
                          <span className="text-[10px] text-slate-400 italic">Non spécifié</span>
                        )}
                      </td>

                      <td className="p-4">
                        <span className={`px-2.5 py-1 rounded-full text-[10px] font-bold uppercase inline-flex items-center gap-1 ${
                          isResolved ? 'bg-emerald-100 text-emerald-800 border border-emerald-200' :
                          isPending ? 'bg-amber-100 text-amber-800 border border-amber-200' : 'bg-blue-100 text-blue-800 border border-blue-200'
                        }`}>
                          {isResolved ? <CheckCircle2 className="w-3 h-3 text-emerald-600" /> : <Clock className="w-3 h-3" />}
                          {ticket.status === 'en_attente' ? 'En attente' : ticket.status === 'en_cours' ? 'En cours' : ticket.status === 'resolue' ? 'Résolue' : 'Fermée'}
                        </span>
                      </td>

                      <td className="p-4 text-right">
                        <div className="flex items-center justify-end gap-2">
                          {FEATURE_FLAGS.V2_ORDER_CHAT && (ticket.order?.id || ticket.order_id) && (
                            <button
                              type="button"
                              onClick={() => {
                                const ordId = ticket.order?.id || ticket.order_id
                                setUnreadByOrder((prev) => ({ ...prev, [ordId]: 0 }))
                                setChatTicket(ticket)
                              }}
                              className="px-3 py-1.5 rounded-xl bg-slate-900 hover:bg-slate-800 text-white font-bold text-xs shadow-xs transition-colors flex items-center gap-1.5"
                            >
                              <MessageSquare className="w-3.5 h-3.5 text-orange-400" />
                              <span>Chat Litige</span>
                              {(unreadByOrder[ticket.order?.id || ticket.order_id] || 0) > 0 && (
                                <span className="px-1.5 py-0.2 rounded-full bg-orange-500 text-white text-[10px]">
                                  {unreadByOrder[ticket.order?.id || ticket.order_id]}
                                </span>
                              )}
                            </button>
                          )}
                          <button
                            onClick={() => handleOpenReplyModal(ticket)}
                            className="px-3 py-1.5 rounded-xl bg-orange-500 hover:bg-orange-600 text-white font-bold text-xs shadow-xs transition-colors flex items-center gap-1.5"
                          >
                            <Send className="w-3.5 h-3.5" />
                            {ticket.admin_response ? 'Modifier réponse' : 'Répondre'}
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

      {/* Reply Modal */}
      {selectedTicket && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-xs z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl max-w-lg w-full p-6 space-y-4 shadow-2xl text-left animate-in fade-in zoom-in duration-150">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <div>
                <h2 className="text-lg font-black text-slate-900">Répondre à la Réclamation #{selectedTicket.id}</h2>
                <p className="text-xs text-slate-500">Auteur : {selectedTicket.user?.name} ({selectedTicket.user?.email})</p>
              </div>
              <button onClick={() => setSelectedTicket(null)} className="p-1.5 text-slate-400 hover:text-slate-600 rounded-lg" aria-label="Fermer">
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-3 bg-slate-50 rounded-2xl space-y-1">
              <p className="text-xs font-bold text-slate-800">Sujet : {selectedTicket.subject}</p>
              <p className="text-xs text-slate-600 italic">"{selectedTicket.description}"</p>
            </div>

            <form onSubmit={handleSendReply} className="space-y-4">
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">Nouveau statut du ticket *</label>
                <select
                  value={replyStatus}
                  onChange={(e) => setReplyStatus(e.target.value)}
                  className="w-full px-3 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs focus:bg-white focus:outline-none"
                >
                  <option value="resolue">Résolue (Solution apportée)</option>
                  <option value="en_cours">En cours de traitement</option>
                  <option value="fermee">Fermée (Classée sans suite)</option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">Message de réponse de l'Administrateur *</label>
                <textarea
                  required
                  rows={4}
                  value={adminReply}
                  onChange={(e) => setAdminReply(e.target.value)}
                  placeholder="Rédigez la réponse officielle destinée à l'utilisateur..."
                  className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs focus:bg-white focus:outline-none focus:ring-2 focus:ring-orange-500/20 resize-none"
                />
              </div>

              <div className="flex items-center justify-end gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => setSelectedTicket(null)}
                  className="px-4 py-2 rounded-xl text-xs font-bold text-slate-600 hover:bg-slate-100"
                >
                  Annuler
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className="px-4 py-2 bg-orange-500 hover:bg-orange-600 text-white text-xs font-bold rounded-xl shadow-sm transition-all flex items-center gap-1.5 disabled:opacity-50"
                >
                  <ShieldCheck className="w-4 h-4" />
                  {submitting ? 'Enregistrement...' : 'Envoyer la réponse'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modal Chat Arbitrage Support / Litige */}
      {chatTicket && (chatTicket.order?.id || chatTicket.order_id) && (
        <div
          className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4"
          onClick={() => setChatTicket(null)}
        >
          <div className="max-w-xl w-full" onClick={(e) => e.stopPropagation()}>
            <OrderChatPanel
              orderId={chatTicket.order?.id || chatTicket.order_id}
              orderRef={chatTicket.order?.order_ref || `GR-${chatTicket.order?.id || chatTicket.order_id}`}
              currentUser={user}
              title={`Arbitrage Support — Réclamation #${chatTicket.id}`}
              onUnreadCountChange={(ordId, count) =>
                setUnreadByOrder((prev) => ({ ...prev, [ordId]: count }))
              }
              onClose={() => setChatTicket(null)}
            />
          </div>
        </div>
      )}

    </div>
  )
}
