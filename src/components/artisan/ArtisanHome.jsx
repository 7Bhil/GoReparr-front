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
  ShieldCheck,
  AlertCircle
} from 'lucide-react'
import { useAuth } from '@/context/AuthContext'
import { api } from '@/services/api'
import PushNotificationCard from '@/components/artisan/PushNotificationCard'

export default function ArtisanHome() {
  const { user } = useAuth()
  const [artisan, setArtisan] = useState(null)
  const [orders, setOrders] = useState([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    let isMounted = true
    Promise.all([
      api.get('/artisan/profile').catch(() => null),
      api.get('/orders').catch(() => [])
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
  const acceptedJobs = orders.filter(o => o.status === 'en_cours' || o.status === 'en_route')
  const completedJobs = orders.filter(o => o.status === 'terminee' || o.status === 'termine')

  const totalEarnings = completedJobs.reduce((acc, o) => {
    const val = Number(o.financials?.artisan_payout_amount || o.artisan_payout_amount || Math.ceil((o.financials?.price || o.price || 0) * 0.85))
    return acc + val
  }, 0)

  const artisanName = user?.name || artisan?.workshop_name || 'Artisan GoRéparr'
  const isOnline = artisan?.is_available ?? true

  return (
    <div className="space-y-8 text-left">
      
      {/* Header Banner */}
      <div className="bg-gradient-to-r from-[#0E3864] via-[#0A294A] to-[#0E3864] rounded-3xl p-6 sm:p-8 text-white border border-slate-700/60 shadow-xl flex flex-col lg:flex-row items-start lg:items-center justify-between gap-6 relative overflow-hidden font-sans">
        <div className="absolute top-0 right-0 w-80 h-80 bg-[#FD6D00]/10 rounded-full blur-3xl pointer-events-none"></div>
        <div className="space-y-2 relative z-10">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-emerald-500/20 text-emerald-400 text-xs font-extrabold border border-emerald-500/30">
            <span className={`w-2 h-2 rounded-full ${isOnline ? 'bg-emerald-400 animate-pulse' : 'bg-slate-400'}`}></span>
            Statut : {isOnline ? 'En Ligne (Actif)' : 'Hors Ligne'}
          </div>
          <h1 className="text-2xl sm:text-3xl font-black text-white tracking-tight font-heading">
            Bonjour, {artisanName}
          </h1>
          <p className="text-sm text-slate-200">
            Vous avez <strong className="text-[#FD6D00] font-extrabold">{pendingRequests.length} demande(s) d'intervention</strong> en attente autour de vous.
          </p>
        </div>

        <div className="flex items-center gap-3 relative z-10 shrink-0">
          <Link to="/artisans/requests">
            <button className="px-5 py-3 rounded-2xl bg-[#FD6D00] hover:bg-[#E06000] text-white font-extrabold text-xs shadow-lg shadow-[#FD6D00]/20 transition-all flex items-center gap-2 font-heading">
              <Radio className="w-4 h-4" />
              <span>Voir les Missions ({pendingRequests.length})</span>
            </button>
          </Link>
        </div>
      </div>

      {/* Push Notification Offline Alert Banner */}
      <PushNotificationCard />

      {/* KPI Cards Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {/* Card 1 */}
        <div className="bg-white p-5 rounded-2xl border border-slate-200/90 shadow-sm space-y-2">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-slate-500 uppercase tracking-wider">Gains Net (85%)</span>
            <div className="p-2 rounded-xl bg-emerald-100 text-emerald-600">
              <Wallet className="w-5 h-5" />
            </div>
          </div>
          <p className="text-2xl font-black text-slate-900">{totalEarnings.toLocaleString('fr-FR')} FCFA</p>
          <p className="text-xs text-emerald-600 font-semibold flex items-center gap-1">
            <TrendingUp className="w-3.5 h-3.5" /> Solde cumulé des prestations
          </p>
        </div>

        {/* Card 2 */}
        <div className="bg-white p-5 rounded-2xl border border-slate-200/90 shadow-sm space-y-2">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-slate-500 uppercase tracking-wider">Missions Réussies</span>
            <div className="p-2 rounded-xl bg-blue-100 text-blue-600">
              <CheckCircle2 className="w-5 h-5" />
            </div>
          </div>
          <p className="text-2xl font-black text-slate-900">{completedJobs.length} accomplie(s)</p>
          <p className="text-xs text-slate-500 font-medium">Validation avec garantie client</p>
        </div>

        {/* Card 3 */}
        <div className="bg-white p-5 rounded-2xl border border-slate-200/90 shadow-sm space-y-2">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-slate-500 uppercase tracking-wider">Note Moyenne</span>
            <div className="p-2 rounded-xl bg-amber-100 text-amber-600">
              <Star className="w-5 h-5 fill-amber-500 text-amber-500" />
            </div>
          </div>
          <p className="text-2xl font-black text-slate-900">{artisan?.rating || '5.0'} / 5.0</p>
          <p className="text-xs text-slate-500 font-medium">Évaluation certifiée GoRéparr</p>
        </div>

        {/* Card 4 */}
        <div className="bg-white p-5 rounded-2xl border border-slate-200/90 shadow-sm space-y-2">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-slate-500 uppercase tracking-wider">Statut Dossier</span>
            <div className="p-2 rounded-xl bg-orange-100 text-orange-600">
              <ShieldCheck className="w-5 h-5" />
            </div>
          </div>
          <p className="text-lg font-black text-slate-900">
            {artisan?.verification_status === 'approved' ? 'Artisan Certifié' : 'En Cours de Validation'}
          </p>
          <p className="text-xs text-emerald-600 font-semibold">IFU & CNI Vérifiés</p>
        </div>
      </div>

      {/* Accepted / Ongoing Interventions */}
      <div className="bg-white rounded-3xl p-6 border border-slate-200/90 shadow-sm space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="text-lg font-black text-slate-900">Vos Interventions en Cours</h2>
          <span className="text-xs font-bold px-3 py-1 rounded-full bg-amber-100 text-amber-800">
            {acceptedJobs.length} en cours
          </span>
        </div>

        {acceptedJobs.length === 0 ? (
          <div className="py-8 text-center border border-dashed border-slate-200 rounded-2xl space-y-1">
            <Clock className="w-6 h-6 text-slate-300 mx-auto" />
            <p className="text-xs font-bold text-slate-700">Aucune intervention active pour le moment</p>
            <p className="text-[11px] text-slate-400">Acceptez une mission depuis le radar pour démarrer.</p>
          </div>
        ) : (
          <div className="divide-y divide-slate-100">
            {acceptedJobs.map((job) => (
              <div key={job.id} className="py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-2xl bg-orange-500/10 text-orange-600 flex items-center justify-center font-bold">
                    <Wrench className="w-5 h-5" />
                  </div>
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="font-mono text-xs font-bold text-slate-900">#{job.order_ref || job.id}</span>
                      <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-amber-100 text-amber-800">En cours</span>
                    </div>
                    <p className="text-sm font-extrabold text-slate-900">{job.service_name || job.domain}</p>
                    <p className="text-xs text-slate-600 font-semibold">
                      {job.location?.city || job.city || 'Bénin'} {job.location?.neighborhood ? `• ${job.location.neighborhood}` : ''} — {job.location?.full_address || job.full_address || ''}
                    </p>
                    <p className="text-[11px] text-orange-600 font-bold mt-0.5">
                      Créneau : {job.schedule?.date || job.scheduled_date || 'Aujourd\'hui'} ({job.schedule?.time_slot || job.time_slot || 'Immédiat'})
                    </p>
                  </div>
                </div>

                <Link to="/artisans/requests">
                  <button className="px-4 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 text-white font-extrabold text-xs">
                    Voir Fiche & Itinéraire GPS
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
