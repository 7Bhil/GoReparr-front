import { useState, useEffect } from 'react'
import { Link } from 'react-router-dom'
import { useAuth } from '@/context/AuthContext'
import { api, getCachedResponse } from '@/services/api'
import PushNotificationCard from '@/components/artisan/PushNotificationCard'
import { 
  Wrench, 
  ArrowRight, 
  Clock, 
  CheckCircle2, 
  ShoppingBag, 
  Star, 
  PhoneCall, 
  ShieldCheck, 
  MapPin, 
  Zap, 
  Droplet, 
  Wind, 
  Lock, 
  Paintbrush, 
  Tv, 
  ChevronRight
} from 'lucide-react'

export default function DashboardHome() {
  const { user } = useAuth()
  const userName = user?.name || 'Client GoRéparr'

  const cachedOrdersRes = getCachedResponse('/orders')
  const cachedArtisansRes = getCachedResponse('/orders/available-artisans')

  const [orders, setOrders] = useState(() =>
    cachedOrdersRes ? (Array.isArray(cachedOrdersRes) ? cachedOrdersRes : (cachedOrdersRes?.orders || cachedOrdersRes?.data || [])) : []
  )
  const [artisans, setArtisans] = useState(() =>
    cachedArtisansRes ? (Array.isArray(cachedArtisansRes) ? cachedArtisansRes : (cachedArtisansRes?.data || cachedArtisansRes?.artisans || [])) : []
  )
  const [loading, setLoading] = useState(() => !cachedOrdersRes && !cachedArtisansRes)

  useEffect(() => {
    let isMounted = true
    Promise.all([
      api.get('/orders', { staleTimeMs: 15000 }).catch(() => ({ data: [] })),
      api.get('/orders/available-artisans', { staleTimeMs: 30000 }).catch(() => ({ data: [] }))
    ]).then(([ordersData, artisansData]) => {
      if (!isMounted) return
      const orderList = Array.isArray(ordersData) ? ordersData : (ordersData?.orders || ordersData?.data || [])
      const artisanList = Array.isArray(artisansData) ? artisansData : (artisansData?.data || artisansData?.artisans || [])
      setOrders(orderList)
      setArtisans(artisanList)
    }).finally(() => {
      if (isMounted) setLoading(false)
    })
    return () => { isMounted = false }
  }, [])

  const totalCount = orders.length
  const inProgressCount = orders.filter(o => o.status === 'en_cours' || o.status === 'en_route' || o.status === 'en_attente').length
  const completedCount = orders.filter(o => o.status === 'terminee' || o.status === 'termine').length

  const activeOrder = orders.find(o => o.status === 'en_cours' || o.status === 'en_route' || o.status === 'en_attente')

  const stats = [
    { 
      label: 'Interventions totales', 
      value: String(totalCount), 
      change: totalCount === 0 ? 'Aucune' : `${totalCount} actives`, 
      isPositive: true,
      icon: ShoppingBag, 
      color: 'text-blue-600', 
      bgColor: 'bg-blue-50 border-blue-100' 
    },
    { 
      label: 'En cours / Planifiées', 
      value: String(inProgressCount), 
      change: inProgressCount > 0 ? "Prise en charge active" : '-', 
      isPositive: true,
      icon: Clock, 
      color: 'text-amber-600', 
      bgColor: 'bg-amber-50 border-amber-100' 
    },
    { 
      label: 'Dépannages réussis', 
      value: String(completedCount), 
      change: completedCount > 0 ? '100% satisfaits' : '-', 
      isPositive: true,
      icon: CheckCircle2, 
      color: 'text-emerald-600', 
      bgColor: 'bg-emerald-50 border-emerald-100' 
    },
    { 
      label: 'Service Client & Support', 
      value: '24/7', 
      change: 'Assistance GoRéparr', 
      isPositive: true,
      icon: Zap, 
      color: 'text-orange-600', 
      bgColor: 'bg-orange-50 border-orange-100' 
    }
  ]

  const expressServices = [
    { name: 'Plomberie', desc: 'Fuite, canalisation, sanitaire', icon: Droplet, color: 'from-blue-500 to-cyan-600', price: 'Dès 10.000 F' },
    { name: 'Électricité', desc: 'Court-circuit, tableau, prise', icon: Zap, color: 'from-amber-500 to-orange-600', price: 'Dès 12.000 F' },
    { name: 'Climatisation', desc: 'Entretien, recharge, panne', icon: Wind, color: 'from-sky-500 to-indigo-600', price: 'Dès 15.000 F' },
    { name: 'Serrurerie', desc: 'Ouverture de porte, serrure', icon: Lock, color: 'from-emerald-500 to-teal-600', price: 'Dès 8.000 F' },
    { name: 'Peinture', desc: 'Retouches, rénovation murale', icon: Paintbrush, color: 'from-purple-500 to-pink-600', price: 'Sur devis' },
    { name: 'Électroménager', desc: 'Frigo, machine à laver, TV', icon: Tv, color: 'from-rose-500 to-red-600', price: 'Dès 10.000 F' },
  ]

  const getStatusBadge = (status) => {
    switch (status) {
      case 'en_route':
      case 'en_cours':
        return (
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold bg-amber-100 text-amber-800 border border-amber-200">
            <span className="w-2 h-2 rounded-full bg-amber-500 animate-ping"></span>
            En cours
          </span>
        )
      case 'terminee':
      case 'termine':
        return (
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold bg-emerald-100 text-emerald-800 border border-emerald-200">
            <CheckCircle2 className="w-3.5 h-3.5" />
            Terminée
          </span>
        )
      default:
        return (
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold bg-slate-100 text-slate-700">
            En attente
          </span>
        )
    }
  }

  const getInitials = (name) => {
    if (!name) return 'GP'
    return name.split(' ').map(n => n[0]).join('').substring(0, 2).toUpperCase()
  }

  return (
    <div className="space-y-8 text-left">
      {/* Hero Welcome Banner */}
      <div className="relative overflow-hidden rounded-3xl bg-gradient-to-r from-[#0E3864] via-[#0A294A] to-[#0E3864] text-white p-6 sm:p-8 shadow-xl border border-slate-700/60 font-sans">
        <div className="absolute right-0 top-0 bottom-0 w-1/3 bg-[radial-gradient(ellipse_at_top_right,_var(--tw-gradient-stops))] from-[#FD6D00]/20 via-amber-500/5 to-transparent pointer-events-none"></div>
        
        <div className="relative z-10 flex flex-col md:flex-row md:items-center justify-between gap-6">
          <div>
            <h1 className="text-2xl sm:text-3xl font-black tracking-tight text-white mb-2 font-heading">
              Bonjour, {userName}
            </h1>
            <p className="text-slate-200 text-sm max-w-xl leading-relaxed font-medium">
              Vos interventions à domicile sont gérées en temps réel par nos artisans certifiés avec garantie de satisfaction.
            </p>
          </div>
          
          <div className="flex items-center gap-3">
            <Link to="/dashboard/order">
              <button className="px-6 py-3.5 rounded-2xl bg-[#FD6D00] hover:bg-[#E06000] text-white font-extrabold text-sm shadow-lg shadow-[#FD6D00]/25 transition-all flex items-center gap-2 group font-heading">
                <Wrench className="w-4 h-4 group-hover:rotate-12 transition-transform" />
                <span>Demander un artisan</span>
                <ArrowRight className="w-4 h-4 ml-1 group-hover:translate-x-1 transition-transform" />
              </button>
            </Link>
          </div>
        </div>
      </div>

      {/* Activation Web Push Téléphone pour Client */}
      <PushNotificationCard />

      {/* Active Intervention Timeline Tracker (Rendered ONLY if there is an active order) */}
      {activeOrder && (
        <div className="bg-white rounded-3xl p-6 shadow-sm border border-slate-200/80 animate-in fade-in duration-300">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-4 border-b border-slate-100">
            <div className="flex items-center gap-3">
              <div className="w-3 h-3 rounded-full bg-amber-500 animate-ping"></div>
              <div>
                <span className="text-xs font-mono font-bold text-slate-400">#{activeOrder.order_ref || activeOrder.id}</span>
                <h2 className="text-base font-bold text-slate-900">{activeOrder.service_name || activeOrder.domain}</h2>
              </div>
            </div>
            <div className="flex items-center gap-2">
              <span className="text-xs font-semibold px-3 py-1 bg-amber-50 text-amber-700 rounded-full border border-amber-200">
                Intervention active
              </span>
            </div>
          </div>

          {/* Assigned Artisan Details (if available) */}
          {activeOrder.artisan ? (
            <div className="mt-4 p-4 rounded-2xl bg-slate-50 border border-slate-200/70 flex flex-col sm:flex-row items-center justify-between gap-4">
              <div className="flex items-center gap-4">
                <div className="w-12 h-12 rounded-2xl bg-gradient-to-tr from-slate-800 to-slate-700 text-white font-bold text-base flex items-center justify-center shadow-md">
                  {getInitials(activeOrder.artisan.user?.name || activeOrder.artisan.workshop_name)}
                </div>
                <div className="text-left">
                  <div className="flex items-center gap-2">
                    <h4 className="font-bold text-slate-900">{activeOrder.artisan.user?.name || activeOrder.artisan.workshop_name}</h4>
                    <span className="px-2 py-0.5 rounded bg-emerald-100 text-emerald-800 text-[10px] font-bold flex items-center gap-1">
                      <ShieldCheck className="w-3 h-3 text-emerald-600" /> Certifié
                    </span>
                  </div>
                  <p className="text-xs text-slate-500">{activeOrder.artisan.trade || activeOrder.artisan.workshop_name}</p>
                  <div className="flex items-center gap-1 mt-1 text-xs text-slate-600">
                    <Star className="w-3.5 h-3.5 fill-amber-400 text-amber-400" />
                    <span className="font-bold">{activeOrder.artisan.rating || '4.9'}</span>
                  </div>
                </div>
              </div>

              <div className="flex items-center gap-3 w-full sm:w-auto">
                {activeOrder.artisan.whatsapp_number && (
                  <a 
                    href={`tel:${activeOrder.artisan.whatsapp_number}`} 
                    className="flex-1 sm:flex-initial px-4 py-2.5 rounded-xl bg-white border border-slate-200 hover:bg-slate-100 text-slate-800 text-xs font-semibold transition-colors flex items-center justify-center gap-2 shadow-2xs"
                  >
                    <PhoneCall className="w-4 h-4 text-emerald-600" />
                    Appeler
                  </a>
                )}
                <Link 
                  to="/dashboard/orders" 
                  className="flex-1 sm:flex-initial px-4 py-2.5 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-semibold transition-colors text-center"
                >
                  Voir détails
                </Link>
              </div>
            </div>
          ) : (
            <div className="mt-4 p-4 rounded-2xl bg-amber-50/50 border border-amber-200/60 flex items-center justify-between text-xs text-amber-800 font-medium">
              <span>Un artisan partenaire est en cours de recherche pour cette commande...</span>
              <Link to="/dashboard/orders" className="font-bold underline text-amber-900">Suivre</Link>
            </div>
          )}
        </div>
      )}

      {/* KPI Stats Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {stats.map((stat, index) => (
          <div key={index} className="bg-white rounded-2xl p-5 shadow-xs border border-slate-200/80 hover:shadow-md transition-shadow">
            <div className="flex items-center justify-between mb-3">
              <span className="text-xs font-semibold text-slate-500">{stat.label}</span>
              <div className={`p-2 rounded-xl border ${stat.bgColor}`}>
                <stat.icon className={`w-5 h-5 ${stat.color}`} />
              </div>
            </div>
            {loading ? (
              <div className="space-y-2 py-1">
                <div className="h-7 w-16 bg-slate-200 animate-pulse rounded-lg" />
                <div className="h-3.5 w-24 bg-slate-100 animate-pulse rounded-md" />
              </div>
            ) : (
              <>
                <p className="text-2xl font-extrabold text-slate-900 tracking-tight">{stat.value}</p>
                <p className="text-xs font-medium text-slate-500 mt-1 flex items-center gap-1">
                  {stat.change}
                </p>
              </>
            )}
          </div>
        ))}
      </div>

      {/* Express Service Dispatch Grid */}
      <div>
        <div className="flex items-center justify-between mb-4">
          <div>
            <h2 className="text-lg font-bold text-slate-900">Commander une intervention rapide</h2>
            <p className="text-xs text-slate-500">Sélectionnez le métier pour une prise en charge immédiate</p>
          </div>
          <Link to="/dashboard/order" className="text-xs font-semibold text-orange-600 hover:underline flex items-center gap-1">
            Voir tous les services <ChevronRight className="w-4 h-4" />
          </Link>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
          {expressServices.map((service, index) => (
            <Link 
              key={index}
              to={`/dashboard/order?service=${encodeURIComponent(service.name)}`} 
              className="bg-white rounded-2xl p-4 border border-slate-200/80 hover:border-orange-500 hover:shadow-md transition-all group flex flex-col justify-between"
            >
              <div className={`w-10 h-10 rounded-xl bg-gradient-to-tr ${service.color} text-white flex items-center justify-center shadow-md mb-3 group-hover:scale-110 transition-transform`}>
                <service.icon className="w-5 h-5" />
              </div>
              <div>
                <h3 className="font-bold text-slate-900 text-sm group-hover:text-orange-600 transition-colors">{service.name}</h3>
                <p className="text-[11px] text-slate-400 line-clamp-1 mt-0.5">{service.desc}</p>
              </div>
              <span className="text-[10px] font-semibold text-orange-600 bg-orange-50 px-2 py-0.5 rounded-full inline-block mt-3 w-max">
                {service.price}
              </span>
            </Link>
          ))}
        </div>
      </div>

      {/* Recent Orders Section */}
      <div className="bg-white rounded-3xl shadow-sm border border-slate-200/80 overflow-hidden">
        <div className="p-6 border-b border-slate-100 flex items-center justify-between">
          <div>
            <h2 className="text-lg font-bold text-slate-900">Historique récent des interventions</h2>
            <p className="text-xs text-slate-500">Vos dernières demandes de dépannage et travaux</p>
          </div>
          <Link to="/dashboard/orders" className="text-xs font-bold text-slate-900 hover:text-orange-600 px-3 py-1.5 rounded-xl border border-slate-200 hover:bg-slate-50 transition-colors">
            Toutes les interventions
          </Link>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm text-slate-600">
            <thead className="bg-slate-50/80 text-[11px] uppercase font-bold text-slate-400 border-b border-slate-100">
              <tr>
                <th className="px-6 py-3.5">Référence</th>
                <th className="px-6 py-3.5">Service</th>
                <th className="px-6 py-3.5">Artisan</th>
                <th className="px-6 py-3.5">Date</th>
                <th className="px-6 py-3.5">Statut</th>
                <th className="px-6 py-3.5">Montant</th>
                <th className="px-6 py-3.5 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {orders.length === 0 ? (
                <tr>
                  <td colSpan="7" className="text-center py-10 text-xs text-slate-400">
                    Aucune intervention enregistrée pour le moment.{' '}
                    <Link to="/dashboard/order" className="text-orange-600 font-bold hover:underline ml-1">
                      Commander un dépannage
                    </Link>
                  </td>
                </tr>
              ) : (
                orders.slice(0, 5).map((order) => (
                  <tr key={order.id} className="hover:bg-slate-50/80 transition-colors">
                    <td className="px-6 py-4 font-mono text-xs font-bold text-slate-900">#{order.order_ref || order.id}</td>
                    <td className="px-6 py-4 font-semibold text-slate-900">{order.service_name || order.domain}</td>
                    <td className="px-6 py-4 text-xs font-medium text-slate-700">
                      {order.artisan?.user?.name || order.artisan?.workshop_name || 'En attente'}
                    </td>
                    <td className="px-6 py-4 text-xs text-slate-500">
                      {order.schedule?.date || (order.created_at ? new Date(order.created_at).toLocaleDateString('fr-FR') : 'Récemment')}
                    </td>
                    <td className="px-6 py-4">{getStatusBadge(order.status)}</td>
                    <td className="px-6 py-4 font-bold text-slate-900 text-xs">
                      {order.financials?.price 
                        ? `${Number(order.financials.price).toLocaleString('fr-FR')} FCFA` 
                        : (order.price ? `${Number(order.price).toLocaleString('fr-FR')} FCFA` : 'Sur devis')}
                    </td>
                    <td className="px-6 py-4 text-right">
                      <Link to="/dashboard/orders" className="text-xs font-semibold text-orange-600 hover:underline">
                        Détails
                      </Link>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Top Artisans Section (Rendered dynamically from API) */}
      {artisans.length > 0 && (
        <div className="bg-gradient-to-br from-slate-900 to-slate-800 rounded-3xl p-6 text-white shadow-lg border border-slate-800">
          <div className="flex items-center justify-between mb-6">
            <div>
              <h2 className="text-lg font-bold text-white flex items-center gap-2">
                <ShieldCheck className="w-5 h-5 text-emerald-400" />
                Artisans recommandés à proximité
              </h2>
              <p className="text-xs text-slate-300">Artisans certifiés et vérifiés sur la plateforme GoRéparr</p>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {artisans.slice(0, 3).map((artisan, index) => (
              <div key={index} className="bg-slate-800/80 border border-slate-700/70 rounded-2xl p-4 flex flex-col justify-between hover:border-orange-500/50 transition-all">
                <div className="flex items-start gap-3 mb-4">
                  <div className="w-10 h-10 rounded-xl bg-orange-500/20 text-orange-400 font-bold text-sm flex items-center justify-center border border-orange-500/30">
                    {getInitials(artisan.workshop_name || artisan.user?.name)}
                  </div>
                  <div>
                    <h3 className="font-bold text-sm text-white">{artisan.workshop_name || artisan.user?.name}</h3>
                    <p className="text-xs text-slate-400">{artisan.trade || artisan.domain}</p>
                    <div className="flex items-center gap-1 mt-1 text-xs text-amber-400">
                      <Star className="w-3.5 h-3.5 fill-amber-400" />
                      <span className="font-bold text-white">{artisan.rating || '4.9'}</span>
                      <span className="text-slate-400">({artisan.completed_jobs_count || 0} missions)</span>
                    </div>
                  </div>
                </div>

                <div className="flex items-center justify-between pt-3 border-t border-slate-700/60 text-xs">
                  <span className="text-slate-400 flex items-center gap-1">
                    <MapPin className="w-3.5 h-3.5 text-slate-500" /> {artisan.city || artisan.neighborhood || 'Bénin'}
                  </span>
                  <Link 
                    to={`/dashboard/order?artisan=${encodeURIComponent(artisan.workshop_name || artisan.user?.name || '')}`}
                    className="text-xs font-bold text-orange-400 hover:text-orange-300 flex items-center gap-1"
                  >
                    Réserver <ChevronRight className="w-3.5 h-3.5" />
                  </Link>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  )
}
