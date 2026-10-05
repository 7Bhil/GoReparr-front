import { useState, useEffect } from 'react'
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
  MessageSquare
} from 'lucide-react'
import { api } from '@/services/api'

export default function DashboardOrders() {
  const [activeTab, setActiveTab] = useState('toutes')
  const [searchQuery, setSearchQuery] = useState('')
  const [selectedOrder, setSelectedOrder] = useState(null)
  const [downloadToast, setDownloadToast] = useState(null)
  const [apiOrders, setApiOrders] = useState([])
  const [loading, setLoading] = useState(true)

  // Review Modal state
  const [reviewOrder, setReviewOrder] = useState(null)
  const [ratingStars, setRatingStars] = useState(5)
  const [commentText, setCommentText] = useState('')
  const [submittingReview, setSubmittingReview] = useState(false)
  const [reviewError, setReviewError] = useState('')

  const fetchOrders = async () => {
    setLoading(true)
    try {
      const data = await api.get('/orders')
      const rawList = Array.isArray(data) ? data : (data?.orders || data?.data || [])
      if (rawList) {
        const formatted = rawList.map(o => ({
          rawId: o.id,
          id: o.order_ref || `GR-${o.id}`,
          service: o.service_name || o.domain || 'Dépannage',
          description: o.description || 'Intervention à domicile',
          category: o.domain || 'Général',
          date: o.scheduled_date || (o.created_at ? new Date(o.created_at).toLocaleDateString('fr-FR') : 'Récent'),
          timeSlot: o.time_slot || 'Immédiat',
          status: o.status === 'terminee' || o.status === 'termine' ? 'termine' : o.status === 'annulee' ? 'annule' : 'en_cours',
          statusLabel: o.status === 'terminee' || o.status === 'termine' ? 'Terminée' : o.status === 'en_cours' ? 'En cours' : o.status === 'en_route' ? 'En route' : 'En attente',
          price: `${Number(o.financials?.price || o.price || 0).toLocaleString('fr-FR')} FCFA`,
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
          timeline: [
            { title: 'Commande enregistrée', date: o.created_at ? new Date(o.created_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : 'Récemment', done: true },
            { title: o.artisan ? `Artisan assigné (${o.artisan.workshop_name || o.artisan.user?.name || 'Artisan'})` : 'Recherche d\'un artisan', date: 'Effectué', done: !!o.artisan },
            { title: 'Intervention', date: o.status === 'terminee' || o.status === 'termine' ? 'Terminée' : 'En cours', done: o.status === 'terminee' || o.status === 'termine' }
          ]
        }))
        setApiOrders(formatted)
      }
    } catch (err) {
      console.warn('[DashboardOrders] Remote orders notice:', err.message)
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    fetchOrders()
  }, [])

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

  const filteredOrders = apiOrders.filter(order => {
    const matchesTab = 
      activeTab === 'toutes' ? true :
      activeTab === 'en_cours' ? (order.status === 'en_cours') :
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
          <div className="flex items-center gap-2 mb-1">
            <h1 className="text-2xl font-extrabold text-slate-900">Mes Interventions</h1>
            <span className="px-2.5 py-0.5 rounded-full bg-orange-100 text-orange-700 font-bold text-xs">
              {apiOrders.length} au total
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
            { id: 'toutes', label: 'Toutes les commandes', count: apiOrders.length },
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
                    {getStatusPill(order.status, order.statusLabel)}
                  </div>
                </div>
              </div>

              {/* Order Meta details bar */}
              <div className="pt-2 flex flex-col sm:flex-row sm:items-center justify-between gap-4 text-xs text-slate-600">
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

                {/* Actions & Rating Button */}
                <div className="flex items-center gap-2">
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

            <div className="pt-4 border-t border-slate-100 flex items-center justify-end gap-3">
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
