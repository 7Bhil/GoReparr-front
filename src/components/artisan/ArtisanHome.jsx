import { useState, useEffect } from 'react'
import { Link } from 'react-router-dom'
import { 
  Radio, 
  Wallet, 
  CheckCircle2, 
  Star, 
  Clock, 
  Wrench,
  TrendingUp, 
  ShieldCheck
} from 'lucide-react'
import { useAuth } from '@/context/AuthContext'
import { api, getCachedResponse } from '@/services/api'
import PushNotificationCard from '@/components/artisan/PushNotificationCard'
import { resolveOrderCommission } from '@/utils/commission'

export default function ArtisanHome() {
  const { user } = useAuth()
  const cachedProfile = getCachedResponse('/artisan/profile')
  const cachedOrders = getCachedResponse('/orders')

  const [artisan, setArtisan] = useState(() =>
    cachedProfile ? (cachedProfile.artisan || cachedProfile.data || cachedProfile) : null
  )
  const [orders, setOrders] = useState(() =>
    cachedOrders ? (Array.isArray(cachedOrders) ? cachedOrders : (cachedOrders.orders || cachedOrders.data || [])) : []
  )
  const [loading, setLoading] = useState(() => !cachedProfile && !cachedOrders)

  useEffect(() => {
    let isMounted = true
    Promise.all([
      api.get('/artisan/profile', { staleTimeMs: 15000 }).catch(() => null),
      api.get('/orders', { staleTimeMs: 15000 }).catch(() => [])
    ]).then(([profileRes, ordersRes]) => {
      if (!isMounted) return
      if (profileRes) {
        setArtisan(profileRes.artisan || profileRes.data || profileRes)
      }
      const orderList = Array.isArray(ordersRes) ? ordersRes : (ordersRes.orders || ordersRes.data || [])
      setOrders(orderList)
    }).finally(() => {
      if (isMounted) setLoading(false)
    })

    return () => { isMounted = false }
  }, [])

  const pendingRequests = orders.filter(o => o.status === 'en_attente')
  const acceptedJobs = orders.filter((o) => ['assigne', 'en_cours', 'en_route', 'sur_place'].includes(o.status))
  const completedJobs = orders.filter((o) => ['terminee', 'termine', 'cloturee'].includes(o.status))

  const totalEarnings = completedJobs.reduce((acc, o) => {
    const { netAmount, price } = resolveOrderCommission(o)
    return acc + (netAmount ?? price ?? 0)
  }, 0)

  const latestRate = completedJobs
    .map((o) => resolveOrderCommission(o).commissionRatePercent)
    .find((r) => r !== null && r !== undefined)

  const artisanName = user?.name || artisan?.workshop_name || 'Artisan GoRéparr'
  const isOnline = artisan ? Boolean(artisan.is_available) : false
  const isApproved = artisan?.verification_status === 'approved'
  const hasRealRating = Boolean(artisan?.rating && Number(artisan?.reviews_count ?? 1) > 0)

  return (
    <div className="space-y-6 text-left">
      
      {/* Header Banner */}
      <div className="bg-[#0E3864] rounded-3xl p-6 sm:p-7 text-white border border-slate-700/60 shadow-lg flex flex-col lg:flex-row items-start lg:items-center justify-between gap-5 font-sans">
        <div className="space-y-2">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white/10 text-xs font-extrabold border border-white/15">
            <span className={`w-2 h-2 rounded-full ${isOnline ? 'bg-emerald-400 animate-pulse' : 'bg-slate-400'}`}></span>
            <span>{loading ? 'Chargement...' : isOnline ? 'Disponible (En ligne)' : 'Hors ligne'}</span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-black text-white tracking-tight font-heading">
            Bonjour, {artisanName}
          </h1>
          <p className="text-sm text-slate-200">
            {loading
              ? 'Synchronisation de vos demandes...'
              : pendingRequests.length > 0
              ? `Vous avez ${pendingRequests.length} demande(s) d'intervention en attente.`
              : 'Aucune nouvelle demande en attente pour le moment.'}
          </p>
        </div>

        <Link to="/artisans/requests" className="shrink-0">
          <button className="px-5 py-3 rounded-2xl bg-[#FD6D00] hover:bg-[#E06000] text-white font-extrabold text-xs shadow-md transition-colors flex items-center gap-2 font-heading">
            <Radio className="w-4 h-4" />
            <span>Missions disponibles ({pendingRequests.length})</span>
          </button>
        </Link>
      </div>

      {/* Push Notification Offline Alert Banner */}
      <PushNotificationCard />

      {/* KPI Cards Grid (Données réelles uniquement) */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white p-5 rounded-2xl border border-slate-200/90 shadow-xs space-y-2">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-slate-500 uppercase tracking-wider">Gains Nets</span>
            <div className="p-2 rounded-xl bg-emerald-100 text-emerald-600">
              <Wallet className="w-5 h-5" />
            </div>
          </div>
          <p className="text-2xl font-black text-slate-900 tabular-nums">
            {loading ? '...' : `${totalEarnings.toLocaleString('fr-FR')} FCFA`}
          </p>
          <p className="text-xs text-emerald-700 font-semibold flex items-center gap-1">
            <TrendingUp className="w-3.5 h-3.5" />
            <span>
              {latestRate !== undefined
                ? `Dernier taux appliqué : ${latestRate}%`
                : 'Solde réel des prestations'}
            </span>
          </p>
        </div>

        <div className="bg-white p-5 rounded-2xl border border-slate-200/90 shadow-xs space-y-2">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-slate-500 uppercase tracking-wider">Missions Terminées</span>
            <div className="p-2 rounded-xl bg-blue-100 text-blue-600">
              <CheckCircle2 className="w-5 h-5" />
            </div>
          </div>
          <p className="text-2xl font-black text-slate-900 tabular-nums">
            {loading ? '...' : completedJobs.length}
          </p>
          <p className="text-xs text-slate-500 font-medium">Prestations validées</p>
        </div>

        <div className="bg-white p-5 rounded-2xl border border-slate-200/90 shadow-xs space-y-2">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-slate-500 uppercase tracking-wider">Note Clients</span>
            <div className="p-2 rounded-xl bg-amber-100 text-amber-600">
              <Star className="w-5 h-5 fill-amber-500 text-amber-500" />
            </div>
          </div>
          <p className="text-2xl font-black text-slate-900 tabular-nums">
            {loading ? '...' : hasRealRating ? `${artisan.rating} / 5` : 'Aucun avis'}
          </p>
          <p className="text-xs text-slate-500 font-medium">
            {hasRealRating
              ? `${artisan.reviews_count || 1} évaluation(s) vérifiée(s)`
              : 'Basée sur vos missions terminées'}
          </p>
        </div>

        <div className="bg-white p-5 rounded-2xl border border-slate-200/90 shadow-xs space-y-2">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-slate-500 uppercase tracking-wider">Dossier Pro</span>
            <div className="p-2 rounded-xl bg-orange-100 text-orange-600">
              <ShieldCheck className="w-5 h-5" />
            </div>
          </div>
          <p className="text-lg font-black text-slate-900">
            {loading ? '...' : isApproved ? 'Artisan Certifié' : 'En attente de validation'}
          </p>
          <p className={`text-xs font-semibold ${isApproved ? 'text-emerald-600' : 'text-amber-600'}`}>
            {isApproved ? 'Pièces IFU & CNI validées' : 'Vérification en cours'}
          </p>
        </div>
      </div>

      {/* Accepted / Ongoing Interventions */}
      <div className="bg-white rounded-3xl p-6 border border-slate-200/90 shadow-xs space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="text-lg font-black text-slate-900">Interventions en cours</h2>
          <span className="text-xs font-bold px-3 py-1 rounded-full bg-amber-100 text-amber-800">
            {acceptedJobs.length} active(s)
          </span>
        </div>

        {loading ? (
          <div className="py-8 text-center text-xs text-slate-400">Chargement de vos missions...</div>
        ) : acceptedJobs.length === 0 ? (
          <div className="py-8 text-center border border-dashed border-slate-200 rounded-2xl space-y-1">
            <Clock className="w-6 h-6 text-slate-300 mx-auto" />
            <p className="text-xs font-bold text-slate-700">Aucune intervention active</p>
            <p className="text-[11px] text-slate-400">Les missions acceptées s&apos;affichent ici.</p>
          </div>
        ) : (
          <div className="divide-y divide-slate-100">
            {acceptedJobs.map((job) => (
              <div key={job.id} className="py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-2xl bg-orange-500/10 text-orange-600 flex items-center justify-center font-bold shrink-0">
                    <Wrench className="w-5 h-5" />
                  </div>
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="font-mono text-xs font-bold text-slate-900">#{job.order_ref || job.id}</span>
                      <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-amber-100 text-amber-800">En cours</span>
                    </div>
                    <p className="text-sm font-extrabold text-slate-900">{job.service_name || job.domain}</p>
                    <p className="text-xs text-slate-600 font-semibold">
                      {job.location?.city || job.city || 'Bénin'}
                      {job.location?.neighborhood ? ` • ${job.location.neighborhood}` : ''}
                    </p>
                    <p className="text-[11px] text-orange-600 font-bold mt-0.5">
                      Créneau : {job.schedule?.date || job.scheduled_date || "Aujourd'hui"} ({job.schedule?.time_slot || job.time_slot || 'Immédiat'})
                    </p>
                  </div>
                </div>

                <Link to="/artisans/requests">
                  <button className="px-4 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 text-white font-extrabold text-xs">
                    Ouvrir la fiche
                  </button>
                </Link>
              </div>
            ))}
          </div>
        )}
      </div>

    </div>
  )
}
