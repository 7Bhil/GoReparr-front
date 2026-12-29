import { useState, useEffect, useRef } from 'react'
import { 
  Radio, 
  MapPin, 
  Wrench, 
  CheckCircle2, 
  Phone, 
  Clock, 
  Search, 
  Zap, 
  AlertCircle,
  Calendar,
  Navigation,
  ExternalLink,
  MessageSquare,
  Image as ImageIcon,
  User,
  X,
  Eye,
  ChevronRight,
  FileText,
  Timer,
  Volume2,
  Wifi,
  RefreshCw,
} from 'lucide-react'
import { api } from '@/services/api'
import { resolveOrderCommission, formatNetRateLabel } from '@/utils/commission'
import { useAuth } from '@/context/AuthContext'
import { FEATURE_FLAGS } from '@/config/features'
import { subscribeArtisanRealtime } from '@/services/realtime'
import OrderQrPass from '@/components/ui/OrderQrPass'
import PartsVoucherQrCard from '@/components/artisan/PartsVoucherQrCard'
import OrderQuotePanel from '@/components/shared/OrderQuotePanel'
import OrderChatPanel from '@/components/shared/OrderChatPanel'
import {
  getNextArtisanTransitions,
  getOfferCountdown,
  getOrderStatusMeta,
  normalizeOrderStatus,
} from '@/utils/orderLifecycle'

function triggerAlertBeep() {
  try {
    const AudioCtx = typeof window !== 'undefined' && (window.AudioContext || window.webkitAudioContext)
    if (!AudioCtx) return
    const ctx = new AudioCtx()
    const osc = ctx.createOscillator()
    const gain = ctx.createGain()
    osc.type = 'sine'
    osc.frequency.setValueAtTime(880, ctx.currentTime)
    gain.gain.setValueAtTime(0.06, ctx.currentTime)
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.25)
    osc.connect(gain)
    gain.connect(ctx.destination)
    osc.start()
    osc.stop(ctx.currentTime + 0.25)
  } catch {
    // Ignore audio context autoplay restrictions
  }
}

export default function ArtisanRequests() {
  const { user } = useAuth()
  const [searchQuery, setSearchQuery] = useState('')
  const [orders, setOrders] = useState([])
  const [loading, setLoading] = useState(true)
  const [updatingId, setUpdatingId] = useState(null)
  const [actionFeedback, setActionFeedback] = useState(null)
  const [zoomedPhotoUrl, setZoomedPhotoUrl] = useState(null)
  const [selectedOrder, setSelectedOrder] = useState(null)
  const [quoteOrder, setQuoteOrder] = useState(null)
  const [chatOrder, setChatOrder] = useState(null)
  const [unreadByOrder, setUnreadByOrder] = useState({})
  const [nowMs, setNowMs] = useState(() => Date.now())
  const [soundEnabled, setSoundEnabled] = useState(true)
  const [realtimeMode, setRealtimeMode] = useState('polling_fallback')
  const alertedOfferIdsRef = useRef(new Set())

  const fetchOrders = async ({ silent = false } = {}) => {
    if (!silent) setLoading(true)
    try {
      const res = await api.get('/orders')
      const list = Array.isArray(res) ? res : (res.orders || res.data || [])
      setOrders(list)
    } catch (err) {
      if (!silent) {
        console.warn('[ArtisanRequests] Error loading orders:', err.message)
      }
    } finally {
      if (!silent) setLoading(false)
    }
  }

  useEffect(() => {
    fetchOrders()
  }, [])

  // Horloge locale 1s pour les comptes à rebours d'offres entrantes (expires_at)
  useEffect(() => {
    const timer = setInterval(() => {
      setNowMs(Date.now())
    }, 1000)
    return () => clearInterval(timer)
  }, [])

  // Temps réel Reverb / fallback polling sur le canal artisan
  useEffect(() => {
    const artisanId = user?.artisan?.id || user?.artisan_id || user?.id
    const unsubscribe = subscribeArtisanRealtime(artisanId, {
      fallbackIntervalMs: 6000,
      onModeChange: (mode) => setRealtimeMode(mode),
      onOfferReceived: () => {
        if (soundEnabled) triggerAlertBeep()
        fetchOrders({ silent: true })
      },
      onStatusUpdated: () => {
        fetchOrders({ silent: true })
      },
      onPollFallback: () => fetchOrders({ silent: true }),
    })
    return () => unsubscribe()
  }, [user?.id, user?.artisan_id, user?.artisan?.id, soundEnabled])

  // Alerte sonore lorsque des offres urgentes avec expires_at entrent dans les dernières 20s
  useEffect(() => {
    if (!soundEnabled || orders.length === 0) return
    for (const req of orders) {
      const expiresAt = req.expires_at || req.offer_expires_at || req.active_offer?.expires_at
      if (normalizeOrderStatus(req.status) === 'en_attente' && expiresAt) {
        const countdown = getOfferCountdown(expiresAt, nowMs)
        if (countdown && !countdown.isExpired && !alertedOfferIdsRef.current.has(req.id)) {
          alertedOfferIdsRef.current.add(req.id)
          triggerAlertBeep()
        }
      }
    }
  }, [orders, nowMs, soundEnabled])

  const STATUS_SUCCESS_MESSAGES = {
    assigne: 'Mission acceptée ! Coordonnées et itinéraire Google Maps débloqués.',
    en_route: 'Statut mis à jour : vous êtes en route vers le client.',
    sur_place: 'Statut mis à jour : arrivée sur place confirmée.',
    terminee: 'Mission terminée. En attente de validation/clôture par le client.',
    en_cours: 'Mission acceptée avec succès !',
  }

  const handleUpdateStatus = async (orderId, newStatus) => {
    setUpdatingId(orderId)
    setActionFeedback(null)
    try {
      await api.patch(`/orders/${orderId}/status`, { status: newStatus })
      setActionFeedback({
        type: 'success',
        message: STATUS_SUCCESS_MESSAGES[newStatus] || 'Statut de la mission mis à jour.',
      })
      if ((newStatus === 'en_route' || newStatus === 'en_cours') && typeof navigator !== 'undefined' && navigator.geolocation) {
        navigator.geolocation.getCurrentPosition(
          (pos) => {
            if (FEATURE_FLAGS.V2_ORDER_LOCATION_PUSH) {
              api.post(`/orders/${orderId}/location`, {
                latitude: pos.coords.latitude,
                longitude: pos.coords.longitude,
              }).catch(() => {})
            } else {
              api.patch('/artisan/update-location', {
                latitude: pos.coords.latitude,
                longitude: pos.coords.longitude,
              }).catch(() => {})
            }
          },
          () => {}
        )
      }
      await fetchOrders({ silent: true })
    } catch (err) {
      console.error('Error updating order status:', err)
      const errorMsg = err.response?.data?.message || err.message || 'Impossible de mettre à jour le statut.'
      setActionFeedback({
        type: 'error',
        message: errorMsg.includes('déjà été acceptée') 
          ? 'Cette mission vient d\'être prise en charge par un autre artisan.'
          : errorMsg
      })
      await fetchOrders({ silent: true })
    } finally {
      setUpdatingId(null)
      setTimeout(() => setActionFeedback(null), 6000)
    }
  }

  const handleDeclineOffer = async (orderId) => {
    setUpdatingId(orderId)
    setActionFeedback(null)
    try {
      const res = await api.post(`/orders/${orderId}/offer/decline`, {})
      setActionFeedback({
        type: 'success',
        message: res?.message || 'Offre refusée — la mission est proposée au prochain artisan disponible.',
      })
      setOrders((prev) => prev.filter((item) => item.id !== orderId))
      await fetchOrders({ silent: true })
    } catch (err) {
      setActionFeedback({
        type: 'error',
        message: err?.message || "Impossible de refuser cette offre pour le moment.",
      })
    } finally {
      setUpdatingId(null)
      setTimeout(() => setActionFeedback(null), 6000)
    }
  }

  const filteredOrders = orders.filter(req => {
    const serviceName = req.service_name || req.domain || ''
    const city = req.location?.city || req.city || ''
    const neighborhood = req.location?.neighborhood || req.neighborhood || ''
    const address = req.location?.full_address || req.full_address || ''
    const q = searchQuery.toLowerCase()
    return (
      serviceName.toLowerCase().includes(q) ||
      city.toLowerCase().includes(q) ||
      neighborhood.toLowerCase().includes(q) ||
      address.toLowerCase().includes(q)
    )
  })

  const buildGoogleMapsUrl = (req) => {
    const lat = req.location?.latitude ?? req.latitude
    const lng = req.location?.longitude ?? req.longitude
    if (lat && lng) {
      return `https://www.google.com/maps/dir/?api=1&destination=${lat},${lng}`
    }
    const city = req.location?.city || req.city || 'Cotonou'
    const neighborhood = req.location?.neighborhood || req.neighborhood || ''
    const fullAddr = req.location?.full_address || req.full_address || ''
    const query = encodeURIComponent(`${fullAddr}, ${neighborhood}, ${city}, Bénin`)
    return `https://www.google.com/maps/search/?api=1&query=${query}`
  }

  const buildWhatsAppUrl = (phone, orderRef, serviceName) => {
    if (!phone) return null
    const digits = phone.replace(/\D/g, '')
    const formatted = digits.startsWith('229') ? digits : `229${digits}`
    const text = encodeURIComponent(
      `Bonjour, je suis votre artisan GoRéparr assigné pour votre dépannage "${serviceName}" (Commande #${orderRef}). Je suis en route !`
    )
    return `https://wa.me/${formatted}?text=${text}`
  }

  return (
    <div className="space-y-8 text-left">
      
      {/* Page Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-black text-slate-900 tracking-tight flex items-center gap-2 font-heading">
            <Radio className="w-6 h-6 text-orange-500 animate-pulse" /> Missions en Direct
          </h1>
          <p className="text-sm text-slate-600 font-medium">
            Suivez le compte à rebours des offres, mettez à jour votre progression et échangez en direct avec le client.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <span className={`px-3 py-1.5 rounded-full text-xs font-bold inline-flex items-center gap-1.5 ${
            realtimeMode === 'reverb'
              ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
              : 'bg-slate-100 text-slate-700 border border-slate-200'
          }`}>
            {realtimeMode === 'reverb' ? <Wifi className="w-3.5 h-3.5" /> : <RefreshCw className="w-3.5 h-3.5" />}
            {realtimeMode === 'reverb' ? 'Reverb actif' : 'Sync auto'}
          </span>
          <button
            type="button"
            onClick={() => setSoundEnabled((prev) => !prev)}
            className={`px-3 py-1.5 rounded-xl text-xs font-bold border flex items-center gap-1.5 transition-colors ${
              soundEnabled
                ? 'bg-orange-50 text-orange-700 border-orange-200'
                : 'bg-white text-slate-500 border-slate-200'
            }`}
          >
            <Volume2 className="w-3.5 h-3.5" />
            <span>{soundEnabled ? 'Alerte son activée' : 'Son coupé'}</span>
          </button>
        </div>
      </div>

      {/* Action feedback toast / alert */}
      {actionFeedback && (
        <div className={`p-4 rounded-2xl flex items-center gap-3 text-xs font-bold animate-in fade-in duration-200 ${
          actionFeedback.type === 'success' 
            ? 'bg-emerald-50 text-emerald-800 border border-emerald-200' 
            : 'bg-red-50 text-red-800 border border-red-200'
        }`}>
          {actionFeedback.type === 'success' ? (
            <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0" />
          ) : (
            <AlertCircle className="w-5 h-5 text-red-600 shrink-0" />
          )}
          <span>{actionFeedback.message}</span>
        </div>
      )}

      {/* Search & Filters */}
      <div className="bg-white p-4 rounded-2xl border border-slate-200/90 shadow-sm flex flex-col sm:flex-row items-center gap-4">
        <div className="relative flex-1 w-full">
          <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-3" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Rechercher par ville, quartier, adresse ou type de panne..."
            className="w-full pl-10 pr-4 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-semibold focus:outline-none focus:ring-2 focus:ring-orange-500/20 focus:border-orange-500"
          />
        </div>
      </div>

      {/* Requests Cards List */}
      <div className="space-y-5">
        {loading ? (
          <div className="py-12 text-center text-xs text-slate-400 animate-pulse">
            Recherche des demandes de dépannage à proximité...
          </div>
        ) : filteredOrders.length === 0 ? (
          <div className="py-16 text-center border border-dashed border-slate-200 rounded-3xl space-y-2">
            <Radio className="w-10 h-10 text-slate-300 mx-auto" />
            <p className="text-xs font-black text-slate-700">Aucune demande d'intervention disponible</p>
            <p className="text-[11px] text-slate-400">Restez en ligne, les nouvelles demandes du secteur apparaîtront ici.</p>
          </div>
        ) : (
          filteredOrders.map((req) => {
            const city = req.location?.city || req.city || 'Cotonou'
            const neighborhood = req.location?.neighborhood || req.neighborhood || ''
            const fullAddress = req.location?.full_address || req.full_address || 'Adresse non précisée'
            const lat = req.location?.latitude ?? req.latitude
            const lng = req.location?.longitude ?? req.longitude
            const hasGpsCoords = Boolean(lat && lng)
            const scheduledDate = req.schedule?.date || req.scheduled_date
            const timeSlot = req.schedule?.time_slot || req.time_slot || 'Dès que possible'
            const clientName = req.client?.name || 'Client GoRéparr'
            const clientPhone = req.client?.phone || req.phone || null
            const { price, netAmount: netArtisan, netPercent } = resolveOrderCommission(req)
            const photoUrl = req.photo_url || null
            const mapsUrl = buildGoogleMapsUrl(req)
            const whatsappUrl = buildWhatsAppUrl(clientPhone, req.order_ref || req.id, req.service_name || req.domain)
            const statusMeta = getOrderStatusMeta(req.status)
            const transitions = getNextArtisanTransitions(req.status)
            const offerExpiresAt = req.expires_at || req.offer_expires_at || req.active_offer?.expires_at
            const countdown = normalizeOrderStatus(req.status) === 'en_attente' && offerExpiresAt
              ? getOfferCountdown(offerExpiresAt, nowMs)
              : null
            const isOfferExpired = Boolean(countdown?.isExpired)

            return (
              <div key={req.id} className="bg-white rounded-3xl p-5 sm:p-6 border border-slate-200/90 shadow-xs hover:shadow-md transition-all space-y-4">
                {/* Header épuré : Réf, Urgence, Titre, Prix & Statut */}
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-slate-100">
                  <div className="flex items-center gap-3">
                    <div className="w-11 h-11 rounded-2xl bg-orange-100 text-orange-600 flex items-center justify-center font-extrabold shrink-0">
                      <Wrench className="w-5 h-5" />
                    </div>
                    <div>
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="text-xs font-mono font-bold text-slate-500">#{req.order_ref || req.id}</span>
                        {String(req.urgency).toLowerCase() === 'urgent' ? (
                          <span className="px-2.5 py-0.5 rounded-full bg-red-100 text-red-700 text-[10px] font-extrabold flex items-center gap-1">
                            <Zap className="w-3 h-3 fill-red-500" /> Urgence (&lt; 30 min)
                          </span>
                        ) : (
                          <span className="px-2.5 py-0.5 rounded-full bg-slate-100 text-slate-700 text-[10px] font-bold flex items-center gap-1">
                            <Calendar className="w-3 h-3" /> Rendez-vous
                          </span>
                        )}
                        {photoUrl && (
                          <span className="px-2 py-0.5 rounded-full bg-amber-50 text-amber-700 border border-amber-200 text-[10px] font-bold flex items-center gap-1">
                            <ImageIcon className="w-3 h-3" /> Photo jointe
                          </span>
                        )}
                      </div>
                      <h3 className="text-base font-black text-slate-900 mt-0.5">{req.service_name || req.domain}</h3>
                    </div>
                  </div>

                  <div className="sm:text-right">
                    <span className="text-base font-black text-slate-900 block">
                      {price ? `${Number(price).toLocaleString('fr-FR')} FCFA` : 'Sur Devis'}
                    </span>
                    {netArtisan !== null && (
                      <span className="text-[11px] font-bold text-emerald-700 block">
                        {formatNetRateLabel(netPercent)} : {Number(netArtisan).toLocaleString('fr-FR')} FCFA
                      </span>
                    )}
                  </div>
                </div>

                {/* Synthèse essentielle : Ville/Quartier, Date & Créneau */}
                <div className="flex flex-wrap items-center justify-between gap-3 text-xs text-slate-600 bg-slate-50/70 p-3 rounded-2xl border border-slate-100">
                  <div className="flex flex-wrap items-center gap-4">
                    <span className="flex items-center gap-1.5 font-bold text-slate-800">
                      <MapPin className="w-4 h-4 text-orange-500 shrink-0" />
                      {city} {neighborhood ? `(${neighborhood})` : ''}
                    </span>
                    <span className="flex items-center gap-1.5 text-slate-600 font-medium">
                      <Calendar className="w-4 h-4 text-slate-400 shrink-0" />
                      {scheduledDate ? new Date(scheduledDate).toLocaleDateString('fr-FR', { day: 'numeric', month: 'short' }) : 'Aujourd\'hui'}
                      <span className="text-orange-600 font-bold">({timeSlot})</span>
                    </span>
                    <span className="flex items-center gap-1.5 text-slate-600 font-medium">
                      <User className="w-4 h-4 text-slate-400 shrink-0" />
                      {clientName}
                    </span>
                  </div>

                  <span className={`text-[10px] font-extrabold px-2.5 py-1 rounded-full ${statusMeta.badgeClass}`}>
                    {statusMeta.label}
                  </span>
                </div>

                {/* Compte à rebours d'acceptation artisan basé sur expires_at */}
                {countdown && (
                  <div className={`px-3.5 py-2.5 rounded-2xl border flex items-center justify-between gap-3 text-xs font-bold ${
                    countdown.isExpired
                      ? 'bg-slate-100 text-slate-500 border-slate-200'
                      : countdown.isUrgent
                        ? 'bg-red-50 text-red-700 border-red-200 animate-pulse'
                        : 'bg-orange-50 text-orange-800 border-orange-200'
                  }`}>
                    <span className="flex items-center gap-2">
                      <Timer className="w-4 h-4 shrink-0" />
                      {countdown.isExpired
                        ? 'Délai d’acceptation expiré — ré-escalade automatique en cours'
                        : countdown.isUrgent
                          ? 'Réponse urgente requise avant ré-escalade'
                          : 'Temps restant pour accepter l’offre'}
                    </span>
                    <span className="font-mono text-sm font-black">
                      {countdown.isExpired ? '00:00' : countdown.formatted}
                    </span>
                  </div>
                )}

                {/* Barre d'action : Détails, Chat temps réel et transitions 6 statuts */}
                <div className="pt-1 flex flex-wrap items-center justify-between gap-3">
                  <span className="text-[11px] text-slate-400 font-medium">
                    {req.timeline?.created_at || req.created_at ? new Date(req.timeline?.created_at || req.created_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : 'Récent'}
                  </span>

                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      onClick={() => setSelectedOrder(req)}
                      className="px-3.5 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-800 font-bold text-xs transition-colors flex items-center gap-1.5"
                    >
                      <Eye className="w-3.5 h-3.5 text-slate-600" />
                      <span>Voir tous les détails</span>
                    </button>

                    {FEATURE_FLAGS.V2_ORDER_QUOTES && (
                      <button
                        type="button"
                        onClick={() => setQuoteOrder(req)}
                        className="px-3.5 py-2 rounded-xl bg-amber-50 hover:bg-amber-100 text-amber-800 border border-amber-200 font-bold text-xs transition-colors flex items-center gap-1.5"
                      >
                        <FileText className="w-3.5 h-3.5 text-amber-600" />
                        <span>Devis & Photos</span>
                      </button>
                    )}

                    {FEATURE_FLAGS.V2_ORDER_CHAT && (
                      <button
                        type="button"
                        onClick={() => {
                          setUnreadByOrder((prev) => ({ ...prev, [req.id]: 0 }))
                          setChatOrder(req)
                        }}
                        className="px-3.5 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 text-white font-bold text-xs transition-colors flex items-center gap-1.5"
                      >
                        <MessageSquare className="w-3.5 h-3.5 text-orange-400" />
                        <span>Chat</span>
                        {(unreadByOrder[req.id] || req.unread_messages_count || 0) > 0 && (
                          <span className="px-1.5 py-0.2 rounded-full bg-orange-500 text-white text-[10px]">
                            {unreadByOrder[req.id] || req.unread_messages_count}
                          </span>
                        )}
                      </button>
                    )}

                    {statusMeta.key === 'en_attente' && !(countdown && countdown.isExpired) && (
                      <button
                        type="button"
                        disabled={updatingId === req.id}
                        onClick={() => handleDeclineOffer(req.id)}
                        className="px-3.5 py-2 rounded-xl bg-red-50 hover:bg-red-100 text-red-700 border border-red-200 font-bold text-xs transition-colors flex items-center gap-1.5 disabled:opacity-50"
                      >
                        <span>Refuser l&apos;offre</span>
                      </button>
                    )}

                    {transitions.map((t) => {
                      const toneClasses =
                        t.tone === 'orange'
                          ? 'bg-orange-500 hover:bg-orange-600 text-white'
                          : t.tone === 'blue'
                            ? 'bg-sky-600 hover:bg-sky-700 text-white'
                            : t.tone === 'indigo'
                              ? 'bg-indigo-600 hover:bg-indigo-700 text-white'
                              : 'bg-emerald-600 hover:bg-emerald-700 text-white'

                      return (
                        <button
                          key={t.nextStatus}
                          type="button"
                          onClick={() => handleUpdateStatus(req.id, t.nextStatus)}
                          disabled={updatingId === req.id || (t.nextStatus === 'assigne' && isOfferExpired)}
                          className={`px-4 py-2 rounded-xl font-extrabold text-xs shadow-md transition-all flex items-center gap-1.5 disabled:opacity-50 ${toneClasses}`}
                        >
                          <CheckCircle2 className="w-4 h-4" />
                          <span>{t.label}</span>
                        </button>
                      )
                    })}
                  </div>
                </div>
              </div>
            )
          })
        )}
      </div>

      {/* Modal Détails Complets de la Commande Artisan */}
      {selectedOrder && (() => {
        const selCity = selectedOrder.location?.city || selectedOrder.city || 'Cotonou'
        const selNeighborhood = selectedOrder.location?.neighborhood || selectedOrder.neighborhood || ''
        const selFullAddress = selectedOrder.location?.full_address || selectedOrder.full_address || 'Adresse non précisée'
        const selLat = selectedOrder.location?.latitude ?? selectedOrder.latitude
        const selLng = selectedOrder.location?.longitude ?? selectedOrder.longitude
        const selHasGps = Boolean(selLat && selLng)
        const selDate = selectedOrder.schedule?.date || selectedOrder.scheduled_date
        const selSlot = selectedOrder.schedule?.time_slot || selectedOrder.time_slot || 'Dès que possible'
        const selClientName = selectedOrder.client?.name || 'Client GoRéparr'
        const selClientPhone = selectedOrder.client?.phone || selectedOrder.phone || null
        const { price: selPrice, netAmount: selNet, netPercent: selNetPercent } = resolveOrderCommission(selectedOrder)
        const selPhoto = selectedOrder.photo_url || null
        const selMapsUrl = buildGoogleMapsUrl(selectedOrder)
        const selWhatsApp = buildWhatsAppUrl(selClientPhone, selectedOrder.order_ref || selectedOrder.id, selectedOrder.service_name || selectedOrder.domain)

        return (
          <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-sm flex items-center justify-center p-4 overflow-y-auto">
            <div className="bg-white rounded-3xl max-w-2xl w-full p-6 sm:p-8 space-y-6 shadow-2xl border border-slate-200 animate-in fade-in zoom-in-95 duration-200 text-left my-8">
              {/* Header Modal */}
              <div className="flex items-center justify-between border-b border-slate-100 pb-4">
                <div>
                  <div className="flex items-center gap-2">
                    <span className="text-xs font-mono font-bold text-orange-600">Intervention #{selectedOrder.order_ref || selectedOrder.id}</span>
                    <span className={`text-[10px] font-extrabold px-2.5 py-0.5 rounded-full ${getOrderStatusMeta(selectedOrder.status).badgeClass}`}>
                      {getOrderStatusMeta(selectedOrder.status).shortLabel}
                    </span>
                  </div>
                  <h3 className="text-lg sm:text-xl font-black text-slate-900 mt-1">
                    {selectedOrder.service_name || selectedOrder.domain}
                  </h3>
                </div>
                <button 
                  onClick={() => setSelectedOrder(null)}
                  className="p-2 text-slate-400 hover:text-slate-900 rounded-xl hover:bg-slate-100 transition-colors"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              {/* Rémunération nette */}
              <div className="p-3.5 rounded-2xl bg-slate-900 text-white flex items-center justify-between">
                <div>
                  <span className="text-[10px] text-slate-400 uppercase tracking-wider block">
                    {formatNetRateLabel(selNetPercent, 'Votre Gain Net')}
                  </span>
                  <span className="text-lg font-black text-emerald-400">
                    {selNet !== null ? `${Number(selNet).toLocaleString('fr-FR')} FCFA` : 'Calculé à la validation'}
                  </span>
                </div>
                <div className="text-right">
                  <span className="text-[10px] text-slate-400 uppercase tracking-wider block">Tarif Prestation</span>
                  <span className="text-sm font-bold text-slate-200">
                    {selPrice ? `${Number(selPrice).toLocaleString('fr-FR')} FCFA` : 'Sur devis'}
                  </span>
                </div>
              </div>

              {/* Lieu, Adresse & Itinéraire Google Maps */}
              <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200 space-y-3 text-xs">
                <div className="flex items-start gap-2.5">
                  <MapPin className="w-4 h-4 text-orange-500 shrink-0 mt-0.5" />
                  <div className="flex-1">
                    <span className="text-[10px] font-extrabold uppercase tracking-wider text-slate-400 block">
                      Lieu & Adresse exacte
                    </span>
                    <p className="font-extrabold text-slate-900 text-sm">
                      {selCity} {selNeighborhood ? `• Quartier ${selNeighborhood}` : ''}
                    </p>
                    <p className="text-slate-700 font-medium mt-0.5 leading-relaxed">
                      {selFullAddress}
                    </p>
                    {selHasGps && (
                      <span className="inline-flex items-center gap-1 mt-1 text-[10px] font-bold text-emerald-700 bg-emerald-100/80 px-2 py-0.5 rounded-md">
                        <Navigation className="w-3 h-3" /> Coordonnées GPS ({Number(selLat).toFixed(4)}, {Number(selLng).toFixed(4)})
                      </span>
                    )}
                  </div>
                </div>

                <div className="pt-1">
                  <a
                    href={selMapsUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl bg-[#0E3864] hover:bg-slate-800 text-white font-extrabold text-xs shadow-xs transition-all"
                  >
                    <Navigation className="w-3.5 h-3.5 text-orange-400" />
                    <span>{selHasGps ? 'Ouvrir l\'itinéraire GPS Google Maps' : 'Localiser sur Google Maps'}</span>
                    <ExternalLink className="w-3 h-3 opacity-80" />
                  </a>
                </div>
              </div>

              {/* Créneau & Contact Client */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200 text-xs space-y-1">
                  <span className="text-[10px] font-extrabold uppercase tracking-wider text-slate-400 block">
                    Créneau Horaire
                  </span>
                  <p className="font-extrabold text-slate-900">
                    {selDate ? new Date(selDate).toLocaleDateString('fr-FR', { weekday: 'short', day: 'numeric', month: 'long', year: 'numeric' }) : 'Aujourd\'hui'}
                  </p>
                  <p className="text-orange-600 font-extrabold flex items-center gap-1">
                    <Clock className="w-3.5 h-3.5" /> {selSlot}
                  </p>
                </div>

                <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200 text-xs space-y-2">
                  <span className="text-[10px] font-extrabold uppercase tracking-wider text-slate-400 block">
                    Contact Client
                  </span>
                  <p className="font-bold text-slate-900">{selClientName}</p>
                  {selClientPhone ? (
                    <div className="flex flex-wrap items-center gap-2 pt-0.5">
                      <a
                        href={`tel:${selClientPhone}`}
                        className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-white border border-slate-200 hover:border-slate-300 text-slate-800 font-bold text-xs"
                      >
                        <Phone className="w-3.5 h-3.5 text-emerald-600" />
                        <span>{selClientPhone}</span>
                      </a>
                      {selWhatsApp && (
                        <a
                          href={selWhatsApp}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs"
                        >
                          <MessageSquare className="w-3.5 h-3.5" />
                          <span>WhatsApp</span>
                        </a>
                      )}
                    </div>
                  ) : (
                    <p className="text-slate-400 italic text-[11px]">Visible dès acceptation</p>
                  )}
                </div>
              </div>

              {/* Description détaillée */}
              {selectedOrder.description && (
                <div className="p-4 rounded-2xl bg-amber-50/60 border border-amber-200/80 text-xs space-y-1">
                  <span className="text-[10px] font-extrabold uppercase tracking-wider text-amber-800 block">
                    Description du problème :
                  </span>
                  <p className="text-slate-800 font-semibold leading-relaxed">
                    {selectedOrder.description}
                  </p>
                </div>
              )}

              {/* Photo si jointe */}
              {selPhoto && (
                <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200 flex items-center justify-between gap-4">
                  <div className="flex items-center gap-3">
                    <img
                      src={selPhoto}
                      alt="Panne"
                      onClick={() => setZoomedPhotoUrl(selPhoto)}
                      className="w-16 h-16 rounded-xl object-cover border border-slate-300 cursor-pointer hover:opacity-90"
                    />
                    <div>
                      <span className="text-xs font-bold text-slate-900 block">Photo de la panne transmise</span>
                      <span className="text-[11px] text-slate-500">Cliquez pour voir en grand format</span>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => setZoomedPhotoUrl(selPhoto)}
                    className="px-3 py-1.5 rounded-xl bg-white border border-slate-200 text-xs font-bold text-slate-700 hover:bg-slate-100"
                  >
                    Agrandir
                  </button>
                </div>
              )}

              {/* Pass QR / Validation terrain client <-> artisan (PR #61 restored) */}
              {normalizeOrderStatus(selectedOrder.status) !== 'annulee' && (
                <OrderQrPass
                  orderRef={selectedOrder.order_ref || `GR-${selectedOrder.id}`}
                  clientName={selClientName}
                  mode="artisan"
                />
              )}

              {/* Bon Pièces Grossiste Zéro Cash (QR Code signé) */}
              <PartsVoucherQrCard
                orderId={selectedOrder.id}
                enabled={Boolean(selectedOrder.paid_at || (selectedOrder.escrow_status && selectedOrder.escrow_status !== 'none'))}
              />

              {/* Actions Footer Modal */}
              <div className="pt-3 border-t border-slate-100 flex flex-wrap items-center justify-end gap-3">
                <button
                  type="button"
                  onClick={() => setSelectedOrder(null)}
                  className="px-4 py-2.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold text-xs"
                >
                  Fermer
                </button>

                {FEATURE_FLAGS.V2_ORDER_CHAT && (
                  <button
                    type="button"
                    onClick={() => {
                      const ord = selectedOrder
                      setSelectedOrder(null)
                      setUnreadByOrder((prev) => ({ ...prev, [ord.id]: 0 }))
                      setChatOrder(ord)
                    }}
                    className="px-4 py-2.5 rounded-xl bg-slate-900 hover:bg-slate-800 text-white font-bold text-xs flex items-center gap-1.5"
                  >
                    <MessageSquare className="w-4 h-4 text-orange-400" />
                    <span>Ouvrir le chat</span>
                  </button>
                )}

                {getNextArtisanTransitions(selectedOrder.status).map((t) => (
                  <button
                    key={t.nextStatus}
                    type="button"
                    onClick={() => {
                      const id = selectedOrder.id
                      setSelectedOrder(null)
                      handleUpdateStatus(id, t.nextStatus)
                    }}
                    className={`px-5 py-2.5 rounded-xl text-white font-extrabold text-xs shadow-md transition-all flex items-center gap-1.5 ${
                      t.tone === 'orange'
                        ? 'bg-orange-500 hover:bg-orange-600'
                        : t.tone === 'blue'
                          ? 'bg-sky-600 hover:bg-sky-700'
                          : t.tone === 'indigo'
                            ? 'bg-indigo-600 hover:bg-indigo-700'
                            : 'bg-emerald-600 hover:bg-emerald-700'
                    }`}
                  >
                    <CheckCircle2 className="w-4 h-4" /> {t.label}
                  </button>
                ))}
              </div>
            </div>
          </div>
        )
      })()}

      {/* Modal Zoom Photo de la panne */}
      {zoomedPhotoUrl && (
        <div
          className="fixed inset-0 z-[100] bg-slate-950/85 backdrop-blur-md flex items-center justify-center p-4"
          onClick={() => setZoomedPhotoUrl(null)}
        >
          <div
            className="relative max-w-3xl w-full bg-white rounded-3xl overflow-hidden shadow-2xl border border-slate-200"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="px-5 py-3.5 bg-slate-900 text-white flex items-center justify-between">
              <span className="text-xs font-bold flex items-center gap-2">
                <ImageIcon className="w-4 h-4 text-orange-400" /> Photo du matériel / de la panne
              </span>
              <button
                type="button"
                onClick={() => setZoomedPhotoUrl(null)}
                className="p-1 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 hover:text-white"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="p-4 bg-slate-100 flex items-center justify-center max-h-[80vh] overflow-auto">
              <img
                src={zoomedPhotoUrl}
                alt="Photo panne agrandie"
                className="max-h-[72vh] w-auto rounded-xl object-contain"
              />
            </div>
          </div>
        </div>
      )}

      {/* Modal Devis complémentaire & Photos Avant/Après (#73) */}
      {FEATURE_FLAGS.V2_ORDER_QUOTES && quoteOrder && (
        <div
          className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-sm flex items-center justify-center p-4"
          onClick={() => setQuoteOrder(null)}
        >
          <div className="max-w-2xl w-full" onClick={(e) => e.stopPropagation()}>
            <OrderQuotePanel
              orderId={quoteOrder.id}
              orderRef={quoteOrder.order_ref || `GR-${quoteOrder.id}`}
              role="artisan"
              user={user}
              onOrderUpdated={() => fetchOrders()}
              onClose={() => setQuoteOrder(null)}
            />
          </div>
        </div>
      )}

      {/* Modal Chat Intervention Artisan <-> Client / Support */}
      {FEATURE_FLAGS.V2_ORDER_CHAT && chatOrder && (
        <div
          className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-sm flex items-center justify-center p-4"
          onClick={() => setChatOrder(null)}
        >
          <div className="max-w-xl w-full" onClick={(e) => e.stopPropagation()}>
            <OrderChatPanel
              orderId={chatOrder.id}
              orderRef={chatOrder.order_ref || `GR-${chatOrder.id}`}
              currentUser={user}
              title={`Chat Mission — ${chatOrder.service_name || chatOrder.domain || 'Intervention'}`}
              onUnreadCountChange={(ordId, count) =>
                setUnreadByOrder((prev) => ({ ...prev, [ordId]: count }))
              }
              onClose={() => setChatOrder(null)}
            />
          </div>
        </div>
      )}

    </div>
  )
}
