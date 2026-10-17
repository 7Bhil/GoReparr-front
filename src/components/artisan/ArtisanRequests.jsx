import { useState, useEffect } from 'react'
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
  X
} from 'lucide-react'
import { api } from '@/services/api'

export default function ArtisanRequests() {
  const [searchQuery, setSearchQuery] = useState('')
  const [orders, setOrders] = useState([])
  const [loading, setLoading] = useState(true)
  const [updatingId, setUpdatingId] = useState(null)
  const [actionFeedback, setActionFeedback] = useState(null)
  const [zoomedPhotoUrl, setZoomedPhotoUrl] = useState(null)

  const fetchOrders = async () => {
    setLoading(true)
    try {
      const res = await api.get('/orders')
      const list = Array.isArray(res) ? res : (res.orders || res.data || [])
      setOrders(list)
    } catch (err) {
      console.warn('[ArtisanRequests] Error loading orders:', err.message)
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    fetchOrders()
  }, [])

  const handleUpdateStatus = async (orderId, newStatus) => {
    setUpdatingId(orderId)
    setActionFeedback(null)
    try {
      await api.patch(`/orders/${orderId}/status`, { status: newStatus })
      setActionFeedback({
        type: 'success',
        message: newStatus === 'en_cours' 
          ? 'Mission acceptée avec succès ! Toutes les coordonnées du client et son itinéraire Google Maps sont débloqués.' 
          : 'Mission marquée comme terminée. Le client a été invité à solder le paiement.'
      })
      await fetchOrders()
    } catch (err) {
      console.error('Error updating order status:', err)
      const errorMsg = err.response?.data?.message || err.message || 'Impossible d\'accepter cette mission.'
      setActionFeedback({
        type: 'error',
        message: errorMsg.includes('déjà été acceptée') 
          ? 'Cette mission vient d\'être prise en charge par un autre artisan.'
          : errorMsg
      })
      await fetchOrders()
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
            Consultez le détail complet des pannes, photos, créneaux horaires et lancez l'itinéraire Google Maps en 1 clic.
          </p>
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
            const price = req.financials?.price ?? req.price
            const netArtisan = req.financials?.artisan_payout_amount ?? (price ? Math.round(Number(price) * 0.85) : null)
            const photoUrl = req.photo_url || null
            const mapsUrl = buildGoogleMapsUrl(req)
            const whatsappUrl = buildWhatsAppUrl(clientPhone, req.order_ref || req.id, req.service_name || req.domain)

            return (
              <div key={req.id} className="bg-white rounded-3xl p-6 border border-slate-200/90 shadow-sm hover:shadow-md transition-all space-y-5">
                {/* Header */}
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-slate-100">
                  <div className="flex items-center gap-3">
                    <div className="w-12 h-12 rounded-2xl bg-orange-100 text-orange-600 flex items-center justify-center font-extrabold shrink-0">
                      <Wrench className="w-6 h-6" />
                    </div>
                    <div>
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="text-xs font-mono font-bold text-slate-500">#{req.order_ref || req.id}</span>
                        {String(req.urgency).toLowerCase() === 'urgent' ? (
                          <span className="px-2.5 py-0.5 rounded-full bg-red-100 text-red-700 text-[10px] font-extrabold flex items-center gap-1">
                            <Zap className="w-3 h-3 fill-red-500" /> Urgence Immédiate (&lt; 30 min)
                          </span>
                        ) : (
                          <span className="px-2.5 py-0.5 rounded-full bg-slate-100 text-slate-700 text-[10px] font-bold flex items-center gap-1">
                            <Calendar className="w-3 h-3" /> Rendez-vous Programmé
                          </span>
                        )}
                      </div>
                      <h3 className="text-base sm:text-lg font-black text-slate-900 mt-0.5">{req.service_name || req.domain}</h3>
                    </div>
                  </div>

                  <div className="sm:text-right">
                    <span className="text-lg font-black text-slate-900 block">
                      {price ? `${Number(price).toLocaleString('fr-FR')} FCFA` : 'Sur Devis'}
                    </span>
                    {netArtisan && (
                      <span className="text-[11px] font-bold text-emerald-700 block">
                        Net Artisan (85%) : {Number(netArtisan).toLocaleString('fr-FR')} FCFA
                      </span>
                    )}
                    <span className={`text-[10px] font-extrabold px-2.5 py-0.5 rounded-full inline-block mt-1 ${
                      req.status === 'terminee' || req.status === 'termine' ? 'bg-emerald-100 text-emerald-800' :
                      req.status === 'en_cours' ? 'bg-amber-100 text-amber-800' : 'bg-blue-100 text-blue-800'
                    }`}>
                      {req.status === 'en_attente' ? 'En attente d\'artisan' : req.status === 'en_cours' ? 'Intervention en cours' : 'Terminée'}
                    </span>
                  </div>
                </div>

                {/* Bloc Complet : Lieu / Adresse + Horaire + Client */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4 bg-slate-50/80 p-4 rounded-2xl border border-slate-200/70 text-xs">
                  {/* Colonne 1 : Lieu & Adresse exacte */}
                  <div className="space-y-2.5">
                    <div className="flex items-start gap-2.5">
                      <MapPin className="w-4 h-4 text-orange-500 shrink-0 mt-0.5" />
                      <div>
                        <span className="text-[10px] font-extrabold uppercase tracking-wider text-slate-400 block">
                          Lieu & Adresse exacte d'intervention
                        </span>
                        <p className="font-extrabold text-slate-900 text-sm">
                          {city} {neighborhood ? `• Quartier ${neighborhood}` : ''}
                        </p>
                        <p className="text-slate-700 font-semibold mt-0.5 leading-relaxed">
                          {fullAddress}
                        </p>
                        {hasGpsCoords && (
                          <span className="inline-flex items-center gap-1 mt-1 text-[10px] font-bold text-emerald-700 bg-emerald-100/80 px-2 py-0.5 rounded-md">
                            <Navigation className="w-3 h-3" /> Coordonnées GPS exactes ({Number(lat).toFixed(4)}, {Number(lng).toFixed(4)})
                          </span>
                        )}
                      </div>
                    </div>

                    {/* Bouton Itinéraire Google Maps */}
                    <div className="pt-1 pl-6">
                      <a
                        href={mapsUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl bg-[#0E3864] hover:bg-slate-800 text-white font-extrabold text-xs shadow-xs transition-all"
                      >
                        <Navigation className="w-3.5 h-3.5 text-orange-400" />
                        <span>{hasGpsCoords ? 'Lancer l\'itinéraire GPS Google Maps' : 'Voir l\'adresse sur Google Maps'}</span>
                        <ExternalLink className="w-3 h-3 opacity-80" />
                      </a>
                    </div>
                  </div>

                  {/* Colonne 2 : Créneau horaire & Contact Client */}
                  <div className="space-y-2.5 border-t md:border-t-0 md:border-l border-slate-200/80 pt-3 md:pt-0 md:pl-4">
                    <div className="flex items-start gap-2.5">
                      <Calendar className="w-4 h-4 text-orange-500 shrink-0 mt-0.5" />
                      <div>
                        <span className="text-[10px] font-extrabold uppercase tracking-wider text-slate-400 block">
                          Date & Heure choisies par le client
                        </span>
                        <p className="font-extrabold text-slate-900 text-sm">
                          {scheduledDate ? new Date(scheduledDate).toLocaleDateString('fr-FR', { weekday: 'short', day: 'numeric', month: 'long', year: 'numeric' }) : 'Aujourd\'hui'}
                        </p>
                        <p className="text-orange-600 font-extrabold mt-0.5 flex items-center gap-1">
                          <Clock className="w-3.5 h-3.5" /> Créneau : {timeSlot}
                        </p>
                      </div>
                    </div>

                    <div className="flex items-start gap-2.5 pt-1">
                      <User className="w-4 h-4 text-slate-500 shrink-0 mt-0.5" />
                      <div className="w-full">
                        <span className="text-[10px] font-extrabold uppercase tracking-wider text-slate-400 block">
                          Coordonnées du Client
                        </span>
                        <p className="font-bold text-slate-900">{clientName}</p>
                        {clientPhone ? (
                          <div className="flex flex-wrap items-center gap-2 mt-1.5">
                            <a
                              href={`tel:${clientPhone}`}
                              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-white border border-slate-200 hover:border-slate-300 text-slate-800 font-bold text-xs shadow-2xs transition-all"
                            >
                              <Phone className="w-3.5 h-3.5 text-emerald-600" />
                              <span>{clientPhone}</span>
                            </a>
                            {whatsappUrl && (
                              <a
                                href={whatsappUrl}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs shadow-2xs transition-all"
                              >
                                <MessageSquare className="w-3.5 h-3.5" />
                                <span>WhatsApp</span>
                              </a>
                            )}
                          </div>
                        ) : (
                          <p className="text-slate-400 italic text-[11px]">Numéro visible dès acceptation</p>
                        )}
                      </div>
                    </div>
                  </div>
                </div>

                {/* Explication de la panne & Photo jointe */}
                <div className="space-y-3">
                  <div className="p-4 rounded-2xl bg-amber-50/60 border border-amber-200/80 text-xs space-y-1">
                    <span className="text-[10px] font-extrabold uppercase tracking-wider text-amber-800 block">
                      Explication détaillée de la panne / Consignes du client :
                    </span>
                    <p className="text-slate-800 font-semibold leading-relaxed text-sm">
                      {req.description || 'Aucune précision supplémentaire fournie.'}
                    </p>
                  </div>

                  {photoUrl && (
                    <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                      <div className="flex items-center gap-3">
                        <img
                          src={photoUrl}
                          alt="Photo de la panne"
                          onClick={() => setZoomedPhotoUrl(photoUrl)}
                          className="w-20 h-20 rounded-xl object-cover border border-slate-300 cursor-pointer hover:opacity-90 transition-opacity shrink-0"
                        />
                        <div>
                          <span className="inline-flex items-center gap-1 text-xs font-extrabold text-slate-900">
                            <ImageIcon className="w-4 h-4 text-orange-500" /> Photo de la panne jointe par le client
                          </span>
                          <p className="text-[11px] text-slate-500 mt-0.5">
                            Cliquez sur l'image pour l'agrandir en plein écran et préparer vos outils.
                          </p>
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={() => setZoomedPhotoUrl(photoUrl)}
                        className="px-3.5 py-2 rounded-xl bg-white border border-slate-200 hover:bg-slate-100 text-xs font-bold text-slate-700 self-start sm:self-center shrink-0"
                      >
                        Agrandir la photo
                      </button>
                    </div>
                  )}
                </div>

                {/* Actions */}
                <div className="pt-3 flex flex-wrap items-center justify-between gap-3 border-t border-slate-100">
                  <span className="text-[11px] text-slate-400 font-medium">
                    Publiée le {req.timeline?.created_at || req.created_at ? new Date(req.timeline?.created_at || req.created_at).toLocaleString('fr-FR') : 'Récent'}
                  </span>

                  <div className="flex items-center gap-3">
                    {req.status === 'en_attente' && (
                      <button
                        onClick={() => handleUpdateStatus(req.id, 'en_cours')}
                        disabled={updatingId === req.id}
                        className="px-5 py-2.5 rounded-xl bg-orange-500 hover:bg-orange-600 text-white font-extrabold text-xs shadow-md transition-all flex items-center gap-1.5 disabled:opacity-50"
                      >
                        <CheckCircle2 className="w-4 h-4" /> Accepter la Mission
                      </button>
                    )}

                    {req.status === 'en_cours' && (
                      <button
                        onClick={() => handleUpdateStatus(req.id, 'terminee')}
                        disabled={updatingId === req.id}
                        className="px-5 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-extrabold text-xs shadow-md transition-all flex items-center gap-1.5 disabled:opacity-50"
                      >
                        <CheckCircle2 className="w-4 h-4" /> Marquer comme Terminé
                      </button>
                    )}

                    {(req.status === 'terminee' || req.status === 'termine') && (
                      <span className="text-xs font-bold text-emerald-600 flex items-center gap-1">
                        <CheckCircle2 className="w-4 h-4" /> Mission terminée
                      </span>
                    )}
                  </div>
                </div>
              </div>
            )
          })
        )}
      </div>

      {/* Modal Zoom Photo de la panne */}
      {zoomedPhotoUrl && (
        <div
          className="fixed inset-0 z-50 bg-slate-950/80 backdrop-blur-xs flex items-center justify-center p-4"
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

    </div>
  )
}
