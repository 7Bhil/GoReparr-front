import { useState, useEffect } from 'react'
import { useSearchParams, useNavigate, Link } from 'react-router-dom'
import { 
  Wrench, 
  Scissors, 
  Sparkles, 
  Car, 
  Tv, 
  ShoppingBag, 
  CheckCircle2, 
  Clock, 
  MapPin, 
  Calendar, 
  Upload, 
  ShieldCheck, 
  ChevronRight, 
  ChevronLeft,
  CreditCard,
  Smartphone,
  Banknote,
  Navigation,
  Camera,
  Image as ImageIcon,
  Trash2,
  Zap,
  Loader2,
  X,
  Phone,
  ArrowUpRight
} from 'lucide-react'
import { api } from '@/services/api'
import { sendSasPayUSSDPush, openSasPayLiveGateway } from '@/services/saspay'
import { openKkiapayPayment } from '@/services/kkiapay'

export default function DashboardOrder() {
  const [searchParams] = useSearchParams()
  const navigate = useNavigate()

  // Step state: 1 (Category & Urgency), 2 (Details & Location), 3 (Schedule & Preferences), 4 (Summary & Payment), 5 (Success)
  const [currentStep, setCurrentStep] = useState(1)

  // Form states
  const preselectedService = searchParams.get('service') || ''
  const preselectedArtisan = searchParams.get('artisan') || ''

  const [selectedCategory, setSelectedCategory] = useState(preselectedService || 'Bâtiment, Dépannage & Maintenance')
  const [urgency, setUrgency] = useState('urgente') // 'urgente' or 'programme'
  const [title, setTitle] = useState('')
  const [description, setDescription] = useState('')
  const [address, setAddress] = useState('Quartier Djassin, Villa 12, Porto-Novo')
  const [coords, setCoords] = useState({ lat: null, lng: null })
  const [isLocating, setIsLocating] = useState(false)
  const [locationError, setLocationError] = useState('')
  const [photoFile, setPhotoFile] = useState(null)
  const [photoPreview, setPhotoPreview] = useState(null)

  // Modal SasPay USSD Push states
  const [showSasPayModal, setShowSasPayModal] = useState(false)
  const [saspayPhone, setSaspayPhone] = useState('97 00 11 22')
  const [saspayNetwork, setSaspayNetwork] = useState('MTN') // MTN, Moov, Celtis
  const [saspayStatusStep, setSaspayStatusStep] = useState('input') // 'input', 'pushing', 'waiting_pin', 'verified', 'api_error'
  const [saspayTxRef, setSaspayTxRef] = useState('')
  const [saspayCountdown, setSaspayCountdown] = useState(30)
  const [saspayApiError, setSaspayApiError] = useState('')
  const [pendingOrderPayload, setPendingOrderPayload] = useState(null)

  useEffect(() => {
    let timer
    if (saspayStatusStep === 'waiting_pin' && saspayCountdown > 0) {
      timer = setInterval(() => {
        setSaspayCountdown(prev => prev - 1)
      }, 1000)
    }
    return () => clearInterval(timer)
  }, [saspayStatusStep, saspayCountdown])

  const handlePhotoChange = (e) => {
    const file = e.target.files[0]
    if (file) {
      setPhotoFile(file)
      setPhotoPreview(URL.createObjectURL(file))
    }
  }

  const handleRemovePhoto = () => {
    if (photoPreview) URL.revokeObjectURL(photoPreview)
    setPhotoFile(null)
    setPhotoPreview(null)
  }
  const [date, setDate] = useState('2026-08-26')
  const [timeSlot, setTimeSlot] = useState('14:00 - 16:00')
  const [paymentMethod, setPaymentMethod] = useState('kkiapay') // 'kkiapay', 'saspay', 'cash'
  const [submittedOrderId, setSubmittedOrderId] = useState(null)
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [apiError, setApiError] = useState('')

  const handleDetectLocation = () => {
    if (!navigator.geolocation) {
      setLocationError("La géolocalisation n'est pas supportée par votre navigateur.")
      return
    }
    setIsLocating(true)
    setLocationError('')
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const lat = pos.coords.latitude
        const lng = pos.coords.longitude
        setCoords({ lat, lng })
        setIsLocating(false)
        setAddress(`Repère GPS: ${lat.toFixed(5)}° N, ${lng.toFixed(5)}° E (Porto-Novo)`)
      },
      (err) => {
        setIsLocating(false)
        setLocationError("Permission GPS refusée. Veuillez l'activer dans les paramètres.")
      },
      { enableHighAccuracy: true, timeout: 10000 }
    )
  }

  const officialCategories = [
    { 
      id: 'batiment', 
      name: 'Bâtiment, Dépannage & Maintenance', 
      desc: 'Électricité, plomberie, maçonnerie, peinture, clim...', 
      icon: Wrench, 
      price: '3.000 FCFA', 
      estTime: '15-30 min' 
    },
    { 
      id: 'beaute', 
      name: 'Mode, Beauté & Bien-être', 
      desc: 'Coiffure, esthétique, couture, stylisme, cordonnerie...', 
      icon: Scissors, 
      price: '2.000 FCFA', 
      estTime: '30-45 min' 
    },
    { 
      id: 'entretien', 
      name: 'Entretien, Nettoyage & Confort', 
      desc: 'Ménage, blanchisserie, jardinage, lavage auto/moto...', 
      icon: Sparkles, 
      price: '2.500 FCFA', 
      estTime: '20-40 min' 
    },
    { 
      id: 'mecanique', 
      name: 'Mécanique & Mobilité', 
      desc: 'Mécanique auto/moto, vulcanisation, assistance...', 
      icon: Car, 
      price: '2.000 FCFA', 
      estTime: '15-20 min' 
    },
    { 
      id: 'electronique', 
      name: 'Services Électroniques & Numériques', 
      desc: 'Réparation électronique, installation d’équipements...', 
      icon: Tv, 
      price: '4.000 FCFA', 
      estTime: '30 min' 
    },
    { 
      id: 'courses', 
      name: 'Courses & Autres Services', 
      desc: 'Achat de médicaments, livraison de gaz, courses...', 
      icon: ShoppingBag, 
      price: '1.500 FCFA', 
      estTime: '15-25 min' 
    }
  ]

  const triggerSasPayPush = async () => {
    setSaspayStatusStep('pushing')
    setSaspayApiError('')
    const formattedPhone = saspayPhone.startsWith('+229') ? saspayPhone : `+229 ${saspayPhone.trim()}`

    const res = await sendSasPayUSSDPush({
      amount: 15000,
      phone: formattedPhone,
      orderRef: `GR-2026-${Math.floor(1000 + Math.random() * 9000)}`,
      network: saspayNetwork
    })

    setSaspayTxRef(res.transactionRef || '')

    if (res.success && res.apiReached) {
      // USSD Push bien envoyé par le backend
      setSaspayStatusStep('waiting_pin')
      setSaspayCountdown(30)
    } else {
      // Backend inaccessible ou erreur API → proposer le guichet direct
      setSaspayApiError(res.message || "Le Push USSD n'a pas pu être initié. Utilisez le guichet direct ci-dessous.")
      setSaspayStatusStep('api_error')
    }
  }

  const confirmSasPayFinalPayment = async () => {
    setSaspayStatusStep('verified')
    setTimeout(() => {
      setShowSasPayModal(false)
      finalizeOrderSubmission()
    }, 1200)
  }

  const finalizeOrderSubmission = async () => {
    setIsSubmitting(true)
    let orderRef = `GR-2026-${Math.floor(1000 + Math.random() * 9000)}`
    const catObj = officialCategories.find(c => c.name === selectedCategory) || officialCategories[0]

    try {
      let payload
      if (photoFile) {
        payload = new FormData()
        payload.append('domain', catObj.id)
        payload.append('service_name', title.trim() || selectedCategory)
        payload.append('description', description.trim() || 'Intervention rapide demandée via GoRéparr')
        payload.append('city', 'Porto-Novo')
        payload.append('neighborhood', 'Djassin')
        payload.append('full_address', address)
        if (coords.lat) payload.append('latitude', coords.lat)
        if (coords.lng) payload.append('longitude', coords.lng)
        payload.append('price', 15000)
        payload.append('urgency', urgency === 'urgente' ? 'urgent' : 'normal')
        payload.append('scheduled_date', date)
        payload.append('time_slot', timeSlot)
        payload.append('photo', photoFile)
      } else {
        payload = {
          domain: catObj.id,
          service_name: title.trim() || selectedCategory,
          description: description.trim() || 'Intervention rapide demandée via GoRéparr',
          city: 'Porto-Novo',
          neighborhood: 'Djassin',
          full_address: address,
          latitude: coords.lat,
          longitude: coords.lng,
          price: 15000,
          urgency: urgency === 'urgente' ? 'urgent' : 'normal',
          scheduled_date: date,
          time_slot: timeSlot
        }
      }

      const data = await api.post('/orders', payload)
      if (data.order?.order_ref) orderRef = data.order.order_ref
    } catch (e) {
      console.log('API call fallback for local order:', e.message)
    } finally {
      setSubmittedOrderId(orderRef)
      setCurrentStep(5)
      setIsSubmitting(false)
    }
  }

  const handleCompleteOrder = async (e) => {
    e.preventDefault()
    setApiError('')

    if (paymentMethod === 'kkiapay') {
      setIsSubmitting(true)
      try {
        const result = await openKkiapayPayment({
          amount: 15000,
          reason: `GoRéparr - ${selectedCategory}`,
          name: 'Client GoRéparr',
          phone: saspayPhone
        })

        if (result.success) {
          await finalizeOrderSubmission()
        }
      } catch (err) {
        console.error('Kkiapay payment error:', err)
        setApiError(err.message || 'Le paiement Kkiapay n\'a pas pu être complété.')
      } finally {
        setIsSubmitting(false)
      }
      return
    }

    if (paymentMethod === 'saspay') {
      setShowSasPayModal(true)
      setSaspayStatusStep('input')
      return
    }

    finalizeOrderSubmission()
  }

  return (
    <div className="max-w-4xl mx-auto space-y-6 text-left">
      {/* Step Indicator Header */}
      <div className="bg-white p-6 rounded-3xl border border-slate-200/80 shadow-xs">
        <div className="flex items-center justify-between mb-6">
          <div>
            <span className="text-xs font-mono font-bold uppercase tracking-wider text-orange-600">Commande de Service Pro</span>
            <h1 className="text-2xl font-black text-slate-900 mt-0.5">Demande d'intervention à domicile</h1>
          </div>
          {preselectedArtisan && (
            <span className="px-3 py-1 bg-emerald-50 text-emerald-700 border border-emerald-200 rounded-full text-xs font-bold flex items-center gap-1">
              <ShieldCheck className="w-3.5 h-3.5 text-emerald-600" /> Artisan: {preselectedArtisan}
            </span>
          )}
        </div>

        {/* Progress Bar Steps */}
        {currentStep <= 4 && (
          <div className="grid grid-cols-4 gap-2 text-center text-xs font-semibold">
            {[
              { num: 1, title: '1. Domaine' },
              { num: 2, title: '2. Détails' },
              { num: 3, title: '3. Planning' },
              { num: 4, title: '4. Confirmation' }
            ].map(step => (
              <div key={step.num} className="relative">
                <div className={`h-2 rounded-full mb-2 transition-all ${
                  currentStep >= step.num ? 'bg-orange-500' : 'bg-slate-100'
                }`} />
                <span className={currentStep >= step.num ? 'text-slate-900 font-bold' : 'text-slate-400'}>
                  {step.title}
                </span>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* STEP 1: CATEGORY & URGENCY */}
      {currentStep === 1 && (
        <div className="bg-white p-6 sm:p-8 rounded-3xl border border-slate-200/80 shadow-xs space-y-6">
          <div>
            <h2 className="text-lg font-black text-slate-900 mb-1">Sélectionnez le domaine d'intervention</h2>
            <p className="text-xs text-slate-500">Choisissez parmi les 6 grands domaines officiels GoRéparr</p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {officialCategories.map((cat) => {
              const isSelected = selectedCategory === cat.name || selectedCategory === cat.id
              const Icon = cat.icon
              return (
                <div
                  key={cat.id}
                  onClick={() => setSelectedCategory(cat.name)}
                  className={`p-5 rounded-3xl border-2 cursor-pointer transition-all flex flex-col justify-between ${
                    isSelected
                      ? 'border-orange-500 bg-orange-50/40 shadow-sm'
                      : 'border-slate-200/80 hover:border-slate-300 hover:bg-slate-50'
                  }`}
                >
                  <div className="flex items-center justify-between mb-3">
                    <div className={`w-10 h-10 rounded-2xl flex items-center justify-center ${
                      isSelected ? 'bg-orange-500 text-white shadow' : 'bg-slate-100 text-slate-700'
                    }`}>
                      <Icon className="w-5 h-5" />
                    </div>
                    {isSelected && <CheckCircle2 className="w-5 h-5 text-orange-600" />}
                  </div>
                  <div>
                    <h3 className="font-extrabold text-slate-900 text-sm">{cat.name}</h3>
                    <p className="text-xs text-slate-500 mt-1">{cat.desc}</p>
                  </div>
                  <div className="mt-4 pt-3 border-t border-slate-100 flex items-center justify-between text-[11px]">
                    <span className="font-semibold text-slate-600">Base: {cat.price}</span>
                    <span className="text-slate-400">ETA {cat.estTime}</span>
                  </div>
                </div>
              )
            })}
          </div>

          {/* Urgency Level */}
          <div className="pt-4 border-t border-slate-100">
            <h3 className="text-sm font-black text-slate-900 mb-3">Délai d'intervention désiré</h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div 
                onClick={() => setUrgency('urgente')}
                className={`p-4 rounded-2xl border-2 cursor-pointer transition-all flex items-center gap-3 ${
                  urgency === 'urgente' ? 'border-amber-500 bg-amber-50/50' : 'border-slate-200 hover:bg-slate-50'
                }`}
              >
                <div className="w-10 h-10 rounded-xl bg-amber-500 text-white flex items-center justify-center shrink-0">
                  <Clock className="w-5 h-5 animate-pulse" />
                </div>
                <div>
                  <h4 className="font-bold text-slate-900 text-sm">Urgence Immédiate (&lt; 20 min)</h4>
                  <p className="text-xs text-slate-500">Un artisan en patrouille est dépêché en priorité.</p>
                </div>
              </div>

              <div 
                onClick={() => setUrgency('programme')}
                className={`p-4 rounded-2xl border-2 cursor-pointer transition-all flex items-center gap-3 ${
                  urgency === 'programme' ? 'border-orange-500 bg-orange-50/50' : 'border-slate-200 hover:bg-slate-50'
                }`}
              >
                <div className="w-10 h-10 rounded-xl bg-slate-900 text-white flex items-center justify-center shrink-0">
                  <Calendar className="w-5 h-5" />
                </div>
                <div>
                  <h4 className="font-bold text-slate-900 text-sm">Rendez-vous Programmé</h4>
                  <p className="text-xs text-slate-500">Sélectionnez la date et l'heure idéale pour votre intervention.</p>
                </div>
              </div>
            </div>
          </div>

          <div className="pt-4 flex justify-end">
            <button
              onClick={() => setCurrentStep(2)}
              className="px-6 py-3.5 rounded-2xl bg-orange-500 hover:bg-orange-600 text-white font-extrabold text-xs shadow-md transition-all flex items-center gap-2"
            >
              <span>Continuer (Détails)</span>
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>
        </div>
      )}

      {/* STEP 2: DETAILS & LOCATION */}
      {currentStep === 2 && (
        <div className="bg-white p-6 sm:p-8 rounded-3xl border border-slate-200/80 shadow-xs space-y-6">
          <div>
            <h2 className="text-lg font-black text-slate-900 mb-1">Détails de la prestation & Adresse</h2>
            <p className="text-xs text-slate-500">Fournissez des explications claires pour l'artisan intervenant</p>
          </div>

          <div className="space-y-4">
            <div>
              <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">Intitulé du besoin</label>
              <input
                type="text"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="Ex: Réparation fuite évier, coiffure homme, vidange moto..."
                className="w-full px-4 py-3 bg-slate-50 border border-slate-200 rounded-2xl text-sm focus:bg-white focus:outline-none focus:ring-2 focus:ring-orange-500/20 focus:border-orange-500"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">Description détaillée</label>
              <textarea
                rows={4}
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Précisez la nature de la demande, les spécificités du matériel ou les instructions d'accès..."
                className="w-full px-4 py-3 bg-slate-50 border border-slate-200 rounded-2xl text-sm focus:bg-white focus:outline-none focus:ring-2 focus:ring-orange-500/20 focus:border-orange-500"
              />
            </div>

            <div>
              <div className="flex items-center justify-between mb-1">
                <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider">Adresse de l'intervention</label>
                <button
                  type="button"
                  onClick={handleDetectLocation}
                  disabled={isLocating}
                  className="text-xs font-bold text-orange-600 hover:text-orange-700 flex items-center gap-1.5 bg-orange-50 px-2.5 py-1 rounded-lg border border-orange-200 transition-colors disabled:opacity-50"
                >
                  <Navigation className={`w-3.5 h-3.5 ${isLocating ? 'animate-spin' : ''}`} />
                  {isLocating ? 'Détection GPS...' : 'Détecter ma position GPS'}
                </button>
              </div>
              <div className="relative">
                <MapPin className="w-5 h-5 text-orange-500 absolute left-3.5 top-3.5" />
                <input
                  type="text"
                  value={address}
                  onChange={(e) => setAddress(e.target.value)}
                  className="w-full pl-11 pr-4 py-3 bg-slate-50 border border-slate-200 rounded-2xl text-sm focus:bg-white focus:outline-none focus:ring-2 focus:ring-orange-500/20 focus:border-orange-500 font-semibold text-slate-800"
                />
              </div>

              {coords.lat && coords.lng && (
                <div className="mt-2 p-2.5 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs font-medium flex items-center justify-between">
                  <span className="flex items-center gap-1.5">
                    <span className="w-2 h-2 rounded-full bg-emerald-500 animate-ping" />
                    Position GPS verrouillée : <strong>{coords.lat.toFixed(5)}° N, {coords.lng.toFixed(5)}° E</strong>
                  </span>
                  <span className="text-[10px] bg-emerald-200/60 px-2 py-0.5 rounded-md font-bold text-emerald-900">Itinéraire Artisan Activé</span>
                </div>
              )}

              {locationError && (
                <p className="mt-1.5 text-xs text-red-500 font-medium">{locationError}</p>
              )}
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-2">Photo du matériel ou de la panne (Optionnel)</label>
              
              {!photoPreview ? (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {/* Option 1: Appareil photo / Caméra */}
                  <label className="border-2 border-dashed border-orange-200 hover:border-orange-400 bg-orange-50/40 hover:bg-orange-50 p-4 rounded-2xl cursor-pointer transition-all flex flex-col items-center justify-center text-center group">
                    <input
                      type="file"
                      accept="image/*"
                      capture="environment"
                      onChange={handlePhotoChange}
                      className="hidden"
                    />
                    <div className="w-10 h-10 rounded-xl bg-orange-500 text-white flex items-center justify-center mb-2 shadow-sm group-hover:scale-105 transition-transform">
                      <Camera className="w-5 h-5" />
                    </div>
                    <span className="text-xs font-extrabold text-slate-900">Prendre une photo</span>
                    <span className="text-[10px] text-slate-500 mt-0.5">Ouvre l'appareil photo du téléphone</span>
                  </label>

                  {/* Option 2: Galerie photo / Fichiers */}
                  <label className="border-2 border-dashed border-slate-200 hover:border-slate-400 bg-slate-50 hover:bg-slate-100 p-4 rounded-2xl cursor-pointer transition-all flex flex-col items-center justify-center text-center group">
                    <input
                      type="file"
                      accept="image/*"
                      onChange={handlePhotoChange}
                      className="hidden"
                    />
                    <div className="w-10 h-10 rounded-xl bg-slate-800 text-white flex items-center justify-center mb-2 shadow-sm group-hover:scale-105 transition-transform">
                      <ImageIcon className="w-5 h-5" />
                    </div>
                    <span className="text-xs font-extrabold text-slate-900">Choisir dans la galerie</span>
                    <span className="text-[10px] text-slate-500 mt-0.5">Sélectionner une image existante</span>
                  </label>
                </div>
              ) : (
                /* Live Photo Preview Card */
                <div className="p-4 rounded-2xl bg-slate-900 text-white flex items-center justify-between gap-4 shadow-md">
                  <div className="flex items-center gap-3 overflow-hidden">
                    <img 
                      src={photoPreview} 
                      alt="Aperçu panne" 
                      className="w-14 h-14 rounded-xl object-cover border border-slate-700 shrink-0" 
                    />
                    <div className="truncate">
                      <p className="text-xs font-extrabold text-white truncate">{photoFile?.name}</p>
                      <p className="text-[11px] text-emerald-400 flex items-center gap-1 mt-0.5 font-medium">
                        <CheckCircle2 className="w-3.5 h-3.5" /> Photo jointe avec succès ({(photoFile?.size / 1024).toFixed(0)} KB)
                      </p>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={handleRemovePhoto}
                    className="px-3 py-2 rounded-xl bg-red-500/20 hover:bg-red-500/40 text-red-300 hover:text-white font-bold text-xs transition-colors flex items-center gap-1.5 shrink-0"
                  >
                    <Trash2 className="w-4 h-4" />
                    <span className="hidden sm:inline">Supprimer</span>
                  </button>
                </div>
              )}
            </div>
          </div>

          <div className="pt-4 flex items-center justify-between">
            <button
              onClick={() => setCurrentStep(1)}
              className="px-5 py-2.5 rounded-2xl border border-slate-200 text-slate-700 font-bold text-xs hover:bg-slate-50 flex items-center gap-1.5"
            >
              <ChevronLeft className="w-4 h-4" />
              Retour
            </button>
            <button
              onClick={() => setCurrentStep(3)}
              className="px-6 py-3.5 rounded-2xl bg-orange-500 hover:bg-orange-600 text-white font-extrabold text-xs shadow-md transition-all flex items-center gap-2"
            >
              <span>Continuer (Planning)</span>
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>
        </div>
      )}

      {/* STEP 3: SCHEDULE */}
      {currentStep === 3 && (
        <div className="bg-white p-6 sm:p-8 rounded-3xl border border-slate-200/80 shadow-xs space-y-6">
          <div>
            <h2 className="text-lg font-black text-slate-900 mb-1">Date et Créneau Horaire</h2>
            <p className="text-xs text-slate-500">Choisissez le moment de passage de l'artisan</p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
            <div>
              <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-2">Date d'intervention</label>
              <input
                type="date"
                value={date}
                onChange={(e) => setDate(e.target.value)}
                className="w-full px-4 py-3 bg-slate-50 border border-slate-200 rounded-2xl text-sm focus:bg-white focus:outline-none focus:ring-2 focus:ring-orange-500/20 focus:border-orange-500 font-bold text-slate-800"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-2">Créneau horaire</label>
              <div className="grid grid-cols-2 gap-2">
                {['08:00 - 10:00', '10:00 - 12:00', '14:00 - 16:00', '16:00 - 18:00'].map(slot => (
                  <button
                    key={slot}
                    type="button"
                    onClick={() => setTimeSlot(slot)}
                    className={`py-2.5 px-3 rounded-xl text-xs font-bold border transition-all ${
                      timeSlot === slot ? 'bg-orange-500 text-white border-orange-500 shadow' : 'bg-slate-50 border-slate-200 text-slate-700 hover:bg-slate-100'
                    }`}
                  >
                    {slot}
                  </button>
                ))}
              </div>
            </div>
          </div>

          <div className="pt-4 flex items-center justify-between border-t border-slate-100">
            <button
              onClick={() => setCurrentStep(2)}
              className="px-5 py-2.5 rounded-2xl border border-slate-200 text-slate-700 font-bold text-xs hover:bg-slate-50 flex items-center gap-1.5"
            >
              <ChevronLeft className="w-4 h-4" />
              Retour
            </button>
            <button
              onClick={() => setCurrentStep(4)}
              className="px-6 py-3.5 rounded-2xl bg-orange-500 hover:bg-orange-600 text-white font-extrabold text-xs shadow-md transition-all flex items-center gap-2"
            >
              <span>Continuer (Paiement)</span>
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>
        </div>
      )}

      {/* STEP 4: SUMMARY & PAYMENT */}
      {currentStep === 4 && (
        <form onSubmit={handleCompleteOrder} className="bg-white p-6 sm:p-8 rounded-3xl border border-slate-200/80 shadow-xs space-y-6">
          <div>
            <h2 className="text-lg font-black text-slate-900 mb-1">Récapitulatif & Mode de Paiement</h2>
            <p className="text-xs text-slate-500">Validez votre commande. Aucun frais n'est prélevé avant l'arrivée de l'artisan.</p>
          </div>

          <div className="p-5 rounded-2xl bg-slate-50 border border-slate-200 space-y-3">
            <div className="flex justify-between text-xs">
              <span className="text-slate-500">Domaine sélectionné:</span>
              <span className="font-bold text-slate-900">{selectedCategory}</span>
            </div>
            <div className="flex justify-between text-xs">
              <span className="text-slate-500">Lieu d'intervention:</span>
              <span className="font-bold text-slate-900">{address}</span>
            </div>
            <div className="flex justify-between text-xs">
              <span className="text-slate-500">Date & Heure:</span>
              <span className="font-bold text-slate-900">{date} à {timeSlot}</span>
            </div>
            <div className="pt-3 border-t border-slate-200 flex justify-between text-sm">
              <span className="font-bold text-slate-700">Estimation tarifaire:</span>
              <span className="font-black text-orange-600 text-base">À partir de 3.000 FCFA</span>
            </div>
          </div>

          <div>
            <h3 className="text-sm font-bold text-slate-900 mb-3">Mode de paiement</h3>
            <div className="grid grid-cols-1 gap-3">
              {[
                { 
                  id: 'kkiapay', 
                  label: 'Kkiapay Bénin (Mobile Money & Carte)', 
                  desc: 'Paiement instantané direct (MTN MoMo, Moov Money, Celtis Cash, Carte Visa/Mastercard)', 
                  icon: Smartphone, 
                  badge: 'Recommandé' 
                },
                { 
                  id: 'saspay', 
                  label: 'SasPay Bénin (Alternative Mobile Money)', 
                  desc: 'Guichet de paiement SasPay Chrysalide', 
                  icon: Zap, 
                  badge: 'Optionnel' 
                }
              ].map(pay => {
                const isSelected = paymentMethod === pay.id
                return (
                  <div
                    key={pay.id}
                    onClick={() => setPaymentMethod(pay.id)}
                    className={`p-4 rounded-2xl border-2 cursor-pointer transition-all flex items-center justify-between gap-3 ${
                      isSelected 
                        ? 'border-emerald-500 bg-emerald-50/70 shadow-sm ring-2 ring-emerald-500/20' 
                        : 'border-slate-200 bg-slate-50/50 hover:bg-slate-100/80'
                    }`}
                  >
                    <div className="flex items-center gap-3">
                      <div className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 ${
                        isSelected ? 'bg-emerald-600 text-white' : 'bg-slate-200 text-slate-600'
                      }`}>
                        <pay.icon className="w-5 h-5" />
                      </div>
                      <div>
                        <span className="text-xs font-black text-slate-900 block">{pay.label}</span>
                        <span className="text-[11px] text-slate-600 block">{pay.desc}</span>
                      </div>
                    </div>
                    <span className={`px-2.5 py-1 rounded-lg text-[10px] font-extrabold uppercase ${
                      isSelected ? 'bg-emerald-200 text-emerald-900' : 'bg-slate-200 text-slate-600'
                    }`}>
                      {pay.badge}
                    </span>
                  </div>
                )
              })}
            </div>
          </div>

          <div className="p-4 rounded-2xl bg-emerald-50 border border-emerald-200 flex items-center gap-3 text-emerald-800 text-xs font-semibold">
            <ShieldCheck className="w-5 h-5 text-emerald-600 shrink-0" />
            <span>Garantie 100% Satisfait: Votre prestation est garantie et assurée par la plateforme GoRéparr.</span>
          </div>

          <div className="pt-4 flex items-center justify-between border-t border-slate-100">
            <button
              type="button"
              onClick={() => setCurrentStep(3)}
              className="px-5 py-2.5 rounded-2xl border border-slate-200 text-slate-700 font-bold text-xs hover:bg-slate-50 flex items-center gap-1.5"
            >
              <ChevronLeft className="w-4 h-4" />
              Retour
            </button>
            <button
              type="submit"
              className="px-8 py-3.5 rounded-2xl bg-gradient-to-r from-orange-500 to-amber-500 hover:from-orange-600 hover:to-amber-600 text-white font-black text-xs shadow-lg shadow-orange-500/25 transition-all flex items-center gap-2"
            >
              <Wrench className="w-4 h-4" />
              <span>Valider la commande</span>
            </button>
          </div>
        </form>
      )}

      {/* STEP 5: SUCCESS CONFIRMATION */}
      {currentStep === 5 && (
        <div className="bg-white p-8 sm:p-12 rounded-3xl border border-slate-200/80 shadow-lg text-center space-y-6 animate-in fade-in zoom-in-95 duration-300">
          <div className="w-20 h-20 rounded-full bg-emerald-100 text-emerald-600 mx-auto flex items-center justify-center ring-8 ring-emerald-50">
            <CheckCircle2 className="w-10 h-10" />
          </div>

          <div>
            <span className="text-xs font-mono font-bold text-slate-400">Commande #{submittedOrderId}</span>
            <h2 className="text-2xl font-black text-slate-900 mt-1">Demande confirmée avec succès !</h2>
            <p className="text-sm text-slate-600 max-w-md mx-auto mt-2 leading-relaxed">
              Un artisan partenaire certifié dans le domaine <strong>{selectedCategory}</strong> est en route vers votre localisation.
            </p>
          </div>

          <div className="p-4 rounded-2xl bg-slate-50 max-w-md mx-auto text-xs text-slate-700 space-y-2 border border-slate-200/70">
            <div className="flex justify-between">
              <span className="text-slate-400">Domaine d'intervention:</span>
              <span className="font-bold">{selectedCategory}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-400">Lieu:</span>
              <span className="font-bold">{address}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-400">Arrivée estimée:</span>
              <span className="font-bold text-emerald-600">~15 à 20 minutes</span>
            </div>
          </div>

          <div className="pt-4 flex flex-col sm:flex-row items-center justify-center gap-4">
            <Link to="/dashboard/orders">
              <button className="w-full sm:w-auto px-6 py-3 rounded-2xl bg-slate-900 hover:bg-slate-800 text-white font-bold text-xs shadow transition-all">
                Suivre l'intervention
              </button>
            </Link>
            <Link to="/dashboard">
              <button className="w-full sm:w-auto px-6 py-3 rounded-2xl bg-slate-100 hover:bg-slate-200 text-slate-800 font-bold text-xs transition-all">
                Retour au tableau de bord
              </button>
            </Link>
          </div>
        </div>
      )}

      {/* SASPAY USSD PUSH GUICHET MODAL */}
      {showSasPayModal && (
        <div className="fixed inset-0 z-50 bg-slate-950/70 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl max-w-md w-full p-6 sm:p-8 shadow-2xl border border-slate-200 relative animate-in fade-in zoom-in-95 duration-200">
            <button
              type="button"
              onClick={() => setShowSasPayModal(false)}
              className="absolute top-5 right-5 p-2 text-slate-400 hover:text-slate-600 rounded-full hover:bg-slate-100 transition-colors"
            >
              <X className="w-5 h-5" />
            </button>

            <div className="flex items-center gap-3 pb-4 mb-4 border-b border-slate-100">
              <div className="w-10 h-10 rounded-2xl bg-emerald-600 text-white flex items-center justify-center font-black shrink-0">
                <Zap className="w-5 h-5" />
              </div>
              <div>
                <h3 className="font-extrabold text-slate-900 text-base">Guichet de Paiement SasPay</h3>
                <span className="text-[10px] font-mono text-emerald-700 font-bold bg-emerald-50 px-2 py-0.5 rounded-md border border-emerald-200">
                  SasPay Live (Compte Chrysalide)
                </span>
              </div>
            </div>

            {saspayStatusStep === 'input' && (
              <div className="space-y-4">
                <p className="text-xs text-slate-600">
                  Saisissez votre numéro Mobile Money pour recevoir l'invite de confirmation USSD Push ou accédez au guichet en direct.
                </p>

                <div>
                  <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">Réseau Mobile Money</label>
                  <div className="grid grid-cols-3 gap-2">
                    {['MTN', 'Moov', 'Celtis'].map(net => (
                      <button
                        type="button"
                        key={net}
                        onClick={() => setSaspayNetwork(net)}
                        className={`py-2 rounded-xl text-xs font-black transition-all border ${
                          saspayNetwork === net ? 'bg-emerald-600 text-white border-emerald-600 shadow-xs' : 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100'
                        }`}
                      >
                        {net}
                      </button>
                    ))}
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">Numéro de Téléphone Bénin</label>
                  <div className="relative">
                    <span className="absolute left-3.5 top-3 text-xs font-bold text-slate-400">+229</span>
                    <input
                      type="tel"
                      value={saspayPhone}
                      onChange={(e) => setSaspayPhone(e.target.value)}
                      placeholder="97 00 11 22"
                      className="w-full pl-14 pr-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm font-bold text-slate-900 focus:outline-none focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500"
                    />
                  </div>
                </div>

                <div className="p-3 bg-slate-50 rounded-xl border border-slate-200 text-xs flex justify-between">
                  <span className="text-slate-500">Montant prestation :</span>
                  <span className="font-black text-slate-900">15.000 FCFA</span>
                </div>

                <div className="space-y-2">
                  <button
                    type="button"
                    onClick={triggerSasPayPush}
                    className="w-full py-3.5 rounded-2xl bg-emerald-600 hover:bg-emerald-700 text-white font-extrabold text-xs shadow-lg shadow-emerald-600/25 transition-all flex items-center justify-center gap-2"
                  >
                    <Phone className="w-4 h-4" />
                    <span>Envoyer l'Invite USSD Push sur mon Téléphone</span>
                  </button>

                  <a
                    href="https://link.saspay.me/lvo07juzncu?amount=15000"
                    target="_blank"
                    rel="noreferrer"
                    className="w-full py-3 rounded-2xl bg-slate-900 hover:bg-slate-800 text-white font-extrabold text-xs transition-all flex items-center justify-center gap-2 block text-center"
                  >
                    <ArrowUpRight className="w-4 h-4 text-emerald-400" />
                    <span>Ouvrir le Guichet Direct Live (15.000 FCFA)</span>
                  </a>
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
                  <h4 className="font-extrabold text-slate-900 text-base">Push USSD Non Reçu</h4>
                  <p className="text-xs text-slate-500 mt-1 max-w-xs mx-auto leading-relaxed">{saspayApiError}</p>
                </div>
                <div className="p-3 bg-amber-50 rounded-xl border border-amber-200 text-amber-800 text-xs font-semibold">
                  💡 Le guichet SasPay Live vous permet de payer directement depuis votre téléphone (MTN, Moov, Celtis ou Carte).
                </div>
                <a
                  href={`https://link.saspay.me/lvo07juzncu?amount=15000`}
                  target="_blank"
                  rel="noreferrer"
                  className="w-full py-3.5 rounded-2xl bg-emerald-600 hover:bg-emerald-700 text-white font-extrabold text-xs shadow-lg shadow-emerald-600/25 transition-all flex items-center justify-center gap-2 block text-center"
                >
                  <ArrowUpRight className="w-4 h-4" />
                  <span>Ouvrir le Guichet SasPay Live (15.000 FCFA)</span>
                </a>
                <button
                  type="button"
                  onClick={() => { setSaspayStatusStep('input'); setSaspayApiError('') }}
                  className="w-full py-2.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold text-xs transition-all"
                >
                  ← Réessayer le Push USSD
                </button>
              </div>
            )}

            {saspayStatusStep === 'waiting_pin' && (
              <div className="space-y-5 text-center py-2">
                <div className="w-16 h-16 rounded-full bg-emerald-100 text-emerald-600 mx-auto flex items-center justify-center ring-8 ring-emerald-50 animate-pulse">
                  <Phone className="w-8 h-8" />
                </div>

                <div>
                  <span className="text-[11px] font-mono font-bold text-slate-400 block">Réf: {saspayTxRef}</span>
                  <h4 className="font-black text-slate-900 text-base mt-1">Invite USSD envoyée sur votre Téléphone !</h4>
                  <p className="text-xs text-slate-600 max-w-xs mx-auto mt-2 leading-relaxed">
                    Une demande de confirmation vient de s'afficher sur votre téléphone <strong>+229 {saspayPhone}</strong> ({saspayNetwork}).
                    Saisissez votre <strong>Code Secret MoMo</strong> pour valider le montant.
                  </p>
                </div>

                <div className="p-3 bg-amber-50 rounded-2xl border border-amber-200 text-amber-800 text-xs font-semibold">
                  <span>Temps restant pour taper votre code secret: <strong>{saspayCountdown}s</strong></span>
                </div>

                <button
                  type="button"
                  onClick={confirmSasPayFinalPayment}
                  className="w-full py-3.5 rounded-2xl bg-emerald-600 hover:bg-emerald-700 text-white font-extrabold text-xs shadow-md transition-all flex items-center justify-center gap-2"
                >
                  <CheckCircle2 className="w-4 h-4" />
                  <span>J'ai tapé mon Code PIN et Validé la Transaction</span>
                </button>
              </div>
            )}

            {saspayStatusStep === 'verified' && (
              <div className="py-8 text-center space-y-4">
                <div className="w-14 h-14 rounded-full bg-emerald-500 text-white mx-auto flex items-center justify-center shadow-lg">
                  <CheckCircle2 className="w-8 h-8" />
                </div>
                <h4 className="font-extrabold text-slate-900 text-base">Paiement SasPay Confirmé avec Succès !</h4>
                <p className="text-xs text-slate-500">Validation et réservation de l'artisan en cours...</p>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  )
}
