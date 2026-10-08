import { useState, useEffect } from 'react'
import { 
  Search, 
  MapPin, 
  XCircle, 
  Wrench,
  Eye
} from 'lucide-react'
import { api } from '@/services/api'

export default function AdminOrders() {
  const [selectedTab, setSelectedTab] = useState('all')
  const [searchQuery, setSearchQuery] = useState('')
  const [selectedOrder, setSelectedOrder] = useState(null)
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

      {/* Inspect Order Modal */}
      {selectedOrder && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl max-w-lg w-full p-6 sm:p-8 space-y-6 shadow-2xl animate-in fade-in zoom-in-95 duration-200">
            <div className="flex items-center justify-between border-b border-slate-100 pb-4">
              <div>
                <span className="text-xs font-mono font-bold text-orange-600">Commande {selectedOrder.order_ref || `GR-${selectedOrder.id}`}</span>
                <h3 className="text-lg font-black text-slate-900">Détails de l'intervention</h3>
              </div>
              <button onClick={() => setSelectedOrder(null)} className="p-1 text-slate-400 hover:text-slate-900">
                <XCircle className="w-6 h-6" />
              </button>
            </div>

            <div className="space-y-3 text-xs">
              <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200 space-y-2">
                <div className="flex justify-between">
                  <span className="text-slate-400">Client:</span>
                  <span className="font-bold text-slate-900">{selectedOrder.client?.name || 'Client'} ({selectedOrder.client?.phone || 'N/A'})</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-400">Artisan:</span>
                  <span className="font-bold text-slate-900">{selectedOrder.artisan?.user?.name || selectedOrder.artisan?.workshop_name || 'Non assigné'}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-400">Adresse:</span>
                  <span className="font-bold text-slate-900">{selectedOrder.full_address || selectedOrder.city || 'Porto-Novo'}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-400">Montant total:</span>
                  <span className="font-extrabold text-orange-600 text-sm">
                    {Number(selectedOrder.financials?.price ?? selectedOrder.price ?? 0).toLocaleString('fr-FR')} FCFA
                  </span>
                </div>
              </div>
            </div>

            <div className="flex items-center justify-end gap-3 pt-2">
              <button 
                onClick={() => setSelectedOrder(null)}
                className="px-5 py-2.5 rounded-2xl border border-slate-200 font-bold text-slate-700 text-xs hover:bg-slate-50"
              >
                Fermer
              </button>
            </div>
          </div>
        </div>
      )}

    </div>
  )
}
