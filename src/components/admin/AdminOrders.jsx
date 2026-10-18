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
  CheckCircle2,
  AlertCircle,
  CreditCard,
  DollarSign,
  X
} from 'lucide-react'
import { api } from '@/services/api'

export default function AdminOrders() {
  const [selectedTab, setSelectedTab] = useState('all')
  const [searchQuery, setSearchQuery] = useState('')
  const [selectedOrder, setSelectedOrder] = useState(null)
  const [zoomedPhotoUrl, setZoomedPhotoUrl] = useState(null)
  const [orders, setOrders] = useState([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    let isMounted = true
    api.get('/admin/orders')
      .then((data) => {
        if (!isMounted) return
        const orderList = Array.isArray(data) ? data : data?.data || []
        setOrders(orderList)
      })
      .catch((err) => {
        console.warn('[AdminOrders] Failed to load real orders:', err.message)
      })
      .finally(() => {
        if (isMounted) setLoading(false)
      })

    return () => { isMounted = false }
  }, [])

  const filteredOrders = orders.filter(o => {
    const status = o.status || 'en_attente'
    const matchesTab = selectedTab === 'all' || status === selectedTab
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
          { id: 'en_cours', label: `En cours (${orders.filter(o => o.status === 'en_cours').length})` },
          { id: 'terminee', label: `Terminées (${orders.filter(o => o.status === 'terminee').length})` },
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
                  const priceFormatted = `${Number(rawPrice).toLocaleString('fr-FR')} FCFA`
                  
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
                          order.status === 'en_cours' ? 'bg-amber-100 text-amber-800 border border-amber-200' :
                          order.status === 'en_attente' ? 'bg-red-100 text-red-700 border border-red-200' :
                          'bg-emerald-100 text-emerald-800 border border-emerald-200'
                        }`}>
                          {order.status === 'en_cours' ? 'En cours' :
                           order.status === 'en_attente' ? 'Non assigné' : 'Terminée'}
                        </span>
                      </td>
                      <td className="p-4 text-right">
                        <button
                          onClick={() => setSelectedOrder(order)}
                          className="p-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold transition-colors inline-flex items-center gap-1"
                        >
                          <Eye className="w-3.5 h-3.5" />
                          <span>Inspecter</span>
                        </button>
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
                    selectedOrder.status === 'en_cours' ? 'bg-amber-100 text-amber-800 border border-amber-200' :
                    selectedOrder.status === 'en_attente' ? 'bg-red-100 text-red-700 border border-red-200' :
                    'bg-emerald-100 text-emerald-800 border border-emerald-200'
                  }`}>
                    {selectedOrder.status === 'en_cours' ? 'Intervention en cours' :
                     selectedOrder.status === 'en_attente' ? 'En attente d\'artisan' : 'Mission terminée'}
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
                <span className="text-[10px] font-extrabold uppercase tracking-wider text-slate-400 block">
                  Prestataire (Artisan assigné)
                </span>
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
                  <span className="text-slate-400 text-xs">En attente d'assignation</span>
                )}
              </div>
            </div>

            {/* Financial Breakdown (15% platform / 85% artisan) */}
            <div className="p-4 rounded-2xl bg-slate-900 text-white space-y-3 text-xs">
              <span className="text-[10px] font-extrabold uppercase tracking-wider text-orange-400 block">
                Ventilation Financière Officielle
              </span>
              <div className="grid grid-cols-3 gap-2 text-center pt-1">
                <div className="p-2.5 rounded-xl bg-slate-800/80 border border-slate-700">
                  <span className="text-[10px] text-slate-400 block">Prix Client Total</span>
                  <span className="font-extrabold text-white text-sm">
                    {Number(selectedOrder.financials?.price ?? selectedOrder.price ?? 0).toLocaleString('fr-FR')} FCFA
                  </span>
                </div>
                <div className="p-2.5 rounded-xl bg-slate-800/80 border border-slate-700">
                  <span className="text-[10px] text-orange-400 block">GoRéparr (15%)</span>
                  <span className="font-extrabold text-orange-400 text-sm">
                    {Number(selectedOrder.financials?.commission_amount ?? ((selectedOrder.price || 0) - Math.ceil((selectedOrder.price || 0) * 0.85))).toLocaleString('fr-FR')} FCFA
                  </span>
                </div>
                <div className="p-2.5 rounded-xl bg-slate-800/80 border border-slate-700">
                  <span className="text-[10px] text-emerald-400 block">Net Artisan (85%)</span>
                  <span className="font-extrabold text-emerald-400 text-sm">
                    {Number(selectedOrder.financials?.artisan_payout_amount ?? Math.ceil((selectedOrder.price || 0) * 0.85)).toLocaleString('fr-FR')} FCFA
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
          className="fixed inset-0 bg-black/80 backdrop-blur-md z-60 flex items-center justify-center p-4 animate-in fade-in duration-200 cursor-zoom-out"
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

    </div>
  )
}
