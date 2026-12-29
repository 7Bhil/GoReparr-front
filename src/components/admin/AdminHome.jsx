import { useState, useEffect } from 'react'
import { Link, useOutletContext } from 'react-router-dom'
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
  Wallet,
  Eye,
  Clock,
  CheckCircle2,
  AlertTriangle,
  Activity,
  UserPlus,
  PenTool
} from 'lucide-react'
import { api, getCachedResponse } from '@/services/api'
import TrafficLineChart from './TrafficLineChart'

const extractList = (res) => {
  if (!res) return []
  return Array.isArray(res) ? res : (res.data?.data || res.data || [])
}

export default function AdminHome() {
  const outletContext = useOutletContext() || {}
  const cachedStats = outletContext.adminStats || getCachedResponse('/admin/stats') || null
  const cachedOrders = getCachedResponse('/admin/orders')
  const cachedArtisans = getCachedResponse('/admin/artisans/pending')
  const cachedActivities = getCachedResponse('/admin/activities')

  const [stats, setStats] = useState(cachedStats)
  const [orders, setOrders] = useState(() => extractList(cachedOrders))
  const [pendingArtisans, setPendingArtisans] = useState(() => extractList(cachedArtisans))
  const [activities, setActivities] = useState(() => extractList(cachedActivities))
  const [loading, setLoading] = useState(() => !cachedStats && !cachedOrders)
  const [trafficPeriod, setTrafficPeriod] = useState(7)
  const [trafficLoading, setTrafficLoading] = useState(false)
  const [customVisits, setCustomVisits] = useState(null)
  const [isUnauthenticated, setIsUnauthenticated] = useState(false)

  useEffect(() => {
    if (outletContext.adminStats) {
      setStats(outletContext.adminStats)
      setLoading(false)
    }
  }, [outletContext.adminStats])

  useEffect(() => {
    let isMounted = true

    Promise.all([
      api.get('/admin/stats', { staleTimeMs: 15000 }).catch(err => {
        if (err.status === 401) setIsUnauthenticated(true)
        return null
      }),
      api.get('/admin/orders', { staleTimeMs: 15000 }).catch(() => null),
      api.get('/admin/artisans/pending', { staleTimeMs: 15000 }).catch(() => null),
      api.get('/admin/activities', { staleTimeMs: 15000 }).catch(() => null)
    ]).then(([statsData, ordersData, artisansData, activitiesData]) => {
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

      if (activitiesData) {
        const actList = Array.isArray(activitiesData) 
          ? activitiesData 
          : (activitiesData.data?.data || activitiesData.data || [])
        setActivities(actList)
      }
    }).finally(() => {
      if (isMounted) setLoading(false)
    })

    return () => { isMounted = false }
  }, [])

  const statsObj = stats?.data?.data || stats?.data || stats
  const saspayWallet = statsObj?.financials?.saspay_wallet

  // Support visits or visitors structure from API (use customVisits when period changes)
  const visitsData = customVisits || statsObj?.visits || statsObj?.visitors || null
  const visitsToday = visitsData?.today?.views ?? visitsData?.today ?? 0
  const visitsTodayUnique = visitsData?.today?.unique_visitors ?? 0
  const visitsPeriodViews = visitsData?.period?.views ?? visitsData?.last_7_days?.views ?? visitsToday
  const visitsPeriodUnique = visitsData?.period?.unique_visitors ?? visitsData?.last_7_days?.unique_visitors ?? visitsTodayUnique
  const visitsTotal = visitsData?.total?.views ?? visitsData?.total ?? 0
  const chartPoints = visitsData?.period?.chart || visitsData?.last_7_days?.chart || []

  const handlePeriodChange = async (days) => {
    setTrafficPeriod(days)
    setTrafficLoading(true)
    try {
      const res = await api.get(`/admin/stats?visit_days=${days}`)
      const newStats = res?.data?.data || res?.data || res
      if (newStats?.visits) {
        setCustomVisits(newStats.visits)
      }
    } catch (err) {
      console.warn('[AdminHome] Failed to load traffic period stats:', err)
    } finally {
      setTrafficLoading(false)
    }
  }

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
      label: 'Consultations SaaS',
      value: visitsData ? Number(visitsToday).toLocaleString('fr-FR') : '0',
      change: visitsData ? `${Number(visitsTodayUnique).toLocaleString('fr-FR')} uniques (${Number(visitsTotal).toLocaleString('fr-FR')} total)` : 'Suivi en temps réel',
      isUp: true,
      icon: Eye,
      color: 'text-cyan-600',
      bgColor: 'bg-cyan-50 border-cyan-200'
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

  // Derived or explicit recent activities feed
  const displayActivities = (() => {
    // 1. If backend explicitly provides activities
    if (activities && activities.length > 0) {
      return activities
    }
    if (statsObj?.recent_activities && Array.isArray(statsObj.recent_activities) && statsObj.recent_activities.length > 0) {
      return statsObj.recent_activities
    }

    // 2. Dynamic synthesis fallback from real loaded data (orders & pending artisans)
    const synthesized = []

    if (orders && orders.length > 0) {
      orders.forEach(order => {
        let actType = 'order_created'
        let actTitle = `Nouvelle commande ${order.order_ref || '#' + order.id}`
        let actStatus = order.status || 'en_attente'

        if (order.status === 'terminee' || order.paid_at) {
          actType = 'order_paid'
          actTitle = `Paiement validé ${order.order_ref || '#' + order.id}`
        } else if (order.status === 'en_cours') {
          actType = 'order_in_progress'
          actTitle = `Mission en cours ${order.order_ref || '#' + order.id}`
        }

        synthesized.push({
          id: `order-${order.id}`,
          type: actType,
          title: actTitle,
          description: `${order.service_name || 'Prestation'} • ${order.client?.name || 'Client'} (${order.city || 'Bénin'})`,
          link: '/go/orders',
          status: actStatus,
          created_at: order.created_at,
          time_ago: order.created_at ? new Date(order.created_at).toLocaleDateString('fr-FR', { hour: '2-digit', minute: '2-digit' }) : 'Récemment'
        })
      })
    }

    if (pendingArtisans && pendingArtisans.length > 0) {
      pendingArtisans.forEach(art => {
        synthesized.push({
          id: `artisan-${art.id}`,
          type: 'artisan_registered',
          title: 'Inscription artisan pro',
          description: `${art.user?.name || art.workshop_name || 'Artisan'} • ${art.trade || art.domain || 'Métier'} en attente de validation`,
          link: '/go/artisans',
          status: 'pending',
          created_at: art.created_at,
          time_ago: art.created_at ? new Date(art.created_at).toLocaleDateString('fr-FR', { hour: '2-digit', minute: '2-digit' }) : 'Récemment'
        })
      })
    }

    return synthesized.sort((a, b) => {
      if (a.created_at && b.created_at) {
        return new Date(b.created_at).getTime() - new Date(a.created_at).getTime()
      }
      return 0
    }).slice(0, 7)
  })()

  // Helper config for activity styling by type
  const getActivityBadge = (type) => {
    switch (type) {
      case 'order_paid':
      case 'payment_success':
        return {
          icon: CreditCard,
          iconBg: 'bg-emerald-100 text-emerald-700',
          badgeBg: 'bg-emerald-50 text-emerald-700 border-emerald-200',
          badgeText: 'Paiement Sécurisé'
        }
      case 'artisan_registered':
      case 'artisan_pending':
        return {
          icon: UserPlus,
          iconBg: 'bg-amber-100 text-amber-700',
          badgeBg: 'bg-amber-50 text-amber-700 border-amber-200',
          badgeText: 'Inscription Pro'
        }
      case 'artisan_approved':
        return {
          icon: UserCheck,
          iconBg: 'bg-blue-100 text-blue-700',
          badgeBg: 'bg-blue-50 text-blue-700 border-blue-200',
          badgeText: 'Artisan Validé'
        }
      case 'order_in_progress':
        return {
          icon: Wrench,
          iconBg: 'bg-orange-100 text-orange-700',
          badgeBg: 'bg-orange-50 text-orange-700 border-orange-200',
          badgeText: 'En Intervention'
        }
      case 'order_created':
      default:
        return {
          icon: ShoppingBag,
          iconBg: 'bg-cyan-100 text-cyan-700',
          badgeBg: 'bg-cyan-50 text-cyan-700 border-cyan-200',
          badgeText: 'Nouvelle Demande'
        }
    }
  }

  return (
    <div className="space-y-8 text-left">
      
      {/* Warning banner if unauthenticated */}
      {isUnauthenticated && (
        <div className="p-4 rounded-2xl bg-amber-50 border border-amber-200 text-amber-800 text-xs font-semibold flex items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <AlertCircle className="w-5 h-5 text-amber-600 shrink-0" />
            <span>Session administrateur non-authentifiée. Connectez-vous avec un compte administrateur autorisé pour charger les données de la base.</span>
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
          <h1 className="text-2xl sm:text-3xl font-black tracking-tight text-white font-heading">Tableau de Bord Général</h1>
          <p className="text-xs text-slate-300 font-sans">Surveillance du dispatch GPS, des commandes, des consultations et des validations d'artisans en temps réel.</p>
        </div>

        <div className="relative z-10 flex flex-wrap items-center gap-3">
          <Link to="/go/artisans">
            <button className="px-4 py-2.5 rounded-2xl bg-orange-500 hover:bg-orange-600 text-white font-extrabold text-xs shadow-md transition-all flex items-center gap-2">
              <UserCheck className="w-4 h-4" />
              <span>Valider les artisans ({pendingArtisans.length})</span>
            </button>
          </Link>
          <Link to="/redaction">
            <button className="px-4 py-2.5 rounded-2xl bg-white/10 hover:bg-white/20 text-white font-extrabold text-xs border border-white/20 transition-all flex items-center gap-2">
              <PenTool className="w-4 h-4 text-orange-400" />
              <span>Publications &amp; Blog</span>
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
                    <p className="text-2xl font-black text-slate-900 tracking-tight font-heading">{kpi.value}</p>
                    <p className="text-xs font-semibold text-emerald-600 mt-1 flex items-center gap-1 font-sans">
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

      {/* Priority Attention Strip */}
      {(() => {
        const waitingOrdersCount = orders.filter((o) => o.status === 'en_attente').length
        const unpaidOrdersCount = orders.filter(
          (o) => (o.status === 'terminee' || o.status === 'termine') && !o.paid_at && !o.payment_ref
        ).length
        const pendingArtisansCount = pendingArtisans.length

        const alerts = [
          {
            id: 'artisans',
            count: pendingArtisansCount,
            label: `${pendingArtisansCount} dossier(s) artisan à valider`,
            to: '/go/artisans',
            tone: 'bg-amber-50 border-amber-200 text-amber-900',
          },
          {
            id: 'waiting-orders',
            count: waitingOrdersCount,
            label: `${waitingOrdersCount} commande(s) sans artisan assigné`,
            to: '/go/orders',
            tone: 'bg-blue-50 border-blue-200 text-blue-900',
          },
          {
            id: 'unpaid-orders',
            count: unpaidOrdersCount,
            label: `${unpaidOrdersCount} paiement(s) en attente de règlement`,
            to: '/go/transactions',
            tone: 'bg-rose-50 border-rose-200 text-rose-900',
          },
        ].filter((a) => a.count > 0)

        if (loading || alerts.length === 0) return null

        return (
          <div className="bg-white p-5 rounded-3xl border border-amber-200/80 shadow-xs space-y-3">
            <div className="flex items-center gap-2 text-xs font-extrabold uppercase tracking-wider text-amber-800 font-heading">
              <AlertTriangle className="w-4 h-4 text-amber-600" />
              <span>Éléments nécessitant votre attention</span>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
              {alerts.map((item) => (
                <Link
                  key={item.id}
                  to={item.to}
                  className={`p-3.5 rounded-2xl border flex items-center justify-between gap-2 text-xs font-bold transition-shadow hover:shadow-xs ${item.tone}`}
                >
                  <span>{item.label}</span>
                  <ChevronRight className="w-4 h-4 shrink-0" />
                </Link>
              ))}
            </div>
          </div>
        )
      })()}

      {/* Traffic Analytics Section */}
      <div className="bg-white p-6 sm:p-8 rounded-3xl border border-slate-200/80 shadow-xs space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-100 pb-4">
          <div className="flex items-center gap-3">
            <div className="p-2.5 rounded-2xl bg-cyan-50 border border-cyan-200 text-cyan-600">
              <Eye className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-lg font-black text-slate-900 font-heading">Analyse du Trafic & Visiteurs</h2>
              <p className="text-xs text-slate-500 font-sans">Fréquentation de la plateforme en temps réel et visiteurs uniques</p>
            </div>
          </div>

          {/* Period selector */}
          <div className="flex items-center gap-1.5 p-1 bg-slate-100 rounded-2xl text-xs font-extrabold font-sans">
            <button
              onClick={() => handlePeriodChange(7)}
              disabled={trafficLoading}
              className={`px-3 py-1.5 rounded-xl transition-all ${
                trafficPeriod === 7 
                  ? 'bg-white text-slate-900 shadow-xs' 
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              7 jours
            </button>
            <button
              onClick={() => handlePeriodChange(30)}
              disabled={trafficLoading}
              className={`px-3 py-1.5 rounded-xl transition-all ${
                trafficPeriod === 30 
                  ? 'bg-white text-slate-900 shadow-xs' 
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              30 jours
            </button>
            <button
              onClick={() => handlePeriodChange('all')}
              disabled={trafficLoading}
              className={`px-3 py-1.5 rounded-xl transition-all ${
                trafficPeriod === 'all' 
                  ? 'bg-white text-slate-900 shadow-xs' 
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Tout
            </button>
          </div>
        </div>

        {/* Traffic Summary Metrics */}
        <div className="grid grid-cols-1 sm:grid-cols-4 gap-4 font-sans">
          <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200/80">
            <span className="text-[11px] font-bold text-slate-400 uppercase tracking-wider">Aujourd'hui (Vues)</span>
            <p className="text-xl font-black text-slate-900 mt-1 font-heading">
              {Number(visitsToday).toLocaleString('fr-FR')}
            </p>
            <span className="text-[10px] text-slate-500 font-semibold mt-0.5 block">
              {Number(visitsTodayUnique).toLocaleString('fr-FR')} visiteurs uniques
            </span>
          </div>

          <div className="p-4 rounded-2xl bg-cyan-50/50 border border-cyan-100">
            <span className="text-[11px] font-bold text-cyan-700 uppercase tracking-wider">Période choisie (Vues)</span>
            <p className="text-xl font-black text-cyan-900 mt-1 font-heading">
              {Number(visitsPeriodViews).toLocaleString('fr-FR')}
            </p>
            <span className="text-[10px] text-cyan-600 font-semibold mt-0.5 block">
              Cumul sur {trafficPeriod === 'all' ? 'tout l\'historique' : `${trafficPeriod} jours`}
            </span>
          </div>

          <div className="p-4 rounded-2xl bg-emerald-50/50 border border-emerald-100">
            <span className="text-[11px] font-bold text-emerald-700 uppercase tracking-wider">Visiteurs uniques</span>
            <p className="text-xl font-black text-emerald-900 mt-1 font-heading">
              {Number(visitsPeriodUnique).toLocaleString('fr-FR')}
            </p>
            <span className="text-[10px] text-emerald-600 font-semibold mt-0.5 block">
              Appareils distincts détectés
            </span>
          </div>

          <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200/80">
            <span className="text-[11px] font-bold text-slate-400 uppercase tracking-wider">Total Historique</span>
            <p className="text-xl font-black text-slate-900 mt-1 font-heading">
              {Number(visitsTotal).toLocaleString('fr-FR')}
            </p>
            <span className="text-[10px] text-slate-500 font-semibold mt-0.5 block">
              Toutes consultations confondues
            </span>
          </div>
        </div>

        {/* Courbe d'évolution des visiteurs */}
        <div className="pt-2">
          <div className="flex items-center justify-between text-xs text-slate-500 font-semibold mb-3">
            <span>Évolution journalière (Pages vues / Visiteurs uniques)</span>
            {trafficLoading && <span className="text-orange-500 text-[11px] animate-pulse">Actualisation...</span>}
          </div>

          <TrafficLineChart points={chartPoints} />
        </div>
      </div>

      {/* Main Charts & Live Feed Row */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        
        {/* Left Column (8 cols): Realtime Interventions Feed */}
        <div className="lg:col-span-8 bg-white p-6 sm:p-8 rounded-3xl border border-slate-200/80 shadow-xs space-y-6">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-lg font-black text-slate-900 font-heading">Interventions en temps réel</h2>
              <p className="text-xs text-slate-500 font-sans">Flux des dépannages enregistrés sur la plateforme</p>
            </div>
            <Link to="/go/orders" className="text-xs font-bold text-orange-600 hover:underline flex items-center gap-1 font-sans">
              <span>Voir tout</span>
              <ChevronRight className="w-4 h-4" />
            </Link>
          </div>

          {loading ? (
            <div className="py-8 text-center text-xs text-slate-400 animate-pulse font-sans">
              Chargement des interventions réelles...
            </div>
          ) : orders.length === 0 ? (
            <div className="py-12 text-center space-y-2 border border-dashed border-slate-200 rounded-2xl font-sans">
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
              <h2 className="text-base font-black text-slate-900 font-heading">Artisans à valider</h2>
              <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-amber-100 text-amber-800 font-sans">
                {pendingArtisans.length} dossier{pendingArtisans.length > 1 ? 's' : ''}
              </span>
            </div>

            {loading ? (
              <div className="py-6 text-center text-xs text-slate-400 font-sans">Chargement...</div>
            ) : pendingArtisans.length === 0 ? (
              <div className="py-8 text-center border border-dashed border-slate-200 rounded-2xl space-y-1 font-sans">
                <ShieldCheck className="w-6 h-6 text-emerald-500 mx-auto" />
                <p className="text-xs font-bold text-slate-700">Aucun dossier en attente</p>
                <p className="text-[10px] text-slate-400">Tous les artisans inscrits ont été traités.</p>
              </div>
            ) : (
              <div className="space-y-3 font-sans">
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
            <button className="w-full py-3 rounded-2xl bg-slate-900 hover:bg-slate-800 text-white font-extrabold text-xs shadow transition-all flex items-center justify-center gap-2 font-sans">
              <span>Accéder à la modération complète</span>
              <ArrowUpRight className="w-4 h-4" />
            </button>
          </Link>
        </div>

      </div>

      {/* Platform Recent Activity Feed Section */}
      <div className="bg-white p-6 sm:p-8 rounded-3xl border border-slate-200/80 shadow-xs space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-100 pb-4">
          <div className="flex items-center gap-3">
            <div className="p-2.5 rounded-2xl bg-orange-50 border border-orange-200 text-orange-600">
              <Activity className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-lg font-black text-slate-900 font-heading">Activité Récente de la Plateforme</h2>
              <p className="text-xs text-slate-500 font-sans">Flux dynamique des commandes, inscriptions pros et règlements enregistrés</p>
            </div>
          </div>
          <div className="flex items-center gap-2 text-xs font-semibold text-slate-500 font-sans">
            <Clock className="w-4 h-4 text-slate-400" />
            <span>Mise à jour en temps réel</span>
          </div>
        </div>

        {loading ? (
          <div className="py-8 text-center text-xs text-slate-400 animate-pulse font-sans">
            Chargement du journal d'activité...
          </div>
        ) : displayActivities.length === 0 ? (
          <div className="py-12 text-center space-y-2 border border-dashed border-slate-200 rounded-2xl font-sans">
            <Clock className="w-8 h-8 text-slate-300 mx-auto" />
            <p className="text-xs font-bold text-slate-700">Aucune activité récente</p>
            <p className="text-[11px] text-slate-400">Le journal d'événements de la plateforme s'actualisera dès la prochaine interaction.</p>
          </div>
        ) : (
          <div className="space-y-4">
            {displayActivities.map((act) => {
              const badgeInfo = getActivityBadge(act.type)
              const BadgeIcon = badgeInfo.icon
              const targetLink = act.link || (act.type?.includes('artisan') ? '/go/artisans' : '/go/orders')

              return (
                <div 
                  key={act.id || `${act.type}-${act.title}`} 
                  className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 p-4 rounded-2xl border border-slate-100 bg-slate-50/40 hover:bg-slate-50 hover:border-slate-200 transition-all font-sans"
                >
                  <div className="flex items-start sm:items-center gap-3.5">
                    <div className={`p-2.5 rounded-2xl shrink-0 ${badgeInfo.iconBg}`}>
                      <BadgeIcon className="w-5 h-5" />
                    </div>

                    <div className="space-y-0.5">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="text-xs font-extrabold text-slate-900 font-heading">{act.title}</span>
                        <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full border ${badgeInfo.badgeBg}`}>
                          {badgeInfo.badgeText}
                        </span>
                      </div>
                      <p className="text-xs text-slate-600 font-medium">
                        {act.description}
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center justify-between sm:justify-end gap-3 pl-11 sm:pl-0">
                    <span className="text-[11px] text-slate-400 font-mono whitespace-nowrap flex items-center gap-1">
                      <Clock className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                      {act.time_ago || 'Récemment'}
                    </span>
                    <Link to={targetLink}>
                      <button className="px-3 py-1.5 rounded-xl bg-white hover:bg-slate-100 border border-slate-200 text-slate-700 text-xs font-bold transition-colors flex items-center gap-1 shrink-0">
                        <span>Voir</span>
                        <ChevronRight className="w-3.5 h-3.5 text-slate-400" />
                      </button>
                    </Link>
                  </div>
                </div>
              )
            })}
          </div>
        )}
      </div>

    </div>
  )
}
