import { useState, useEffect } from 'react'
import { 
  Search, 
  MapPin, 
  XCircle, 
  Wrench,
  Eye,
  Calendar,
  Clock,
  Zap,
  Navigation,
  ExternalLink,
  Phone,
  MessageSquare,
  Image as ImageIcon,
  User,
  UserCheck,
  CheckCircle2,
  AlertCircle,
  CreditCard,
  DollarSign,
  X,
  Loader2,
  ChevronRight
} from 'lucide-react'
import { api } from '@/services/api'
import { resolveOrderCommission, formatCommissionRateLabel, formatNetRateLabel } from '@/utils/commission'

export default function AdminOrders() {
  const [selectedTab, setSelectedTab] = useState('all')
  const [searchQuery, setSearchQuery] = useState('')
  const [selectedOrder, setSelectedOrder] = useState(null)
  const [zoomedPhotoUrl, setZoomedPhotoUrl] = useState(null)
  const [orders, setOrders] = useState([])
  const [loading, setLoading] = useState(true)
  const [loadError, setLoadError] = useState('')

  // Assignment Modal State
  const [assigningOrder, setAssigningOrder] = useState(null)
  const [availableArtisans, setAvailableArtisans] = useState([])
  const [loadingArtisans, setLoadingArtisans] = useState(false)
  const [selectedArtisanId, setSelectedArtisanId] = useState('')
  const [isSubmittingAssign, setIsSubmittingAssign] = useState(false)
  const [assignmentSuccessMsg, setAssignmentSuccessMsg] = useState('')
  const [assignmentErrorMsg, setAssignmentErrorMsg] = useState('')

  useEffect(() => {
    let isMounted = true
    setLoadError('')
    api.get('/admin/orders')
      .then((data) => {
        if (!isMounted) return
        const orderList = Array.isArray(data) ? data : data?.data || []
        setOrders(Array.isArray(orderList) ? orderList : [])
      })
      .catch((err) => {
        if (!isMounted) return
        setLoadError(err?.message || 'Impossible de charger les commandes.')
        console.warn('[AdminOrders] Failed to load real orders:', err.message)
      })
      .finally(() => {
        if (isMounted) setLoading(false)
      })

    return () => { isMounted = false }
  }, [])

  // Open modal to assign or reassign artisan
  const handleOpenAssignModal = async (order) => {
    setAssigningOrder(order)
    setSelectedArtisanId(order.artisan?.id ? String(order.artisan.id) : '')
    setAssignmentSuccessMsg('')
    setAssignmentErrorMsg('')
    setLoadingArtisans(true)

    try {
      // First try to fetch matching artisans for this domain and city
      const queryParams = new URLSearchParams()
      if (order.domain) queryParams.append('domain', order.domain)
      if (order.city) queryParams.append('city', order.city)

      let res = await api.get(`/available-artisans?${queryParams.toString()}`).catch(() => null)
      let list = res?.data || []

      // If no artisans match the exact city/domain filter, fallback to all approved artisans
      if (!list || list.length === 0) {
        const fallbackRes = await api.get('/admin/artisans?status=approved&per_page=100').catch(() => null)
        list = fallbackRes?.data || []
      }

      setAvailableArtisans(list)
    } catch (err) {
      console.error('[AdminOrders] Failed to fetch artisans for assignment:', err)
      setAssignmentErrorMsg('Erreur lors du chargement des artisans disponibles.')
    } finally {
      setLoadingArtisans(false)
    }
  }

  // Submit artisan assignment / reassignment
  const handleConfirmAssignment = async (e) => {
    e.preventDefault()
    if (!assigningOrder || !selectedArtisanId) return

    setIsSubmittingAssign(true)
    setAssignmentErrorMsg('')
    setAssignmentSuccessMsg('')

    try {
      const response = await api.post(`/admin/orders/${assigningOrder.id}/reassign`, {
        artisan_id: parseInt(selectedArtisanId, 10)
      })

      const updatedOrder = response.data || response

      // Update in local state
      setOrders(prev => prev.map(o => o.id === assigningOrder.id ? { ...o, ...updatedOrder, status: updatedOrder.status || 'assigne' } : o))
      
      if (selectedOrder && selectedOrder.id === assigningOrder.id) {
        setSelectedOrder(prev => ({ ...prev, ...updatedOrder, status: updatedOrder.status || 'assigne' }))
      }

      setAssignmentSuccessMsg(`Artisan assigné avec succès à la commande #${assigningOrder.order_ref || assigningOrder.id} !`)
      setTimeout(() => {
        setAssigningOrder(null)
        setAssignmentSuccessMsg('')
      }, 1200)
    } catch (err) {
      setAssignmentErrorMsg(err.message || 'Impossible d\'assigner cet artisan.')
    } finally {
      setIsSubmittingAssign(false)
    }
  }

  const tabMatches = (order, tab) => {
    if (tab === 'all') return true
    const status = String(order?.status || 'en_attente').toLowerCase()
    if (tab === 'en_cours') return ['en_cours', 'assigne', 'en_route', 'sur_place'].includes(status)
    if (tab === 'terminee') return ['terminee', 'termine', 'cloturee'].includes(status)
    return status === tab
  }

  const filteredOrders = orders.filter(o => {
    const matchesTab = tabMatches(o, selectedTab)
    const ref = o.order_ref || `GR-${o.id}`
    const clientName = o.client?.name || ''
    const artisanName = o.artisan?.user?.name || ''

    const matchesSearch = ref.toLowerCase().includes(searchQuery.toLowerCase()) || 
                          clientName.toLowerCase().includes(searchQuery.toLowerCase()) ||
                          artisanName.toLowerCase().includes(searchQuery.toLowerCase())
    return matchesTab && matchesSearch
  })

  return (
    <div className="space-y-6 text-left">
      
      {/* Title */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-black text-slate-900 tracking-tight">Gestion Centralisée des Commandes</h1>
          <p className="text-xs text-slate-500 mt-1">Supervisez, réassignez ou annulez les interventions sur tout le territoire.</p>
        </div>

        {/* Search */}
        <div className="flex items-center gap-3">
          <div className="relative w-full sm:w-64">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-3" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Rechercher #GR, client..."
              className="w-full pl-9 pr-4 py-2 bg-white border border-slate-200 rounded-xl text-xs focus:outline-none focus:ring-2 focus:ring-orange-500/20"
            />
          </div>
        </div>
      </div>

      {/* Filter Tabs */}
      <div className="flex items-center gap-2 border-b border-slate-200 pb-3 overflow-x-auto">
        {[
          { id: 'all', label: `Toutes les commandes (${orders.length})` },
          { id: 'en_attente', label: `En attente (${orders.filter(o => o.status === 'en_attente').length})` },
          { id: 'en_cours', label: `En cours (${orders.filter(o => tabMatches(o, 'en_cours')).length})` },
          { id: 'terminee', label: `Terminées (${orders.filter(o => tabMatches(o, 'terminee')).length})` },
        ].map(tab => (
          <button
            key={tab.id}
            onClick={() => setSelectedTab(tab.id)}
            className={`px-4 py-2 rounded-xl text-xs font-bold transition-all shrink-0 flex items-center gap-2 ${
              selectedTab === tab.id 
                ? 'bg-slate-900 text-white shadow' 
                : 'bg-white border border-slate-200 text-slate-600 hover:bg-slate-50'
            }`}
          >
            <span>{tab.label}</span>
          </button>
        ))}
      </div>

      {/* Orders Table Card */}
      <div className="bg-white rounded-3xl border border-slate-200/80 shadow-xs overflow-hidden">
        {loading ? (
          <div className="py-12 text-center text-xs text-slate-400 animate-pulse">
            Chargement des commandes réelles de la base de données...
          </div>
        ) : loadError ? (
          <div className="py-16 px-4 text-center space-y-2">
            <AlertCircle className="w-10 h-10 text-rose-400 mx-auto" />
            <p className="text-xs font-extrabold text-rose-700">Impossible de charger les commandes</p>
            <p className="text-[11px] text-slate-500 break-words">{loadError}</p>
          </div>
        ) : filteredOrders.length === 0 ? (
          <div className="py-16 text-center space-y-2">
            <Wrench className="w-10 h-10 text-slate-300 mx-auto" />
            <p className="text-xs font-extrabold text-slate-700">Aucune commande trouvée</p>
            <p className="text-[11px] text-slate-400">Toutes les nouvelles interventions clients s'afficheront ici en temps réel.</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs border-collapse">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-200/80 text-slate-400 font-bold uppercase tracking-wider">
                  <th className="p-4">Réf & Date</th>
                  <th className="p-4">Client</th>
                  <th className="p-4">Artisan Assigné</th>
                  <th className="p-4">Prestation</th>
                  <th className="p-4">Montant</th>
                  <th className="p-4">Statut</th>
                  <th className="p-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filteredOrders.map(order => {
                  const ref = order.order_ref || `GR-${order.id}`
                  const clientName = order.client?.name || 'Client GoRéparr'
                  const clientPhone = order.client?.phone || 'N/A'
                  const artisanName = order.artisan?.user?.name || order.artisan?.workshop_name || 'Non assigné'
                  const rawPrice = order.financials?.price ?? order.price ?? 0
                  const priceFormatted = Number(rawPrice) > 0 ? `${Number(rawPrice).toLocaleString('fr-FR')} FCFA` : 'Sur devis'
                  
                  return (
                    <tr key={order.id} className="hover:bg-slate-50/60 transition-colors">
                      <td className="p-4">
                        <span className="font-mono font-black text-slate-900 block">{ref}</span>
                        <span className="text-[10px] text-slate-400 font-medium">{order.scheduled_date || order.created_at || 'Aujourd\'hui'}</span>
                      </td>
                      <td className="p-4">
                        <p className="font-bold text-slate-900">{clientName}</p>
                        <p className="text-[10px] text-slate-400">{clientPhone}</p>
                      </td>
                      <td className="p-4">
                        <p className="font-bold text-slate-800">{artisanName}</p>
                        <p className="text-[10px] text-slate-400 flex items-center gap-1">
                          <MapPin className="w-3 h-3 text-orange-500" /> {order.city || 'Porto-Novo'} {order.neighborhood ? `(${order.neighborhood})` : ''}
                        </p>
                      </td>
                      <td className="p-4">
                        <p className="font-semibold text-slate-800">{order.service_name || order.description || 'Intervention'}</p>
                        <span className="text-[10px] text-slate-400 block uppercase font-bold">{order.domain}</span>
                      </td>
                      <td className="p-4">
                        <span className="font-black text-slate-900">{priceFormatted}</span>
                      </td>
                      <td className="p-4">
                        <span className={`px-2.5 py-1 rounded-full text-[10px] font-bold ${
                          ['en_cours', 'assigne', 'en_route', 'sur_place'].includes(order.status) ? 'bg-amber-100 text-amber-800 border border-amber-200' :
                          order.status === 'en_attente' ? 'bg-red-100 text-red-700 border border-red-200' :
                          order.status === 'annulee' ? 'bg-rose-100 text-rose-700 border border-rose-200' :
                          'bg-emerald-100 text-emerald-800 border border-emerald-200'
                        }`}>
                          {order.status === 'assigne' ? 'Assignée' :
                           order.status === 'en_route' ? 'En route' :
                           order.status === 'sur_place' ? 'Sur place' :
                           order.status === 'en_cours' ? 'En cours' :
                           order.status === 'en_attente' ? 'Non assigné' :
                           order.status === 'annulee' ? 'Annulée' :
                           order.status === 'cloturee' ? 'Clôturée' : 'Terminée'}
                        </span>
                      </td>
                      <td className="p-4 text-right">
                        <div className="flex items-center justify-end gap-1.5">
                          <button
                            onClick={() => handleOpenAssignModal(order)}
                            title={order.artisan ? "Réassigner un autre artisan" : "Assigner manuellement un artisan"}
                            className="px-2.5 py-1.5 rounded-xl bg-orange-50 hover:bg-orange-100 text-orange-700 border border-orange-200 font-bold transition-all inline-flex items-center gap-1.5 text-xs shadow-2xs"
                          >
                            <UserCheck className="w-3.5 h-3.5 text-orange-600" />
                            <span>{order.artisan ? 'Réassigner' : 'Assigner'}</span>
                          </button>
                          <button
                            onClick={() => setSelectedOrder(order)}
                            className="p-1.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold transition-colors inline-flex items-center gap-1"
                            title="Inspecter la commande"
                          >
                            <Eye className="w-3.5 h-3.5" />
                            <span className="hidden sm:inline">Inspecter</span>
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

      {/* Inspect Order Modal - Detailed view aligned with artisan perspective */}
      {selectedOrder && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm z-50 flex items-center justify-center p-4 overflow-y-auto">
          <div className="bg-white rounded-3xl max-w-2xl w-full p-6 sm:p-8 space-y-6 shadow-2xl animate-in fade-in zoom-in-95 duration-200 my-8">
            <div className="flex items-center justify-between border-b border-slate-100 pb-4">
              <div>
                <div className="flex items-center gap-2">
                  <span className="text-xs font-mono font-bold text-orange-600">Commande #{selectedOrder.order_ref || selectedOrder.id}</span>
                  {String(selectedOrder.urgency).toLowerCase() === 'urgent' ? (
                    <span className="px-2.5 py-0.5 rounded-full bg-red-100 text-red-700 text-[10px] font-extrabold flex items-center gap-1">
                      <Zap className="w-3 h-3 fill-red-500" /> Urgence (&lt; 30 min)
                    </span>
                  ) : (
                    <span className="px-2.5 py-0.5 rounded-full bg-slate-100 text-slate-700 text-[10px] font-bold flex items-center gap-1">
                      <Calendar className="w-3 h-3" /> Rendez-vous Programmé
                    </span>
                  )}
                </div>
                <h3 className="text-xl font-black text-slate-900 mt-1">
                  {selectedOrder.service_name || selectedOrder.domain || 'Intervention de dépannage'}
                </h3>
              </div>
              <button onClick={() => setSelectedOrder(null)} className="p-1.5 text-slate-400 hover:text-slate-900 rounded-xl hover:bg-slate-100 transition-colors">
                <X className="w-6 h-6" />
              </button>
            </div>

            {/* Description & Photo Section */}
            {(selectedOrder.description || selectedOrder.photo_url) && (
              <div className="p-4 rounded-2xl bg-amber-50/60 border border-amber-200/80 space-y-3 text-xs">
                {selectedOrder.description && (
                  <div>
                    <span className="text-[10px] font-extrabold uppercase tracking-wider text-amber-800 block mb-1">
                      Description du problème par le client
                    </span>
                    <p className="text-slate-800 font-medium leading-relaxed bg-white p-3 rounded-xl border border-amber-200/60">
                      "{selectedOrder.description}"
                    </p>
                  </div>
                )}

                {selectedOrder.photo_url && (
                  <div>
                    <span className="text-[10px] font-extrabold uppercase tracking-wider text-amber-800 block mb-1.5">
                      Photo de la panne transmise
                    </span>
                    <div 
                      onClick={() => setZoomedPhotoUrl(selectedOrder.photo_url)}
                      className="inline-flex items-center gap-2.5 p-2 bg-white rounded-xl border border-amber-200 cursor-pointer hover:bg-amber-100/50 transition-all group"
                    >
                      <img 
                        src={selectedOrder.photo_url} 
                        alt="Panne" 
                        className="w-14 h-14 object-cover rounded-lg border border-slate-200 shadow-2xs group-hover:scale-105 transition-transform" 
                      />
                      <div className="text-left">
                        <span className="text-xs font-bold text-slate-800 flex items-center gap-1">
                          <ImageIcon className="w-3.5 h-3.5 text-orange-500" /> Agrandir la photo
                        </span>
                        <span className="text-[10px] text-slate-400 block">Cliquer pour zoomer en plein écran</span>
                      </div>
                    </div>
                  </div>
                )}
              </div>
            )}

            {/* Location & Scheduling Grid */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
              {/* Left Column: Location & Google Maps */}
              <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200 space-y-3">
                <div className="flex items-start gap-2.5">
                  <MapPin className="w-4 h-4 text-orange-500 shrink-0 mt-0.5" />
                  <div>
                    <span className="text-[10px] font-extrabold uppercase tracking-wider text-slate-400 block">
                      Lieu d'intervention
                    </span>
                    <p className="font-extrabold text-slate-900 text-sm">
                      {selectedOrder.location?.city || selectedOrder.city || 'Porto-Novo'} 
                      {(selectedOrder.location?.neighborhood || selectedOrder.neighborhood) ? ` • ${selectedOrder.location?.neighborhood || selectedOrder.neighborhood}` : ''}
                    </p>
                    <p className="text-slate-700 font-semibold mt-0.5 leading-relaxed">
                      {selectedOrder.location?.full_address || selectedOrder.full_address || 'Adresse non spécifiée'}
                    </p>
                    {(selectedOrder.location?.latitude || selectedOrder.latitude) && (
                      <span className="inline-flex items-center gap-1 mt-1 text-[10px] font-bold text-emerald-700 bg-emerald-100/80 px-2 py-0.5 rounded-md">
                        <Navigation className="w-3 h-3" /> Coordonnées GPS disponibles
                      </span>
                    )}
                  </div>
                </div>

                {/* Google Maps Action */}
                <div className="pt-1">
                  <a
                    href={
                      (selectedOrder.location?.latitude || selectedOrder.latitude)
                        ? `https://www.google.com/maps/dir/?api=1&destination=${selectedOrder.location?.latitude || selectedOrder.latitude},${selectedOrder.location?.longitude || selectedOrder.longitude}`
                        : `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(`${selectedOrder.location?.full_address || selectedOrder.full_address || ''}, ${selectedOrder.location?.city || selectedOrder.city || 'Bénin'}`)}`
                    }
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl bg-[#0E3864] hover:bg-slate-800 text-white font-extrabold text-xs shadow-xs transition-all w-full justify-center"
                  >
                    <Navigation className="w-3.5 h-3.5 text-orange-400" />
                    <span>Ouvrir sur Google Maps</span>
                    <ExternalLink className="w-3 h-3 opacity-80" />
                  </a>
                </div>
              </div>

              {/* Right Column: Date, Slot & Status */}
              <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200 space-y-3">
                <div className="flex items-start gap-2.5">
                  <Calendar className="w-4 h-4 text-orange-500 shrink-0 mt-0.5" />
                  <div>
                    <span className="text-[10px] font-extrabold uppercase tracking-wider text-slate-400 block">
                      Programmation
                    </span>
                    <p className="font-extrabold text-slate-900 text-sm">
                      {selectedOrder.schedule?.date || selectedOrder.scheduled_date || 'Aujourd\'hui'}
                    </p>
                    <p className="text-orange-600 font-extrabold mt-0.5 flex items-center gap-1">
                      <Clock className="w-3.5 h-3.5" /> Créneau : {selectedOrder.schedule?.time_slot || selectedOrder.time_slot || 'Dès que possible'}
                    </p>
                  </div>
                </div>

                <div className="pt-1 border-t border-slate-200/80">
                  <span className="text-[10px] font-extrabold uppercase tracking-wider text-slate-400 block mb-1">
                    Statut actuel
                  </span>
                  <span className={`px-2.5 py-1 rounded-full text-xs font-bold inline-block ${
                    ['en_cours', 'assigne', 'en_route', 'sur_place'].includes(selectedOrder.status) ? 'bg-amber-100 text-amber-800 border border-amber-200' :
                    selectedOrder.status === 'en_attente' ? 'bg-red-100 text-red-700 border border-red-200' :
                    selectedOrder.status === 'annulee' ? 'bg-rose-100 text-rose-700 border border-rose-200' :
                    'bg-emerald-100 text-emerald-800 border border-emerald-200'
                  }`}>
                    {selectedOrder.status === 'assigne' ? 'Artisan assigné' :
                     selectedOrder.status === 'en_route' ? 'Artisan en route' :
                     selectedOrder.status === 'sur_place' ? 'Intervention sur place' :
                     selectedOrder.status === 'en_cours' ? 'Intervention en cours' :
                     selectedOrder.status === 'en_attente' ? 'En attente d\'artisan' :
                     selectedOrder.status === 'annulee' ? 'Commande annulée' :
                     selectedOrder.status === 'cloturee' ? 'Mission clôturée' : 'Mission terminée'}
                  </span>
                </div>
              </div>
            </div>

            {/* Parties : Client & Artisan contacts */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
              {/* Client Info */}
              <div className="p-4 rounded-2xl bg-white border border-slate-200 space-y-2">
                <span className="text-[10px] font-extrabold uppercase tracking-wider text-slate-400 block">
                  Donneur d'ordre (Client)
                </span>
                <p className="font-bold text-slate-900 text-sm">{selectedOrder.client?.name || 'Client'}</p>
                {selectedOrder.client?.phone ? (
                  <div className="flex flex-wrap items-center gap-2 pt-1">
                    <a
                      href={`tel:${selectedOrder.client.phone}`}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-slate-50 border border-slate-200 hover:bg-slate-100 text-slate-800 font-bold text-xs"
                    >
                      <Phone className="w-3.5 h-3.5 text-emerald-600" />
                      <span>{selectedOrder.client.phone}</span>
                    </a>
                    <a
                      href={`https://wa.me/${selectedOrder.client.phone.replace(/\D/g, '')}?text=${encodeURIComponent(`Bonjour ${selectedOrder.client.name}, assistance GoRéparr concernant votre commande #${selectedOrder.order_ref || selectedOrder.id}.`)}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-emerald-500 hover:bg-emerald-600 text-white font-bold text-xs shadow-2xs"
                    >
                      <MessageSquare className="w-3.5 h-3.5" /> WhatsApp
                    </a>
                  </div>
                ) : (
                  <span className="text-slate-400">Numéro non renseigné</span>
                )}
              </div>

              {/* Artisan Info */}
              <div className="p-4 rounded-2xl bg-white border border-slate-200 space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-[10px] font-extrabold uppercase tracking-wider text-slate-400 block">
                    Prestataire (Artisan assigné)
                  </span>
                  <button
                    onClick={() => handleOpenAssignModal(selectedOrder)}
                    className="inline-flex items-center gap-1 text-[11px] font-bold text-orange-600 hover:text-orange-700 bg-orange-50 hover:bg-orange-100 px-2 py-0.5 rounded-lg border border-orange-200 transition-colors"
                  >
                    <UserCheck className="w-3 h-3" />
                    <span>{selectedOrder.artisan ? 'Changer d\'artisan' : 'Assigner maintenant'}</span>
                  </button>
                </div>
                <p className="font-bold text-slate-900 text-sm">
                  {selectedOrder.artisan?.user?.name || selectedOrder.artisan?.workshop_name || 'Aucun artisan pour l\'instant'}
                </p>
                {selectedOrder.artisan?.user?.phone ? (
                  <div className="flex flex-wrap items-center gap-2 pt-1">
                    <a
                      href={`tel:${selectedOrder.artisan.user.phone}`}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-slate-50 border border-slate-200 hover:bg-slate-100 text-slate-800 font-bold text-xs"
                    >
                      <Phone className="w-3.5 h-3.5 text-emerald-600" />
                      <span>{selectedOrder.artisan.user.phone}</span>
                    </a>
                    <a
                      href={`https://wa.me/${selectedOrder.artisan.user.phone.replace(/\D/g, '')}?text=${encodeURIComponent(`Bonjour, support GoRéparr concernant la mission #${selectedOrder.order_ref || selectedOrder.id}.`)}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-emerald-500 hover:bg-emerald-600 text-white font-bold text-xs shadow-2xs"
                    >
                      <MessageSquare className="w-3.5 h-3.5" /> WhatsApp
                    </a>
                  </div>
                ) : (
                  <div className="flex items-center justify-between pt-1">
                    <span className="text-slate-400 text-xs">En attente d'assignation</span>
                    <button
                      onClick={() => handleOpenAssignModal(selectedOrder)}
                      className="px-3 py-1.5 rounded-xl bg-orange-600 hover:bg-orange-700 text-white font-bold text-xs shadow-2xs inline-flex items-center gap-1"
                    >
                      <UserCheck className="w-3.5 h-3.5" />
                      <span>Assigner un artisan</span>
                    </button>
                  </div>
                )}
              </div>
            </div>

            {/* Financial Breakdown (Server-calculated rate) */}
            {(() => {
              const breakdown = resolveOrderCommission(selectedOrder)
              return (
                <div className="p-4 rounded-2xl bg-slate-900 text-white space-y-3 text-xs">
                  <span className="text-[10px] font-extrabold uppercase tracking-wider text-orange-400 block">
                    Ventilation Financière Officielle
                  </span>
                  <div className="grid grid-cols-3 gap-2 text-center pt-1">
                    <div className="p-2.5 rounded-xl bg-slate-800/80 border border-slate-700">
                      <span className="text-[10px] text-slate-400 block">Prix Client Total</span>
                      <span className="font-extrabold text-white text-sm">
                        {breakdown.price.toLocaleString('fr-FR')} FCFA
                      </span>
                    </div>
                    <div className="p-2.5 rounded-xl bg-slate-800/80 border border-slate-700">
                      <span className="text-[10px] text-orange-400 block">
                        {formatCommissionRateLabel(breakdown.commissionRatePercent, 'GoRéparr')}
                      </span>
                      <span className="font-extrabold text-orange-400 text-sm">
                        {breakdown.commissionAmount !== null
                          ? `${breakdown.commissionAmount.toLocaleString('fr-FR')} FCFA`
                          : 'Calcul serveur'}
                      </span>
                    </div>
                    <div className="p-2.5 rounded-xl bg-slate-800/80 border border-slate-700">
                      <span className="text-[10px] text-emerald-400 block">
                        {formatNetRateLabel(breakdown.netPercent)}
                      </span>
                      <span className="font-extrabold text-emerald-400 text-sm">
                        {breakdown.netAmount !== null
                          ? `${breakdown.netAmount.toLocaleString('fr-FR')} FCFA`
                          : 'Calcul serveur'}
                      </span>
                    </div>
                  </div>

                  {selectedOrder.payment_ref && (
                    <div className="text-[11px] text-slate-400 pt-1 flex items-center justify-between border-t border-slate-800">
                      <span>Réf. Transaction : <span className="font-mono text-white">{selectedOrder.payment_ref}</span></span>
                      <span className="text-emerald-400 font-bold">{selectedOrder.paid_at ? 'Payé' : 'En attente'}</span>
                    </div>
                  )}
                </div>
              )
            })()}

            <div className="flex items-center justify-end gap-3 pt-2">
              <button 
                onClick={() => setSelectedOrder(null)}
                className="px-6 py-2.5 rounded-2xl bg-slate-900 text-white font-extrabold text-xs hover:bg-slate-800 transition-all shadow-sm"
              >
                Fermer l'inspection
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Modal Zoom Photo */}
      {zoomedPhotoUrl && (
        <div 
          onClick={() => setZoomedPhotoUrl(null)}
          className="fixed inset-0 bg-black/85 backdrop-blur-md z-[100] flex items-center justify-center p-4 animate-in fade-in duration-200 cursor-zoom-out"
        >
          <div className="relative max-w-3xl max-h-[90vh] p-2 bg-white/10 rounded-3xl" onClick={(e) => e.stopPropagation()}>
            <img 
              src={zoomedPhotoUrl} 
              alt="Panne zoomée" 
              className="max-h-[80vh] w-auto rounded-2xl object-contain shadow-2xl" 
            />
            <button
              onClick={() => setZoomedPhotoUrl(null)}
              className="absolute -top-3 -right-3 p-2 rounded-full bg-white text-slate-900 shadow-xl hover:bg-slate-100"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>
      )}

      {/* Manual Artisan Assignment Modal */}
      {assigningOrder && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm z-50 flex items-center justify-center p-4 overflow-y-auto">
          <div className="bg-white rounded-3xl max-w-lg w-full p-6 sm:p-7 space-y-5 shadow-2xl animate-in fade-in zoom-in-95 duration-200">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <div>
                <h3 className="text-base font-black text-slate-900 flex items-center gap-2">
                  <UserCheck className="w-5 h-5 text-orange-600" />
                  <span>Assigner manuellement un artisan</span>
                </h3>
                <p className="text-xs text-slate-500 mt-0.5">
                  Commande <span className="font-mono font-bold text-slate-800">#{assigningOrder.order_ref || assigningOrder.id}</span> • {assigningOrder.service_name || 'Intervention'}
                </p>
              </div>
              <button
                onClick={() => setAssigningOrder(null)}
                className="p-1.5 rounded-full hover:bg-slate-100 text-slate-400 hover:text-slate-600 transition-colors"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Order Brief */}
            <div className="p-3.5 rounded-2xl bg-slate-50 border border-slate-200/80 space-y-1.5 text-xs text-slate-600">
              <div className="flex items-center justify-between">
                <span className="font-bold text-slate-800">Domaine & Ville :</span>
                <span className="font-medium capitalize">{assigningOrder.domain} • {assigningOrder.city || 'Non spécifiée'}</span>
              </div>
              <div className="flex items-center justify-between">
                <span className="font-bold text-slate-800">Artisan actuel :</span>
                <span className="font-semibold text-orange-600">
                  {assigningOrder.artisan?.user?.name || assigningOrder.artisan?.workshop_name || 'Aucun (Non assigné)'}
                </span>
              </div>
              <div className="flex items-center justify-between">
                <span className="font-bold text-slate-800">Urgence :</span>
                <span className="font-medium">{assigningOrder.urgency || 'Normal'}</span>
              </div>
            </div>

            {assignmentSuccessMsg && (
              <div className="p-3.5 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs font-bold flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                <span>{assignmentSuccessMsg}</span>
              </div>
            )}

            {assignmentErrorMsg && (
              <div className="p-3.5 rounded-xl bg-red-50 border border-red-200 text-red-700 text-xs font-bold flex items-center gap-2">
                <AlertCircle className="w-4 h-4 text-red-600 shrink-0" />
                <span>{assignmentErrorMsg}</span>
              </div>
            )}

            <form onSubmit={handleConfirmAssignment} className="space-y-4">
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1.5">
                  Sélectionnez l'artisan à affecter :
                </label>

                {loadingArtisans ? (
                  <div className="p-4 rounded-xl border border-slate-200 text-center text-xs text-slate-400 flex items-center justify-center gap-2">
                    <Loader2 className="w-4 h-4 animate-spin text-orange-500" />
                    <span>Chargement des artisans disponibles...</span>
                  </div>
                ) : availableArtisans.length === 0 ? (
                  <div className="p-4 rounded-xl border border-dashed border-slate-300 text-center text-xs text-slate-500 space-y-1">
                    <p className="font-bold text-slate-700">Aucun artisan trouvé</p>
                    <p className="text-[11px] text-slate-400">Aucun artisan disponible ou validé pour ce domaine ou cette région.</p>
                  </div>
                ) : (
                  <div className="space-y-2 max-h-60 overflow-y-auto pr-1">
                    {availableArtisans.map((artisan) => {
                      const name = artisan.user?.name || artisan.workshop_name || `Artisan #${artisan.id}`
                      const isSelected = selectedArtisanId === String(artisan.id)
                      const isCurrent = assigningOrder.artisan?.id === artisan.id

                      return (
                        <label
                          key={artisan.id}
                          className={`flex items-center justify-between p-3 rounded-xl border cursor-pointer transition-all ${
                            isSelected 
                              ? 'border-orange-500 bg-orange-50/50 shadow-xs' 
                              : 'border-slate-200 hover:border-slate-300 bg-white'
                          }`}
                        >
                          <div className="flex items-center gap-3">
                            <input
                              type="radio"
                              name="assigned_artisan"
                              value={artisan.id}
                              checked={isSelected}
                              onChange={(e) => setSelectedArtisanId(e.target.value)}
                              className="w-4 h-4 text-orange-600 focus:ring-orange-500 border-slate-300"
                            />
                            <div>
                              <p className="text-xs font-bold text-slate-900 flex items-center gap-1.5">
                                <span>{name}</span>
                                {isCurrent && (
                                  <span className="text-[10px] font-semibold px-2 py-0.5 rounded-full bg-slate-200 text-slate-700">Actuel</span>
                                )}
                              </p>
                              <p className="text-[11px] text-slate-500">
                                {artisan.trade || artisan.domain} • {artisan.city || 'Bénin'} {artisan.rating ? `• ⭐ ${artisan.rating}` : ''}
                              </p>
                            </div>
                          </div>
                          {artisan.has_transport && (
                            <span className="text-[10px] font-medium text-emerald-700 bg-emerald-50 border border-emerald-200 px-2 py-0.5 rounded-md">
                              Véhiculé
                            </span>
                          )}
                        </label>
                      )
                    })}
                  </div>
                )}
              </div>

              <div className="flex items-center justify-end gap-2.5 pt-3 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setAssigningOrder(null)}
                  disabled={isSubmittingAssign}
                  className="px-4 py-2 rounded-xl border border-slate-200 text-slate-700 font-bold text-xs hover:bg-slate-50 transition-colors"
                >
                  Annuler
                </button>
                <button
                  type="submit"
                  disabled={!selectedArtisanId || isSubmittingAssign || loadingArtisans}
                  className="px-5 py-2 rounded-xl bg-orange-600 hover:bg-orange-700 disabled:opacity-50 text-white font-extrabold text-xs transition-all shadow-sm flex items-center gap-1.5"
                >
                  {isSubmittingAssign && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                  <span>Confirmer l'assignation</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

    </div>
  )
}
