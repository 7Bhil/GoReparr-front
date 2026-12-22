import { useState, useEffect, useRef } from 'react'
import { useSearchParams, useNavigate, Link } from 'react-router-dom'
import { 
  Wrench, 
  Scissors, 
  Brush, 
  Car, 
  Tv, 
  ShoppingBag, 
  CheckCircle2, 
  Clock, 
  MapPin, 
  Calendar, 
  ShieldCheck, 
  ChevronRight, 
  ChevronLeft,
  Navigation,
  Camera,
  Image as ImageIcon,
  Trash2,
  Zap,
  Loader2,
  X,
  Phone,
  ArrowUpRight,
  AlertCircle,
  Lock,
  Info,
  Compass,
  RotateCcw,
  ExternalLink,
  Ticket,
  Download,
  Gift
} from 'lucide-react'
import { api } from '@/services/api'
import {
  sendSasPayUSSDPush,
  verifySasPayTransaction,
  evaluateSasPayVerification,
  isValidSasPayCheckoutUrl,
} from '@/services/saspay'
import { fetchClientLoyalty, validateAndApplyVoucher, markVoucherUsedLocally } from '@/services/loyalty'
import { downloadInvoicePdf } from '@/services/invoices'
import { BENIN_TVA_RATE, buildInvoiceFromOrder, formatFcfa } from '@/utils/invoicePdf'
import { useAuth } from '@/context/AuthContext'
import { FEATURE_FLAGS } from '@/config/features'
import { 
  DOMAINS_CONFIG, 
  SERVICES_CATALOG, 
  getServicesByDomain, 
  getCategoriesByDomain, 
  findServiceById, 
  findDomainById 
} from '@/data/servicesCatalog'
import LocationMapPicker from '@/components/ui/LocationMapPicker'
import { beninData } from '@/data/benin'

const ALL_BENIN_CITIES = Array.from(
  new Set(beninData.departments.flatMap(d => d.communes))
).sort()

export default function DashboardOrder() {
  const [searchParams] = useSearchParams()
  const navigate = useNavigate()
  const { user } = useAuth()

  // Form states & query params
  const preselectedServiceParam = searchParams.get('service') || ''
  const preselectedArtisan = searchParams.get('artisan') || ''
  const preselectedCoupon = searchParams.get('coupon') || ''

  // Step state: 1 (Prestation Selection & Urgency), 2 (Details & Location), 3 (Schedule & Preferences), 4 (Summary & Payment), 5 (Success)
  const [currentStep, setCurrentStep] = useState(1)

  // Paiement SasPay actif
  const ENABLE_SASPAY = true

  const [catalogServices, setCatalogServices] = useState(SERVICES_CATALOG)

  useEffect(() => {
    let isMounted = true
    api.get('/services')
      .then(res => {
        if (!isMounted) return
        const list = res?.data || (Array.isArray(res) ? res : [])
        if (list && list.length > 0) {
          const mapped = list.map(s => {
            const isQuote = Boolean(s.is_quote_required)
            const numeric = isQuote ? 0 : Math.round(parseFloat(s.base_price) || 0)
            const travelFee = s.travel_fee !== null && s.travel_fee !== undefined ? Math.round(parseFloat(s.travel_fee) || 0) : null
            return {
              ...s,
              is_quote_required: isQuote,
              travel_fee: travelFee,
              numericPrice: numeric,
              formattedPrice: isQuote ? 'Sur devis' : (s.formatted_price || (numeric.toLocaleString('fr-FR') + ' FCFA'))
            }
          })
          setCatalogServices(mapped)

          if (preselectedServiceParam) {
            const matched = mapped.find(
              s => s.name.toLowerCase() === preselectedServiceParam.toLowerCase() || 
                   s.id.toString() === preselectedServiceParam ||
                   s.slug === preselectedServiceParam
            )
            if (matched) {
              setSelectedService(matched)
              setSelectedDomain(matched.domain)
              setSelectedSubCategory(matched.category || 'Toutes')
            }
          } else {
            const fallbackInitial = SERVICES_CATALOG[0]
            const matched = fallbackInitial
              ? mapped.find(
                  s =>
                    String(s.id) === String(fallbackInitial.id) ||
                    (fallbackInitial.slug && s.slug === fallbackInitial.slug) ||
                    s.name.toLowerCase() === String(fallbackInitial.name || '').toLowerCase()
                )
              : null
            const nextService = matched || mapped[0]
            if (nextService) {
              setSelectedService(nextService)
              setSelectedDomain(nextService.domain)
              setSelectedSubCategory(nextService.category || 'Toutes')
            }
          }
        }
      })
      .catch(() => {})

    return () => { isMounted = false }
  }, [preselectedServiceParam])

  // Trouver prestation initiale éventuelle depuis URL
  const initialService = SERVICES_CATALOG.find(
    s => s.name.toLowerCase() === preselectedServiceParam.toLowerCase() || 
         s.id.toString() === preselectedServiceParam ||
         s.slug === preselectedServiceParam
  ) || SERVICES_CATALOG[0]

  const [selectedDomain, setSelectedDomain] = useState(initialService.domain)
  const [selectedSubCategory, setSelectedSubCategory] = useState(initialService.category || 'Toutes')
  const [selectedService, setSelectedService] = useState(initialService)
  const [serviceSearch, setServiceSearch] = useState('')

  const [urgency, setUrgency] = useState('urgente') // 'urgente' or 'programme'
  const [description, setDescription] = useState('')
  const [city, setCity] = useState('Cotonou')
  const [neighborhood, setNeighborhood] = useState('Haie Vive')
  const [address, setAddress] = useState('')
  const [coords, setCoords] = useState({ lat: null, lng: null })
  const [isLocating, setIsLocating] = useState(false)
  const [locationError, setLocationError] = useState('')
  const [validationError, setValidationError] = useState('')
  const [photoFile, setPhotoFile] = useState(null)
  const [photoPreview, setPhotoPreview] = useState(null)

  // Modal Assistance GPS Haute Précision
  const [showGpsModal, setShowGpsModal] = useState(false)
  const [gpsModalStep, setGpsModalStep] = useState('prompt') // 'prompt', 'blocked', 'success'

  // Modal SasPay USSD Push states
  const [showSasPayModal, setShowSasPayModal] = useState(false)
  const [saspayPhone, setSaspayPhone] = useState('01 46 04 64 06')
  const [saspayNetwork, setSaspayNetwork] = useState('MTN') // MTN, Moov, Celtis
  const [saspayStatusStep, setSaspayStatusStep] = useState('input') // 'input', 'pushing', 'waiting_pin', 'verified', 'api_error'
  const [saspayTxRef, setSaspayTxRef] = useState('')
  const [saspayCheckoutUrl, setSaspayCheckoutUrl] = useState('')
  const [saspayCountdown, setSaspayCountdown] = useState(30)
  const [saspayApiError, setSaspayApiError] = useState('')
  const [isVerifyingSasPay, setIsVerifyingSasPay] = useState(false)
  const [showWaitEscape, setShowWaitEscape] = useState(false)
  
  const [date, setDate] = useState(() => new Date().toISOString().slice(0, 10))
  const [timeSlot, setTimeSlot] = useState('14:00 - 16:00')
  const [submittedOrderId, setSubmittedOrderId] = useState(null)
  const [serverOrderPrice, setServerOrderPrice] = useState(null)
  const [isSubmitting, setIsSubmitting] = useState(false)

  // Fidélité (10 commandes/mois -> bon de réduction) & Proforma avant paiement
  const [loyaltyStatus, setLoyaltyStatus] = useState(null)
  const [couponInput, setCouponInput] = useState(preselectedCoupon)
  const [appliedVoucher, setAppliedVoucher] = useState(null)
  const [couponError, setCouponError] = useState('')
  const [isValidatingCoupon, setIsValidatingCoupon] = useState(false)
  const [isDownloadingProforma, setIsDownloadingProforma] = useState(false)

  const userId = user?.id
  const userLoyaltyPoints = user?.loyalty_points

  useEffect(() => {
    let isMounted = true
    const controller = new AbortController()
    fetchClientLoyalty({ user: userId ? { id: userId, loyalty_points: userLoyaltyPoints } : null, signal: controller.signal })
      .then((status) => {
        if (isMounted) setLoyaltyStatus(status)
      })
      .catch(() => {})
    return () => {
      isMounted = false
      controller.abort()
    }
  }, [userId, userLoyaltyPoints])

  // Pre-fill user phone number if available
  useEffect(() => {
    if (user?.phone || user?.telephone) {
      setSaspayPhone(user.phone || user.telephone)
    }
  }, [user?.phone, user?.telephone])

  useEffect(() => {
    let timer
    if (saspayStatusStep === 'waiting_pin' && saspayCountdown > 0) {
      timer = setInterval(() => {
        setSaspayCountdown(prev => prev - 1)
      }, 1000)
    }
    return () => clearInterval(timer)
  }, [saspayStatusStep, saspayCountdown])

  useEffect(() => {
    if (!showSasPayModal || (saspayStatusStep !== 'waiting_pin' && !isVerifyingSasPay)) {
      setShowWaitEscape(false)
      return undefined
    }
    const timer = setTimeout(() => {
      setShowWaitEscape(true)
    }, 5000)
    return () => clearTimeout(timer)
  }, [showSasPayModal, saspayStatusStep, isVerifyingSasPay])

  // Fermeture du modal GPS avec la touche Échap
  useEffect(() => {
    const handleKeyDown = (e) => {
      if (e.key === 'Escape' && showGpsModal) {
        setShowGpsModal(false)
      }
    }
    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [showGpsModal])

  const domainIconMap = {
    batiment: Wrench,
    beaute: Scissors,
    entretien: Brush,
    mecanique: Car,
    electronique: Tv,
    courses: ShoppingBag,
  }

  const currentDomainObj = findDomainById(selectedDomain)

  const availableCategoriesForDomain = ['Toutes', ...getCategoriesByDomain(selectedDomain)]

  const filteredServicesForStep1 = catalogServices.filter(s => {
    const matchDomain = s.domain === selectedDomain
    const matchCategory = selectedSubCategory === 'Toutes' || s.category === selectedSubCategory
    const matchSearch = !serviceSearch.trim() || 
      s.name.toLowerCase().includes(serviceSearch.toLowerCase()) || 
      (s.description && s.description.toLowerCase().includes(serviceSearch.toLowerCase()))
    return matchDomain && matchCategory && matchSearch
  })

  const getGrossServicePrice = () => {
    if (selectedService?.is_quote_required) {
      return selectedService?.travel_fee !== null && selectedService?.travel_fee !== undefined
        ? Number(selectedService.travel_fee)
        : 0
    }
    return Number(selectedService?.numericPrice ?? 0)
  }

  const getDiscountAmount = () => {
    if (selectedService?.is_quote_required || !appliedVoucher) return 0
    return Math.min(getGrossServicePrice(), Math.max(0, Number(appliedVoucher.discountAmount) || 0))
  }

  const getServicePrice = () => {
    if (serverOrderPrice !== null && Number.isFinite(Number(serverOrderPrice))) {
      return Math.max(0, Number(serverOrderPrice))
    }
    if (
      !selectedService?.is_quote_required &&
      appliedVoucher?.finalAmount !== undefined &&
      Number.isFinite(Number(appliedVoucher.finalAmount))
    ) {
      return Math.max(0, Number(appliedVoucher.finalAmount))
    }
    const gross = getGrossServicePrice()
    const discount = getDiscountAmount()
    return Math.max(0, gross - discount)
  }

  const handleApplyVoucher = async (codeOverride = null) => {
    const rawCode = typeof codeOverride === 'string' ? codeOverride : couponInput
    const normalizedCode = String(rawCode || '').trim().toUpperCase()
    setCouponError('')
    setIsValidatingCoupon(true)
    try {
      if (FEATURE_FLAGS.V2_PROMO_CODES && normalizedCode) {
        try {
          const grossAmount = getGrossServicePrice()
          const promoRes = await api.post('/promo-codes/validate', {
            code: normalizedCode,
            domain: selectedDomain,
            amount: grossAmount,
            order_amount: grossAmount,
          })
          const rawFinal = promoRes?.final_amount ?? promoRes?.final_amount_xof
          const discountAmount = Math.max(
            0,
            Number(
              promoRes?.discount_amount ??
                promoRes?.discount_xof ??
                (rawFinal !== undefined ? grossAmount - Number(rawFinal) : 0)
            ) || 0
          )
          if (promoRes?.code || promoRes?.valid || discountAmount > 0 || rawFinal !== undefined) {
            setCouponInput(promoRes?.code || normalizedCode)
            setAppliedVoucher({
              valid: true,
              code: promoRes?.code || normalizedCode,
              discountAmount,
              finalAmount: rawFinal !== undefined ? Number(rawFinal) : undefined,
              label: promoRes?.label || 'Code promo appliqué',
            })
            return
          }
        } catch (err) {
          // Si le endpoint V2 est activé et rejette explicitement un code promo (hors fidélité), afficher l'erreur serveur si non FID-
          if (!normalizedCode.startsWith('FID-') && err?.message) {
            setAppliedVoucher(null)
            setCouponError(err.message)
            return
          }
        }
      }

      const result = await validateAndApplyVoucher({
        code: rawCode,
        amountTtc: getGrossServicePrice(),
        availableVouchers: loyaltyStatus?.activeVouchers || []
      })
      if (!result.valid) {
        setAppliedVoucher(null)
        setCouponError(result.error || 'Bon de réduction invalide.')
      } else {
        setCouponInput(result.code)
        setAppliedVoucher(result)
      }
    } finally {
      setIsValidatingCoupon(false)
    }
  }

  const handleDownloadProforma = async () => {
    setIsDownloadingProforma(true)
    try {
      const grossTtc = selectedService?.is_quote_required ? 0 : getGrossServicePrice()
      const discountAmount = getDiscountAmount()
      const netTtc = selectedService?.is_quote_required ? 0 : getServicePrice()
      const proformaDoc = buildInvoiceFromOrder(
        {
          id: 'PROFORMA',
          order_ref: createdOrderRef.current || `PRO-${date.replace(/-/g, '')}`,
          documentType: 'proforma',
          isPaid: false,
          service_name: selectedService?.name || 'Prestation GoRéparr',
          description:
            description.trim() ||
            `Demande d'intervention (${selectedService?.category || currentDomainObj?.name}) — ${date} (${timeSlot})`,
          category: selectedService?.category || currentDomainObj?.name,
          address: address.trim() || `${neighborhood}, ${city}`,
          gross_ttc: grossTtc,
          discount_amount: discountAmount,
          coupon_code: appliedVoucher?.code || null,
          total_ttc: netTtc,
          created_at: new Date().toISOString()
        },
        user
      )
      await downloadInvoicePdf(proformaDoc, user)
    } finally {
      setIsDownloadingProforma(false)
    }
  }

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

  const handleDetectLocation = (showPromptFirst = false) => {
    if (!navigator.geolocation) {
      setLocationError("La géolocalisation n'est pas supportée par votre navigateur.")
      return
    }

    if (showPromptFirst) {
      setGpsModalStep('prompt')
      setShowGpsModal(true)
      return
    }

    setIsLocating(true)
    setLocationError('')

    const onPositionSuccess = (pos) => {
      const lat = pos.coords.latitude
      const lng = pos.coords.longitude
      setCoords({ lat, lng })
      setIsLocating(false)
      setShowGpsModal(false)
      setLocationError('')
      const gpsTag = `(GPS : ${lat.toFixed(5)}° N, ${lng.toFixed(5)}° E)`
      setAddress(prev => {
        const trimmed = prev?.trim() || ''
        if (!trimmed || trimmed.startsWith('Repère GPS')) {
          return `Repère GPS Haute Précision : ${lat.toFixed(5)}° N, ${lng.toFixed(5)}° E`
        }
        if (trimmed.includes('(GPS :')) {
          return trimmed.replace(/\(GPS : [^)]+\)/, gpsTag)
        }
        return `${trimmed} ${gpsTag}`
      })
    }

    const onPositionError = (err) => {
      // Si la haute précision échoue ou timeout sur mobile (antenne GPS lente), réessayer avec le réseau/antennes relais
      if (err.code === 3 || err.code === 2) {
        navigator.geolocation.getCurrentPosition(
          onPositionSuccess,
          () => {
            setIsLocating(false)
            setGpsModalStep('blocked')
            setShowGpsModal(true)
            setLocationError("Impossible de capturer votre position GPS. Veuillez vérifier que la localisation de votre smartphone est activée.")
          },
          { enableHighAccuracy: false, timeout: 20000, maximumAge: 60000 }
        )
        return
      }

      setIsLocating(false)
      // Code 1 = PERMISSION_DENIED
      setGpsModalStep('blocked')
      setShowGpsModal(true)
      setLocationError("Accès GPS refusé ou non disponible. Cliquez ici pour débloquer en 1 clic.")
    }

    navigator.geolocation.getCurrentPosition(
      onPositionSuccess,
      onPositionError,
      { enableHighAccuracy: true, timeout: 15000, maximumAge: 30000 }
    )
  }

  // Navigation handlers with mandatory validation checks
  const handleGoToStep2 = () => {
    if (!selectedService) {
      setValidationError("Veuillez sélectionner une prestation précise dans la liste.")
      return
    }
    setValidationError('')
    setCurrentStep(2)
  }

  const handleGoToStep3 = () => {
    if (!address.trim()) {
      setValidationError("L'adresse de l'intervention est obligatoire.")
      return
    }
    setValidationError('')
    setCurrentStep(3)
  }

  const handleGoToStep4 = () => {
    const todayStr = new Date().toISOString().split('T')[0]
    if (!date) {
      setValidationError("Veuillez choisir une date d'intervention.")
      return
    }
    if (date < todayStr) {
      setValidationError("La date d'intervention ne peut pas être dans le passé. Veuillez choisir une date valide.")
      return
    }
    if (!timeSlot) {
      setValidationError("Veuillez choisir un créneau horaire.")
      return
    }
    setValidationError('')
    setCurrentStep(4)
  }

  const isPushingRef = useRef(false)
  const createdOrderRef = useRef('')

  const createOrderInDatabase = async () => {
    const serviceTitle = selectedService?.name || 'Prestation GoRéparr'
    const numericServiceId = Number(selectedService?.id)
    const hasCatalogServiceId = Number.isInteger(numericServiceId) && numericServiceId > 0
    const finalDescription = description.trim() || `Prestation demandée : ${serviceTitle} (${selectedService?.category})`

    let payload
    if (photoFile) {
      payload = new FormData()
      payload.append('domain', selectedDomain)
      if (hasCatalogServiceId) {
        payload.append('service_id', numericServiceId)
      }
      payload.append('service_name', serviceTitle)
      payload.append('description', finalDescription)
      payload.append('city', city.trim() || 'Cotonou')
      payload.append('neighborhood', neighborhood.trim() || 'Centre')
      payload.append('full_address', address.trim())
      if (coords.lat) payload.append('latitude', coords.lat)
      if (coords.lng) payload.append('longitude', coords.lng)
      if (appliedVoucher?.code) {
        payload.append('promo_code', appliedVoucher.code)
        payload.append('coupon_code', appliedVoucher.code)
        payload.append('discount_amount', getDiscountAmount())
      }
      payload.append('urgency', urgency === 'urgente' ? 'Urgent' : 'Normal')
      payload.append('scheduled_date', date)
      payload.append('time_slot', timeSlot)
      if (saspayTxRef) payload.append('payment_ref', saspayTxRef)
      payload.append('photo', photoFile)
    } else {
      payload = {
        domain: selectedDomain,
        ...(hasCatalogServiceId ? { service_id: numericServiceId } : {}),
        service_name: serviceTitle,
        description: finalDescription,
        city: city.trim() || 'Cotonou',
        neighborhood: neighborhood.trim() || 'Centre',
        full_address: address.trim(),
        latitude: coords.lat,
        longitude: coords.lng,
        ...(appliedVoucher?.code
          ? { promo_code: appliedVoucher.code, coupon_code: appliedVoucher.code, discount_amount: getDiscountAmount() }
          : {}),
        urgency: urgency === 'urgente' ? 'Urgent' : 'Normal',
        scheduled_date: date,
        time_slot: timeSlot,
        ...(saspayTxRef ? { payment_ref: saspayTxRef } : {})
      }
    }

    const data = await api.post('/orders', payload)
    if (appliedVoucher?.code) {
      markVoucherUsedLocally(appliedVoucher.code, user?.id)
    }
    const confirmedBackendAmount = data?.order?.financials?.price ?? data?.order?.price
    if (confirmedBackendAmount !== undefined && confirmedBackendAmount !== null && Number.isFinite(Number(confirmedBackendAmount))) {
      setServerOrderPrice(Number(confirmedBackendAmount))
    }
    const serverOrderRef = data.order?.order_ref || ''
    if (serverOrderRef) {
      createdOrderRef.current = serverOrderRef
    }
    return serverOrderRef
  }

  const triggerSasPayPush = async (forceRetry = false) => {
    if (selectedService?.is_quote_required && getServicePrice() <= 0) {
      setSaspayApiError("Cette prestation est sur devis : aucun paiement immédiat n'est requis.")
      setSaspayStatusStep('api_error')
      return
    }
    if (isPushingRef.current || saspayStatusStep === 'pushing') return
    isPushingRef.current = true
    setSaspayStatusStep('pushing')
    setSaspayApiError('')

    try {
      // Créer la commande côté serveur avant le push USSD pour obtenir un order_ref réel
      let orderRef = createdOrderRef.current
      if (!orderRef) {
        try {
          orderRef = await createOrderInDatabase()
        } catch (err) {
          const detail = err?.errors ? Object.values(err.errors).flat().join(' ') : ''
          setSaspayApiError(`Impossible d'enregistrer la commande avant paiement. ${detail || err.message || ''}`.trim())
          setSaspayStatusStep('api_error')
          return
        }
      }

      if (!orderRef) {
        setSaspayApiError("Référence de commande introuvable. Veuillez réessayer.")
        setSaspayStatusStep('api_error')
        return
      }

      const res = await sendSasPayUSSDPush({
        phone: saspayPhone,
        network: saspayNetwork,
        name: user?.name || 'Client GoRéparr',
        email: user?.email || 'client@goreparr.bj',
        orderRef,
        force_retry: forceRetry
      })

      if (res.success) {
        setSaspayTxRef(res.slug || res.transactionId || '')
        setSaspayCheckoutUrl(isValidSasPayCheckoutUrl(res.checkoutUrl) ? res.checkoutUrl : '')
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

  const confirmSasPayFinalPayment = async () => {
    if (!saspayTxRef) {
      setSaspayApiError('Référence de transaction introuvable. Impossible de vérifier le paiement côté serveur.')
      return
    }

    setIsVerifyingSasPay(true)
    setSaspayApiError('')
    try {
      const verifyRes = await verifySasPayTransaction(saspayTxRef)
      const evaluation = evaluateSasPayVerification(verifyRes, {
        expectedOrderRef: createdOrderRef.current,
        expectedAmount: serverOrderPrice,
        expectedTransactionRef: saspayTxRef
      })

      if (!evaluation.confirmed) {
        setSaspayApiError(
          evaluation.isPending
            ? 'Votre paiement est en attente de confirmation par le serveur SasPay. Validez le code PIN sur votre téléphone si ce n’est pas encore fait, puis appuyez sur « Vérifier mon paiement ».'
            : (evaluation.message || 'Votre paiement n’est pas encore confirmé. Si vous venez de valider sur votre téléphone, patientez un instant ou continuez sans attendre : vous recevrez une notification dès confirmation.')
        )
        return
      }

      setSaspayStatusStep('verified')
      setTimeout(() => {
        setShowSasPayModal(false)
        if (createdOrderRef.current) {
          setSubmittedOrderId(createdOrderRef.current)
          setCurrentStep(5)
        } else {
          finalizeOrderSubmission()
        }
      }, 1200)
    } catch {
      setSaspayApiError('La vérification prend un peu plus de temps que prévu. Votre paiement reste en cours de traitement et vous recevrez une notification dès confirmation.')
    } finally {
      setIsVerifyingSasPay(false)
    }
  }

  const finalizeOrderSubmission = async () => {
    if (createdOrderRef.current) {
      setSubmittedOrderId(createdOrderRef.current)
      setCurrentStep(5)
      return
    }

    setIsSubmitting(true)
    try {
      const orderRef = await createOrderInDatabase()
      setSubmittedOrderId(orderRef)
      setCurrentStep(5)
    } catch (e) {
      // Ne jamais afficher un faux succès : la commande n'a pas été enregistrée
      const detail = e?.errors ? Object.values(e.errors).flat().join(' ') : ''
      setValidationError(
        `Votre commande n'a pas pu être enregistrée. ${detail || e.message || ''} ` +
        (ENABLE_SASPAY ? 'Si un paiement a été débité, contactez le support avec votre référence de transaction.' : 'Veuillez réessayer.')
      )
      setCurrentStep(4)
    } finally {
      setIsSubmitting(false)
    }
  }

  const handleCompleteOrder = async (e) => {
    e.preventDefault()
    setValidationError('')
    await finalizeOrderSubmission()
  }

  return (
    <div className="max-w-4xl mx-auto space-y-6 text-left">
      {/* Header Banner */}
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

      {/* Global Validation Error Banner */}
      {validationError && (
        <div className="p-4 rounded-2xl bg-red-50 border border-red-200 text-red-700 text-xs font-bold flex items-center gap-2.5 animate-in fade-in duration-200">
          <AlertCircle className="w-5 h-5 text-red-500 shrink-0" />
          <span>{validationError}</span>
        </div>
      )}

      {/* STEP 1: PRESTATION & TARIFICATION OFFICIELLE */}
      {currentStep === 1 && (
        <div className="bg-white p-6 sm:p-8 rounded-3xl border border-slate-200/80 shadow-xs space-y-6">
          <div>
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-2">
              <div>
                <span className="text-[10px] font-mono font-bold uppercase tracking-wider text-orange-600 bg-orange-50 px-2.5 py-1 rounded-lg border border-orange-200">
                  Tarification forfaitaire par prestation
                </span>
                <h2 className="text-xl font-black text-slate-900 mt-1">Choisissez votre prestation</h2>
                <p className="text-xs text-slate-500">
                  Sélectionnez directement l'intervention requise. Le tarif est fixé à l'avance en FCFA.
                </p>
              </div>

              {/* Recherche rapide de prestation */}
              <div className="relative w-full sm:w-72">
                <input
                  type="text"
                  value={serviceSearch}
                  onChange={(e) => setServiceSearch(e.target.value)}
                  placeholder="Rechercher (ex: ventilateur, fuite, vidange)..."
                  className="w-full pl-3.5 pr-8 py-2.5 bg-slate-50 border border-slate-200 rounded-2xl text-xs focus:bg-white focus:outline-none focus:ring-2 focus:ring-orange-500/20 focus:border-orange-500 font-medium"
                />
                {serviceSearch && (
                  <button 
                    onClick={() => setServiceSearch('')}
                    className="absolute right-2.5 top-2.5 text-slate-400 hover:text-slate-600"
                  >
                    <X className="w-4 h-4" />
                  </button>
                )}
              </div>
            </div>

            {/* Sélecteur des 6 grands domaines */}
            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2 pt-2">
              {DOMAINS_CONFIG.map((dom) => {
                const isSelected = selectedDomain === dom.id
                const IconComponent = domainIconMap[dom.id] || Wrench
                return (
                  <button
                    key={dom.id}
                    type="button"
                    onClick={() => {
                      setSelectedDomain(dom.id)
                      setSelectedSubCategory('Toutes')
                      setValidationError('')
                    }}
                    className={`p-3 rounded-2xl border text-left transition-all flex flex-col items-center justify-center text-center gap-1.5 ${
                      isSelected
                        ? 'border-orange-500 bg-orange-50/70 shadow-xs'
                        : 'border-slate-200 hover:border-slate-300 hover:bg-slate-50'
                    }`}
                  >
                    <div className={`w-8 h-8 rounded-xl flex items-center justify-center ${
                      isSelected ? 'bg-orange-500 text-white shadow' : 'bg-slate-100 text-slate-600'
                    }`}>
                      <IconComponent className="w-4 h-4" />
                    </div>
                    <span className={`text-[11px] font-bold leading-tight line-clamp-1 ${
                      isSelected ? 'text-orange-900' : 'text-slate-700'
                    }`}>
                      {dom.name.split(',')[0]}
                    </span>
                  </button>
                )
              })}
            </div>
          </div>

          {/* Sous-catégories (Corps de métier) */}
          <div className="flex items-center gap-2 overflow-x-auto pb-2 scrollbar-none">
            {availableCategoriesForDomain.map((subCat) => {
              const isActive = selectedSubCategory === subCat
              return (
                <button
                  key={subCat}
                  type="button"
                  onClick={() => setSelectedSubCategory(subCat)}
                  className={`px-3.5 py-1.5 rounded-xl text-xs font-bold whitespace-nowrap transition-colors ${
                    isActive
                      ? 'bg-slate-900 text-white shadow-xs'
                      : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                  }`}
                >
                  {subCat}
                </button>
              )
            })}
          </div>

          {/* Liste des Prestations disponibles avec prix en FCFA */}
          <div className="space-y-2.5 max-h-[380px] overflow-y-auto pr-1">
            {filteredServicesForStep1.length === 0 ? (
              <div className="p-8 text-center bg-slate-50 rounded-2xl border border-slate-200">
                <p className="text-xs font-bold text-slate-700">Aucune prestation trouvée pour votre recherche.</p>
                <button
                  onClick={() => { setServiceSearch(''); setSelectedSubCategory('Toutes'); }}
                  className="mt-2 text-[11px] font-bold text-orange-600 hover:underline"
                >
                  Réinitialiser la recherche
                </button>
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                {filteredServicesForStep1.map((srv) => {
                  const isSelected = selectedService?.id === srv.id
                  return (
                    <div
                      key={srv.id}
                      onClick={() => {
                        setSelectedService(srv)
                        setValidationError('')
                      }}
                      className={`p-4 rounded-2xl border-2 cursor-pointer transition-all flex flex-col justify-between ${
                        isSelected
                          ? 'border-orange-500 bg-orange-50/50 shadow-sm ring-1 ring-orange-500/30'
                          : 'border-slate-200 hover:border-slate-300 hover:bg-slate-50'
                      }`}
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div>
                          <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">
                            {srv.category}
                          </span>
                          <h4 className="font-extrabold text-slate-900 text-xs sm:text-sm mt-0.5 leading-snug">
                            {srv.name}
                          </h4>
                          {srv.description && (
                            <p className="text-[11px] text-slate-500 mt-1 line-clamp-2">
                              {srv.description}
                            </p>
                          )}
                        </div>
                        <div className="shrink-0">
                          {isSelected ? (
                            <div className="w-6 h-6 rounded-full bg-orange-500 text-white flex items-center justify-center">
                              <CheckCircle2 className="w-4 h-4" />
                            </div>
                          ) : (
                            <div className="w-6 h-6 rounded-full border border-slate-300" />
                          )}
                        </div>
                      </div>

                      <div className="mt-3 pt-2.5 border-t border-slate-100 flex items-center justify-between text-xs">
                        <span className="font-black text-emerald-600 text-sm">
                          {srv.formattedPrice}
                        </span>
                        {srv.estimated_time && (
                          <span className="text-[10px] font-medium text-slate-400 flex items-center gap-1">
                            <Clock className="w-3 h-3" />
                            {srv.estimated_time}
                          </span>
                        )}
                      </div>
                    </div>
                  )
                })}
              </div>
            )}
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
                  <h4 className="font-bold text-slate-900 text-sm">Urgence Immédiate (&lt; 30 min)</h4>
                  <p className="text-xs text-slate-500">Un artisan en patrouille est notifié en priorité.</p>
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

          <div className="pt-4 flex items-center justify-between border-t border-slate-100">
            <div className="text-xs">
              <span className="text-slate-500">Prestation choisie : </span>
              <strong className="text-slate-900 font-extrabold">{selectedService?.name}</strong>
              <span className="text-emerald-600 font-black ml-2">({selectedService?.formattedPrice})</span>
            </div>
            <button
              onClick={handleGoToStep2}
              className="px-6 py-3.5 rounded-2xl bg-orange-500 hover:bg-orange-600 text-white font-extrabold text-xs shadow-md transition-all flex items-center gap-2"
            >
              <span>Continuer (Adresse & Détails)</span>
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>
        </div>
      )}

      {/* STEP 2: DETAILS & LOCATION */}
      {currentStep === 2 && (
        <div className="bg-white p-6 sm:p-8 rounded-3xl border border-slate-200/80 shadow-xs space-y-6">
          <div>
            <h2 className="text-lg font-black text-slate-900 mb-1">Localisation & Précisions</h2>
            <p className="text-xs text-slate-500">
              Vérifiez la prestation sélectionnée et indiquez l'adresse exacte d'intervention.
            </p>
          </div>

          <div className="space-y-4">
            {/* Prestation sélectionnée rappel */}
            <div className="p-4 rounded-2xl bg-orange-50/60 border border-orange-200 flex items-center justify-between">
              <div>
                <span className="text-[10px] font-bold uppercase tracking-wider text-orange-600 block">
                  Prestation retenue
                </span>
                <h3 className="font-extrabold text-slate-900 text-sm mt-0.5">
                  {selectedService?.name}
                </h3>
                <p className="text-xs text-slate-500">{currentDomainObj.name} • {selectedService?.category}</p>
              </div>
              <div className="text-right">
                <span className="text-xs font-bold text-slate-400 block">Tarif officiel</span>
                <span className="font-black text-base text-emerald-600">
                  {selectedService?.formattedPrice}
                </span>
              </div>
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">
                Précisions complémentaires (Optionnel)
              </label>
              <textarea
                rows={3}
                value={description}
                onChange={(e) => { setDescription(e.target.value); setValidationError(''); }}
                placeholder="Ex: Marque de l'appareil, consignes d'accès particulières, étage..."
                className="w-full px-4 py-3 bg-slate-50 border border-slate-200 rounded-2xl text-sm focus:bg-white focus:outline-none focus:ring-2 focus:ring-orange-500/20 focus:border-orange-500 font-semibold"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">
                  Ville / Commune <span className="text-red-500">*</span>
                </label>
                <select
                  value={city}
                  onChange={(e) => { setCity(e.target.value); setValidationError(''); }}
                  className="w-full px-4 py-3 bg-slate-50 border border-slate-200 rounded-2xl text-sm focus:bg-white focus:outline-none focus:ring-2 focus:ring-orange-500/20 focus:border-orange-500 font-semibold text-slate-800"
                >
                  {ALL_BENIN_CITIES.map((c) => (
                    <option key={c} value={c}>{c}</option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">
                  Quartier <span className="text-red-500">*</span>
                </label>
                <input
                  type="text"
                  value={neighborhood}
                  onChange={(e) => { setNeighborhood(e.target.value); setValidationError(''); }}
                  placeholder="Ex: Haie Vive, Zogbo, Tankpè, Djassin..."
                  className="w-full px-4 py-3 bg-slate-50 border border-slate-200 rounded-2xl text-sm focus:bg-white focus:outline-none focus:ring-2 focus:ring-orange-500/20 focus:border-orange-500 font-semibold text-slate-800"
                />
              </div>
            </div>

            <div>
              <div className="flex flex-wrap items-center justify-between gap-2 mb-1.5">
                <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider">
                  Adresse & Repère précis (Maison, Von, Portail...) <span className="text-red-500">*</span>
                </label>
                <button
                  type="button"
                  onClick={() => handleDetectLocation(false)}
                  disabled={isLocating}
                  className="text-xs font-bold text-brand-orange hover:text-primary-hover flex items-center gap-1.5 bg-orange-50 hover:bg-orange-100 px-3 py-1.5 rounded-xl border border-orange-200 transition-colors disabled:opacity-50"
                >
                  <Navigation className={`w-3.5 h-3.5 ${isLocating ? 'animate-spin' : ''}`} />
                  {isLocating ? 'Capture satellite en cours...' : 'Localiser ma position GPS exacte'}
                </button>
              </div>
              <div className="relative">
                <MapPin className="w-5 h-5 text-brand-orange absolute left-3.5 top-3.5" />
                <input
                  type="text"
                  value={address}
                  onChange={(e) => { setAddress(e.target.value); setValidationError(''); }}
                  placeholder="Ex: En face de la pharmacie Camp Guezo, 2ème von à gauche, portail gris..."
                  className="w-full pl-11 pr-4 py-3 bg-slate-50 border border-slate-200 rounded-2xl text-sm focus:bg-white focus:outline-none focus:ring-2 focus:ring-brand-orange/20 focus:border-brand-orange font-semibold text-slate-800"
                />
              </div>

              {/* Carte interactive avec Marqueur déplaçable + Lien Google Maps */}
              <div className="mt-3">
                <LocationMapPicker
                  city={city}
                  coords={coords}
                  onSelectCoords={(newCoords) => {
                    setCoords(newCoords)
                    setLocationError('')
                  }}
                  onAddressFound={({ formattedAddress, neighborhood: foundNeighborhood, city: foundCity }) => {
                    if (foundNeighborhood) setNeighborhood(foundNeighborhood)
                    if (foundCity && ALL_BENIN_CITIES.includes(foundCity)) setCity(foundCity)
                    setAddress((prev) => {
                      const trimmed = prev.trim()
                      if (!trimmed || trimmed.startsWith('Repère GPS') || trimmed.startsWith('Point carte :')) {
                        return `Point carte : ${formattedAddress}`
                      }
                      return prev
                    })
                  }}
                />
              </div>

              {coords.lat && coords.lng && (
                <div className="mt-2 p-3 rounded-2xl bg-emerald-50 border border-emerald-200 text-emerald-900 text-xs font-medium flex flex-wrap items-center justify-between gap-2 shadow-2xs">
                  <span className="flex items-center gap-2">
                    <span className="w-2.5 h-2.5 rounded-full bg-emerald-500 animate-ping" />
                    <span>Position GPS Haute Précision : <strong>{coords.lat.toFixed(5)}° N, {coords.lng.toFixed(5)}° E</strong></span>
                  </span>
                  <span className="text-[10px] bg-emerald-200/80 px-2.5 py-1 rounded-lg font-bold text-emerald-950 flex items-center gap-1">
                    <ShieldCheck className="w-3 h-3 text-emerald-700" />
                    Itinéraire Google Maps prêt pour l'artisan
                  </span>
                </div>
              )}

              {locationError && (
                <div className="mt-2 p-3 rounded-2xl bg-amber-50 border border-amber-200 text-amber-900 text-xs flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <AlertCircle className="w-4 h-4 text-amber-600 shrink-0" />
                    <span>Signal GPS automatique bloqué — vous pouvez simplement déplacer le pointeur orange sur la carte ci-dessus !</span>
                  </div>
                  <button
                    type="button"
                    onClick={() => { setGpsModalStep('blocked'); setShowGpsModal(true); }}
                    className="px-3 py-1.5 rounded-xl bg-amber-600 hover:bg-amber-700 text-white font-bold text-[11px] transition-colors flex items-center justify-center gap-1 self-start sm:self-auto"
                  >
                    <Info className="w-3.5 h-3.5" />
                    <span>Activer le capteur GPS</span>
                  </button>
                </div>
              )}
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-2">Photo du matériel ou de la panne (Optionnel)</label>
              
              {!photoPreview ? (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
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
              onClick={() => { setValidationError(''); setCurrentStep(1); }}
              className="px-5 py-2.5 rounded-2xl border border-slate-200 text-slate-700 font-bold text-xs hover:bg-slate-50 flex items-center gap-1.5"
            >
              <ChevronLeft className="w-4 h-4" />
              Retour
            </button>
            <button
              onClick={handleGoToStep3}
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
              <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-2">
                Date d'intervention <span className="text-red-500">*</span>
              </label>
              <input
                type="date"
                min={new Date().toISOString().split('T')[0]}
                value={date}
                onChange={(e) => { setDate(e.target.value); setValidationError(''); }}
                className="w-full px-4 py-3 bg-slate-50 border border-slate-200 rounded-2xl text-sm focus:bg-white focus:outline-none focus:ring-2 focus:ring-orange-500/20 focus:border-orange-500 font-bold text-slate-800"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-2">
                Créneau horaire d'intervention (05h00 à 23h00) <span className="text-red-500">*</span>
              </label>
              <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-2">
                {[
                  '05:00 - 07:00',
                  '07:00 - 09:00',
                  '09:00 - 11:00',
                  '11:00 - 13:00',
                  '13:00 - 15:00',
                  '15:00 - 17:00',
                  '17:00 - 19:00',
                  '19:00 - 21:00',
                  '21:00 - 23:00'
                ].map(slot => (
                  <button
                    key={slot}
                    type="button"
                    onClick={() => { setTimeSlot(slot); setValidationError(''); }}
                    className={`py-2 px-2.5 rounded-xl text-xs font-bold border transition-all text-center ${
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
              onClick={() => { setValidationError(''); setCurrentStep(2); }}
              className="px-5 py-2.5 rounded-2xl border border-slate-200 text-slate-700 font-bold text-xs hover:bg-slate-50 flex items-center gap-1.5"
            >
              <ChevronLeft className="w-4 h-4" />
              Retour
            </button>
            <button
              onClick={handleGoToStep4}
              className="px-6 py-3.5 rounded-2xl bg-orange-500 hover:bg-orange-600 text-white font-extrabold text-xs shadow-md transition-all flex items-center gap-2"
            >
              <span>{ENABLE_SASPAY ? 'Continuer vers la Confirmation SasPay' : 'Continuer vers la Confirmation'}</span>
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>
        </div>
      )}

      {/* STEP 4: SUMMARY & CONFIRMATION */}
      {currentStep === 4 && (
        <form onSubmit={handleCompleteOrder} className="bg-white p-6 sm:p-8 rounded-3xl border border-slate-200/80 shadow-xs space-y-6">
          <div>
            <h2 className="text-lg font-black text-slate-900 mb-1">Récapitulatif de votre demande</h2>
            <p className="text-xs text-slate-500">
              Vérifiez les informations de votre intervention avant de confirmer la demande. Aucun paiement n'est exigé immédiatement.
            </p>
          </div>

          <div className="p-5 rounded-2xl bg-slate-50 border border-slate-200 space-y-3.5">
            <div className="flex justify-between text-xs">
              <span className="text-slate-500">Prestation demandée :</span>
              <span className="font-extrabold text-slate-900">{selectedService?.name}</span>
            </div>
            <div className="flex justify-between text-xs">
              <span className="text-slate-500">Corps de métier & Domaine :</span>
              <span className="font-bold text-slate-700">{selectedService?.category} ({currentDomainObj.name})</span>
            </div>
            {description.trim() && (
              <div className="flex justify-between text-xs">
                <span className="text-slate-500">Précisions :</span>
                <span className="font-medium text-slate-700 max-w-[65%] text-right">{description}</span>
              </div>
            )}
            <div className="flex justify-between text-xs">
              <span className="text-slate-500">Adresse de passage :</span>
              <span className="font-bold text-slate-900">{address}</span>
            </div>
            <div className="flex justify-between text-xs">
              <span className="text-slate-500">Date &amp; Créneau :</span>
              <span className="font-bold text-slate-900">{date} à {timeSlot}</span>
            </div>

            {selectedService?.is_quote_required && (
              <div className="pt-3 border-t border-slate-200 space-y-1.5 text-xs">
                <div className="flex justify-between items-center">
                  <span className="font-bold text-slate-700">Tarif de l&apos;intervention :</span>
                  <span className="font-black text-amber-700 bg-amber-50 px-2.5 py-1 rounded-lg border border-amber-200">
                    Sur devis (après diagnostic)
                  </span>
                </div>
                <div className="flex justify-between items-center text-slate-600">
                  <span>Frais de déplacement / diagnostic :</span>
                  <span className="font-bold text-slate-900">
                    {getGrossServicePrice() > 0
                      ? `${getGrossServicePrice().toLocaleString('fr-FR')} FCFA`
                      : 'Selon barème configuré côté serveur'}
                  </span>
                </div>
              </div>
            )}

            {!selectedService?.is_quote_required && (() => {
              const grossTtc = getGrossServicePrice()
              const discountAmt = getDiscountAmount()
              const netTtc = getServicePrice()
              const netHt = Math.round(netTtc / (1 + BENIN_TVA_RATE))
              const tvaAmt = Math.max(0, netTtc - netHt)
              return (
                <div className="pt-3 border-t border-slate-200 space-y-2 text-xs tabular-nums">
                  <div className="flex items-center justify-between text-[11px] font-extrabold uppercase tracking-wider text-[#0E3864]">
                    <span>Proforma avant paiement</span>
                    <button
                      type="button"
                      disabled={isDownloadingProforma}
                      onClick={handleDownloadProforma}
                      className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-white border border-slate-200 hover:border-[#FD6D00] text-[#0E3864] hover:text-[#FD6D00] font-bold normal-case tracking-normal transition-colors disabled:opacity-50"
                    >
                      {isDownloadingProforma ? (
                        <Loader2 className="w-3.5 h-3.5 animate-spin" />
                      ) : (
                        <Download className="w-3.5 h-3.5" />
                      )}
                      <span>Télécharger le Proforma PDF</span>
                    </button>
                  </div>
                  {discountAmt > 0 && (
                    <>
                      <div className="flex justify-between text-slate-500">
                        <span>Tarif initial (TTC) :</span>
                        <span className="line-through">{formatFcfa(grossTtc)}</span>
                      </div>
                      <div className="flex justify-between text-emerald-700 font-bold">
                        <span>Remise fidélité ({appliedVoucher?.code}) :</span>
                        <span>- {formatFcfa(discountAmt)}</span>
                      </div>
                    </>
                  )}
                  <div className="flex justify-between text-slate-500">
                    <span>Sous-total HT :</span>
                    <span className="font-semibold text-slate-700">{formatFcfa(netHt)}</span>
                  </div>
                  <div className="flex justify-between text-slate-500">
                    <span>TVA incluse (18% - DGI Bénin) :</span>
                    <span className="font-semibold text-slate-700">{formatFcfa(tvaAmt)}</span>
                  </div>
                  <div className="pt-2 border-t border-slate-200 flex justify-between items-center text-sm">
                    <span className="font-bold text-slate-800">Net à payer (TTC) :</span>
                    <span className="font-black text-emerald-600 text-lg">
                      {formatFcfa(netTtc)}
                    </span>
                  </div>
                </div>
              )
            })()}

            {selectedService?.is_quote_required && (
              <div className="pt-3 border-t border-slate-200 flex justify-between items-center text-sm">
                <span className="font-bold text-slate-700">Tarif de l'intervention :</span>
                <span className="font-black text-emerald-600 text-lg">Déterminé sur devis</span>
              </div>
            )}
          </div>

          {/* Bon de réduction fidélité (10 commandes/mois -> -10%) */}
          {!selectedService?.is_quote_required && (
            <div className="p-4 sm:p-5 rounded-2xl bg-[#F4F7FB] border border-[#DCE5EF] space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <Ticket className="w-4 h-4 text-[#FD6D00]" />
                  <span className="text-xs font-extrabold text-[#0E3864]">
                    Bon de réduction fidélité
                  </span>
                </div>
                {loyaltyStatus && (
                  <span className="inline-flex items-center gap-1 text-[11px] font-bold text-[#4A5D75] tabular-nums">
                    <Gift className="w-3.5 h-3.5 text-[#FD6D00]" />
                    {loyaltyStatus.monthlyOrderCount}/{loyaltyStatus.targetPerMonth} cmd ce mois-ci
                  </span>
                )}
              </div>

              {loyaltyStatus?.activeVouchers?.length > 0 && (
                <div className="flex flex-wrap gap-2">
                  {loyaltyStatus.activeVouchers.map((v) => {
                    const isApplied = appliedVoucher?.code === v.code
                    return (
                      <button
                        key={v.code}
                        type="button"
                        onClick={() => handleApplyVoucher(v.code)}
                        className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-[11px] font-bold border transition-colors ${
                          isApplied
                            ? 'bg-emerald-600 text-white border-emerald-600'
                            : 'bg-white text-[#0E3864] border-[#C9D6E5] hover:border-[#FD6D00]'
                        }`}
                      >
                        <Ticket className="w-3.5 h-3.5" />
                        <span className="font-mono">{v.code}</span>
                        <span>(-{v.discountPercent}%)</span>
                      </button>
                    )
                  })}
                </div>
              )}

              <div className="flex gap-2">
                <input
                  type="text"
                  value={couponInput}
                  onChange={(e) => {
                    setCouponInput(e.target.value.toUpperCase())
                    setCouponError('')
                  }}
                  placeholder={
                    FEATURE_FLAGS.V2_PROMO_CODES
                      ? 'Code promo ou fidélité (ex: BIENVENUE10)'
                      : 'Code bon fidélité (ex: FID-202612-01)'
                  }
                  className="flex-1 px-3.5 py-2 rounded-xl bg-white border border-slate-200 text-xs font-mono font-bold text-[#0E3864] focus:outline-none focus:border-[#FD6D00]"
                />
                {appliedVoucher ? (
                  <button
                    type="button"
                    onClick={() => {
                      setAppliedVoucher(null)
                      setCouponInput('')
                      setCouponError('')
                    }}
                    className="px-4 py-2 rounded-xl bg-slate-200 hover:bg-slate-300 text-slate-700 font-bold text-xs transition-colors"
                  >
                    Retirer
                  </button>
                ) : (
                  <button
                    type="button"
                    disabled={isValidatingCoupon || !couponInput.trim()}
                    onClick={() => handleApplyVoucher()}
                    className="px-4 py-2 rounded-xl bg-[#0E3864] hover:bg-slate-800 text-white font-bold text-xs transition-colors disabled:opacity-50"
                  >
                    {isValidatingCoupon ? 'Vérification...' : 'Appliquer'}
                  </button>
                )}
              </div>

              {couponError && (
                <p className="text-[11px] font-semibold text-red-600">{couponError}</p>
              )}
              {appliedVoucher && (
                <p className="text-[11px] font-bold text-emerald-700 flex items-center gap-1.5">
                  <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
                  <span>
                    {appliedVoucher.label} appliqué : -{formatFcfa(getDiscountAmount())} sur cette commande.
                  </span>
                </p>
              )}
            </div>
          )}

          <div className="p-4 rounded-2xl bg-blue-50/80 border border-blue-200 flex items-center gap-3 text-xs text-blue-900">
            <Info className="w-5 h-5 text-blue-600 shrink-0" />
            <div>
              <span className="font-bold">
                {selectedService?.is_quote_required
                  ? 'Tarification sur devis :'
                  : 'Proforma avant paiement → Facture acquittée après règlement :'}
              </span>
              <span className="text-blue-800 ml-1">
                {selectedService?.is_quote_required
                  ? "Aucun paiement immédiat. L'artisan établira un diagnostic ou un devis précis sur place avec vous avant le démarrage des travaux."
                  : "Votre Proforma (facture de doit) est générée automatiquement dès la commande. Après confirmation de votre paiement, la Facture acquittée (facture d'avance avec filigrane GoRéparr) est débloquée dans Mes Factures. En cas d'annulation avant intervention, le montant peut être conservé en avoir client."}
              </span>
            </div>
          </div>

          <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200/80 flex items-center gap-3 text-slate-700 text-xs font-medium">
            <ShieldCheck className="w-5 h-5 text-emerald-600 shrink-0" />
            <span>Garantie 100% Satisfait : Votre demande est encadrée par le service qualité GoRéparr.</span>
          </div>

          <div className="pt-4 flex items-center justify-between border-t border-slate-100">
            <button
              type="button"
              onClick={() => { setValidationError(''); setCurrentStep(3); }}
              className="px-5 py-2.5 rounded-2xl border border-slate-200 text-slate-700 font-bold text-xs hover:bg-slate-50 flex items-center gap-1.5"
            >
              <ChevronLeft className="w-4 h-4" />
              Retour
            </button>
            <button
              type="submit"
              disabled={isSubmitting}
              className="px-8 py-3.5 rounded-2xl text-white font-black text-xs shadow-lg transition-all flex items-center gap-2 bg-orange-500 hover:bg-orange-600 shadow-orange-500/25 disabled:opacity-50"
            >
              {isSubmitting ? (
                <>
                  <RotateCcw className="w-4 h-4 animate-spin" />
                  <span>Envoi de votre demande...</span>
                </>
              ) : (
                <>
                  <CheckCircle2 className="w-4 h-4" />
                  <span>
                    {selectedService?.is_quote_required 
                      ? "Confirmer la demande d'intervention (Sur devis)" 
                      : `Confirmer la demande (${getServicePrice().toLocaleString('fr-FR')} FCFA)`}
                  </span>
                </>
              )}
            </button>
          </div>
        </form>
      )}

      {/* STEP 5: SUCCESS CONFIRMATION */}
      {currentStep === 5 && (
        <div className="bg-white p-8 sm:p-12 pb-28 sm:pb-12 rounded-3xl border border-slate-200/80 shadow-lg text-center space-y-6 animate-in fade-in zoom-in-95 duration-300">
          <div className="w-20 h-20 rounded-full bg-emerald-100 text-emerald-600 mx-auto flex items-center justify-center ring-8 ring-emerald-50">
            <CheckCircle2 className="w-10 h-10" />
          </div>

          <div>
            <span className="text-xs font-mono font-bold text-slate-400">Demande #{submittedOrderId}</span>
            <h2 className="text-2xl font-black text-slate-900 mt-1">Demande transmise aux artisans !</h2>
            <p className="text-sm text-slate-600 max-w-md mx-auto mt-2 leading-relaxed">
              Votre demande a été diffusée aux artisans qualifiés dans le domaine <strong>{selectedService?.category || currentDomainObj?.name}</strong>. Dès qu'un artisan valide, vous recevrez une confirmation et pourrez suivre son intervention.
            </p>
          </div>

          <div className="p-4 rounded-2xl bg-slate-50 max-w-md mx-auto text-xs text-slate-700 space-y-2 border border-slate-200/70">
            <div className="flex justify-between">
              <span className="text-slate-400">Domaine d'intervention:</span>
              <span className="font-bold">{selectedService?.category || currentDomainObj?.name}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-400">Lieu:</span>
              <span className="font-bold">{address}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-400">Montant confirmé par le serveur :</span>
              <span className="font-bold text-emerald-600">
                {serverOrderPrice !== null
                  ? (serverOrderPrice > 0 ? `${serverOrderPrice.toLocaleString('fr-FR')} FCFA` : 'Sur devis')
                  : (selectedService?.is_quote_required
                    ? (getGrossServicePrice() > 0 ? `Sur devis (déplacement ${getGrossServicePrice().toLocaleString('fr-FR')} FCFA)` : 'Sur devis')
                    : `${getServicePrice().toLocaleString('fr-FR')} FCFA`)}
              </span>
            </div>
          </div>

          <div className="pt-4 flex flex-col sm:flex-row items-center justify-center gap-4">
            <Link to="/dashboard/orders" className="w-full sm:w-auto">
              <button className="w-full sm:w-auto px-6 py-3.5 rounded-2xl bg-slate-900 hover:bg-slate-800 text-white font-bold text-xs shadow transition-all">
                Suivre l'intervention
              </button>
            </Link>
            <Link to="/dashboard" className="w-full sm:w-auto">
              <button className="w-full sm:w-auto px-6 py-3.5 rounded-2xl bg-slate-100 hover:bg-slate-200 text-slate-800 font-bold text-xs transition-all">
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
                  Paiement Réel SasPay Bénin
                </span>
              </div>
            </div>

            {saspayStatusStep === 'input' && (
              <div className="space-y-4">
                <p className="text-xs text-slate-600">
                  Confirmez votre numéro de téléphone pour recevoir le Push USSD ou accédez au guichet sécurisé.
                </p>

                <div>
                  <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">Réseau Mobile Money Bénin</label>
                  <div className="grid grid-cols-3 gap-2">
                    {['MTN', 'Moov', 'Celtiis'].map(net => (
                      <button
                        type="button"
                        key={net}
                        onClick={() => setSaspayNetwork(net)}
                        className={`py-2 px-3 rounded-xl text-xs font-black transition-all border cursor-pointer ${
                          saspayNetwork.toLowerCase().includes(net.toLowerCase().substring(0, 4)) 
                            ? 'bg-emerald-600 text-white border-emerald-600 shadow-md ring-2 ring-emerald-500/30' 
                            : 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100 hover:border-slate-300'
                        }`}
                      >
                        {net}
                      </button>
                    ))}
                  </div>
                </div>

                {/* Editable Phone Number (Pre-filled with user number) */}
                <div>
                  <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">
                    Numéro de Téléphone Bénin (Modifiable)
                  </label>
                  <div className="relative">
                    <span className="absolute left-3.5 top-3 text-xs font-bold text-slate-400">+229</span>
                    <input
                      type="tel"
                      value={saspayPhone}
                      onChange={(e) => setSaspayPhone(e.target.value.replace(/[^0-9\s]/g, ''))}
                      placeholder="01 46 04 64 06"
                      className="w-full pl-14 pr-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm font-bold text-slate-900 focus:outline-none focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500"
                    />
                  </div>
                </div>

                {/* REAL UNEDITABLE AMOUNT */}
                <div className="p-3.5 bg-slate-900 text-white rounded-xl border border-slate-800 text-xs flex justify-between items-center">
                  <span className="text-slate-300 font-medium flex items-center gap-1.5">
                    <Lock className="w-3.5 h-3.5 text-amber-400" />
                    Montant de la prestation :
                  </span>
                  <span className="font-black text-amber-400 text-base">
                    {getServicePrice().toLocaleString('fr-FR')} FCFA
                  </span>
                </div>

                <div className="space-y-2">
                  <button
                    type="button"
                    disabled={saspayStatusStep === 'pushing'}
                    onClick={triggerSasPayPush}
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
                        <span>Envoyer la Demande USSD ({saspayNetwork} - {getServicePrice().toLocaleString('fr-FR')} FCFA)</span>
                      </>
                    )}
                  </button>
                  <p className="text-[11px] text-center text-slate-500 font-medium leading-relaxed">
                    Montant exact garanti : exactement <strong>{getServicePrice().toLocaleString('fr-FR')} FCFA</strong> sera retiré de votre compte. Zéro frais supplémentaire : les frais SasPay sont entièrement pris en charge par GoRéparr.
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
                  <h4 className="font-extrabold text-slate-900 text-base">Push USSD Non Reçu</h4>
                  <p className="text-xs text-slate-500 mt-1 max-w-xs mx-auto leading-relaxed">{saspayApiError}</p>
                </div>
                <div className="p-3 bg-amber-50 rounded-xl border border-amber-200 text-amber-800 text-xs font-semibold">
                  <div className="flex gap-2">
                    <Info className="w-4 h-4 shrink-0" />
                    <span>Veuillez vérifier que votre numéro est bien actif sur le réseau sélectionné ({saspayNetwork}) et réessayer.</span>
                  </div>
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
                    Une demande de confirmation de <strong>{getServicePrice().toLocaleString('fr-FR')} FCFA</strong> a été envoyée vers le <strong>+229 {saspayPhone}</strong> ({saspayNetwork}).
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
                  {saspayCheckoutUrl && isValidSasPayCheckoutUrl(saspayCheckoutUrl) && (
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

                {saspayApiError && (
                  <div className="p-3 bg-amber-50 border border-amber-200 rounded-xl text-amber-900 text-xs font-semibold text-left leading-relaxed">
                    {saspayApiError}
                  </div>
                )}

                {showWaitEscape && (
                  <div className="p-3.5 bg-blue-50 border border-blue-200 rounded-2xl text-left text-xs text-blue-900 space-y-2">
                    <p className="font-semibold leading-relaxed">
                      La confirmation prend un peu plus de temps que prévu, veuillez nous excuser pour l&apos;attente. Vous pouvez quitter cet écran : vous recevrez une notification dès que votre paiement sera confirmé.
                    </p>
                    <button
                      type="button"
                      onClick={() => {
                        setShowSasPayModal(false)
                        if (createdOrderRef.current) {
                          setSubmittedOrderId(createdOrderRef.current)
                          setCurrentStep(5)
                        }
                      }}
                      className="w-full py-2.5 rounded-xl bg-[#0E3864] hover:bg-slate-800 text-white font-bold text-xs transition-colors"
                    >
                      Continuer sans attendre (me notifier à réception)
                    </button>
                  </div>
                )}

                <button
                  type="button"
                  disabled={isVerifyingSasPay}
                  onClick={confirmSasPayFinalPayment}
                  className="w-full py-3.5 rounded-2xl bg-emerald-600 hover:bg-emerald-700 text-white font-extrabold text-xs shadow-md transition-all flex items-center justify-center gap-2 disabled:opacity-50"
                >
                  {isVerifyingSasPay ? <Loader2 className="w-4 h-4 animate-spin" /> : <CheckCircle2 className="w-4 h-4" />}
                  <span>Vérifier mon paiement</span>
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
      {/* MODAL D'ASSISTANCE & ACTIVATION GPS EN 1 CLIC (AUCUN ÉMOJI - 100% DESIGN SYSTEM GORÉPARR) */}
      {showGpsModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/80 backdrop-blur-sm animate-in fade-in duration-200">
          <div className="bg-white w-full max-w-md rounded-3xl p-6 sm:p-7 shadow-2xl border border-slate-200 text-left font-sans space-y-5 animate-in zoom-in-95 duration-200">
            {/* Header Modal */}
            <div className="flex items-center justify-between pb-3 border-b border-slate-100">
              <div className="flex items-center gap-2.5">
                <div className="w-10 h-10 rounded-2xl bg-[#0E3864] text-[#FD6D00] flex items-center justify-center shadow-md">
                  <Compass className="w-5 h-5 animate-spin" style={{ animationDuration: '6s' }} />
                </div>
                <div>
                  <div className="flex items-center gap-1.5">
                    <h3 className="font-heading font-black text-slate-900 text-base">
                      {gpsModalStep === 'blocked' ? 'Déblocage Accès GPS' : 'Localisation Satellite Haute Précision'}
                    </h3>
                  </div>
                  <p className="text-[11px] text-slate-500 font-medium">
                    {gpsModalStep === 'blocked' 
                      ? 'Suivez ces 2 étapes simples pour autoriser le guidage' 
                      : 'Pour guider l\'artisan directement devant chez vous'}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setShowGpsModal(false)}
                className="w-8 h-8 rounded-full bg-slate-100 hover:bg-slate-200 text-slate-500 flex items-center justify-center transition-colors"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Étapes d'aide visuelle sans quitter le site */}
            <div className="space-y-3">
              <div className="p-3.5 rounded-2xl bg-slate-50 border border-slate-200/80 flex items-start gap-3">
                <div className="w-7 h-7 rounded-xl bg-[#FD6D00] text-white flex items-center justify-center text-xs font-black shrink-0 mt-0.5 shadow-xs">
                  1
                </div>
                <div>
                  <h4 className="text-xs font-bold text-slate-900 flex items-center gap-1.5">
                    <Lock className="w-3.5 h-3.5 text-[#0E3864]" />
                    <span>Vérifier le cadenas en haut du navigateur</span>
                  </h4>
                  <p className="text-[11px] text-slate-500 mt-0.5 leading-relaxed">
                    Appuyez sur le petit cadenas à gauche de l'adresse du site (en haut de votre écran), puis basculez <strong>Position</strong> sur <strong>Autoriser</strong>.
                  </p>
                </div>
              </div>

              <div className="p-3.5 rounded-2xl bg-slate-50 border border-slate-200/80 flex items-start gap-3">
                <div className="w-7 h-7 rounded-xl bg-[#0E3864] text-white flex items-center justify-center text-xs font-black shrink-0 mt-0.5 shadow-xs">
                  2
                </div>
                <div>
                  <h4 className="text-xs font-bold text-slate-900 flex items-center gap-1.5">
                    <Navigation className="w-3.5 h-3.5 text-[#FD6D00]" />
                    <span>Allumer la localisation sur votre smartphone</span>
                  </h4>
                  <p className="text-[11px] text-slate-500 mt-0.5 leading-relaxed">
                    Faites glisser le volet du haut de votre téléphone vers le bas et vérifiez que l'icône <strong>Position / GPS</strong> est bien allumée.
                  </p>
                </div>
              </div>
            </div>

            {/* Notification de sécurité */}
            <div className="p-3 rounded-2xl bg-blue-50 border border-blue-200 text-[#0E3864] text-[11px] flex items-center gap-2 font-medium">
              <ShieldCheck className="w-4 h-4 text-emerald-600 shrink-0" />
              <span>Vos coordonnées sont chiffrées et transmises uniquement à l'artisan en route.</span>
            </div>

            {/* Boutons d'action rapides */}
            <div className="space-y-2 pt-1">
              <button
                type="button"
                onClick={() => handleDetectLocation(false)}
                disabled={isLocating}
                className="w-full py-3.5 rounded-2xl bg-[#FD6D00] hover:bg-[#E06000] text-white font-heading font-black text-xs shadow-lg shadow-[#FD6D00]/25 transition-all flex items-center justify-center gap-2 disabled:opacity-50"
              >
                {isLocating ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" />
                    <span>Signal satellite en cours d'acquisition...</span>
                  </>
                ) : (
                  <>
                    <RotateCcw className="w-4 h-4" />
                    <span>Réessayer la détection satellite en 1 Clic</span>
                  </>
                )}
              </button>

              <button
                type="button"
                onClick={() => setShowGpsModal(false)}
                className="w-full py-3 rounded-2xl bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold text-xs transition-colors text-center"
              >
                Continuer et taper mon quartier au clavier
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
