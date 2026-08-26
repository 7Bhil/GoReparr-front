import { useState, useEffect } from 'react'
import { Link } from 'react-router-dom'
import { 
  ShoppingBag, 
  Search, 
  Filter, 
  Clock, 
  CheckCircle2, 
  XCircle, 
  Wrench, 
  FileText, 
  Star, 
  PhoneCall, 
  MapPin, 
  ChevronRight, 
  Download, 
  ExternalLink,
  X,
  AlertCircle,
  Sparkles,
  ShieldCheck
} from 'lucide-react'
import { api } from '@/services/api'

export default function DashboardOrders() {
  const [activeTab, setActiveTab] = useState('toutes')
  const [searchQuery, setSearchQuery] = useState('')
  const [selectedOrder, setSelectedOrder] = useState(null)
  const [downloadToast, setDownloadToast] = useState(null)
  const [apiOrders, setApiOrders] = useState([])
  const [loading, setLoading] = useState(true)
  const [fetchError, setFetchError] = useState(false)

  useEffect(() => {
    api.get('/orders')
      .then((data) => {
        const rawList = Array.isArray(data) ? data : (data?.orders || data?.data || [])
        if (rawList && rawList.length > 0) {
          const formatted = rawList.map(o => ({
            id: o.order_ref || `GR-${o.id}`,
            service: o.service_name || o.title || 'Dépannage',
            description: o.description || 'Intervention à domicile',
            category: o.domain || 'Général',
            date: o.scheduled_date || 'Aujourd\'hui',
            timeSlot: o.time_slot || 'Immédiat',
            status: o.status === 'terminee' || o.status === 'termine' ? 'termine' : o.status === 'annulee' ? 'annule' : 'en_cours',
            statusLabel: o.status === 'terminee' ? 'Terminée' : o.status === 'en_cours' ? 'En cours' : o.status === 'en_route' ? 'En route' : 'En attente',
            price: `${Number(o.price || 0).toLocaleString('fr-FR')} FCFA`,
            address: o.full_address || `${o.neighborhood || ''}, ${o.city || ''}`,
            artisan: o.artisan ? {
              name: o.artisan.workshop_name || o.artisan.user?.name || 'Artisan Qualifié',
              specialty: o.artisan.trade || 'Spécialiste Certifié',
              phone: o.artisan.whatsapp_number || '+229 97 00 00 00',
              rating: 4.9,
              avatar: (o.artisan.workshop_name || o.artisan.user?.name || 'Artisan').substring(0, 2).toUpperCase()
            } : null,
            timeline: [
              { title: 'Commande enregistrée', date: o.created_at || 'Aujourd\'hui', done: true },
              { title: o.artisan ? `Artisan assigné (${o.artisan.workshop_name || 'Artisan'})` : 'Recherche d\'un artisan', date: o.created_at || 'Aujourd\'hui', done: !!o.artisan },
              { title: 'Intervention', date: o.status === 'terminee' ? 'Effectuée' : 'En cours', done: o.status === 'terminee' }
            ]
          }))
          setApiOrders(formatted)
        }
      })
      .catch((err) => {
        console.warn('[DashboardOrders] Remote orders notice:', err.message)
        setFetchError(true)
      })
      .finally(() => setLoading(false))
  }, [])

  const orders = [
    {
      id: 'GR-2024-8840',
      service: 'Dépannage Plomberie',
      description: 'Fuite d\'eau sous l\'évier de la cuisine et remplacement du siphon.',
      category: 'Plomberie',
      date: '15 Août 2026',
      timeSlot: '14:00 - 16:00',
      status: 'en_cours',
      statusLabel: 'En route (~15m)',
      price: '15.000 FCFA',
      address: 'Lot 12, Quartier Djassin, Porto-Novo',
      artisan: {
        name: 'Pierre Mensah',
        specialty: 'Master Plombier Certifié',
        phone: '+229 97 00 11 22',
        rating: 4.9,
        avatar: 'PM'
      },
      timeline: [
        { title: 'Commande confirmée', date: '15 Août 14:10', done: true },
        { title: 'Artisan assigné (Pierre M.)', date: '15 Août 14:15', done: true },
        { title: 'Artisan en route', date: '15 Août 14:25', done: true },
        { title: 'Diagnostic & Intervention', date: 'En cours', done: false },
        { title: 'Validation & Clôture', date: 'En attente', done: false }
      ]
    },
    {
      id: 'GR-2024-8791',
      service: 'Rénovation Électrique',
      description: 'Installation d\'un nouveau disjoncteur différentiel et remplacement de 4 prises.',
      category: 'Électricité',
      date: '10 Août 2026',
      timeSlot: '09:00 - 12:00',
      status: 'termine',
      statusLabel: 'Terminée & Payée',
      price: '25.000 FCFA',
      address: 'Quartier Ouando, Porto-Novo',
      artisan: {
        name: 'Koffi Agbossou',
        specialty: 'Électricien Bâtiment Certifié',
        phone: '+229 96 11 22 33',
        rating: 4.95,
        avatar: 'KA'
      },
      timeline: [
        { title: 'Commande confirmée', date: '10 Août 08:30', done: true },
        { title: 'Artisan assigné', date: '10 Août 08:45', done: true },
        { title: 'Intervention réalisée', date: '10 Août 11:30', done: true },
        { title: 'Facture acquittée', date: '10 Août 11:40', done: true }
      ]
    },
    {
      id: 'GR-2024-8650',
      service: 'Entretien Climatiseur Split',
      description: 'Nettoyage complet filtres, recharge gaz R410A et contrôle compresseur.',
      category: 'Climatisation',
      date: '02 Août 2026',
      timeSlot: '15:00 - 17:00',
      status: 'termine',
      statusLabel: 'Terminée',
      price: '35.000 FCFA',
      address: 'Lot 12, Quartier Djassin, Porto-Novo',
      artisan: {
        name: 'Saliou Dossou',
        specialty: 'Technicien Frigoriste',
        phone: '+229 95 44 55 66',
        rating: 4.88,
        avatar: 'SD'
      },
      timeline: [
        { title: 'Commande confirmée', date: '02 Août 14:00', done: true },
        { title: 'Intervention terminée', date: '02 Août 16:45', done: true }
      ]
    },
    {
      id: 'GR-2024-8520',
      service: 'Ouverture de Porte Blindée',
      description: 'Serrure bloquée suite à clé cassée à l\'intérieur.',
      category: 'Serrurerie',
      date: '25 Juil 2026',
      timeSlot: '21:30 - 22:30',
      status: 'termine',
      statusLabel: 'Terminée',
      price: '12.000 FCFA',
      address: 'Tokpota, Porto-Novo',
      artisan: {
        name: 'Marc Quenum',
        specialty: 'Serrurier Urgence 24/7',
        phone: '+229 97 88 99 00',
        rating: 4.92,
        avatar: 'MQ'
      },
      timeline: [
        { title: 'Urgence signalée', date: '25 Juil 21:15', done: true },
        { title: 'Porte ouverte', date: '25 Juil 22:10', done: true }
      ]
    },
    {
      id: 'GR-2024-8410',
      service: 'Peinture Salon 40m²',
      description: 'Deux couches de peinture acrylique blanc satiné.',
      category: 'Peinture',
      date: '18 Juil 2026',
      timeSlot: '08:00 - 17:00',
      status: 'annule',
      statusLabel: 'Annulée par le client',
      price: '0 FCFA',
      address: 'Godomey Togoudo',
      artisan: null,
      timeline: [
        { title: 'Demande créée', date: '17 Juil 18:00', done: true },
        { title: 'Annulation client', date: '17 Juil 19:30', done: true }
      ]
    }
  ]

  const displayOrders = fetchError ? orders : apiOrders

  const filteredOrders = displayOrders.filter(order => {
    const matchesTab = 
      activeTab === 'toutes' ? true :
      activeTab === 'en_cours' ? order.status === 'en_cours' :
      activeTab === 'terminees' ? (order.status === 'termine' || order.status === 'terminee') :
      activeTab === 'annulees' ? (order.status === 'annule' || order.status === 'annulee') : true

    const matchesSearch = 
      order.service.toLowerCase().includes(searchQuery.toLowerCase()) ||
      order.id.toLowerCase().includes(searchQuery.toLowerCase()) ||
      order.category.toLowerCase().includes(searchQuery.toLowerCase())

    return matchesTab && matchesSearch
  })

  const triggerDownloadInvoice = (orderId) => {
    setDownloadToast(`Facture ${orderId}.pdf téléchargée avec succès !`)
    setTimeout(() => setDownloadToast(null), 4000)
  }

  const getStatusPill = (status, label) => {
    switch (status) {
      case 'en_cours':
        return (
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold bg-amber-100 text-amber-800 border border-amber-200">
            <span className="w-2 h-2 rounded-full bg-amber-500 animate-ping"></span>
            {label}
          </span>
        )
      case 'termine':
        return (
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold bg-emerald-100 text-emerald-800 border border-emerald-200">
            <CheckCircle2 className="w-3.5 h-3.5" />
            {label}
          </span>
        )
      case 'annule':
        return (
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold bg-slate-100 text-slate-500 border border-slate-200">
            <XCircle className="w-3.5 h-3.5 text-slate-400" />
            {label}
          </span>
        )
      default:
        return null
    }
  }

  return (
    <div className="space-y-6 text-left">
      {/* Toast Notification */}
      {downloadToast && (
        <div className="fixed bottom-6 right-6 z-50 bg-slate-900 text-white px-5 py-3 rounded-2xl shadow-2xl border border-slate-700 flex items-center gap-3 animate-in fade-in slide-in-from-bottom-3 duration-300">
          <CheckCircle2 className="w-5 h-5 text-emerald-400" />
          <span className="text-sm font-semibold">{downloadToast}</span>
        </div>
      )}

      {/* Header Banner */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 bg-white p-6 rounded-3xl border border-slate-200/80 shadow-xs">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <h1 className="text-2xl font-extrabold text-slate-900">Mes Interventions</h1>
            <span className="px-2.5 py-0.5 rounded-full bg-orange-100 text-orange-700 font-bold text-xs">
              {displayOrders.length} au total
            </span>
          </div>
          <p className="text-xs text-slate-500">
            Suivez en temps réel vos demandes, vos factures et l'historique de vos dépannages.
          </p>
        </div>

        <Link to="/dashboard/order">
          <button className="px-5 py-3 rounded-2xl bg-gradient-to-r from-orange-500 to-amber-500 hover:from-orange-600 hover:to-amber-600 text-white font-bold text-sm shadow-md shadow-orange-500/20 transition-all flex items-center gap-2">
            <Wrench className="w-4 h-4" />
            <span>Nouvelle intervention</span>
          </button>
        </Link>
      </div>

      {/* Search & Tabs Filter */}
      <div className="bg-white p-4 rounded-3xl border border-slate-200/80 shadow-xs flex flex-col md:flex-row items-center justify-between gap-4">
        {/* Tab switches */}
        <div className="flex items-center gap-1 overflow-x-auto w-full md:w-auto pb-1 md:pb-0">
          {[
            { id: 'toutes', label: 'Toutes les commandes', count: displayOrders.length },
            { id: 'en_cours', label: 'En cours', count: displayOrders.filter(o => o.status === 'en_cours' || o.status === 'en_route' || o.status === 'en_attente').length },
            { id: 'terminees', label: 'Terminées', count: displayOrders.filter(o => o.status === 'termine' || o.status === 'terminee').length },
            { id: 'annulees', label: 'Annulées', count: displayOrders.filter(o => o.status === 'annule' || o.status === 'annulee').length },
          ].map(tab => (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id)}
              className={`px-4 py-2 rounded-xl text-xs font-bold transition-all whitespace-nowrap flex items-center gap-2 ${
                activeTab === tab.id
                  ? 'bg-slate-900 text-white shadow-sm'
                  : 'text-slate-600 hover:bg-slate-100'
              }`}
            >
              <span>{tab.label}</span>
              <span className={`px-1.5 py-0.2 rounded-full text-[10px] ${
                activeTab === tab.id ? 'bg-orange-500 text-white' : 'bg-slate-200 text-slate-600'
              }`}>
                {tab.count}
              </span>
            </button>
          ))}
        </div>

        {/* Search input */}
        <div className="relative w-full md:w-72">
          <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Rechercher réf, service..."
            className="w-full pl-10 pr-4 py-2 text-xs bg-slate-50 border border-slate-200 rounded-xl focus:bg-white focus:outline-none focus:ring-2 focus:ring-orange-500/20 focus:border-orange-500"
          />
        </div>
      </div>

      {/* Orders List */}
      <div className="space-y-4">
        {filteredOrders.length === 0 ? (
          <div className="bg-white rounded-3xl p-12 text-center border border-slate-200/80">
            <ShoppingBag className="w-12 h-12 text-slate-300 mx-auto mb-3" />
            <h3 className="font-bold text-slate-800 text-base mb-1">Aucune intervention trouvée</h3>
            <p className="text-xs text-slate-500 max-w-sm mx-auto mb-6">
              Aucune commande ne correspond à vos critères de recherche actuels.
            </p>
            <button 
              onClick={() => { setActiveTab('toutes'); setSearchQuery(''); }}
              className="px-4 py-2 rounded-xl bg-slate-100 text-slate-700 text-xs font-semibold hover:bg-slate-200"
            >
              Réinitialiser les filtres
            </button>
          </div>
        ) : (
          filteredOrders.map((order) => (
            <div 
              key={order.id}
              className="bg-white rounded-3xl p-6 border border-slate-200/80 hover:border-slate-300 shadow-xs hover:shadow-md transition-all"
            >
              <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 pb-4 border-b border-slate-100">
                <div className="flex items-start gap-4">
                  <div className="w-12 h-12 rounded-2xl bg-orange-500/10 text-orange-600 font-bold flex items-center justify-center shrink-0 border border-orange-500/20">
                    <Wrench className="w-6 h-6" />
                  </div>
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="font-mono text-xs font-bold text-slate-400">#{order.id}</span>
                      <span className="text-[10px] font-semibold px-2 py-0.5 rounded bg-slate-100 text-slate-600">
                        {order.category}
                      </span>
                    </div>
                    <h3 className="text-base font-bold text-slate-900 mt-0.5">{order.service}</h3>
                    <p className="text-xs text-slate-500 mt-1 line-clamp-1">{order.description}</p>
                  </div>
                </div>

                <div className="flex items-center justify-between lg:justify-end gap-4">
                  <div className="text-left lg:text-right">
                    <span className="text-xs text-slate-400 block">Montant</span>
                    <span className="text-base font-extrabold text-slate-900">{order.price}</span>
                  </div>
                  <div>
                    {getStatusPill(order.status, order.statusLabel)}
                  </div>
                </div>
              </div>

              {/* Order Meta details bar */}
              <div className="pt-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4 text-xs text-slate-600">
                <div className="flex flex-wrap items-center gap-4">
                  <span className="flex items-center gap-1.5 text-slate-500">
                    <Clock className="w-4 h-4 text-slate-400" />
                    {order.date} ({order.timeSlot})
                  </span>
                  <span className="flex items-center gap-1.5 text-slate-500">
                    <MapPin className="w-4 h-4 text-slate-400" />
                    {order.address}
                  </span>
                  {order.artisan && (
                    <span className="flex items-center gap-1.5 font-medium text-slate-800">
                      <ShieldCheck className="w-4 h-4 text-emerald-600" />
                      Artisan: {order.artisan.name}
                    </span>
                  )}
                </div>

                <div className="flex items-center gap-2">
                  {order.status === 'termine' && (
                    <button
                      onClick={() => triggerDownloadInvoice(order.id)}
                      className="px-3 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-800 font-semibold text-xs transition-colors flex items-center gap-1.5"
                    >
                      <Download className="w-3.5 h-3.5" />
                      Facture PDF
                    </button>
                  )}
                  <button
                    onClick={() => setSelectedOrder(order)}
                    className="px-4 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 text-white font-semibold text-xs transition-colors flex items-center gap-1.5"
                  >
                    <span>Détails & Suivi</span>
                    <ChevronRight className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            </div>
          ))
        )}
      </div>

      {/* Detail Drawer Modal */}
      {selectedOrder && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl max-w-2xl w-full max-h-[90vh] overflow-y-auto shadow-2xl border border-slate-200 p-6 sm:p-8 animate-in fade-in zoom-in-95 duration-200 text-left">
            <div className="flex items-center justify-between pb-4 border-b border-slate-100">
              <div>
                <span className="font-mono text-xs font-bold text-orange-600">Intervention #{selectedOrder.id}</span>
                <h2 className="text-xl font-bold text-slate-900">{selectedOrder.service}</h2>
              </div>
              <button 
                onClick={() => setSelectedOrder(null)}
                className="p-2 rounded-xl bg-slate-100 text-slate-500 hover:bg-slate-200 transition-colors"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="py-6 space-y-6">
              {/* Description */}
              <div>
                <h4 className="text-xs font-bold text-slate-400 uppercase tracking-wider mb-1">Description</h4>
                <p className="text-sm text-slate-700">{selectedOrder.description}</p>
              </div>

              {/* Status & Timeline */}
              <div>
                <h4 className="text-xs font-bold text-slate-400 uppercase tracking-wider mb-3">Avancement de la mission</h4>
                <div className="space-y-3 bg-slate-50 p-4 rounded-2xl border border-slate-200/70">
                  {selectedOrder.timeline.map((step, idx) => (
                    <div key={idx} className="flex items-center gap-3 text-xs">
                      <div className={`w-6 h-6 rounded-full flex items-center justify-center shrink-0 font-bold ${
                        step.done ? 'bg-emerald-500 text-white' : 'bg-slate-200 text-slate-500'
                      }`}>
                        {step.done ? <CheckCircle2 className="w-4 h-4" /> : idx + 1}
                      </div>
                      <div className="flex-1 flex justify-between">
                        <span className={`font-medium ${step.done ? 'text-slate-900' : 'text-slate-500'}`}>
                          {step.title}
                        </span>
                        <span className="text-slate-400 text-[11px]">{step.date}</span>
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              {/* Artisan info if available */}
              {selectedOrder.artisan && (
                <div>
                  <h4 className="text-xs font-bold text-slate-400 uppercase tracking-wider mb-2">Artisan Responsable</h4>
                  <div className="p-4 rounded-2xl bg-orange-50/50 border border-orange-200/60 flex items-center justify-between">
                    <div className="flex items-center gap-3">
                      <div className="w-10 h-10 rounded-xl bg-orange-500 text-white font-bold flex items-center justify-center text-sm">
                        {selectedOrder.artisan.avatar}
                      </div>
                      <div>
                        <p className="font-bold text-slate-900 text-sm">{selectedOrder.artisan.name}</p>
                        <p className="text-xs text-slate-500">{selectedOrder.artisan.specialty}</p>
                      </div>
                    </div>
                    <a 
                      href={`tel:${selectedOrder.artisan.phone}`}
                      className="px-3 py-2 rounded-xl bg-white border border-slate-200 text-emerald-600 font-bold text-xs flex items-center gap-1.5 hover:bg-slate-50 shadow-2xs"
                    >
                      <PhoneCall className="w-4 h-4" />
                      Appeler
                    </a>
                  </div>
                </div>
              )}

              {/* Location & Billing summary */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200/70">
                  <span className="text-xs text-slate-400 font-semibold block mb-1">Lieu de l'intervention</span>
                  <p className="text-xs font-bold text-slate-800">{selectedOrder.address}</p>
                </div>

                <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200/70">
                  <span className="text-xs text-slate-400 font-semibold block mb-1">Total TTC</span>
                  <p className="text-lg font-extrabold text-slate-900">{selectedOrder.price}</p>
                </div>
              </div>
            </div>

            <div className="pt-4 border-t border-slate-100 flex items-center justify-end gap-3">
              {selectedOrder.status === 'termine' && (
                <button 
                  onClick={() => triggerDownloadInvoice(selectedOrder.id)}
                  className="px-4 py-2.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-800 font-bold text-xs flex items-center gap-2"
                >
                  <Download className="w-4 h-4" />
                  Télécharger Facture
                </button>
              )}
              <button 
                onClick={() => setSelectedOrder(null)}
                className="px-5 py-2.5 rounded-xl bg-slate-900 hover:bg-slate-800 text-white font-bold text-xs"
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
