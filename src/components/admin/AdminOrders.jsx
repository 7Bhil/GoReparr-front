import { useState } from 'react'
import { 
  ShoppingBag, 
  Search, 
  Filter, 
  MapPin, 
  Clock, 
  CheckCircle2, 
  XCircle, 
  AlertTriangle, 
  User, 
  Wrench,
  ChevronRight,
  ShieldCheck,
  Eye
} from 'lucide-react'

export default function AdminOrders() {
  const [selectedTab, setSelectedTab] = useState('all')
  const [searchQuery, setSearchQuery] = useState('')
  const [selectedOrder, setSelectedOrder] = useState(null)

  const orders = [
    {
      id: 'GR-8849',
      client: 'Aubin Houessou',
      clientPhone: '+229 97 12 34 56',
      artisan: 'Pierre Marius (Plombier certifié)',
      artisanPhone: '+229 96 88 77 66',
      domain: 'Bâtiment, Dépannage & Maintenance',
      service: 'Recherche de fuite sous évier',
      location: 'Cotonou (Haie Vive, Villa 42)',
      price: '15 000 FCFA',
      status: 'en_cours',
      date: '2026-08-22 10:15',
      urgency: 'Immédiate'
    },
    {
      id: 'GR-8848',
      client: 'Syntyche Ahouandjinou',
      clientPhone: '+229 61 23 45 67',
      artisan: 'Marc Dossou (Électricien)',
      artisanPhone: '+229 95 11 22 33',
      domain: 'Bâtiment, Dépannage & Maintenance',
      service: 'Remplacement disjoncteur différentiel',
      location: 'Calavi (Zogbadjè)',
      price: '22 000 FCFA',
      status: 'en_cours',
      date: '2026-08-22 09:40',
      urgency: 'Normale'
    },
    {
      id: 'GR-8847',
      client: 'Brice Agbossou',
      clientPhone: '+229 94 99 88 77',
      artisan: 'Non assigné (Recherche GPS...)',
      artisanPhone: 'N/A',
      domain: 'Mécanique & Mobilité',
      service: 'Panne sèche & Dépannage Moto',
      location: 'Cotonou (Akpakpa Dodomè)',
      price: '5 000 FCFA',
      status: 'en_attente',
      date: '2026-08-22 10:30',
      urgency: 'Immédiate'
    },
    {
      id: 'GR-8846',
      client: 'Fabrice K.',
      clientPhone: '+229 97 00 11 22',
      artisan: 'Sylvestre Lawani',
      artisanPhone: '+229 90 44 55 66',
      domain: 'Bâtiment, Dépannage & Maintenance',
      service: 'Entretien & Recharge Gaz Clim',
      location: 'Porto-Novo (Centre Ville)',
      price: '30 000 FCFA',
      status: 'terminee',
      date: '2026-08-21 14:10',
      urgency: 'Normale'
    },
    {
      id: 'GR-8845',
      client: 'Chantal M.',
      clientPhone: '+229 96 33 44 55',
      artisan: 'Ines Kpedin (Coiffeuse)',
      artisanPhone: '+229 62 77 88 99',
      domain: 'Mode, Beauté & Bien-être',
      service: 'Coiffure & Tresses à domicile',
      location: 'Cotonou (Cadjehoun)',
      price: '12 000 FCFA',
      status: 'terminee',
      date: '2026-08-21 11:20',
      urgency: 'Normale'
    }
  ]

  const filteredOrders = orders.filter(o => {
    const matchesTab = selectedTab === 'all' || o.status === selectedTab
    const matchesSearch = o.id.toLowerCase().includes(searchQuery.toLowerCase()) || 
                          o.client.toLowerCase().includes(searchQuery.toLowerCase()) ||
                          o.artisan.toLowerCase().includes(searchQuery.toLowerCase())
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

        {/* Search & Tabs */}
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
          { id: 'all', label: 'Toutes les commandes (128)' },
          { id: 'en_attente', label: 'En attente (12)', badge: 'Action requise' },
          { id: 'en_cours', label: 'En cours (45)' },
          { id: 'terminee', label: 'Terminées (68)' },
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
            {tab.badge && (
              <span className="text-[10px] bg-red-500 text-white px-1.5 py-0.2 rounded-md animate-pulse">
                {tab.badge}
              </span>
            )}
          </button>
        ))}
      </div>

      {/* Orders Table Card */}
      <div className="bg-white rounded-3xl border border-slate-200/80 shadow-xs overflow-hidden">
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
              {filteredOrders.map(order => (
                <tr key={order.id} className="hover:bg-slate-50/60 transition-colors">
                  <td className="p-4">
                    <span className="font-mono font-black text-slate-900 block">{order.id}</span>
                    <span className="text-[10px] text-slate-400 font-medium">{order.date}</span>
                  </td>
                  <td className="p-4">
                    <p className="font-bold text-slate-900">{order.client}</p>
                    <p className="text-[10px] text-slate-400">{order.clientPhone}</p>
                  </td>
                  <td className="p-4">
                    <p className="font-bold text-slate-800">{order.artisan}</p>
                    <p className="text-[10px] text-slate-400 flex items-center gap-1">
                      <MapPin className="w-3 h-3 text-orange-500" /> {order.location}
                    </p>
                  </td>
                  <td className="p-4">
                    <p className="font-semibold text-slate-800">{order.service}</p>
                    <span className="text-[10px] text-slate-400 block">{order.domain}</span>
                  </td>
                  <td className="p-4">
                    <span className="font-black text-slate-900">{order.price}</span>
                  </td>
                  <td className="p-4">
                    <span className={`px-2.5 py-1 rounded-full text-[10px] font-bold ${
                      order.status === 'en_cours' ? 'bg-amber-100 text-amber-800 border border-amber-200' :
                      order.status === 'en_attente' ? 'bg-red-100 text-red-700 border border-red-200 animate-pulse' :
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
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Inspect Order Modal */}
      {selectedOrder && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl max-w-lg w-full p-6 sm:p-8 space-y-6 shadow-2xl animate-in fade-in zoom-in-95 duration-200">
            <div className="flex items-center justify-between border-b border-slate-100 pb-4">
              <div>
                <span className="text-xs font-mono font-bold text-orange-600">Commande {selectedOrder.id}</span>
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
                  <span className="font-bold text-slate-900">{selectedOrder.client} ({selectedOrder.clientPhone})</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-400">Artisan:</span>
                  <span className="font-bold text-slate-900">{selectedOrder.artisan}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-400">Adresse:</span>
                  <span className="font-bold text-slate-900">{selectedOrder.location}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-400">Montant total:</span>
                  <span className="font-extrabold text-orange-600 text-sm">{selectedOrder.price}</span>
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
              <button 
                onClick={() => { alert(`Artisan réassigné manuellement pour la commande ${selectedOrder.id}`); setSelectedOrder(null); }}
                className="px-5 py-2.5 rounded-2xl bg-slate-900 text-white font-extrabold text-xs hover:bg-slate-800 shadow"
              >
                Réassigner Artisan
              </button>
            </div>
          </div>
        </div>
      )}

    </div>
  )
}
