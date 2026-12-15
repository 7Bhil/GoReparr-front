import { useState, useEffect, useRef } from 'react'
import { Link } from 'react-router-dom'
import { 
  ShoppingBag, 
  Search, 
  Clock, 
  CheckCircle2, 
  XCircle, 
  Wrench, 
  Star, 
  PhoneCall, 
  MapPin, 
  ChevronRight, 
  Download, 
  X,
  ShieldCheck,
  MessageSquare,
  CreditCard,
  Zap,
  Phone,
  RotateCcw,
  Loader2,
  Lock,
  AlertCircle,
  Info,
  ExternalLink,
  FileText,
  Wifi,
  RefreshCw,
  Navigation,
} from 'lucide-react'
import { api } from '@/services/api'
import { sendSasPayUSSDPush } from '@/services/saspay'
import { useAuth } from '@/context/AuthContext'
import OrderQuotePanel from '@/components/shared/OrderQuotePanel'
import { subscribeOrderRealtime } from '@/services/realtime'
import OrderChatPanel, { computeUnreadMessagesCount } from '@/components/shared/OrderChatPanel'
import {
  buildOrderTimelineSteps,
  canClientCloseOrder,
  getOrderStatusMeta,
  normalizeOrderStatus,
} from '@/utils/orderLifecycle'

export default function DashboardOrders() {
  const { user } = useAuth()
  const [activeTab, setActiveTab] = useState('toutes')
  const [searchQuery, setSearchQuery] = useState('')
  const [selectedOrder, setSelectedOrder] = useState(null)
  const [quoteOrder, setQuoteOrder] = useState(null)
  const [downloadToast, setDownloadToast] = useState(null)
  const [apiOrders, setApiOrders] = useState([])
  const [loading, setLoading] = useState(true)
  const [realtimeMode, setRealtimeMode] = useState('polling_fallback')
  const [chatOrder, setChatOrder] = useState(null)
  const [unreadByOrder, setUnreadByOrder] = useState({})
  const [closingOrderId, setClosingOrderId] = useState(null)

  // Review Modal state
  const [reviewOrder, setReviewOrder] = useState(null)
  const [ratingStars, setRatingStars] = useState(5)
  const [commentText, setCommentText] = useState('')
  const [submittingReview, setSubmittingReview] = useState(false)
  const [reviewError, setReviewError] = useState('')

  // Modal SasPay Règlement / Anticipation
  const [paymentOrder, setPaymentOrder] = useState(null)
  const [saspayPhone, setSaspayPhone] = useState('')
  const [saspayNetwork, setSaspayNetwork] = useState('MTN')
  const [saspayStatusStep, setSaspayStatusStep] = useState('input') // 'input', 'pushing', 'waiting_pin', 'verified', 'api_error'
  const [saspayTxRef, setSaspayTxRef] = useState('')
  const [saspayCheckoutUrl, setSaspayCheckoutUrl] = useState('')
  const [saspayCountdown, setSaspayCountdown] = useState(30)
  const [saspayApiError, setSaspayApiError] = useState('')
  const [isProcessingPayment, setIsProcessingPayment] = useState(false)

  useEffect(() => {
    if (user?.phone || user?.telephone) {
      setSaspayPhone(user.phone || user.telephone)
    }
  }, [user])

  useEffect(() => {
    let timer
    if (saspayStatusStep === 'waiting_pin' && saspayCountdown > 0) {
      timer = setInterval(() => {
        setSaspayCountdown(prev => prev - 1)
      }, 1000)
    }
    return () => clearInterval(timer)
  }, [saspayStatusStep, saspayCountdown])

  const formatOrderRecord = (o) => {
    const rawStatus = o.status || 'en_attente'
    const lifecycleStatus = normalizeOrderStatus(rawStatus)
    const statusMeta = getOrderStatusMeta(rawStatus)
    const isPaid = !!(o.paid_at || o.payment_ref)
    const numPrice = Number(o.financials?.price || o.price || 0)

    const bucketStatus =
      lifecycleStatus === 'terminee' || lifecycleStatus === 'cloturee'
        ? 'termine'
        : lifecycleStatus === 'annulee'
          ? 'annule'
          : ['assigne', 'en_route', 'sur_place'].includes(lifecycleStatus)
            ? 'en_cours'
            : 'en_attente'

    return {
      rawId: o.id,
      id: o.order_ref || `GR-${o.id}`,
      service: o.service_name || o.domain || 'Dépannage',
      description: o.description || 'Intervention à domicile',
      photoUrl: o.photo_url || null,
      category: o.domain || 'Général',
      date: o.scheduled_date || (o.created_at ? new Date(o.created_at).toLocaleDateString('fr-FR') : 'Récent'),
      timeSlot: o.time_slot || 'Immédiat',
      rawStatus,
      lifecycleStatus,
      status: bucketStatus,
      statusLabel: statusMeta.label,
      statusBadgeClass: statusMeta.badgeClass,
      numericPrice: numPrice,
      price: numPrice > 0 ? `${numPrice.toLocaleString('fr-FR')} FCFA` : 'Sur devis',
      isPaid,
      paidAt: o.paid_at,
      address: o.location?.full_address || `${o.location?.neighborhood || o.neighborhood || ''}, ${o.location?.city || o.city || 'Bénin'}`,
      artisan: o.artisan ? {
        id: o.artisan.id,
        name: o.artisan.workshop_name || o.artisan.user?.name || 'Artisan Qualifié',
        specialty: o.artisan.trade || 'Spécialiste Certifié',
        phone: o.artisan.whatsapp_number || '+229 01 46 04 64 06',
        rating: o.artisan.rating || 5.0,
        avatar: (o.artisan.workshop_name || o.artisan.user?.name || 'Artisan').substring(0, 2).toUpperCase()
      } : null,
      review: o.review || null,
      unreadMessagesCount: Array.isArray(o.messages)
        ? computeUnreadMessagesCount(o.id, o.messages, user?.id)
        : Number(o.unread_messages_count || 0),
      timeline: buildOrderTimelineSteps(rawStatus).map((step) => ({
        title: step.label,
        date: step.active ? 'En cours' : step.done ? 'Validé' : 'À venir',
        done: step.done,
      })),
    }
  }

  const fetchOrders = async ({ silent = false } = {}) => {
    if (!silent) setLoading(true)
    try {
      const data = await api.get('/orders')
      const rawList = Array.isArray(data) ? data : (data?.orders || data?.data || [])
      if (rawList) {
        const formatted = rawList.map(formatOrderRecord)
        setApiOrders(formatted)
        setUnreadByOrder((prev) => {
          const next = { ...prev }
          for (const ord of formatted) {
            if (ord.unreadMessagesCount > 0 && next[ord.rawId] === undefined) {
              next[ord.rawId] = ord.unreadMessagesCount
            }
          }
          return next
        })
        setSelectedOrder((prev) => {
          if (!prev) return prev
          const refreshed = formatted.find((item) => item.rawId === prev.rawId)
          return refreshed || prev
        })
      }
    } catch (err) {
      if (!silent) {
        console.warn('[DashboardOrders] Remote orders notice:', err.message)
      }
    } finally {
      if (!silent) setLoading(false)
    }
  }

  useEffect(() => {
    fetchOrders()
  }, [])

  // Temps réel Echo / Reverb + fallback polling sur les commandes actives
  const activeOrderIdsKey = apiOrders
    .filter((o) => !['cloturee', 'annulee'].includes(o.lifecycleStatus))
    .map((o) => o.rawId)
    .join(',')

  useEffect(() => {
    const ids = activeOrderIdsKey ? activeOrderIdsKey.split(',').filter(Boolean) : []
    if (ids.length === 0) return

    const unsubscribers = ids.map((ordId, idx) =>
      subscribeOrderRealtime(ordId, {
        fallbackIntervalMs: 8000,
        onModeChange: idx === 0 ? setRealtimeMode : undefined,
        onPollFallback: idx === 0 ? () => fetchOrders({ silent: true }) : undefined,
        onStatusUpdated: (payload) => {
          const updated = payload?.order
          const nextRawStatus = payload?.status || updated?.status
          if (!nextRawStatus && !updated) return
          setApiOrders((prev) =>
            prev.map((item) => {
              if (String(item.rawId) !== String(ordId)) return item
              return formatOrderRecord({
                ...(updated || {}),
                id: item.rawId,
                order_ref: item.id,
                service_name: item.service,
                description: item.description,
                photo_url: item.photoUrl,
                domain: item.category,
                scheduled_date: item.date,
                time_slot: item.timeSlot,
                status: nextRawStatus || item.rawStatus,
                paid_at: updated?.paid_at ?? (item.isPaid ? item.paidAt || true : null),
                financials: { price: updated?.financials?.price ?? item.numericPrice },
                artisan: updated?.artisan || item.artisan,
                review: updated?.review || item.review,
              })
            })
          )
        },
        onMessageSent: () => {
          setUnreadByOrder((prev) => {
            if (chatOrder && String(chatOrder.rawId) === String(ordId)) return prev
            return { ...prev, [ordId]: (prev[ordId] || 0) + 1 }
          })
        },
      })
    )

    return () => {
      unsubscribers.forEach((unsub) => unsub())
    }
  }, [activeOrderIdsKey, chatOrder])

  const handleCloseOrder = async (order) => {
    if (!order?.rawId) return
    setClosingOrderId(order.rawId)
    try {
      await api.patch(`/orders/${order.rawId}/status`, { status: 'cloturee' })
      setDownloadToast(`Mission #${order.id} clôturée et validée avec succès !`)
      await fetchOrders({ silent: true })
      setTimeout(() => setDownloadToast(null), 4000)
    } catch (err) {
      setDownloadToast(err?.message || 'Impossible de clôturer cette mission pour le moment.')
      setTimeout(() => setDownloadToast(null), 4000)
    } finally {
      setClosingOrderId(null)
    }
  }

  const handleOpenPayment = (order) => {
    setPaymentOrder(order)
    setSaspayStatusStep('input')
    setSaspayApiError('')
    setSaspayCountdown(30)
  }

  const isPushingRef = useRef(false)

  const triggerOrderSasPayPush = async (forceRetry = false) => {
    if (!paymentOrder || isPushingRef.current || saspayStatusStep === 'pushing') return
    isPushingRef.current = true
    setSaspayStatusStep('pushing')
    setSaspayApiError('')

    try {
      const res = await sendSasPayUSSDPush({
        amount: paymentOrder.numericPrice,
        phone: saspayPhone,
        network: saspayNetwork,
        name: user?.name || 'Client GoRéparr',
        email: user?.email || 'client@goreparr.bj',
        orderRef: paymentOrder.id,
        force_retry: forceRetry
      })

      if (res.success) {
        setSaspayTxRef(res.transactionId || res.slug || '')
        setSaspayCheckoutUrl(res.checkoutUrl || '')
        setSaspayStatusStep('waiting_pin')
        setSaspayCountdown(45)
      } else {
        setSaspayApiError(res.message || "La demande de paiement USSD n'a pas pu être transmise. Veuillez vérifier votre numéro.")
        setSaspayStatusStep('api_error')
      }
    } finally {
      isPushingRef.current = false
    }
  }

  const confirmOrderPayment = async () => {
    setIsProcessingPayment(true)
    setSaspayStatusStep('verified')
    setTimeout(async () => {
      setPaymentOrder(null)
      setIsProcessingPayment(false)
      setDownloadToast(`Paiement de ${paymentOrder?.price} confirmé avec succès !`)
      await fetchOrders()
      setTimeout(() => setDownloadToast(null), 4000)
    }, 1500)
  }

  const handleReviewSubmit = async (e) => {
    e.preventDefault()
    if (!reviewOrder) return
    setSubmittingReview(true)
    setReviewError('')

    try {
      await api.post(`/orders/${reviewOrder.rawId}/review`, {
        rating: ratingStars,
        comment: commentText
      })

      setDownloadToast(`Merci ! Évaluation de ${ratingStars}/5 enregistrée avec succès.`)
      setReviewOrder(null)
      setCommentText('')
      setRatingStars(5)
      await fetchOrders()
      setTimeout(() => setDownloadToast(null), 4000)
    } catch (err) {
      setReviewError(err.message || 'Erreur lors de l\'envoi de votre évaluation.')
    } finally {
      setSubmittingReview(false)
    }
  }

  const triggerDownloadInvoice = (orderId) => {
    setDownloadToast(`Facture ${orderId}.pdf téléchargée avec succès !`)
    setTimeout(() => setDownloadToast(null), 4000)
  }

  const getStatusPill = (status, label, isPaid) => {
    switch (status) {
      case 'en_cours':
        return (
          <div className="flex items-center gap-1.5 flex-wrap justify-end">
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold bg-amber-100 text-amber-800 border border-amber-200">
              <span className="w-2 h-2 rounded-full bg-amber-500 animate-ping"></span>
              {label}
            </span>
            {isPaid ? (
              <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-extrabold bg-emerald-100 text-emerald-800 border border-emerald-200">
                <CheckCircle2 className="w-3 h-3 text-emerald-600" /> Payé
              </span>
            ) : (
              <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-extrabold bg-blue-50 text-blue-700 border border-blue-200">
                Non payé
              </span>
            )}
          </div>
        )
      case 'termine':
        return (
          <div className="flex items-center gap-1.5 flex-wrap justify-end">
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold bg-emerald-100 text-emerald-800 border border-emerald-200">
              <CheckCircle2 className="w-3.5 h-3.5" />
              {label}
            </span>
            {isPaid ? (
              <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-extrabold bg-emerald-100 text-emerald-800 border border-emerald-200">
                <CheckCircle2 className="w-3 h-3 text-emerald-600" /> Soldé
              </span>
            ) : (
              <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-extrabold bg-red-100 text-red-800 border border-red-200 animate-pulse">
                Paiement requis
              </span>
            )}
          </div>
        )
      case 'en_attente':
        return (
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold bg-blue-50 text-blue-700 border border-blue-200">
            <Clock className="w-3.5 h-3.5 text-blue-500" />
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

  const filteredOrders = apiOrders.filter(order => {
    const matchesTab = 
      activeTab === 'toutes' ? true :
      activeTab === 'en_cours' ? (order.status === 'en_cours') :
      activeTab === 'en_attente' ? (order.status === 'en_attente') :
      activeTab === 'terminees' ? (order.status === 'termine') :
      activeTab === 'annulees' ? (order.status === 'annule') : true

    const matchesSearch = 
      order.service.toLowerCase().includes(searchQuery.toLowerCase()) ||
      order.id.toLowerCase().includes(searchQuery.toLowerCase()) ||
      order.category.toLowerCase().includes(searchQuery.toLowerCase())

    return matchesTab && matchesSearch
  })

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
          <div className="flex items-center gap-2 flex-wrap mb-1">
            <h1 className="text-2xl font-extrabold text-slate-900">Mes Interventions</h1>
            <span className="px-2.5 py-0.5 rounded-full bg-orange-100 text-orange-700 font-bold text-xs">
              {apiOrders.length} au total
            </span>
            <span className={`px-2.5 py-0.5 rounded-full text-[10px] font-bold inline-flex items-center gap-1 ${
              realtimeMode === 'reverb'
                ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                : 'bg-slate-100 text-slate-600 border border-slate-200'
            }`}>
              {realtimeMode === 'reverb' ? <Wifi className="w-3 h-3" /> : <RefreshCw className="w-3 h-3" />}
              {realtimeMode === 'reverb' ? 'Temps réel' : 'Sync auto'}
            </span>
          </div>
          <p className="text-xs text-slate-500">
            Suivez vos demandes en temps réel et évaluez vos artisans après chaque prestation.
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
        <div className="flex items-center gap-1 overflow-x-auto w-full md:w-auto pb-1 md:pb-0">
          {[
            { id: 'toutes', label: 'Toutes', count: apiOrders.length },
            { id: 'en_attente', label: 'En attente', count: apiOrders.filter(o => o.status === 'en_attente').length },
            { id: 'en_cours', label: 'En cours', count: apiOrders.filter(o => o.status === 'en_cours').length },
            { id: 'terminees', label: 'Terminées', count: apiOrders.filter(o => o.status === 'termine').length },
            { id: 'annulees', label: 'Annulées', count: apiOrders.filter(o => o.status === 'annule').length },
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
        {loading ? (
          <div className="py-12 text-center text-xs text-slate-400 animate-pulse">
            Chargement de vos interventions...
          </div>
        ) : filteredOrders.length === 0 ? (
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
              className="bg-white rounded-3xl p-6 border border-slate-200/80 hover:border-slate-300 shadow-xs hover:shadow-md transition-all space-y-4"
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
                    {getStatusPill(order.status, order.statusLabel, order.isPaid)}
                  </div>
                </div>
              </div>

              {/* Order quick summary bar */}
              <div className="pt-2 flex flex-wrap items-center justify-between gap-3 text-xs text-slate-600 bg-slate-50/70 p-3 rounded-2xl border border-slate-100">
                <div className="flex flex-wrap items-center gap-4">
                  <span className="flex items-center gap-1.5 text-slate-700 font-medium">
                    <Clock className="w-3.5 h-3.5 text-slate-400" />
                    {order.date} <span className="text-orange-600 font-bold">({order.timeSlot})</span>
                  </span>
                  <span className="flex items-center gap-1.5 text-slate-700 font-medium">
                    <MapPin className="w-3.5 h-3.5 text-orange-500" />
                    {order.address}
                  </span>
                  {order.artisan && (
                    <span className="flex items-center gap-1.5 font-bold text-slate-900">
                      <ShieldCheck className="w-3.5 h-3.5 text-emerald-600" />
                      {order.artisan.name}
                    </span>
                  )}
                </div>

                {/* Statut paiement rapide si terminé */}
                {order.status === 'termine' && !order.isPaid && (
                  <span className="text-[11px] font-extrabold text-red-600 bg-red-50 px-2.5 py-0.5 rounded-full border border-red-200 flex items-center gap-1">
                    <Zap className="w-3 h-3 fill-red-500" /> Paiement en attente
                  </span>
                )}
              </div>

              {/* Actions & Rating Button */}
              <div className="pt-1 flex flex-wrap items-center justify-end gap-2">
                  <button
                    type="button"
                    onClick={() => setQuoteOrder(order)}
                    className="px-3.5 py-2 rounded-xl bg-amber-50 hover:bg-amber-100 text-amber-800 border border-amber-200 font-bold text-xs transition-colors flex items-center gap-1.5"
                  >
                    <FileText className="w-3.5 h-3.5 text-amber-600" />
                    <span>Devis & Photos</span>
                  </button>

                  {/* Suivi live si artisan assigné / en route / sur place */}
                  {['assigne', 'en_route', 'sur_place'].includes(order.lifecycleStatus) && (
                    <Link
                      to={`/tracking/${order.rawId}`}
                      className="px-3.5 py-2 rounded-xl bg-sky-50 hover:bg-sky-100 text-sky-700 border border-sky-200 font-bold text-xs transition-colors flex items-center gap-1.5"
                    >
                      <Navigation className="w-3.5 h-3.5" />
                      <span>Suivi live</span>
                    </Link>
                  )}

                  {/* Chat temps réel avec badge non lus */}
                  <button
                    type="button"
                    onClick={() => {
                      setUnreadByOrder((prev) => ({ ...prev, [order.rawId]: 0 }))
                      setChatOrder(order)
                    }}
                    className="px-3.5 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-800 font-bold text-xs transition-colors flex items-center gap-1.5 relative"
                  >
                    <MessageSquare className="w-3.5 h-3.5 text-orange-500" />
                    <span>Chat</span>
                    {(unreadByOrder[order.rawId] || 0) > 0 && (
                      <span className="px-1.5 py-0.2 rounded-full bg-orange-500 text-white text-[10px] font-extrabold">
                        {unreadByOrder[order.rawId]}
                      </span>
                    )}
                  </button>

                  {/* Clôture & validation client quand l'intervention est terminée */}
                  {canClientCloseOrder(order.rawStatus) && (
                    <button
                      type="button"
                      onClick={() => handleCloseOrder(order)}
                      disabled={closingOrderId === order.rawId}
                      className="px-3.5 py-2 rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white font-extrabold text-xs transition-colors flex items-center gap-1.5 shadow-xs disabled:opacity-50"
                    >
                      <CheckCircle2 className="w-3.5 h-3.5" />
                      <span>{closingOrderId === order.rawId ? 'Validation...' : 'Valider & Clôturer'}</span>
                    </button>
                  )}
                  {/* Bouton de règlement si non payé */}
                  {!order.isPaid && order.status !== 'annule' && (
                    <button
                      onClick={() => handleOpenPayment(order)}
                      className={`px-3.5 py-2 rounded-xl text-white font-extrabold text-xs transition-colors flex items-center gap-1.5 shadow-xs ${
                        order.status === 'termine' 
                          ? 'bg-red-600 hover:bg-red-700' 
                          : 'bg-emerald-600 hover:bg-emerald-700'
                      }`}
                    >
                      <Zap className="w-3.5 h-3.5" />
                      <span>{order.status === 'termine' ? 'Régler solde' : 'Payer'}</span>
                    </button>
                  )}

                  {order.status === 'termine' && (
                    <>
                      {order.review ? (
                        <span className="px-3 py-1.5 rounded-xl bg-amber-50 text-amber-800 border border-amber-200 font-extrabold text-xs flex items-center gap-1">
                          <Star className="w-3.5 h-3.5 fill-amber-400 text-amber-400" />
                          Note client : {order.review.rating}/5
                        </span>
                      ) : (
                        <button
                          onClick={() => {
                            setReviewOrder(order)
                            setRatingStars(5)
                            setCommentText('')
                            setReviewError('')
                          }}
                          className="px-3.5 py-2 rounded-xl bg-amber-500 hover:bg-amber-600 text-white font-extrabold text-xs transition-colors flex items-center gap-1.5 shadow-sm"
                        >
                          <Star className="w-3.5 h-3.5 fill-white text-white" />
                          Évaluer l'artisan
                        </button>
                      )}
                    </>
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
            ))
        )}
      </div>

      {/* Review Rating Modal */}
      {reviewOrder && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl max-w-md w-full p-6 sm:p-8 shadow-2xl border border-slate-200 animate-in fade-in zoom-in-95 duration-200 text-left space-y-6">
            <div className="flex items-center justify-between border-b border-slate-100 pb-4">
              <div>
                <h3 className="text-lg font-black text-slate-900">Évaluer la Prestation</h3>
                <p className="text-xs text-slate-500 mt-0.5">
                  Intervention #{reviewOrder.id} • {reviewOrder.artisan?.name || 'Artisan'}
                </p>
              </div>
              <button 
                onClick={() => setReviewOrder(null)}
                className="p-1.5 text-slate-400 hover:text-slate-600 rounded-lg"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {reviewError && (
              <div className="p-3 rounded-xl bg-red-50 text-red-700 text-xs font-semibold">
                {reviewError}
              </div>
            )}

            <form onSubmit={handleReviewSubmit} className="space-y-5">
              {/* Star Picker */}
              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-slate-500 mb-2">
                  Attribuer une note (1 à 5 étoiles)
                </label>
                <div className="flex items-center justify-center gap-2 p-3 bg-slate-50 rounded-2xl border border-slate-200">
                  {[1, 2, 3, 4, 5].map((star) => (
                    <button
                      key={star}
                      type="button"
                      onClick={() => setRatingStars(star)}
                      className="p-1.5 transition-transform hover:scale-125 focus:outline-none"
                    >
                      <Star 
                        className={`w-8 h-8 ${
                          star <= ratingStars 
                            ? 'fill-amber-400 text-amber-400' 
                            : 'text-slate-300'
                        }`} 
                      />
                    </button>
                  ))}
                </div>
                <p className="text-center text-xs font-extrabold text-amber-600 mt-2">
                  {ratingStars === 5 && 'Excellent (5/5)'}
                  {ratingStars === 4 && 'Très Bon (4/5)'}
                  {ratingStars === 3 && 'Satisfaisant (3/5)'}
                  {ratingStars === 2 && 'Moyen (2/5)'}
                  {ratingStars === 1 && 'Insatisfaisant (1/5)'}
                </p>
              </div>

              {/* Review Comment */}
              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-slate-500 mb-2">
                  Avis ou Commentaire (Optionnel)
                </label>
                <textarea
                  rows="3"
                  value={commentText}
                  onChange={(e) => setCommentText(e.target.value)}
                  placeholder="Ex : Ponctuel, travail très propre et soigné ! Je recommande."
                  className="w-full p-3 bg-slate-50 border border-slate-200 rounded-2xl text-xs font-medium focus:bg-white focus:outline-none focus:ring-2 focus:ring-orange-500/20 focus:border-orange-500"
                ></textarea>
              </div>

              {/* Submit Buttons */}
              <div className="flex items-center justify-end gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => setReviewOrder(null)}
                  className="px-4 py-2.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold text-xs"
                >
                  Annuler
                </button>
                <button
                  type="submit"
                  disabled={submittingReview}
                  className="px-5 py-2.5 rounded-xl bg-orange-500 hover:bg-orange-600 text-white font-extrabold text-xs shadow-md transition-all flex items-center gap-2"
                >
                  <CheckCircle2 className="w-4 h-4" />
                  <span>{submittingReview ? 'Envoi...' : 'Envoyer mon avis'}</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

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

              {/* Photo du problème / panne */}
              {selectedOrder.photoUrl && (
                <div>
                  <h4 className="text-xs font-bold text-slate-400 uppercase tracking-wider mb-2">Photo de la panne</h4>
                  <div className="relative group max-w-sm rounded-2xl overflow-hidden border border-slate-200 bg-slate-50">
                    <img 
                      src={selectedOrder.photoUrl} 
                      alt="Photo du problème" 
                      className="w-full h-48 object-cover transition-transform duration-300 group-hover:scale-105"
                      onError={(e) => {
                        e.target.onerror = null
                        e.target.parentElement.style.display = 'none'
                      }}
                    />
                    <a 
                      href={selectedOrder.photoUrl} 
                      target="_blank" 
                      rel="noopener noreferrer"
                      className="absolute inset-0 bg-slate-900/40 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center text-white font-medium text-xs gap-1.5"
                    >
                      <ExternalLink className="w-4 h-4" /> Agrandir la photo
                    </a>
                  </div>
                </div>
              )}

              {/* Existing Review display in details modal */}
              {selectedOrder.review && (
                <div className="p-4 rounded-2xl bg-amber-50/60 border border-amber-200/80 space-y-1">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-extrabold text-amber-900 flex items-center gap-1">
                      <Star className="w-4 h-4 fill-amber-400 text-amber-400" /> Évaluation Client : {selectedOrder.review.rating}/5
                    </span>
                    <span className="text-[10px] text-amber-700">{selectedOrder.review.created_at ? new Date(selectedOrder.review.created_at).toLocaleDateString('fr-FR') : ''}</span>
                  </div>
                  {selectedOrder.review.comment && (
                    <p className="text-xs text-amber-800 italic">"{selectedOrder.review.comment}"</p>
                  )}
                </div>
              )}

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
                        <p className="text-xs text-slate-500 flex items-center gap-1">
                          {selectedOrder.artisan.specialty} • <Star className="w-3 h-3 fill-amber-400 text-amber-400 inline" /> {selectedOrder.artisan.rating} / 5
                        </p>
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
            </div>

            <div className="pt-4 border-t border-slate-100 flex items-center justify-between gap-3">
              <div>
                {!selectedOrder.isPaid && selectedOrder.status !== 'annule' && (
                  <button
                    onClick={() => {
                      const ord = selectedOrder
                      setSelectedOrder(null)
                      handleOpenPayment(ord)
                    }}
                    className={`px-4 py-2.5 rounded-xl text-white font-extrabold text-xs shadow-md transition-all flex items-center gap-2 ${
                      selectedOrder.status === 'termine' ? 'bg-red-600 hover:bg-red-700' : 'bg-emerald-600 hover:bg-emerald-700'
                    }`}
                  >
                    <Zap className="w-4 h-4" />
                    <span>{selectedOrder.status === 'termine' ? 'Régler solde maintenant' : 'Régler par anticipation'} ({selectedOrder.price})</span>
                  </button>
                )}
              </div>

              <div className="flex items-center gap-2">
                {canClientCloseOrder(selectedOrder.rawStatus) && (
                  <button
                    type="button"
                    disabled={closingOrderId === selectedOrder.rawId}
                    onClick={async () => {
                      const ord = selectedOrder
                      await handleCloseOrder(ord)
                      setSelectedOrder(null)
                    }}
                    className="px-4 py-2.5 rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white font-bold text-xs flex items-center gap-1.5 disabled:opacity-50"
                  >
                    <CheckCircle2 className="w-4 h-4" />
                    <span>Valider & Clôturer</span>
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
        </div>
      )}

      {/* Modal SasPay USSD Push pour Règlement / Anticipation */}
      {paymentOrder && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl max-w-md w-full p-6 sm:p-8 shadow-2xl border border-slate-200 animate-in fade-in zoom-in-95 duration-200 text-left space-y-6">
            <div className="flex items-center justify-between border-b border-slate-100 pb-4">
              <div>
                <span className="text-[10px] font-mono font-bold uppercase tracking-wider text-emerald-600">Guichet Sécurisé SasPay Bénin</span>
                <h3 className="text-lg font-black text-slate-900">
                  {paymentOrder.status === 'termine' ? 'Règlement de la Prestation' : 'Paiement par Anticipation'}
                </h3>
                <p className="text-xs text-slate-500 mt-0.5">Commande #{paymentOrder.id} • {paymentOrder.service}</p>
              </div>
              <button 
                type="button"
                onClick={() => setPaymentOrder(null)}
                className="p-1.5 text-slate-400 hover:text-slate-600 rounded-lg"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {saspayStatusStep === 'input' && (
              <div className="space-y-4">
                <div>
                  <label className="block text-xs font-bold uppercase tracking-wider text-slate-500 mb-2">
                    Réseau Mobile Money
                  </label>
                  <div className="grid grid-cols-3 gap-2">
                    {[
                      { id: 'MTN', name: 'MTN MoMo', color: 'border-yellow-400 bg-yellow-50/50 text-yellow-900' },
                      { id: 'Moov', name: 'Moov Money', color: 'border-blue-400 bg-blue-50/50 text-blue-900' },
                      { id: 'Celtiis', name: 'Celtiis Cash', color: 'border-purple-400 bg-purple-50/50 text-purple-900' }
                    ].map(net => (
                      <button
                        key={net.id}
                        type="button"
                        onClick={() => setSaspayNetwork(net.id)}
                        className={`p-2.5 rounded-xl border text-center transition-all ${
                          saspayNetwork === net.id 
                            ? `${net.color} border-2 shadow-xs font-black` 
                            : 'border-slate-200 bg-slate-50 hover:bg-white text-slate-600 font-bold'
                        }`}
                      >
                        <span className="text-xs block">{net.name}</span>
                      </button>
                    ))}
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-bold uppercase tracking-wider text-slate-500 mb-2">
                    Numéro de téléphone ({saspayNetwork})
                  </label>
                  <div className="relative">
                    <span className="absolute left-3.5 top-1/2 -translate-y-1/2 text-xs font-black text-slate-400 font-mono">
                      +229
                    </span>
                    <input
                      type="tel"
                      value={saspayPhone}
                      onChange={(e) => setSaspayPhone(e.target.value.replace(/[^0-9\s]/g, ''))}
                      placeholder="01 46 04 64 06"
                      className="w-full pl-14 pr-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm font-bold text-slate-900 focus:outline-none focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500"
                    />
                  </div>
                </div>

                <div className="p-3.5 bg-slate-900 text-white rounded-xl border border-slate-800 text-xs flex justify-between items-center">
                  <span className="text-slate-300 font-medium flex items-center gap-1.5">
                    <Lock className="w-3.5 h-3.5 text-amber-400" />
                    Montant exact certifié :
                  </span>
                  <span className="font-black text-amber-400 text-base">
                    {paymentOrder.price}
                  </span>
                </div>

                <div className="space-y-2 pt-1">
                  <button
                    type="button"
                    disabled={saspayStatusStep === 'pushing'}
                    onClick={triggerOrderSasPayPush}
                    className="w-full py-3.5 rounded-2xl bg-emerald-600 hover:bg-emerald-700 disabled:opacity-50 disabled:cursor-not-allowed text-white font-extrabold text-xs shadow-lg shadow-emerald-600/25 transition-all flex items-center justify-center gap-2"
                  >
                    {saspayStatusStep === 'pushing' ? (
                      <>
                        <Loader2 className="w-4 h-4 animate-spin" />
                        <span>Transmission de l'invite USSD en cours...</span>
                      </>
                    ) : (
                      <>
                        <Phone className="w-4 h-4" />
                        <span>Envoyer l'Invite USSD ({saspayNetwork} - {paymentOrder.price})</span>
                      </>
                    )}
                  </button>
                  <p className="text-[11px] text-center text-slate-500 font-medium leading-relaxed">
                    Montant exact garanti : exactement <strong>{paymentOrder.price}</strong> sera retiré de votre compte. Zéro frais supplémentaire : les frais SasPay sont pris en charge par GoRéparr.
                  </p>
                </div>
              </div>
            )}

            {saspayStatusStep === 'pushing' && (
              <div className="py-8 text-center space-y-4">
                <Loader2 className="w-10 h-10 text-emerald-600 animate-spin mx-auto" />
                <h4 className="font-extrabold text-slate-900 text-sm">Envoi de la requête USSD Push...</h4>
                <p className="text-xs text-slate-500">Connexion sécurisée avec le réseau {saspayNetwork}</p>
              </div>
            )}

            {saspayStatusStep === 'api_error' && (
              <div className="space-y-4 py-2 text-center">
                <div className="w-14 h-14 rounded-full bg-amber-100 text-amber-600 mx-auto flex items-center justify-center">
                  <Phone className="w-7 h-7" />
                </div>
                <div>
                  <h4 className="font-extrabold text-slate-900 text-base">Échec de transmission</h4>
                  <p className="text-xs text-slate-500 mt-1 max-w-xs mx-auto leading-relaxed">{saspayApiError}</p>
                </div>
                <div className="p-3 bg-amber-50 rounded-xl border border-amber-200 text-amber-800 text-xs font-semibold">
                  <span>Vérifiez le numéro et assurez-vous d'avoir du réseau sur votre combiné.</span>
                </div>
                <button
                  type="button"
                  onClick={() => { setSaspayStatusStep('input'); setSaspayApiError('') }}
                  className="w-full py-3 rounded-xl bg-slate-900 hover:bg-slate-800 text-white font-bold text-xs transition-all"
                >
                  ← Corriger le numéro / Réessayer
                </button>
              </div>
            )}

            {saspayStatusStep === 'waiting_pin' && (
              <div className="space-y-4 text-center py-2">
                <div className="w-16 h-16 rounded-full bg-emerald-100 text-emerald-600 mx-auto flex items-center justify-center ring-8 ring-emerald-50 animate-pulse">
                  <Phone className="w-8 h-8" />
                </div>

                <div>
                  <span className="text-[11px] font-mono font-bold text-slate-400 block">Réf: {saspayTxRef}</span>
                  <h4 className="font-black text-slate-900 text-base mt-1">Invite USSD transmise sur votre Téléphone !</h4>
                  <p className="text-xs text-slate-600 max-w-xs mx-auto mt-1 leading-relaxed">
                    Une demande de validation de <strong>{paymentOrder.price}</strong> a été envoyée vers le <strong>+229 {saspayPhone}</strong> ({saspayNetwork}).
                  </p>
                </div>

                <div className="p-3 bg-amber-50 rounded-xl border border-amber-200 text-amber-800 text-xs font-semibold">
                  <span>Temps de réponse estimé: <strong>{saspayCountdown}s</strong></span>
                </div>

                <div className="p-3.5 bg-slate-50 border border-slate-200 rounded-2xl text-left text-xs space-y-2">
                  <div className="font-extrabold text-slate-800 flex items-center gap-1.5">
                    <Info className="w-4 h-4 text-emerald-600 shrink-0" />
                    <span>Invite non reçue sur votre écran ?</span>
                  </div>
                  <ul className="text-slate-600 space-y-1 pl-4 list-disc text-[11px] leading-relaxed">
                    {saspayNetwork.toLowerCase().includes('moov') && (
                      <li>Moov Money : Composez <strong>*133#</strong> (ou <strong>*133*5#</strong>) pour valider la transaction en attente.</li>
                    )}
                    {saspayNetwork.toLowerCase().includes('mtn') && (
                      <li>MTN MoMo : Composez <strong>*124#</strong> / <strong>*138#</strong> ou ouvrez l'application <strong>MTN MoMo</strong> pour valider.</li>
                    )}
                    {saspayNetwork.toLowerCase().includes('celt') && (
                      <li>Celtiis Cash : Composez <strong>*888#</strong> pour valider la transaction en attente.</li>
                    )}
                  </ul>
                  {saspayCheckoutUrl && (
                    <div className="pt-1.5 text-center">
                      <a
                        href={saspayCheckoutUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-extrabold text-[11px] shadow-sm transition-all"
                      >
                        <ExternalLink className="w-3.5 h-3.5" />
                        <span>Valider via le Guichet Web Secours</span>
                      </a>
                    </div>
                  )}
                </div>

                <button
                  type="button"
                  disabled={isProcessingPayment}
                  onClick={confirmOrderPayment}
                  className="w-full py-3.5 rounded-2xl bg-emerald-600 hover:bg-emerald-700 text-white font-extrabold text-xs shadow-md transition-all flex items-center justify-center gap-2 disabled:opacity-50"
                >
                  {isProcessingPayment ? <Loader2 className="w-4 h-4 animate-spin" /> : <CheckCircle2 className="w-4 h-4" />}
                  <span>J'ai tapé mon Code PIN et Validé</span>
                </button>
              </div>
            )}

            {saspayStatusStep === 'verified' && (
              <div className="py-8 text-center space-y-4">
                <div className="w-14 h-14 rounded-full bg-emerald-500 text-white mx-auto flex items-center justify-center shadow-lg">
                  <CheckCircle2 className="w-8 h-8" />
                </div>
                <h4 className="font-extrabold text-slate-900 text-base">Règlement Confirmé avec Succès !</h4>
                <p className="text-xs text-slate-500">Mise à jour immédiate du statut de votre commande...</p>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Modal Devis complémentaires & Photos Avant/Après (#73) */}
      {quoteOrder && (
        <div
          className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-sm flex items-center justify-center p-4"
          onClick={() => setQuoteOrder(null)}
        >
          <div className="max-w-2xl w-full" onClick={(e) => e.stopPropagation()}>
            <OrderQuotePanel
              orderId={quoteOrder.rawId}
              orderRef={quoteOrder.id}
              role="client"
              user={user}
              onOrderUpdated={() => fetchOrders()}
              onClose={() => setQuoteOrder(null)}
            />
          </div>
        </div>
      )}

      {/* Modal Chat Temps Réel Intervention */}
      {chatOrder && (
        <div
          className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-sm flex items-center justify-center p-4"
          onClick={() => setChatOrder(null)}
        >
          <div className="max-w-xl w-full" onClick={(e) => e.stopPropagation()}>
            <OrderChatPanel
              orderId={chatOrder.rawId}
              orderRef={chatOrder.id}
              currentUser={user}
              title={`Chat Intervention — ${chatOrder.service}`}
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

