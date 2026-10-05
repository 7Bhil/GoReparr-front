import { useState, useEffect } from 'react'
import { 
  Radio, 
  MapPin, 
  Wrench, 
  CheckCircle2, 
  Phone, 
  Clock, 
  Search, 
  Zap, 
  AlertCircle
} from 'lucide-react'
import { api } from '@/services/api'

export default function ArtisanRequests() {
  const [filterCategory, setFilterCategory] = useState('all')
  const [searchQuery, setSearchQuery] = useState('')
  const [orders, setOrders] = useState([])
  const [loading, setLoading] = useState(true)
  const [updatingId, setUpdatingId] = useState(null)
  const [actionFeedback, setActionFeedback] = useState(null)

  const fetchOrders = async () => {
    setLoading(true)
    try {
      const res = await api.get('/orders')
      const list = Array.isArray(res) ? res : (res.orders || res.data || [])
      setOrders(list)
    } catch (err) {
      console.warn('[ArtisanRequests] Error loading orders:', err.message)
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    fetchOrders()
  }, [])

  const handleUpdateStatus = async (orderId, newStatus) => {
    setUpdatingId(orderId)
    setActionFeedback(null)
    try {
      await api.patch(`/orders/${orderId}/status`, { status: newStatus })
      setActionFeedback({
        type: 'success',
        message: newStatus === 'en_cours' 
          ? 'Mission acceptée avec succès ! Vous êtes assigné à ce dépannage.' 
          : 'Mission marquée comme terminée. Le client a été invité à solder le paiement.'
      })
      await fetchOrders()
    } catch (err) {
      console.error('Error updating order status:', err)
      const errorMsg = err.response?.data?.message || err.message || 'Impossible d\'accepter cette mission.'
      setActionFeedback({
        type: 'error',
        message: errorMsg.includes('déjà été acceptée') 
          ? 'Cette mission vient d\'être prise en charge par un autre artisan.'
          : errorMsg
      })
      await fetchOrders()
    } finally {
      setUpdatingId(null)
      setTimeout(() => setActionFeedback(null), 6000)
    }
  }

  const filteredOrders = orders.filter(req => {
    const serviceName = req.service_name || req.domain || ''
    const location = req.location?.city || req.location?.neighborhood || req.city || ''
    const matchesSearch = serviceName.toLowerCase().includes(searchQuery.toLowerCase()) || 
                          location.toLowerCase().includes(searchQuery.toLowerCase())
    return matchesSearch
  })

  return (
    <div className="space-y-8 text-left">
      
      {/* Page Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-black text-slate-900 tracking-tight flex items-center gap-2">
            <Radio className="w-6 h-6 text-orange-500 animate-pulse" /> Missions en Direct
          </h1>
          <p className="text-sm text-slate-600 font-medium">
            Acceptez des dépannages d'urgence à proximité et gérez vos interventions en temps réel.
          </p>
        </div>
      </div>

      {/* Action feedback toast / alert */}
      {actionFeedback && (
        <div className={`p-4 rounded-2xl flex items-center gap-3 text-xs font-bold animate-in fade-in duration-200 ${
          actionFeedback.type === 'success' 
            ? 'bg-emerald-50 text-emerald-800 border border-emerald-200' 
            : 'bg-red-50 text-red-800 border border-red-200'
        }`}>
          {actionFeedback.type === 'success' ? (
            <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0" />
          ) : (
            <AlertCircle className="w-5 h-5 text-red-600 shrink-0" />
          )}
          <span>{actionFeedback.message}</span>
        </div>
      )}

      {/* Search & Filters */}
      <div className="bg-white p-4 rounded-2xl border border-slate-200/90 shadow-sm flex flex-col sm:flex-row items-center gap-4">
        {/* Search */}
        <div className="relative flex-1 w-full">
          <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-3" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Rechercher par quartier ou type de panne..."
            className="w-full pl-10 pr-4 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-semibold focus:outline-none focus:ring-2 focus:ring-orange-500/20 focus:border-orange-500"
          />
        </div>
      </div>

      {/* Requests Cards List */}
      <div className="space-y-4">
        {loading ? (
          <div className="py-12 text-center text-xs text-slate-400 animate-pulse">
            Recherche des demandes de dépannage à proximité...
          </div>
        ) : filteredOrders.length === 0 ? (
          <div className="py-16 text-center border border-dashed border-slate-200 rounded-3xl space-y-2">
            <Radio className="w-10 h-10 text-slate-300 mx-auto" />
            <p className="text-xs font-black text-slate-700">Aucune demande d'intervention disponible</p>
            <p className="text-[11px] text-slate-400">Restez en ligne, les nouvelles demandes du secteur apparaîtront ici.</p>
          </div>
        ) : (
          filteredOrders.map((req) => (
            <div key={req.id} className="bg-white rounded-3xl p-6 border border-slate-200/90 shadow-sm hover:shadow-md transition-all space-y-4">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-slate-100">
                <div className="flex items-center gap-3">
                  <div className="w-11 h-11 rounded-2xl bg-orange-100 text-orange-600 flex items-center justify-center font-extrabold shrink-0">
                    <Wrench className="w-5 h-5" />
                  </div>
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="text-xs font-mono font-bold text-slate-400">#{req.order_ref || req.id}</span>
                      {String(req.urgency).toLowerCase() === 'urgent' && (
                        <span className="px-2.5 py-0.5 rounded-full bg-red-100 text-red-700 text-[10px] font-extrabold flex items-center gap-1">
                          <Zap className="w-3 h-3 fill-red-500" /> Dépannage Urgent
                        </span>
                      )}
                    </div>
                    <h3 className="text-base font-black text-slate-900 mt-0.5">{req.service_name || req.domain}</h3>
                  </div>
                </div>

                <div className="sm:text-right">
                  <span className="text-lg font-black text-slate-900 block">
                    {req.price ? `${Number(req.price).toLocaleString('fr-FR')} FCFA` : 'Sur Devis'}
                  </span>
                  <span className={`text-[10px] font-extrabold px-2.5 py-0.5 rounded-full inline-block mt-0.5 ${
                    req.status === 'terminee' || req.status === 'termine' ? 'bg-emerald-100 text-emerald-800' :
                    req.status === 'en_cours' ? 'bg-amber-100 text-amber-800' : 'bg-blue-100 text-blue-800'
                  }`}>
                    {req.status === 'en_attente' ? 'En attente' : req.status === 'en_cours' ? 'En cours' : req.status}
                  </span>
                </div>
              </div>

              {/* Details & Location */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                <div className="space-y-1">
                  <p className="text-slate-500 flex items-center gap-1.5 font-medium">
                    <MapPin className="w-3.5 h-3.5 text-orange-500 shrink-0" />
                    <strong>Localisation:</strong> {req.location?.city || req.city || 'Porto-Novo'} {req.location?.neighborhood ? `(${req.location.neighborhood})` : ''}
                  </p>
                  <p className="text-slate-500 flex items-center gap-1.5 font-medium">
                    <Phone className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                    <strong>Contact Client:</strong> {req.client?.phone || req.phone || 'Disponible après acceptation'}
                  </p>
                </div>

                <div className="space-y-1">
                  <p className="text-slate-500 flex items-center gap-1.5 font-medium">
                    <Clock className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                    <strong>Date création:</strong> {req.created_at ? new Date(req.created_at).toLocaleString('fr-FR') : 'Récent'}
                  </p>
                </div>
              </div>

              {req.description && (
                <div className="p-3 rounded-xl bg-slate-50 text-xs text-slate-700 font-medium">
                  "{req.description}"
                </div>
              )}

              {/* Actions */}
              <div className="pt-2 flex items-center justify-end gap-3 border-t border-slate-100">
                {req.status === 'en_attente' && (
                  <button
                    onClick={() => handleUpdateStatus(req.id, 'en_cours')}
                    disabled={updatingId === req.id}
                    className="px-4 py-2.5 rounded-xl bg-orange-500 hover:bg-orange-600 text-white font-extrabold text-xs shadow-md transition-all flex items-center gap-1.5"
                  >
                    <CheckCircle2 className="w-4 h-4" /> Accepter la Mission
                  </button>
                )}

                {req.status === 'en_cours' && (
                  <button
                    onClick={() => handleUpdateStatus(req.id, 'terminee')}
                    disabled={updatingId === req.id}
                    className="px-4 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-extrabold text-xs shadow-md transition-all flex items-center gap-1.5"
                  >
                    <CheckCircle2 className="w-4 h-4" /> Marquer comme Terminé
                  </button>
                )}

                {(req.status === 'terminee' || req.status === 'termine') && (
                  <span className="text-xs font-bold text-emerald-600 flex items-center gap-1">
                    <CheckCircle2 className="w-4 h-4" /> Mission terminée & payée
                  </span>
                )}
              </div>
            </div>
          ))
        )}
      </div>

    </div>
  )
}
