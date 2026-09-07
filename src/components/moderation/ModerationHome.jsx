import { useState, useEffect } from 'react'
import { Link } from 'react-router-dom'
import { 
  ShoppingBag, 
  UserCheck, 
  Users, 
  HelpCircle, 
  ShieldAlert, 
  Clock, 
  ArrowUpRight, 
  AlertCircle,
  CheckCircle2,
  ChevronRight,
  Search
} from 'lucide-react'
import { api } from '@/services/api'

export default function ModerationHome() {
  const [stats, setStats] = useState(null)
  const [orders, setOrders] = useState([])
  const [pendingArtisans, setPendingArtisans] = useState([])
  const [complaints, setComplaints] = useState([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    let isMounted = true

    Promise.all([
      api.get('/admin/stats').catch(() => null),
      api.get('/admin/orders').catch(() => null),
      api.get('/admin/artisans/pending').catch(() => null),
      api.get('/admin/complaints').catch(() => null)
    ]).then(([statsData, ordersData, artisansData, complaintsData]) => {
      if (!isMounted) return

      if (statsData) setStats(statsData?.data || statsData)
      if (ordersData) setOrders(Array.isArray(ordersData) ? ordersData : ordersData.data || [])
      if (artisansData) setPendingArtisans(Array.isArray(artisansData) ? artisansData : artisansData.data || [])
      if (complaintsData) setComplaints(Array.isArray(complaintsData) ? complaintsData : complaintsData.data || [])
    }).finally(() => {
      if (isMounted) setLoading(false)
    })

    return () => { isMounted = false }
  }, [])

  const statsObj = stats

  const cards = [
    { 
      label: 'Commandes Actives', 
      value: statsObj?.orders?.en_cours !== undefined ? `${statsObj.orders.en_cours} en cours` : '0 en cours', 
      detail: `${statsObj?.orders?.total || 0} commandes totales`, 
      icon: ShoppingBag, 
      color: 'text-blue-600', 
      bgColor: 'bg-blue-50 border-blue-200',
      link: '/moderation/orders'
    },
    { 
      label: 'Artisans à Valider', 
      value: `${pendingArtisans.length} en attente`, 
      detail: `${statsObj?.artisans?.approved || 0} déjà approuvés`, 
      icon: UserCheck, 
      color: 'text-amber-600', 
      bgColor: 'bg-amber-50 border-amber-200',
      link: '/moderation/artisans'
    },
    { 
      label: 'Clients Inscrits', 
      value: `${statsObj?.users?.total_clients || 0} utilisateurs`, 
      detail: 'Comptes actifs', 
      icon: Users, 
      color: 'text-purple-600', 
      bgColor: 'bg-purple-50 border-purple-200',
      link: '/moderation/users'
    },
    { 
      label: 'Tickets & Plaintes', 
      value: `${complaints.length} tickets`, 
      detail: 'Réclamations en cours', 
      icon: HelpCircle, 
      color: 'text-rose-600', 
      bgColor: 'bg-rose-50 border-rose-200',
      link: '/moderation/complaints'
    }
  ]

  return (
    <div className="space-y-8 text-left font-sans">
      
      {/* Header Banner */}
      <div className="p-6 rounded-3xl bg-gradient-to-r from-[#0E3864] to-slate-800 text-white shadow-lg flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <span className="px-3 py-1 rounded-full bg-[#FD6D00] text-xs font-bold uppercase tracking-wider text-white inline-block mb-2">
            Vue Modération
          </span>
          <h1 className="text-xl sm:text-2xl font-bold font-heading">Tableau de bord de suivi & de supervision</h1>
          <p className="text-xs sm:text-sm text-slate-300 mt-1">
            Garantissez la qualité des prestations, vérifiez les nouveaux profils d'artisans et assurez la satisfaction des utilisateurs.
          </p>
        </div>
        <div className="flex gap-2 shrink-0">
          <Link to="/moderation/artisans">
            <button className="px-4 py-2.5 rounded-xl bg-[#FD6D00] hover:bg-[#E06000] text-white text-xs font-bold transition-all shadow-md">
              Vérifier Artisans
            </button>
          </Link>
          <Link to="/moderation/orders">
            <button className="px-4 py-2.5 rounded-xl bg-white/10 hover:bg-white/20 text-white text-xs font-bold transition-all border border-white/20">
              Voir Commandes
            </button>
          </Link>
        </div>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
        {cards.map((c, i) => {
          const Icon = c.icon
          return (
            <Link key={i} to={c.link} className="block group">
              <div className="p-5 rounded-2xl bg-white border border-slate-200 shadow-sm hover:shadow-md transition-all">
                <div className="flex items-center justify-between mb-3">
                  <div className={`p-3 rounded-xl border ${c.bgColor} ${c.color}`}>
                    <Icon className="w-5 h-5" />
                  </div>
                  <ArrowUpRight className="w-4 h-4 text-slate-400 group-hover:text-[#FD6D00] transition-colors" />
                </div>
                <p className="text-xs font-semibold text-slate-500 uppercase tracking-wide">{c.label}</p>
                <h3 className="text-xl font-bold text-slate-900 mt-1">{c.value}</h3>
                <p className="text-xs text-slate-400 mt-1">{c.detail}</p>
              </div>
            </Link>
          )
        })}
      </div>

      {/* Two columns: Artisans to moderate & Recent Orders */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
        
        {/* Pending Artisans */}
        <div className="bg-white rounded-3xl p-6 border border-slate-200 shadow-sm">
          <div className="flex items-center justify-between pb-4 border-b border-slate-100">
            <div>
              <h3 className="font-bold text-slate-900 text-base font-heading">Artisans en attente de vérification</h3>
              <p className="text-xs text-slate-500">Dossiers CNI / IFU à valider avant publication</p>
            </div>
            <Link to="/moderation/artisans" className="text-xs font-bold text-[#FD6D00] hover:underline">
              Tout voir ({pendingArtisans.length})
            </Link>
          </div>

          <div className="mt-4 space-y-3">
            {pendingArtisans.length === 0 ? (
              <div className="py-8 text-center text-slate-400 text-xs">
                <CheckCircle2 className="w-8 h-8 text-emerald-500 mx-auto mb-2 opacity-80" />
                Tous les artisans sont validés à ce jour.
              </div>
            ) : (
              pendingArtisans.slice(0, 4).map((artisan) => (
                <div key={artisan.id} className="p-3.5 rounded-2xl bg-slate-50 border border-slate-100 flex items-center justify-between gap-3">
                  <div className="min-w-0">
                    <p className="text-xs font-bold text-slate-900 truncate">
                      {artisan.workshop_name || artisan.user?.name || 'Nouvel Artisan'}
                    </p>
                    <p className="text-[11px] text-slate-500">
                      {artisan.trade || artisan.domain} • {artisan.city || 'Bénin'}
                    </p>
                  </div>
                  <Link to="/moderation/artisans">
                    <button className="px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-[11px] font-bold transition-colors">
                      Examiner
                    </button>
                  </Link>
                </div>
              ))
            )}
          </div>
        </div>

        {/* Recent Orders Overview */}
        <div className="bg-white rounded-3xl p-6 border border-slate-200 shadow-sm">
          <div className="flex items-center justify-between pb-4 border-b border-slate-100">
            <div>
              <h3 className="font-bold text-slate-900 text-base font-heading">Supervision des commandes récentes</h3>
              <p className="text-xs text-slate-500">Suivi des interventions en direct</p>
            </div>
            <Link to="/moderation/orders" className="text-xs font-bold text-[#FD6D00] hover:underline">
              Voir tout ({orders.length})
            </Link>
          </div>

          <div className="mt-4 space-y-3">
            {orders.length === 0 ? (
              <div className="py-8 text-center text-slate-400 text-xs">
                Aucune commande pour le moment.
              </div>
            ) : (
              orders.slice(0, 4).map((order) => (
                <div key={order.id} className="p-3.5 rounded-2xl bg-slate-50 border border-slate-100 flex items-center justify-between gap-3">
                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      <span className="text-xs font-bold text-slate-900 truncate">{order.service_name || order.domain}</span>
                      <span className="text-[10px] px-2 py-0.5 rounded-full bg-slate-200 text-slate-700 font-semibold uppercase">
                        {order.order_ref || `#${order.id}`}
                      </span>
                    </div>
                    <p className="text-[11px] text-slate-500 mt-0.5">
                      Statut : <strong>{order.status}</strong> • {order.city || 'Cotonou'}
                    </p>
                  </div>
                  <span className="text-xs font-bold text-slate-900 shrink-0">
                    {order.price ? `${Number(order.price).toLocaleString('fr-FR')} F` : '-'}
                  </span>
                </div>
              ))
            )}
          </div>
        </div>

      </div>

    </div>
  )
}
