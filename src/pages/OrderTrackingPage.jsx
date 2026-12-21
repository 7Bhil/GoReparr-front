import { useState, useEffect, useCallback, useMemo } from 'react'
import { Link, useParams, useSearchParams } from 'react-router-dom'
import Header from '@/components/Header'
import Footer from '@/components/Footer'
import SEOHead from '@/components/ui/SEOHead'
import OrderChatPanel from '@/components/shared/OrderChatPanel'
import FEATURE_FLAGS from '@/config/features'
import { useAuth } from '@/context/AuthContext'
import { api } from '@/services/api'
import { subscribeOrderRealtime } from '@/services/realtime'
import {
  buildOrderTimelineSteps,
  computeHaversineKm,
  getOrderStatusMeta,
  normalizeOrderStatus,
} from '@/utils/orderLifecycle'
import {
  CheckCircle2,
  MapPin,
  PhoneCall,
  MessageSquare,
  Bike,
  Star,
  Navigation,
  ChevronLeft,
  Wifi,
  RefreshCw,
  Loader2,
  AlertCircle,
  Clock,
  Wrench,
} from 'lucide-react'

function pickActiveOrder(list = []) {
  if (!Array.isArray(list) || list.length === 0) return null
  const activeStatuses = new Set(['en_route', 'sur_place', 'assigne', 'en_cours', 'en_attente', 'terminee'])
  return list.find((o) => activeStatuses.has(normalizeOrderStatus(o.status))) || list[0]
}

export default function OrderTrackingPage() {
  const { orderId: routeOrderId } = useParams()
  const [searchParams] = useSearchParams()
  const { user } = useAuth()
  const queryOrderId = searchParams.get('order') || searchParams.get('orderId')
  const requestedOrderId = routeOrderId || queryOrderId || null

  const [order, setOrder] = useState(null)
  const [loading, setLoading] = useState(true)
  const [errorMsg, setErrorMsg] = useState('')
  const [connectionMode, setConnectionMode] = useState('polling_fallback')
  const [liveCoords, setLiveCoords] = useState(null)
  const [lastGpsAt, setLastGpsAt] = useState(null)
  const [chatOpen, setChatOpen] = useState(false)

  useEffect(() => {
    document.title = "Suivi d'Intervention en Temps Réel | GoRéparr Bénin"
  }, [])

  const loadOrder = useCallback(async ({ silent = false } = {}) => {
    if (!silent) setLoading(true)
    try {
      let resolved = null
      if (requestedOrderId) {
        const res = await api.get(`/orders/${requestedOrderId}`)
        resolved = res?.order || res?.data || res
      } else {
        const res = await api.get('/orders')
        const list = Array.isArray(res) ? res : (res?.orders || res?.data || [])
        resolved = pickActiveOrder(list)
      }

      if (!resolved || !resolved.id) {
        setOrder(null)
        setErrorMsg("Aucune intervention active à suivre pour l'instant.")
        return
      }

      setOrder(resolved)
      setErrorMsg('')

      const aLat = resolved.artisan?.current_latitude ?? resolved.artisan?.latitude ?? resolved.artisan_location?.latitude
      const aLng = resolved.artisan?.current_longitude ?? resolved.artisan?.longitude ?? resolved.artisan_location?.longitude
      if (aLat !== undefined && aLng !== undefined && aLat !== null && aLng !== null) {
        setLiveCoords({ latitude: Number(aLat), longitude: Number(aLng) })
        setLastGpsAt(resolved.artisan_location?.updated_at || resolved.updated_at || new Date().toISOString())
      }
    } catch (err) {
      if (!silent) {
        if (err?.status === 401 || err?.status === 403) {
          setOrder(null)
          setErrorMsg("Accès refusé : connectez-vous avec le compte client ou artisan propriétaire de cette commande.")
        } else {
          setErrorMsg(err?.message || "Impossible de charger le suivi de l'intervention.")
        }
      }
    } finally {
      if (!silent) setLoading(false)
    }
  }, [requestedOrderId])

  useEffect(() => {
    loadOrder()
  }, [loadOrder])

  useEffect(() => {
    const activeId = order?.id || requestedOrderId
    if (!activeId) return

    const unsubscribe = subscribeOrderRealtime(activeId, {
      artisanId: order?.artisan?.id || null,
      fallbackIntervalMs: 6000,
      onModeChange: (mode) => setConnectionMode(mode),
      onPollFallback: () => loadOrder({ silent: true }),
      onStatusUpdated: (payload) => {
        const nextStatus = payload?.status || payload?.order?.status
        const updatedOrder = payload?.order
        setOrder((prev) => {
          if (!prev && !updatedOrder) return prev
          return {
            ...(prev || {}),
            ...(updatedOrder || {}),
            ...(nextStatus ? { status: nextStatus } : {}),
          }
        })
      },
      onLocationUpdated: (payload) => {
        const lat = payload?.latitude ?? payload?.coords?.latitude ?? payload?.location?.latitude
        const lng = payload?.longitude ?? payload?.coords?.longitude ?? payload?.location?.longitude
        if (lat !== undefined && lng !== undefined && lat !== null && lng !== null) {
          setLiveCoords({ latitude: Number(lat), longitude: Number(lng) })
          setLastGpsAt(payload?.updated_at || new Date().toISOString())
        }
      },
    })

    return () => {
      unsubscribe()
    }
  }, [order?.id, order?.artisan?.id, requestedOrderId, loadOrder])

  const statusMeta = getOrderStatusMeta(order?.status)
  const steps = useMemo(() => buildOrderTimelineSteps(order?.status), [order?.status])

  const clientLat = order?.location?.latitude ?? order?.latitude
  const clientLng = order?.location?.longitude ?? order?.longitude
  const distanceKm = useMemo(() => {
    if (!liveCoords || clientLat === undefined || clientLng === undefined) return null
    return computeHaversineKm(liveCoords.latitude, liveCoords.longitude, clientLat, clientLng)
  }, [liveCoords, clientLat, clientLng])

  const formattedDistance = distanceKm !== null
    ? `${distanceKm.toFixed(1).replace('.', ',')} km`
    : (order?.distance_km ? `${Number(order.distance_km).toFixed(1)} km` : 'Calcul en cours')

  const formattedEta = distanceKm !== null
    ? `${Math.max(3, Math.round((distanceKm / 25) * 60))} min`
    : (order?.eta_minutes ? `${order.eta_minutes} min` : statusMeta.shortLabel)

  const progressPercent = useMemo(() => {
    const idx = Math.max(0, statusMeta.stepIndex)
    return Math.min(100, Math.round(((idx + 1) / 6) * 100))
  }, [statusMeta.stepIndex])

  const artisanName = order?.artisan?.workshop_name || order?.artisan?.user?.name || order?.artisan?.name || 'Artisan en cours d\'affectation'
  const artisanTrade = order?.artisan?.trade || order?.domain || 'Professionnel Certifié'
  const artisanPhone = order?.artisan?.whatsapp_number || order?.artisan?.phone || null
  const artisanRating = order?.artisan?.rating ? Number(order.artisan.rating).toFixed(1) : null
  const clientAddress = order?.location?.full_address || `${order?.location?.neighborhood || order?.neighborhood || ''}, ${order?.location?.city || order?.city || 'Porto-Novo'}`.replace(/^,\s*/, '')

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col text-slate-800 text-left">
      <SEOHead
        title="Suivi d'Intervention en Temps Réel | GoRéparr Bénin"
        description="Suivez en direct l'arrivée de votre artisan qualifié à domicile : géolocalisation, contact direct et statut de votre dépannage."
        canonical="https://goreparr.com/tracking"
      />
      <Header />

      <main className="flex-1 max-w-6xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6">
        {/* Top Header */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <Link to="/dashboard/orders" className="inline-flex items-center gap-1.5 text-xs font-bold text-slate-500 hover:text-slate-900 mb-1">
              <ChevronLeft className="w-4 h-4" />
              <span>Mes commandes</span>
            </Link>
            <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900">
              {order ? (order.service_name || order.domain || 'Suivi de votre intervention') : "Suivi d'intervention"}
            </h1>
            <p className="text-xs text-slate-500 mt-0.5 font-mono">
              {order ? `Référence #${order.order_ref || `GR-${order.id}`}` : 'Connexion temps réel GoRéparr'}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <span className={`px-3 py-1.5 rounded-full text-xs font-bold flex items-center gap-1.5 ${
              connectionMode === 'reverb'
                ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                : 'bg-slate-100 text-slate-700 border border-slate-200'
            }`}>
              {connectionMode === 'reverb' ? (
                <>
                  <Wifi className="w-3.5 h-3.5" /> Reverb Temps Réel
                </>
              ) : (
                <>
                  <RefreshCw className="w-3.5 h-3.5" /> Sync Auto (Polling)
                </>
              )}
            </span>

            {order && (
              <span className={`px-3 py-1.5 rounded-full text-xs font-bold ${statusMeta.badgeClass}`}>
                {statusMeta.label}
              </span>
            )}
          </div>
        </div>

        {loading ? (
          <div className="bg-white rounded-3xl p-12 border border-slate-200 text-center space-y-3">
            <Loader2 className="w-8 h-8 text-orange-500 animate-spin mx-auto" />
            <p className="text-sm font-bold text-slate-700">Chargement de la télémétrie de votre intervention...</p>
          </div>
        ) : !order ? (
          <div className="bg-white rounded-3xl p-12 border border-slate-200 text-center space-y-4">
            <AlertCircle className="w-10 h-10 text-slate-300 mx-auto" />
            <div className="space-y-1">
              <h2 className="text-lg font-extrabold text-slate-900">Aucune commande à suivre</h2>
              <p className="text-xs text-slate-500 max-w-md mx-auto">
                {errorMsg || "Créez une demande d'intervention depuis votre tableau de bord pour suivre votre artisan en temps réel."}
              </p>
            </div>
            <div className="flex items-center justify-center gap-3">
              <Link
                to="/dashboard/orders"
                className="px-4 py-2.5 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-bold"
              >
                Voir mes interventions
              </Link>
              <Link
                to="/dashboard/order"
                className="px-4 py-2.5 rounded-xl bg-orange-500 hover:bg-orange-600 text-white text-xs font-bold"
              >
                Nouvelle commande
              </Link>
            </div>
          </div>
        ) : (
          <>
            {/* Main Grid: Artisan Card & Live Map */}
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
              <div className="lg:col-span-5 bg-white rounded-3xl p-6 border border-slate-200 shadow-2xs space-y-5">
                <div className="flex items-center gap-4">
                  <div className="w-14 h-14 rounded-2xl bg-orange-500 text-white font-black text-lg flex items-center justify-center shrink-0">
                    {order.artisan ? artisanName.substring(0, 2).toUpperCase() : <Wrench className="w-6 h-6" />}
                  </div>
                  <div className="min-w-0">
                    <div className="flex items-center gap-2 flex-wrap">
                      <h3 className="font-bold text-slate-900 text-base truncate">{artisanName}</h3>
                      {order.artisan && (
                        <span className="px-2 py-0.5 rounded bg-emerald-100 text-emerald-800 text-[10px] font-bold">
                          Certifié
                        </span>
                      )}
                    </div>
                    <p className="text-xs text-slate-500">{artisanTrade}</p>
                    {artisanRating && (
                      <div className="flex items-center gap-1 text-xs text-amber-600 mt-1 font-bold">
                        <Star className="w-3.5 h-3.5 fill-amber-400 text-amber-400" />
                        <span>{artisanRating} / 5</span>
                      </div>
                    )}
                  </div>
                </div>

                {/* Distance & ETA Banner */}
                <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200 flex items-center justify-between">
                  <div>
                    <span className="text-[10px] uppercase font-bold text-slate-400 block">Distance restante</span>
                    <span className="text-base font-extrabold text-slate-900">{formattedDistance}</span>
                  </div>
                  <div className="text-right">
                    <span className="text-[10px] uppercase font-bold text-slate-400 block">Statut / ETA</span>
                    <span className="text-base font-extrabold text-orange-600">{formattedEta}</span>
                  </div>
                </div>

                {/* Coordinates & Schedule info */}
                <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200 space-y-2 text-xs">
                  <div className="flex items-center gap-2 text-slate-700 font-semibold">
                    <MapPin className="w-4 h-4 text-orange-500 shrink-0" />
                    <span className="truncate">{clientAddress}</span>
                  </div>
                  <div className="flex items-center gap-2 text-slate-500">
                    <Clock className="w-4 h-4 text-slate-400 shrink-0" />
                    <span>Créneau : {order.time_slot || order.schedule?.time_slot || 'Immédiat'}</span>
                  </div>
                </div>

                {/* Direct Actions */}
                <div className="flex items-center gap-3 pt-1">
                  {artisanPhone && (
                    <a href={`tel:${artisanPhone}`} className="flex-1">
                      <button
                        type="button"
                        className="w-full py-3 rounded-xl bg-slate-900 hover:bg-slate-800 text-white font-bold text-xs transition-colors flex items-center justify-center gap-2 shadow-sm"
                      >
                        <PhoneCall className="w-4 h-4 text-emerald-400" />
                        <span>Appeler</span>
                      </button>
                    </a>
                  )}
                  {FEATURE_FLAGS.V2_ORDER_CHAT && (
                    <button
                      type="button"
                      onClick={() => setChatOpen((prev) => !prev)}
                      className="flex-1 py-3 rounded-xl bg-orange-500 hover:bg-orange-600 text-white font-bold text-xs transition-colors flex items-center justify-center gap-2 shadow-sm"
                    >
                      <MessageSquare className="w-4 h-4" />
                      <span>{chatOpen ? 'Masquer le chat' : 'Chat en direct'}</span>
                    </button>
                  )}
                </div>
              </div>

              {/* Right Live Map Telemetry */}
              <div className="lg:col-span-7 bg-[#1E293B] rounded-3xl p-6 border border-slate-800 shadow-md text-white relative overflow-hidden flex flex-col justify-between min-h-[320px]">
                <div className="relative z-10 flex flex-wrap items-center justify-between gap-2">
                  <span className="px-3 py-1 rounded-full bg-slate-800 text-slate-200 text-xs font-bold border border-slate-700 flex items-center gap-1.5">
                    <Navigation className="w-3.5 h-3.5 text-orange-400" />
                    <span>{order.city || order.location?.city || 'Porto-Novo'}</span>
                  </span>

                  {liveCoords && (
                    <span className="px-3 py-1 rounded-full bg-slate-800/90 text-emerald-300 text-[11px] font-mono border border-slate-700">
                      GPS: {liveCoords.latitude.toFixed(4)}, {liveCoords.longitude.toFixed(4)}
                    </span>
                  )}
                </div>

                <div className="relative z-10 py-10 flex items-center justify-around">
                  <div className="flex flex-col items-center">
                    <div className="w-12 h-12 rounded-2xl bg-orange-500 text-white flex items-center justify-center shadow-lg ring-4 ring-orange-500/20">
                      <Bike className="w-6 h-6" />
                    </div>
                    <span className="text-xs font-bold text-white mt-2">
                      Artisan ({formattedDistance})
                    </span>
                  </div>

                  <div className="flex-1 max-w-xs mx-4 h-2 bg-slate-700 rounded-full relative overflow-hidden">
                    <div
                      className="h-full bg-orange-500 transition-all duration-500"
                      style={{ width: `${progressPercent}%` }}
                    />
                  </div>

                  <div className="flex flex-col items-center">
                    <div className="w-12 h-12 rounded-2xl bg-emerald-500 text-white flex items-center justify-center shadow-lg ring-4 ring-emerald-500/20">
                      <MapPin className="w-6 h-6" />
                    </div>
                    <span className="text-xs font-bold text-white mt-2 max-w-[140px] truncate text-center">
                      {clientAddress}
                    </span>
                  </div>
                </div>

                <div className="relative z-10 text-[11px] text-slate-400 text-center">
                  {lastGpsAt
                    ? `Dernière mise à jour GPS : ${new Date(lastGpsAt).toLocaleTimeString('fr-FR')}`
                    : 'En attente des premières coordonnées GPS de l’artisan'}
                </div>
              </div>
            </div>

            {FEATURE_FLAGS.V2_ORDER_CHAT && chatOpen && (
              <OrderChatPanel
                orderId={order.id}
                orderRef={order.order_ref || `GR-${order.id}`}
                currentUser={user}
                title={`Discussion en direct — ${order.service_name || order.domain || 'Intervention'}`}
                onClose={() => setChatOpen(false)}
              />
            )}

            {/* 6-Step Horizontal Timeline Progress Tracker */}
            <div className="bg-white rounded-3xl p-6 sm:p-8 border border-slate-200 shadow-2xs">
              <h3 className="text-xs font-bold text-slate-400 uppercase tracking-wider mb-6">
                Évolution de l'intervention (6 étapes)
              </h3>

              <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-4 relative text-center">
                {steps.map((step) => (
                  <div key={step.num} className="flex flex-col items-center relative z-10">
                    <div className={`w-9 h-9 rounded-full flex items-center justify-center font-bold text-xs mb-2 transition-all ${
                      step.active
                        ? 'bg-orange-500 text-white shadow-md'
                        : step.done
                          ? 'bg-emerald-500 text-white'
                          : 'bg-slate-100 text-slate-400'
                    }`}>
                      {step.done ? <CheckCircle2 className="w-5 h-5" /> : step.num}
                    </div>
                    <span className={`text-xs font-bold ${
                      step.active ? 'text-orange-600' : step.done ? 'text-slate-900' : 'text-slate-400'
                    }`}>
                      {step.label}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          </>
        )}
      </main>

      <Footer />
    </div>
  )
}
