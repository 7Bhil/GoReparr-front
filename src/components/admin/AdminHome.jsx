import { useState, useEffect } from 'react'
import { Link } from 'react-router-dom'
import { 
  ShoppingBag, 
  UserCheck, 
  Users, 
  CreditCard, 
  TrendingUp, 
  MapPin, 
  ShieldCheck,
  Wrench,
  ChevronRight,
  ArrowUpRight,
  AlertCircle,
  Wallet
} from 'lucide-react'
import { api } from '@/services/api'

export default function AdminHome() {
  const [stats, setStats] = useState(null)
  const [orders, setOrders] = useState([])
  const [pendingArtisans, setPendingArtisans] = useState([])
  const [loading, setLoading] = useState(true)
  const [isUnauthenticated, setIsUnauthenticated] = useState(false)

  useEffect(() => {
    let isMounted = true

    Promise.all([
      api.get('/admin/stats').catch(err => {
        if (err.status === 401) setIsUnauthenticated(true)
        return null
      }),
      api.get('/admin/orders').catch(() => null),
      api.get('/admin/artisans/pending').catch(() => null)
    ]).then(([statsData, ordersData, artisansData]) => {
      if (!isMounted) return

      if (statsData) {
        setStats(statsData)
        setIsUnauthenticated(false)
      }
      
      if (ordersData) {
        setOrders(Array.isArray(ordersData) ? ordersData : ordersData.data || [])
      }

      if (artisansData) {
        setPendingArtisans(Array.isArray(artisansData) ? artisansData : artisansData.data || [])
      }
    }).finally(() => {
      if (isMounted) setLoading(false)
    })

    return () => { isMounted = false }
  }, [])

  const statsObj = stats?.data?.data || stats?.data || stats
  const saspayWallet = statsObj?.financials?.saspay_wallet

  const kpis = [
    { 
      label: 'Total Commandes', 
      value: statsObj?.orders?.total !== undefined ? statsObj.orders.total.toString() : (statsObj?.total_orders?.toString() || '0'), 
      change: statsObj?.orders ? `${statsObj.orders.en_cours || 0} en cours` : 'Données réelles DB', 
      isUp: true, 
      icon: ShoppingBag, 
      color: 'text-blue-600', 
      bgColor: 'bg-blue-50 border-blue-200' 
    },
    { 
      label: 'Artisans Approuvés', 
      value: statsObj?.artisans?.approved !== undefined ? statsObj.artisans.approved.toString() : (statsObj?.total_approved_artisans?.toString() || '0'), 
      change: statsObj?.artisans ? `${statsObj.artisans.pending || 0} en attente` : '0 en attente', 
      isUp: true, 
      icon: UserCheck, 
      color: 'text-emerald-600', 
      bgColor: 'bg-emerald-50 border-emerald-200' 
    },
    { 
      label: 'Total Clients', 
      value: statsObj?.users?.total_clients !== undefined ? statsObj.users.total_clients.toString() : (statsObj?.total_clients?.toString() || '0'), 
      change: statsObj?.users ? `${statsObj.users.total_clients} inscrits` : '0 actifs', 
      isUp: true, 
      icon: Users, 
      color: 'text-purple-600', 
      bgColor: 'bg-purple-50 border-purple-200' 
    },
    { 
      label: 'Commission Nette (15%)', 
      value: statsObj?.financials ? `${Number(statsObj.financials.net_commission_goreparr || 0).toLocaleString('fr-FR')} FCFA` : '0 FCFA', 
      change: statsObj?.financials ? `Volume: ${Number(statsObj.financials.gmv_total || 0).toLocaleString('fr-FR')} FCFA` : 'Volume: 0 FCFA', 
      isUp: true, 
      icon: CreditCard, 
      color: 'text-orange-600', 
      bgColor: 'bg-orange-50 border-orange-200' 
    },
    {
      label: 'Solde En Direct SasPay',
      value: saspayWallet?.available_amount !== undefined 
        ? `${Number(saspayWallet.available_amount).toLocaleString('fr-FR')} FCFA` 
        : 'Non synchronisé',
      change: saspayWallet?.pending_amount > 0 
        ? `En cours: ${Number(saspayWallet.pending_amount).toLocaleString('fr-FR')} FCFA` 
        : (saspayWallet ? 'Compte Séquestre Bénin (BJ)' : 'En attente clé SasPay'),
      isUp: true,
      icon: Wallet,
      color: 'text-amber-600',
      bgColor: 'bg-amber-50 border-amber-200'
    }
  ]

  return (
    <div className="space-y-8 text-left">
      
      {/* Warning banner if unauthenticated */}
      {isUnauthenticated && (
        <div className="p-4 rounded-2xl bg-amber-50 border border-amber-200 text-amber-800 text-xs font-semibold flex items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <AlertCircle className="w-5 h-5 text-amber-600 shrink-0" />
            <span>Session administrateur non-authentifiée. Connectez-vous avec <strong>admin / admin123</strong> pour charger les données réelles de la base de données.</span>
          </div>
          <Link to="/login">
            <button className="px-3 py-1.5 rounded-xl bg-amber-600 text-white font-extrabold text-[11px] hover:bg-amber-700 transition-colors">
              Se connecter Admin
            </button>
          </Link>
        </div>
      )}

      {/* Top Banner Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-slate-900 text-white p-6 sm:p-8 rounded-3xl border border-slate-800 shadow-lg relative overflow-hidden">
        <div className="relative z-10 space-y-1">
          <span className="text-xs font-mono font-bold uppercase tracking-wider text-orange-400">Vue d'ensemble Réseau</span>
          <h1 className="text-2xl sm:text-3xl font-black tracking-tight text-white">Tableau de Bord Général</h1>
          <p className="text-xs text-slate-300">Surveillance du dispatch GPS, des commandes et des validations d'artisans en temps réel.</p>
        </div>

        <div className="relative z-10 flex items-center gap-3">
          <Link to="/go/artisans">
            <button className="px-4 py-2.5 rounded-2xl bg-orange-500 hover:bg-orange-600 text-white font-extrabold text-xs shadow-md transition-all flex items-center gap-2">
              <UserCheck className="w-4 h-4" />
              <span>Valider les artisans ({pendingArtisans.length})</span>
            </button>
          </Link>
        </div>
      </div>

      {/* KPI Cards Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5 gap-5">
        {kpis.map((kpi, idx) => {
          const Icon = kpi.icon
          return (
            <div key={idx} className="bg-white p-6 rounded-3xl border border-slate-200/80 shadow-xs flex flex-col justify-between">
              <div className="flex items-center justify-between mb-4">
                <span className="text-xs font-bold text-slate-500">{kpi.label}</span>
                <div className={`p-2.5 rounded-2xl ${kpi.bgColor}`}>
                  <Icon className={`w-5 h-5 ${kpi.color}`} />
                </div>
              </div>

              <div>
                {loading ? (
                  <div className="space-y-2 py-1">
                    <div className="h-7 w-24 bg-slate-200 animate-pulse rounded-lg" />
                    <div className="h-3.5 w-32 bg-slate-100 animate-pulse rounded-md" />
                  </div>
                ) : (
                  <>
                    <p className="text-2xl font-black text-slate-900 tracking-tight">{kpi.value}</p>
                    <p className="text-xs font-semibold text-emerald-600 mt-1 flex items-center gap-1">
                      <TrendingUp className="w-3.5 h-3.5" />
                      <span>{kpi.change}</span>
                    </p>
                  </>
                )}
              </div>
            </div>
          )
        })}
      </div>

      {/* Main Charts & Live Feed Row */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        
        {/* Left Column (8 cols): Realtime Interventions Feed */}
        <div className="lg:col-span-8 bg-white p-6 sm:p-8 rounded-3xl border border-slate-200/80 shadow-xs space-y-6">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-lg font-black text-slate-900">Interventions en temps réel</h2>
              <p className="text-xs text-slate-500">Flux des dépannages enregistrés sur la plateforme</p>
            </div>
            <Link to="/go/orders" className="text-xs font-bold text-orange-600 hover:underline flex items-center gap-1">
              <span>Voir tout</span>
              <ChevronRight className="w-4 h-4" />
            </Link>
          </div>

          {loading ? (
            <div className="py-8 text-center text-xs text-slate-400 animate-pulse">
              Chargement des interventions réelles...
            </div>
          ) : orders.length === 0 ? (
            <div className="py-12 text-center space-y-2 border border-dashed border-slate-200 rounded-2xl">
              <Wrench className="w-8 h-8 text-slate-300 mx-auto" />
              <p className="text-xs font-bold text-slate-600">Aucune commande enregistrée pour le moment.</p>
              <p className="text-[11px] text-slate-400">Les nouvelles demandes clients s'afficheront automatiquement ici.</p>
            </div>
          ) : (
            <div className="divide-y divide-slate-100">
              {orders.slice(0, 5).map((order) => (
                <div key={order.id || order.order_ref} className="py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4 hover:bg-slate-50/50 transition-colors rounded-2xl px-2">
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-2xl bg-orange-500/10 text-orange-600 flex items-center justify-center font-extrabold text-xs shrink-0">
                      <Wrench className="w-5 h-5" />
                    </div>
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="font-mono font-bold text-xs text-slate-900">{order.order_ref || `GR-${order.id}`}</span>
                        <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${
                          String(order.urgency).toLowerCase() === 'urgent' ? 'bg-red-100 text-red-700' : 'bg-slate-100 text-slate-600'
                        }`}>
                          {order.urgency || 'Normal'}
                        </span>
                      </div>
                      <p className="text-xs font-bold text-slate-800 mt-0.5">
                        {order.client?.name || order.service_name || 'Client GoRéparr'} &bull; <span className="text-slate-500 font-normal">{order.artisan?.user?.name || order.domain || 'Sans artisan'}</span>
                      </p>
                      <p className="text-[11px] text-slate-400 flex items-center gap-1 mt-0.5">
                        <MapPin className="w-3 h-3 text-orange-500" /> {order.city || 'Porto-Novo'} {order.neighborhood ? `(${order.neighborhood})` : ''}
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center justify-between sm:justify-end gap-3">
                    <span className={`px-3 py-1 rounded-full text-xs font-bold ${
                      order.status === 'en_cours' ? 'bg-amber-100 text-amber-800' :
                      order.status === 'en_attente' ? 'bg-red-100 text-red-700' : 'bg-emerald-100 text-emerald-800'
                    }`}>
                      {order.status === 'en_cours' ? 'En cours' : order.status === 'en_attente' ? 'En attente' : 'Terminée'}
                    </span>
                    <Link to="/go/orders">
                      <button className="p-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold transition-colors">
                        Gérer
                      </button>
                    </Link>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Right Column (4 cols): Pending Artisan Verification Widget */}
        <div className="lg:col-span-4 bg-white p-6 rounded-3xl border border-slate-200/80 shadow-xs space-y-6 flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-base font-black text-slate-900">Artisans à valider</h2>
              <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-amber-100 text-amber-800">
                {pendingArtisans.length} dossier{pendingArtisans.length > 1 ? 's' : ''}
              </span>
            </div>

            {loading ? (
              <div className="py-6 text-center text-xs text-slate-400">Chargement...</div>
            ) : pendingArtisans.length === 0 ? (
              <div className="py-8 text-center border border-dashed border-slate-200 rounded-2xl space-y-1">
                <ShieldCheck className="w-6 h-6 text-emerald-500 mx-auto" />
                <p className="text-xs font-bold text-slate-700">Aucun dossier en attente</p>
                <p className="text-[10px] text-slate-400">Tous les artisans inscrits ont été traités.</p>
              </div>
            ) : (
              <div className="space-y-3">
                {pendingArtisans.map((artisan) => (
                  <div key={artisan.id} className="p-3.5 rounded-2xl bg-slate-50 border border-slate-200/80 space-y-2">
                    <div className="flex items-center justify-between">
                      <p className="text-xs font-extrabold text-slate-900">{artisan.user?.name || artisan.workshop_name}</p>
                      <span className="text-[10px] font-bold text-amber-600 bg-amber-50 px-2 py-0.5 rounded border border-amber-200">En attente</span>
                    </div>
                    <p className="text-[11px] text-slate-600 font-medium">{artisan.trade || artisan.domain}</p>
                    <p className="text-[10px] text-emerald-700 font-semibold flex items-center gap-1">
                      <ShieldCheck className="w-3 h-3 text-emerald-600" /> IFU: {artisan.ifu_number || 'Non renseigné'}
                    </p>
                  </div>
                ))}
              </div>
            )}
          </div>

          <Link to="/go/artisans" className="w-full pt-2">
            <button className="w-full py-3 rounded-2xl bg-slate-900 hover:bg-slate-800 text-white font-extrabold text-xs shadow transition-all flex items-center justify-center gap-2">
              <span>Accéder à la modération complète</span>
              <ArrowUpRight className="w-4 h-4" />
            </button>
          </Link>
        </div>

      </div>

    </div>
  )
}
